// Two layers bracket the performers. All motion is sampled in seconds for scrubbing.
const { sin, cos, PI } = Math;
const paths = new Map();
export function coast(c, t, front) {
  c.lineJoin = c.lineCap = 'round';
  function gradient(y, end, ...colors) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function shape(path, fill, stroke, width = 2) {
    if (typeof path === 'string') {
      if (!paths.has(path)) paths.set(path, new Path2D(path));
      path = paths.get(path);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(path);
    }
  }
  function oval(x, y, w, h, fill, edge) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, 2 * PI);
    shape(p, fill, edge);
  }
  function at(x, y, rotation, scale, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(scale, Math.abs(scale));
    draw();
    c.restore();
  }
  function glint(x, y, s) {
    at(x, y, 0, s, () => shape('M0-11Q0-1 8 0Q0 1 0 11Q0 1-8 0Q0-1 0-11', '#fffef1'));
  }
  function cloud() {
    shape(
      'M-115 0Q-106-30-78-24C-68-66-35-60-21-50C-15-113 61-106 58-45Q93-58 97-24Q131-24 132 0Q46 9-115 0Z',
      gradient(-65, 2, '#fffef1', '#fffdf7', '#cff0fb'),
    );
    shape('M-133 2Q-93-3 117 0M-89 10H-28M91 6H148', null, '#fffdf6', 5);
  }
  function gull() {
    const y = -9 + 7 * sin(3 * t);
    const p = new Path2D();
    p.moveTo(-21, y);
    p.quadraticCurveTo(-5, y - 2, 0, 1);
    p.quadraticCurveTo(7, y - 5, 21, y + 1);
    shape(p, null, '#437795', 3.6);
  }
  function sky() {
    c.fillStyle = gradient(0, 233, '#66c5f2', '#ace6fb', '#fff6d7');
    c.fillRect(0, 0, 1280, 241);
    const glow = c.createRadialGradient(634, 135, 34, 634, 135, 177);
    glow.addColorStop(0, '#ffeabc');
    glow.addColorStop(0.26, '#fffbbca3');
    glow.addColorStop(1, '#fffbb500');
    oval(634, 135, 177, 177, glow);
    oval(634, 135, 42, 42, '#fffee8');
    at(41 + 12 * sin(0.12 * t), 165, 0, 1.75, cloud);
    at(310 + 16 * sin(0.19 * t), 64, 0, 0.65, cloud);
    at(945 + 11 * sin(0.14 * t), 136, 0, 1.9, cloud);
    at(557 + 10 * sin(0.13 * t), 204, 0, 0.67, cloud);
    at(493 + 52 * sin(0.16 * t), 54 + 9 * cos(0.6 * t), -0.18, 0.85, gull);
    at(547 + 46 * sin(0.16 * t), 79 + 7 * sin(0.6 * t), 0.17, 0.6, gull);
    shape(
      'M0 200 Q73 211 134 226 Q296 242 380 224 Q400 204 434 221 Q454 201 507 228 H582 Q637 200 682 213 Q704 181 775 213 L860 204 Q1146 202 1280 170 V244 H0Z',
      '#8ecfcf',
    );
    shape(
      'M0 182 Q24 170 32 185 Q62 173 71 191 Q104 189 124 221 L195 234 H0 M1280 178 Q1255 163 1229 180 Q1207 175 1192 193 Q1160 185 1139 213 L1005 235 H1280',
      '#5cbcaa',
    );
  }
  function sail() {
    oval(0, 9, 38, 3, '#259cc48a');
    shape('M-36-5H39L23 6H-20Z', '#fff7de', '#3187a3');
    shape('M0-6V-73', null, '#6d8291', 3);
    shape('M0-73L22-69L0-64', '#ff735c');
    shape('M-4-65Q-27-51-32-13L-4-9Z', '#fffced', '#e6e6dc');
    shape('M4-58Q24-37 33-14L4-10Z', '#ff9770');
    shape('M-20-47L-4-43V-30L-26-36Z', '#ffbd49');
  }
  function sea() {
    c.fillStyle = gradient(367, 720, '#fff5d8', '#ffe9af', '#ffce84');
    c.fillRect(0, 365, 1280, 355);
    function swell(x) {
      return (
        441 +
        15 * sin(x * 0.009 + t * 0.75) +
        7 * sin(x * 0.024 - t * 0.7) +
        4 * sin(x * 0.051 - t * 0.45) +
        10 * cos(t * 1.28)
      );
    }
    const wave = new Path2D();
    wave.moveTo(-4, 231);
    wave.lineTo(1284, 231);
    for (let x = 1284; x >= -4; x -= 4) wave.lineTo(x, swell(x));
    c.save();
    c.translate(0, 18);
    shape(wave, '#f7cc8a85');
    c.restore();
    shape(wave, gradient(232, 467, '#25a6d5', '#25c5d2', '#83e6d7', '#d2f9da'), '#fffef7', 4);
    for (let x = 0; x < 1290; x += 13) {
      const n = 1.6 + 1.6 * cos(x * 7 + t);
      oval(x, swell(x) - 1, 11, 3 + n, '#fffff1');
      if (n > 1.5) oval(x, swell(x) - 11 - n, 2 * n, n, '#fffdebcf');
    }
    for (let i = 0; i < 128; i++) {
      const x = ((i * 193) % 1280) + sin(i * 4 + t) * 8,
        y = 235 + ((i * 47) % 157) + 3 * cos(i + t * 1.6);
      oval(x, y, 4 + 7 * (1 + cos(i + t)), 1.65, '#fafff69e');
    }
    for (let i = 0; i < 22; i++) {
      const x = 635 + sin(i * 6.91 + t * 0.9) * (14 + i * 1.6);
      const y = 235 + i * 5.1 + sin(t * 2 + i);
      oval(x, y, 11 + 8 * cos(i + t * 2), 1.45, '#ffffd984');
    }
    for (let i = 0; i < 18; i++)
      glint((i * 199) % 1280, 259 + ((i * 69) % 128), 0.12 + 0.36 * (1 + sin(i * 7 + 2.7 * t)));
    at(149 + 16 * sin(0.21 * t), 264 + 2 * sin(t * 1.7), 0.055 * sin(1.7 * t), 0.91, sail);
    at(1103 - 6 * sin(0.3 * t), 254 + sin(t * 1.55), 0.05 * cos(t * 1.7), -0.55, sail);
    for (let i = 1; i < 132; i++) {
      const x = (i * 613) % 1280,
        y = 489 + ((i * 167) % 229);
      oval(x, y, 1.1 + 2 * (i % 4), 1 + (i % 2), i % 3 ? '#e48d3742' : '#fff8d694');
    }
  }
  function umbrella() {
    oval(97, 528, 171, 24, '#ce7a4154');
    at(55, 307, -0.22, 1, () => {
      shape('M-6 222V-11Q0-21 6-11V222Z', '#ffdfae', '#af6541');
      shape('M2 0V220', null, '#efb36f', 3);
      shape('M-167 84Q-13-82 167 84Q0 134-167 84Z', '#bb4b45', '#b95645');
      const canopy = new Path2D(
        'M-167 84Q-131 1 0 0Q131 1 167 84Q152 114 116 92Q66 125 0 96Q-65 125-116 92Q-149 115-167 84Z',
      );
      shape(canopy, gradient(0, 105, '#ff937c', '#ff5b54'), '#b24e3f', 3);
      c.save();
      c.clip(canopy);
      shape(
        'M0 0Q93 4 122 89Q137 109 157 96Q141 109 116 92Q90 123 55 111Q70 98 58 80Q34 7 0 0 M0 0Q-30 2-58 80Q-64 99-55 111Q-92 120-116 92Q-91 6 0 0Z',
        gradient(12, 112, '#fffde6', '#ffefce'),
      );
      shape('M-167 84Q-38 68 167 84', null, '#fff5ce', 5);
      c.restore();
      shape('M-16 11Q-70 16-101 34', null, '#fff8d3a8', 4);
      oval(0, -3, 10, 8, '#ffbd48', '#af6541');
    });
  }
  function leaf() {
    shape(
      'M0 0 Q86-97 215 46 Q150 14 120 17L99-6L108 15L80 14L58-7L69 14Q23 17 0 0Z',
      gradient(-42, 33, '#95d24e', '#44aa5b', '#197b5a'),
      '#257755',
      2.5,
    );
    shape('M2 0Q84-48 194 33Q75-22 2 0', '#abd851');
  }
  function palm() {
    oval(1242, 517, 138, 21, '#c1803d46');
    const trunk = new Path2D(
      'M1212 518Q1237 267 1143 87L1167 78Q1265 198 1289 516Q1255 530 1212 518Z',
    );
    shape(trunk, '#c47540', '#854629', 4);
    c.save();
    c.clip(trunk);
    shape('M1214 518Q1240 265 1147 89L1159 80Q1253 239 1247 522Z', '#f5b86d');
    for (let i = 1; i < 9; i++)
      at(1152 + 24 * i - 1.68 * i * i, 95 + i * 51, -0.18, 0.41 + i * 0.081, () =>
        shape('M-34-9Q14 16 62-8Q32 30-34-9', '#9e5835'),
      );
    c.restore();
    for (const [i, [rot, k]] of [
      [-0.91, -1.13],
      [0.32, -1.05],
      [-0.32, 1.12],
      [1.12, -0.86],
      [0.72, 0.88],
      [0.03, -1.25],
    ].entries()) {
      at(1153, 85, rot + sin(t * 1.42 + i) * 0.023, k, leaf);
    }
    for (const [x, y] of [
      [1151, 104],
      [1181, 102],
      [1165, 125],
    ]) {
      oval(x, y, 18, 19, gradient(y - 20, y + 19, '#bd7b44', '#79422c'), '#6c4829');
      oval(x - 6, y - 7, 5, 3, '#ffd28897');
    }
  }
  function ball() {
    oval(92, 587, 60, 10, '#bc6a3859');
    at(78, 540, -0.41, 1, () => {
      oval(0, 0, 52, 52, '#fffeeb', '#b76540');
      shape(
        'M-12-19 Q2-45 34-39Q47-30 52-7Q34-22-12-19M-12-19Q-46-17-48 19Q-57-12-37-35Q-15-33-12-19',
        '#fc6945',
      );
      shape('M-12-19Q16 1 8 51Q28 49 37 36Q30 0-12-19', '#27bbd0');
      shape('M-12-19Q-39 3-25 45Q-14 53-6 51Q-17 21-12-19', '#ffca43');
      oval(-12, -19, 9, 8, '#fff', '#dc9772');
      oval(0, 0, 52, 52, gradient(-50, 53, '#fff5', '#fff0', '#ad485942'), '#a8674a');
    });
  }
  function castle() {
    oval(1172, 594, 133, 19, '#c483394a');
    shape('M1168 473V394', null, '#935434', 4);
    at(1168, 396, sin(t * 3) * 0.046, 1, () =>
      shape('M0 0Q20-5 49 10Q31 11 0 23Z', '#ff7362', '#b14c3b'),
    );
    function tower() {
      shape(
        'M-45 0L-36-94L-44-104V-131H-23V-116H-10V-131H10V-116H23V-131H44V-104L36-94L45 0Z',
        gradient(-129, 0, '#ffd785', '#f4b759', '#dc8a3e'),
        '#bb753a',
        3,
      );
      shape('M15-95L35-94L44-1H11Z M-43-103H42L35-94H-37Z', '#d48d40');
      shape('M-41-126H-27M-7-126H6M26-126H39M-38-107H27M-31-89L-37-16', null, '#fff1b3', 4);
      shape('M-12-52V-69A10 10 0 0 1 8-69V-52Z', '#a86137', '#ffe6a3', 3);
    }
    at(1168, 570, 0, 1, tower);
    at(1103, 588, 0, 0.72, tower);
    at(1231, 589, 0, 0.78, tower);
    shape('M1112 588L1117 523H1215L1219 588Z', '#fac06a', '#be7637', 3);
    shape('M1143 588V564A22 22 0 0 1 1187 564V588', '#a35f34', '#ffe6a1', 5);
    shape('M1119 530H1212', null, '#ffe9a0', 6);
    for (let i = 0; i < 21; i++)
      oval(1060 + i * 11, 590 + 2 * cos(i * 5), 11, 4 + (i % 4), i % 3 ? '#f6bd68' : '#ffd986');
  }
  function star() {
    shape(
      'M0-32Q4-36 10-9Q40-10 30-1L14 10Q23 36 12 27L-2 17Q-28 38-20 20L-15 7Q-45-11-22-9L-9-10Z',
      gradient(-25, 23, '#ffa476', '#ef6550'),
      '#ce5f44',
      2.3,
    );
    for (let j = 0; j < 5; j++) {
      oval(0, -10, 2.5, 2.4, '#ffe6ae');
      oval(0, -18, 1.5, 1.5, '#ffe6ae');
      c.rotate((2 * PI) / 5);
    }
  }
  if (!front) {
    sky();
    sea();
    palm();
    umbrella();
    return;
  }
  ball();
  castle();
  at(187, 582, 0.16, 0.78, star);
  at(1237, 656, -0.38, 1, star);
}
