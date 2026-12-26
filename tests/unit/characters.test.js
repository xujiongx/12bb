import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three';
import {
  createCharacter,
  builtInCharacters,
  characterTemplates,
  validateCharacter,
  actionNames,
  pairMoves,
  sets,
  wearSet,
  classicLook,
  palette,
} from '../../src/characters/runtime.js';
import { characterPortrait } from '../../src/features/wardrobe/portraits.js';

const original = builtInCharacters[0];
test('角色包使用稳定 ID、复制配置并拒绝无效输入', () => {
  const profile = {
    ...original,
    id: 'demo',
    voiceId: 'v-45b',
    color: '#DDAAFF',
    name: '  兔兔  ',
    ignored: 'extra',
  };
  const clean = validateCharacter(profile);
  assert.equal(clean.name, '兔兔');
  assert.equal(clean.color, '#ddaaff');
  assert.equal(clean.voiceId, 'v-45b');
  assert.ok(!('ignored' in clean));
  clean.choices[0][0] = -1;
  assert.ok(original.choices[0][0] >= 0);
  for (const bad of [
    { version: '1' },
    { type: 'voice' },
    { id: 'a_1' },
    { template: '__proto__' },
    { template: ['cat'] },
    { voiceId: false },
    { color: 'blue' },
    { color: '#00"/>' },
    { name: '<input>' },
    { name: 'a\\b' },
    { name: '   ' },
    { action: -1 },
    { action: actionNames.length },
    { choices: [0, 0, 0] },
    { choices: [] },
    {
      choices: [
        [0, 0],
        [0, palette.length],
        [0, 0],
      ],
    },
    {
      choices: [
        [0, 0],
        [0, 0],
        [-1, 1],
      ],
    },
  ])
    assert.throws(() => validateCharacter({ ...profile, ...bad }));
});

test('每种角色可在独立 Three 场景换装和动作采样，释放时不破坏其他实例', () => {
  const scene = new Group();
  const templates = new Set();
  const names = { rabbit: '兔耳', cat: '三角耳', puppy: '垂耳', fawn: '鹿角' };
  for (const profile of builtInCharacters) {
    const snapshot = JSON.stringify(profile);
    const avatar = characterPortrait(profile);
    assert.ok(avatar.startsWith('<svg ') && avatar.endsWith('</svg>'));
    assert.doesNotMatch(avatar, /undefined|NaN/);
    templates.add(profile.template);
    const character = createCharacter(JSON.parse(snapshot));
    const { root } = character;
    assert.ok(root.isGroup);
    assert.equal(root.name, profile.name);
    if (names[profile.template]) assert.ok(root.getObjectByName(names[profile.template]));
    scene.add(root);
    root.position.set(1, 2, 3);
    character.wear(wearSet(sets.at(-1)));
    for (const id of actionNames.keys()) {
      character.pose(0.44, id, 0.5);
      scene.updateMatrixWorld();
      root.traverse((mesh) => assert.ok(mesh.matrixWorld.elements.every(Number.isFinite)));
    }
    assert.deepEqual(root.position.toArray(), [1, 2, 3]);
    assert.ok(root.getObjectByName('头饰').children.length);
    assert.throws(() => character.wear([]));
    assert.throws(() => character.pose(0.5, -1));
    assert.throws(() => character.pose(NaN));
    character.wear(classicLook());
    assert.equal(root.getObjectByName('头饰').children.length, 0);
    character.dispose();
    character.dispose();
    assert.throws(() => character.pose(1));
    assert.equal(scene.children.length, 0);
    assert.equal(JSON.stringify(profile), snapshot);
  }
  assert.deepEqual(templates, new Set(Object.keys(characterTemplates)));
});

test('舞台槽位与身份分开，同一角色可以在左右两侧互相配合', () => {
  const profile = builtInCharacters[2];
  const actors = [0, 1].map((slot) => createCharacter(profile, { slot, paired: true }));
  for (const action of pairMoves) {
    actors.forEach((actor) => actor.pose(0.81, action, Math.PI / 2));
    const [left, right] = actors.map((a) => a.root.children[0]);
    assert.notEqual(left.userData.actor, right.userData.actor);
    assert.equal(left.userData.characterId, right.userData.characterId);
    assert.ok(Math.abs(left.position.z + right.position.z) < 0.001);
    assert.ok(Math.abs(left.position.z - right.position.z) > 2);
  }
  actors[0].dispose();
  actors[1].pose(1.1);
  actors[1].dispose();
});
