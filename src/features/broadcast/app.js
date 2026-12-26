import template from './page.html?raw';
import { formatScript, parseScript } from '../studio/script.js';
import { names, preset } from '../studio/presets.js';
import { face, icon, time } from '../studio/ui.js';
import { createTracks, demoText, tourText } from './track.js';
import { matchDemo } from '../studio/demos.js';
import { scenes, selectScene, readScene } from './scenes.js';
import { createPreview } from './preview.js';
import { encodeMovie } from './export.js';

const draftKey = '12bb.broadcast.v1';
function download(blob, name) {
  const a = document.createElement('a');
  const format = blob.type === 'video/mp4' ? 'mp4' : 'webm';
  a.download = '一二布布-' + name + '.' + format;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return format.toUpperCase();
}

export function mount(root) {
  root.innerHTML = template;
  const $ = (selector) => root.querySelector(selector);
  const all = (selector) => root.querySelectorAll(selector);
  for (const node of all('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
  $('.cast').innerHTML = face('yier') + face('bubu');
  scenes.forEach(({ id, name }, i) => {
    const button = document.createElement('button');
    button.dataset.scene = id;
    button.style.setProperty('--thumb', (100 * i) / (scenes.length - 1) + '%');
    button.textContent = name;
    button.title = '整片使用「' + name + '」';
    button.onclick = () => choose(id);
    $('.scenes').append(button);
  });
  const input = $('#movie-script');
  const status = $('#movie-status');
  const bar = $('#movie-progress');
  const generate = $('#movie-generate');
  const save = $('#movie-export');
  const cancel = $('#movie-cancel');
  const undo = $('#movie-undo');
  const tracks = createTracks();
  let preview,
    ready = false,
    running,
    previous,
    manualScene;
  let lines,
    scriptKey,
    shown,
    scene = 'buffet';
  input.value = demoText;
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey));
    if (typeof saved?.text === 'string') input.value = saved.text;
    manualScene = readScene(saved?.scene);
  } catch {
    /* A private window can still edit and render. */
  }

  function persist() {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ text: input.value, scene: manualScene }));
    } catch {
      /* Storage is optional. */
    }
  }
  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle('error', error);
  }
  function controls() {
    const locked = !ready || !!running;
    for (const node of all('button:not(#movie-cancel), input, textarea')) node.disabled = locked;
    cancel.hidden = !running;
    bar.hidden = !running;
    generate.disabled = save.disabled = locked || !lines;
    $('#movie-version').hidden = !ready || shown === scriptKey;
    undo.hidden = !previous;
    $('#movie-auto').setAttribute('aria-pressed', String(!manualScene));
    $('#movie-cuts').setAttribute('aria-pressed', String(scene === 'cuts'));
  }
  function highlight(id) {
    for (const button of all('[data-scene]')) {
      button.setAttribute('aria-pressed', String(button.dataset.scene === id));
    }
  }
  function choose(id) {
    manualScene = id;
    scene = selectScene(scriptKey ?? shown, id);
    preview.setScene(scene);
    persist();
    controls();
    if (lines && scene === 'cuts') message('提到火车、海边等场景时切换，其他台词沿用上一景。');
    else if (lines)
      message(
        shown === scriptKey ? '预览已就绪，可以直接导出。' : '台本已修改，导出时会自动生成新配音。',
      );
  }
  function validate() {
    lines = scriptKey = undefined;
    try {
      lines = parseScript(input.value);
      scriptKey = formatScript(lines);
      if (shown !== scriptKey) {
        const recording =
          scriptKey === tourText ? tracks.tour() : matchDemo({ lines, speed: 1, gap: 0.3 });
        if (recording) show(lines, recording);
      }
      message(
        scriptKey === shown ? '预览已就绪，可以直接导出。' : '台本已修改，导出时会自动生成新配音。',
      );
    } catch (e) {
      message(e.message, true);
    }
    input.setAttribute('aria-invalid', String(!lines));
    $('#movie-count').textContent = lines ? '共 ' + lines.length + ' 句' : '';
    // Keep the visible scene selector and the next export in agreement while editing.
    if (shown && scriptKey && selectScene(scriptKey, manualScene) !== scene) {
      scene = selectScene(scriptKey, manualScene);
      preview.setScene(scene);
    }
    controls();
  }
  function show(script, recording) {
    const key = formatScript(script);
    scene = selectScene(key, manualScene);
    preview.load(script, recording, scene);
    shown = key;
  }
  input.oninput = () => {
    previous = undefined;
    preview.pause();
    persist();
    validate();
  };
  function replace(text, scene, canUndo = true) {
    previous = canUndo ? { text: input.value, scene: manualScene } : undefined;
    manualScene = scene;
    preview.pause();
    input.value = text;
    input.scrollTop = 0;
    if (text === shown) preview.rewind();
    persist();
    validate();
  }
  $('#movie-demo').onclick = () => replace(demoText);
  $('#movie-tour').onclick = () => replace(tourText, 'cuts');
  $('#movie-auto').onclick = () => choose(undefined);
  $('#movie-cuts').onclick = () => choose('cuts');
  $('#movie-import').onclick = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('12bb.studio.v1'));
      if (saved?.lines?.some(({ who }) => !Object.hasOwn(names, who))) {
        return message('演播室只支持一二和布布，请粘贴这两位角色的台词。', true);
      }
      const text = formatScript(saved?.lines ?? preset());
      replace(text);
      message('已导入录音棚的 ' + lines.length + ' 句台词，使用默认语速和停顿。');
    } catch {
      message('导入失败，请检查录音棚台本，或直接粘贴到这里。', true);
    }
  };
  undo.onclick = () => replace(previous.text, previous.scene, false);

  async function produce(exportFile) {
    if (!ready || running || !lines) return;
    const job = (running = new AbortController());
    const { signal } = job;
    preview.pause();
    bar.removeAttribute('value');
    controls();
    const started = Date.now();
    let phase = '正在准备配音';
    const update = () => message(phase + ' · ' + time((Date.now() - started) / 1000));
    const timer = setInterval(update, 500);
    update();
    try {
      if (shown !== scriptKey || !exportFile) {
        const track = await tracks.generate(lines, (fraction, who, index, count) => {
          phase =
            fraction < 1
              ? '正在加载声音模型 ' + Math.round(fraction * 100) + '%'
              : '正在生成' + names[who] + '的配音 ' + index + '/' + count;
          update();
        });
        signal.throwIfAborted();
        show(lines, track);
        controls();
      }
      if (!exportFile) {
        message('预览已生成，点击播放检查画面和配音。');
        if (matchMedia('(max-width: 900px)').matches)
          $('.monitor').scrollIntoView({ block: 'nearest' });
        return;
      }
      const blob = await encodeMovie({
        ...preview.movie,
        signal,
        onProgress(fraction) {
          bar.value = fraction;
          phase = '正在导出视频 ' + Math.floor(fraction * 100) + '%';
          if (fraction === 0) update();
        },
      });
      signal.throwIfAborted();
      const name = scene === 'cuts' ? '多场景演播室' : scenes.find((s) => s.id === scene).name;
      const ext = download(blob, name);
      message(ext + ' 视频已生成，请在浏览器下载列表中查看。');
    } catch (error) {
      if (!signal.aborted) message(error.message || '生成失败，请用桌面版 Chrome 重试。', true);
    } finally {
      clearInterval(timer);
      if (running === job) {
        running = undefined;
        preview.refresh();
        controls();
      }
    }
  }
  generate.onclick = () => produce(false);
  save.onclick = () => produce(true);
  function stop() {
    preview?.pause();
    preview?.exitScreen();
    if (running) {
      running.abort();
      message('已取消，保留上次生成的预览。');
    }
    tracks.cancel();
  }
  cancel.onclick = stop;
  controls();
  try {
    preview = createPreview(root, highlight);
    preview.ready
      .then(() => {
        ready = true;
        validate();
        if (!shown) {
          show(parseScript(demoText), tracks.demo());
          validate();
        }
      })
      .catch(() => message('画面加载失败，请刷新页面重试。', true));
  } catch {
    message('无法初始化 3D 画面，请启用浏览器硬件加速后重试。', true);
  }
  return { pause: stop, resume: () => preview?.refresh() };
}
