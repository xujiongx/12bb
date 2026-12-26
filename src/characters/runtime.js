import { group } from './geometry.js';
import { makeBear, disposeActor } from './bears.js';
import { pose } from './motion.js';
import { names } from './actions.js';
import { validateCharacter, validateChoices } from './profiles.js';
import { wardrobe, fitWardrobe } from '../features/wardrobe/wardrobe.js';

export { builtInCharacters, characterTemplates, validateCharacter } from './profiles.js';
export { names as actionNames, pairMoves, headroom } from './actions.js';
export { sets, labels, palette, wearSet, classicLook } from '../features/wardrobe/catalog.js';

// The host owns its lights, camera, clock and floor. The outer group remains
// under the host's control while the inner rig turns about its local origin.
export function createCharacter(input, { slot = 0, paired = false } = {}) {
  const profile = validateCharacter(input);
  if (![0, 1].includes(slot)) throw Error('角色位置需为 0 或 1。');
  const actor = makeBear(slot, profile);
  const root = group(null, 0, 0, 0, profile.name);
  root.add(actor.root);
  if (paired) actor.root.position.x = slot ? 1.134 : -1.134;
  // Pose computations track the positions of contact shadows even if the host
  // renders a different shadow system. No DOM or WebGL context is required.
  const shadow = () => ({ position: {}, material: {} });
  actor.shade = shadow();
  actor.feetShadow = [shadow(), shadow()];
  let disposed = false;
  function update(seconds, action = profile.action, yaw = 0) {
    if (disposed) throw Error('角色已释放。');
    if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(yaw))
      throw Error('请检查动画时间与角度。');
    if (!Number.isInteger(action) || !names[action]) throw Error('未知的动作编号。');
    pose(actor, action, seconds, seconds, 0, yaw, true, true);
    fitWardrobe(actor);
  }
  wardrobe(actor, profile.choices);
  update(0);
  return {
    root,
    pose: update,
    wear(choices) {
      if (disposed) throw Error('角色已释放。');
      wardrobe(actor, validateChoices(choices));
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      disposeActor(actor);
    },
  };
}
