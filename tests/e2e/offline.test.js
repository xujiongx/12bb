import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import test from 'node:test';
import { chromium } from 'playwright-core';

test('offline Chrome build', async (t) => {
  // Simulate a clean clone with no model. Don't replace the user's dist or copy 255 MiB.
  const outDir = await mkdtemp(join(tmpdir(), '12bb-test-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  await build({ logLevel: 'warn', build: { outDir, emptyOutDir: false, copyPublicDir: false } });
  assert.deepEqual(await readdir(outDir), ['index.html']);
  const home = pathToFileURL(join(outDir, 'index.html')).href;
  const html = await readFile(new URL(home), 'utf8');
  const license = await readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8');
  assert.ok(html.includes(license.trim()));
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  });
  t.after(() => browser.close());

  async function scenario(name, section, exercise, options = {}) {
    await t.test(name, async (t) => {
      const p = await browser.newPage({ offline: true, reducedMotion: 'reduce', ...options });
      t.after(() => p.close());
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      p.on('request', (r) => {
        if (/^https?:/.test(r.url()) || r.url().includes('/zipvoice/')) errors.push(r.url());
      });
      await p.goto(home);
      await visiblePage(p, 'home');
      assert.equal(await p.locator('link[rel=stylesheet]').count(), 0);
      assert.equal(await p.locator('#stage, #rows').count(), 0);
      assert.equal(
        await p
          .locator('#home-page img')
          .evaluateAll((images) =>
            images.every((image) => image.complete && image.naturalWidth > 0),
          ),
        true,
      );
      const link = p.locator('#home-page a[href="#' + section + '"]');
      if (options.hasTouch) await link.tap();
      else await link.click();
      await visiblePage(p, section);
      await exercise(p);
      assert.deepEqual(errors, []);
    });
  }

  await scenario('dress both bears, capture a photo and visit the studio', 'wardrobe', wardrobe);
  await scenario('play both references and export the demo', 'studio', playback);
  await scenario('touch editing, presets and saved draft', 'studio', editing, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
});

async function visiblePage(p, section) {
  await p.locator('#' + section + '-page:not([hidden])').waitFor({ state: 'attached' });
  const active = p.locator(':is(#home-page, #wardrobe-page, #studio-page):not([hidden])');
  assert.equal(await active.count(), 1);
}

async function wardrobe(p) {
  await p.waitForFunction(() => !!window.workspace);
  assert.equal(await p.evaluate(() => window.workspace.stage.bears.length), 2);
  const outfits = () =>
    p.evaluate(() => window.workspace.state.choices.map((items) => items[0][0]));
  const before = await outfits();
  await p.getByRole('button', { name: '晚安云朵' }).click();
  await p.click('#bubu');
  await p.getByRole('button', { name: '面包师' }).click();
  const after = await outfits();
  assert.notEqual(after[0], before[0]);
  assert.notEqual(after[1], before[1]);
  await p.click('#capture');
  await p.locator('#photo[open] #result').evaluate((image) => image.decode());
  assert.match(await p.getAttribute('#save', 'href'), /^data:image\/png;base64,iVBOR/);
  await p.click('#retake');
  await p.click('#studio-link');
  await visiblePage(p, 'studio');
  const line = p.locator('#rows textarea').first();
  await line.fill('布布，你的新衣服真可爱！');
  await p.click('#wardrobe');
  await visiblePage(p, 'wardrobe');
  assert.deepEqual(await outfits(), after);
  await p.click('#wardrobe-page a[href="#home"]');
  await visiblePage(p, 'home');
  await p.click('#home-page a[href="#studio"]');
  await visiblePage(p, 'studio');
  assert.equal(await line.inputValue(), '布布，你的新衣服真可爱！');
  await p.goBack();
  await visiblePage(p, 'home');
  await p.goForward();
  await visiblePage(p, 'studio');
  assert.equal(await line.inputValue(), '布布，你的新衣服真可爱！');
}

async function playback(p) {
  for (const [who, duration] of [
    ['yier', 7.3],
    ['bubu', 7],
  ]) {
    await p.click('.ref[data-speaker="' + who + '"]');
    await p.waitForFunction(() => Number(document.querySelector('#seek').value) > 0);
    assert.equal(Number(await p.getAttribute('#seek', 'max')), duration);
    assert.ok(await p.isVisible('#bear-' + who + '.speaking'));
  }
  // Rapid seeks retire multiple sources. An older onended must not reset playback.
  await p.locator('#seek').evaluate((slider) => {
    for (const time of [1.2, 2.4, 0.9, 1.5]) {
      slider.value = String(time);
      slider.dispatchEvent(new Event('input'));
    }
  });
  await p.waitForFunction(() => Number(document.querySelector('#seek').value) > 1.55);
  assert.ok(await p.isVisible('#bear-bubu.speaking'));
  await p.click('#studio-play');
  assert.equal(await p.getAttribute('#studio-play', 'aria-label'), '播放');
  await p.click('#studio-play');
  await p.waitForFunction(() => Number(document.querySelector('#seek').value) > 1.7);
  assert.equal(await p.textContent('#track-title'), '原声试听');
  await p.click('#studio-save'); // Return from the reference to the two-line demo.
  assert.equal(await p.textContent('#badge'), '示例');
  const seconds = Number(await p.getAttribute('#seek', 'max'));
  const download = p.waitForEvent('download');
  await p.click('#studio-save');
  const file = await download;
  assert.match(file.suggestedFilename(), /[.]wav$/);
  const wav = await readFile(await file.path());
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.length - 44, Math.round(seconds * 24000) * 2);
  assert.ok(wav.subarray(44).some((byte) => byte !== 0));

  // Updating only the gap reuses both bundled lines, even without an installed model.
  await p.press('#gap', 'ArrowRight');
  await p.click('#generate');
  await p.locator('#rows .reading').waitFor();
  assert.equal(await p.textContent('#badge'), '已生成');
  const updated = Number(await p.getAttribute('#seek', 'max'));
  assert.equal(Math.round((updated - seconds) * 24000), 2400);
  await p.click('#studio-page .back-home');
  await visiblePage(p, 'home');
  assert.equal(await p.locator('#room.playing').count(), 0);
  await p.click('#home-page a[href="#studio"]');
  await visiblePage(p, 'studio');
  assert.equal(await p.textContent('#badge'), '已生成');
  assert.equal(Number(await p.getAttribute('#seek', 'max')), updated);
}

async function editing(p) {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.tap('#examples');
  await p.locator('#choices button').filter({ hasText: '布布的晚安' }).tap();
  assert.equal(await p.inputValue('#rows select'), 'bubu');
  assert.ok(await p.isDisabled('#gap'));
  await p.tap('#undo');
  assert.equal(await p.locator('#rows textarea').count(), 2);
  await p.tap('#add');
  const speaker = p.locator('#rows select').last();
  const line = p.locator('#rows textarea').last();
  await speaker.selectOption('bubu');
  await line.fill('一二，明天见！');
  await p.reload();
  await visiblePage(p, 'studio');
  assert.equal(await p.locator('#rows textarea').count(), 3);
  assert.equal(await speaker.inputValue(), 'bubu');
  assert.equal(await line.inputValue(), '一二，明天见！');
}
