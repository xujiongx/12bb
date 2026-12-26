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
  '点头',
  '摇头',
  '眨眼',
  '好奇',
  '欢呼',
  '敬礼',
  '招手',
  '撒娇',
  '叉腰',
  '走路',
  '踢腿',
  '拳击',
  '平衡',
  '飞行',
  '许愿',
  '大笑',
  '对拜',
  '双人舞',
];
export const pairMoves = new Set([7, 16, 17, 34, 35]);
// Increase camera clearance for elevated poses.
export const headroom = {
  2: 1.34,
  3: 0.18,
  11: 0.42,
  12: 0.42,
  16: 0.42,
  22: 0.68,
  28: 0.18,
  31: 1.1,
  33: 0.2,
  35: 0.34,
};
// Move loose accessories away from the chest when both paws are occupied.
export const busyHands = new Set([4, 6, 9, 13, 14, 25, 29, 32, 33, 34]);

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

// A saved partner action always starts on a shared beat. On a solo entrance,
// only interrupt the other performer if they can no longer finish their duet.
export function enterAction(state, slot, action) {
  const other = 1 - slot;
  if (pairMoves.has(action)) {
    state.sync = true;
    state.moves[other] = action;
    state.phase[other] = 0;
  } else if (pairMoves.has(state.moves[other])) {
    state.moves[other] = 0;
    state.phase[other] = 0;
  }
  if (state.moves[other] !== action) state.sync = false;
  state.moves[slot] = action;
  state.phase[slot] = state.sync ? state.phase[other] : 0;
  state.refit = true;
}
