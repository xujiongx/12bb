import { dish } from '../food.js';

const { PI, sin, cos } = Math;
let park, treats;
const bark = '#7e4831';
function ellipse(g, color, x, y, r, h = r, tilt = 0) {
  g.beginPath();
  g.ellipse(x, y, r, h, tilt, 0, 2 * PI);
  g.fillStyle = color;
  g.fill();
}
function stroke(g, d, fill, color, width = 3) {
  const p = new Path2D(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (color) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke(p);
  }
  return p;
}
function fade(g, y, y2, ...colors) {
  const grad = g.createLinearGradient(0, y, 0, y2);
  colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
  return grad;
}
function flower(g, x, y, r, angle, fill = '#fff4ef') {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(r / 20, r / 20);
  for (let i = 0; i < 5; i++) {
    stroke(g, 'M0 1C-11-6-10-22-4-20Q-1-20 0-16Q1-20 4-20C10-22 11-6 0 1', fill, '#f5989777', 0.9);
    g.rotate((PI * 2) / 5);
  }
  ellipse(g, '#ff9c8899', 0, 0, 7);
  for (let j = 0; j < 7; j++) ellipse(g, '#ffb527', cos(j * 0.9) * 4, sin(j * 0.9) * 4, 1.35);
  g.restore();
}
function tree(g, rand) {
  // The branch forks just beyond the frame. Small, sunlit sprays sit above shaded clusters.
  stroke(
    g,
    'M-20 341Q68 292 67 180Q154 139 310 114L372 79Q186 114 127 108Q172 66 192-25H147Q134 73 40 105Q48 19 16-30H-22Z',
    fade(g, 0, 323, '#915553', '#ab6863', '#955b45'),
  );
  stroke(
    g,
    'M32 271Q74 214 61 161Q107 160 184 130Q116 140 53 143Q64 216 32 271 M-10 215 Q28 187 19 83Q36 203-10 237Z',
    '#c97e69',
  );
  const clumps = [
    [12, 138, 129],
    [127, 77, 120],
    [243, 42, 93],
    [315, 60, 58],
    [407, 15, 68],
    [504, -4, 45],
    [565, -12, 30],
    [150, 162, 52],
    [26, 248, 51],
  ];
  for (const [x, y, r] of clumps) {
    for (const [i, color] of ['#eb8399', '#ffabba', '#ffc8c9', '#ffd7d6'].entries()) {
      const offset = y - r * i * 0.23;
      ellipse(g, color, x, offset, r, r * 0.65);
      for (let j = 0; j < 25; j++) {
        const a = (2 * PI * j) / 25;
        ellipse(
          g,
          color,
          x + cos(a) * r * 0.85,
          offset + sin(a) * r * 0.58,
          r * (0.14 + rand() * 0.2),
        );
      }
    }
    for (let j = 0; j < 36; j++) {
      const a = rand() * PI * 2,
        d = rand() * r;
      ellipse(
        g,
        rand() < 0.6 ? '#fff9e696' : '#fd879655',
        x + cos(a) * d,
        y + sin(a) * d * 0.76,
        r * (rand() * 0.062 + 0.016),
      );
    }
  }
  for (const [x, y, r] of [
    [13, 221, 31],
    [64, 218, 22],
    [99, 174, 24],
    [121, 147, 32],
    [132, 197, 17],
    [160, 179, 25],
    [176, 143, 20],
    [221, 77, 26],
    [256, 108, 27],
    [298, 110, 14],
    [352, 77, 17],
    [391, 52, 24],
    [460, 36, 13],
    [523, 10, 21],
  ]) {
    ellipse(g, '#9bb868', x + 11, y - 13, 8, r, 0.75);
    flower(g, x, y, r, rand() * 3, rand() < 0.5 ? '#fff3ec' : '#ffe1e4');
  }
}
function blanket(g) {
  const path = 'M253 486L1031 486Q1055 486 1069 506L1263 749H13L221 505Q232 486 253 486Z';
  const mat = stroke(g, path, fade(g, 486, 720, '#fff8dc', '#fff5db', '#ffeccb'), '#d86e60', 8);
  g.save();
  g.clip(mat);
  for (let i = -12; i <= 12; i++) {
    const x = 640 + i * 49,
      bx = 640 + i * 79;
    stroke(g, 'M' + x + ' 486h24 L' + (bx + 38) + ' 720h-38Z', '#ff696d61');
  }
  g.fillStyle = '#ff716e65';
  for (let i = 0; i < 9; i++) g.fillRect(0, 497 + i * 16 + i * i * 2, 1280, 8 + 2 * i);
  g.setLineDash([9, 6]);
  stroke(g, 'M62 727L239 508Q245 500 261 500H1028Q1046 500 1054 514L1222 725', null, '#fffdf2', 3);
  g.restore();
}
function basket(g) {
  g.save();
  g.translate(119, 566);
  ellipse(g, '#83513740', -3, 1, 124, 20);
  const handle = 'M-76-83C-76-235 77-233 75-83';
  stroke(g, handle, null, bark, 21);
  stroke(g, handle, null, '#f2b659', 13);
  stroke(g, handle, null, '#ffda7e', 4);
  g.save();
  g.rotate(-0.52);
  g.translate(0, -104);
  stroke(
    g,
    'M-25 29L-24-61C-24-102 27-101 25-54L22 35Z',
    fade(g, -91, 8, '#ffde83', '#f4a64e', '#cb6737'),
    bark,
    3.4,
  );
  for (let j = 0; j < 3; j++) ellipse(g, '#fff1b8', 3, -61 + j * 20, 16, 5, -0.39);
  g.restore();
  for (let i = 0; i < 5; i++)
    ellipse(g, i % 2 ? '#73a657' : '#acd960', 54 + i * 6, -109, 14, 36, i * 0.42);
  ellipse(g, bark, 20, -103, 37, 33);
  ellipse(g, '#f64f50', 20, -103, 34, 30);
  ellipse(g, '#fff2d6', 4, -118, 9, 4, -0.48);
  stroke(g, 'M21-124L16-148', null, bark, 5);
  ellipse(g, '#77bb59', 31, -144, 8, 16, 0.95);
  const body = stroke(
    g,
    'M-99-92Q-94-33-77-7Q0 9 77-7Q94-33 99-92Z',
    fade(g, -92, 3, '#d68340', '#fabc64', '#eda656'),
    bark,
    4,
  );
  g.save();
  g.clip(body);
  for (let i = -5; i <= 5; i++)
    stroke(g, 'M' + 19 * i + '-92L' + 15 * i + ' 0', null, '#9c54298c', 4);
  for (let j = 0; j < 4; j++) {
    g.translate(0, 17);
    stroke(g, 'M-88-91Q0-82 88-91', null, '#ae612f', 4);
    stroke(g, 'M-88-86Q0-77 88-86', null, '#ffe395', 4);
  }
  g.restore();
  stroke(g, 'M-106-88Q-1-80 106-88', null, bark, 22);
  stroke(g, 'M-106-88Q-1-80 106-88', null, '#ffcc6d', 15);
  stroke(g, 'M-67-103L40-99L-6-38Q-10-34-15-39Z', '#ff7364', bark, 3);
  stroke(g, 'M-56-102L-12-50L30-99', null, '#ffded7', 3);
  flower(g, -13, -78, 15, 0.15);
  g.restore();
}
function milk(g) {
  g.save();
  g.translate(1170, 509);
  g.rotate(0.1);
  ellipse(g, '#83654249', 0, 14, 70, 15);
  stroke(g, 'M-50-93L-35-126H34L51-96V8L15 20L-50 15Z', '#fff9e4', bark, 4);
  stroke(g, 'M15-91L34-126L51-96V8L15 20Z', '#ffacb7', bark, 3);
  stroke(g, 'M-50-93L-35-126H34L15-91Z', '#ff95a7', bark);
  stroke(g, 'M-35-124V-135H34V-124Z', '#fff3dc', bark);
  stroke(g, 'M-50-11Q-22-7 15-8L15 20L-50 15Z', '#ff9cb2', bark);
  stroke(g, 'M35-105L43-163L68-172', null, bark, 12);
  stroke(g, 'M35-105L43-163L68-172', null, '#fffcdb', 7);
  stroke(g, 'M-16-28C-48-53-38-70-17-65C5-71 14-52-16-28Z', '#ff6265', '#a83a34', 3);
  for (let i = 0; i < 3; i++) ellipse(g, '#6dab54', -16 + (i - 1) * 8, -67, 4, 10, (i - 1) * 1.14);
  for (const [x, y] of [
    [-24, -52],
    [-11, -52],
    [-17, -43],
  ])
    ellipse(g, '#fff2b8', x, y, 1.5, 2.5);
  g.restore();
}
function layer(front) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const g = canvas.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  if (front) {
    basket(g);
    milk(g);
    dish(g, 'cake', 1111, 559, 189);
    return canvas;
  }
  let seed = 293;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = fade(g, 0, 340, '#65cce8', '#b7eff3', '#fff9e2');
  g.fillRect(0, 0, 1280, 720);
  for (const [x, y, r] of [
    [336, 186, 58],
    [825, 83, 40],
    [1108, 203, 63],
    [653, 190, 32],
  ]) {
    for (let i = 0; i < 7; i++)
      ellipse(g, '#fffdf1', x + (i - 3) * r * 0.77, y, r, rand() * 0.57 * r + r * 0.3);
    ellipse(g, '#fffdf1', x, y + r * 0.42, r * 3.55, r * 0.25);
  }
  stroke(g, 'M0 207 Q158 233 393 303T840 265Q1103 190 1280 270V421H0Z', '#9cd9b5');
  stroke(g, 'M0 287Q194 233 373 305T796 307T1280 297V383H0Z', '#7ec89f');
  for (let i = 0; i < 27; i++) {
    const x = i * 52,
      y = 337 + sin(i * 2.41) * 12,
      r = rand() * 40 + 33;
    stroke(g, 'M' + x + ' ' + y + 'v64', null, '#bb8a6e', 8);
    ellipse(g, '#fb9eae', x, y, r, r * 0.8);
    for (let j = 0; j < 25; j++) {
      const a = (j * 2 * PI) / 25;
      ellipse(
        g,
        '#ffd7d7',
        x + 0.78 * r * sin(a),
        y + 0.56 * r * cos(a) - r * 0.23,
        r * (0.13 + rand() * 0.22),
      );
    }
    ellipse(g, '#ffd7d7', x, y - r * 0.23, r * 0.8, r * 0.6);
  }
  g.fillStyle = fade(g, 380, 477, '#76dccf', '#caeece');
  g.fillRect(0, 380, 1280, 126);
  for (let i = 0; i < 88; i++)
    ellipse(g, '#e2fff6bc', rand() * 1280, 381 + rand() * 104, rand() * 33 + 4, 1.7);
  stroke(
    g,
    'M0 387Q149 389 333 427T768 439Q1178 375 1280 395V720H0Z',
    fade(g, 394, 720, '#fff29a', '#cce976', '#a1cc60', '#6bab51'),
  );
  for (let i = 0; i < 510; i++) {
    const x = rand() * 1280,
      y = 410 + rand() * 310;
    if (x > 240 && x < 1010 && y < 455) continue;
    ellipse(g, i % 2 ? '#68ac5361' : '#ffffb19c', x, y, rand() * 14 + 3, 1 + rand() * 2);
    if (i % 11 === 0) flower(g, x, y, 8 + rand() * 4, rand() * PI);
  }
  tree(g, rand);
  g.save();
  g.translate(1280, 0);
  g.scale(-0.73, 0.83);
  tree(g, rand);
  g.restore();
  blanket(g);
  for (let i = 0; i < 57; i++)
    ellipse(
      g,
      '#ffd6e0',
      rand() * 1280,
      441 + rand() * 267,
      rand() * 5 + 4,
      2 + rand() * 2,
      rand() - 0.5,
    );
  return canvas;
}
export function picnic(g, t, front) {
  if (front) {
    treats ??= layer(true);
    g.drawImage(treats, 0, 0);
  } else {
    park ??= layer(false);
    g.drawImage(park, 0, 0);
  }
  for (let i = 0; i < (front ? 9 : 37); i++) {
    const u = (i * 0.61803 + t * (0.073 + 0.0017 * i)) % 1;
    const x = ((i * 217.3 + u * 375 + sin(t * 1.75 + i) * 36) % 1350) - 35,
      y = u * 642 - 23;
    const opacity = Math.min(1, (1 - u) * 7) * (front ? 0.9 : 0.68);
    g.save();
    g.translate(x, y);
    g.rotate(i + t * 2.9);
    g.scale(0.41 + 0.49 * sin(i * 3 + t * 2.1), front ? 1.06 : 0.73);
    g.globalAlpha = opacity;
    stroke(g, 'M0 10C-13 1-7-16 0-7C7-16 13 1 0 10Z', '#ffd4de', '#ff9cae', 1.2);
    g.restore();
  }
}
