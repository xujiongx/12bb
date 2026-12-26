import assert from 'node:assert/strict';
import test from 'node:test';
import { hands, offer, portion } from '../../src/features/theatre/arms.js';
import { basketGrip } from '../../src/features/theatre/art.js';
import { mouthPosition } from '../../src/features/theatre/face.js';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' ≠ ' + expected);
}

// Read the rounded tips of the foreground paws in actor coordinates. Ignore
// stroke widths, elbow control points and the order of the two arms.
function trackPaws(t) {
  const original = globalThis.Path2D;
  t.after(() => {
    if (original) globalThis.Path2D = original;
    else delete globalThis.Path2D;
  });
  globalThis.Path2D = class {
    moveTo() {}
    bezierCurveTo() {}
    arc(x, y) {
      this.tip = { x, y };
    }
  };
  return (pose) => {
    const paws = {};
    const c = {
      save() {},
      restore() {},
      fill() {},
      scale(side) {
        this.side = side;
      },
      translate(x, y) {
        this.neck = y;
      },
      stroke(path) {
        paws[this.side] = { x: this.side * path.tip.x, y: path.tip.y + this.neck };
      },
    };
    for (const draw of hands(pose).front) draw(c);
    return paws;
  };
}

test('递草莓切到等等时，双方的内侧手掌仍托着同一颗草莓', (t) => {
  const paws = trackPaws(t);
  for (const neck of [-101, -73]) {
    const pose = { neck, reach: 114, t: 18.2 };
    const give = { ...pose, action: 'give', give: true, u: 1 };
    const wait = { ...pose, action: 'stop', u: 0 };
    const fruit = offer(give);
    assert.deepEqual(offer(wait), fruit);
    const sender = paws({ ...give, active: true, holding: true })[1];
    const receiver = paws(give)[1];
    assert.deepEqual(paws({ ...wait, holding: true })[1], sender);
    assert.deepEqual(paws({ ...wait, active: true, stop: true })[1], receiver);
    // The receiver faces the sender across two half-widths of the stage.
    const right = 2 * pose.reach - receiver.x;
    assert.ok(sender.x < fruit.x && fruit.x < right);
    for (const { x, y } of [sender, { ...receiver, x: right }]) {
      assert.ok(y > fruit.y + neck);
      assert.ok(Math.hypot(x - fruit.x, y - neck - fruit.y) < 30);
    }
    const still = { ...wait, u: 1 };
    const split = { ...pose, action: 'split', split: true, apart: 0 };
    const grip = paws(split)[1];
    assert.deepEqual(paws({ ...still, holding: true })[1], grip);
    assert.deepEqual(paws({ ...still, active: true, stop: true })[1], grip);
    near(offer(still).x, portion(split).x);
    near(offer(still).y, portion(split).y);
  }
});

test('贴贴时布布的手绕到身后，一二的手搭在身前，吃完后手臂回到下巴下方', () => {
  const pose = { action: 'hug', u: 1, t: 2, age: 2 };
  const bubu = hands({ ...pose, brown: true });
  const yier = hands({ ...pose, brown: false });
  assert.equal(bubu.front.length, 0);
  assert.equal(bubu.back.length, 2);
  assert.equal(yier.front.length, 1);
  assert.equal(yier.back.length, 1);
  for (const seated of [true, false]) {
    const eating = { ...pose, action: 'eat', eat: true, apart: 1, seated };
    assert.equal(hands({ ...eating, biteTime: 0.45 }).front.length, 1);
    const rested = hands({ ...eating, biteTime: 1 });
    assert.equal(rested.front.length, 0);
    assert.equal(rested.back.length, 2);
  }
});

test('分草莓结束与吃草莓开始时手掌位置连续，咬下时手留在嘴下方', (t) => {
  const paws = trackPaws(t);
  const pose = {
    reach: 114,
    neck: -73,
    apart: 1,
    turn: 0.17,
    tilt: 0.06,
    chin: 4,
    dip: -63,
    gaze: 1,
    lookDown: 0.7,
  };
  const end = paws({ ...pose, action: 'split', split: true })[1];
  const eat = { ...pose, action: 'eat', eat: true, biteTime: 0 };
  const start = paws(eat)[1];
  near(end.x, start.x);
  near(end.y, start.y);
  const f = portion(pose);
  const grip = Math.hypot(start.x - f.x, start.y - pose.neck - f.y);
  const lip = mouthPosition(pose);
  const bite = paws({ ...eat, biteTime: 0.45 })[1];
  assert.ok(bite.y > lip.y + grip && Math.abs(bite.x - lip.x) < grip);
  assert.equal(hands({ ...eat, biteTime: 1 }).objects.length, 0);
});

test('头部绕下巴倾斜时，进食目标随嘴部转动，左右转头互为镜像', () => {
  const pose = { turn: 0.29, chin: 5, dip: -68, gaze: 1, lookDown: 0.5 };
  const neutral = mouthPosition({ ...pose, tilt: 0 });
  const tilt = 0.16;
  const right = mouthPosition({ ...pose, tilt });
  const left = mouthPosition({ ...pose, tilt: -tilt, turn: -pose.turn });
  near(left.x + right.x, 2 * pose.chin);
  near(left.y, right.y);
  const radius = (p) => Math.hypot(p.x - pose.chin, p.y - pose.dip);
  near(radius(neutral), radius(right));
  assert.ok(right.x > neutral.x && right.y > neutral.y);
});

test('篮把的两个握点和顶点都落在篮口上方的描边曲线上', () => {
  // Evaluate the handle path in art.js by repeated linear interpolation.
  for (const t of [0.24, 0.28, 0.5, 0.72, 0.76]) {
    function cubic(...points) {
      while (points.length > 1) points = points.slice(1).map((v, i) => (1 - t) * points[i] + t * v);
      return points[0] * 0.94;
    }
    const grip = basketGrip(t);
    near(grip.x, cubic(-38, -39, 39, 38));
    near(grip.y, cubic(1, -63, -63, 1));
  }
});
