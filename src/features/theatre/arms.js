import { clamp, mix } from '../../shared/math.js';
import { ink, path, basket, basketGrip, berry } from './art.js';
import { mouthPosition } from './face.js';

const { sin, cos, abs, PI } = Math;
export const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const beat = (t, start, end) => ease((t - start) / (end - start));

// x points outwards on each side, y starts at the neutral neckline. A bent
// elbow and a round palm have separate controls, even when the wrist folds
// back over the shoulder. The two open ends always finish inside the coat.
function arm(c, p, side, start, inner, x, y, angle, length, outer, end, radius = 14.6) {
  c.save();
  c.scale(side, 1);
  c.translate(0, p.neck);
  const dx = cos(angle),
    dy = sin(angle);
  const ax = x + radius * dy,
    ay = y - radius * dx;
  const bx = x - radius * dy,
    by = y + radius * dx;
  const shape = new Path2D();
  shape.moveTo(...start);
  shape.bezierCurveTo(...inner, ax - dx * length, ay - dy * length, ax, ay);
  shape.arc(x, y, radius, angle - PI / 2, angle + PI / 2);
  shape.bezierCurveTo(bx - dx * length, by - dy * length, ...outer, ...end);
  c.fillStyle = p.coat;
  c.fill(shape);
  c.strokeStyle = ink;
  c.lineWidth = 4.2;
  c.stroke(shape);
  c.restore();
}

function rest(c, p, side) {
  c.save();
  c.scale(side, 1);
  if (p.seated) path(c, 'M44 -85 C54 -66 61 -39 53 -22 C46 -6 19 -11 25 -32', p.coat);
  else path(c, 'M43 -111 C62 -101 82 -76 70 -60 C60 -48 42 -56 45 -73', p.coat);
  c.restore();
}

// Fold towards the cheek, with the elbow tucked against the ribs. The
// collar can be occluded by the paw but never by the open shoulder seam.
function cheek(c, p, s, x, y) {
  const inward = clamp((49 - x) / 30);
  const base = p.dip - p.neck;
  const elbow = Math.max(26 + 4 * inward, base + (p.brown ? 15 : 31));
  arm(
    c,
    p,
    s,
    [25 - 8 * inward, elbow],
    [28 - 5 * inward, elbow - 10],
    x,
    y,
    -1.74 - 0.66 * inward,
    12,
    [64 - 9 * inward, 16 + base],
    [51, 28 + 5 * inward + base]
  );
}

// An outstretched paw reaches sideways from under the chin. The leading
// edge is shorter than the lower edge, which curves back around the elbow.
function reach(c, p, s, x, y, bend = 0, drop = 0) {
  const tuck = clamp((82 - x) / 25);
  const top = 17 + drop;
  arm(
    c,
    p,
    s,
    [42 - 3 * tuck, top],
    [50 - 3 * tuck, top],
    x,
    y,
    bend,
    13 - 6 * tuck,
    [59 - 9 * tuck, 49 + drop - 5 * tuck],
    [43 - 4 * tuck, 42 + drop]
  );
}

function swing(c, p) {
  const z = p.step;
  arm(
    c,
    p,
    -1,
    [48, -6],
    [53, 10],
    37 - 21 * z,
    39 - 7 * z * z,
    1.54 + z * 0.6,
    14,
    [24, 21],
    [23, 10]
  );
}

function carry(p, objects, front) {
  const walking = p.walking;
  const x = walking ? 76 + 6 * p.step : 73 + 9 * p.approach;
  const y = walking ? 17 + 3 * abs(p.step) : 21 - 8 * p.approach + 2 * sin(p.age * 5);
  const tilt = walking ? -p.step * 0.17 : 0.06 * sin(p.age * 5);
  // Suspend the basket by the rising side of the handle, leaving the
  // arch visible above the paw while it swings about its grip.
  const grip = basketGrip(0.28);
  objects.push((c) => {
    c.save();
    c.translate(x, p.neck + y);
    c.rotate(tilt);
    c.scale(0.82, 0.82);
    basket(c, -grip.x, -grip.y, 0);
    c.restore();
  });
  // Follow the moving collar with the shoulder, leaving the grip fixed.
  const drop = p.brown ? 0 : Math.max(0, p.dip - p.neck + 42 * sin(p.tilt) + (walking ? 10 : 0));
  front.push((c) => reach(c, p, 1, x, y, -0.37, drop));
}

export function offer(p) {
  const pass = p.give ? beat(p.u, 0.08, 0.45) : 1;
  // Settle at the exact centre and height of the next split shot.
  const sway = p.action === 'stop' ? 1 - beat(p.u, 0.64, 1) : 1;
  const x = mix(88, p.reach, pass);
  const y = mix(14, 8, pass) - 5 * sin(pass * PI) + 2 * sin(p.t * 3) * sway;
  return { x, y, tilt: 0.13 * (1 - pass), handX: x - 23, handY: y + 8 };
}

