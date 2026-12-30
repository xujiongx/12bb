import { face, portrait, wrap } from '../../ui/icons.js';

export function actionArt(i) {
  if (i >= 9) return wrap(newMoveArt(i), 'action-art');
  if (i === 8) {
    return wrap(
      '<path d="M21 38Q17 45 17 58Q36 61 55 58Q55 46 51 38Z" fill="#fffdfa"/>' +
        '<path d="M25 55c1 8 12 7 8-2m6 0c-4 9 7 10 8 2" fill="#fffdfa"/>' +
        '<g fill="#533127"><ellipse cx="17" cy="55" rx="3.4" ry="4.8" transform="rotate(-20 17 55)"/>' +
        '<ellipse cx="55" cy="55" rx="3.4" ry="4.8" transform="rotate(20 55 55)"/>' +
        '<path d="M33 43q-3 7 3 3 6 4 3-3Z"/></g>' +
        '<g transform="translate(5.4 -5) scale(.85)">' +
        face(false) +
        '</g>',
      'action-art',
    );
  }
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
export function lookArt(tab, i, c) {
  if (i >= 6) return wrap(themedArt(tab, i, c));
  const W = '#fff9e3',
    D = '#633628',
    Z = 'none',
    H = '#ffc958';
  const shirt = p(
    'M25 10 14 14 5 25l11 8 5-5-1 24q16 4 32 0l-1-24 5 5 11-8-9-11-11-4q-11 9-22 0Z',
    W,
  );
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
    if (i === 1 || i === 2)
      art += dot(24, 29, 2.35, H, '#b97635') + dot(48, 29, 2.35, H, '#b97635');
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
const transform = (tx, art) => '<g transform="' + tx + '">' + art + '</g>';
const sparkle = (x, y, r = 1) =>
  transform(
    'translate(' + x + ' ' + y + ') scale(' + r + ')',
    p('M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2Z', '#ffcb50', '#d67e3b', 1.35),
  );
const star = (x, y, r) =>
  transform(
    'translate(' + x + ' ' + y + ') scale(' + r + ')',
    p('M0-9 3-3 10-2 5 3 6 10 0 6-6 10-5 3-10-2-3-3Z', '#ffdd77', '#b16b3a', 1.5),
  );
const moon = (x, y, r, c) =>
  transform(
    'translate(' + x + ' ' + y + ') scale(' + r + ')',
    p('M2-11C-4 0 3 7 12 4A12 12 0 1 1 2-11Z', c, '#87523c', 1.8),
  );
function themedArt(k, i, c) {
  const milk = '#fff9e7',
    honey = '#ffcb5b',
    dark = '#693b2c',
    n = 'none',
    green = '#67b983';
  const base =
    'M25 9Q36 16 47 9L58 13 68 29 54 35 51 27 54 54 Q36 59 18 54 L21 27 18 35 4 29 14 13Z';
  const stripe = (path, width = 2) => p(path, n, milk, width);
  if (i >= 12) return collectionArt(k, i, c);
  if (k === 0)
    switch (i) {
      case 6:
        return (
          p(
            'M24 8 8 15 3 41 16 44 20 34 14 52Q36 61 58 52L52 34 56 44 69 41 64 15 48 8 36 14Z',
            c,
          ) +
          p('M24 8 36 14 48 8 51 12 30 35H22l11-12-13-11Z', milk) +
          p('M33 23 46 9', n, dark, 1.4) +
          p('M18 30 Q36 32 54 30L55 39Q36 42 17 39Z', honey) +
          dot(36, 36, 3.5, '#ff7866', dark) +
          flower(13, 24, 3) +
          flower(59, 31, 2.4) +
          flower(42, 47, 3.1) +
          flower(28, 49, 1.6)
        );
      case 7:
        return (
          p(
            'M22 9 Q36 16 50 9L61 15 69 41 56 45 52 36 54 54 Q36 58 18 54L20 36 16 45 3 41 11 15Z',
            c,
          ) +
          stripe(
            'M23 10Q23 21 36 23V55 M49 10Q49 20 36 23 M18 49Q36 52 54 49M6 37 16 40M66 37 56 40',
            2.7,
          ) +
          dot(30, 30, 2, milk) +
          dot(30, 41, 2, milk) +
          p('M42 39c-6 0-6-7-2-8 1-7 10-7 10 0 6 1 5 8 0 8Z', milk, '#b1bfdc', 1.3)
        );
      case 8:
        return (
          p(base, milk) +
          p('M21 15V29L18 35 4 29 14 13 23 10ZM51 15V29L54 35 68 29 58 13 49 10Z', c) +
          p('M26 20v33m6-34v34m6-34v35m6-35v34', n, c, 0.7) +
          p('M24 9Q36 27 48 9M18 51Q36 55 54 51', n, c, 3) +
          stripe('M8 26 18 31M64 26 54 31') +
          p('m25 31 5-4v16m7-13c0-6 10-5 10 0 0 5-10 8-10 13h11', n, c, 3.8)
        );
      case 9:
        return (
          p(
            'M23 10Q36 16 49 10L59 15 69 41 56 45 53 38 57 54Q36 59 15 54L19 38 16 45 3 41 13 15Z',
            c,
          ) +
          p('M23 8 36 27 49 8 55 16 48 18 52 22 36 31 20 22 24 18 17 16Z', '#af7851') +
          p('M18 36H54V42H18Z', '#a87047') +
          p('M31 35H41V43H31Z', honey) +
          [29, 43].map((x) => dot(x, 31, 2.4, dark) + dot(x, 48, 2.4, dark)).join('')
        );
      case 10:
        return (
          p(base, milk) +
          p('M18 12 25 9 27 23H45L47 9 54 12 51 29 58 54Q36 60 14 54L21 29Z', c) +
          stripe('M21 30Q36 33 51 30') +
          p('M24 37H48V47Q36 53 24 47Z', milk, dark, 1.6) +
          p('M29 45Q24 39 33 37C45 33 49 42 42 44Z', '#ecaa56', '#975435', 1.5) +
          stripe('M32 38l2 3m3-4 2 3', 1.5)
        );
      case 11:
        return (
          p(
            'M23 8Q36 18 49 8C65 4 69 29 52 26L49 27 62 51Q36 64 10 51L23 27 20 26C3 30 7 5 23 8Z',
            c,
          ) +
          p('M22 27H50L52 32H20Z', honey) +
          stripe('M14 46Q20 53 26 48Q36 56 46 48Q52 53 58 46', 2.7) +
          moon(36, 19, 0.56, honey) +
          star(26, 40, 0.54) +
          star(46, 42, 0.46) +
          sparkle(36, 46, 0.48)
        );
    }
  if (k === 1)
    switch (i) {
      case 6:
        return (
          p('M11 48 57 13M49 27v18', n, '#b97943', 3.6) +
          p('M37 29Q38 5 19 9Q15 28 37 29M35 31Q49 18 60 29Q49 46 35 31Z', green) +
          Array.from({ length: 5 }, (_, j) =>
            transform(
              'rotate(' + 72 * j + ' 34 26)',
              p('M34 26C10 13 30 3 34 11C38 3 58 13 34 26Z', c, dark, 1.4),
            ),
          ).join('') +
          dot(34, 26, 5, honey, dark) +
          flower(20, 35, 5.8) +
          flower(49, 12, 4.9) +
          dot(49, 41, 3.4, honey, dark) +
          p('M49 45 43 57Q49 60 55 57Z', c)
        );
      case 7:
        return (
          p('M10 39Q16 5 43 13Q58 17 63 38L51 32 53 43Z', c) +
          stripe('M20 40Q21 16 35 13M33 39Q32 16 38 14M45 39Q42 22 43 15', 4) +
          p('M12 37Q32 31 50 38Q57 40 52 51Q33 47 10 50Q4 40 12 37Z', milk) +
          dot(61, 40, 7.4, milk, dark)
        );
      case 8:
        return (
          dot(31, 10, 4, c, dark) +
          p('M7 39 Q6 10 31 10Q54 10 55 38L31 45Q20 45 7 39Z', c) +
          p('M30 11Q19 16 20 42', n, dark, 1.5) +
          p('M21 42Q46 28 64 41Q70 46 61 49Q40 53 21 42Z', c) +
          star(38, 25, 0.72) +
          stripe('M40 44q10 2 17 1')
        );
      case 9:
        return (
          p('M23 6Q14 15 33 17H39Q58 15 49 6L36 14Z', dark) +
          p('M11 40Q14 14 35 14Q57 14 61 40Z', c) +
          p('M21 35V19M36 15V37M51 19V35M19 22H53M14 30H58', n, '#a36238', 2.1) +
          p('M10 35Q36 30 62 35L69 46Q60 50 56 42Q35 57 16 42Q10 50 3 46Z', c) +
          p('M20 37V48Q25 57 31 48V35Z', c)
        );
      case 10:
        return (
          p('M15 37C-2 37 1 9 20 15C23 2 48 1 52 15C71 9 74 37 57 37L55 53Q36 59 16 53Z', milk) +
          p('M16 37Q36 41 56 37V49Q36 53 16 49Z', c) +
          p('M24 19Q22 25 25 30M45 19Q49 24 46 30', n, '#dbc2a5') +
          p('M30 41Q34 36 42 41L36 50Z', '#ff9547', dark, 1.1) +
          p('M32 36L36 39 40 35M36 39V33', n, green, 3)
        );
      case 11:
        return (
          p('M17 40Q25 2 40 7L56 16 43 17 55 40Z', c) +
          p('M19 32Q36 38 51 32L55 41H17Z', honey) +
          p('M15 39Q36 44 57 39C76 40 68 55 36 55S-4 40 15 39Z', c) +
          moon(34, 23, 0.61, honey) +
          star(56, 20, 0.48) +
          sparkle(17, 17, 0.7)
        );
    }
  switch (i) {
    case 6:
      return transform(
        'rotate(20 36 32)',
        p('M33 34H39V57Q36 62 33 57Z', honey) +
          dot(36, 25, 20, c, dark) +
          dot(36, 25, 16, milk) +
          p('M26 34Q36 20 47 21', n, '#aa7652', 2.4) +
          Array.from({ length: 5 }, (_, j) =>
            dot(36 + 6 * Math.sin(j * 1.257), 24 + 6 * Math.cos(j * 1.257), 4.35, c),
          ).join('') +
          dot(36, 24, 3.2, honey),
      );
    case 7:
      return (
        p('M10 11Q11 39 36 39Q61 39 62 11', n, '#ae6940', 2.2) +
        Array.from({ length: 11 }, (_, j) =>
          dot(
            36 + 25.8 * Math.sin(j * 0.29 - 1.45),
            10 + 29 * Math.cos(j * 0.29 - 1.45),
            2.9,
            honey,
            '#ba7746',
          ),
        ).join('') +
        moon(36, 45, 1.04, c) +
        sparkle(45, 43, 0.7)
      );
    case 8:
      return (
        p('M10 38C4-3 68-3 62 38', n, dark, 9) +
        p('M10 38C4-3 68-3 62 38', n, c, 5) +
        [0, 1]
          .map((x) =>
            transform(
              x ? 'translate(72 0) scale(-1 1)' : 'translate(0 0)',
              p('M9 30Q13 25 20 27V53Q8 54 5 44Q3 37 9 30Z', c) +
                p('M18 30C18 24 26 23 26 30V51C26 57 18 57 18 51Z', milk) +
                star(11, 40, 0.47),
            ),
          )
          .join('')
      );
    case 9:
      return (
        p('M11 33 20 10H52L61 33', n, dark, 3) +
        p('M10 20H62Q66 20 66 25V49Q66 54 61 54H11Q6 54 6 49V25Q6 20 10 20Z', c) +
        p('M6 31V24Q6 20 10 20H17V16H29V20H62Q66 20 66 24V31Z', '#f1e8d7') +
        dot(36, 37, 14, milk, dark) +
        dot(36, 37, 10, '#344454', dark) +
        dot(33, 34, 3, '#c6ebf7') +
        p('M54 26h5', n, dark, 3.5)
      );
    case 10:
      return (
        p('M16 40Q6 5 37 10Q60 12 55 32', n, dark, 3) +
        p('M44 24Q35 4 46 8L50 19Q53 2 60 10L56 20Q71 11 67 24L50 30Z', green) +
        p('M11 48Q25 14 46 23Q62 33 49 46Q42 55 15 56Q8 57 11 48Z', c) +
        p('M27 30 32 37M37 52 33 46M18 42 22 45', n, '#924d2f') +
        dot(46, 36, 3, milk)
      );
    case 11:
      return (
        [0, 1]
          .map((x) =>
            transform(
              x ? 'translate(72 0) scale(-1 1)' : 'translate(0 0)',
              p('M36 35C24 29 20 12 6 11Q0 23 11 30Q6 42 19 42Q20 54 36 49Z', c) +
                stripe('M11 30 21 34M19 42 24 42', 3),
            ),
          )
          .join('') + star(36, 40, 1.02)
      );
  }
}
export function setArt(brown, id, hue, customFace, hatHue = hue) {
  const hatTransforms = [
    'translate(4 3) scale(.41)',
    'translate(13 -5) scale(.64)',
    'translate(13 -3) scale(.62)',
    'translate(12 -2) scale(.66)',
    'translate(16 -3) scale(.55)',
    'translate(16 -4) scale(.54)',
  ];
  const body = transform('translate(19 34) scale(.475)', themedArt(0, id, hue));
  const head = transform(
    'translate(11 4) scale(.695)',
    customFace ?? face(brown, id === 7 ? 6 : -1),
  );
  return wrap(
    body +
      head +
      transform(hatTransforms[id - 6] ?? 'translate(16 -4) scale(.55)', themedArt(1, id, hatHue)),
  );
}
function newMoveArt(i) {
  const brown = [10, 11, 15, 19, 22, 23, 26, 28, 30, 33].includes(i),
    fill = brown ? '#e5a57e' : '#fffdfa';
  const head = (tx, mode) => transform(tx, face(brown, mode));
  const accent = (path) => p(path, 'none', '#ee8247', 3);
  const paw = (x, y, angle, fur = fill) =>
    transform(
      'translate(' + x + ' ' + y + ') rotate(' + angle + ')',
      '<ellipse rx="6.5" ry="9.8" fill="' + fur + '"/>',
    );
  switch (i) {
    case 9:
      return (
        head('translate(7 -2) scale(.8)', 4) +
        paw(29, 48, 24) +
        paw(43, 48, -24) +
        accent('M35 9V3M27 11l-4-5M43 11l4-5') +
        sparkle(55, 47, 0.68)
      );
    case 10:
      return (
        paw(21, 50, 19) +
        paw(51, 50, -19) +
        head('translate(4 8) scale(.89 .78)', 6) +
        accent('M4 13v12l-3-4M67 13v12l3-4') +
        p('M27 8q9-4 18 0', 'none', '#cc784e', 2.5)
      );
    case 11:
      return (
        paw(30, 52, 53, '#713f31') +
        paw(48, 51, -52, '#713f31') +
        head('translate(16 -1) scale(.75) rotate(12 36 34)', 2) +
        paw(54, 44, 42) +
        paw(16, 37, 114) +
        accent('M3 16h13M10 23H2M3 50h11')
      );
    case 12:
      return (
        head('translate(7 0) scale(.8)', 6) +
        paw(10, 42, -29) +
        paw(62, 42, 29) +
        accent('M3 19 8 14 13 19M8 14v11M59 19l5-5 5 5M64 14v11')
      );
    case 13:
      return (
        head('translate(6 2) scale(.84) rotate(-9 36 35)', 3) +
        p('M16 38l-2 5m7-5-2 5M49 34l-2 5m7-5-2 5', 'none', '#e36768', 2.3) +
        paw(27, 45, -14) +
        paw(41, 43, 14)
      );
    case 14:
      return (
        head('translate(-1 7) scale(.8) rotate(8 36 35)', 6) +
        paw(43, 47, 69) +
        p('M55 28C31 12 50 5 55 15C62 5 79 16 55 28Z', '#ff7580', '#cb4858', 1.85) +
        accent('M49 33l3-3m7 7 4-2')
      );
    case 15:
      return (
        head('translate(8 1) scale(.8) rotate(18 36 35)', 4) +
        paw(18, 48, 64) +
        paw(46, 53, 64) +
        accent('M5 25Q3 32 6 37M61 45q5-4 6-10') +
        p('M52 11l5-7 6 7h-4v7h-4v-7Z', '#f9b053', 'none')
      );
    case 18:
      return head('translate(6 4) scale(.83)', 4) + accent('M34 3v11l-4-4m4 4 4-4M5 33v9m62-9v9');
    case 19:
      return (
        head('translate(4 3) scale(.85) rotate(-7 36 35)', 6) +
        accent('M20 10Q36 4 55 10l-5-6M20 10l5-6')
      );
    case 20:
      return (
        head('translate(2 7) scale(.81) rotate(-12 36 35)', 1) +
        paw(55, 43, 44) +
        sparkle(56, 15, 1.18)
      );
    case 21:
      return (
        head('translate(7 6) scale(.8) rotate(13 36 35)', 0) +
        paw(29, 48, 46) +
        accent('M51 11q1-6 7-6c9 0 9 9 2 11l-2 3M58 24v0')
      );
    case 22:
      return (
        head('translate(8 8) scale(.78)', 4) +
        paw(9, 31, -27) +
        paw(63, 31, 27) +
        accent('M36 4v7m-16-4 5 6M52 7l-5 6')
      );
    case 23:
      return (
        head('translate(4 5) scale(.83)', 0) + paw(54, 24, -59) + accent('M56 13l3-5m2 10 6-3')
      );
    case 24:
      return (
        head('translate(1 1) scale(.83)', 1) +
        paw(50, 47, 34) +
        accent('M60 28q10 8 0 17l5-1m-5 1v-6')
      );
    case 25:
      return (
        head('translate(6 1) scale(.8) rotate(-10 36 35)', 6) +
        paw(21, 46, -24) +
        paw(53, 40, 26) +
        sparkle(53, 7, 0.71)
      );
    case 26:
      return (
        paw(17, 48, -36) +
        paw(55, 48, 36) +
        head('translate(9 -1) scale(.75)', 6) +
        accent('M27 28l5 2m13-2-5 2')
      );
    case 27:
      return (
        head('translate(12 -2) scale(.7)', 0) +
        paw(26, 49, 43) +
        paw(48, 50, 70) +
        accent('M6 53h6m-5-6h5')
      );
    case 28:
      return (
        head('translate(5 -3) scale(.75) rotate(-12 36 32)', 1) +
        paw(24, 50, 0) +
        paw(54, 42, 61) +
        accent('M44 57q13-1 20-11')
      );
    case 29:
      return (
        head('translate(3 3) scale(.8)', 0) +
        paw(27, 46, -30) +
        dot(54, 41, 13, fill, '#5e392d') +
        accent('M55 21l3-5m2 10 7-3')
      );
    case 30:
      return (
        head('translate(10 -4) scale(.7) rotate(14 36 32)', 0) +
        paw(13, 35, 104) +
        paw(59, 42, -68) +
        paw(34, 51, 0)
      );
    case 31:
      return (
        head('translate(10 -3) scale(.72)', 1) +
        paw(11, 25, -39) +
        paw(61, 25, 39) +
        accent('M14 42v8m44-8v8M24 48v9m24-9v9')
      );
    case 32:
      return (
        head('translate(7 3) scale(.78)', 6) +
        paw(30, 48, 17) +
        paw(42, 48, -17) +
        star(57, 12, 0.91)
      );
    case 33:
      return (
        head('translate(6 -2) scale(.8) rotate(8 36 33)', 4) +
        paw(23, 47, 54) +
        paw(45, 51, -54) +
        accent('M4 29l4 2m53-14 6-4m-5 11h6')
      );
    case 34:
      return (
        transform('translate(1 16) scale(.5) rotate(21 35 35)', face(false, 6)) +
        transform('translate(35 16) scale(.5) rotate(-21 35 35)', face(true, 6)) +
        accent('M17 7v10l-4-4m42-6v10l4-4')
      );
    case 35:
      return (
        transform('translate(-1 12) scale(.51) rotate(-14 35 35)', face(false, 4)) +
        transform('translate(37 12) scale(.51) rotate(14 35 35)', face(true, 1)) +
        paw(17, 49, 43, '#fffdfa') +
        paw(55, 49, -43, '#e5a57e') +
        accent('M32 14V6l9-2v9m-9 1h-4m13-1h-4')
      );
    case 16:
    case 17: {
      const high = i === 16;
      const pair =
        transform('translate(-1 12) scale(.51) rotate(-10 36 35)', face(false, 4)) +
        transform('translate(36 12) scale(.51) rotate(10 36 35)', face(true, high ? 4 : 2));
      return (
        pair +
        p('M13 41Q10 57 24 53L28 44', '#fffdfa') +
        p('M59 41Q62 57 48 53L44 44', '#e5a57e') +
        (high
          ? paw(30, 38, 19, '#fffdfa') + paw(42, 38, -19, '#e5a57e') + sparkle(36, 13, 1)
          : paw(28, 46, -64, '#fffdfa') + paw(44, 46, 64, '#e5a57e') + accent('M27 57q9 4 18 0'))
      );
    }
  }
}

function collectionArt(tab, id, color) {
  const milk = '#fff9e7',
    gold = '#ffcb5b',
    ink = '#503435',
    red = '#ec5461';
  const line = (d, hue = milk, width = 2.8) => p(d, 'none', hue, width);
  const coat = (hue) =>
    p('M24 8Q36 17 48 8L59 14 69 39 56 45 52 36 56 54Q36 60 16 54L20 36 16 45 3 39 13 14Z', hue);
  const buttonRow = (x, ys) => ys.map((y) => dot(x, y, 2.1, gold, ink)).join('');
  const cap = (hue) => p('M13 41Q14 10 36 10T59 41Z', hue);
  if (id === 22) {
    if (tab === 0)
      return coat(color) + line('M23 11Q31 25 50 26M19 51Q36 55 53 51M8 35l9 4m38 0 9-4', milk, 4)
        + line('M20 32H52', gold, 4) + flower(29, 42, 4) + flower(43, 45, 3);
    if (tab === 1)
      return line('M9 41 60 11M52 16V41M60 11V34', '#c38435', 3)
        + dot(52, 42, 4, color, ink) + dot(60, 35, 3, gold, ink) + flower(19, 20, 7)
        + [0, 72, 144, 216, 288].map((a) => transform('rotate(' + a + ' 33 29)',
          dot(33, 18, 8, color, ink))).join('') + dot(33, 29, 6, gold);
    return line('M29 21Q36 1 43 21M36 43V56', ink, 3)
      + p('M24 19H48Q68 49 36 49T24 19Z', color) + line('M24 21H48M33 55H39', gold, 5)
      + flower(36, 35, 6);
  }
  if (id === 23) {
    if (tab === 0)
      return coat(color) + line('M23 11 45 31M49 11 28 31', milk, 5) + line('M20 32H52', gold, 5)
        + line('M21 48h11q6-1 2-5l-3-1q-4-7-7 0l2 2M36 48h11q6-1 2-5l-3-1q-4-7-7 0l2 2', gold, 2);
    if (tab === 1)
      return cap(color) + line('M9 25H63M14 39H58', gold, 5)
        + dot(9, 25, 4, '#51c3aa', ink) + dot(63, 25, 4, '#51c3aa', ink)
        + p('M36 40Q18 34 19 17L30 23 36 6 42 23 53 17Q54 34 36 40Z', gold)
        + dot(36, 28, 6, '#51c3aa', ink);
    return line('M36 5V16M31 41l-2 13m12-13 2 13', color, 4)
      + line('M36 17Q55 4 49 21Q68 36 47 36Q47 53 36 42Q25 53 25 36Q4 36 23 21Q17 4 36 17Z', color, 5)
      + p('M36 14 51 29 36 44 21 29Z', color, ink, 1.4) + dot(36, 29, 6, gold);
  }
  if (id === 24) {
    const fish = (hue) => p('M4 0Q19-17 32 0Q19 17 4 0L-4 6V-6Z', hue, ink, 1.6)
      + dot(24, -1, 1.8, ink) + line('M13-5Q18 0 13 5', milk, 2.1);
    if (tab === 0)
      return coat(color) + line('M24 11 47 26M19 29H53M17 51H55', gold, 4)
        + transform('translate(24 40) scale(.86)', fish(red));
    if (tab === 1)
      return p('M36 47Q14 49 8 21Q23 20 29 30Q24 15 36 6Q48 15 43 30Q49 20 64 21Q58 49 36 47Z', color)
        + line('M13 27Q26 30 36 45Q46 30 59 27M36 15V44', gold, 2)
        + line('M18 46H54', '#388f89', 6) + dot(36, 31, 7, milk, ink);
    return line('M23 20 36 6 49 20M36 43V56', gold, 4) + dot(36, 8, 4, color, ink)
      + transform('translate(19 19) rotate(65)', fish(color))
      + transform('translate(41 45) rotate(-65)', fish('#50bfa1'));
  }
  if (id === 25 || id === 26) {
    const skirt = id === 26;
    if (tab === 0) {
      const robe = coat(color)
        + line('M8 35l9 4m38 0 9-4M18 50Q36 54 54 50M21 13Q36 30 51 13', milk, 5);
      return skirt
        ? robe + line('M20 32H52M24 48l2-12m22 12-2-12', gold, 2.8) + flower(36, 31, 5)
          + flower(30, 43, 3) + flower(43, 43, 3)
        : robe + line('M36 21V46M29 29h14M29 40h14', gold, 3) + buttonRow(36, [29, 40]);
    }
    if (tab === 1) {
      const spiral = 'M24 22C15 7 1 20 7 31C11 39 22 34 17 26Q15 23 13 27';
      const curl = line(spiral, ink, 8) + line(spiral, '#ffbd58', 5);
      const pair = curl + transform('translate(72 0) scale(-1 1)', curl);
      if (skirt)
        return line('M9 40Q29 4 54 23L63 40', color, 6) + pair
          + line('M12 39V52M60 39V52', gold, 4) + flower(12, 37, 4.5)
          + flower(60, 37, 4.5) + flower(36, 17, 5);
      return cap(milk) + line('M14 41H58', color, 6) + pair + dot(36, 28, 12, '#ffddad')
        + dot(31, 29, 1.9, ink) + dot(41, 29, 1.9, ink)
        + line('M34 33Q36 36 38 33', ink, 1.5)
        + [29, 36, 43].map((x) => dot(x, 18, 5, milk, '#e5c796')).join('')
        + dot(36, 9, 4, color, ink);
    }
    const cord = line('M19 7 36 22 53 7', gold, 3);
    if (skirt)
      return cord + line('M33 39V54M39 39V54', red, 4)
        + [0, 72, 144, 216, 288].map((a) => transform('rotate(' + a + ' 36 27)',
          dot(36, 17, 8, color, '#bd8245'))).join('') + dot(36, 27, 6, gold, ink);
    return cord + line('M23 32V51M49 32V51', color, 5)
      + p('M28 20Q36 9 44 20C62 14 62 41 46 34Q36 45 26 34C10 41 10 14 28 20Z', gold)
      + dot(36, 27, 6, color) + dot(36, 46, 7, gold, ink) + dot(36, 49, 2, ink);
  }
  if (tab === 0)
    switch (id) {
      case 12:
        return (
          coat(color) + line('M18 48Q36 52 54 48M26 33v7h-5m25-7v7h5') + buttonRow(36, [22, 31, 40])
        );
      case 13:
        return (
          coat(milk) +
          p('M23 11 28 9 30 24H42L44 9 49 11V24L55 54Q36 60 17 54L23 24Z', color) +
          line('M23 33H49', gold, 5) +
          flower(29, 45, 3.8) +
          flower(43, 45, 3.8)
        );
      case 14:
        return (
          coat(color) +
          line('M17 13Q36 23 55 13M20 50Q36 54 52 50M8 37l6 3m44 0 6-3', milk, 6) +
          line('M30 29h12m-12 11h12', ink, 4)
        );
      case 15:
        return (
          coat(color) +
          p('M23 9Q36 17 49 9L36 30Z', milk) +
          buttonRow(29, [31, 39, 47]) +
          buttonRow(43, [31, 39, 47]) +
          line('M7 34l10 4M55 38l10-4', gold)
        );
      case 16:
        return (
          coat(milk) +
          line('M19 46H53M24 14Q36 22 48 14M7 34l10 4M55 38l10-4', color, 5) +
          p('M24 24H48V40H24Z', ink) +
          line('M28 29H44', color, 4) +
          dot(30, 36, 2, red) +
          dot(36, 36, 2, gold) +
          dot(42, 36, 2, '#7acc8b')
        );
      case 17:
        return (
          p('M21 8Q36 16 51 8Q67 14 55 26L50 24 62 50Q36 63 10 50L22 24 17 26Q5 14 21 8Z', color) +
          line('M18 36q18 9 36 0M13 47q23 11 46 0', milk, 5) +
          p('M36 24Q20 11 21 24T36 28Q51 37 51 24T36 24Z', red)
        );
      case 18:
        return (
          coat(color) +
          p('M23 9Q36 17 49 9L36 44Z', milk) +
          p('M36 17L26 13V24L36 21 46 24V13Z', red) +
          buttonRow(36, [28, 35])
        );
      case 19:
        return coat(color) + line('M20 22H52M19 47H53M36 26V43M28 30 44 39M28 39 44 30');
      case 20:
        return (
          coat(color) +
          line('M36 14V53M17 49Q36 53 55 49', gold) +
          [22, 32, 42]
            .map((y) =>
              transform(
                'translate(36 ' + y + ')',
                line('M0 0C-14 -11-14 11 0 0C14 -11 14 11 0 0', gold, 2),
              ),
            )
            .join('')
        );
      case 21:
        return (
          coat(color) +
          line('M22 11 40 38V53M19 48H53M21 39l8-4m14 0 8 4', '#c8d4e3') +
          star(45, 23, 0.73)
        );
    }
  if (tab === 1)
    switch (id) {
      case 12:
        return (
          p('M12 36L21 12Q36 6 51 12L60 36 68 48Q36 56 4 48Z', color) +
          line('M13 34Q36 42 59 34') +
          dot(36, 25, 10, gold, ink) +
          dot(32, 23, 1.7, ink) +
          dot(40, 23, 1.7, ink) +
          line('M34 29H38', '#e56d39')
        );
      case 13:
        return (
          cap(color) +
          line('M15 32Q36 38 57 32', red, 6) +
          p('M14 37Q36 44 58 37C73 36 73 53 36 53S-1 36 14 37Z', color) +
          flower(21, 32, 6)
        );
      case 14:
        return (
          cap(color) +
          p('M10 36H62Q68 46 62 52H10Q4 46 10 36Z', milk) +
          dot(36, 10, 8, milk, ink) +
          line('M29 20L27 31M43 20L45 31')
        );
      case 15:
        return (
          p('M11 35Q-8 7 36 9Q80 7 61 35Z', milk) +
          p('M10 32H62V43H10Z', color) +
          p('M12 43Q36 64 60 43Z', ink) +
          star(36, 29, 0.94)
        );
      case 16:
        return (
          line('M10 56Q35 18 62 56', color, 6) +
          dot(36, 25, 15, color, ink) +
          line('M9 35Q34 34 62 13', gold, 5) +
          sparkle(58, 36, 0.92)
        );
      case 17:
        return (
          p('M36 8 58 52Q36 59 14 52Z', color) +
          line('M23 38L45 30M19 48L50 38') +
          dot(36, 10, 6, gold, ink)
        );
      case 18:
        return (
          p('M20 42L15 9Q36 4 57 9L52 42Q74 40 67 50Q36 59 5 50Q-2 40 20 42Z', color) +
          line('M21 36Q36 40 51 36', red, 7) +
          star(36, 36, 0.9)
        );
      case 19:
        return (
          line('M28 51Q14 33 19 9M18 32Q6 32 6 18M44 51Q58 33 53 9M54 32Q66 32 66 18', color, 7) +
          line('M19 50Q36 40 53 50', '#69994c', 6) +
          dot(31, 46, 5, red) +
          dot(41, 46, 5, red)
        );
      case 20:
        return (
          cap(color) +
          dot(36, 10, 5, gold, ink) +
          p('M11 36H61V49Q36 54 11 49Z', ink) +
          dot(36, 43, 6, gold)
        );
      case 21:
        return (
          p('M5 27Q31 16 54 24L67 9 64 29 69 45 54 38Q35 34 5 43Z', color) +
          star(21, 31, 0.57) +
          star(40, 29, 0.57)
        );
    }
  switch (id) {
    case 12:
      return (
        line('M36 23V51Q28 61 24 50', ink, 4) +
        p('M6 37Q8 16 36 16T66 37Q52 30 46 37Q36 31 26 37Q16 30 6 37Z', color) +
        dot(36, 14, 9, gold, ink) +
        dot(32, 13, 1.4, ink) +
        dot(40, 13, 1.4, ink) +
        line('M34 17H38', '#e56d39')
      );
    case 13:
      return (
        line('M36 55V30M36 49L24 43M36 49L48 43', '#679742', 5) +
        Array.from({ length: 10 }, (_, j) =>
          dot(36 + 15 * Math.sin(j * 0.628), 24 + 15 * Math.cos(j * 0.628), 6, color, ink),
        ).join('') +
        dot(36, 24, 11, '#975233', ink)
      );
    case 14:
      return (
        p('M8 13H64V51H8Z', milk) +
        line('M8 13 36 34 64 13', color, 3) +
        p('M36 42C10 27 29 19 36 29C44 19 62 27 36 42Z', color)
      );
    case 15:
      return (
        p('M9 43L16 12H29L33 27H39L43 12H56L63 43Z', color) +
        [21, 51]
          .map((x) => dot(x, 41, 14, ink) + dot(x, 41, 10, '#4b769f') + dot(x - 4, 37, 3, milk))
          .join('')
      );
    case 16:
      return (
        p('M12 42V15Q20 4 28 15V42ZM44 42V15Q52 4 60 15V42Z', color) +
        line('M12 29H28M44 29H60') +
        line('M30 26H42', ink, 9) +
        p('M13 43 20 58 27 43ZM45 43 52 58 59 43Z', gold)
      );
    case 17:
      return (
        line('M36 32V56', ink, 5) +
        dot(36, 25, 21, color, ink) +
        line('M36 25q4 -5 7 0q0 10 -9 8q-13 -3 -8 -14q9 -14 21 -3q10 14 -4 22')
      );
    case 18:
      return (
        line('M17 55L44 21', color, 6) +
        star(45, 21, 1.65) +
        sparkle(17, 18, 0.9) +
        sparkle(54, 46, 0.69)
      );
    case 19:
      return (
        line('M8 9Q36 48 64 9', color, 7) +
        dot(36, 39, 17, gold, ink) +
        line('M20 38H52', ink) +
        dot(36, 45, 3, ink)
      );
    case 20:
      return (
        p('M21 12H51V50H21Z', gold) +
        dot(36, 31, 22, color, ink) +
        line('M31 11Q17 32 31 51M41 11Q55 32 41 51M36 53V60', gold)
      );
    case 21:
      return (
        p('M14 50L37 18 53 32 23 57Z', color) +
        dot(46, 21, 16, '#566070', ink) +
        line('M33 12L56 33M24 37L36 46', gold)
      );
  }
}
