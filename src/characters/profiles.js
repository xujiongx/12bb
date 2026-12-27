import { names } from './actions.js';
import { labels, palette, sets, wearSet } from '../features/wardrobe/catalog.js';

// Profile IDs identify saved actors. The stage slot only determines choreography.
export const characterTemplates = {
  panda: { name: '黑耳熊', color: '#fffefd' },
  bear: { name: '圆耳熊', color: '#dfa889' },
  rabbit: { name: '长耳兔', color: '#ffe9e5' },
  cat: { name: '虎斑猫', color: '#ffc280' },
  puppy: { name: '垂耳犬', color: '#fff1cb' },
  fawn: { name: '梅花鹿', color: '#d99770' },
  fox: { name: '赤狐信使', color: '#ed824d' },
  otter: { name: '海獭船长', color: '#ad7353' },
  dragon: { name: '云朵小龙', color: '#75d6bd' },
};

function preset(id, name, template, outfit, voiceId) {
  const choices = Array.isArray(outfit) ? outfit : wearSet(sets[outfit]);
  return Object.freeze({
    type: '12bb-character',
    version: 1,
    id,
    name,
    template,
    color: characterTemplates[template].color,
    voiceId,
    choices: Object.freeze(choices.map(Object.freeze)),
    action: 0,
  });
}
export const builtInCharacters = Object.freeze([
  preset('yier', '一二', 'panda', 0, 'yier'),
  preset('bubu', '布布', 'bear', 3, 'bubu'),
  preset('cotton', '棉糖', 'rabbit', 5, 'nova'),
  preset('mango', '芒果', 'cat', 2, 'bolt'),
  preset('toast', '吐司', 'puppy', 4, 'fm'),
  preset('maple', '枫枫', 'fawn', 1, 'moss'),
  preset(
    'yoyo',
    '柚柚',
    'fox',
    [
      [14, 9],
      [14, 9],
      [14, 0],
    ],
    'yoyo',
  ),
  preset('bobo', '泊泊', 'otter', 9, 'bobo'),
  preset(
    'sprout',
    '青芽',
    'dragon',
    [
      [7, 4],
      [5, 2],
      [11, 4],
    ],
    'sprout',
  ),
]);

const isIndex = (array, index) => Number.isInteger(index) && index >= 0 && index < array.length;
const isId = (id) => typeof id === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(id);

export function validateChoices(choices) {
  if (!Array.isArray(choices) || choices.length !== labels.length)
    throw Error('角色需要完整的服装、头饰和配饰。');
  return labels.map((items, k) => {
    const pair = choices[k];
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !isIndex(items, pair[0]) ||
      !isIndex(palette, pair[1])
    ) {
      throw Error('角色包里的单品或配色编号无效，请核对素材库版本。');
    }
    return [pair[0], pair[1]];
  });
}

// Rebuild from known fields only. Parsed data is never merged into a live Three object.
export function validateCharacter(value) {
  if (value?.type !== '12bb-character' || value.version !== 1)
    throw Error('请选择 12bb 第一版角色包。');
  const { type, version, id, name, template, color, voiceId = null, choices, action } = value;
  if (!isId(id)) throw Error('角色标识无效。');
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 16 ||
    /[\\/:*?"<>|\x00-\x1f]/.test(name)
  ) {
    throw Error('请填写 1 至 16 个字的角色名，避开文件名特殊字符。');
  }
  if (typeof template !== 'string' || !Object.hasOwn(characterTemplates, template))
    throw Error('没有这个角色模板。');
  if (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) throw Error('角色毛色无效。');
  if (voiceId !== null && !isId(voiceId)) throw Error('音色标识无效。');
  if (!isIndex(names, action)) throw Error('角色动作编号无效。');
  return {
    type,
    version,
    id,
    name: name.trim(),
    template,
    color: color.toLowerCase(),
    voiceId,
    choices: validateChoices(choices),
    action,
  };
}
