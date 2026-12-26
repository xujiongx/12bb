import { getVoice } from '../../audio/registry.js';
import { icon as sharedIcon } from '../../ui/icons.js';
import { voicePortrait } from '../../ui/voice-avatars.js';

const studio = () => document.getElementById('studio-page');
export const $ = (s) => studio().querySelector(s);
export const all = (s) => [...studio().querySelectorAll(s)];
export const face = (who) => voicePortrait(getVoice(who)?.avatar);

export function voiceHue(id) {
  let hue = 0;
  for (const letter of id) hue = (hue * 31 + letter.codePointAt(0)) % 360;
  return hue;
}
export const time = (seconds) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((x) => String(x).padStart(2, '0'))
    .join(':');

const paths = {
  history: 'M3 4v5h5M3 9a9 9 0 1 1 1 8M12 7v5l3 2',
  volume: 'M4 9h4l5-5v16l-5-5H4z M16.5 8.5a5 5 0 0 1 0 7 M19.5 5.5a9 9 0 0 1 0 13',
  shirt: 'M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6Z',
  pen: 'M11 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6 M9 15l1-4 8-8a2.12 2.12 0 0 1 3 3l-8 8Z M16.5 4.5l3 3',
  magic: 'M2.5 10v4M7 6v12M11.5 3v18M16 7v10M20.5 10v4',
  speed: 'M3.8 18a10 10 0 1 1 16.4 0H3.8Z M12 14l4-6 M12 13a1 1 0 1 0 0 2 1 1 0 0 0 0-2',
  gap: 'M3 10v4M7 6v12M17 6v12M21 10v4M10.6 12h2.8',
  headphones:
    'M3 14v-2a9 9 0 0 1 18 0v2 M5 12h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM19 12h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2Z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3c-1 .8-2 1.1-2 2.5 M12 17h.04',
  cards:
    'M8 5h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z M16 2H5a2 2 0 0 0-2 2v12 M10 10h7m-7 4h5',
  down: 'M6 9l6 6 6-6',
  lock: 'M12 2 4 5v6c0 4.5 2.8 8 8 11 5.2-3 8-6.5 8-11V5Z M8.5 11.5l2.5 2.5 4.5-5',
  trash: 'M4 6h16 M9 6V3h6v3M6 6l1 13q0 2 2 2h6q2 0 2-2l1-13 M10 10v7m4-7v7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
};
export function icon(id) {
  if (!paths[id]) return sharedIcon(id);
  return `<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[id]}"/></svg>`;
}

let lastNotice;
export function download(name, blob) {
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(blob);
  (studio().querySelector('dialog[open]') ?? $('#player')).append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export function notify(text, undo) {
  clearTimeout(lastNotice);
  $('#studio-notice span').textContent = text;
  $('#studio-notice').hidden = false;
  $('#undo').hidden = !undo;
  $('#undo').onclick = () => {
    $('#studio-notice').hidden = true;
    undo?.();
  };
  lastNotice = setTimeout(() => ($('#studio-notice').hidden = true), undo ? 7500 : 4500);
}

export function setupControls() {
  $('#logo').innerHTML = face('yier') + face('bubu');
  for (const el of all('[data-i]')) el.innerHTML = icon(el.dataset.i);
  $('#help').onclick = () => $('#tips').showModal();
  $('#examples').onclick = () => $('#presets').showModal();
  for (const el of all('.dismiss')) el.onclick = () => el.closest('dialog').close();
  for (const dialog of all('dialog'))
    dialog.onclick = (e) => {
      const box = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom)
      )
        dialog.close();
    };
}
