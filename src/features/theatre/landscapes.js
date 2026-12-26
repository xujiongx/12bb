// Original backgrounds in a common 1280×720 film gate. Paint the detailed
// scenery once, then sample each animated accent directly from movie time.
const { sin, cos, PI } = Math;
const plates = new Map();

function paint(c, scene) {
  const lake = scene === 'lake';
  const field = scene === 'field';
  let seed = 87;
  const rand = (n = 1) => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n;
  const pick = (colors) => colors[Math.floor(rand(colors.length))];
  c.lineJoin = c.lineCap = 'round';
  function shape(path, fill, stroke, width = 2) {
    if (typeof path === 'string') path = new Path2D(path);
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
  function oval(x, y, w, h, color, rotation = 0, edge) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, rotation, 0, 2 * PI);
    shape(p, color, edge);
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function at(x, y, s, draw, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(s, Math.abs(s));
    draw();
    c.restore();
  }
  function grad(top, bottom, ...colors) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function glow(x, y, r, rgb) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb + 'ee');
    g.addColorStop(0.32, rgb + '6a');
    g.addColorStop(1, rgb + '00');
    oval(x, y, r, r, g);
  }
  function cloud() {
    shape(
      'M-176 0 C-162-9-154-13-123-13Q-119-50-80-41C-58-105 19-123 46-58Q92-63 104-24Q152-30 177-6L209-1Q91 11-176 0',
      lake
        ? grad(-75, 6, '#ffa9a8', '#ffb396', '#ffe7ae')
        : grad(-70, 2, '#fffef2', '#fffef9', '#d7f6ff'),
    );
    shape('M-174 6L95 4L-112 12M30 17L144 10L116 17', lake ? '#ffe2a2' : '#fffefa');
    for (let i = 0; i < 7; i++)
      oval(rand(420) - 210, rand(10) + 10, rand(20) + 3, 1.5, lake ? '#fff6b57a' : '#ffffffad');
  }
  function canopy(x, y, r, palette) {
    const [shadow, mid, light, spark] = palette;
    oval(x, y, r, r * 0.76, shadow);
    for (let i = 0; i < 21; i++) {
      const angle = (i * PI * 2) / 21,
        sz = r * (0.16 + rand(0.21));
      const xx = x + r * 0.84 * cos(angle),
        yy = y + r * 0.67 * sin(angle);
      oval(xx, yy, sz, sz * 0.86, shadow);
    }
    for (let i = 0; i < 39; i++) {
      const angle = rand(PI * 2),
        dist = Math.sqrt(rand()),
        sz = r * (0.12 + rand(0.21));
      const xx = x + r * 0.88 * dist * cos(angle),
        yy = y + r * (0.58 * dist * sin(angle) - 0.19);
      oval(xx, yy, sz, sz * 0.88, mid);
      if (yy < y || rand() < 0.25) oval(xx - sz * 0.21, yy - sz * 0.3, sz * 0.83, sz * 0.7, light);
    }
    for (let i = 0; i < 130; i++) {
      const angle = rand(PI * 2),
        dist = Math.sqrt(rand()),
        sz = r * (0.017 + rand(0.072));
      const xx = x + r * 1.15 * dist * cos(angle),
        yy = y + r * (0.8 * dist * sin(angle) - 0.14);
      oval(
        xx,
        yy,
        sz * 1.3,
        sz * 0.61,
        yy < y ? pick([mid, light, spark]) : pick([shadow, mid, light]),
        rand(2.3) - 1.15,
      );
    }
  }
  const bush = ['#588653', '#76a852', '#99bd50', '#d7e86b'];
  const oak = lake
    ? ['#634351', '#91495a', '#c3655b', '#ffab64']
    : ['#396f59', '#528e4b', '#7fb248', '#bfdc51'];
  function tree() {
    shape(
      'M-63 3Q-20-22-30-236L-112-327L-41-287L-83-456L-9-318L10-503L32-311L145-435L26-233Q22-19 60 0Q25-11 13-4L-7-14Z',
      lake ? '#5f4656' : '#806245',
      '#674835',
      4,
    );
    shape(
      'M41-7Q7-27 14-245L79-342L13-280L7-352Q6-204-9-173Q0-118 7-28Z',
      lake ? '#b45f55' : '#ab7a49',
    );
    shape('M-42 0Q-19-42-12-122M-21-235L-47-294M1-301L-48-362', null, '#4a363660', 5);
    for (const [x, y, r] of [
      [-134, -324, 85],
      [154, -400, 150],
      [-31, -467, 225],
      [-232, -470, 123],
      [55, -319, 92],
    ])
      canopy(x, y, r, oak);
  }
  function blossom(color) {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5;
      oval(cos(a) * 7, sin(a) * 7, 6.8, 4.2, color, a);
    }
    oval(0, 0, 4, 3.6, '#ee9937');
    oval(-1, -1, 3, 2.5, '#ffda54');
  }
  function flower() {
    const h = 16 + rand(46),
      x = rand(20) - 10;
    shape('M0 0Q-3 -18 ' + x + ' ' + -h, null, lake ? '#626041' : '#568236', 2.6);
    oval(-7, -13, 10, 4, lake ? '#9b8146' : '#89b334', 0.66);
    oval(6, -8, 9, 3, lake ? '#db9544' : '#579837', -0.74);
    at(
      x,
      -h,
      0.65 + rand(0.52),
      () =>
        blossom(
          pick(
            lake ? ['#fff2aa', '#ffab60', '#ffdfa0'] : ['#fffde5', '#ffffff', '#ffd24b', '#ff9185'],
          ),
        ),
      rand(2),
    );
  }
  function grass(top, height, count) {
    for (let i = 0; i < count; i++) {
      const x = rand(1280),
        y = top + rand(height),
        s = 0.24 + (y - top) / height;
      const color = pick(
        lake
          ? ['#ffd97477', '#8a594366', '#864d3f45', '#ffce6c88']
          : ['#f9f4849e', '#588b3540', '#73963844', '#fbffb980'],
      );
      oval(x, y, rand(14) * s + 1, rand(2.8) + 0.5, color);
      if (rand() < 0.2) at(x, y, s, () => shape('M-8 0L-14-10L-4-4L-3-17L1-5L10-14L5 1Z', color));
    }
  }
  // Atmospheric perspective, mountain foothills and distant tree line.
  sky();
  function sky() {
    rect(
      0,
      0,
      1280,
      720,
      lake
        ? grad(0, 350, '#9988c4', '#f49baf', '#ffbe82', '#ffeaa2')
        : grad(0, 345, field ? '#5dbdf2' : '#70cbef', '#afe7fe', '#fffac3'),
    );
    at(142, 119, 1.63, cloud);
    at(522, 92, 0.46, cloud);
    at(988, 165, 1.64, cloud);
    at(778, 209, 0.51, cloud);
    at(337, 211, 0.86, cloud);
    if (lake) {
      glow(660, 196, 245, '#ffda74');
      glow(660, 196, 125, '#fff1a6');
      oval(660, 196, 62, 62, '#fff9c9');
    } else {
      glow(723, 12, 249, '#fff6b5');
    }
    shape(
      'M0 174L114 118L244 205L332 182L449 247L529 195L607 230L712 161Q742 145 761 163L919 260L1032 193L1186 235L1280 177V430H0Z',
      lake ? grad(164, 342, '#d88585', '#ffca7e') : grad(160, 360, '#7fb9cb', '#d4e9b3'),
    );
    shape(
      'M607 230L712 161Q742 145 761 163L831 206L761 183L771 204L734 177L692 218L694 200Z',
      lake ? '#ffb579' : '#e2f4e1ad',
    );
    shape(
      'M0 210Q80 184 191 233T355 242Q456 209 573 267T829 239Q983 149 1112 218L1280 212V420H0Z',
      lake ? grad(190, 339, '#bd717e', '#ffaa76') : grad(190, 380, '#6aa7a0', '#c4de8c'),
    );
    const pattern = lake
      ? ['#995975', '#ac6376', '#c16e72', '#dc7f5f']
      : ['#589788', '#68a283', '#80b482', '#beda8f'];
    for (let x = -10; x < 1300; x += 25)
      canopy(x, 300 + 20 * sin(0.012 * x) + 28 * cos(0.005 * x - 3), 20 + rand(41), pattern);
  }
  if (lake) {
    rect(0, 331, 1280, 215, grad(331, 542, '#ffbe83', '#e89182', '#a0769c', '#684f79'));
    glow(660, 332, 235, '#ffc955');
    for (let i = 0; i < 550; i++) {
      const yy = 331 + rand(195),
        xx = rand(1280);
      oval(xx, yy, 3 + rand(38), rand(1.3) + 0.35, pick(['#ffd6a45e', '#ffabe066', '#7d49733a']));
    }
    for (let i = 0; i < 120; i++) {
      const y = rand(185);
      oval(660 + (rand() - 0.5) * (90 + y), 332 + y, rand(52) + 3, rand(2.9) + 0.8, '#fff09fc8');
    }
    shape(
      'M0 313 Q270 334 382 370Q450 387 254 385L0 391Z M1280 305Q1020 317 872 352L1280 362Z',
      '#875372',
    );
    for (const [x, y, s] of [
      [85, 355, 0.72],
      [213, 368, 0.42],
      [1050, 344, 0.55],
      [1199, 342, 0.72],
    ])
      at(x, y, s, tree);
    shape(
      'M0 462 Q283 495 408 504T855 506Q1130 481 1280 437V720H0Z',
      grad(461, 720, '#d88651', '#eab558', '#ffe493', '#bd8049'),
    );
    grass(516, 204, 1300);
    at(85, 506, 1.2, tree);
    at(1235, 502, -1.13, tree);
    for (const x of [9, 113, 1238, 1165, 1320]) canopy(x, 510, 77, oak);
    glow(669, 265, 299, '#ffb34b');
  } else {
    rect(0, 328, 1280, 392, grad(328, 683, '#a2c94e', '#dce96b', '#8fbd4b'));
    shape('M0 313 Q358 302 776 414L1280 375V556H0Z', grad(320, 420, '#9ed163', '#daeb78'));
    shape('M1280 266 Q1080 288 654 410L1280 429Z', '#aecf6b');
    for (let i = 0; i < 10; i++)
      shape(
        'M' +
          (680 + i * 65) +
          ' 351Q678 366 ' +
          (i * 210 - 362) +
          ' 447L' +
          (i * 210 - 300) +
          ' 447Z',
        '#ebe989ad',
      );
    grass(366, 220, 1800);
    if (field) farm();
    else porch();
  }
  function farm() {
    at(277, 327, 0.56, tree);
    at(69, 358, 0.87, tree);
    at(1165, 348, -0.72, tree);
    for (let x = 0; x < 1340; x += 62) canopy(x, 358 + rand(12), 27 + rand(14), bush);
    // Timber barn, dormer and wind vane.
    at(936, 361, 1, () => {
      const edge = '#7b4b3e';
      shape('M-30-130L167-156V-9L-51 0Z', '#bd493e', edge, 3);
      for (let x = 52; x < 159; x += 15) rect(x, -98, 3, 86, '#9f3e39');
      shape('M-117 0V-108L-85-171L-26-207L30-174L68-105V0Z', '#ed6a51', edge, 4);
      for (let x = -110; x < 64; x += 12) rect(x, -100, 2, 99, '#ca4939');
      shape(
        'M-132-100L-93-181L-25-220L110-222L150-189L181-117L65-98L25-169L-26-200L-78-166L-109-100Z',
        '#8b3836',
        edge,
        4,
      );
      shape('M-25-219L110-222L147-188L40-180Z', '#ef6751');
      shape('M40-180L147-188L181-117L76-101Z', grad(-190, -110, '#cd4d3c', '#ae4133'));
      for (let j = 0; j < 6; j++) shape('M' + (44 + j * 19) + ' -178l32 72', null, '#e9654a', 2);
      shape(
        'M-124-100L-86-174L-26-210L33-174L70-100M-108-100V0M54-100V0M-110-99H52',
        null,
        '#fff0c5',
        9,
      );
      rect(-72, -78, 87, 78, '#a73631');
      shape('M-70 0V-79H15V0M-67-78L12 0M-67 0L13-78M-29-78V0', null, '#ffe7af', 6);
      oval(-27, -139, 23, 23, '#fff4c5');
      oval(-27, -139, 17, 17, '#745356');
      shape('M-27-162V-118M-47-139H-6M91-75H133V-43H91ZM111-75V-43', null, '#fff2ce', 5);
      shape(
        'M-24-223V-274M-47-258L2-263L-7-269M1-263L-5-254M-43-258L-54-266M-43-258L-52-247',
        null,
        edge,
        4,
      );
      oval(-24, -276, 4, 4, '#edb134');
    });
    for (let i = 0; i < 3; i++) {
      rect(0, 370 + i * 23, 1280, 8, '#a88151');
      rect(0, 368 + i * 23, 1280, 6, '#fff2bf');
    }
    for (let x = -20; x < 1300; x += 96)
      at(x, 435, 1, () => shape('M-9 0V-78L0-88L9-78V0Z', '#fff8d7', '#ac875c'));
    shape(
      'M0 442Q363 412 763 444T1280 430V720H0Z',
      grad(435, 720, '#a3c54a', '#fff1aa', '#efc680', '#c4a558'),
    );
    grass(501, 214, 730);
    for (let j = 0; j < 2; j++) {
      for (let x = -42; x < 1360; x += 45 + j * 14) {
        const y = 436 + 42 * j + sin(x * 0.011) * 10 + rand(18);
        at(x, y, 0.53 + j * 0.31, strawberryPatch);
      }
    }
    for (let i = 0; i < 13; i++) {
      for (const side of [0, 1])
        at(
          (side ? 1280 : 0) + (side ? -1 : 1) * rand(188),
          522 + i * 17,
          0.9 + i * 0.05,
          strawberryPatch,
        );
    }
  }
  function strawberryPatch() {
    oval(0, 0, 63, 14, '#80662463');
    for (let i = 0; i < 9; i++) {
      const x = rand(107) - 54,
        y = -20 - rand(43);
      at(
        x,
        y,
        0.6 + rand(0.8),
        () => {
          shape(
            'M0 15Q-32-10-22-17Q-21-36-9-32Q3-43 15-34Q33-34 25-15Q32-6 0 15',
            grad(-35, 13, pick(['#d5e853', '#afd83a', '#91c449']), '#428047'),
            '#457b3f',
            1.6,
          );
          shape('M0 12V-23M0-9L13-20M0 0L-11-9', null, '#ebee7eaa', 2);
        },
        x / 60,
      );
    }
    for (let i = 0; i < 3; i++)
      at(
        rand(96) - 48,
        -13 - rand(33),
        0.53 + rand(0.7),
        () => {
          shape(
            'M0-14C-35-19-12 18 0 19C12 18 33-19 0-14Z',
            grad(-12, 16, '#ff9e62', '#ff4142', '#d32132'),
            '#b73231',
          );
          shape('M-15-15L-7-18L-9-23L1-18L7-23L7-17L14-14L6-13L0-9L-5-14Z', '#4b9139');
          for (let j = -1; j < 2; j++) oval(j * 7, -4, 1.3, 2, '#ffdfa7');
          oval(-3, 4, 1.1, 2, '#ffcc88');
          oval(5, 5, 1.1, 2, '#ffdf9d');
          oval(-8, -9, 4, 2, '#ffccb9', -0.6);
        },
        rand(1.3) - 0.6,
      );
    at(rand(70) - 35, -69, 0.66 + rand(0.44), () => blossom('#fffcdf'));
  }
  function porch() {
    at(1120, 465, -1.18, tree);
    for (let x = 0; x < 1360; x += 82) canopy(x, 444 + rand(28), 56 + rand(30), bush);
    for (let i = 0; i < 89; i++) at(rand(1280), 473 + rand(17), 0.58 + rand(0.6), flower);
    const edge = '#825130';
    rect(0, 0, 422, 497, grad(0, 490, '#a66947', '#f1bf7e', '#d79457'));
    for (let y = 0; y < 490; y += 48) {
      rect(0, y, 416, 4, '#935839');
      rect(0, y + 5, 416, 4, '#ffdb914d');
      for (let i = 0; i < 8; i++)
        oval(rand(390), y + rand(27) + 12, rand(58) + 2, rand(2), pick(['#f7d69755', '#a76e424a']));
    }
    shape('M0 0H423V98L0 190Z', '#693a3350');
    rect(365, 0, 64, 502, edge);
    rect(370, 0, 53, 492, '#b97a47');
    rect(401, 0, 22, 492, '#f2b46a');
    shape('M0 137L424 49L564-7H0Z', '#935539', edge, 5);
    shape('M0 117L424 22L503-7', null, '#f0b360', 16);
    rect(35, 142, 263, 235, edge);
    rect(42, 149, 249, 221, '#ffe19e');
    rect(55, 162, 223, 191, edge);
    rect(61, 168, 211, 179, grad(168, 346, '#448d9e', '#abdbcb', '#fceec4'));
    shape(
      'M63 168H128Q124 258 89 272L126 345H60Z M272 168H202Q204 263 241 272L203 345H272Z',
      '#fff6d9',
    );
    shape('M77 170L71 261M104 169L80 263M247 170L251 258M221 170L242 261', null, '#eed8ab', 5);
    shape('M59 249H272M165 168V347', null, '#ffe4ac', 10);
    rect(20, 355, 293, 21, edge);
    rect(21, 356, 293, 10, '#ffd388');
    rect(0, 489, 1280, 231, grad(489, 720, '#efb373', '#ffda95', '#d3935d'));
    for (const y of [490, 522, 565, 622, 705]) {
      rect(0, y, 1280, 3, '#875138af');
      rect(0, y + 3, 1280, 4, '#ffeda380');
      for (let i = 0; i < 83; i++)
        oval(
          rand(1280),
          y + 7 + rand((y - 485) * 0.17 + 21),
          rand(60),
          rand(2.3),
          pick(['#fffdd933', '#9a5c3030']),
        );
    }
    shape(
      'M164 491L119 524M819 490L847 523M473 524L450 565M1120 523L1179 565M160 566L57 622M741 565L767 622M416 622L372 705M953 622L1012 705',
      null,
      '#a6623e',
      3,
    );
    shape('M0 489H430L52 655H0Z M1280 490H1030L708 720H1280Z', '#8951462a');
    for (let i = 0; i < 94; i++)
      oval(1120 + rand(340) - 184, 501 + rand(218), 13 + rand(29), 6 + rand(11), '#fff6b247', -0.3);
    for (const [x, y, s] of [
      [107, 525, 1.62],
      [223, 534, 1.04],
      [1194, 532, 1.72],
    ])
      at(x, y, s, () => {
        oval(0, 0, 61, 8, '#8e4f3188');
        shape('M-47-59L-32-2Q0 8 32-2L47-59Z', '#c86c41', edge);
        shape('M-10-53L-5-1L29-4L40-54Z', '#ef995a');
        shape('M-51-66H51V-47H-51Z', '#ee8951', edge);
        canopy(0, -81, 46, bush);
        for (let i = 0; i < 12; i++)
          at(
            rand(101) - 51,
            -67 - rand(54),
            0.48 + rand(0.73),
            () => blossom(pick(['#fff7ce', '#ff7167', '#ffae36', '#ffa6a4'])),
            rand(2),
          );
      });
    for (let x = 23; x < 466; x += 45) canopy(x, -15 + 34 * sin(x * 0.033), 27 + rand(29), oak);
    glow(665, 55, 295, '#fff6ba');
  }
  if (scene !== 'porch') {
    for (let i = 0; i < 76; i++) {
      const x = rand(316),
        s = 1.64 - x / 260;
      at(i % 2 ? x : 1280 - x, 555 + rand(205), s, flower);
    }
    for (let i = 0; i < 32; i++) {
      const x = rand(1280);
      at(x, 713 + rand(75) + (x > 283 && x < 990 ? 76 : 0), 1.5 + rand(0.7), flower);
    }
  }
  // Fine, stable grain rather than moving noise on each exported frame.
  const pixels = c.getImageData(0, 0, 1280, 720);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = rand(9) - 4.5;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += value;
  }
  c.putImageData(pixels, 0, 0);
}

