// A 200-unit porcelain plate. Keep paths independent of the caller's current path.
const paths = new Map();
const ink = '#693c2c';
const gold = '#dda245';

export function dish(ctx, kind, x, y, width) {
  function paint(path, fill, edge, weight) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
  }
  function shape(d, fill, edge = ink, weight = 2.5) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    paint(path, fill, edge, weight);
    return path;
  }
  function oval(cx, cy, rx, ry, fill, edge, weight = 2.5, angle = 0) {
    const path = new Path2D();
    path.ellipse(cx, cy, rx, ry, angle, 0, 2 * Math.PI);
    paint(path, fill, edge, weight);
  }
  function line(d, color, weight = 2) {
    shape(d, null, color, weight);
  }
  function shade(top, bottom, light, dark) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, light);
    g.addColorStop(1, dark);
    return g;
  }
  function place(cx, cy, angle, scale, fn) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    fn();
    ctx.restore();
  }
  function plate() {
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 98);
    shadow.addColorStop(0, '#80402177');
    shadow.addColorStop(0.68, '#80402142');
    shadow.addColorStop(1, '#80402100');
    ctx.save();
    ctx.translate(2, 19);
    ctx.scale(1, 0.23);
    oval(0, 0, 98, 98, shadow);
    ctx.restore();
    shape('M-98 0C-97 48 97 48 98 0Z', shade(17, 36, '#f5ce97', '#fff6de'));
    oval(0, 0, 98, 28, '#fffced', ink, 2.8);
    oval(0, 0, 92, 23, null, gold, 1.6);
    oval(0, 0, 78, 17, shade(-14, 12, '#d4a675', '#fff6de'));
    oval(0, 3, 71, 13, '#a358313d');
    line('M-71 21Q-61 25 -47 26M-39 28L-36 28', '#fffdf1', 2.2);
  }
  function leaf() {
    shape('M0 0Q-7-28 29-29Q29 1 0 0Z', shade(-28, 0, '#ace965', '#4eb674'), '#49733b', 2);
    line('M1-1L19-20M11-12L11-20', '#edf592', 2);
  }
  function berry() {
    shape(
      'M-19-5C-14-26 12-25 19-6C25 8 7 26 1 26S-24 10-19-5Z',
      shade(-18, 20, '#ff887f', '#ed3841'),
    );
    shape(
      'M-2-18Q-12-30-17-20L-8-16Q-21-13-16-8Q-10-7-4-12Q-1-1 5-10L6-14Q17-8 17-14Q14-20 6-19L7-25Q1-26-2-18Z',
      '#87c750',
      '#416638',
      2,
    );
    line('M-12-4L-13-1M0-3V0M10-4L11-1M-7 6L-6 9M5 6V9M0 15V17', '#ffe99d', 2.5);
    oval(-14, -6, 2.5, 4, '#fffada', null, 0, 0.42);
  }
  function orange() {
    shape('M-30 0C-24 34 24 34 30 0Z', '#ffaf25');
    shape('M-27 1C-21 28 21 28 27 1Z', '#ffce47', '#fffaad', 3);
    line('M0 2V20M0 2L-16 15M0 2L16 15', '#fff7ba', 2);
  }
  function seafood() {
    place(-35, -8, -1.32, 1.3, leaf);
    place(-36, -12, -0.49, 1.25, leaf);
    place(26, -10, 0.18, 1.3, leaf);
    place(39, -14, 3.52, 0.93, orange);
    // Curled prawn and a three-piece sashimi fan.
    place(-38, -26, -0.14, 1, () => {
      shape('M9 1Q19 10 34-6Q38-1 32 6Q46 4 41 14Q26 25 10 13Z', '#fc6044');
      const shrimp = shape(
        'M21-17C23-42-18-50-34-21C-49 9-18 34 17 13Q23 5 14-1Q-7 8-10-7Q-11-18 5-13Q19-6 21-17Z',
        shade(-37, 16, '#ffa86f', '#fd5b37'),
      );
      ctx.save();
      ctx.clip(shrimp);
      line(
        'M-25-30Q-11-36-4-15M-36-9Q-32-23-12-9M-29 12Q-33-4-10-4M-10 19Q-16 11-4 2M8 17Q2 10 8 3',
        '#ffeacf',
        5.5,
      );
      line('M-17-33Q-9-37-3-35M4-33L9-30', '#fff7cf', 3.5);
      ctx.restore();
      paint(shrimp, null, ink, 2.5);
    });
    for (let i = 0; i < 3; i++) {
      place(44 - 18 * i, -9 + 4 * i, -0.05 * i, 1, () => {
        shape(
          'M-19 4L-6-21C0-31 16-29 20-21L28 1Q29 9 18 11L-14 14Q-24 14-19 4Z',
          shade(-23, 12, '#ffb468', '#f96745'),
        );
        line('M-6-17Q8-20 22-9M-12-6Q2-12 24 1M-16 6Q0-1 19 9', '#ffedca', 3.6);
      });
    }
  }
  function broccoli() {
    shape('M-8-10L-5 14Q0 17 6 13L10-14Z', '#b3d64b', '#537632', 2.5);
    shape(
      'M-18-11Q-26-13-21-24Q-24-35-12-36Q-4-47 7-39Q20-40 19-30Q31-19 19-10Q13-3 5-10Q-4-2-10-9Q-15-7-18-11Z',
      shade(-41, -5, '#acdb4d', '#399451'),
      '#405c37',
    );
    line('M-16-24Q-15-30-9-30M-4-33Q0-39 7-33M6-22Q11-27 15-22M-6-19L-4-20', '#e2f279', 3.5);
  }
  function steak() {
    place(32, -25, 0, 1, broccoli);
    place(56, -5, 0.34, 0.85, broccoli);
    oval(55, -3, 13, 12, shade(-14, 7, '#ff9276', '#d93135'), ink);
    oval(50, -8, 4, 2.6, '#fff7d9');
    place(-19, -15, -0.16, 1, () => {
      shape(
        'M-54-1C-54-26-27-34-7-31C6-29 45-38 53-11L55 5C53 26 14 22-1 24C-28 29-58 21-54-1Z',
        shade(0, 25, '#ab4627', '#f69769'),
      );
      shape(
        'M-54-3C-54-22-28-37-3-32C15-30 41-39 52-16C64 11 24 9 3 11C-22 13-54 16-54-3Z',
        shade(-34, 12, '#f69a55', '#b84927'),
      );
      line('M-47-5Q-40-23-14-26M-8-26L-2-25M34-24Q44-22 46-15', '#ffc37f', 4);
      line(
        'M-34-6L-15 5M-24-19L10 3M-2-23L28-1M18-23L40-7M-34 3L-3-21M-9 5L24-21M19 2L40-15',
        '#8e391f',
        3.4,
      );
      shape('M-4-18L10-25L22-19L22-12L9-6L-4-11Z', '#ffbd3e', '#995625', 2);
      shape('M-4-18L10-25L22-19L9-13Z', '#fff08d', '#ffde79', 1.4);
      line('M-38 13L-30 16M-25 16H-19M7 17L34 16', '#ffbe86', 2.5);
    });
  }
  function cake() {
    shape('M-58-43L51-43L54 1Q8 22-56 5Z', shade(-43, 8, '#ffe4a2', '#f0a448'));
    shape('M-57-25Q-6-10 53-26V-11Q-2 5-57-10Z', '#fff6e1', '#bb693a', 1.8);
    for (const dx of [-39, -12, 15, 39]) {
      oval(dx, dx > 22 || dx < -22 ? -14 : -11, 8, 6, '#ef4c43', '#af472e', 1.4);
      oval(dx, dx > 22 || dx < -22 ? -13 : -10, 3.5, 3, '#ffb597');
    }
    shape(
      'M-59-42Q-25-67 26-58Q58-53 55-37V-29Q48-21 43-31Q26-24 16-28C16-12 3-16 4-26Q-17-24-34-28Q-42-14-48-31Q-64-31-59-42Z',
      shade(-56, -21, '#fffefd', '#ffdfcb'),
    );
    line('M-49-41Q-12-30 42-40', '#fffdf2', 5);
    place(8, -53, 0.16, 1, leaf);
    place(-8, -66, -0.28, 1.12, berry);
    for (const dx of [-37, 29]) {
      place(dx, -47, 0, 1, () => {
        shape('M-13 2C-16-8-5-7-4-16Q5-13 7-8C22 5 5 10-8 7Z', '#fffef2', '#b97958', 2);
        line('M-5 4Q5 1 0-8', '#ffd9bd', 3);
      });
    }
  }
  function rice() {
    oval(0, 6, 33, 9, '#62aaa9', ink);
    oval(0, -34, 65, 16, '#fffae8', ink);
    shape(
      'M-61-28Q-61-44-49-46Q-48-62-31-60Q-24-74-9-68Q3-81 17-69Q34-73 39-59Q54-60 53-45Q64-42 60-24L4-15Z',
      shade(-68, -18, '#fffef6', '#fff0cc'),
    );
    line(
      'M-44-47L-39-50M-26-57L-21-59M-32-37L-27-33M-8-34L-3-37M11-62L16-59M27-46L33-49M39-32L44-36M15-41L18-38',
      '#e4bb7c',
      3.8,
    );
    oval(-4, -53, 11, 9.5, shade(-63, -43, '#ff8274', '#cf3939'), '#ad4432', 2);
    oval(-8, -57, 3, 2, '#ffeadb');
    shape('M-65-35Q0-9 65-35Q59 5 1 9Q-58 6-65-35Z', shade(-29, 9, '#a8ebe4', '#55adaa'));
    line('M-61-28Q0-3 61-28', '#fff9d9', 4);
    for (const dx of [-43, -22, 0, 22, 43]) {
      const dy = -6 - 0.005 * dx * dx;
      oval(dx, dy, 4.4, 4.4, '#fff5cc');
    }
  }
  function fruit() {
    place(20, -27, 0.62, 1.25, leaf);
    place(-29, -35, -0.35, 1, () => {
      shape('M-40 3L4-40L44 4Q6 42-40 3Z', '#58bd6f');
      shape('M-37 0L4-40L42 0Q2 31-37 0Z', shade(-37, 10, '#ff9293', '#fa444e'), '#fff8c6', 3);
      line('M-37 0L4-40L42 0', ink, 2.5);
      line('M-13-8L-14-5M2-22V-19M14-11L15-8M2 0V3', '#6a3428', 3.2);
    });
    for (const [dx, dy] of [
      [15, -33],
      [36, -41],
      [53, -29],
      [24, -16],
      [45, -12],
      [32, -1],
    ]) {
      oval(dx, dy, 12.5, 12.5, shade(dy - 12, dy + 10, '#c897ee', '#7a479c'), ink, 2.2);
      oval(dx - 4, dy - 5, 4, 2.5, '#f7deff');
    }
    place(-46, -11, 0.15, 0.95, orange);
    place(-7, -13, 0.24, 1.04, berry);
  }
  ctx.save();
  try {
    ctx.translate(x, y);
    ctx.scale(width / 200, width / 200);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    plate();
    const draw = { seafood, steak, cake, rice, fruit }[kind];
    draw?.();
  } finally {
    ctx.restore();
  }
}
