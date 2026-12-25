'use strict';
// Hand drawn SVG artwork for the controls. The stage contains only 3D meshes.
(() => {
  const iconPaths = {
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
  function icon(k, size = 19) {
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
  function wrap(art, cls = 'illustration') {
    return (
      '<svg class="' +
      cls +
      '" aria-hidden="true" viewBox="0 0 72 64" fill="none" stroke="#583529" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">' +
      art +
      '</svg>'
    );
  }
  function face(brown = false, mode = -1) {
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
  function portrait(brown) {
    return wrap(face(brown), 'portrait');
  }
  function actionArt(i) {
    if (i === 7) {
      return wrap(
        '<g transform="translate(33 20) scale(.545) rotate(-8 36 35)">' +
          face(true, 4) +
          '</g><g transform="translate(1 20) scale(.545) rotate(8 36 35)">' +
          face(false, 4) +
          '</g><path d="M36 25C14 11 30 2 36 12 43 2 57 11 36 25Z" fill="#ff687f" stroke="#d94c60" stroke-width="1.7"/>',
        'action-art',
      );
    }
    const brown = [2, 5].includes(i),
      paint = brown ? '#e5a57e' : '#fffdfa';
    let angle = [0, -10, 0, 11, 0, -16, 14][i],
      f = face(brown, i);
    let detail = '';
    const motion = [
      '<path d="M13 52q-2 8 8 7h9m28-7q2 8-8 7h-9" fill="#fffdfa"/>',
      '<path d="M51 52c1-4 4-13 10-12q9 3 2 13-4 5-8 4" fill="#fffdfa"/><path stroke="#fe8558" stroke-width="3" d="m57 19 3-6m2 10 6-3"/>',
      '<path d="M13 35q-11-8-11 0t14 9M59 35q11-8 11 0T56 44M25 47q-6 12 5 8l6-5 6 5q11 4 5-8" fill="' +
        paint +
        '"/><path stroke="#f3954c" d="m14 52-2 6m46-6 2 6"/>',
      '<path d="M5 34q-5-11 4-11l8 8m42 9q8 3 7 8t-12 1" fill="#fffdfa"/><path d="M55 15V5l9-2v10M55 13q-6-2-6 2.5t6-1m9-3q-6-2-6 2.5t6-1" stroke="#d27a51" stroke-width="2.8"/>',
      '<path fill="#ff687f" stroke="#e34b69" d="M36 57C8 43 30 34 36 44c6-10 28-1 0 13Z"/><path d="M19 47q9-2 10 6t-13 1m37-7q-9-2-10 6t13 1" fill="#fffdfa"/>',
      '<path stroke="#ef954c" stroke-width="3" d="M10 35Q-6 58 40 57c21 0 28-7 24-17m-6 2 6-4 5 5"/>',
      '<path d="M16 51c0-7 10-7 11-1 1 8-11 8-11 1m15 3c0-7 10-7 11-1 1 8-11 8-11 1" fill="#fffdfa"/><path d="M48 14h7l-7 8h7m4-17h9l-9 10h9" stroke="#699aad" stroke-width="3"/>',
    ];
    detail = motion[i];
    return wrap(
      '<g transform="translate(6,' +
        (i === 2 ? '-3' : '2') +
        ') scale(.84) rotate(' +
        angle +
        ' 36 35)">' +
        f +
        '</g>' +
        detail,
      'action-art',
    );
  }
  const p = (d, c, stroke = '#79483a', sw = 2.15) =>
    '<path d="' + d + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
  const dot = (x, y, r, c, s = 'none') =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="' + s + '"/>';
  const flower = (x, y, r) =>
    [0, 1, 2, 3, 4, 5]
      .map((i) =>
        dot(x + r * Math.sin(i * 1.047), y + r * Math.cos(i * 1.047), r * 0.62, '#fffdf4', '#e3be87'),
      )
      .join('') + dot(x, y, 0.71 * r, '#ffbe37');
  function lookArt(tab, i, c) {
    const W = '#fff9e3',
      D = '#633628',
      Z = 'none',
      H = '#ffc958';
    const shirt = p('M25 10 14 14 5 25l11 8 5-5-1 24q16 4 32 0l-1-24 5 5 11-8-9-11-11-4q-11 9-22 0Z', W);
    const bib = p('M16 13 24 10l2 16h20l2-16 8 3-3 18 1 8H18l1-8Z', c);
    let art = '';
    if (i === 0) {
      if (tab === 0) return portrait(false);
      return wrap(
        '<g stroke="#b69c8d" stroke-width="3.2"><circle cx="36" cy="32" r="19"/><path d="M23 19l26 26"/></g>',
      );
    }
    if (tab === 0) {
      art = [
        null,
        shirt +
          bib +
          p('M18 31q-3 11-9 19 26 13 54 0-8-13-9-19Z', c) +
          p('M14 48q23 10 44 0', Z, W, 2.6) +
          flower(24, 41, 2.05) +
          flower(50, 42, 2.05) +
          p('M36 31c-9-6-10 5 0 10 10-5 9-16 0-10Z', '#f74758', '#bb3839', 1.2) +
          p('m33 28 3 1 3-1', Z, '#659040', 2.8),
        shirt +
          p('M18 13 25 10l1 14h20l1-14 7 3-1 16q6 9 3 26l-17 1-3-9-3 9-17-1q-3-17 3-26Z', c) +
          p('M29 34h14v9l-7 2-7-2Z', Z, '#386e97', 1.7) +
          p('m36 34 1.7 3 3.4.5-2.5 2.2.6 3.3-3.2-1.7-3.2 1.7.6-3.3-2.3-2.2 3.2-.5Z', H, Z),
        shirt +
          p('M14 14 25 9q11 6 22 0l11 5-22 19Z', c) +
          p('M19 15 36 28l17-13M20 47h32', Z, W) +
          p('m35 28-9 7 6 11 4-9 5 9 6-10-10-8Z', '#ff7668') +
          p('M21 47h29m-28-5h28', Z, c, 3),
        p('M20 20Q11 4 36 5q25-1 16 15l8 4 8 20-12 5-5-9 2 15H19l2-15-5 9-12-5 8-20 8-4Z', c) +
          p('M20 19q14-17 32 0l-16 7Z', W) +
          p('M31 26v9m10-9v8', Z, W, 2.6) +
          p('M29 39h14l5 9H24Z', Z, D, 1.5),
        p('M22 24C5-5-8 38 19 33m31-9C67-5 80 38 53 33', '#e3fcff') +
          p('M19 14q17 7 34 0l10 10-8 7-3-2q9 27-16 27T20 29l-3 2-8-7Z', c) +
          p('M20 29h32l1 6H19Zm0 13h32l-3 6H23Z', D) +
          flower(36, 19, 4.3),
      ][i];
      if (i === 1 || i === 2) art += dot(24, 29, 2.35, H, '#b97635') + dot(48, 29, 2.35, H, '#b97635');
    } else if (tab === 1) {
      art = [
        null,
        p('M24 33 14 53l10-2 5 5 7-21 7 21 5-5 10 2-10-20Z', c) +
          p('M34 25Q4 0 6 29q-3 29 28 8h4q31 21 28-8Q68 1 38 25Z', c) +
          p('M33 24h6q5 0 5 7t-5 7h-6q-5 0-5-7t5-7Z', c) +
          p('M28 30 19 27m25 3 9-3', Z, D, 1.35),
        '<g transform="rotate(-10 36 32)">' +
          p('M34 19V9h6l1 10M14 36v10q20 13 43 1l2-11Z', c) +
          p('M8 30Q23 7 48 16q17 6 18 16C67 51-7 45 8 30Z', c) +
          flower(49, 32, 4.6) +
          '</g>',
        p('M14 48 8 18l15 11L36 9l13 20 15-11-6 30q-21 8-44 0Z', c) +
          p('M15 43q21 6 42 0', Z, W, 2.75) +
          dot(8, 17, 3.5, c, D) +
          dot(36, 9, 3.5, c, D) +
          dot(64, 17, 3.5, c, D) +
          p('m36 29 4 6-4 6-4-6Z', '#fa717d'),
        '<g transform="translate(36 32)">' +
          Array.from(
            { length: 7 },
            (_, j) =>
              '<ellipse transform="rotate(' +
              (j * 360) / 7 +
              ')" cx="0" cy="-13.8" rx="8.1" ry="13" fill="' +
              c +
              '"/>',
          ).join('') +
          '</g>' +
          dot(36, 32, 10, H, '#b66b39'),
        p('M36 54q-1-14-2-20Q8 37 7 12q24-3 28 18Q41 9 64 10q-2 26-26 24Z', c) +
          p('M35 32 20 22m17 11 16-12', Z, '#51885b', 1.9),
      ][i];
    } else {
      art = [
        null,
        p('M5 30 9 19M67 30l-4-11M31 31q5-6 10 0', Z, c, 3.6) +
          [20, 52]
            .map(
              (x) =>
                '<circle cx="' +
                x +
                '" cy="32" r="13" fill="#eefaff" stroke="' +
                c +
                '" stroke-width="3.4"/>',
            )
            .join('') +
          p('M13 31q1-5 6-6m26 6q1-5 6-6', Z, 'white', 3.6),
        p('M7 24q12-5 26 1h6q15-6 26-1-1 20-13 20T39 30h-6q-2 14-13 14T7 24Z', '#433437', c, 3) +
          p('m16 31 4-4m1 8 6-6m19 1 3-3', Z, '#ece8df', 2.5),
        p('M17 37Q13 7 37 7t19 30', Z, D, 4) +
          p('M12 29q0-4 5-4h38q5 0 5 4v19q0 7-6 7H18q-6 0-6-7Z', c) +
          p('M12 30q22 22 48 0', Z, D, 1.5) +
          flower(36, 39, 4.9),
        p('M18 25q-7 11-2 31h15l3-28M40 27l2 24h18l-6-27Z', c) +
          p('M12 14q23-8 48 0 7 6 2 18-23 9-52 0-5-12 2-18Z', c) +
          p('m16 49 14-1m13-4 15-2M17 25q12 5 27 3', Z, W, 2.8),
        p('M36 27Q4 2 6 31t30 5Q66 60 66 31T36 27Z', c) + p('M29 25h14v13H29Z', c),
      ][i];
    }
    return wrap(art);
  }
  Object.assign(Toy, { icon, portrait, actionArt, lookArt });
})();
