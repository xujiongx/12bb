import { clamp } from '../../shared/math.js';
import { ink, path, oval } from './art.js';

// Local coordinates follow the 039/080 drawings. The chin is the pivot, so
// the cheek, collar and ear on the near side travel together when looking up.
function ear(c, brown, coat, x, y, near) {
  if (!brown) return oval(c, x, y, 21, 21, ink);
  c.save();
  c.translate(x, y);
  if (near) {
    // Draw an open arc, leaving the fur continuous at the base of the ear.
    c.rotate(-0.64 + near * 0.55);
    path(c, 'M-20 6 C-26 -29 24 -30 20 6', coat, ink, 4.3);
    path(c, 'M-12 4 C-16 -17 16 -17 12 4Z', ink, ink, 1.5);
  } else {
    oval(c, 0, 0, 20, 20, coat, ink);
    oval(c, 0, 1, 12.5, 12.5, ink);
  }
  c.restore();
}

function eye(c, side, pose, blink, concern) {
  if (concern > 0) {
    c.save();
    c.globalAlpha *= concern;
    c.translate(0, -32);
    c.rotate(side * 0.34);
    path(c, 'M-6 0 Q0 1 6 0', null, ink, 4);
    c.restore();
  }
  if (pose === 'smile') path(c, 'M-9 1 Q0 -9 9 1', null, ink, 4.7);
  else if (pose === 'squeeze') {
    c.save();
    c.scale(side, 1);
    path(c, 'M8 -6 L-6 0 L8 5', null, ink, 4.4);
    c.restore();
  } else if (pose === 'content') path(c, 'M-9 -2 Q-1 5 9 -1', null, ink, 4.2);
  else if (blink > 0.76) path(c, 'M-9 0 L9 0', null, ink, 4.5);
  else oval(c, 0, 0, 9.75, 9.95 * (1 - blink), ink);
}

function mouth(c, { voice, chew, bite, stain, surprise, grin }) {
  if (stain) {
    oval(c, -17, 9, 4, 2.8, '#e86456', null, 0, -0.25);
    oval(c, -23, 14, 2.1, 1.9, '#f69277');
  }
  if (chew > 0) {
    c.save();
    c.scale(1 + chew * 0.4, 1);
    path(c, 'M-8 -3 Q-10 1 -7 5 M-8 1 Q0 4 8 0 M8 -4 Q11 1 8 5', null, ink, 3.5);
    c.restore();
    return;
  }
  const open = clamp(Math.max(voice * 1.15, grin, bite, surprise * 0.46));
  if (open > 0.09) {
    c.save();
    c.scale(0.77 + 0.24 * open + 0.8 * bite, 0.19 + open * 0.92 + 0.44 * bite);
    path(c, 'M-6 1 C-11 15 -8 20 0 20 C9 20 11 14 6 1 Q0 -2 -6 1Z', '#ff8b88', ink, 3.9);
    c.restore();
  }
  if (surprise > 0.6 && voice < 0.12) return;
  path(c, 'M-10.5 -2 C-12 5 -4 5 0 -1 C3.5 4.8 11.8 5 10.6 -2', null, ink, 4.1);
}

// Use the same face coordinates both for drawing and for feeding the actor.
function mouthLocal({ turn, gaze, lookDown }) {
  return { x: Math.abs(turn) * 80 + gaze, y: -58 + lookDown * 13 };
}

export function mouthPosition(p) {
  const local = mouthLocal(p);
  const x = p.turn < 0 ? -local.x : local.x;
  const a = Math.cos(p.tilt),
    b = Math.sin(p.tilt);
  return { x: p.chin + a * x - b * local.y, y: p.dip + b * x + a * local.y };
}

