// The meter and LEDs use the same normalized speech envelope as the performers.
export function radio(c, t, front, voice = 0) {
  const { sin, cos, PI } = Math;
  const level = Math.min(1, Math.max(0, voice));
  const ink = '#292749';
  c.lineJoin = c.lineCap = 'round';
  function shade(y, end, ...colors) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  function paint(p, fill, edge, width = 3) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function box(x, y, w, h, r, ...style) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    paint(p, ...style);
  }
  function oval(x, y, w, h, ...style) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, 2 * PI);
    paint(p, ...style);
  }
  function path(d, ...style) {
    paint(new Path2D(d), ...style);
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    oval(x, y, r, r, g);
  }
  function wall() {
    c.fillStyle = shade(0, 510, '#373266', '#24224d', '#44326c');
    c.fillRect(0, 0, 1280, 720);
    // Alternating fins in the acoustic panels.
    for (let i = -1; i < 10; i++)
      for (let j = -1; j < 4; j++) {
        c.save();
        c.translate(i * 150 + 40, j * 150 + 64);
        if ((i + j) % 2) c.rotate(PI / 2);
        box(-73, -73, 146, 146, 9, ink);
        for (let n = -70; n < 70; n += 28) {
          box(-70, n, 140, 25, 6, shade(n, n + 25, '#655ea1', '#484577', '#363368'));
          box(-66, n + 3, 132, 3, 2, '#b2baff35');
        }
        c.restore();
      }
    c.fillStyle = shade(0, 510, '#201a4c80', '#17184232', '#211b53bf');
    c.fillRect(0, 0, 1280, 510);
    glow(190, 380, 384, '#3278ffc2');
    glow(1130, 370, 414, '#c54fff90');
    glow(640, 76, 213, '#f8499977');
    for (const x of [21, 265, 1009, 1253]) {
      box(x - 5, -15, 16, 550, 5, '#1a1842');
      box(x, -15, 6, 535, 3, x < 640 ? '#7cdfff' : '#e7afff');
    }
    for (const x of [44, 1032]) {
      box(x, 126, 204, 263, 24, shade(126, 382, '#766eba', '#373266'), ink, 5);
      box(x + 9, 135, 186, 245, 19, '#1f204a', '#a7a0ed', 2);
      const led = shade(196, 315, '#fea4ec', '#afa7ff', '#80f4ff');
      for (let i = 0; i < 15; i++) {
        const h =
          5 +
          10 * (0.5 + 0.5 * cos(t * 3 + i)) +
          level * (0.32 + 0.68 * sin(i * 1.2 + t * 9) ** 2) * (86 - 5 * Math.abs(7 - i));
        box(x + 21 + i * 11, 257 - h, 7, h * 2, 4, led);
      }
      for (let i = 0; i < 3; i++) oval(x + 85 + i * 17, 159, 4, 4, i === 0 ? '#f980ba' : '#7e74be');
      box(x + 37, 352, 130, 4, 2, '#595588');
      box(x + 37, 352, 18 + 112 * level, 4, 2, '#75faff');
    }
    // On-air light box, above the headphone band.
    box(489, 20, 302, 89, 27, '#232045a6');
    box(495, 15, 290, 85, 23, '#401b48', ink, 6);
    c.save();
    c.shadowColor = '#ff488e';
    c.shadowBlur = 16;
    box(502, 22, 276, 71, 17, null, '#ff6aa0', 5);
    box(502, 22, 276, 71, 17, null, '#ffe1ea', 2);
    oval(540, 58, 11, 11, '#ff4b7e', '#ffb5c9');
    c.font = '900 44px Arial, sans-serif';
    c.fillStyle = '#fff2ee';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ON AIR', 658, 60);
    c.restore();
    for (const side of [-1, 1]) {
      c.save();
      c.translate(640, 58);
      c.scale(side, 1);
      path('M166 0H192M163 -17L182 -26M163 17L182 26', null, '#ffc4d4', 5);
      c.restore();
    }
  }
  function microphone() {
    c.save();
    c.translate(640, 0);
    oval(3, 570, 80, 13, '#78375355');
    oval(0, 562, 61, 16, ink);
    oval(0, 556, 60, 14, '#555579', ink);
    box(-10, 454, 20, 103, 6, '#787799', ink);
    box(-6, 502, 4, 48, 2, '#d4d3f8');
    path('M-49 416V453Q-49 492 0 492T49 453V416', null, ink, 16);
    path('M-49 416V453Q-49 492 0 492T49 453V416', null, '#a8a5cc', 8);
    box(-40, 365, 80, 111, 36, shade(365, 476, '#fff1c8', '#fdb677', '#c05c54'), ink, 5);
    box(-32, 373, 64, 79, 28, shade(373, 450, '#606486', '#262345'), ink);
    for (let i = 0; i < 6; i++) {
      const w = 30 - 1.4 * (i - 2.5) ** 2;
      box(-w, 384 + 10 * i, w * 2, 4, 2, '#ffce95');
    }
    box(-5, 371, 10, 77, 4, '#ffcc90');
    oval(0, 461, 5, 5, '#97fdda', ink, 2);
    for (const x of [-49, 49]) oval(x, 422, 9, 9, '#fff2cf', ink);
    c.restore();
  }
  function consolePanel() {
    c.save();
    c.translate(1136, 588);
    c.rotate(0.09);
    box(-118, -27, 246, 116, 17, '#753f5344');
    box(-120, -40, 240, 112, 15, ink);
    box(-120, -49, 240, 109, 15, '#585879', ink, 4);
    for (let i = 0; i < 6; i++) {
      const x = -96 + i * 25;
      box(x, -33, 5, 62, 2, ink);
      box(x - 6, 3 + 17 * sin(i * 4), 17, 10, 3, '#d5d8f3', ink, 2);
      box(x - 5, 36, 15, 9, 3, i % 3 ? '#8eebfe' : '#ff947c');
    }
    for (let i = 0; i < 2; i++) {
      const x = 61 + i * 29;
      box(x - 9, -33, 21, 44, 4, ink);
      for (let j = 0; j < 6; j++)
        box(
          x - 6,
          3 - 6 * j,
          15,
          4,
          2,
          j > level * 5 + i * 0.4 ? '#453962' : j > 3 ? '#ff9a83' : '#8cfdb3',
        );
      oval(x, 33, 13, 14, '#aaaad8', ink);
      box(x - 2, 21, 4, 10, 2, ink);
    }
    c.restore();
  }
  function desk() {
    c.fillStyle = shade(510, 720, '#ffd798', '#e49769', '#bc6156');
    c.fillRect(0, 510, 1280, 210);
    c.fillStyle = '#ffebbc';
    c.fillRect(0, 510, 1280, 5);
    for (let i = 0; i < 45; i++) {
      const x = 595 + 690 * cos(i * 24);
      box(x, 521 + ((i * 35.3) % 203), 55 + 62 * (1 + sin(i)), 2, 1, '#a3544336');
    }
    path('M0 584H1280M0 700H1280', null, '#9a4c4430', 3);
    path('M642 561C733 610 887 506 1085 546', null, ink, 7);
    c.save();
    c.translate(235, 605);
    c.rotate(-0.12);
    box(-92, -49, 199, 101, 6, '#8e4a4755');
    box(-97, -55, 199, 101, 6, '#fffbde', '#b2716b', 2);
    for (let i = 0; i < 5; i++) box(-66, -37 + i * 15, i % 2 ? 115 : 142, 5, 2, '#a199b2');
    c.restore();
    oval(103, 598, 65, 14, '#86423b4a');
    oval(148, 559, 24, 21, null, ink, 16);
    oval(148, 559, 24, 21, null, '#f3b4b0', 10);
    path('M51 530L60 589Q94 612 136 591L145 530Z', shade(530, 601, '#fff6f1', '#ff9c9f'), ink);
    oval(98, 530, 47, 12, '#ffecda', ink);
    oval(98, 532, 39, 7, '#86503f');
    path('M98 578C59 553 93 544 98 558C106 544 135 553 98 578', '#fff5de');
    microphone();
    consolePanel();
  }
  if (front) desk();
  else wall();
}
