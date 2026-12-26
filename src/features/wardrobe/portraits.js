import { face, wrap } from '../../ui/icons.js';

// Only validated hex colors and fixed paths are used as markup. Names always
// enter the UI through textContent or a native Option.
export function characterFace({ template, color }) {
  if (template === 'bear' || template === 'panda') {
    const brown = template === 'bear';
    return face(brown).replaceAll(brown ? '#e5a57e' : '#fffdfa', color);
  }
  const mirror = (art) => art + '<g transform="translate(72 0) scale(-1 1)">' + art + '</g>';
  const parts = {
    rabbit: [
      '<ellipse cx="19" cy="17" rx="6.7" ry="15" transform="rotate(-14 19 17)"/><path d="M16 9l3 10" stroke="#ffa69f" stroke-width="4"/>',
      '<path d="M19 43h.2M16 44h.2" stroke="#f6978a" stroke-width="2"/>',
    ],
    cat: [
      '<path d="M10 32C7 21 11 4 14 5Q21 6 30 20Z"/><path d="M14 13l1 9 6-4Z" stroke="none" fill="#ffa69f"/>',
      '<path d="M29 19v6M36 18v10" stroke="#cd723c" stroke-width="4"/><path d="M20 43l-8-2m8 5-8 2" stroke-width="1.5"/>',
    ],
    puppy: [
      '',
      '<ellipse cx="10" cy="32" rx="6.7" ry="14" transform="rotate(17 10 32)" fill="#965642"/>',
    ],
    fawn: [
      '<ellipse cx="12" cy="23" rx="10" ry="5.6" transform="rotate(30 12 23)"/><path d="M24 20Q17 13 17 5M18 13l-7-4" stroke-width="4" stroke="#874436"/>',
      '<path d="M24 28h.1m-5 4h.1m2-8h.1" stroke="#fff9df" stroke-width="3.2"/>',
    ],
  };
  const [ears, details] = parts[template];
  return (
    '<g fill="' +
    color +
    '">' +
    mirror(ears) +
    '<path d="M8 43C8 22 20 15 36 15S64 22 64 43Q65 59 36 59T8 43Z"/>' +
    (template === 'puppy' ? '<circle cx="25" cy="38" r="8.5" stroke="none" fill="#d6906c"/>' : '') +
    mirror('<ellipse cx="18" cy="46" rx="5.5" ry="3.5" fill="#ffaaa1" stroke="none"/>' + details) +
    '<path d="M25 40v.1M47 40v.1" stroke-width="5.2"/><path fill="none" d="M32 44q2 3 4 0 2 3 4 0"/>' +
    '<path d="M35 40h2" stroke-width="3.6" stroke="' +
    (template === 'rabbit' || template === 'cat' ? '#e5766c' : '#633429') +
    '"/></g>'
  );
}
export const characterPortrait = (profile) => wrap(characterFace(profile), 'portrait');
