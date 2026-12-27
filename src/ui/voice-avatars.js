import { portrait, wrap } from './icons.js';
import { characterTemplates } from '../characters/profiles.js';
import { characterPortrait } from '../features/wardrobe/portraits.js';

const face = '<g fill="#573629" stroke="none"><ellipse cx="27" cy="34" rx="2.5" ry="3.7"/><ellipse cx="45" cy="34" rx="2.5" ry="3.7"/></g><path d="M32 40q4 5 8 0"/><path stroke="#f79686" stroke-width="4" d="M19 40h5m24 0h5"/>';
const art = {
  robot: '<path d="M36 18V9"/><circle cx="36" cy="8" r="4" fill="#fa9060"/><rect x="4" y="27" width="64" height="16" rx="6" fill="#72acbf"/><rect x="10" y="15" width="52" height="39" rx="12" fill="#bde6f3"/><rect x="15" y="22" width="42" height="26" rx="9" fill="#f6fdff"/>',
  radio: '<path d="m18 24 30-19"/><rect x="8" y="17" width="56" height="37" rx="8" fill="#f8aa71"/><rect x="14" y="22" width="44" height="25" rx="6" fill="#fff7df"/><path d="M18 54v3m36-3v3M46 12h10v5H46z" fill="#fff"/>',
  leaf: '<path d="M37 23Q35 4 16 5q0 18 21 18M36 24Q39 5 60 9q-4 18-24 15" fill="#83bd75"/><path d="M36 17C19 17 10 24 10 39c0 24 52 24 52 0 0-15-10-22-26-22Z" fill="#e5efb9"/>',
  star: '<path d="M31 10q5-10 10 0l8 12 14 2q9 1 3 8L55 43l2 11q1 8-7 5L36 52l-14 7q-8 3-7-5l2-11L6 32q-6-7 3-8l14-2Z" fill="#ffdf73"/><path d="M28 22l6-10" stroke="#fff7c8" stroke-width="4"/>',
};
export function voicePortrait(avatar) {
  if (avatar === 'bear' || avatar === 'brown') return portrait(avatar === 'brown');
  if (Object.hasOwn(characterTemplates, avatar)) {
    return characterPortrait({ template: avatar, color: characterTemplates[avatar].color });
  }
  return wrap((Object.hasOwn(art, avatar) ? art[avatar] : art.star) + face, 'portrait');
}
