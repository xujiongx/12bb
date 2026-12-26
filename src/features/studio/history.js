import { decodeWav } from '../../audio/wav.js';
import { studioBundle } from './bundle.js';
import { archive, recent, recording, remove } from './history-store.js';
import { $, download, notify, time } from './ui.js';

export function setupHistory(player) {
  const dialog = $('#studio-history-dialog');
  const list = $('#studio-history-list');
  const status = $('#studio-history-status');
  let saving, warning = '', playing, session = 0;

  function save(result, draft, names) {
    saving = archive(result, draft, names).then(() => {
      warning = '';
    }, () => {
      warning = '成品未存入本机，请直接导出。请检查浏览器存储权限和剩余空间。';
      notify(warning);
    });
  }

  function stop() {
    if (!playing) return;
    const { audio, button } = playing;
    playing = null;
    button.textContent = '试听';
    audio.pause();
    URL.revokeObjectURL(audio.src);
    audio.remove();
  }

  function card(entry, ticket) {
    const { id, lines, regions, names, created, duration } = entry;
    const filename = '录音棚-' + created;
    const item = document.createElement('article');
    item.innerHTML = '<details><summary><strong></strong><span></span></summary><p></p></details>' +
      '<div class="history-actions"></div>';
    const spoken = lines.map(({ who, text }) => names[who] + '：' + text);
    item.querySelector('strong').textContent = spoken[0];
    item.querySelector('span').textContent = [
      new Date(created).toLocaleString('zh-CN'), time(duration), lines.length + ' 句',
    ].join(' · ');
    item.querySelector('p').textContent = spoken.join('\n');
    const actions = item.querySelector('.history-actions');

    function action(type, label, callback) {
      const button = document.createElement('button');
      button.dataset.historyAction = type;
      button.textContent = label;
      button.className = 'minor';
      button.onclick = async () => {
        status.textContent = warning;
        button.disabled = true;
        try {
          if (type === 'delete') return await callback();
          if (type === 'play' && playing?.button === button) return stop();
          const blob = await recording(id);
          if (!dialog.open || ticket !== session || !item.isConnected) return;
          if (!blob) throw Error('音频已被移除');
          await callback(blob, button);
        } catch {
          if (ticket === session) status.textContent = label + '失败，请重新打开成品库后再试。';
        } finally {
          button.disabled = false;
        }
      };
      actions.append(button);
    }
    action('play', '试听', async (blob, button) => {
      stop();
      const audio = new Audio(URL.createObjectURL(blob));
      audio.controls = true;
      playing = { id, audio, button };
      audio.onended = () => { if (playing?.audio === audio) stop(); };
      button.textContent = '停止';
      item.append(audio);
      try { await audio.play(); }
      catch (error) {
        if (playing?.audio !== audio) return;
        stop();
        throw error;
      }
    });
    action('wav', 'WAV', (blob) => download(filename + '.wav', blob));
    action('zip', '分轨 ZIP', async (blob) => {
      const samples = decodeWav(await blob.arrayBuffer());
      const zip = await studioBundle({ samples, regions }, lines, names);
      if (dialog.open && ticket === session && item.isConnected) download(filename + '.zip', zip);
    });
    action('delete', '删除', async () => {
      if (!confirm('删除这条成品及其台本记录？当前编辑中的台本不受影响。')) return;
      await remove(id);
      if (ticket !== session) return;
      if (playing?.id === id) stop();
      item.remove();
      if (!list.children.length) status.textContent = '成品库已清空。';
    });
    return item;
  }

  $('#studio-history').onclick = async () => {
    player.pause();
    stop();
    list.replaceChildren();
    const ticket = ++session;
    status.textContent = '正在读取…';
    dialog.showModal();
    try {
      await saving;
      const entries = await recent();
      if (ticket !== session) return;
      status.textContent = warning || (entries.length ? '' : '暂无成品。自定义台本生成整篇后会自动保存。');
      list.replaceChildren(...entries.reverse().map((entry) => card(entry, ticket)));
    } catch {
      if (ticket === session) status.textContent = '暂时无法读取成品库，请检查浏览器的本地存储权限。';
    }
  };
  dialog.onclose = () => {
    // Chrome queues close events. A previous visit may finish closing after a quick reopen.
    if (dialog.open) return;
    session++;
    stop();
    list.replaceChildren();
  };
  return { save };
}
