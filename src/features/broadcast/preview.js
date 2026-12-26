import { rate, wav } from '../../audio/wav.js';
import { names } from '../studio/presets.js';
import { icon, time } from '../studio/ui.js';
import { captions } from './captions.js';
import { createDirector } from './director.js';

export function createPreview(root, onScene) {
  const $ = (selector) => root.querySelector(selector);
  const canvas = $('#movie-canvas');
  const director = createDirector(canvas);
  const audio = new Audio();
  const seek = $('#movie-seek');
  const play = $('#movie-play');
  const chapters = $('#movie-lines');
  const theater = $('.theater');
  const full = $('#movie-full');
  let track,
    lines,
    cues,
    draw,
    frame,
    active,
    currentScene,
    position = 0;

  function paint(at) {
    if (!draw) return;
    position = Math.min(at, track.duration);
    const id = draw(position);
    if (id !== currentScene) {
      currentScene = id;
      onScene(id);
    }
    seek.value = position;
    seek.style.setProperty('--done', (100 * position) / track.duration + '%');
    $('#movie-time').textContent = time(position);
    const row = track.regions.findLastIndex((r) => r.start <= position * rate + 0.01);
    if (row !== active) {
      chapters.children[active]?.removeAttribute('aria-current');
      const button = chapters.children[row];
      button.setAttribute('aria-current', 'true');
      if (
        button.offsetLeft < chapters.scrollLeft ||
        button.offsetLeft + button.offsetWidth > chapters.scrollLeft + chapters.clientWidth
      ) {
        chapters.scrollLeft = button.offsetLeft - (chapters.clientWidth - button.offsetWidth) / 2;
      }
      $('#movie-index').textContent = '第 ' + (row + 1) + ' / ' + lines.length + ' 句';
      active = row;
    }
  }

  function updatePlay() {
    play.innerHTML = icon(audio.paused ? 'play' : 'pause');
    play.title = audio.paused ? '播放' : '暂停';
    play.setAttribute('aria-label', play.title);
  }
  function pause() {
    cancelAnimationFrame(frame);
    audio.pause();
    updatePlay();
  }
  function tick() {
    if (audio.paused) return;
    if (Math.abs(audio.currentTime - position) >= 1 / 48) paint(audio.currentTime);
    frame = requestAnimationFrame(tick);
  }
  function jump(t) {
    audio.currentTime = t;
    paint(t);
  }
  play.onclick = () => {
    if (!audio.paused) return pause();
    if (position >= track.duration - 0.001) jump(0);
    audio.play().catch((error) => {
      if (error.name !== 'AbortError')
        $('#movie-status').textContent = '无法播放声音，请重新打开页面。';
    });
  };
  audio.onplaying = () => {
    cancelAnimationFrame(frame);
    updatePlay();
    tick();
  };
  audio.onpause = updatePlay;
  audio.onended = () => {
    if (audio.ended && !play.disabled) paint(track.duration);
  };
  seek.oninput = () => jump(+seek.value);
  canvas.onclick = () => play.click();
  function updateScreen() {
    const expanded =
      document.fullscreenElement === theater || theater.classList.contains('expanded');
    full.title = expanded ? '退出全屏' : '全屏预览';
    full.setAttribute('aria-label', full.title);
    full.innerHTML = icon(expanded ? 'shrink' : 'screen');
  }
  function exitScreen() {
    if (document.fullscreenElement === theater) document.exitFullscreen().catch(updateScreen);
    theater.classList.remove('expanded');
    updateScreen();
  }
  theater.onfullscreenchange = updateScreen;
  theater.onkeydown = (event) => {
    if (event.key === 'Escape') exitScreen();
  };
  full.onclick = async () => {
    if (document.fullscreenElement === theater || theater.classList.contains('expanded'))
      return exitScreen();
    if (document.fullscreenEnabled) {
      try {
        await theater.requestFullscreen();
        return;
      } catch {
        // Embedded browsers may advertise fullscreen and still decline the request.
      }
    }
    if (root.hidden) return;
    theater.classList.add('expanded');
    full.focus({ preventScroll: true });
    updateScreen();
  };

  function setScene(scene) {
    draw = director.scene(track, lines, cues, scene);
    paint(position);
  }
  function load(script, recording, scene) {
    pause();
    track = recording;
    lines = script;
    cues = captions(lines, track);
    position = 0;
    active = undefined;
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(wav(track.samples));
    seek.max = track.duration;
    $('#movie-length').textContent = time(track.duration);
    chapters.replaceChildren();
    for (const { row, who, start, end } of track.regions) {
      const button = document.createElement('button');
      button.dataset.who = who;
      button.style.flexGrow = (end - start) / rate;
      button.textContent = names[who];
      button.title = '第 ' + (row + 1) + ' 句 · ' + names[who] + '：' + lines[row].text;
      button.setAttribute('aria-label', button.title);
      button.onclick = () => jump(start / rate);
      chapters.append(button);
    }
    chapters.scrollLeft = 0;
    setScene(scene);
  }
  return {
    ready: director.ready,
    pause,
    exitScreen,
    load,
    setScene,
    rewind: () => jump(0),
    refresh: () => paint(position),
    get movie() {
      return { canvas, draw, samples: track.samples, rate };
    },
  };
}
