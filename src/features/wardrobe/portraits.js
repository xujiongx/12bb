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
    fox: [
      '<path d="M11 32Q4 17 9 4Q11 1 15 4Q26 11 29 21Z"/><path fill="#663835" stroke="none" d="M8 12Q9 1 13 4L21 11Q14 9 8 12Z"/><path fill="#fff3d6" stroke="none" d="M12 24L11 13Q19 15 22 21Z"/>',
      '<path d="M23 31h3" stroke="#fff3d6" stroke-width="3"/>',
      '<path fill="#fff3d6" stroke="none" d="M10 36Q25 48 36 40Q47 48 62 36Q68 58 36 58T10 36Z"/>',
    ],
    otter: [
      '<circle cx="10.5" cy="29" r="6.5"/><circle cx="11" cy="29" r="3.5" fill="#69382e" stroke="none"/>',
      '<path d="M18 44l-6-1m6 4-6 1" stroke-width="1.4"/><path d="M30 44h.1M31.5 42h.1" stroke-width="1.6"/>',
      '<path fill="#f9d3a1" stroke="none" d="M36 33C13 19 0 56 36 57C72 56 59 19 36 33"/><ellipse cx="36" cy="44" rx="9" ry="5" stroke="none" fill="#fff3d6"/>',
    ],
    dragon: [
      '<path fill="#218e85" d="M17 26Q-3 15 6 30Q0 35 13 38Z"/><path fill="#ffbd53" d="M15 25Q7 13 11 4Q15 3 26 20Z"/><path d="M13 16L18 13" stroke="#ffe9a3"/>',
      '<path d="M16 36h.1m4-1h.1" stroke="white" stroke-width="2.6"/><path d="M31 29v.5" stroke="#218e85" stroke-width="3"/>',
      '<ellipse cx="36" cy="26" rx="2.6" ry="4" fill="#ffbd53" stroke="none"/>',
    ],
  };
  const [ears, details, markings = ''] = parts[template];
  const nose =
    template === 'dragon'
      ? '<path d="M34 39v.5M38 39v.5" stroke="#286262"/>'
      : '<path d="M35 40h2" stroke-width="3.6" stroke="' +
        (template === 'rabbit' || template === 'cat' ? '#e5766c' : '#633429') +
        '"/>';
  return (
    '<g fill="' +
    color +
    '">' +
    mirror(ears) +
    '<path d="M8 43C8 22 20 15 36 15S64 22 64 43Q65 59 36 59T8 43Z"/>' +
    markings +
    (template === 'puppy' ? '<circle cx="25" cy="38" r="8.5" stroke="none" fill="#d6906c"/>' : '') +
    mirror('<ellipse cx="18" cy="46" rx="5.5" ry="3.5" fill="#ffaaa1" stroke="none"/>' + details) +
    '<path d="M25 39v1.5M47 39v1.5" stroke-width="5.5"/><path stroke="white" stroke-width="1.7" d="M24 39h.1M46 39h.1"/>' +
    '<path fill="none" d="M32 44q2 3 4 0 2 3 4 0"/>' +
    nose +
    '</g>'
  );
}
export const characterPortrait = (profile) => wrap(characterFace(profile), 'portrait');
