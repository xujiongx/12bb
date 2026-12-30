import { suggestedPitch } from './phrases.js';
import { mountClips } from './clips.js';
import template from './page.html?raw';
import './voices.css';
import { icon } from '../../ui/icons.js';
import { voicePortrait } from '../../ui/voice-avatars.js';
import { canSave, saveVoice, removeVoice, libraryWarnings } from '../../audio/library.js';
import { listVoices, getVoice, newVoiceId, effects, avatarLabels } from '../../audio/registry.js';
import { decodeVoicePack, encodeVoicePack, validateVoice, convertRecording, maxPackBytes } from '../../audio/voice-pack.js';
import { dispose, resolveVoice } from '../../audio/synthesizer.js';
import { renderLine } from '../../audio/generate.js';
import { rate, wav } from '../../audio/wav.js';
import { createPlayback } from '../../audio/playback.js';
import { stylize } from '../../audio/effects.js';

const signed = (n) => (n > 0 ? '+' : '') + n;
const speedLabel = (n) => Number(n).toFixed(2) + '×';

async function download({ profile, samples }) {
  const data = await encodeVoicePack(profile, samples);
  const file = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = profile.name + '.voice.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function mount(root) {
  root.innerHTML = template;
  const $ = (name) => root.querySelector('#voice-' + name);
  for (const btn of root.querySelectorAll('[data-symbol]')) {
    btn.insertAdjacentHTML('afterbegin', icon(btn.dataset.symbol));
  }
  for (const [id, name] of Object.entries(avatarLabels)) $('avatar').add(new Option(name, id));
  for (const [id, name] of Object.entries(effects)) $('effect').add(new Option(name, id));
  if (libraryWarnings.length) {
    $('warning').textContent = libraryWarnings.join(' · ');
    $('warning').hidden = false;
  }
  const dialog = $('dialog');
  const audio = $('audio');
  const original = $('original');
  const hint = $('hint');
  let category = 'all', listening, generation = 0, timer, idle;
  let draftId, previous, samples, pending = false;

  function notify(text) {
    $('status').textContent = text;
    $('status').hidden = !text;
    clearTimeout(timer);
    timer = setTimeout(() => $('status').hidden = true, 4500);
  }
  const previews = new WeakMap();
  const playback = createPlayback(clearButton, () => {
    clearButton();
    const message = '播放失败，请检查浏览器的声音设置。';
    if (dialog.open) hint.textContent = message;
    else notify(message);
  });
  function clearButton() {
    if (!listening) return;
    listening.innerHTML = icon('play', 16) + '试听';
    listening.closest('article').classList.remove('playing');
    listening = null;
  }
  const clips = mountClips(root, { stop, notify, edit: editClip });
  function stop(except) {
    if (clips !== except) clips.pause();
    if (original !== except) original.pause();
    generation++;
    if (audio !== except) audio.pause();
    playback.stop();
    clearButton();
  }
  for (const player of [audio, original]) {
    player.onplay = () => {
      if (pending) player.pause();
      else if (!player.paused) stop(player);
    };
  }
  function card(profile) {
    const item = document.createElement('article');
    const { id, name, builtin, tags, avatar, source, effect, duration, speed, pitch } = profile;
    item.dataset.voice = id;
    item.dataset.avatar = avatar;
    // Only fixed artwork and icons use HTML. All imported strings are text nodes.
    item.innerHTML = '<div class="v-card-top"><div class="v-avatar">' + voicePortrait(avatar) +
      '</div><div><h3></h3><p></p></div><small></small></div><div class="v-details"></div>' +
      '<div class="v-actions"><button class="v-listen">' + icon('play', 16) + '试听</button></div>';
    const find = (sel) => item.querySelector(sel);
    find('h3').textContent = name;
    find('p').textContent = tags.join(' · ') || effects[effect];
    const label = id === 'yier' || id === 'bubu' ? '原声' : '设计';
    find('small').textContent = source ? (id === source ? label : '效果') : builtin ? '仓库' : '我的';
    const origin = source && id !== source ? '取自' + getVoice(source).name : duration.toFixed(1) + ' 秒';
    find('.v-details').textContent = [origin, effects[effect], speedLabel(speed), signed(pitch) + ' 半音'].join('  ·  ');
    const actions = find('.v-actions');
    const listen = find('.v-listen');
    listen.onclick = async () => {
      const same = listening === listen;
      stop();
      if (same) return;
      const ticket = generation;
      listening = listen;
      listen.innerHTML = icon('pause', 16) + '停止';
      item.classList.add('playing');
      try {
        playback.unlock();
        let clip = previews.get(profile);
        if (!clip) {
          const { samples } = await resolveVoice(profile);
          if (generation !== ticket) return;
          clip = playback.prepare(stylize(samples, profile));
          // Personal recordings must still be checked for edits in other tabs.
          if (source) previews.set(profile, clip);
        }
        playback.play(clip);
      } catch (error) {
        if (generation !== ticket) return;
        clearButton();
        notify(error.message);
      }
    };
    function action(text, callback, title = text) {
      const btn = document.createElement('button');
      btn.textContent = text;
      btn.title = title;
      btn.onclick = async () => {
        stop();
        const ticket = generation;
        try { await callback(ticket); }
        catch (error) { notify(error.message); }
      };
      actions.append(btn);
    }
    action(builtin ? '用它新建' : '编辑', async (ticket) => {
      const draft = await resolveVoice(profile);
      if (ticket !== generation) return;
      if (builtin) draft.profile = { ...draft.profile, name: '', id: newVoiceId() };
      openEditor(draft, builtin ? null : profile);
    });
    if (!source) action('导出', async () => download(await resolveVoice(profile)), '导出声音包');
    if (!builtin) action('删除', async () => {
      if (!confirm('确定删除「' + name + '」吗？使用它的台词需重新选择声音。建议先导出备份。')) return;
      await removeVoice(profile);
      render();
      notify('已删除「' + name + '」');
    });
    return item;
  }
  function render() {
    stop();
    const search = $('search').value.trim().toLowerCase();
    const items = listVoices().filter((v) =>
      (category === 'all' || (category === 'builtin') === Boolean(v.builtin)) &&
      [v.name, ...v.tags, effects[v.effect]].some((s) => s.toLowerCase().includes(search)),
    );
    for (const tab of $('tabs').children) tab.setAttribute('aria-pressed', String(tab.dataset.kind === category));
    $('cards').replaceChildren(...items.sort((a, b) => Number(!!a.builtin) - Number(!!b.builtin)).map(card));
    $('none').hidden = items.length > 0;
  }
  for (const tab of $('tabs').children) tab.onclick = () => { category = tab.dataset.kind; render(); };
  $('search').oninput = render;

  function sliders() {
    $('pitch-value').textContent = signed(+$('pitch').value) + ' 半音';
    $('speed-value').textContent = speedLabel($('speed').value);
  }
  $('pitch').oninput = $('speed').oninput = sliders;
  function recording(clip, label) {
    samples = clip;
    audio.pause();
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.removeAttribute('src');
    audio.hidden = !clip;
    if (clip) audio.src = URL.createObjectURL(wav(clip));
    $('source').textContent = clip
      ? label + ' · ' + (clip.length / rate).toFixed(1) + ' 秒 · 24 kHz 单声道'
      : '请选 2 至 15 秒的单人清晰录音，推荐 5 至 10 秒。';
    $('upload').lastChild.textContent = clip ? '替换录音' : '选取录音';
  }
  function lock(busy, testing = false) {
    pending = busy;
    $('form').querySelector('fieldset').disabled = busy;
    $('backup').disabled = busy;
    $('save').disabled = busy || !canSave();
    $('cancel').hidden = !testing;
    $('close').disabled = busy && !testing;
  }
  function openEditor(draft, existing, message) {
    stop();
    notify('');
    previous = existing;
    const data = draft?.profile;
    draftId = data?.id ?? newVoiceId();
    $('form').reset();
    $('comparison').hidden = true;
    original.removeAttribute('src');
    original.load();
    $('title').textContent = existing ? '编辑声音' : '新建声音';
    for (const key of ['name', 'avatar', 'speed', 'pitch', 'effect', 'transcript']) {
      if (data) $(key).value = data[key];
    }
    $('tags').value = data?.tags.join('、') ?? '';
    recording(draft?.samples, '参考录音');
    sliders();
    hint.textContent = message || '录音仅在本机处理，请使用已获授权的声音。';
    lock(false);
    dialog.scrollTop = 0;
    dialog.showModal();
    $('name').focus();
  }
  function readDraft() {
    if (!samples) throw Error('请先选择参考录音。');
    const profile = validateVoice({
      type: '12bb-voice', version: 1, id: draftId, name: $('name').value,
      tags: $('tags').value.split(/[\s，、,]+/).filter(Boolean), transcript: $('transcript').value,
      speed: +$('speed').value, pitch: +$('pitch').value, effect: $('effect').value, avatar: $('avatar').value,
    });
    return { profile, samples };
  }
  async function editClip(item, url, recording) {
    stop();
    const ticket = generation;
    const builtin = getVoice(item.role === '一二' ? 'yier' : 'bubu');
    try {
      const draft = recording
        ? { samples: recording, profile: { ...builtin, transcript: '' } }
        : await resolveVoice(builtin);
      if (ticket !== generation) return;
      const source = recording ? '小布一二' : '内置试配';
      const pitch = recording ? 0 : suggestedPitch(item);
      draft.profile = { ...draft.profile, id: newVoiceId(), name: item.role + '·' + item.id, pitch,
        tags: [source, item.id, item.scene] };
      openEditor(draft, null, recording
        ? '请核对授权，听写单人录音后再试读。若只有拟声，请换用清晰的授权录音。'
        : '本次试配使用内置' + item.role + '的参考录音。可改写试读台词，或替换为授权录音。');
      $('source').textContent = source + ' · ' + item.id + ' · ' + $('source').textContent;
      if (!recording) {
        $('comparison').hidden = false;
        $('clip-info').textContent = item.id + ' · ' + item.story + ' · 仅作对照，试读使用上方录音。';
        original.src = url;
      }
      if (item.usage === '常用语') $('text').value = item.text;
    } catch (error) { if (ticket === generation) notify(error.message); }
  }
  $('new').onclick = () => openEditor();
  $('import').onclick = () => $('pack').click();
  $('pack').onchange = async () => {
    const [file] = $('pack').files;
    if (!file) return;
    $('pack').value = '';
    stop();
    const ticket = generation;
    try {
      if (file.size > maxPackBytes) throw Error('文件过大，请选择导出的声音包。');
      const pack = JSON.parse(await file.text());
      if (ticket !== generation) return;
      const draft = decodeVoicePack(pack);
      const conflict = getVoice(draft.profile.id);
      if (conflict) draft.profile.id = newVoiceId();
      openEditor(draft, null, conflict ? '此 ID 已存在，将另存为新声音。请填写新名称。' : '已读取声音包，请核对后保存。');
    } catch (error) { notify(error instanceof SyntaxError ? '文件格式错误，请选择声音包 JSON。' : error.message); }
  };
  $('upload').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const [file] = $('file').files;
    if (!file) return;
    $('file').value = '';
    stop();
    const ticket = generation;
    lock(true);
    try {
      const converted = await convertRecording(file);
      if (ticket !== generation) return;
      recording(converted, file.name);
      hint.textContent = '已载入录音，请核对逐字稿。';
    } catch (error) { hint.textContent = error.message; }
    finally { lock(false); }
  };
  $('backup').onclick = async () => {
    try { await download(readDraft()); hint.textContent = '已导出声音包，包内含完整录音。'; }
    catch (error) { hint.textContent = error.message; }
  };
  $('form').onsubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    try {
      const { profile, samples } = readDraft();
      lock(true);
      await saveVoice(profile, samples, previous);
      dialog.close();
      category = 'all';
      $('search').value = '';
      render();
      notify('已保存「' + profile.name + '」，可在录音棚选用。');
    } catch (error) { hint.textContent = error.message; }
    finally { lock(false); }
  };
  $('test').onclick = async () => {
    stop();
    const ticket = generation;
    clearTimeout(idle);
    try {
      const draft = readDraft();
      playback.unlock();
      lock(true, true);
      hint.textContent = '正在准备试读…';
      const samples = await renderLine(draft, $('text').value, 1, ({ fraction, index, count }) => {
        hint.textContent = fraction < 1 ? '正在加载模型 ' + Math.round(fraction * 100) + '%'
          : '正在本机试读 ' + index + '/' + count + '，可能需要几十秒。';
      });
      if (generation !== ticket) return;
      hint.textContent = '已完成试读。调整参数后可再次试读。';
      playback.play(playback.prepare(samples));
    } catch (error) {
      if (generation === ticket) hint.textContent = error.name === 'AbortError' ? '已取消试读。' : error.message;
    } finally {
      if (generation === ticket) { lock(false); idle = setTimeout(dispose, 180000); }
    }
  };
  $('cancel').onclick = dispose;
  $('close').onclick = () => dialog.close();
  dialog.oncancel = (e) => { if ($('close').disabled) e.preventDefault(); };
  function reset() {
    stop();
    clearTimeout(idle);
    dispose();
    recording(null);
    lock(false);
  }
  dialog.onclose = () => {
    if (!dialog.open && !root.hidden) reset();
  };
  render();
  return {
    pause() { if (dialog.open) dialog.close(); reset(); notify(''); },
    resume: render,
  };
}
