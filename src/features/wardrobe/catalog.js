export const palette = [
  '#f37f96',
  '#ffbb46',
  '#84cba6',
  '#76afe5',
  '#b399e3',
  '#f35147',
  '#704c42',
  '#354e76',
  '#f59250',
  '#248a81',
  '#f6e2b6',
  '#434356',
];
export const labels = [
  [
    '经典原色',
    '草莓裙',
    '背带裤',
    '水手服',
    '连帽衫',
    '小蜜蜂',
    '樱花浴衣',
    '云朵睡衣',
    '棒球衫',
    '侦探风衣',
    '烘焙围裙',
    '星月裙',
  ],
  [
    '无头饰',
    '蝴蝶结',
    '贝雷帽',
    '小皇冠',
    '小雏菊',
    '小嫩芽',
    '花簪',
    '睡帽',
    '棒球帽',
    '侦探帽',
    '厨师帽',
    '星月帽',
  ],
  [
    '无配件',
    '圆眼镜',
    '小墨镜',
    '斜挎包',
    '围巾',
    '领结',
    '小团扇',
    '月亮链',
    '运动耳机',
    '相机',
    '胡萝卜包',
    '小翅膀',
  ],
];
export const colors = [
  [0, 0, 3, 3, 2, 1, 0, 3, 5, 1, 2, 4],
  [0, 5, 1, 1, 0, 2, 0, 3, 5, 1, 2, 4],
  [0, 6, 6, 1, 5, 5, 0, 3, 5, 6, 1, 4],
];

export const hueNames = [
  '樱花粉',
  '奶酪黄',
  '薄荷绿',
  '天空蓝',
  '香芋紫',
  '草莓红',
  '可可棕',
  '海军蓝',
  '蜜橘橙',
  '孔雀绿',
  '奶油杏',
  '墨灰',
];

export const sets = [
  { name: '樱花祭', items: [6, 6, 6] },
  { name: '晚安云朵', items: [7, 7, 7] },
  { name: '棒球小将', items: [8, 8, 8] },
  { name: '小侦探', items: [9, 9, 9] },
  { name: '面包师', items: [10, 10, 10] },
  { name: '星月精灵', items: [11, 11, 11] },
];
// Keep exported look IDs stable. Append collections without reordering the first 12 items.
// The three pieces in each collection are also available separately for mixing.
const collections = [
  ['雨天探险', '小雨衣', '渔夫帽', '小鸭伞', 1, 1, 3],
  ['森林花匠', '园艺裙', '草编帽', '向日葵', 9, 10, 1],
  ['极地来信', '绒边袄', '毛球帽', '爱心信', 5, 5, 0],
  ['远航船长', '船长制服', '船长帽', '望远镜', 7, 7, 6],
  ['星河宇航', '宇航服', '星球发箍', '推进器', 3, 4, 3],
  ['甜心派对', '糖果裙', '派对帽', '棒棒糖', 0, 0, 0],
  ['魔术时光', '燕尾服', '高礼帽', '星光棒', 11, 11, 4],
  ['暖冬驯鹿', '雪花毛衣', '驯鹿角', '铃铛', 9, 6, 5],
  ['新春送福', '唐装', '瓜皮帽', '小灯笼', 5, 5, 5],
  ['摇滚歌手', '皮夹克', '摇滚头巾', '麦克风', 11, 5, 4],
  ['梅雪迎春', '梅花袄裙', '梅花步摇', '如意香囊', 5, 5, 5],
  ['青玉祥云', '云纹锦袍', '青玉发冠', '盘长结', 9, 9, 5],
  ['锦鲤纳福', '锦鲤褂', '莲花冠', '双鱼佩', 8, 8, 5],
  ['瑞羊送福', '祥云羊绒袄', '卷角小羊帽', '金铃长命锁', 9, 9, 5],
  ['绒羊报春', '红梅羊绒袄裙', '梅花羊角发箍', '梅花璎珞', 5, 5, 0],
];
for (const entry of collections) {
  const items = labels.map((category, k) => {
    colors[k].push(entry[4 + k]);
    return category.push(entry[1 + k]) - 1;
  });
  sets.push({ name: entry[0], items });
}
export const setTab = labels.length;
export const tabs = [...labels, sets.map((s) => s.name)];
export const currentSet = (choices) =>
  sets.findIndex(({ items }) => items.every((id, k) => id === choices[k][0]));
export const wearSet = ({ items }) => items.map((id, k) => [id, colors[k][id]]);

// Each actor owns a separate [item, color] pair for every category.
export const classicLook = () => labels.map(() => [0, 0]);

export function shuffleLook(choices, tab, random = Math.random) {
  const pick = (count) => Math.floor(random() * count);
  if (tab === setTab) {
    const worn = currentSet(choices);
    const other = sets.filter((_, j) => j !== worn);
    return wearSet(other[pick(other.length)]);
  }
  const count = labels[0].length - 1;
  let suit = 1 + pick(count);
  if (suit === choices[0][0]) suit = (suit % count) + 1;
  const hat = 1 + pick(labels[1].length - 1);
  const acc = pick(labels[2].length);
  const hue = pick(palette.length);
  return [
    [suit, hue],
    [hat, pick(2) ? hue : colors[1][hat]],
    [acc, acc < 3 || pick(2) ? colors[2][acc] : hue],
  ];
}
