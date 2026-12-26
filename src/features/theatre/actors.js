import { clamp, mix, TAU } from '../../shared/math.js';
import {
  ink,
  fur,
  path,
  oval,
  berry,
  basket,
  spark,
  heart,
  blanket,
  strawberryPlant,
} from './art.js';
import { head } from './face.js';

const { sin, cos, abs, PI, max } = Math;
export const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const beat = (t, start, end) => ease((t - start) / (end - start));
const pulse = (t, center, width) => ease(1 - abs(t - center) / width);

// The body and feet share a single contour. Only the last few pixels of
// Yier's paws are dark. A foot rolls off the ground before the opposite step.
function body(c, p) {
  const { brown, coat, step, seated, walking, lift, squash } = p;
  c.save();
  c.scale(1 + squash * 0.04, 1 - squash * 0.05);
  if (seated) {
    path(
      c,
      'M-48 -91 Q-67 -68 -74 -39 C-86 -39 -95 -30 -93 -17 Q-91 4 -65 -2 Q-48 -6 -31 -5 L33 -5 Q51 -6 64 -2 C88 4 97 -10 92 -25 Q89 -36 75 -39 Q67 -70 50 -91Z',
      coat,
    );
    if (!brown) for (const s of [-1, 1]) oval(c, 78 * s, -20, 13, 18, ink, ink, 3, 0.32 * s);
  } else {
    const body = new Path2D();
    const feet = [];
    body.moveTo(-46, -118);
    for (const side of [-1, 1]) {
      const heel = !p.active && p.give && side === -1 ? pulse(p.u, 0.59, 0.29) : 0;
      const x = side * (36 + abs(step) * 8 + 10 * heel);
      const y = walking ? max(0, side * step) * 19 - lift : heel * 21;
      const end = -y - (brown ? 1 : 6);
      if (side === 1) body.quadraticCurveTo(0, -14, x - 15, -18 - y * 0.35);
      if (side === -1) {
        body.bezierCurveTo(-61, -94, -75, -49, x - 16, -21 - y * 0.52);
        body.bezierCurveTo(x - 13, end - 7, x - 16, end, x, end);
        body.quadraticCurveTo(x + 12, end, x + 15, -18 - y * 0.35);
      } else {
        body.quadraticCurveTo(x - 12, end, x, end);
        body.bezierCurveTo(x + 16, end, x + 13, end - 7, x + 16, -21 - y * 0.52);
        body.bezierCurveTo(75, -49, 61, -94, 46, -118);
      }
      feet.push([x, end]);
    }
    if (!brown) for (const [x, end] of feet) oval(c, x, end + 1, 14, 6.1, ink);
    c.fillStyle = coat;
    c.fill(body);
    c.lineWidth = 4.2;
    c.strokeStyle = ink;
    c.stroke(body);
  }
  c.restore();
}

// A round paw connects to the shoulder with an open seam. Both edges use
// the same bend, so folding the arm changes the elbow without stretching it.
function paw(c, coat, sx, sy, x, y, bend = 0, radius = 15) {
  const d = Math.hypot(x - sx, y - sy);
  if (d < 6) return oval(c, x, y, radius, radius, coat, ink);
  c.save();
  c.translate(sx, sy);
  c.rotate(Math.atan2(y - sy, x - sx));
  const a = new Path2D();
  a.moveTo(0, -radius + 1);
  a.quadraticCurveTo(d * 0.54, bend - radius - 2, d, -radius);
  a.bezierCurveTo(d + radius * 1.37, -radius, d + radius * 1.37, radius, d, radius);
  a.quadraticCurveTo(d * 0.49, bend + radius + 2, 0, radius - 1);
  c.fillStyle = coat;
  c.fill(a);
  c.strokeStyle = ink;
  c.lineWidth = 4.15;
  c.stroke(a);
  c.restore();
}

