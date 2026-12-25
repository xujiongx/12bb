import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh } from 'three';
import { makeBear } from '../../src/characters/bears.js';
import { names, chooseAction, toggleSync } from '../../src/characters/actions.js';
import { pose, turnBear } from '../../src/characters/motion.js';
import { actionArt, lookArt, setArt } from '../../src/features/wardrobe/art.js';
import { fitWardrobe, wardrobe } from '../../src/features/wardrobe/wardrobe.js';
import {
  labels,
  colors,
  palette,
  hueNames,
  sets,
  setTab,
  classicLook,
  currentSet,
  wearSet,
  shuffleLook,
} from '../../src/features/wardrobe/catalog.js';

test('单品、套装、配色与动作均有对应的图案和名称', () => {
  assert.equal(hueNames.length, palette.length);
  const checkArt = (svg) => {
    assert.match(svg, /^<svg .*<\/svg>$/s);
    assert.doesNotMatch(svg, /undefined|NaN/);
  };
  for (const [k, items] of labels.entries()) {
    assert.equal(items.length, colors[k].length);
    for (const [id, color] of colors[k].entries()) {
      assert.ok(items[id] && palette[color]);
      checkArt(lookArt(k, id, palette[color]));
    }
  }
  for (const set of sets) {
    for (const [k, id] of set.items.entries()) assert.ok(labels[k][id]);
    for (const brown of [false, true]) checkArt(setArt(brown, set.items[0], palette[0]));
  }
  assert.equal(names.length, 18);
  for (const id of names.keys()) checkArt(actionArt(id));
});

test('两只角色的配色独立，混搭后能重新穿回套装原色', () => {
  for (const [i, set] of sets.entries()) {
    const first = wearSet(set);
    const second = wearSet(set);
    first[0][1] = (first[0][1] + 1) % palette.length;
    assert.equal(currentSet(first), i);
    assert.notDeepEqual(first, second);
    first[1][0] = 0;
    assert.equal(currentSet(first), -1);
    assert.deepEqual(wearSet(set), second);
  }
});

test('随机整套避开当前套装，随机混搭更换衣服且始终可选', () => {
  for (const [i, set] of sets.entries()) {
    const worn = wearSet(set);
    for (const value of [0, (set.items[0] - 1) / (labels[0].length - 1), 0.99999]) {
      const other = shuffleLook(worn, setTab, () => value);
      assert.ok(currentSet(other) >= 0 && currentSet(other) !== i);
      const mixed = shuffleLook(worn, 0, () => value);
      assert.notEqual(mixed[0][0], worn[0][0]);
      for (const [k, [id, color]] of mixed.entries()) assert.ok(labels[k][id] && palette[color]);
      assert.deepEqual(worn, wearSet(set));
    }
  }
});

test('单独动作保留另一只的进度，同步沿用当前角色，双人动作从同一帧开始', () => {
  const state = { actor: 1, sync: false, paused: true, moves: [1, 3], phase: [0.5, 2] };
  chooseAction(state, 8);
  assert.deepEqual(state.moves, [1, 8]);
  assert.deepEqual(state.phase, [0.5, 0]);
  assert.equal(state.paused, false);
  state.phase[1] = 1.5;
  toggleSync(state);
  assert.deepEqual(state.moves, [8, 8]);
  assert.deepEqual(state.phase, [1.5, 1.5]);
  toggleSync(state);
  for (const name of ['贴贴', '击掌', '牵手']) {
    const id = names.indexOf(name);
    chooseAction(state, id);
    assert.equal(state.sync, true);
    assert.deepEqual(state.moves, [id, id]);
    assert.deepEqual(state.phase, [0, 0]);
    toggleSync(state);
    assert.deepEqual(state.moves, [0, 0]);
    assert.equal(state.refit, true);
  }
});

test('实际骨骼可播放全部动作，双人转向保持间距，坐姿还原时清理配件', () => {
  for (const actor of [0, 1]) {
    const bear = makeBear(actor);
    // Stage normally adds three shadow meshes with browser-generated textures.
    bear.shade = new Mesh();
    bear.feetShadow = [new Mesh(), new Mesh()];
    const x = actor ? 1.134 : -1.134;
    bear.root.position.x = x;
    wardrobe(bear, wearSet(sets[0]));
    assert.ok(bear.extras.children.length && bear.hat.children.length);
    for (const id of names.keys()) {
      pose(bear, id, 1, 0.42, 1 / 60, 0, true, true);
      fitWardrobe(bear);
      bear.root.updateMatrixWorld();
      bear.root.traverse((node) => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
    }
    pose(bear, names.indexOf('牵手'), 1, 1, 0, 0, true, true);
    turnBear(bear, Math.PI / 2);
    assert.ok(Math.abs(bear.root.position.x) < 1e-10);
    assert.equal(bear.root.position.z, -x);
    pose(bear, names.indexOf('坐好'), 1, 1, 0, 0, true, true);
    wardrobe(bear, classicLook());
    assert.equal(bear.motion.seated, 1);
    assert.equal(bear.outfit, 0);
    for (const group of [bear.clothes, bear.hat, bear.extras, bear.glasses]) {
      assert.equal(group.children.length, 0);
    }
  }
});
