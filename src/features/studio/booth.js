import { builtInCharacters } from '../../characters/profiles.js';
import { characterFace } from '../wardrobe/portraits.js';
import { icon } from './ui.js';

const profiles = new Map(builtInCharacters.map((p) => [p.voiceId, p]));
const colors = ['#4eb7a1', '#629bd7', '#bd9cea'];
const original = ['yier', 'bubu'];
const seats = [[360], [202, 518], [139, 360, 581]];

// Only built-in profiles reach this artwork. Keep the microphone, desk and
// window in the original SVG so different casts have the same perspective.
function guest(actor, x, index) {
  const band = colors[index];
  const center = x === 360;
  const y = center ? 65 : 100;
  const size = center ? 3.17 : 3.28;
  const lip = original.includes(actor.voiceId) ? 42 : 45;
  return '<g data-guest="' + actor.voiceId + '" transform="translate(' + x + ' 0)">' +
    '<ellipse cy="355" rx="88" ry="9" fill="#ac6832" stroke="none" opacity=".24"/>' +
    '<path d="M-72 348Q-80 232 0 227Q80 232 72 348Q0 361-72 348Z" fill="' + band + '"/>' +
    '<path d="M-43 264Q0 344 43 264" fill="#fff3d8"/>' +
    '<g fill="' + actor.color + '"><ellipse cx="-55" cy="344" rx="23" ry="17"/><ellipse cx="55" cy="344" rx="23" ry="17"/></g>' +
    '<g transform="translate(0 ' + y + ') scale(' + size + ') translate(-36 0)" stroke-width="1.6" fill="none">' +
    '<g class="guest-head"><path d="M6 40C3-3 69-3 66 40" stroke-width="6"/>' +
    '<path d="M6 40C3-3 69-3 66 40" stroke="' + band + '" stroke-width="3"/>' +
    characterFace(actor) +
    '<g transform="translate(36 ' + lip + ')"><path class="guest-mouth" d="M-3 0Q0 1 3 0C3 8-3 8-3 0Z" fill="#ff8888"/></g>' +
    '<g fill="' + band + '"><rect x="2" y="31" width="9" height="19" rx="4"/><rect x="61" y="31" width="9" height="19" rx="4"/></g>' +
    '<path stroke="#fff9ed" stroke-width="1.3" d="M5 39v-3m59 3v-3"/></g></g></g>';
}

export function createBooth(room, listen) {
  const booth = room.parentElement;
  const stage = room.querySelector('#guest-stage');
  let key, performers;
  function cast(lines) {
    const ids = [...new Set(lines.map(({ who }) => who))];
    const guests = ids.length <= 3 && ids.every((id) => profiles.has(id)) &&
      ids.some((id) => !original.includes(id));
    const voices = guests ? ids : original;
    if (voices.join() === key) return;
    key = voices.join();
    booth.classList.toggle('has-guests', guests);
    const locations = seats[voices.length - 1];
    stage.innerHTML = guests ? voices.map((id, i) => guest(profiles.get(id), locations[i], i)).join('') : '';
    for (const ref of booth.querySelectorAll('.ref')) ref.remove();
    performers = voices.map((id, i) => {
      const button = document.createElement('button');
      button.className = 'ref';
      button.dataset.speaker = id;
      button.style.left = locations[i] / 7.2 + '%';
      const label = profiles.get(id).name + (guests ? '' : '原声');
      button.innerHTML = '<i>' + icon('volume') + '</i>';
      button.append(label);
      button.title = '试听' + label;
      button.setAttribute('aria-pressed', 'false');
      button.onclick = () => listen(id);
      booth.append(button);
      return { id, node: guests ? stage.children[i] : room.querySelector('#bear-' + id) };
    });
  }
  function highlight(who) {
    for (const { id, node } of performers ?? []) node.classList.toggle('speaking', who === id);
  }
  return { cast, highlight };
}
