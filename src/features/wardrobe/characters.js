import '../../styles/wardrobe/characters.css';
import { getVoice, listVoices } from '../../audio/registry.js';
import { createAudition } from '../../audio/audition.js';
import { icon } from '../../ui/icons.js';
import {
  builtInCharacters,
  characterTemplates,
  validateCharacter,
} from '../../characters/profiles.js';
import { names } from '../../characters/actions.js';
import { labels, hueNames } from './catalog.js';
import { characterPortrait } from './portraits.js';
import { updatedProfile } from './cast.js';

const key = '12bb:characters:1';
const bundled = [...builtInCharacters];
const warnings = [];
const builtIn = (id) => bundled.some((profile) => profile.id === id);
const conflict = (profile) => bundled.some((p) => p.id === profile.id || p.name === profile.name);
// Parse bundled JSON like a dropped file so one malformed pack cannot break the build.
const packs = import.meta.glob('/assets/characters/*.character.json', {
  eager: true,
  query: '?raw',
  import: 'default',
});
for (const [path, data] of Object.entries(packs)) {
  try {
    const profile = validateCharacter(JSON.parse(data));
    if (conflict(profile)) throw Error('角色名或标识重复。');
    bundled.push(profile);
  } catch (error) {
    const reason = error instanceof SyntaxError ? '文件格式有误。' : error.message;
    warnings.push(path.split('/').at(-1) + ' · ' + reason);
  }
}
const newId = () =>
  'c-' +
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');

function load() {
  const profiles = JSON.parse(localStorage.getItem(key) ?? '[]').map(validateCharacter);
  for (const field of ['id', 'name']) {
    if (new Set(profiles.map((p) => p[field])).size !== profiles.length)
      throw Error('本地角色发生冲突。');
  }
  return profiles;
}

// A draft and the two on-stage snapshots are independent. Check the stored
// collection again at commit so another tab's changes are never silently lost.
function commit(before, after) {
  try {
    if (JSON.stringify(load()) !== JSON.stringify(before))
      return '角色库已更新，请重新打开后再编辑。';
    localStorage.setItem(key, JSON.stringify(after));
  } catch {
    return '无法保存到本机。请检查可用空间和浏览器存储权限，可先导出角色包。';
  }
}

