// No DOM or recording imports here. Script editors only need this small catalogue.
export const effects = { dry: '自然', radio: '复古电台', robot: '机器人', echo: '山谷回声', fairy: '星光和声' };
export const avatarLabels = {
  star: '星星', leaf: '嫩芽', radio: '电台', robot: '机器人', bear: '黑耳熊', brown: '棕熊',
  rabbit: '长耳兔', cat: '虎斑猫', puppy: '垂耳犬', fawn: '梅花鹿',
  fox: '赤狐', otter: '海獭', dragon: '云朵小龙',
};
export const avatars = Object.keys(avatarLabels);
export const builtins = [
  ['yier', '一二', ['甜美', '轻快'], 'bear', 7.3],
  ['bubu', '布布', ['温暖', '憨厚'], 'brown', 7],
  ['fm', '晚安电台', ['吐司', '温柔'], 'puppy', 6.085],
  ['bolt', '小电波', ['芒果', '机灵'], 'cat', 2.985],
  ['moss', '林间向导', ['枫枫', '沉静'], 'fawn', 3.025],
  ['nova', '星铃', ['棉糖', '甜软'], 'rabbit', 2.64],
  ['yoyo', '柚柚', ['赤狐信使', '爽朗'], 'fox', 4.385],
  ['bobo', '泊泊', ['海獭船长', '沉稳'], 'otter', 6.98],
  ['sprout', '青芽', ['云朵小龙', '俏皮'], 'dragon', 4.145],
].map(([id, name, tags, avatar, duration]) => Object.freeze({
  id, name, source: id, tags: Object.freeze(tags), avatar, duration,
  speed: 1, pitch: 0, effect: 'dry', version: 1, builtin: true, revision: 0,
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