function restArm(c, p, s) {
  c.save();
  c.scale(s, 1);
  if (p.seated) {
    path(c, 'M50 -73 Q58 -45 45 -16 C42 3 17 3 13 -13 Q10 -23 16 -32', p.coat);
  } else {
    // A resting forearm sits behind the belly, with just the knuckle showing.
    path(c, 'M52 -108 C65 -96 85 -70 72 -57 Q65 -50 50 -55 L37 -83', p.coat);
  }
  c.restore();
}

function poseFor(stage, who) {
  const { action, age, u, t, seated, previous } = stage;
  const brown = who === 'bubu',
    active = stage.who === who;
  const walking = action === 'walk',
    pick = action === 'pick' && active;
  const ask = active && action === 'ask',
    shy = active && action === 'shy',
    stop = active && action === 'stop';
  const peek = action === 'peek',
    split = action === 'split',
    eat = action === 'eat',
    give = action === 'give';
  const cuddle = action === 'hug' ? beat(u, 0.05, 0.38) : 0;
  const holding = (give && active) || (action === 'stop' && !active);
  const excited = active && ['jump', 'wave', 'basket', 'love'].includes(action);
  const cycle = ((age - 0.13) * PI) / 0.31 + (brown ? 0 : 1.14),
    step = walking ? sin(cycle) : 0;
  const breath = sin(t * 3.7 + (brown ? 1.8 : 0));
  const jump =
    active && action === 'jump' ? 4 * clamp((u - 0.21) / 0.4) * (1 - clamp((u - 0.21) / 0.4)) : 0;
  const squash = active && action === 'jump' ? pulse(u, 0.16, 0.11) + pulse(u, 0.66, 0.09) : 0;
  const lift = jump * 44 + abs(step) * 6;
  const shyTurn = shy ? sin(PI * 2 * u - 0.5) : 0;
  const inspect = pick
    ? pulse(u, 0.27, 0.29)
    : peek
    ? beat(u, 0, 0.22) * (1 - beat(u, 0.58, 0.82))
    : 0;
  const approach = beat(u, 0.03, 0.29),
    apart = split ? beat(u, 0.32, 0.64) : 0;
  const biteTime = pick ? (u - 0.38) * 1.37 : u + (brown ? -0.024 : 0.035);
  const taste = eat || pick ? beat(biteTime, 0.07, 0.42) * (1 - beat(biteTime, 0.52, 0.76)) : 0;
  const bite = eat || pick ? pulse(biteTime, 0.405, 0.155) : 0;
  const chew =
    (eat || pick) && biteTime > 0.5 && biteTime < 0.93 ? 0.53 + 0.45 * cos(biteTime * 49) : 0;
  const reaction = pulse(u, 0.61, 0.31);
  const laugh =
    (excited && u > 0.18 && u < 0.86) ||
    cuddle > 0.39 ||
    (give && !active && u > 0.46) ||
    (!active && ['love', 'basket'].includes(action) && reaction > 0.68) ||
    (split && u > 0.63);
  const voice = active ? stage.voice : 0;
  const nod = active ? 1.8 * sin(age * 8.1) + voice * 2 : 2 * pulse(u, 0.77, 0.12);
  const tilt =
    (ask ? -0.09 - 0.07 * pulse(u, 0.41, 0.33) : 0) +
    0.122 * inspect +
    0.094 * shyTurn +
    0.053 * cuddle +
    step * 0.047 +
    0.017 * breath +
    (active ? 0.024 * sin(age * 5) : 0);
  const dip =
    inspect * (pick ? 13 : 0) +
    (seated ? -73 : -101) +
    breath * 1.55 +
    nod +
    10 * inspect +
    8 * squash -
    3 * jump +
    3 * chew +
    (shy ? 5 : 0);
  const chin =
    inspect * (pick ? 11 : 6) + cuddle * 4 + step * 3 + (give && active ? 4 * approach : 0);

  const turn = walking
    ? 0.75 + 0.05 * step
    : shy
    ? 0.25 * shyTurn
    : action === 'hug'
    ? 0.31 - (brown ? 0.28 : 0.14) * cuddle
    : pick
    ? 0.3 + 0.19 * inspect - 0.24 * taste
    : eat
    ? 0.32 - 0.24 * taste
    : peek
    ? 0.39 + 0.15 * inspect
    : split
    ? 0.41 - 0.17 * apart
    : (active ? 0.13 : 0.27) +
      0.12 * approach +
      0.036 * breath +
      (ask ? 0.1 : 0) -
      (active ? 0.04 : 0.14) * reaction;
  const blink = clamp(1 - abs(((t + (brown ? 0.33 : 1.25)) % 3.16) - 1.5) / 0.084);
  const eyes =
    shy && u > 0.29 && u < 0.78
      ? 'content'
      : stop && u < 0.19
      ? 'squeeze'
      : laugh || ((eat || pick) && biteTime > 0.39)
      ? 'smile'
      : 'open';
  const surprise = stop ? 1 - approach : peek && active ? inspect : 0;
  const lookDown =
    inspect + (split ? 0.58 : 0) + (holding ? 0.36 : 0) + (shy ? 0.35 : 0) + taste * 0.47;
  const stain =
    (shy && stage.scene === 'field') ||
    (peek && !active) ||
    chew > 0 ||
    (previous === 'eat' && age < 0.78);
  return {
    ...stage,
    who,
    brown,
    coat: fur[who],
    active,
    walking,
    seated,
    ask,
    shy,
    stop,
    peek,
    split,
    eat,
    give,
    cuddle,
    holding,
    pick,
    step,
    breath,
    jump,
    squash,
    lift,
    inspect,
    approach,
    apart,
    biteTime,
    taste,
    bite,
    chew,
    voice,
    tilt,
    dip,
    chin,
    turn,
    blink,
    eyes,
    surprise,
    lookDown,
    stain,
    grin: !voice && laugh && (!active || cuddle) ? 0.56 : 0,
    concern: ask ? 0.7 * reaction : peek && active ? inspect : stop ? 1 - approach : 0,
    gaze: 2.2 * pulse(u, 0.28, 0.17),
    puff: chew,
    blush: shy || cuddle > 0.5,
  };
}

