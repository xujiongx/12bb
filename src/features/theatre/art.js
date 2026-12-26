import { TAU } from '../../shared/math.js';

export const ink = '#48241f';
export const fur = { bubu: '#dda68b', yier: '#fffefd' };
const paths = new Map();
export function path(c, d, fill, stroke = ink, w = 4.2) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const shape = paths.get(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(shape);
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke(shape);
  }
}
export function oval(c, x, y, rx, ry, fill, stroke, w = 4.2, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function ramp(c, top, bottom, ...colors) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function berry(c, x, y, scale = 1, tilt = 0, half = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(scale, scale);
  path(
    c,
    'M0 -21 C24 -32 38 -12 20 13 Q0 44 -20 13 C-38 -12 -24 -32 0 -21Z',
    ramp(c, -22, 25, '#ff8573', '#f74141', '#d92741'),
    '#752530',
    3.3
  );
  if (half < 1) {
    c.save();
    c.globalAlpha *= 1 - half;
    oval(c, -16, -10, 3, 6, '#ffe7d1aa', null, 0, 0.58);
    for (const [sx, sy] of [
      [-8, -6],
      [4, -9],
      [15, -6],
      [-16, 1],
      [-2, 3],
      [10, 4],
      [-5, 13],
      [4, 14],
    ])
      oval(c, sx, sy, 1.55, 2.4, '#ffe496');
    c.restore();
  }
  if (half) {
    c.save();
    c.scale(half, 1);
    path(
      c,
      'M0 -15 C19 -26 29 -10 13 11 Q0 32 -13 11 C-29 -10 -19 -26 0 -15Z',
      '#ffe4b9',
      '#ff9584',
      2
    );
    c.restore();
  }
  path(
    c,
    'M-2 -22 Q-10 -33 -21 -23 Q-17 -19 -9 -19 Q-16 -14 -11 -11 L-1 -17 Q5 -9 10 -12 L7 -19 Q18 -16 21 -21 Q13 -29 4 -23 L5 -30 Q2 -34 -2 -30Z',
    '#90ba49',
    '#39532d',
    2.6
  );
  c.restore();
}
// Point on the cubic handle in basket-local coordinates, measured from the rim.
const basketScale = 0.94;
export function basketGrip(t) {
  const q = 1 - t;
  return {
    x: basketScale * (38 * (t ** 3 - q ** 3) + 117 * t * q * (t - q)),
    y: basketScale * (1 - 192 * t * q),
  };
}
export function basket(c, x, y, tilt) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(basketScale, basketScale);
  for (const [color, width] of [
    ['#6b3823', 9],
    ['#efb364', 4],
  ])
    path(c, 'M-38 1 C-39 -63 39 -63 38 1', null, color, width);
  path(
    c,
    'M-48 0 L-39 35 Q-35 45 -26 46 Q0 51 26 46 Q35 45 39 35 L48 0Z',
    '#d68440',
    '#713c27',
    3.6
  );
  path(c, 'M-41 16 Q0 26 41 16 M-37 30 Q0 39 37 30', null, '#ffbf68', 7);
  path(c, 'M-29 6 L-23 43 M-10 7 L-8 45 M10 7 L8 45 M29 6 L23 43', null, '#964c2caa', 3.2);
  oval(c, 0, 1, 49, 10, '#9b4d30', '#6e3825', 4);
  path(c, 'M-48 3 Q0 15 48 3', null, '#ffcb80', 5);
  path(
    c,
    'M-40 5 Q-36 18 -23 10 Q-17 23 -5 11 Q3 24 13 10 Q20 22 29 9 Q41 17 43 5 Q0 13 -40 5',
    '#fff6e3',
    '#994635',
    1.3
  );
  c.restore();
}
export function heart(c, x, y, k, angle) {
  if (k <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(k, k);
  path(c, 'M0 17 C-45 -6 -16 -31 0 -15 C16 -31 45 -6 0 17Z', '#ff7383', '#fff6dd', 3);
  oval(c, -11, -11, 4, 2.4, '#fff3d5');
  c.restore();
}
export function spark(c, x, y, k) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  path(c, 'M0 -16 Q2 -1 12 0 Q2 2 0 16 Q-2 2 -12 0 Q-2 -1 0 -16', '#ffdb50', '#fff8cd', 2.6);
  c.restore();
}

// The picnic blanket sits in the same plane as the shadows. Clip the checks
// to the turned corners so they remain inside the cloth during camera moves.
export function blanket(c) {
  c.save();
  c.translate(0, -8);
  c.scale(1, 0.37);
  const cloth =
    'M-238 -144 Q-233 -153 -213 -151 L222 -146 Q234 -146 239 -129 L283 80 Q288 100 264 105 L-252 116 Q-284 119 -280 89Z';
  c.save();
  c.translate(0, 12);
  path(c, cloth, '#693a2b45', null);
  c.restore();
  path(c, cloth, '#fff2cf', '#995044', 3);
  c.clip(paths.get(cloth));
  c.fillStyle = '#ee625456';
  for (let i = -7; i <= 7; i++) {
    c.save();
    c.translate(i * 42, 0);
    c.transform(1, 0, i * 0.028, 1, 0, 0);
    c.fillRect(-10, -170, 21, 305);
    c.restore();
  }
  for (let i = -3; i <= 2; i++) c.fillRect(-290, i * 49 - 15, 580, 25);
  c.setLineDash([7, 5]);
  path(c, 'M-280 92 L285 82', null, '#fff8e3', 4);
  c.restore();
}

// Leaves surround the fruit until the stem springs back on picking.
export function strawberryPlant(c, pluck) {
  c.save();
  oval(c, 0, 0, 69, 9, '#4f3e252d');
  for (const [x, y, a, s, tint] of [
    [-19, -37, -1.27, 0.81, '#6ba246'],
    [4, -33, 0.77, 0.95, '#89bb54'],
    [0, -42, -0.35, 0.96, '#a0c54f'],
    [24, -16, 1.14, 0.8, '#73ae54'],
    [-21, -10, -1.44, 0.74, '#96bf4d'],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(a - 0.16 * pluck);
    c.scale(s, s);
    path(
      c,
      'M0 17 Q-29 9 -25 -11 L-21 -11 Q-27 -27 -16 -33 L-14 -30 Q-7 -46 0 -43 Q8 -42 14 -33 L18 -36 Q29 -24 23 -12 L27 -13 Q29 8 0 17Z',
      tint,
      '#486d33',
      2.8
    );
    path(c, 'M0 18 V-32 M-15 -14 L0 -5 L16 -15 M-10 -25 L0 -17 L9 -24', null, '#e4ee8a', 2.1);
    c.restore();
  }
  for (const [x, y] of [
    [-42, -48],
    [31, -14],
  ]) {
    c.save();
    c.translate(x, y);
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      oval(c, 0, 8, 6, 8, '#fffdf0', '#9d8139', 1.2);
    }
    oval(c, 0, 0, 5, 5, '#ffc643');
    c.restore();
  }
  c.restore();
}