export function head(c, p) {
  const { brown, coat, turn, tilt, chin, dip, puff, eyes, blush, blink, concern, lookDown, gaze } =
    p;
  const angle = Math.abs(turn);
  c.save();
  c.translate(chin, dip);
  c.rotate(tilt);
  c.scale(turn < 0 ? -1 : 1, 1);
  // The far ear recedes behind the skull. The visible one rolls onto the
  // forehead, as in the walking and gift-giving clips (102 and 108).
  const nearX = -75 + 56 * angle ** 1.68,
    nearY = -157 - 9 * angle;
  ear(c, brown, coat, nearX, nearY, false);
  ear(c, brown, coat, 75 - 10 * angle, -157 + 18 * angle, false);
  const cheek = 100 + 5 * puff;
  const skull = new Path2D();
  skull.moveTo(-49, -3);
  skull.bezierCurveTo(-90, -6, -cheek - 7, -22, -cheek, -57);
  skull.bezierCurveTo(-108, -133, -69, -175, 0, -175);
  skull.bezierCurveTo(63 + angle * 7, -175, 108, -134, 101 + 2 * angle, -56);
  skull.bezierCurveTo(110 + 4 * puff, -17, 83, -5, 50, -3);
  skull.bezierCurveTo(16, 0, -18, 0, -49, -3);
  c.fillStyle = coat;
  c.fill(skull);
  c.lineWidth = 4.25;
  c.strokeStyle = ink;
  c.stroke(skull);
  if (brown) {
    // Let the chin taper into the chest while retaining its dark outline.
    path(c, 'M-46 -3 Q0 4 45 -3 Q0 9 -46 -3', '#8c493821', null);
  } else {
    path(c, 'M-61 -4 Q-12 5 61 -4 Q37 10 -5 9 Q-45 8 -61 -4Z', ink, ink, 2.8);
    c.save();
    c.translate(angle * 30, 5);
    path(
      c,
      'M0 0 C-6 -3 -14 3 -16 10 C-19 22 -4 23 0 14 C5 23 19 22 16 10 Q14 1 0 0Z',
      ink,
      ink,
      3
    );
    c.restore();
  }
  c.save();
  c.clip(skull);
  // Reflected light is strongest at the lake. Keep facial marks flat.
  const rim = c.createLinearGradient(0, -174, 0, -105);
  rim.addColorStop(0, p.scene === 'lake' ? '#ffdda853' : '#fff9ce29');
  rim.addColorStop(1, '#fff0cb00');
  c.fillStyle = rim;
  c.fillRect(-103, -175, 206, 70);
  const fx = angle * 76 + gaze,
    fy = -63 + lookDown * 13;
  for (const s of [-1, 1]) {
    const cx = fx + s * (71 - 25 * angle * angle) - angle * 6;
    const cy = fy + 28 - 6 * lookDown + puff * 2;
    oval(
      c,
      cx,
      cy,
      20.1 * (1 - s * 0.22 * angle),
      20.1,
      brown ? '#fac388' : blush ? '#ffaca6' : '#ffc2bb'
    );
    if (blush) {
      c.save();
      c.translate(cx, cy);
      path(c, 'M-6 -5 L-10 4 M2 -5 L-2 4 M10 -5 L6 4', null, '#f57c76', 2.5);
      c.restore();
    }
    c.save();
    c.translate(fx + s * (40 - 17 * angle * angle), fy - s * angle * 2);
    c.scale(1 - 0.34 * angle ** 2, 1);
    eye(c, s, eyes, blink, concern);
    c.restore();
  }
  const lip = mouthLocal(p);
  c.translate(lip.x, lip.y);
  c.scale(1 - angle * angle * 0.35, 1);
  mouth(c, p);
  c.restore();
  if (angle > 0.035) {
    // Reveal the ear over the forehead as a solid mark, with no cross-fade.
    if (!brown) {
      const reveal = clamp((angle - 0.035) / 0.18);
      c.save();
      c.translate(nearX, nearY);
      c.rotate(-0.62);
      c.beginPath();
      c.ellipse(0, -23 * (1 - reveal), 21, 21, 0, 0, Math.PI * 2);
      c.clip();
      oval(c, 0, 0, 21, 21, ink);
      c.restore();
    } else ear(c, brown, coat, nearX, nearY, angle);
  }
  c.restore();
}