export function createCharacterLibrary({ controls, state, replace }) {
  const { $, mark, notify } = controls;
  const dialog = $('#characters');
  const search = $('#character-search');
  const template = $('#character-template');
  const color = $('#character-color');
  const name = $('#character-name');
  const voice = $('#character-voice');
  const action = $('#character-action');
  const hint = $('#character-hint');
  const file = $('#character-file');
  for (const [id, item] of Object.entries(characterTemplates))
    template.add(new Option(item.name, id));
  names.forEach((label, index) => action.add(new Option(label, index)));
  let draft, local, slot;
  let session = 0;
  const all = () => [...bundled, ...local];
  const live = () => ({
    ...state.characters[slot],
    choices: state.choices[slot],
    action: state.moves[slot],
  });
  function message(text, problem = false) {
    hint.textContent = text;
    hint.classList.toggle('warning', problem);
  }
  const listen = $('#character-listen');
  const audition = createAudition((playing) => {
    mark(listen, playing);
    listen.innerHTML = playing ? icon('pause', 12) + '停止' : icon('play', 12) + '试听';
    listen.disabled = !getVoice(voice.value);
  }, (error) => message(error.message, true));
  voice.onchange = audition.stop;
  function closeLibrary() {
    audition.stop();
    dialog.close();
  }
  dialog.oncancel = audition.stop;
  dialog.onclose = () => {
    // A queued close from an earlier visit must not stop a new audition.
    if (!dialog.open && audition.active) audition.stop();
  };
  listen.onclick = () => {
    if (audition.active) audition.stop();
    else audition.play(voice.value);
  };
  function drawList() {
    const list = $('#character-list');
    list.replaceChildren();
    const query = search.value.trim().toLowerCase();
    for (const profile of [...local.filter((item) => !conflict(item)), ...bundled]) {
      if (!(profile.name + characterTemplates[profile.template].name).toLowerCase().includes(query))
        continue;
      const button = document.createElement('button');
      button.dataset.character = profile.id;
      button.title = profile.name;
      button.innerHTML = characterPortrait(profile);
      const label = document.createElement('span');
      label.textContent = profile.name;
      button.append(label);
      mark(button, profile.id === draft.id);
      // Explicit selection always restores the library entry. Opening the dialog
      // directly is the separate way to edit or export the current stage look.
      button.onclick = () => select(profile);
      list.append(button);
    }
    if (!list.childElementCount) list.textContent = '没有找到匹配的角色';
  }
  function paint() {
    $('#character-preview').innerHTML = characterPortrait({
      template: template.value,
      color: color.value,
    });
    const pieces = draft.choices.map(([item, hue], i) => {
      const label = document.createElement('span');
      label.textContent = labels[i][item] + (item ? ' · ' + hueNames[hue] : '');
      return label;
    });
    $('#character-look').replaceChildren(...pieces);
  }
  function select(input) {
    draft = validateCharacter(input);
    const locked = builtIn(draft.id);
    const exists = !locked && local.some((item) => item.id === draft.id);
    name.value = draft.name;
    template.value = draft.template;
    color.value = draft.color;
    voice.replaceChildren(new Option('不关联', ''));
    const voices = listVoices();
    for (const item of voices) voice.add(new Option(item.name, item.id));
    if (draft.voiceId && !voices.some((item) => item.id === draft.voiceId)) {
      voice.add(new Option('未安装的音色', draft.voiceId));
    }
    voice.value = draft.voiceId ?? '';
    audition.stop();
    action.value = draft.action;
    name.readOnly = locked;
    template.disabled = color.disabled = voice.disabled = locked;
    $('#cast-status').textContent = locked
      ? '只读角色 · 点「新角色」复制修改'
      : exists
        ? '本机角色'
        : '新角色 · 尚未保存';
    $('#character-apply').textContent = locked ? '上场' : '保存并上场';
    $('#character-delete').hidden = !exists;
    message('角色包包含外观、穿搭、动作和音色 ID。自定义录音请在声音库另行导出。');
    drawList();
    paint();
  }
  function read() {
    const profile = validateCharacter({
      ...draft,
      name: name.value,
      template: template.value,
      color: color.value,
      voiceId: voice.value || null,
      action: Number(action.value),
    });
    if (!builtIn(profile.id) && all().some((p) => p.name === profile.name && p.id !== profile.id)) {
      throw Error('角色库已有这个名字，请换一个。');
    }
    return profile;
  }
  function editCopy(source, importing) {
    const id = importing && !all().some((p) => p.id === source.id) ? source.id : newId();
    let candidate = source.name;
    for (let i = 1; all().some((p) => p.name === candidate); i++) {
      const suffix = '副本' + (i === 1 ? '' : i);
      candidate = source.name.slice(0, 16 - suffix.length) + suffix;
    }
    select({ ...source, id, name: candidate });
    name.focus();
    name.select();
    if (importing)
      message(
        source.id === id
          ? '导入成功，点「保存并上场」加入本机角色库。'
          : '角色标识已存在，已创建副本，不会覆盖原角色。',
      );
  }
  function run(callback) {
    try {
      callback(read());
    } catch (error) {
      message(error.message, true);
    }
  }
  $('#open-characters').onclick = () => {
    slot = state.actor;
    session++;
    search.value = '';
    $('#cast-slot').textContent = slot === 0 ? '左侧' : '右侧';
    let unavailable = false;
    try {
      local = load();
    } catch {
      local = [];
      unavailable = true;
    }
    const entrance = state.characters[slot];
    const updated = builtIn(entrance.id) ? undefined : updatedProfile(entrance, local);
    select(updated ?? live());
    if (updated)
      message('该角色在其他位置更新过，已读取最新保存的版本。可点「套用台上搭配」取回当前穿搭。');
    else if (unavailable) message('本机角色暂时无法读取，可使用内置角色或导出角色包。', true);
    else if (warnings.length) message('部分仓库角色未载入。' + warnings[0], true);
    else if (local.some(conflict))
      message('同名或相同 ID 的仓库角色优先显示，本机记录仍保留。', true);
    dialog.showModal();
    $('#character-list [aria-pressed="true"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  };
  $('#character-close').onclick = closeLibrary;
  search.oninput = drawList;
  template.onchange = () => {
    color.value = characterTemplates[template.value].color;
    paint();
  };
  color.oninput = paint;
  $('#character-copy').onclick = () => {
    draft.choices = validateCharacter(live()).choices;
    paint();
  };
  $('#character-new').onclick = () => run((source) => editCopy(source, false));
  $('#character-import').onclick = () => file.click();
  file.onchange = async () => {
    const source = file.files[0];
    file.value = '';
    if (!source) return;
    const id = session;
    try {
      if (source.size > 64 * 1024) throw Error('角色包应为 64 KB 以内的 JSON 配置文件。');
      const text = await source.text();
      if (id === session && dialog.open) editCopy(validateCharacter(JSON.parse(text)), true);
    } catch (error) {
      if (id === session)
        message(
          error instanceof SyntaxError ? '角色包不是有效的 JSON 文件。' : error.message,
          true,
        );
    }
  };
  $('#character-export').onclick = () =>
    run((profile) => {
      const link = document.createElement('a');
      link.download = profile.name + '.character.json';
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  $('#character-delete').onclick = () => {
    if (
      builtIn(draft.id) ||
      !confirm('删除本机角色「' + draft.name + '」？舞台上的该角色将恢复默认形象。')
    )
      return;
    const remaining = local.filter((p) => p.id !== draft.id);
    const error = commit(local, remaining);
    if (error) return message(error, true);
    local = remaining;
    for (const i of [0, 1]) {
      if (state.characters[i].id === draft.id) replace(i, builtInCharacters[i]);
    }
    select(live());
    message('已删除本机角色。');
  };
  $('#character-apply').onclick = () =>
    run((profile) => {
      if (!builtIn(profile.id)) {
        const updated = [profile, ...local.filter((p) => p.id !== profile.id)];
        const error = commit(local, updated);
        if (error) return message(error, true);
      }
      replace(slot, profile);
      closeLibrary();
      notify(profile.name + '已在' + (slot ? '右侧' : '左侧') + '上场');
    });
  return closeLibrary;
}
