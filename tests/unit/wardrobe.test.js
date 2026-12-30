import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Mesh, Vector3 } from 'three';
import { makeBear } from '../../src/characters/bears.js';
import { updatedProfile } from '../../src/features/wardrobe/cast.js';
import { builtInCharacters, validateCharacter } from '../../src/characters/profiles.js';
import {
  names,
  pairMoves,
  enterAction,
  chooseAction,
  toggleSync,
} from '../../src/characters/actions.js';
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
  assert.ok(names.length >= 36);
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
  for (const name of ['贴贴', '击掌', '牵手', '对拜', '双人舞']) {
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

function testBear(actor) {
  const bear = makeBear(actor);
  // Stage normally adds three shadow meshes with browser-generated textures.
  bear.shade = new Mesh();
  bear.feetShadow = [new Mesh(), new Mesh()];
  return bear;
}

test('待机时肩顶贴住下巴，坐姿保留三视图比例和头部尺寸', () => {
  for (const actor of [0, 1]) {
    const bear = testBear(actor);
    wardrobe(bear, classicLook());
    const face = bear.head.getObjectByName('脸颊与额头');
    for (const t of [0, 0.65, 1.3, 1.95]) {
      for (const move of ['待机', '坐好']) {
        pose(bear, names.indexOf(move), t, t, 0, 0, true, true);
        fitWardrobe(bear);
        bear.root.updateMatrixWorld();
        const bounds = new Box3().setFromObject(face, true);
        const chin = bear.head.getWorldPosition(new Vector3()).y;
        const ratio = chin / (bounds.max.x - bounds.min.x);
        assert.ok(bear.head.getWorldScale(new Vector3()).distanceTo(new Vector3(1, 1, 1)) < 1e-6);
        for (const leg of bear.legs) {
          assert.ok(Math.abs(new Box3().setFromObject(leg.foot, true).min.y) < 0.01);
        }
        if (move === '坐好') {
          assert.ok(ratio > 0.33 && ratio < 0.38);
        } else {
          assert.ok(ratio > 0.46 && ratio < 0.52);
          for (const arm of bear.arms) {
            const paw = new Box3().setFromObject(arm.paw, true);
            assert.ok(paw.max.y > chin && paw.min.y > chin * 0.4);
          }
        }
      }
    }
  }
});

test('布布穿衣和恢复原色时保留下巴描边，暂停时持扇手随配件还原', () => {
  const bear = testBear(1);
  pose(bear, 0, 0, 0, 0, 0, true, true);
  wardrobe(bear, classicLook());
  const chin = bear.head.getObjectByName('脸颊与额头').getObjectByName('轮廓');
  const base = chin.material;
  const rest = bear.arms[1].socket.position.z;
  wardrobe(bear, wearSet(sets[0]));
  assert.equal(chin.material, base);
  wardrobe(bear, wearSet(sets[5]));
  assert.equal(chin.material, base);
  assert.equal(bear.torso.visible, false);
  const fan = classicLook();
  fan[2] = [6, 0];
  wardrobe(bear, fan);
  assert.equal(chin.material, base);
  assert.equal(bear.arms[0].socket.position.z, rest);
  assert.ok(bear.arms[1].socket.position.z > rest);
  wardrobe(bear, classicLook());
  assert.equal(chin.material, base);
  assert.equal(bear.torso.visible, true);
  assert.equal(bear.arms[1].socket.position.z, rest);
});

test('实际骨骼可播放全部动作，双人转向保持间距，坐姿还原时清理配件', () => {
  for (const actor of [0, 1]) {
    const bear = testBear(actor);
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

test('扩展套装按索引复用，独立装配与坐姿、转身、挥手均有有效网格', () => {
  assert.ok(sets.length >= 16 && palette.length >= 12);
  assert.equal(new Set(palette).size, palette.length);
  assert.equal(new Set(names.map((_, i) => actionArt(i))).size, names.length);
  for (const [tab, items] of labels.entries()) {
    assert.ok(items.length >= 22);
    assert.equal(new Set(items).size, items.length);
    const art = items.map((_, id) => lookArt(tab, id, palette[0]));
    assert.equal(new Set(art).size, items.length);
  }
  const bear = testBear(0);
  for (const set of sets) {
    wardrobe(bear, wearSet(set));
    for (const group of [
      bear.clothes,
      bear.hat,
      bear.extras.children.length ? bear.extras : bear.glasses,
    ]) {
      let meshes = 0;
      group.traverse((node) => {
        if (!node.isMesh) return;
        meshes++;
        assert.ok(node.geometry.attributes.position.array.every(Number.isFinite), set.name);
      });
      assert.ok(meshes, set.name);
    }
    for (const move of ['坐好', '挥手', '比心', '转圈', '飞行', '待机']) {
      pose(bear, names.indexOf(move), 0.83, 0.83, 0, 0.58, true, true);
      fitWardrobe(bear);
      bear.root.updateMatrixWorld();
      bear.root.traverse((node) =>
        assert.ok(node.matrixWorld.elements.every(Number.isFinite), set.name),
      );
    }
  }
});

test('新增动作驱动骨骼随时间变化，不同动作使用独立节奏', () => {
  const bear = testBear(0);
  wardrobe(bear, classicLook());
  const curves = new Set();
  for (let id = 18; id < names.length; id++) {
    const samples = [0.07, 0.32, 0.65, 1.04, 1.6].map((phase) => {
      // Keep the global time constant to exclude the default breathing animation.
      pose(bear, id, 0, phase, 0, 0, true, true);
      bear.root.updateMatrixWorld();
      return [bear.head, bear.arms[0].paw, bear.arms[1].paw, bear.legs[0].foot]
        .flatMap((joint) => joint.matrixWorld.elements)
        .map((x) => x.toFixed(3))
        .join(',');
    });
    assert.ok(new Set(samples).size > 1, names[id]);
    curves.add(samples.join('|'));
  }
  assert.equal(curves.size, names.length - 18);
});

test('左右两侧使用同一自定义角色时，重新编辑不能覆盖另一侧已保存的改动', () => {
  const entrance = validateCharacter({ ...builtInCharacters[2], id: 'custom-rabbit', action: 35 });
  const saved = validateCharacter(JSON.parse(JSON.stringify(entrance)));
  assert.equal(updatedProfile(entrance, [saved]), undefined);
  assert.equal(updatedProfile(entrance, [builtInCharacters[3]]), undefined);
  for (const changes of [
    { name: '新名字' },
    { action: 33 },
    { color: '#65aa73' },
    { voiceId: 'fm' },
    { choices: wearSet(sets.at(-1)) },
  ]) {
    const right = validateCharacter({ ...saved, ...changes });
    assert.deepEqual(updatedProfile(entrance, [right]), right);
    assert.equal(updatedProfile(right, [right]), undefined);
  }
});

test('所有出场动作与穿搭经角色包往返后可恢复，换人时同步或解除双人动作', () => {
  for (const slot of [0, 1]) {
    const state = { sync: false, paused: true, moves: [1, 1], phase: [0.8, 0.8] };
    for (const action of names.keys()) {
      const choices = wearSet(sets[action % sets.length]);
      choices[1][1] = action % palette.length;
      const pack = validateCharacter(
        JSON.parse(
          JSON.stringify({ ...builtInCharacters[2], id: 'custom-rabbit', action, choices }),
        ),
      );
      assert.deepEqual(pack.choices, choices);
      const other = 1 - slot;
      enterAction(state, slot, pack.action);
      assert.equal(state.moves[slot], action);
      assert.equal(state.paused, true);
      assert.equal(state.refit, true);
      if (pairMoves.has(action)) {
        assert.equal(state.sync, true);
        assert.deepEqual(state.moves, [action, action]);
        assert.deepEqual(state.phase, [0, 0]);
        enterAction(state, slot, 1);
        assert.equal(state.sync, false);
        assert.equal(state.moves[other], 0);
        state.moves[other] = 1;
        state.phase[other] = 0.8;
      } else {
        assert.equal(state.moves[other], 1);
        assert.equal(state.phase[other], 0.8);
      }
    }
  }
});

test('中国风套装沿用旧编号，三类单品可混搭换色并通过角色包往返', () => {
  const old = [[21, 11], [20, 5], [19, 5]];
  const reload = (choices) =>
    validateCharacter(JSON.parse(JSON.stringify({ ...builtInCharacters[0], choices }))).choices;
  assert.deepEqual(reload(old), old);
  assert.equal(sets[15].name, '摇滚歌手');
  assert.equal(labels[1][24], '莲花冠');
  assert.deepEqual(labels.map((row) => row[25]), ['祥云羊绒袄', '卷角小羊帽', '金铃长命锁']);
  assert.deepEqual(labels.map((row) => row[26]), ['红梅羊绒袄裙', '梅花羊角发箍', '梅花璎珞']);
  assert.deepEqual(wearSet(sets[19]), [[25, 9], [25, 9], [25, 5]]);
  assert.deepEqual(wearSet(sets[20]), [[26, 5], [26, 5], [26, 0]]);
  const preview = setArt(true, 25, palette[1], undefined, palette[5]);
  assert.ok(preview.includes(palette[1]) && preview.includes(palette[5]));
  const actors = [testBear(0), testBear(1)];
  for (const [offset, name] of ['梅雪迎春', '青玉祥云', '锦鲤纳福', '瑞羊送福', '绒羊报春'].entries()) {
    const set = sets[offset + 16];
    assert.equal(set.name, name);
    assert.deepEqual(set.items, Array(3).fill(offset + 22));
    assert.equal(currentSet(reload(wearSet(set))), offset + 16);
    const mix = labels.map((_, k) => [22 + ((k + offset) % 5), k + offset]);
    assert.deepEqual(reload(mix), mix);
    for (const b of actors) {
      wardrobe(b, b.index ? mix : wearSet(set));
      assert.equal(b.holdsProp, false);
      pose(b, 7, 1, 1, 0, 0, true, true);
      fitWardrobe(b);
      b.root.updateMatrixWorld();
      assert.ok(!new Box3().setFromObject(b.extras).isEmpty());
    }
    const bad = structuredClone(mix);
    const category = offset % labels.length;
    bad[category][0] = labels[category].length;
    assert.throws(() => reload(bad));
  }
});
