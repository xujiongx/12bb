// Panorama strips wrap at exact terrain periods, independent of playback speed and seeking.
const span = 1920;
let scenery;
function prepare() {
  const ink = '#623825',
    brass = '#ffcc6a',
    ivory = '#fff6db';
  let c;
  function sheet(width, height, paint) {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    c = el.getContext('2d');
    c.lineJoin = c.lineCap = 'round';
    paint();
    return el;
  }
  function gradient(y1, y2, ...stops) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }
  function paint(path, fill, edge, w = 2.5) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = w;
      c.stroke(path);
    }
  }
  const shape = (d, ...args) => paint(new Path2D(d), ...args);
  function box(x, y, w, h, r, ...args) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    paint(p, ...args);
    return p;
  }
  function oval(x, y, w, h, ...args) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    paint(p, ...args);
  }
  function at(x, y, scale, tilt, fn) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(tilt);
    fn();
    c.restore();
  }
  function hill(y, amp, period, phase, fill) {
    const path = new Path2D();
    path.moveTo(0, 425);
    for (let x = 0; x <= span; x += 4) {
      const a = (x * Math.PI * 2) / period + phase;
      path.lineTo(x, y + amp * (Math.sin(a) + 0.26 * Math.sin(a * 3.0)));
    }
    path.lineTo(span, 425);
    paint(path, fill);
  }
  const sky = sheet(span, 404, () => {
    box(0, 0, span, 404, 0, gradient(0, 280, '#60bde5', '#ade4f3', '#fff2cc'));
    for (const [x, y, s] of [
      [140, 134, 1],
      [452, 69, 0.77],
      [731, 100, 1.12],
      [1140, 131, 0.87],
      [1500, 77, 0.95],
      [1740, 136, 0.68],
    ])
      at(x, y, s, 0, () => {
        shape(
          'M-120 1Q-119-13-90-13Q-80-37-58-26C-47-71 19-76 30-29Q59-43 77-14Q116-14 126 2Q71 11-120 1Z',
          gradient(-41, 7, '#fffdf0', '#e9f9ff'),
        );
        box(-50, 11, 124, 5, 3, '#f9ffffab');
        box(90, 8, 62, 3, 2, '#fffdf9cc');
      });
    hill(194, 47, 640, 0.6, gradient(134, 240, '#7fbec3', '#c2ded0'));
    hill(224, 46, 960, 2, '#76b5a5');
    hill(238, 25, 480, 0.52, '#98c488');
    hill(248, 18, 640, 1.23, gradient(230, 300, '#c5d674', '#eece69'));
  });
  function poplar(x, y, h) {
    oval(x, y - h * 0.54, h * 0.19, h * 0.52, '#518870');
    oval(x - h * 0.045, y - h * 0.64, h * 0.14, h * 0.41, '#80af68');
    box(x - 1.5, y - h * 0.44, 3, h * 0.44, 1.5, '#476f57');
  }
  const town = sheet(span, 404, () => {
    hill(282, 13, 480, 0.9, '#94bc5a');
    for (const [x, s] of [
      [54, 1.2],
      [290, 0.8],
      [535, 1],
      [928, 1.4],
      [1290, 1.12],
      [1538, 1.5],
      [1665, 0.93],
    ])
      poplar(x, 277, s * 59);
    for (const [x, y, s] of [
      [166, 276, 0.73],
      [222, 270, 0.9],
      [605, 272, 0.92],
      [674, 272, 1.15],
      [770, 284, 0.68],
      [1102, 274, 0.88],
      [1183, 284, 1.09],
      [1445, 274, 0.72],
      [1805, 273, 1.24],
    ])
      at(x, y, s, 0, () => {
        oval(6, 0, 58, 6, '#608e5280');
        box(12, -71, 9, 26, 1, '#bb694b');
        box(-36, -47, 74, 47, 1, '#ecb87c');
        shape('M-36 0V-44L-14-68L9-44V0Z', '#fff5d5');
        shape('M-44-41L-14-72H18L46-41H9L-14-62L-33-41Z', '#c96146');
        shape('M-14-72H18L46-41H10Z', '#ef8560');
        box(-22, -25, 14, 25, [8, 8, 0, 0], '#7f6853');
        oval(-14, -44, 5, 5, '#916548');
        for (const i of [13, 25]) box(i, -30, 8, 14, 2, '#598787');
      });
    for (let x = 0; x <= span; x += 15) {
      const r = 9 + 5 * Math.sin((x * 2 * Math.PI) / 96);
      oval(x, 282, r, r, '#608d56');
      oval(x - 2, 279, r * 0.81, r * 0.9, '#95b74f');
    }
    hill(289, 12, 640, 0.1, '#bbe07a');
    hill(306, 16, 960, 1.4, '#f5d15c');
    hill(326, 10, 480, 3.3, '#eda746');
    for (let i = 0; i < 430; i++) {
      const x = (i * 127) % span;
      oval(x, 320 + 15 * Math.sin(i * 1.71), 5, 2, i % 3 ? '#ffeb94' : '#ffd143');
    }
  });
  const hedge = sheet(span, 404, () => {
    hill(347, 8, 480, 1, '#72a854');
    for (let x = 0; x <= span; x += 12) {
      const y = 351 + 10 * Math.sin((x * Math.PI) / 80);
      oval(x, y, 14, 19, '#7eb459');
      oval(x + 3, y - 6, 11, 12, '#aacf61');
      if (x % 36 === 0) oval(x, y - 1, 4, 3, '#fff6c9');
    }
    for (let x = 48; x < span; x += 96) {
      box(x, 311, 11, 80, 4, '#aa6940');
      box(x, 310, 8, 80, 3, '#fbd18a');
    }
    box(0, 326, span, 11, 0, '#bc804b');
    box(0, 326, span, 7, 0, '#ffdaa3');
  });
  const interior = sheet(1280, 720, () => {
    box(0, -1, 1280, 722, 0, gradient(0, 530, '#8f4a33', '#eda45a', '#865034'));
    box(34, 5, 1212, 386, 53, gradient(0, 388, '#f4bb73', '#c1733b', '#ffd184'), ink, 5);
    box(48, 15, 1184, 360, 46, '#633e33', '#995437', 4);
    box(54, 22, 1172, 346, 41, '#355a5a', '#ffe7ab', 5);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    box(62, 29, 1156, 331, 36, '#000');
    c.restore();
    c.save();
    c.clip(box(62, 29, 1156, 331, 36));
    box(62, 29, 1156, 330, 0, gradient(29, 76, '#33304845', '#fdf6df00'));
    for (const [x, w] of [
      [336, 40],
      [393, 11],
      [855, 102],
      [1108, 29],
    ])
      shape('M' + x + ' 29h' + w + 'l-190 332h-' + w + 'Z', '#fff9ed30');
    c.restore();
    box(0, 375, 1280, 22, 5, gradient(376, 396, '#ffdc98', '#ca773f', '#81432e'), ink, 2);
    box(62, 397, 1156, 150, 24, gradient(394, 550, '#6cb7a1', '#347a70', '#285156'), '#543637', 5);
    for (let x = 85; x < 1270; x += 74) box(x, 401, 69, 139, 17, null, '#164f504a', 3);
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(1280, 0);
        c.scale(-1, 1);
      }
      shape(
        'M-5 0L196-4Q192 92 80 206Q103 290 134 361L-4 375Z',
        gradient(1, 365, '#994636', '#f98952', '#ffba77', '#e4754c'),
        ink,
        3,
      );
      for (const x of [24, 75, 126]) {
        shape(
          'M' +
            x +
            ' 0Q' +
            (x + 14) +
            ' 130 ' +
            (x * 0.4 + 11) +
            ' 200Q' +
            (x + 62) +
            ' 43 ' +
            (x + 36) +
            ' 0Z',
          '#ae4a358c',
        );
        shape(
          'M' + (x + 4) + ' 0Q' + (x + 10) + ' 71 ' + (x * 0.57 + 25) + ' 133',
          null,
          '#ffd494a8',
          5,
        );
      }
      shape(
        'M-4 178Q43 196 77 176L84 205Q49 225-4 208Z',
        gradient(177, 219, '#ffe498', '#ffc646', '#bc712a'),
        ink,
        3,
      );
      shape('M-3 193Q47 207 78 188', null, '#ffebac', 4);
      shape('M72 201Q108 203 94 249L80 279Q99 288 112 278L99 249Q118 202 77 191Z', brass, ink, 2);
      oval(97, 247, 9, 10, '#ffde71', ink, 2);
      box(
        -76,
        267,
        207,
        318,
        50,
        gradient(270, 560, '#6fc7b5', '#388d85', '#20535b'),
        '#593730',
        5,
      );
      box(-58, 276, 179, 300, 41, null, '#b3dfb0', 3);
      for (const i of [0, 1, 2]) {
        const x = 16 + i * 36;
        box(x, 297 + (i % 2) * 5, 21, 216, 11, '#184c5633');
      }
      c.restore();
    }
  });
  const desk = sheet(1280, 720, () => {
    box(-10, 517, 1300, 265, 0, gradient(519, 699, '#ffdda1', '#f6be75', '#d9864b'), ink, 5);
    for (let i = 0; i < 115; i++)
      oval(
        (i * 257) % 1280,
        523 + ((i * 31) % 200),
        19 + (i % 9) * 9,
        1.4,
        i % 2 ? '#fff1cf42' : '#a4472221',
      );
    box(0, 522, 1280, 5, 0, '#fff0b9');
    box(0, 602, 1280, 4, 0, '#a559354d');
    shape('M916 520H1123L905 720H685Z', '#fff8d630');
    // Pocket camera on its strap.
    oval(151, 571, 120, 18, '#80432148');
    shape(
      'M25 569Q-5 491 66 487L184 519Q246 491 281 548Q308 594 359 562Q365 551 321 564',
      null,
      ink,
      12,
    );
    shape(
      'M25 568Q-5 489 66 485L184 517Q246 489 281 546Q308 592 359 560Q365 549 321 562',
      null,
      '#b46340',
      6,
    );
    at(137, 503, 1, -0.08, () => {
      box(-77, -66, 35, 20, 5, brass, ink);
      box(37, -63, 39, 16, 5, '#789084', ink);
      box(-95, -55, 192, 117, 16, gradient(-52, 60, '#ffefd2', '#f5c285', '#cd8050'), ink, 4);
      box(-92, -13, 186, 64, 5, '#48787a', ink);
      box(-88, -8, 18, 56, 7, '#365357');
      box(-62, -46, 29, 23, 6, '#39463d', ink);
      box(-57, -42, 13, 12, 3, '#c0ece3');
      oval(73, -33, 7, 7, '#ed7650', ink);
      for (const [r, color] of [
        [54, '#324959'],
        [48, brass],
        [42, '#fef5ce'],
        [37, '#568991'],
        [30, '#2e515d'],
        [20, '#1a3043'],
      ])
        oval(5, 11, r, r, color, ink, 2);
      oval(-6, -3, 10, 8, '#c5eff4');
      oval(17, 20, 5, 4, '#86b8b2');
    });
    // Accordion-folded route map and ticket.
    oval(611, 573, 190, 17, '#9750234a');
    at(589, 557, 1, -0.055, () => {
      shape('M-166 18L-119-37L-38-28L51-42L147-29L183 33L57 18L-47 35Z', ivory, ink, 3);
      shape('M-151 14L-116-31L-40-22L51-36L144-23L173 26L54 12L-49 29Z', '#c4db92');
      shape('M-135-6L-108-27Q-55-20-68-2Q-74 9-42 28L-100 22Z', '#86cace');
      shape('M-39-27L-47 33L55 17L51-41Z', '#77452c20');
      c.setLineDash([5, 8]);
      shape('M-88 3Q-40-18-24 4T81-5', null, '#d6653c', 4);
      c.setLineDash([]);
      shape('M82-4Q48-37 62-53C74-71 103-65 106-44Q105-26 82-4Z', '#f16748', ink, 3);
      oval(82, -43, 10, 10, ivory, ink, 2);
    });
    at(839, 564, 1, 0.16, () => {
      box(-86, -26, 165, 53, 7, '#d8764f', ink);
      box(-80, -31, 165, 53, 7, '#fff0bd', ink);
      box(-74, -26, 153, 42, 5, null, '#e68c53', 2);
      box(-68, -20, 27, 30, 3, '#ef9861');
      box(-63, -16, 17, 17, 4, ivory);
      box(-60, -13, 11, 7, 1, '#e2884c');
      shape('M-58 0L-62 5M-51 0L-47 5', null, ivory, 2.5);
      for (let x = -31; x < 7; x += 7) box(x, -19, 4, 26, 1, '#ad6540');
      shape('M16-6H64M53-15L65-6L53 3', null, '#bc623a', 3);
    });
    oval(1121, 570, 130, 18, '#7c431448');
    box(1123, 380, 93, 181, 22, gradient(390, 555, '#b0e4ce', '#61aca0', '#45827c'), ink, 4);
    box(1127, 349, 85, 54, 16, gradient(350, 405, '#fff5ca', '#eea564'), ink, 4);
    box(1132, 386, 74, 8, 4, brass);
    box(1137, 412, 9, 87, 6, '#c9f7dd94');
    at(1172, 451, 1, 0.15, () => {
      oval(0, 0, 25, 25, '#fbce77', ivory, 3);
      oval(8, -7, 6, 6, ivory);
      shape('M-22 7L-7-9L2 1L9-4L20 10Q0 34-22 7Z', '#598e7a');
      shape('M-13-2L-7-9L-1-2L-8-3Z', ivory);
      shape('M-15 11Q-6 9 0 11T15 11', null, ivory, 2);
    });
    shape('M1049 506C968 479 996 561 1049 551', null, ink, 19);
    shape('M1049 506C968 479 996 561 1049 551', null, '#ffe0a6', 12);
    box(
      1030,
      477,
      115,
      97,
      [8, 8, 33, 33],
      gradient(477, 574, '#fff6dc', '#fff6d4', '#e4a960'),
      ink,
      4,
    );
    oval(1087, 477, 58, 15, '#fff3da', ink, 4);
    oval(1087, 480, 47, 9, '#8d492a', ink, 2);
    oval(1078, 478, 26, 3, '#cb8149');
    shape(
      'M1088 550C1032 522 1072 498 1088 516C1109 496 1142 524 1088 550Z',
      '#ee6e51',
      '#a44830',
      2.5,
    );
  });
  return { sky, town, hedge, interior, desk };
}
export function train(ctx, t, front) {
  const art = (scenery ??= prepare());
  if (front) {
    ctx.drawImage(art.desk, 0, 0);
    for (let i = 0; i < 2; i++) {
      const x = 1075 + i * 22;
      const wave = 10 * Math.sin(2.3 * t + i);
      ctx.beginPath();
      ctx.moveTo(x, 448);
      ctx.bezierCurveTo(x + 15, 423, x - 23 + wave, 416, x + wave, 383 - i * 14);
      ctx.lineCap = 'round';
      const vapor = ctx.createLinearGradient(0, 448, 0, 383 - i * 14);
      vapor.addColorStop(0, '#fff9e6c0');
      vapor.addColorStop(1, '#fff9e600');
      ctx.lineWidth = 7;
      ctx.strokeStyle = vapor;
      ctx.stroke();
    }
    return;
  }
  for (const [layer, speed] of [
    [art.sky, 14],
    [art.town, 53],
    [art.hedge, 162],
  ]) {
    const x = -((t * speed) % span);
    ctx.drawImage(layer, x, 0);
    if (x + span < 1280) ctx.drawImage(layer, x + span, 0);
  }
  ctx.drawImage(art.interior, 0, 0);
}
