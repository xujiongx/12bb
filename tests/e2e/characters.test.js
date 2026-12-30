import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { createCharacter, validateCharacter, sets, wearSet } from '../../src/characters/runtime.js';

test('离线角色库可换人、编辑、保存、迁移、删除并在独立场景复用', async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), '12bb-characters-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  await build({ logLevel: 'warn', build: { outDir, emptyOutDir: false, copyPublicDir: false } });
  const home = pathToFileURL(join(outDir, 'index.html')).href + '#wardrobe';
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  });
  t.after(() => browser.close());
  const errors = [];
  async function open(width) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      offline: true,
      reducedMotion: 'reduce',
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await page.goto(home);
    await page.waitForFunction(() => !!window.workspace);
    const library = await page.locator('#open-characters').boundingBox();
    const shuffle = await page.locator('#shuffle').boundingBox();
    const heading = await page.locator('#panel .panel-heading').boundingBox();
    assert.equal(library.y, shuffle.y);
    assert.equal(library.height, shuffle.height);
    assert.equal(Math.round(shuffle.x - library.x - library.width), 8);
    assert.ok(Math.abs(shuffle.x + shuffle.width - heading.x - heading.width) < 1);
    return page;
  }
  const p = await open(1300);
  const actors = (page) =>
    page.evaluate(() => window.workspace.stage.bears.map((b) => b.root.name));
  const name = '松果兔';
  await p.click('#open-characters');
  const states = await p.evaluate(async () => {
    const dialog = document.querySelector('#characters');
    const listen = document.querySelector('#character-listen');
    const playing = () => listen.getAttribute('aria-pressed');
    listen.click();
    listen.click(); // Cancel the first request while resolveVoice is pending.
    await Promise.resolve();
    const cancelled = playing();
    listen.click();
    await Promise.resolve();
    const closed = new Promise((resolve) => dialog.addEventListener('close', resolve, { once: true }));
    document.querySelector('#character-close').click();
    const stopped = playing();
    document.querySelector('#open-characters').click();
    listen.click();
    await closed;
    return [cancelled, stopped, playing()];
  });
  assert.deepEqual(states, ['false', 'false', 'true']);
  for (const id of ['yoyo', 'bobo', 'sprout']) {
    await p.click('[data-character="' + id + '"]');
    assert.equal(await p.inputValue('#character-voice'), id);
    assert.equal(await p.getAttribute('#character-listen', 'aria-pressed'), 'false');
    await p.click('#character-listen');
    await p.waitForSelector('#character-listen[aria-pressed="true"]');
  }
  await p.fill('#character-search', '长耳兔');
  await p.click('[data-character="cotton"]');
  assert.ok(await p.isDisabled('#character-template'));
  await p.click('#character-new');
  await p.fill('#character-name', '布布');
  await p.click('#character-apply');
  assert.match(await p.textContent('#character-hint'), /已有这个名字/);
  await p.fill('#character-name', name);
  await p.fill('#character-color', '#f8d09a');
  await p.selectOption('#character-voice', '');
  assert.ok(await p.isDisabled('#character-listen'));
  await p.selectOption('#character-voice', 'fm');
  assert.ok(await p.isEnabled('#character-listen'));
  await p.selectOption('#character-action', '1');
  await p.click('#character-apply');
  assert.deepEqual(await actors(p), [name, '布布']);
  await p.getByRole('button', { name: sets.at(-1).name }).click();
  await p.click('#open-characters');
  await p.click('#character-apply');
  await p.reload();
  await p.click('#open-characters');
  await p.getByRole('button', { name, exact: true }).click();
  const download = p.waitForEvent('download');
  await p.click('#character-export');
  const path = await (await download).path();
  const pack = validateCharacter(JSON.parse(await readFile(path, 'utf8')));
  assert.deepEqual(pack.choices, wearSet(sets.at(-1)));
  assert.equal(pack.color, '#f8d09a');
  assert.equal(pack.template, 'rabbit');
  assert.equal(pack.voiceId, 'fm');
  assert.equal(pack.action, 1);
  const actor = createCharacter(pack);
  actor.pose(0.2);
  assert.equal(actor.root.name, name);
  actor.dispose();

  // A second isolated browser context has no access to the first one's storage.
  const phone = await open(390);
  await phone.click('#bubu');
  await phone.click('#open-characters');
  const file = phone.locator('#character-file');
  await file.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{'),
  });
  await phone.locator('#character-hint.warning').waitFor();
  assert.deepEqual(await actors(phone), ['一二', '布布']);
  await file.setInputFiles(path);
  await phone.waitForFunction(
    (name) => document.querySelector('#character-name').value === name,
    name,
  );
  await phone.click('#character-apply');
  assert.deepEqual(await actors(phone), ['一二', name]);
  await phone.click('#open-characters');
  assert.ok(
    await phone.locator('#characters').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  await file.setInputFiles(path);
  await phone.waitForFunction(() =>
    document.querySelector('#character-name').value.endsWith('副本'),
  );
  await phone.click('#character-apply');
  await phone.click('#open-characters');
  phone.once('dialog', (dialog) => dialog.accept());
  await phone.click('#character-delete');
  await phone.getByText('已删除本机角色。').waitFor();
  assert.deepEqual(await actors(phone), ['一二', '布布']);
  assert.equal(await phone.locator('[data-character="' + pack.id + '"]').count(), 1);
  await phone.click('#character-listen');
  await phone.waitForSelector('#character-listen[aria-pressed="true"]');
  await phone.evaluate(() => { location.hash = '#home'; });
  await phone.waitForSelector('#home-page');
  assert.equal(await phone.getAttribute('#character-listen', 'aria-pressed'), 'false');
  assert.deepEqual(errors, []);
});
