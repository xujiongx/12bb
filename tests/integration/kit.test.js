import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { buildKit } from '../../scripts/build-kit.js';
import { builtins } from '../../src/audio/registry.js';
import { decodeVoicePack, encodeVoicePack } from '../../src/audio/voice-pack.js';
import { rate } from '../../src/audio/wav.js';
import { builtInCharacters, validateCharacter } from '../../src/characters/profiles.js';
import { actionNames, pairMoves } from '../../src/characters/runtime.js';

const voice = await encodeVoicePack({
  type: '12bb-voice', version: 1, id: 'v-private-test', name: '试音松果',
  avatar: 'leaf', tags: ['试听'], transcript: '这是专用的打包测试录音。',
  effect: 'dry', speed: 1, pitch: 0,
}, Float32Array.from({ length: 2 * rate }, (_, i) => 0.2 * Math.sin(2 * Math.PI * 330 * i / rate)));
const actor = validateCharacter({
  ...builtInCharacters[2], id: 'private-actor', name: '林间邮差', voiceId: voice.id, action: 1,
});

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), '12bb-kit-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const assetsDir = join(root, 'assets');
  const outDir = join(root, 'kit');
  for (const name of ['voices', 'characters']) await mkdir(join(assetsDir, name), { recursive: true });
  return {
    outDir,
    build: (options) => buildKit({ assetsDir, outDir, ...options }),
    read: async (name) => JSON.parse(await readFile(join(outDir, name), 'utf8')),
    put: (file, data) => writeFile(join(assetsDir, file), typeof data === 'string' ? data : JSON.stringify(data)),
  };
}

async function checkDemo(browser, outDir, withAssets) {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (req) => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
  try {
    await page.goto(pathToFileURL(join(outDir, 'index.html')).href);
    await page.waitForSelector('#actor option[value="yier"]', { state: 'attached' });
    const options = (selector) => page.locator(selector + ' option')
      .evaluateAll((nodes) => Object.fromEntries(nodes.map((node) => [node.value, node.textContent])));
    assert.equal((await options('#actor'))[actor.id], withAssets ? actor.name : undefined);
    assert.equal((await options('#voice'))[voice.id], withAssets ? voice.name : undefined);
    await page.selectOption('#actor', 'sprout');
    assert.equal(await page.inputValue('#voice'), 'sprout');
    await page.locator('#audition').evaluate((button) => {
      button.click();
      button.click();
    });
    assert.equal(await page.getAttribute('#audition', 'aria-pressed'), 'false');
    await page.click('#audition');
    await page.waitForSelector('#audition[aria-pressed="true"]');
    assert.match(await page.textContent('#message'), /云/);
    await page.selectOption('#actor', 'yier');
    assert.equal(await page.getAttribute('#audition', 'aria-pressed'), 'false');
    assert.equal(await page.inputValue('#voice'), 'yier');
    assert.equal(await page.locator('#move option').count(), actionNames.length);
    assert.ok(await page.isHidden('#partner-row'));
    await page.selectOption('#look', '7');
    for (const move of pairMoves) {
      await page.selectOption('#move', String(move));
      assert.ok(await page.isVisible('#partner'));
      await page.selectOption('#partner', withAssets ? actor.id : 'cotton');
      assert.equal(await page.inputValue('#voice'), 'yier');
      assert.equal(await page.inputValue('#look'), '7');
    }
    await page.selectOption('#move', '1');
    assert.ok(await page.isHidden('#partner-row'));
    if (withAssets) {
      await page.selectOption('#actor', actor.id);
      assert.equal(await page.inputValue('#voice'), voice.id);
      assert.equal(await page.inputValue('#move'), String(actor.action));
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

test('选择性打包角色和音色，离线试映台联动，默认重建移除私有内容', async (t) => {
  const { put, read, build, outDir } = await fixture(t);
  await put('voices/sample.voice.json', voice);
  await put('characters/actor.character.json', actor);
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  t.after(() => browser.close());

  await build({ withAssets: true });
  const catalog = await read('catalog.json');
  assert.equal(catalog.voices.length, builtins.length + 1);
  assert.equal(catalog.characters.length, builtInCharacters.length + 1);
  assert.equal(catalog.voices.find((v) => v.id === voice.id)?.name, voice.name);
  assert.ok(!JSON.stringify(catalog).includes('wavBase64'));
  assert.deepEqual(validateCharacter(catalog.characters.find((c) => c.id === actor.id)), actor);
  const packs = await read('voice-packs.json');
  assert.deepEqual(Object.keys(packs), [voice.id]);
  const decoded = decodeVoicePack(packs[voice.id]);
  assert.deepEqual(decoded, decodeVoicePack(voice));
  await checkDemo(browser, outDir, true);

  // Keep private source files in place. The second build uses the same destination.
  await build();
  const plain = await read('catalog.json');
  assert.equal(plain.voices.length, builtins.length);
  assert.equal(plain.characters.length, builtInCharacters.length);
  assert.deepEqual(await read('voice-packs.json'), {});
  for (const file of await readdir(outDir, { recursive: true })) {
    if (!/\.(?:html|json|m?js)$/.test(file)) continue;
    const content = await readFile(join(outDir, file), 'utf8');
    for (const privateData of [actor.id, voice.id, voice.transcript, voice.wavBase64.slice(80, 208)]) {
      assert.ok(!content.includes(privateData), '默认构建残留私有数据 ' + file);
    }
  }
  await checkDemo(browser, outDir, false);
});

test('素材损坏、名称冲突和角色缺少关联声音均会指出来源文件', async (t) => {
  const { put, build } = await fixture(t);
  const check = async (file, data) => {
    await put(file, data);
    const name = file.split('/').at(-1);
    await assert.rejects(build({ withAssets: true }), (error) => {
      assert.ok(error.message.includes(name), '错误中应包含 ' + name + '，实际为 ' + error.message);
      return true;
    });
  };
  const sample = 'voices/sample.voice.json';
  await check(sample, '{bad-json');
  await check(sample, { ...voice, wavBase64: 'AAAA' });
  await check(sample, { ...voice, name: builtins[0].name });
  await put(sample, voice);
  const character = 'characters/actor.character.json';
  await check(character, { ...actor, color: 'invalid' });
  await check(character, { ...actor, name: builtInCharacters[0].name });
  await check(character, { ...actor, voiceId: 'v-missing' });
});
