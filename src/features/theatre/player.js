import { rate, wav } from '../../audio/wav.js';
import { icon, time } from '../studio/ui.js';
import { paint, resize } from './render.js';
import { actions, scenes } from './script.js';

export function player(root, score, onShot, onError) {
  const $ = (sel) => root.querySelector(sel);
  const canvas = $('#play-frame'),
    audio = new Audio(),
    toggle = $('#play-toggle'),
    seek = $('#play-seek');
  const strip = $('.strip'),
    view = $('.player'),
    full = $('#play-full');
  const thumbs = new Map();
  const small = document.createElement('canvas');
  small.width = 256;
  small.height = 144;
  let current = -1,
    t = 0,
    still,
    plan,
    settings,
    raf,
    samples;
  function invalidate() {
    pause();
    samples = null;
    if (audio.src) {
      URL.revokeObjectURL(audio.src);
      audio.removeAttribute('src');
      audio.load();
    }
  }
  function iconState() {
    toggle.innerHTML = icon(audio.paused ? 'play' : 'pause');
    toggle.title = audio.paused ? '播放' : '暂停';
    toggle.setAttribute('aria-label', toggle.title);
  }
  function pause() {
    cancelAnimationFrame(raf);
    audio.pause();
    iconState();
  }
  function draw(at, preview) {
    t = Math.min(plan.duration, at);
    still = preview;
    const index = paint(canvas, plan, still ?? t, settings.subtitles);
    seek.value = t;
    seek.style.setProperty('--progress', (100 * t) / plan.duration + '%');
    $('#play-time').textContent = time(t);
    if (index === current) return;
    strip.children[current]?.removeAttribute('aria-current');
    current = index;
    const button = strip.children[index];
    button.setAttribute('aria-current', 'true');
    if (
      button.offsetLeft < strip.scrollLeft ||
      button.offsetLeft + button.offsetWidth > strip.scrollLeft + strip.clientWidth
    )
      strip.scrollLeft = button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
    $('#play-counter').textContent = String(index + 1).padStart(2, '0') + ' / ' + plan.shots.length;
    $('#play-prev').disabled = !index;
    $('#play-next').disabled = index >= plan.shots.length - 1;
    onShot(index);
  }
  function jump(at, preview) {
    if (audio.src) audio.currentTime = at;
    draw(at, preview);
  }
  function select(i) {
    if (i < 0 || i >= plan.shots.length) return;
    pause();
    const shot = plan.shots[i];
    // Show a still past the cut's fade without skipping the start of the line.
    jump(shot.from, shot.from + Math.min(0.25, (shot.to - shot.from) * 0.32));
  }
  function storyboard() {
    // Reuse the rendered stills while the director edits dialogue or moves a shot.
    const buttons = plan.shots.map((shot, i) => {
      const prev = plan.shots[i - 1];
      const thumbKey = [
        shot.scene,
        shot.who,
        shot.action,
        shot.camera,
        prev?.action,
        prev?.who,
      ].join();
      if (!thumbs.has(thumbKey)) {
        const still = { ...shot, from: 0, to: 2, audio: null };
        paint(small, { shots: prev ? [{ ...prev, from: -1, to: 0 }, still] : [still] }, 0.9, false);
        if (thumbs.size >= 80) thumbs.delete(thumbs.keys().next().value);
        thumbs.set(thumbKey, small.toDataURL('image/jpeg', 0.87));
      }
      const b = document.createElement('button');
      b.innerHTML = '<img alt=""><span></span>';
      b.firstChild.src = thumbs.get(thumbKey);
      b.lastChild.textContent = String(i + 1).padStart(2, '0');
      b.title = '第 ' + (i + 1) + ' 镜 · ' + scenes[shot.scene] + ' · ' + actions[shot.action];
      b.setAttribute('aria-label', b.title);
      b.onclick = () => select(i);
      return b;
    });
    strip.replaceChildren(...buttons);
  }
  function load(next, prefs, index) {
    invalidate();
    plan = next;
    settings = prefs;
    resize(canvas, prefs.ratio);
    seek.max = plan.duration;
    $('#play-duration').textContent = (plan.missing ? '≈' : '') + time(plan.duration);
    current = -1;
    storyboard();
    if (index === undefined) draw(0);
    else select(index);
  }
  function changeFormat() {
    pause();
    resize(canvas, settings.ratio);
    draw(t, still);
  }
  function tick() {
    if (audio.paused) return;
    if (Math.abs(audio.currentTime - t) >= 1 / 48) draw(audio.currentTime);
    raf = requestAnimationFrame(tick);
  }
  function pcm() {
    return (samples ??= score.mix(plan, settings.effects));
  }
  async function play() {
    if (!audio.paused) return pause();
    if (t >= plan.duration - 0.001) jump(0);
    try {
      if (!audio.src) {
        audio.src = URL.createObjectURL(wav(pcm()));
        audio.currentTime = t;
      }
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError') onError('无法播放，请重新点击播放。');
    }
  }
  audio.onplaying = () => {
    cancelAnimationFrame(raf);
    if (still !== undefined) draw(t);
    iconState();
    tick();
  };
  audio.onpause = iconState;
  audio.onended = () => {
    if (audio.ended) draw(plan.duration);
  };
  canvas.onclick = () => toggle.click();
  seek.oninput = () => jump(+seek.value);
  $('#play-prev').onclick = () => select(current - 1);
  $('#play-next').onclick = () => select(current + 1);
  function screenState() {
    const wide = document.fullscreenElement === view || view.classList.contains('expanded');
    full.title = wide ? '退出全屏' : '全屏预览';
    full.setAttribute('aria-label', full.title);
    full.innerHTML = icon(wide ? 'shrink' : 'screen');
  }
  function exit() {
    if (document.fullscreenElement === view) document.exitFullscreen().catch(screenState);
    view.classList.remove('expanded');
    screenState();
  }
  view.onfullscreenchange = screenState;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && view.classList.contains('expanded')) exit();
  });
  full.onclick = async () => {
    if (document.fullscreenElement === view || view.classList.contains('expanded')) return exit();
    try {
      await view.requestFullscreen();
    } catch {
      if (!root.hidden) view.classList.add('expanded');
    }
    screenState();
  };
  return {
    play,
    pause,
    load,
    select,
    jump,
    changeFormat,
    invalidate,
    exit,
    get index() {
      return current;
    },
    get position() {
      return t;
    },
    movie() {
      // Encoding runs on its own clock. Leave the paused player on the selected shot.
      const output = document.createElement('canvas');
      resize(output, settings.ratio);
      return {
        canvas: output,
        draw: (at) => paint(output, plan, at, settings.subtitles),
        samples: pcm(),
        rate,
      };
    },
    refresh() {
      draw(t, still);
    },
  };
}
