// Shared SVG controls and character portraits. Safe to use without a WebGL context.
const iconPaths = {
  shine:
    '<path d="M9 3Q10 12 17 13Q10 14 9 22Q8 14 1 13Q8 12 9 3Z" fill="currentColor" stroke-width="1.3"/><path d="M18 2v7m-3.5-3.5h7"/>',
  hanger:
    '<path d="M9 6a3 3 0 1 1 5 2.24c-1.05.88-2 1.05-2 2.76l9.2 6a1.35 1.35 0 0 1-.9 2.4H3.7a1.35 1.35 0 0 1-.9-2.4l9.2-6"/>',
  dice: '<rect x="3.3" y="3.3" width="17.4" height="17.4" rx="4.6" transform="rotate(-12 12 12)"/><path d="M7.55 9.01h.05m4.36 3h.05m4.37 2.95h.05" stroke-width="3.1"/>',
  reset: '<path d="M4 5v5h5M4 10a8.2 8.2 0 1 1 .8 6.5"/>',
  undo: '<path d="M9 5 3 11l6 6M3 11h10c5 0 7 2.6 7.5 7"/>',
  redo: '<path d="M15 5l6 6-6 6m6-6H11c-5 0-7 2.6-7.5 7"/>',
  screen:
    '<path d="M9 3H5a2 2 0 0 0-2 2v4m12-6h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4m12-6v4a2 2 0 0 1-2 2h-4"/>',
  shrink: '<path d="M3 9h6V3m12 6h-6V3M3 15h6v6m12-6h-6v6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  paint: '<circle cx="12" cy="12" r="9"/><path d="M9 12.5l2 2L16 9"/>',
  camera:
    '<path d="M7.5 6 9 3.8h6L16.6 6H20a2 2 0 0 1 2 2v10.1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4.15"/><path d="M18.6 9h.02"/>',
  image:
    '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 18 5-5 3 3 4.6-5L21 16"/>',
  video: '<rect x="2" y="5" width="13" height="14" rx="3"/><path d="m15 10 6-4v12l-6-4z"/>',
  move: '<path d="m9 5 3-3 3 3M5 9l-3 3 3 3M9 19l3 3 3-3m4-10 3 3-3 3M2 12h20M12 2v20"/>',
  rotate:
    '<path d="M5.5 8.8C3.4 9.75 2 11.1 2 12.6c0 2.8 4.5 5 10 5s10-2.2 10-5c0-2.6-4.4-5-10-5m3.3-3.1L12 7.6l3.3 3.2"/>',
  pause:
    '<rect x="5.5" y="4" width="4.4" height="16" rx="1.5" fill="currentColor" stroke="none"/><rect x="14.1" y="4" width="4.4" height="16" rx="1.5" fill="currentColor" stroke="none"/>',
  play: '<path d="M6.6 4.8c0-.74.84-1.12 1.5-.7l11.12 7.1c.64.4.64 1.21 0 1.63L8.1 19.9c-.66.44-1.5.03-1.5-.7z" fill="currentColor"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4.7 12 5 5 10-10" stroke-width="2.8"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3"/>',
  palette:
    '<path d="M12 3a9 9 0 0 0 0 18h1.3a1.95 1.95 0 0 0 1.37-3.3 1.95 1.95 0 0 1 1.35-3.35h2.15C23 14.35 22.2 3 12 3Z"/><path d="M6.68 12h.02M9 7.9h.02m4.12-1.24h.02m3.93 2.6h.02" stroke-width="2.8"/>',
};
export function icon(k, size = 19) {
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">' +
    iconPaths[k] +
    '</svg>'
  );
}
export function wrap(art, cls = 'illustration') {
  return (
    '<svg class="' +
    cls +
    '" aria-hidden="true" viewBox="0 0 72 64" fill="none" stroke="#583529" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">' +
    art +
    '</svg>'
  );
}
export function face(brown = false, mode = -1) {
  const fur = brown ? '#e5a57e' : '#fffdfa',
    ear = brown ? fur : '#533127',
    blush = brown ? '#ffcf7d' : '#ffa9aa';
  let ears = '',
    cheeks = '';
  for (let x of [17, 55]) {
    ears +=
      '<circle cx="' +
      x +
      '" cy="16.5" r="7.8" fill="' +
      ear +
      '"/>' +
      (brown ? '<circle cx="' + x + '" cy="17" r="4.3" stroke="none" fill="#764231"/>' : '');
    cheeks +=
      '<ellipse cx="' + x + '" cy="46" rx="5.55" ry="4.6" stroke="none" fill="' + blush + '"/>';
  }
  const closed = [3, 4, 6].includes(mode);
  const eyes = closed
    ? '<path d="M22 40.8q3-5.2 6 0m15.8 0q3-5.2 6 0"/>'
    : '<path stroke-width="5.3" d="M25 39.3v.1m22-.1v.1"/>';
  const mouth = [1, 2, 3, 4].includes(mode)
    ? '<path d="M32.5 42q3.5 0 7 0c.6 9-7.3 8.6-7 0Z" fill="#fc8284" stroke-width="1.7"/>'
    : mode === 6
      ? '<ellipse cx="36" cy="43" rx="2.3" ry="2.8" fill="#f89c90"/>'
      : '<path d="M33 41q.4 2.7 3 .6 2.6 2.1 3-.6" stroke-width="1.85"/>';
  return (
    ears +
    '<path d="M8 39.7C5.8 21 18 10.8 36 10.8S66.4 21 64 39.7C69.3 56 56.4 57.3 36 57.3S2.8 56.1 8 39.7Z" fill="' +
    fur +
    '"/>' +
    cheeks +
    eyes +
    mouth
  );
}
export function portrait(brown) {
  return wrap(face(brown), 'portrait');
}
