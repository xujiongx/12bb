import { rate, decodeWav } from '../../audio/wav.js';
import { phrases, favorites, toggleFavorite, favoritesKey, suggestedPitch } from './phrases.js';

const audio = import.meta.glob('/assets/一二布布语录/小布一二/*.wav', {
  eager: true, query: '?inline', import: 'default',
});

export function mountClips(root, { stop, edit, notify }) {
  const get = id => root.querySelector('#clips-' + id);
  const player = get('player');
  const list = get('list');
  const panel = get('panel');
  let current, url;

  function mark() {
    const saved = favorites().has(current.id);
    get('save').textContent = saved ? '★ 已收藏' : '☆ 收藏';
    get('save').setAttribute('aria-pressed', String(saved));
  }
  function select() {
    stop();
    current = phrases.get(list.value);
    get('detail').hidden = list.hidden = !current;
    get('empty').hidden = !!current;
    if (!current) {
      player.removeAttribute('src');
      player.load();
      return;
    }
    url = audio['/assets/一二布布语录/' + current.wav];
    player.src = url;
    get('download').href = url;
    get('download').download = current.wav.split('/').pop();
    const times = current.sourceMs.map(ms => (ms / 1000).toFixed(2)).join('–');
    get('origin').href = current.url;
    get('origin').textContent = current.story + ' · ' + times + ' 秒 ↗';
    get('note').textContent = current.transcription + ' · ' + current.note;
    get('reference').hidden = current.usage !== '常用语' || current.samples < 2 * rate ||
      current.samples > 15 * rate;
    const pitch = suggestedPitch(current);
    get('draft').textContent = '用内置' + current.role + '试配';
    get('pitch').textContent = (current.pitchHz ? '本句约 ' + current.pitchHz + ' Hz' : '参考同角色常用语') +
      ' · 建议音调 ' + (pitch > 0 ? '+' : '') + pitch + ' 半音，可调整';
    mark();
  }
  function filter() {
    const old = list.value;
    const role = get('role').value, kind = get('kind').value;
    const terms = get('query').value.trim().toLowerCase().split(/\s+/);
    const rows = kind === 'saved' ? [...favorites()].map(id => phrases.get(id)).filter(Boolean) : [...phrases.values()];
    const options = rows.filter(row => (!role || row.role === role) &&
      (!kind || kind === 'saved' || kind === row.usage) &&
      terms.every(term => [row.role, row.scene, row.text, row.story, row.id].join(' ').toLowerCase().includes(term)));
    list.replaceChildren(...options.map(row =>
      new Option([row.id, row.role, row.scene, row.text].join(' · '), row.id)));
    if (options.some(row => row.id === old)) list.value = old;
    select();
  }
  get('role').onchange = get('kind').onchange = filter;
  get('query').oninput = filter;
  list.onchange = select;
  panel.ontoggle = () => {
    if (!panel.open) player.pause();
    else filter();
  };
  window.addEventListener('storage', event => {
    if ((event.key === favoritesKey || event.key === null) && panel.open) {
      if (get('kind').value === 'saved' && !root.querySelector('dialog[open]')) filter();
      else if (current) mark();
    }
  });
  // Cancel any pending card preview, including a late IndexedDB read.
  player.onplay = () => { if (!player.paused) stop(player); };
  get('save').onclick = () => {
    if (!toggleFavorite(current.id)) notify('存储不可用，收藏仅在当前页面保留。');
    if (get('kind').value === 'saved') filter();
    else mark();
  };
  get('copy').onclick = async () => {
    const text = current.usage === '音效' ? current.text : current.role + '：' + current.text;
    try { await navigator.clipboard.writeText(text); notify('已复制 ' + text); }
    catch { window.prompt('请手动复制', text); }
  };
  get('draft').onclick = () => edit(current, url);
  get('reference').onclick = () => {
    try {
      const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0));
      edit(current, url, decodeWav(bytes));
    } catch { notify('参考片段无法读取。'); }
  };
  return player;
}
