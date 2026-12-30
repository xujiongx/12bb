import { busyHands } from '../../characters/actions.js';
import { handheld } from './collection.js';
import { clamp } from '../../shared/math.js';
import { clear } from '../../characters/geometry.js';
import { palette } from './catalog.js';
import { dress } from './clothes.js';
import { hat, extra } from './accessories.js';
import { fitTrimmings } from './trimmings.js';

// Keep the knees in front of the hem and slip the satchel over the hip
// when the paws rest on the floor. Also run on paused outfit changes.
export function fitWardrobe(b) {
  const seat = b.motion?.seated || 0;
  const ruffles = b.outfit === 11 || b.outfit === 17;
  const skirt = b.outfit === 1 || ruffles;
  const tunicHem = [6, 9, 10, 12, 13, 14, 15, 20, 22, 23, 24, 25, 26].includes(b.outfit);
  // Without a hem, the seated paws can tuck in level with the toes.
  const tucked = b.outfit ? 0 : seat;
  const offset = ruffles ? 0.046 : tunicHem ? 0.066 : 0;
  for (const arm of b.arms) {
    arm.socket.scale.z = 1 - 0.233 * tucked;
    arm.socket.position.z = seat * (skirt || tunicHem ? 0.15 : b.outfit ? 0.128 : 0.07);
    // On the classic look the belly overlaps the relaxed paws. Keep cuffs
    // and the hand holding a prop forward even when changing a paused pose.
    if (!b.outfit && !(b.holdsProp && arm === b.arms[b.index])) {
      arm.socket.position.z -= 0.262 * arm.relaxed;
    }
    // Ease the paws out around wide hems only as the shoulders swing down.
    const { x, z } = arm.pivot.quaternion;
    const resting = clamp(1.7 - 16 * (x * x + z * z));
    if (ruffles) arm.socket.position.z += 0.101 * arm.relaxed;
    arm.socket.position.x =
      arm.side *
      ((b.outfit ? 0.026 : 0) + resting * offset) *
      (1 - seat) *
      (1 - (b.motion?.linked ?? 0));
    arm.sleeve.scale.y = 1 - 0.135 * seat;
    arm.sleeve.position.y = ruffles ? -0.024 * arm.relaxed : 0;
  }
  const extension = seat * (skirt ? 0.471 : tunicHem ? 0.4 : b.outfit ? 0.327 : 0.299);
  for (const [j, leg] of b.legs.entries()) {
    leg.hip.position.z = extension;
    leg.thigh.position.z = -0.047 * tucked;
    leg.thigh.position.x = -leg.side * seat * 0.054;
    b.feetShadow[j].position.z = 0.11 - 0.156 * leg.hip.rotation.x + 0.219 * seat + extension;
  }
  if (b.bag) {
    const side = busyHands.has(b.moveId) ? 1 : seat;
    b.extras.rotation.y = 0.067 + 0.43 * side;
    b.bag.scale.setScalar(1 - 0.245 * side);
    b.bag.position.z = 0.654 + 0.045 * side;
    b.bag.position.y = 0.519 + 0.291 * side;
    b.strap.scale.y = 1 - 0.38 * side;
    b.strap.position.y = 0.458 * side;
  }
  fitTrimmings(b);
}
export function wardrobe(b, choices) {
  b.bag = b.strap = null;
  b.extras.rotation.y = 0;
  for (let item of [
    b.clothes,
    b.extras,
    b.hat,
    b.glasses,
    ...b.arms.map((a) => a.sleeve),
    ...b.legs.map((l) => l.cuff),
  ])
    clear(item);
  const [[suit, fabric], [hatId, hatColor], [accessory, accent]] = choices;
  b.fitOutlines(suit !== 0);
  b.holdsProp = accessory === 6 || handheld.has(accessory);
  dress(b, suit, palette[fabric], accessory);
  hat(b, hatId, palette[hatColor]);
  extra(b, accessory, palette[accent]);
  fitWardrobe(b);
}
