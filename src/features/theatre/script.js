import { names } from '../studio/presets.js';
import { parseScript, formatScript } from '../studio/script.js';
import { speechText } from '../../audio/text.js';
import { lines } from './episode.js';

export const scenes = { porch: '小木屋', field: '草莓园', lake: '夕阳湖畔' };
export const cameras = { pair: '双人', close: '特写', wide: '全景', push: '推近' };
export const actions = {
  talk: '交谈',
  ask: '歪头',
  wave: '挥手',
  jump: '蹦跳',
  walk: '散步',
  love: '爱心',
  hug: '贴贴',
  basket: '提篮子',
  pick: '摘草莓',
  peek: '看篮子',
  shy: '害羞',
  stop: '等等',
  give: '递草莓',
  split: '分草莓',
  eat: '吃草莓',
};
export const players = { ...names, silent: '无对白' };
export const sampleTitle = '最后一颗草莓';
export function episode() {
  const cut = (row, scene, action, camera = 'pair') => ({
    ...(typeof row === 'number' ? lines[row] : { who: 'silent', seconds: row.seconds, text: '' }),
    scene,
    action,
    camera,
  });
  return [
    cut(0, 'porch', 'ask', 'push'),
    cut(1, 'porch', 'basket', 'close'),
    cut({ seconds: 2.25 }, 'field', 'walk', 'wide'),
    cut({ seconds: 2.35 }, 'field', 'pick', 'push'),
    cut(2, 'field', 'peek', 'pair'),
    cut(3, 'field', 'shy', 'close'),
    cut(4, 'field', 'give', 'push'),
    cut(5, 'field', 'stop', 'pair'),
    cut(6, 'lake', 'split', 'push'),
    cut({ seconds: 1.85 }, 'lake', 'eat'),
    cut(7, 'lake', 'ask', 'close'),
    cut(8, 'lake', 'love', 'pair'),
    cut({ seconds: 2.65 }, 'lake', 'hug', 'wide'),
  ];
}
function stage(line, previous, index) {
  let scene = previous || 'porch';
  const text = line.text;
  if (/夕阳|湖|傍晚|日落/.test(text)) scene = 'lake';
  else if (/草莓园|果园|田野/.test(text)) scene = 'field';
  else if (/回家|木屋|出发/.test(text)) scene = 'porch';
  const action = /贴贴|抱抱/.test(text)
    ? 'hug'
    : /一人一半/.test(text)
    ? 'split'
    : /摘草莓/.test(text)
    ? 'pick'
    : /篮子/.test(text)
    ? 'basket'
    : /你好|再见|拜拜/.test(text)
    ? 'wave'
    : /喜欢|爱你/.test(text)
    ? 'love'
    : /[?？]/.test(text)
    ? 'ask'
    : /[!！]/.test(text)
    ? 'jump'
    : 'talk';
  return { ...line, scene, action, camera: ['pair', 'close', 'push', 'pair'][index % 4] };
}
export function newShot(previous, silent = false) {
  return {
    who: silent ? 'silent' : previous?.who === 'yier' ? 'bubu' : 'yier',
    text: '',
    seconds: 2,
    scene: previous?.scene || 'porch',
    action: silent ? 'walk' : 'talk',
    camera: silent ? 'wide' : 'pair',
  };
}

export function validateScene(shot, i) {
  if (
    ![players, scenes, actions, cameras].every((map, n) =>
      Object.hasOwn(map, [shot.who, shot.scene, shot.action, shot.camera][n]),
    )
  )
    throw Error('第 ' + (i + 1) + ' 镜的角色或分镜设置无效');
  if (shot.who === 'silent') {
    if (!(Number.isFinite(shot.seconds) && shot.seconds >= 0.5 && shot.seconds <= 15))
      throw Error('第 ' + (i + 1) + ' 镜的无对白时长应为 0.5 至 15 秒');
  } else if (
    typeof shot.text !== 'string' ||
    !speechText(shot.text).length ||
    shot.text.length > 120
  )
    throw Error('第 ' + (i + 1) + ' 镜请填写可朗读的台词，最多 120 字');
}

// Plain studio dialogue is accepted as-is. Optional directions are parsed
// separately and never enter the speech synthesizer or subtitle string.
export function readScript(text) {
  const result = [];
  function pick(options, word, i) {
    const entry = Object.entries(options).find(([, v]) => v === word.trim());
    if (!entry) throw Error('第 ' + (i + 1) + ' 行无法识别「' + word + '」');
    return entry[0];
  }
  const rows = text
    .replace(/(?<!\\)\\(?=[ \t　]*(?:一二|布布)[ \t　]*[:：])/g, '\n')
    .split(/\r\n?|\n/);
  rows.forEach((raw, i) => {
    const row = raw.trim();
    if (!row) return;
    const match = row.match(/^(?:【([^】]+)】\s*)?(.*)$/u);
    const silent = match[2].match(/^无对白\s*[:：]\s*([\d.]+)\s*秒?$/);
    let line;
    if (silent) line = { who: 'silent', seconds: Number(silent[1]), text: '' };
    else {
      try {
        [line] = parseScript(match[2]);
      } catch (e) {
        throw Error(e.message.replace('第 1 行', '第 ' + (i + 1) + ' 行'));
      }
    }
    const shot = stage(line, result.at(-1)?.scene, result.length);
    if (match[1]) {
      const tokens = match[1].split('/');
      if (tokens.length !== 3) throw Error('第 ' + (i + 1) + ' 行请按【场景/动作/景别】填写');
      shot.scene = pick(scenes, tokens[0], i);
      shot.action = pick(actions, tokens[1], i);
      shot.camera = pick(cameras, tokens[2], i);
    }
    validateScene(shot, result.length);
    result.push(shot);
  });
  if (!result.length) throw Error('请先写下剧本，每行一个镜头。');
  return result;
}
export function writeScript(shots) {
  return shots
    .map((shot, i) => {
      validateScene(shot, i);
      const directions = [scenes[shot.scene], actions[shot.action], cameras[shot.camera]].join('/');
      return (
        '【' +
        directions +
        '】' +
        (shot.who === 'silent' ? '无对白：' + shot.seconds + '秒' : formatScript([shot]))
      );
    })
    .join('\n');
}
