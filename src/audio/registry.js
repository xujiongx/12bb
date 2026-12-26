// No DOM or recording imports here. Script editors only need this small catalogue.
export const effects = { dry: '自然', radio: '复古电台', robot: '机器人', echo: '山谷回声', fairy: '星光和声' };
export const avatars = ['bear', 'brown', 'radio', 'robot', 'leaf', 'star'];
export const builtins = [
  ['yier', '一二', 'yier', ['甜美', '轻快'], 'bear', 1, 0, 'dry'],
  ['bubu', '布布', 'bubu', ['温暖', '憨厚'], 'brown', 1, 0, 'dry'],
  ['fm', '晚安电台', 'bubu', ['旁白', '复古'], 'radio', 0.9, -4, 'radio'],
  ['bolt', '小电波', 'bubu', ['机械', '科幻'], 'robot', 1, -2, 'robot'],
  ['moss', '林间向导', 'bubu', ['低沉', '回声'], 'leaf', 0.95, -6, 'echo'],
  ['nova', '星铃', 'yier', ['精灵', '轻快'], 'star', 1.1, 3, 'fairy'],
].map(([id, name, source, tags, avatar, speed, pitch, effect]) => Object.freeze({
  id, name, source, tags: Object.freeze(tags), avatar, speed, pitch, effect, version: 1,
  duration: source === 'yier' ? 7.3 : 7, builtin: true, revision: 0,
}));

export const voiceNames = Object.create(null);
const voices = new Map();
let revision = 0;
export const voiceRevision = () => revision;
export const getVoice = (id) => voices.get(id);
export const listVoices = () => Array.from(voices.values());
export const newVoiceId = () => 'v-' + Array.from(crypto.getRandomValues(new Uint8Array(12)),
  (v) => v.toString(16).padStart(2, '0')).join('');

export function checkName(profile, replacing = false) {
  const current = getVoice(profile.id);
  if (current && (!replacing || current.builtin)) throw Error('这个声音 ID 已在库里，请另存为新声音。');
  if (listVoices().some((item) => item.name === profile.name && item.id !== profile.id)) {
    throw Error('库里已有同名声音，请换一个名字。');
  }
}

export function registerVoice(profile) {
  const item = Object.freeze({ ...profile, tags: Object.freeze([...profile.tags]), revision: ++revision });
  voices.set(item.id, item);
  voiceNames[item.id] = item.name;
  return item;
}
export function unregisterVoice(id) {
  if (!voices.has(id) || voices.get(id).builtin) return;
  voices.delete(id);
  delete voiceNames[id];
  revision++;
}
for (const item of builtins) {
  voices.set(item.id, item);
  voiceNames[item.id] = item.name;
}