function drawActor(c, p) {
  const {
    action,
    active,
    coat,
    step,
    u,
    t,
    age,
    seated,
    ask,
    shy,
    stop,
    peek,
    holding,
    split,
    eat,
    approach,
    apart,
    taste,
    biteTime,
    walking,
    chin,
    dip,
    turn,
    cuddle,
  } = p;
  const reach = p.distance / p.k;
  const shoulder = seated ? -54 : -79;
  const arms = [null, null];
  const hold = (s, x, y, bend = 0, sx = s * 49, sy = shoulder) => {
    arms[s === 1 ? 1 : 0] = () => paw(c, coat, sx, sy, x, y, bend);
  };
  let prop, behindHand;
  const carry =
    (action === 'pick' && !active) ||
    (action === 'basket' && active) ||
    (walking && p.carrier === p.who);
  if (carry) {
    const hx =
        action === 'pick'
          ? 23 + 3 * sin(age * 5)
          : walking
          ? 67 + step * 10
          : mix(68, 96, approach),
      hy = walking ? -92 : mix(-91, -105, approach) + sin(age * 5) * 3;
    hold(1, hx, hy, 5, action === 'pick' ? 51 : 42, shoulder);
    behindHand = () => basket(c, hx + 2, hy + 44, walking ? step * 0.18 : 0.08 * sin(age * 5));
  }
  if (p.pick) {
    const pluck = beat(u, 0.29, 0.49),
      reachOut = beat(u, 0, 0.22);
    const start = reach - 22;
    const mx = chin + turn * 80 + sin(p.tilt) * 55;
    const x = mix(mix(start, 53, pluck), mx, taste),
      y = mix(mix(-54, -84, pluck), dip - 44, taste);
    const size = 0.77 * (1 - beat(biteTime, 0.4, 0.53));
    hold(1, mix(49, x - 12, reachOut), y + 12, 4, 37, shoulder + p.inspect * 21);
    if (size) prop = () => berry(c, x, y, size, 0.1 + pluck * 0.28);
  } else if (walking) {
    hold(-1, -38 + step * 28, -61 + abs(step) * 8, 3, -36, -86);
    if (!carry) hold(1, 56 - step * 18, -65, -6, 44, -90);
  } else if (shy) {
    for (const s of [-1, 1])
      hold(s, chin + s * 18 + turn * 35, dip + 1 + 3 * sin(age * 8), s * 3, s * 40, -72);
  } else if (peek) {
    if (active) hold(1, 66 + 13 * p.inspect, -56 + 15 * p.inspect, 5);
    else hold(1, 31, dip - 6 + 5 * sin(age * 5), -9, 42, -77);
  } else if (holding || split) {
    const pass = split || !active ? 1 : beat(u, 0.06, 0.43);
    const px = mix(32, reach, pass) - apart * (reach - 58),
      py = mix(-92, shoulder - 12, pass) - 9 * sin(u * PI) + apart * 4;
    hold(1, px - 23, py + 12, -3, mix(30, 56, apart), shoulder + 10);
    if (!split && active) hold(-1, mix(2, -37, pass), mix(py + 18, -54, pass), 4, -34, -77);
    if (!split || apart > 0.01)
      prop = () => berry(c, px, py, split ? 0.76 * apart : 1.08, 0.22 + sin(t * 3) * 0.07, split);
  } else if (eat) {
    // Track the projected mouth position; the berry is occluded on the bite.
    const mx = chin + turn * 80 + sin(p.tilt) * 55,
      my = dip - 45;
    const x = mix(51, mx, taste),
      y = mix(shoulder - 8, my, taste);
    const size = 0.76 * (1 - beat(biteTime, 0.41, 0.53));
    hold(1, x + 8, y + 17, -3, 37, shoulder + 4);
    hold(-1, mix(-29, x - 17, taste), mix(shoulder + 31, y + 21, taste), 5, -39, shoulder + 3);
    if (size) prop = () => berry(c, x, y, size, 0.27, true);
  } else if (stop) {
    for (const s of [-1, 1])
      hold(s, s * mix(23, 74, approach), dip + 4 + sin(age * 6) * 4, -s * 6, s * 43, shoulder);
  } else if (action === 'hug') {
    if (!p.brown)
      hold(1, mix(56, reach + 36, cuddle), dip + 20 + sin(age * 6) * 3, -7, 28, shoulder + 4);
    else hold(1, 68, -53, 2, 41, shoulder);
  } else if (ask) {
    hold(1, 41 + 7 * approach, dip - 6 + 3 * sin(age * 4), -6, 41, shoulder);
  } else if (active && action === 'wave') {
    hold(1, 83 + 16 * cos(age * 10), dip - 16 + sin(age * 7) * 7, 6);
  } else if (active && action === 'jump') {
    for (const s of [-1, 1]) hold(s, s * (52 + 34 * p.jump), -82 - 28 * p.jump, 3);
  } else if (active && action === 'love') {
    for (const s of [-1, 1])
      hold(s, s * (41 + 7 * sin(age * 5)), dip - 7 + 3 * sin(age * 6), -s * 6, s * 42, shoulder);
  } else if (!active && p.give) {
    for (const s of [-1, 1]) hold(s, s * 18, dip + 9 + sin(t * 6) * 3, s * 6, s * 40, shoulder);
  } else if (active && action === 'talk')
    hold(1, 69 + sin(age * 6) * 7, shoulder - 4 + sin(age * 7) * 9, -4);
  for (const [i, arm] of arms.entries()) if (!arm && !seated) restArm(c, p, i ? 1 : -1);
  body(c, p);
  head(c, p);
  behindHand?.();
  for (const [i, arm] of arms.entries()) {
    if (arm) arm();
    else if (seated) restArm(c, p, i ? 1 : -1);
  }
  prop?.();
}
function accents(c, p) {
  const { active, action, age, u, breath, cuddle, ask, stop, dip } = p;
  if (ask) {
    c.save();
    c.translate(-128, dip - 136 + 5 * sin(age * 6));
    c.rotate(-0.22);
    const mark = 'M-12 -9 C-11 -32 26 -25 13 -6 Q11 -3 4 2 L3 6';
    path(c, mark, null, '#fff9e6', 13);
    path(c, mark, null, '#da6945', 7);
    oval(c, 2, 20, 5, 5, '#da6945', '#fff9e6', 3);
    c.restore();
  }
  if (stop && u < 0.47)
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(-101, dip - 113);
      c.rotate(-(0.55 + i * 0.49));
      path(c, 'M0 -14 V-33', null, '#fff9df', 12);
      path(c, 'M0 -14 V-33', null, '#f9aa32', 7);
      c.restore();
    }
  if (active && ['give', 'jump', 'basket'].includes(action)) {
    spark(c, -105, dip - 66 + 4 * sin(age * 3), 0.8 + 0.2 * breath);
    spark(c, -118, dip - 42, 0.6 - 0.24 * breath);
  }
  if (cuddle || (active && action === 'love'))
    for (let j = 0; j < 3; j++) {
      const v = (age * 0.7 + j / 3) % 1;
      heart(
        c,
        -91 - 27 * sin(v * 4 + j),
        dip - 73 - 157 * v,
        0.72 * sin(v * PI) * (cuddle || 1),
        -0.2,
      );
    }
}

