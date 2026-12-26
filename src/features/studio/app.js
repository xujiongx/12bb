import template from './page.html?raw';
import { dispose } from '../../audio/engine.js';
import { voiceNames as names } from '../../audio/registry.js';
import { speechText } from '../../audio/text.js';
import { renderRoom } from './art.js';
import { createEditor } from './editor.js';
import { matchDemo } from './demos.js';
import { setupHistory } from './history.js';
import { createPlayer } from './player.js';
import { createSynthesis } from './synthesis.js';
import { $, all, notify, setupControls, time } from './ui.js';

function progress(fraction, who, index, count, attempt) {
  $('#progress').textContent =
    fraction < 1
      ? '正在加载声音模型 ' + Math.round(fraction * 100) + '%'
      : '正在生成' + names[who] + '的台词 · ' + index + '/' + count +
        (attempt > 1 ? ' · 第 ' + attempt + ' 次尝试' : '');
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
  const synthesis = createSynthesis();
  const player = createPlayer();
  const history = setupHistory(player);
  const editor = createEditor({
    onChange: (draft) => player.updateDraft(draft, synthesis.mixKey(draft)),
    onPreview: (row) => (player.isPreviewing(row) ? player.restoreTrack() : generate(row)),
    canRetake: synthesis.canRetake,
    onRetake: (row) => generate(row, true),
  });

  let idleTimer;
  // Leaving the studio also invalidates a render that just resolved from cache.
  let generation = 0;
  async function generate(index, retake = false) {
    if (editor.busy) return;
    const draft = editor.read();
    const plan = draft.lines.flatMap(({ who, text }, row) =>
      index === undefined || row === index ? [{ who, row, parts: speechText(text) }] : [],
    );
    const missing = plan.find(({ who }) => !Object.hasOwn(names, who));
    if (missing) {
      $('#rows').children[missing.row].querySelector('select').focus();
      return notify('第 ' + (missing.row + 1) + ' 行的声音缺失，请重新选择，或到声音库导入原声音包。');
    }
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
      const prepared = index === undefined && matchDemo(draft);
      const result = prepared || (await synthesis.render(plan, draft, progress, retake));
      if (id !== generation) return;
      player.playResult(result, synthesis.mixKey(draft), index, plan[0].who, retake);
      if (index === undefined && !prepared) history.save(result, draft, names);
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
        /模型|台词|声音/.test(error.message)
          ? error.message
          : '生成失败，请尝试缩短台词，或用桌面 Chrome 重新打开。',
      );
    } else if (retake) notify('第 ' + (index + 1) + ' 句已重配，导出前请再点「生成口播」。');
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
  return { pause, resume: editor.refreshVoices };
}
