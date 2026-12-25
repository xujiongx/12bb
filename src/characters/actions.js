export const names = [
  '待机',
  '挥手',
  '蹦跳',
  '跳舞',
  '比心',
  '转圈',
  '打盹',
  '贴贴',
  '坐好',
  '鼓掌',
  '鞠躬',
  '跑步',
  '伸懒腰',
  '害羞',
  '飞吻',
  '摇摆',
  '击掌',
  '牵手',
];
export const pairMoves = new Set([7, 16, 17]);
// Extra headroom for jumping, dancing, running, stretching and high fives.
export const headroom = { 2: 1.34, 3: 0.18, 11: 0.42, 12: 0.42, 16: 0.42 };

// Partner actions need a shared phase. Solo actions can run independently.
export function chooseAction(state, id) {
  if (pairMoves.has(id)) state.sync = true;
  for (const i of state.sync ? [0, 1] : [state.actor]) {
    state.moves[i] = id;
    state.phase[i] = 0;
  }
  state.paused = false;
}

export function toggleSync(state) {
  state.sync = !state.sync;
  if (state.sync) {
    const i = state.actor;
    state.moves[1 - i] = state.moves[i];
    state.phase[1 - i] = state.phase[i];
  } else if (state.moves.some((id) => pairMoves.has(id))) {
    state.moves = [0, 0];
  } else {
    return;
  }
  state.refit = true;
}
