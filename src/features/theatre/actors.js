import { clamp, TAU } from '../../shared/math.js';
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

import { hands, ease, beat, portion } from './arms.js';
const { sin, cos, abs, PI, max } = Math;
export { ease };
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
      coat
    );
    if (!brown)
      for (const s of [-1, 1]) {
        // Fold the inner foot under the lap to leave space for the embrace.
        const tuck = s === 1 ? p.cuddle : 0;
        oval(
          c,
          (78 - 6 * tuck) * s,
          -20 + 6 * tuck,
          13 + 2 * tuck,
          18 - 6 * tuck,
          ink,
          ink,
          3,
          0.32 * s
        );
      }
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
    apart = split ? beat(u, 0.32, 0.64) : eat ? 1 : 0;
  const biteTime = pick ? (u - 0.38) * 1.37 : u + (brown ? -0.024 : 0.035);
  const taste = eat || pick ? beat(biteTime, 0.07, 0.42) * (1 - beat(biteTime, 0.52, 0.76)) : 0;
  const bite = eat || pick ? pulse(biteTime, 0.405, 0.155) : 0;
  const chew =
    eat || pick
      ? beat(biteTime, 0.5, 0.545) *
        (1 - beat(biteTime, 0.87, 0.93)) *
        (0.53 + 0.45 * cos(biteTime * 49))
      : 0;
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
    (brown ? -0.015 : 0.053) * cuddle +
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
    10 * taste +
    3 * chew +
    (shy ? 5 : 0);
  const chin =
    inspect * (pick ? 11 : 6) +
    cuddle * (brown ? -25 : 7) +
    step * 3 +
    (give && active ? 4 * approach : 0);

  const turn = walking
    ? 0.75 + 0.05 * step
    : shy
    ? 0.25 * shyTurn
    : action === 'hug'
    ? 0.31 - (brown ? 0.31 : 0.14) * cuddle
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
    inspect + (split ? 0.58 : 0) + (holding ? 0.36 : 0) + (shy ? 0.35 : 0) + taste * 0.7;
  const stain =
    (shy && stage.scene === 'field') ||
    (peek && !active) ||
    chew > 0 ||
    (previous === 'eat' && age < 0.78);
  return {
    ...stage,
    neck: seated ? -73 : -101,
    reach: stage.distance / stage.k,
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
        -0.2
      );
    }
}

export function pair(c, stage) {
  const { action, u, k, center, y, who, scene } = stage;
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
  const actors = (action === 'hug' || who === 'yier' ? ['bubu', 'yier'] : ['yier', 'bubu']).map(
    (actor) => {
      const p = poseFor({ ...stage, seated }, actor);
      return { p, ...hands(p) };
    }
  );
  const local = (p, draw) => {
    const side = p.brown ? -1 : 1;
    c.save();
    c.translate(side * p.reach, -p.lift);
    c.scale(p.walking ? 1 : -side, 1);
    draw();
    c.restore();
  };
  for (const { p } of actors) {
    const x = (p.brown ? -1 : 1) * p.reach;
    oval(c, x, 2, (p.seated ? 102 : 79) - p.lift * 0.4, 11, '#56291832');
    oval(c, x, 0, p.seated ? 83 : 59, 6, '#5a341c26');
  }
  for (const { p, back } of actors)
    local(p, () => {
      if (p.walking) oval(c, -62, -36, 16, 16, p.coat, ink);
      body(c, p);
      for (const arm of back) arm(c);
      head(c, p);
    });
  if (action === 'peek') basket(c, 0, -42, -0.06);
  for (const { p, objects } of actors)
    local(p, () => {
      for (const object of objects) object(c);
    });
  if (action === 'split') {
    const { p } = actors[0];
    const progress = p.apart,
      by = p.neck + portion(p).y;
    if (!progress) berry(c, 0, by);
    if (progress > 0 && progress < 1)
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6 + progress * 0.5;
        spark(
          c,
          (24 + 36 * progress) * cos(a),
          by + (24 + 36 * progress) * sin(a),
          sin(PI * progress) * 0.64
        );
      }
  }
  for (const { p, front } of actors)
    local(p, () => {
      for (const arm of front) arm(c);
      accents(c, p);
    });
  c.restore();
}
