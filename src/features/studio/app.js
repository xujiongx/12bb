import template from './page.html?raw';
import { dispose } from '../../audio/engine.js';
import { speechText } from '../../audio/text.js';
import { renderRoom } from './art.js';
import { createEditor } from './editor.js';
import { createPlayer } from './player.js';
import { names, preset } from './presets.js';
import { createSynthesis } from './synthesis.js';
import { $, all, notify, setupControls, time } from './ui.js';

function progress(fraction, who, index, count) {
  $('#progress').textContent =
    fraction < 1
      ? '正在加载声音模型 ' + Math.round(fraction * 100) + '%'
      : '正在生成' + names[who] + '的台词 · ' + index + '/' + count;
}

export function mount(root) {
  root.innerHTML = template;
  const licenses = document.getElementById('offline-licenses');
  if (licenses) {
    $('#licenses').href = 'data:text/plain;charset=utf-8;base64,' + licenses.textContent;
    $('#licenses').download = '录音棚许可.txt';
  }
  renderRoom($('#room'));
  setupControls();
  // The bundled audio belongs to the original preset, even when restoring a saved draft.
  const demo = { lines: preset(), speed: $('#speed').value, gap: $('#gap').value };
  const synthesis = createSynthesis(demo);
  const player = createPlayer(synthesis.demoTrack);
  const editor = createEditor({
    onChange: player.updateDraft,
    onPreview: (row) => (player.isPreviewing(row) ? player.restoreTrack() : generate(row)),
  });

  let idleTimer;
  // Leaving the studio also invalidates a render that just resolved from cache.
  let generation = 0;
  async function generate(index) {
    if (editor.busy) return;
    const draft = editor.read();
    const plan = draft.lines.flatMap(({ who, text }, row) =>
      index === undefined || row === index ? [{ who, row, parts: speechText(text) }] : [],
    );
    const empty = plan.find((p) => !p.parts.length);
    if (empty) {
      $('#rows').children[empty.row].querySelector('textarea').focus();
      return notify('请在第 ' + (empty.row + 1) + ' 行写下要说的话');
    }
    const id = ++generation;
    player.unlock();
    player.restoreTrack();
    editor.lock(true);
    clearTimeout(idleTimer);
    const began = Date.now();
    const tick = () => {
      $('#running').textContent = '已用时 ' + time((Date.now() - began) / 1000) + ' · 在本机处理';
    };
    const timer = setInterval(tick, 500);
    tick();
    let error;
    try {
      const result = await synthesis.render(plan, draft, progress);
      if (id !== generation) return;
      player.playResult(result, JSON.stringify(draft), index, plan[0].who);
    } catch (e) {
      error = e;
    } finally {
      clearInterval(timer);
      if (id === generation) {
        editor.lock(false);
        idleTimer = setTimeout(dispose, 180000);
      }
    }
    if (id !== generation) return;
    if (error?.name === 'AbortError') notify('已取消，保留上次的成品');
    else if (error) {
      console.error(error);
      notify(
        /模型|台词|发出声音/.test(error.message)
          ? error.message
          : '生成失败，请尝试缩短台词，或用桌面 Chrome 重新打开。',
      );
    }
  }
  $('#generate').onclick = () => generate();
  $('#cancel').onclick = dispose;

  function pause() {
    generation++;
    clearTimeout(idleTimer);
    dispose();
    player.pause();
    if (editor.busy) editor.lock(false);
    for (const dialog of all('dialog[open]')) dialog.close();
  }
  return { pause };
}
