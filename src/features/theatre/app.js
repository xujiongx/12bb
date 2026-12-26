import template from './page.html?raw';
import './theatre.css';
import { face, icon, time } from '../studio/ui.js';
import { names } from '../studio/presets.js';
import { encodeMovie } from '../broadcast/export.js';
import { sampleTitle, episode, scenes, players, actions, cameras } from './script.js';
import { sizes } from './render.js';
import { createScore } from './score.js';
import { editor } from './editor.js';
import { player } from './player.js';

const key = '12bb.theatre.v1';
function initial() {
  const fresh = {
    title: sampleTitle,
    shots: episode(),
    ratio: 'wide',
    subtitles: true,
    effects: true,
  };
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (
      data &&
      Array.isArray(data.shots) &&
      data.shots.length &&
      typeof data.title === 'string' &&
      Object.hasOwn(sizes, data.ratio) &&
      data.shots.every(
        (s) =>
          s &&
          typeof s.text === 'string' &&
          Object.hasOwn(players, s.who) &&
          Object.hasOwn(scenes, s.scene) &&
          Object.hasOwn(actions, s.action) &&
          Object.hasOwn(cameras, s.camera),
      )
    )
      return data;
  } catch {
    /* A private window can still render the demo. */
  }
  return fresh;
}
export function mount(root) {
  root.innerHTML = template;
  const $ = (sel) => root.querySelector(sel),
    all = (sel) => root.querySelectorAll(sel);
  for (const el of all('[data-glyph]')) el.innerHTML = icon(el.dataset.glyph);
  $('.duo').innerHTML = face('yier') + face('bubu');
  const draft = initial(),
    score = createScore();
  const status = $('#play-status'),
    progress = $('#play-progress'),
    cancel = $('#play-cancel');
  const nameBox = $('#play-name'),
    nameField = nameBox.querySelector('input'),
    result = $('#play-result');
  const undo = $('#play-undo'),
    play = $('#play-toggle'),
    generate = $('#play-generate'),
    save = $('#play-export');
  let job, plan, previous, lastURL;
  const stage = player(
    root,
    score,
    (i) => cards.highlight(i),
    (message) => say(message, true),
  );
  const cards = editor(root, { select: (i) => stage.select(i), saveHistory, update, replace });
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      /* Persistence is optional. */
    }
  }
  function say(message, error = false) {
    status.textContent = message;
    status.classList.toggle('error', error);
  }
  function controls() {
    // Lock the render inputs while preserving each button's own disabled state.
    for (const el of all(
      '.publish,.player,.strip,.strip-heading,.script-card>.heading,.screen-card>.heading,.rows,.add',
    ))
      el.inert = !!job;
    cancel.hidden = progress.hidden = !job;
    undo.hidden = !!job || !previous;
    generate.hidden = !!job || !plan.missing || !!plan.error;
    play.disabled = save.disabled = !!plan.error || !!job;
  }
  function info() {
    $('#play-title strong').textContent = draft.title;
    for (const b of all('[data-ratio]'))
      b.setAttribute('aria-pressed', String(b.dataset.ratio === draft.ratio));
    $('#play-size').textContent = sizes[draft.ratio].join(' × ') + ' · 24 帧/秒';
  }
  function ready() {
    if (plan.missing) say(plan.missing + ' 句待配音，播放或导出时自动生成。');
    else say('共 ' + plan.shots.length + ' 镜 · ' + time(plan.duration) + ' · 可直接播放');
  }
  function update(i, typed = false) {
    if (typed) previous = undefined;
    persist();
    info();
    plan = score.plan(draft.shots, { preview: true });
    stage.load(plan, draft, i);
    if (plan.error) say(plan.error.message, true);
    else ready();
    controls();
  }
  function saveHistory() {
    previous = structuredClone({ shots: draft.shots, title: draft.title, index: stage.index });
  }
  function replace(shots, index, rename = false) {
    saveHistory();
    draft.shots = shots;
    if (rename) draft.title = '我的小剧场';
    cards.render(shots);
    update(index);
  }
  undo.onclick = () => {
    const { shots, title, index } = previous;
    previous = undefined;
    draft.shots = shots;
    draft.title = title;
    cards.render(shots);
    update(index);
  };
  $('#play-demo').onclick = () => {
    replace(episode());
    draft.title = sampleTitle;
    info();
    persist();
  };
  $('#play-title').onclick = () => {
    stage.pause();
    nameField.value = draft.title;
    nameBox.showModal();
    nameField.select();
  };
  nameBox.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    draft.title = nameField.value.trim() || '我的小剧场';
    nameBox.close();
    info();
    persist();
  };
  for (const b of all('.dismiss')) b.onclick = () => b.closest('dialog').close();
  for (const b of all('[data-ratio]'))
    b.onclick = () => {
      draft.ratio = b.dataset.ratio;
      stage.changeFormat();
      info();
      persist();
    };
  for (const id of ['subtitles', 'effects']) {
    const el = $('#play-' + id);
    el.checked = draft[id];
    el.onchange = () => {
      draft[id] = el.checked;
      if (id === 'effects') stage.invalidate();
      stage.refresh();
      persist();
    };
  }
  function download(blob) {
    const format = blob.type === 'video/mp4' ? 'mp4' : 'webm';
    const file = new File(
      [blob],
      draft.title.replace(/[\\/:*?"<>|]/g, '-') + '-' + sizes[draft.ratio].join('x') + '.' + format,
      { type: blob.type },
    );
    const link = result.querySelector('a');
    if (lastURL) URL.revokeObjectURL(lastURL);
    link.download = file.name;
    link.href = lastURL = URL.createObjectURL(file);
    link.click();
    const share = $('#play-share');
    const payload = { files: [file], title: draft.title };
    share.hidden = !(navigator.share && navigator.canShare?.(payload));
    const msg = result.querySelector('p');
    msg.textContent = file.name + ' 已生成，请在浏览器下载列表中查看。';
    share.onclick = async () => {
      try {
        await navigator.share(payload);
      } catch (e) {
        if (e.name !== 'AbortError') msg.textContent = '分享不可用，请下载后在社交平台上传。';
      }
    };
    result.showModal();
    say(format.toUpperCase() + ' 已生成，可从下载列表中打开。');
  }
  async function produce(mode) {
    if (job || plan.error) return;
    if (mode === 'play' && !plan.missing) return stage.play();
    stage.pause();
    stage.exit();
    job = new AbortController();
    const { signal } = job;
    progress.removeAttribute('value');
    controls();
    const started = Date.now();
    let phase = '正在准备配音';
    const tick = () => {
      if (!signal.aborted) say(phase + ' · ' + time((Date.now() - started) / 1000));
    };
    const interval = setInterval(tick, 350);
    tick();
    try {
      if (plan.missing) {
        await score.generate(
          draft.shots,
          (fraction, who, i, count) => {
            phase =
              fraction < 1
                ? '加载声音模型 ' + Math.round(100 * fraction) + '%'
                : '生成' + names[who] + '的配音 ' + i + '/' + count;
            tick();
          },
          signal,
        );
        signal.throwIfAborted();
        plan = score.plan(draft.shots);
        stage.load(plan, draft, stage.index);
        ready();
      }
      if (mode === 'play') {
        await stage.play();
        return;
      }
      if (mode !== 'export') return;
      const blob = await encodeMovie({
        ...stage.movie(),
        signal,
        onProgress: (f) => {
          progress.value = f;
          phase = '导出视频 ' + Math.floor(f * 100) + '%';
          if (f === 0) tick();
        },
      });
      signal.throwIfAborted();
      download(blob);
    } catch (e) {
      if (!signal.aborted) say(e.message || '生成失败，请用桌面版 Chrome 重试。', true);
    } finally {
      clearInterval(interval);
      job = null;
      stage.refresh();
      controls();
    }
  }
  function stop() {
    stage.pause();
    stage.exit();
    score.cancel();
    if (job) {
      job.abort();
      say('已取消，剧本已保留。');
    }
    for (const d of all('dialog[open]')) d.close();
  }
  play.onclick = () => produce('play');
  generate.onclick = () => produce('generate');
  save.onclick = () => produce('export');
  cancel.onclick = stop;
  cards.render(draft.shots);
  update();
  return { pause: stop, resume: stage.refresh };
}
