import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { unzipSync, strFromU8 } from 'fflate';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { decodeWav } from '../../src/audio/wav.js';

test('离线成品库保留最近十条，能回听、按历史快照分轨、删除及处理存储失败', async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), '12bb-history-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  await build({ logLevel: 'warn', build: { outDir, emptyOutDir: false, copyPublicDir: false } });
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({
    offline: true, reducedMotion: 'reduce', viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL(join(outDir, 'index.html')).href + '#studio');
  const open = () => page.click('#studio-history');
  const close = () => page.click('#studio-history-dialog .dismiss');
  const cards = page.locator('#studio-history-list article');
  const button = (name) => cards.first().locator('[data-history-action="' + name + '"]');
  const download = async (name) => {
    const [file] = await Promise.all([page.waitForEvent('download'), button(name).click()]);
    return readFile(await file.path());
  };
  await page.click('#generate');
  await page.locator('#rows .single').first().click();
  await open();
  await page.getByText(/暂无成品/).waitFor();
  assert.equal(await cards.count(), 0);
  await close();
  // Reusing one recorded row makes a custom whole script without loading model weights.
  await page.locator('#rows .remove').last().click();
  const line = await page.inputValue('#rows textarea');
  for (let i = 0; i < 11; i++) await page.click('#generate');
  await open();
  await cards.nth(9).waitFor();
  assert.equal(await cards.count(), 10);
  await close();
  await page.fill('#rows textarea', '改写后的台本');
  await page.reload();
  await open();
  await cards.nth(9).waitFor();
  assert.equal(await cards.count(), 10);
  assert.match(await cards.first().textContent(), /一二：/);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(await page.evaluate(() => {
      const dialog = document.querySelector('#studio-history-dialog');
      return dialog.scrollWidth <= dialog.clientWidth && document.documentElement.scrollWidth <= innerWidth;
    }));
  }
  await button('play').click();
  await page.waitForFunction(() => document.querySelector('#studio-history-list audio')?.currentTime > 0);
  // Reopen in the same task, before Chrome dispatches the previous visit's close event.
  await page.evaluate(async () => {
    const dialog = document.querySelector('#studio-history-dialog');
    const closed = new Promise((resolve) => dialog.addEventListener('close', () => resolve(), { once: true }));
    dialog.close();
    document.querySelector('#studio-history').click();
    await closed;
  });
  await cards.nth(9).waitFor();
  assert.equal(await cards.count(), 10);
  assert.equal(await page.textContent('#studio-history-status'), '');
  assert.equal(await page.locator('#studio-history-list audio').count(), 0);
  const wav = await download('wav');
  assert.ok(decodeWav(wav).length > 24000);
  const files = unzipSync(await download('zip'));
  const timeline = JSON.parse(strFromU8(files['timeline.json']));
  assert.equal(timeline.lines[0].text, line);
  assert.equal(timeline.speakers[0].name, '一二');
  assert.deepEqual(files['mix.wav'], new Uint8Array(wav));
  page.once('dialog', (dialog) => dialog.accept());
  await button('delete').click();
  await cards.nth(9).waitFor({ state: 'detached' });
  assert.equal(await cards.count(), 9);
  assert.equal(await page.locator('#studio-history-list audio').count(), 0);
  await close();
  assert.equal(await page.inputValue('#rows textarea'), '改写后的台本');
  await page.reload();
  await open();
  await cards.nth(8).waitFor();
  assert.equal(await cards.count(), 9);
  await close();
  await page.evaluate(() => {
    indexedDB.open = () => { throw new Error('storage disabled'); };
  });
  await page.fill('#rows textarea', line);
  await page.click('#generate');
  await page.getByText(/成品未存入本机/).waitFor();
  assert.ok(await page.isEnabled('#studio-save'));
  await open();
  await page.getByText(/暂时无法读取成品库/).waitFor();
  assert.deepEqual(errors, []);
});
