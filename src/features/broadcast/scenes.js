// The order also determines the position of each frame in thumbs.jpg.
export const scenes = [
  { id: 'buffet', name: '自助餐', cue: /自助餐|自助烤肉/ },
  { id: 'daily', name: '日常对话', cue: /在家|回家|客厅|家里/ },
  { id: 'radio', name: '小熊电台', cue: /电台|播客|直播间|收听|演播室|广播站/ },
  { id: 'train', name: '旅行列车', cue: /火车|列车|高铁|车厢|动车|铁轨/ },
  { id: 'picnic', name: '樱花野餐', cue: /野餐|樱花|春游|赏花|踏青/ },
  { id: 'coast', name: '海边假日', cue: /海边|海滩|沙滩|大海|海浪|椰树|海岛/ },
  { id: 'camp', name: '星空露营', cue: /露营|营地|篝火|帐篷|星空|看星星/ },
  { id: 'party', name: '生日派对', cue: /生日|派对|许愿|吹蜡烛|庆生/ },
];
export function readScene(value) {
  if (typeof value === 'boolean') return value ? 'buffet' : 'daily';
  if (value === 'cuts' || scenes.some(({ id }) => id === value)) return value;
}
function matchScene(text) {
  return scenes.find(({ cue }) => cue.test(text))?.id;
}
export function selectScene(text, selection) {
  return selection ?? matchScene(text) ?? 'daily';
}
// Dialogue without a location carries on in the previous shot.
export function planScenes(lines, selection) {
  let current = 'daily';
  return lines.map(({ text }) => {
    if (selection !== 'cuts') return selection;
    current = matchScene(text) ?? current;
    return current;
  });
}