export function pair(c, stage) {
  const { action, u, k, center, y, distance, age, who, scene } = stage;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.translate(center, y);
  c.scale(k, k);
  const seated =
    scene === 'lake' && !['walk', 'jump', 'wave', 'basket', 'pick', 'peek'].includes(action);
  if (seated) {
    blanket(c);
    oval(c, -235, -1, 56, 9, '#68382d32');
    basket(c, -235, -45, -0.09);
  }
  if (action === 'pick') strawberryPlant(c, pulse(u, 0.37, 0.11));
  const front =
    action === 'hug' ? 'yier' : action === 'stop' ? (who === 'bubu' ? 'yier' : 'bubu') : who;
  for (const actor of [front === 'yier' ? 'bubu' : 'yier', front]) {
    const p = poseFor({ ...stage, seated }, actor),
      side = p.brown ? -1 : 1;
    c.save();
    c.translate((side * distance) / k, 0);
    c.scale(p.walking ? 1 : -side, 1);
    oval(c, 0, 2, (p.seated ? 102 : 79) - p.lift * 0.4, 11, '#56291832');
    oval(c, 0, 0, p.seated ? 83 : 59, 6, '#5a341c26');
    c.translate(0, -p.lift);
    if (p.walking) oval(c, -62, -36, 16, 16, p.coat, ink);
    drawActor(c, p);
    accents(c, p);
    c.restore();
  }
  if (action === 'peek') basket(c, 0, -42, -0.06);
  if (action === 'split') {
    const progress = beat(u, 0.32, 0.64),
      by = (seated ? -66 : -91) - 9 * sin(u * PI);
    if (progress < 1) berry(c, 0, by, (1 - progress) * 1.12, 0.09 * sin(age * 6));
    if (progress > 0 && progress < 1)
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6 + progress * 0.5;
        spark(
          c,
          (24 + 36 * progress) * cos(a),
          by + (24 + 36 * progress) * sin(a),
          sin(PI * progress) * 0.64,
        );
      }
  }
  c.restore();
}
