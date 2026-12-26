const { PI, sin, cos } = Math;
let landscape;

function glow(g, x, y, r, color, h = r) {
  g.save();
  g.translate(x, y);
  g.scale(r, h);
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  g.fillStyle = light;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
function oval(g, color, x, y, rx, ry = rx, angle = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
  g.fill();
}
function shape(g, d, color, edge, width = 3) {
  const p = new Path2D(d);
  if (color) {
    g.fillStyle = color;
    g.fill(p);
  }
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke(p);
  }
}
function gradient(g, y, end, ...colors) {
  const fill = g.createLinearGradient(0, y, 0, end);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}
function pine(g, x, y, height, light, shade) {
  g.save();
  g.translate(x, y);
  g.scale(height / 200, height / 200);
  g.fillStyle = shade;
  g.fillRect(-5, -65, 10, 65);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    shape(
      g,
      'M-1-200Q2-204 6-189 Q13-161 27-150 Q32-143 17-144 Q25-123 42-113 Q49-104 25-108 Q33-86 53-76 Q62-67 33-70 Q42-53 65-40 Q74-30 48-31 Q25-27-1-28Z',
      side > 0 ? shade : light,
    );
    g.restore();
  }
  g.restore();
}
function tent(g) {
  const line = '#693e48';
  oval(g, '#221e4a77', 97, 517, 190, 25);
  shape(
    g,
    'M-117 483 L7 310 116 330 233 508 109 525 -99 516Z',
    gradient(g, 330, 513, '#ee8e49', '#fcad4f', '#ed7b3f'),
    line,
    4,
  );
  shape(g, 'M-109 490 L7 315 110 334 Q-8 418-109 490Z', '#ffd47688');
  shape(g, 'M-110 495 Q10 483 109 495 L224 477 233 508 109 525 -110 512Z', '#b95244', line);
  shape(
    g,
    'M115 330 L235 507 7 498Z',
    gradient(g, 333, 490, '#ffe2a3', '#ff9e46', '#ffcb64'),
    line,
    4,
  );
  shape(
    g,
    'M116 336 L190 503 45 499Z',
    gradient(g, 350, 495, '#f58136', '#ffbf43', '#fff3ad'),
    '#ae5234',
    3,
  );
  shape(g, 'M116 337 Q115 420 56 451 L18 499 42 500 Q111 426 116 337Z', '#fff0b3', '#ac573c');
  shape(g, 'M117 337 Q139 416 171 437 L229 499 193 505 Q113 434 117 337Z', '#ffe1a0', '#ad5038');
  shape(
    g,
    'M6 309 L119 326 Q94 363 74 421 L19 523 -14 516 Q64 385 73 333 L-5 315Z',
    gradient(g, 320, 510, '#ffeab2', '#ffc46c'),
    '#a45632',
  );
  shape(g, 'M115 326 Q146 379 198 415 L253 499 231 514 174 429Z', '#ffd076', line);
  shape(g, 'M-21 325 Q43 383 95 350', null, line, 2);
  for (let i = 0; i < 6; i++) {
    let x = i * 17,
      y = 345 + 12 * sin(i * 0.6);
    shape(
      g,
      'M' + x + ' ' + y + 'l4 17 10 -13Z',
      ['#f47d60', '#4aa9ae', '#ffed9c'][i % 3],
      line,
      1.6,
    );
  }
  shape(g, 'M90 351L129 307 M104 306L133 350', null, line, 7);
  shape(g, 'M91 349L127 308 M105 306L133 350', null, '#f8bf6e', 3);
  glow(g, 117, 477, 118, '#ffde7e77');
  glow(g, 102, 529, 237, '#ffab4559', 60);
  // Camp lantern with a little wire handle, standing in front of the tent.
  g.save();
  g.translate(62, 534);
  oval(g, '#562e3955', 0, 4, 35, 7);
  shape(g, 'M-15-44C-44-98 44-98 15-44', null, '#463448', 4);
  shape(g, 'M-17-42L-13-6H13L17-42Z', '#ffeb94', line);
  shape(g, 'M-25-42L-8-53V-60H8V-53L25-42Z M-16-10H16L20 0H-20Z', '#4a8a86', '#432e4c');
  oval(g, '#fffada', 0, -26, 5, 12);
  glow(g, 0, -21, 78, '#ffdf759f');
  g.restore();
}
function sky(g, random) {
  g.fillStyle = gradient(g, 0, 390, '#202452', '#41448e', '#8b77c7', '#ffa99f');
  g.fillRect(0, 0, 1280, 400);
  for (let i = 0; i < 110; i++) {
    const x = random() * 1280;
    glow(
      g,
      x,
      302 - x * 0.33 + random() * 126 - 63,
      80 + random() * 100,
      i % 2 ? '#c1b7ff10' : '#64b9ff11',
    );
  }
  for (let i = 0; i < 720; i++) {
    const x = random() * 1280;
    const y = i < 380 ? random() * 342 : 302 - x * 0.33 + (random() + random() - 1) * 100;
    oval(g, i % 3 ? '#ebf0ffad' : '#ffe4a1ab', x, y, 0.35 + random() ** 4 * 1.5);
  }
  glow(g, 1130, 122, 174, '#ffefae59');
  glow(g, 1130, 122, 90, '#ffe99d6b');
  shape(
    g,
    'M1139 70 A52 52 0 1 0 1182 124 A48 48 0 0 1 1139 70Z',
    gradient(g, 70, 175, '#fff9d3', '#ffdc77'),
  );
  glow(g, 675, 371, 600, '#ffca9d99', 141);
  shape(
    g,
    'M0 251 Q100 207 244 271 T476 289 Q543 242 620 294 T822 289 Q932 195 1050 256 T1280 209 V403H0Z',
    '#776aaa',
  );
  shape(
    g,
    'M0 236 Q142 211 288 293 T576 331 Q657 288 796 351 Q961 402 1058 321 T1280 234 V405H0Z',
    '#615c9e',
  );
  for (let i = 0; i < 150; i++) {
    const x = i * 9;
    pine(g, x, 395, 40 + 24 * random() + 26 * cos(x * 0.012), '#464d88', '#424980');
  }
  g.fillStyle = gradient(g, 380, 512, '#f5a9ae', '#a690cd', '#717dc2', '#3a678b');
  g.fillRect(0, 380, 1280, 135);
  for (let i = 0; i < 83; i++)
    oval(g, '#ffe0c965', random() * 1280, 382 + random() * 99, 5 + random() * 33, 0.8 + random());
  shape(
    g,
    'M0 278 Q189 291 376 376 L540 412 Q432 436 0 440Z M1280 344 Q1051 310 872 394L729 420Q898 439 1280 422Z',
    '#343f78',
  );
  for (let i = 0; i < 55; i++) {
    const left = i % 2 === 0;
    const dist = random() * 392;
    pine(
      g,
      left ? dist : 1280 - dist,
      414,
      160 - dist * 0.27 + random() * 65,
      '#34457b',
      '#303969',
    );
  }
  for (const [x, y, h] of [
    [20, 448, 365],
    [1237, 460, 292],
    [1150, 470, 212],
    [1300, 480, 374],
  ])
    pine(g, x, y, h, '#24496a', '#202f58');
  // A single slack cord keeps the middle of the sky clear for the actors.
  shape(g, 'M-10-3 Q281 91 715-9', null, '#211e49', 4);
  for (let i = 0; i < 10; i++) {
    const u = 0.064 + 0.091 * i,
      x = -10 + 582 * u + 143 * u * u,
      y = -3 + 188 * u - 194 * u * u;
    shape(g, 'M' + x + ' ' + y + 'v12', null, '#2a2449', 6);
    glow(g, x, y + 17, 40, '#ffca588c');
    oval(g, i % 3 ? '#fff2a7' : '#ffbe79', x, y + 18, 7, 9);
    oval(g, '#fffde3', x - 2, y + 15, 2, 3);
  }
}
function brush(g) {
  for (const side of [1, -1]) {
    g.save();
    g.translate(side === 1 ? 0 : 1280, 720);
    g.scale(side, 1);
    for (let i = 0; i < 29; i++) {
      const x = i * 8 - 5,
        y = 9 - (177 - x) * 0.32;
      const angle = sin(2.78 * i) * 0.55 + 0.42;
      const len = Math.max(14, 65 - x * 0.2 + 10 * cos(i * 1.32));
      oval(g, ['#18536a', '#337676', '#305d73', '#1b405b'][i % 4], x, y, len * 0.29, len, angle);
      oval(
        g,
        '#94dfbf44',
        x + sin(angle) * len * 0.37,
        y - cos(angle) * len * 0.37,
        1.2,
        len * 0.49,
        angle,
      );
    }
    for (let i = 0; i < 14; i++) {
      const x = 13 * i,
        y = 24 - (199 - x) * 0.2;
      oval(g, ['#192d4d', '#1c3c57', '#193651'][i % 3], x, y, 18, 44, 0.4 + 0.55 * sin(i * 2.2));
    }
    for (const [x, y, r] of [
      [22, -87, 6],
      [68, -51, 3.5],
      [138, -36, 4.5],
    ]) {
      for (let j = 0; j < 5; j++) {
        const a = (2 * PI * j) / 5;
        oval(g, '#ffe8b6', x + sin(a) * r * 1.3, y - cos(a) * r * 1.3, r * 0.8, r, a);
      }
      oval(g, '#ffbf56', x, y, r * 0.85);
    }
    g.restore();
  }
}
function backdrop() {
  const layer = document.createElement('canvas');
  layer.width = 1280;
  layer.height = 720;
  const g = layer.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  let seed = 2079;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sky(g, random);
  shape(
    g,
    'M0 409Q210 429 511 458 T1020 439 Q1189 397 1280 415 V720H0Z',
    gradient(g, 430, 720, '#366f78', '#58928b', '#24526b', '#172d50'),
  );
  glow(g, 679, 564, 634, '#c8d1978a', 97);
  for (let i = 0; i < 550; i++) {
    const y = 471 + random() * 245;
    oval(
      g,
      i % 3 ? '#18296328' : '#aae59946',
      random() * 1280,
      y,
      3 + random() * 14,
      1 + random() * 2,
    );
  }
  for (let i = 0; i < 105; i++) {
    const x = random() * 1280;
    const y = 484 + random() * 159;
    if (x > 203 && x < 1075 && y > 538 && y < 604) continue;
    for (let k = -1; k < 2; k++)
      oval(g, k % 2 ? '#284f648a' : '#86bf8d', x + k * 4, y, 1.8, 4 + random() * 6, -k * 0.56);
  }
  tent(g);
  brush(g);
  return layer;
}
function fire(g, t) {
  g.save();
  g.translate(1162, 541);
  const flicker = sin(8 * t) + 0.49 * sin(13 * t);
  glow(g, 0, 0, 265, '#ff9743a3', 74);
  glow(g, 0, -66, 178 + flicker * 9, '#ff9d445e');
  g.lineJoin = g.lineCap = 'round';
  oval(g, '#5b3d4a', 0, 0, 90, 23);
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9;
    oval(g, '#473952', 84 * cos(a), 19 * sin(a), 20, 13);
    oval(g, i % 2 ? '#82718a' : '#a98278', 84 * cos(a), 19 * sin(a) - 3, 18, 11);
    oval(g, '#ffbc80', 84 * cos(a), 19 * sin(a) - 10, 11, 3);
  }
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(0, -10 + i * 4);
    g.rotate([-0.4, 0.36, 0.05][i]);
    shape(g, 'M-55 0L55 0', null, '#582f3d', 28);
    shape(g, 'M-55-2L55-2', null, '#a95b39', 19);
    oval(g, '#e8985d', i === 1 ? 54 : -54, -1, 11, 11);
    oval(g, '#9e5539', i === 1 ? 54 : -54, -1, 6, 6);
    g.restore();
  }
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(0, -13);
    g.transform(
      1 - i * 0.21,
      0,
      0.078 * sin(4 * t + i),
      1 - i * 0.26 + 0.055 * sin(8 * t + i),
      0,
      0,
    );
    shape(
      g,
      'M-11 0Q-65-3-42-75Q-39-53-28-53 Q-26-82-9-95Q4-105 2-127 Q31-106 22-65Q38-68 37-86C70-31 45 6-11 0Z',
      ['#ff6438', '#ffc03c', '#fff7a9'][i],
    );
    g.restore();
  }
  glow(g, 0, -53, 103, '#ffbc4a88');
  for (let i = 0; i < 11; i++) {
    const u = (t * (0.44 + 0.02 * i) + 0.3819 * i) % 1;
    oval(
      g,
      '#ffd268',
      45 * sin(i * 7 + u * 3) + 18 * u,
      -78 - 149 * u,
      (1 - u) * 3.6,
      5 * (1 - u),
      sin(i + t),
    );
  }
  g.restore();
}

export function camp(g, t, front) {
  if (!front) {
    landscape ??= backdrop();
    g.drawImage(landscape, 0, 0);
    for (let i = 0; i < 23; i++) {
      const x = (178 + i * 257.45) % 1280,
        y = 36 + ((i * 73.19) % 210);
      const s = 3 + 2.6 * sin(2 * t + 7 * i);
      glow(g, x, y, s * 3, '#ffef9e5e');
      oval(g, '#fffed6', x, y, s, 0.9);
      oval(g, '#fffed6', x, y, 0.9, s * 1.4);
    }
    return;
  }
  fire(g, t);
  for (let i = 0; i < 10; i++) {
    const x = (i % 2 ? 1180 : 91) + sin(t * 0.54 + i * 8.11) * 80,
      y = 524 + 89 * sin(t * 0.59 + i * 2.7);

    const r = 2 + 0.77 * sin(2 * t + i);
    glow(g, x, y, r * 6, '#fff046b0');
    oval(g, '#fff8a1', x, y, r);
  }
}