// The receiver cups the other side, then raises the free paw to signal
// “wait”. The camera cut changes the speaker while retaining both grips.
function receive(p, at) {
  const offerPose = offer(p);
  const take = p.give ? beat(p.u, 0.28, 0.62) : 1;
  const target = p.reach * 2 - offerPose.x - 23;
  at(1, (c) =>
    reach(c, p, 1, mix(64, target, take), mix(31, offerPose.handY, take), mix(0.25, -0.25, take))
  );
  const signal = p.stop ? beat(p.u, 0.01, 0.19) * (1 - 0.4 * beat(p.u, 0.65, 0.94)) : 0;
  const y = -6 + 2 * sin(p.t * 8);
  at(-1, (c) =>
    arm(
      c,
      p,
      -1,
      [25 + 16 * signal, 32 - 15 * signal],
      [30 + 19 * signal, 21 - 6 * signal],
      29 + 52 * signal,
      y - 6 * signal,
      -2.1 + 1.24 * signal,
      12,
      [58, 20 + 27 * signal],
      [51 - 8 * signal, 32 + 10 * signal]
    )
  );
}

// The shared berry becomes two clipped sides of the same drawing. As they
// turn, reveal the cut faces, keeping the outside edge under each paw.
export function portion(p) {
  const apart = p.pick ? 1 : p.apart;
  const roll = beat(apart, 0.08, 0.86);
  const size = mix(1, 0.76, roll);
  const x = mix(p.reach, 59, apart);
  const y = 8 - 6 * sin(PI * apart);
  return { x, y, roll, size, handX: x - 23 * size, handY: y + 8 + 2 * apart };
}

function slice(c, p, food) {
  const { x, y, roll, size } = food;
  c.save();
  c.beginPath();
  c.rect(x - 42, p.neck + y - 40, 42 + roll * 32, 80);
  c.clip();
  berry(c, x, p.neck + y, size, 0.2 * roll, roll);
  c.restore();
}

// The hand traces an arc inwards as the fruit rises. It stops under the
// lips through the bite, then settles against the chest before returning
// to the lap. The hand never follows the shrinking radius into the mouth.
function feed(p, objects, front, back) {
  const { u, neck, biteTime, pick } = p;
  const pluck = pick ? beat(u, 0.29, 0.475) : 1;
  const take = pick ? beat(u, 0.02, 0.24) : 1;
  const raise = beat(biteTime, 0.07, 0.42),
    lower = beat(biteTime, 0.54, 0.81);
  const lip = mouthPosition(p);
  const f = portion(p);
  const size = 0.76 * (1 - beat(biteTime, 0.405, 0.52));
  const x = mix(pick ? mix(p.reach - 22, f.x, pluck) : f.x, lip.x, raise);
  const y = mix(mix(47, f.y, pluck), lip.y - neck + 17, raise);
  if (size > 0) objects.push((c) => berry(c, x, y + neck, size, 0.2 + 0.14 * (1 - pluck), !pick));
  // Roll the palm around the bottom of the berry. The grip radius stays
  // constant even while looking down, turning and taking the bite.
  const grip = mix(Math.atan2(f.handY - f.y, f.handX - f.x), 0.79, raise);
  const gripRadius = Math.hypot(f.handX - f.x, f.handY - f.y);
  const curl = 4 * lower * (1 - lower);
  const hx = mix(mix(64, x + gripRadius * cos(grip), take), p.seated ? 37 : 44, lower) - 15 * curl;
  const hy = mix(mix(31, y + gripRadius * sin(grip), take), p.seated ? 45 : 41, lower) + 13 * curl;
  const drop = pick ? 24 * p.inspect : 0;
  const turn = mix(mix(0.15, -1.13, pluck), -2.23, raise);
  // Once the paw clears the chin, settle its shoulder under the head just
  // like a resting arm. Change layers before extending the shoulder line.
  const fold = beat(lower, 0.5, 0.95);
  const settle = beat(lower, 0.88, 1);
  const layer = settle > 0 ? back : front;
  layer.push((c) =>
    arm(
      c,
      p,
      1,
      [
        mix(45 - 22 * pluck, 48, lower) + 14 * curl - 4 * settle,
        mix(22 + 14 * pluck + drop, 13, lower) + 21 * curl - 24 * settle,
      ],
      [
        mix(51 - 25 * pluck, 59, lower) - 7 * curl,
        mix(20 + 10 * pluck + drop, 28, lower) + 17 * curl,
      ],
      hx,
      hy,
      mix(turn, -4.5, lower),
      11 - 3 * curl,
      [
        mix(61 - 10 * pluck + 10 * raise, p.seated ? 22 : 29, lower) - 5 * curl,
        mix(49 - 13 * pluck - 7 * raise + drop, 35, lower) - 18 * curl,
      ],
      [
        mix(41 + 10 * pluck, p.seated ? 26 : 31, lower) + (11 - 10 * fold) * curl,
        mix(42 + drop * 0.8, p.seated ? 30 : 24, lower) - (16 - 4 * fold) * curl,
      ]
    )
  );
}

