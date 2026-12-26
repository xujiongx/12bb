import template from './page.html?raw';
import { formatScript, parseScript } from '../studio/script.js';
import { names, preset } from '../studio/presets.js';
import { face, icon, time } from '../studio/ui.js';
import { createTracks, demoText } from './track.js';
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
    buffet = true;
  input.value = demoText;
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey));
    if (typeof saved?.text === 'string') input.value = saved.text;
    if (typeof saved?.scene === 'boolean') manualScene = saved.scene;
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
    for (const button of all('[data-scene]')) {
      button.setAttribute('aria-pressed', String((button.dataset.scene === 'buffet') === buffet));
    }
  }
  function validate() {
    lines = scriptKey = undefined;
    try {
      lines = parseScript(input.value);
      scriptKey = formatScript(lines);
      message(
        scriptKey === shown ? '预览已就绪，可以直接导出。' : '台本已修改，导出时会自动生成新配音。',
      );
    } catch (e) {
      message(e.message, true);
    }
    input.setAttribute('aria-invalid', String(!lines));
    $('#movie-count').textContent = lines ? '共 ' + lines.length + ' 句' : '';
    // Keep the visible scene selector and the next export in agreement while editing.
    const next = manualScene ?? scriptKey?.includes('自助餐');
    if (next !== undefined && next !== buffet) {
      buffet = next;
      preview.setScene(buffet);
    }
    controls();
  }
  function show(script, recording) {
    const key = formatScript(script);
    buffet = manualScene ?? key.includes('自助餐');
    preview.load(script, recording, buffet);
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
    if (text === demoText) show(parseScript(demoText), tracks.demo());
    persist();
    validate();
  }
  $('#movie-demo').onclick = () => replace(demoText);
  $('#movie-import').onclick = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('12bb.studio.v1'));
      const text = formatScript(saved?.lines ?? preset());
      replace(text);
      message('已导入录音棚的 ' + lines.length + ' 句台词，使用默认语速和停顿。');
    } catch {
      message('导入失败，请检查录音棚台本，或直接粘贴到这里。', true);
    }
  };
  undo.onclick = () => replace(previous.text, previous.scene, false);
  for (const button of all('[data-scene]'))
    button.onclick = () => {
      manualScene = buffet = button.dataset.scene === 'buffet';
      preview.setScene(buffet);
      persist();
      controls();
    };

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
      const ext = download(blob, buffet ? '自助餐演播室' : '日常对话');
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
    preview = createPreview(root);
    preview.ready
      .then(() => {
        show(parseScript(demoText), tracks.demo());
        ready = true;
        validate();
      })
      .catch(() => message('画面加载失败，请刷新页面重试。', true));
  } catch {
    message('无法初始化 3D 画面，请启用浏览器硬件加速后重试。', true);
  }
  return { pause: stop, resume: () => preview?.refresh() };
}