export function drawLandscape(ctx, scene, t = 0) {
  if (!plates.has(scene)) {
    const plate = document.createElement('canvas');
    plate.width = 1280;
    plate.height = 720;
    paint(plate.getContext('2d'), scene);
    plates.set(scene, plate);
  }
  ctx.save();
  ctx.drawImage(plates.get(scene), 0, 0);
  const lake = scene === 'lake';
  for (let i = 0; i < 38; i++) {
    const phase = i * 13.77 + t * (0.86 + (i % 5) * 0.12);
    ctx.fillStyle = lake ? '#fff493' : '#fffde2';
    ctx.globalAlpha = 0.3 + 0.26 * cos(phase * 2);
    ctx.beginPath();
    ctx.arc(
      ((i * 173) % 1280) + 24 * sin(phase * 0.45),
      253 + ((i * 133) % 364) + 19 * sin(phase * 0.53),
      1.3 + (i % 5) * 0.51,
      0,
      PI * 2,
    );
    ctx.fill();
    if (lake) {
      ctx.fillStyle = '#fffede';
      ctx.beginPath();
      ctx.ellipse(
        660 + sin(i * 7) * 197 + 6 * sin(phase),
        345 + ((i * 47) % 143),
        10 + 8 * cos(phase),
        1.42,
        0,
        0,
        PI * 2,
      );
      ctx.fill();
    }
  }
  if (!lake)
    for (const [x, y, k] of [
      [516, 174, 0],
      [1008, 254, 3],
    ]) {
      ctx.save();
      ctx.globalAlpha = 0.93;
      ctx.translate(x + 85 * sin(0.63 * t + k), y + 22 * cos(t * 1.3 + k) + 8 * sin(3.5 * t));
      ctx.rotate(sin(t + k) * 0.7);
      ctx.scale(0.22 + 0.78 * Math.abs(cos(11 * t + k)), 1);
      for (const side of [-1, 1]) {
        ctx.fillStyle = k ? '#fffde4' : '#ffbc37';
        ctx.strokeStyle = k ? '#c2ae72' : '#cb6a37';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(side * 6, -3, 5.4, 9, side * 0.7, 0, PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(side * 4, 5, 4, 5, side * -0.65, 0, PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  ctx.restore();
}