function divide(p, objects, front) {
  const f = portion(p);
  if (p.apart > 0) objects.push((c) => slice(c, p, f));
  const z = p.apart;
  front.push((c) =>
    arm(
      c,
      p,
      1,
      [39 - 16 * z, 18 + 18 * z],
      [48 - 22 * z, 18 + 12 * z],
      f.handX,
      f.handY,
      -0.24 - 0.89 * z,
      11,
      [61 - 10 * z, 49 - 13 * z],
      [41 + 10 * z, 42]
    )
  );
}

// Build the silhouette first. Resting arms and the walking swing are under
// the jaw. Props sit between the chest and the fingers closing around them.
export function hands(p) {
  const { action, active, walking, step, age, ask, shy, peek, give, stop, approach, inspect } = p;
  const back = [],
    front = [],
    objects = [];
  const used = new Set();
  const at = (s, draw, layer = front) => {
    used.add(s);
    layer.push(draw);
  };
  const both = (fn) => {
    for (const s of [-1, 1]) at(s, (c) => fn(c, s));
  };
  const raised = (s, x, y) =>
    at(s, (c) => cheek(c, p, s, x, y + p.dip - p.neck + s * x * sin(p.tilt)));
  if (walking) {
    at(-1, (c) => swing(c, p), back);
    if (p.carrier !== p.who)
      at(1, (c) => reach(c, p, 1, 69 - 10 * step, 29 + 7 * step, 0.38 + 0.36 * step), back);
  }
  if ((action === 'basket' && active) || (walking && p.carrier === p.who)) {
    used.add(1);
    carry(p, objects, front);
  } else if (action === 'pick' && !active) {
    const rim = 49 + sin(age * 3) * 2;
    const grip = basketGrip(0.24);
    objects.push((c) => basket(c, 0, p.neck + rim, 0));
    both((c, s) =>
      arm(c, p, s, [45, 41], [36, 41], -grip.x, rim + grip.y, -2.78, 9, [45, 9], [50, 17], 13.5)
    );
  } else if (p.pick || p.eat) {
    used.add(1);
    feed(p, objects, front, back);
  } else if (p.split) {
    used.add(1);
    divide(p, objects, front);
  } else if (p.holding) {
    const f = offer(p);
    objects.push((c) => berry(c, f.x, p.neck + f.y, 1, f.tilt));
    at(1, (c) => reach(c, p, 1, f.handX, f.handY, -0.25));
  } else if (action === 'hug') {
    // Bubu's inside paw wraps behind Yier. Her paw settles on his upper
    // arm in front, with a small delay as the two shoulders meet.
    const wrap = beat(p.u, 0.11, 0.42);
    const x = mix(62, p.brown ? 88 : 95, wrap);
    const y = mix(30, p.brown ? 17 : 20, wrap) + sin(p.t * 3.7);
    if (p.brown)
      at(
        1,
        (c) =>
          arm(
            c,
            p,
            1,
            [41 + 6 * wrap, 17],
            [47, 17],
            x,
            y,
            -0.14 - 0.22 * wrap,
            10,
            [59, 48 - 10 * wrap],
            [40 + 13 * wrap, 42 - 10 * wrap]
          ),
        back
      );
    else at(1, (c) => reach(c, p, 1, x, y, -0.14 - 0.22 * wrap));
  } else if (stop || give) {
    receive(p, at);
  } else if (shy) {
    for (const s of [-1, 1]) raised(s, 20 + s * p.turn * 17, -7 + 2 * sin(age * 8));
  } else if (peek) {
    if (active)
      at(1, (c) => reach(c, p, 1, 71 + 12 * inspect, 33 + 11 * inspect, 0.36, 14 * inspect));
    else raised(1, 29, -13 + 2 * sin(age * 5));
  } else if (ask) {
    raised(1, 27 + 4 * approach, -9 + 2 * sin(age * 4));
  } else if (active && action === 'wave') {
    at(1, (c) =>
      reach(c, p, 1, 82 + 8 * cos(age * 10), -8 + 6 * sin(age * 7), -1 + 0.4 * cos(age * 10))
    );
  } else if (active && action === 'jump') {
    both((c, s) => reach(c, p, s, 64 + 18 * p.jump, 32 - 43 * p.jump, 0.54 - 1.5 * p.jump));
  } else if (active && action === 'love') {
    for (const s of [-1, 1]) {
      const x = 58 + 3 * sin(age * 5 + s * 0.4),
        y = p.dip - p.neck + s * x * sin(p.tilt) - 13 + 2 * sin(age * 6);
      at(s, (c) => arm(c, p, s, [30, 23], [49, 23], x, y, -1.77, 13, [72, 14], [51, 32], 16));
    }
  } else if (active && action === 'talk') {
    at(1, (c) =>
      reach(c, p, 1, 72 + 4 * sin(age * 6), 23 + 6 * sin(age * 7), -0.07 + 0.21 * sin(age * 7))
    );
  }
  for (const s of [-1, 1]) if (!used.has(s)) back.push((c) => rest(c, p, s));
  return { back, front, objects };
}
