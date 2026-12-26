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
  const colors = ['#f76e86', '#fbc351', '#8dcec1', '#c6a2ea', '#ff9867'];
  const star = 'M0-14L5-5L15-3L8 5L10 14L0 10L-10 14L-8 5L-15-3L-5-5Z';
  function balloon(x, y, s, angle, color) {
    shape(
      'M' + x + ' ' + y + ' Q' + (x + 68) + ' 346 ' + (x < 640 ? 95 : 1190) + ' 519',
      null,
      '#b16f5b',
      2,
    );
    at(x, y, s, angle, () => {
      shape('M-6-4L-12 11Q0 15 12 11L6-4Z', color, ink);
      shape(
        'M0 0C-42-5-93-106-46-151C-18-178 34-174 56-136C86-83 35 0 0 0Z',
        gradient(-165, 0, '#fff8df', color, color),
        ink,
        3,
      );
      shape('M-36-114Q-31-131-15-136', null, '#fffdf2de', 11);
      oval(-42, -97, 4, 6, ivory);
      shape('M-8 0H8', null, ink, 4);
    });
  }
  const wall = sheet(1280, 522, () => {
    box(0, 0, 1280, 522, 0, gradient(0, 522, '#ffaea0', '#ffe5ba', '#ffddbb', '#fba397'));
    for (let x = 0; x < 1280; x += 74) box(x, 0, 35, 522, 0, '#fff9d725');
    for (let x = 0; x <= 1280; x += 160) {
      const y = x % 320 === 0 ? 127 : 184;
      shape('M' + x + ' 0V' + y, null, '#fff6cc', 2);
      at(x, y, 1, 0, () => {
        c.shadowColor = '#fffada';
        c.shadowBlur = 25;
        shape(star, '#fffbd9', '#eca249', 2);
      });
    }
    for (let j = 0; j < 3; j++) {
      at((j - 1) * 460 + 640, -8, 1, 0, () => {
        shape('M-230 0Q0 94 230 0', null, ink, 3);
        for (let i = -3; i <= 3; i++) {
          const x = i * 64;
          at(x, 47 * (1 - (x / 230) ** 2), 1, -x * 0.0017, () => {
            shape('M-27 0H27L0 49Z', colors[(i + 3 + j * 2) % 5], ink, 2);
            shape('M-19 6H19', null, '#ffffffa6', 3);
            if (i % 2 === 0) {
              oval(0, 18, 5, 5, ivory);
            } else {
              shape('M-14 17H14', null, ivory, 4);
            }
          });
        }
      });
    }
    balloon(148, 231, 0.94, 0.19, '#ffbf43');
    balloon(42, 302, 1.13, -0.19, '#ff7592');
    balloon(156, 358, 0.86, 0.38, '#7ed1cc');
    balloon(1135, 228, 0.95, -0.19, '#ae98ed');
    balloon(1232, 301, 1.18, 0.16, '#ffbe45');
    balloon(1130, 359, 0.93, -0.34, '#ff7798');
  });
  function gift(x, y, s, base, ribbon) {
    oval(x + 6, y, 84 * s, 11 * s, '#8b364c42');
    at(x, y, s, 0, () => {
      box(-68, -100, 136, 100, 7, base, ink, 3);
      box(-67, -89, 134, 24, 3, '#70323a35');
      for (let i = -2; i <= 2; i++)
        for (let j = 0; j < 3; j++) oval(i * 24 + (j % 2 ? 6 : 0), -54 + j * 21, 4, 4, '#fff3ccab');
      box(-76, -101, 152, 29, 6, base, ink, 3);
      box(-12, -101, 24, 101, 3, ribbon, ink, 2);
      for (let i = 0; i < 2; i++) {
        c.scale(-1, 1);
        shape('M0-103Q21-149 43-142C65-134 58-102 0-103Z', ribbon, ink, 3);
        shape('M13-109Q43-133 45-119Q45-109 13-109Z', '#8233394d', ink, 1.7);
      }
      box(-13, -120, 26, 22, 9, ribbon, ink, 3);
    });
  }
  const table = sheet(1280, 360, () => {
    c.translate(0, -360);
    box(-5, 517, 1290, 210, 0, gradient(517, 720, '#fff2d6', '#ffcfbd', '#ff9887'), ink, 4);
    c.save();
    c.beginPath();
    c.rect(0, 519, 1280, 201);
    c.clip();
    for (let x = -780; x < 800; x += 85)
      shape('M' + (640 + x) + ' 519l' + x * 0.45 + ' 201', null, '#f8838a32', 34);
    for (let y = 540; y <= 720; y += 61) box(0, y, 1280, 22, 0, '#f8738130');
    c.restore();
    gift(169, 543, 0.83, '#efa1c4', brass);
    gift(57, 588, 1.07, '#8cddcc', '#ff6880');
    gift(1210, 549, 1.08, '#ff8581', brass);
    gift(1105, 593, 0.78, '#c097e8', '#fff7c9');
    for (let i = 0; i < 26; i++) {
      const x = (i * 191) % 1250;
      if (x > 211 && x < 1060 && Math.abs(x - 640) > 172)
        at(x, 550 + ((i * 91) % 109), 0.8, i, () => box(-4, -8, 8, 16, 2, colors[i % 5]));
    }
    oval(648, 570, 147, 27, '#ae535c56');
    oval(640, 562, 147, 29, '#90bbb3', ink, 3);
    oval(640, 555, 147, 29, '#d3f4ea', ink, 3);
    at(640, 481, 1, 0, () => {
      shape(
        'M-115 0V69C-115 101 115 101 115 69V0Z',
        gradient(0, 82, '#ffeaca', '#ffbd68', '#ffe5a9'),
        ink,
        3,
      );
      shape('M-113 42C-110 72 110 72 113 42V57C110 88-110 88-113 57Z', '#fe7580');
      shape(
        'M-115 0V21Q-112 42-100 30Q-88 23-82 40Q-73 56-61 43Q-51 23-35 41Q-24 58-13 48Q-2 33 14 48Q29 62 41 43Q52 25 66 39Q80 55 89 34Q94 23 104 29Q114 35 115 20V0Z',
        '#fff8e4',
        ink,
        2.5,
      );
      oval(0, 0, 115, 24, '#fff8e4', ink, 3);
      for (const [x, y] of [
        [-87, 0],
        [-58, 11],
        [58, 11],
        [87, 0],
        [0, 17],
      ])
        at(x, y, 1, 0, () => {
          oval(0, 0, 18, 6, '#ffddc9');
          shape('M0 0C-10 0-24-28 0-28C24-28 10 0 0 0Z', '#fa4f66', ink, 2);
          shape('M-12-30Q-4-32 0-28Q4-34 13-30L4-23L-2-20L-4-25Z', '#7dba57', ink, 1.5);
          oval(-5, -16, 2, 3, ivory);
          oval(4, -12, 1.3, 2, ivory);
        });
    });
    for (const [x, top, color] of candles) {
      box(x - 6, top, 12, 480 - top, 4, color, ink, 2.5);
      for (let y = top + 10; y < 479; y += 14)
        shape('M' + (x - 5) + ' ' + y + 'l10-6', null, ivory, 3);
      box(x - 1, top - 7, 2, 8, 1, ink);
    }
  });
  return { wall, table };
}
const candles = [
  [608, 428, '#7dd2d1'],
  [640, 410, '#fa738e'],
  [672, 428, '#fbb74d'],
];
export function party(ctx, t, front) {
  scenery ??= prepare();
  if (!front) {
    ctx.drawImage(scenery.wall, 0, 0);
    for (let i = 0; i < 43; i++) {
      const x = ((i * 487) % 1280) + Math.sin(t * 1.2 + i) * 29,
        y = ((i * 223 + t * (31 + (i % 6) * 6)) % 564) - 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + t * 1.76);
      ctx.fillStyle = ['#f97579', '#dd91db', '#ffa81e', '#60b7ac', '#fffbe8'][i % 5];
      ctx.fillRect(-4, -6, 8 * Math.sin(i + t * 2.5), 13);
      ctx.restore();
    }
    return;
  }
  ctx.drawImage(scenery.table, 0, 360);
  for (const [x, top] of candles) {
    ctx.save();
    ctx.translate(x, top - 4);
    ctx.rotate(0.12 * Math.sin(x + t * 7));
    ctx.scale(1, 1 + 0.07 * Math.sin(x + t * 11));
    const glow = ctx.createRadialGradient(0, -15, 0, 0, -15, 40);
    glow.addColorStop(0, '#fff7a4ed');
    glow.addColorStop(1, '#ffd75d00');
    ctx.fillStyle = glow;
    ctx.fillRect(-42, -57, 84, 84);
    const fire = new Path2D('M0 0C-16-1-7-21 2-31C4-21 17-3 0 0');
    ctx.fillStyle = '#ffab1b';
    ctx.fill(fire);
    ctx.strokeStyle = '#df711b';
    ctx.lineWidth = 1.8;
    ctx.stroke(fire);
    ctx.scale(0.59, 0.64);
    ctx.fillStyle = '#fffede';
    ctx.fill(fire);
    ctx.restore();
  }
}
