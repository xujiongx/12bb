import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { decodeWav, rate } from '../../src/audio/wav.js';
import { checkVoice } from '../../scripts/check-voices.js';

// Explicit opt-in: this test requires the real local model and can take several minutes.
test('断网合成双人台词，切页取消后重试，重排停顿及重配快速短句后导出', async (t) => {
  const home = new URL('../../dist/index.html', import.meta.url);
  await access(new URL('zipvoice/runtime/loader.js', home)).catch(() => {
    assert.fail('请先运行 pnpm model:setup');
  });
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true });
  const errors = [],
    parts = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
    if (r.url().includes('/zipvoice/runtime/')) parts.push(r.url());
  });
  await page.goto(home.href + '#studio');
  await page.click('#import-script');
  await page.fill('#script-text', '一二：布布，今天一起去看星星吧！\n布布：好呀，一二，我带了小蛋糕！');
  await page.click('#replace-script');
  assert.equal(parts.length, 0);
  await page.click('#generate');
  await page.waitForSelector('#busy');
  assert.ok(await page.isDisabled('#import-script'));
  await page.click('#studio-page .back-home');
  await page.click('#home-page [href="#studio"]');
  assert.equal(await page.textContent('#badge'), '待生成');
  assert.ok(await page.isDisabled('#studio-play'));
  assert.ok(await page.isDisabled('#studio-save'));

  const waitForRender = () => page.locator('#busy').waitFor({ state: 'hidden', timeout: 360000 });
  async function render() {
    await page.click('#generate');
    await waitForRender();
    assert.equal(
      await page.textContent('#badge'),
      '已生成',
      await page.textContent('#studio-notice'),
    );
    const download = page.waitForEvent('download');
    await page.click('#studio-save');
    return decodeWav(await readFile(await (await download).path()));
  }
  const first = await render();
  assert.ok(parts.length > 1 && first.length > 24000 && first.some((x) => x > 0.01));
  const rms = Math.sqrt(first.reduce((sum, x) => sum + x * x, 0) / first.length);
  assert.ok(rms > 0.1 && rms < 0.26, '合成音量异常，RMS = ' + rms);
  assert.ok(first.every((x) => Math.abs(x) <= 0.891), '导出后应保留约 1 dB 峰值余量');
  const count = parts.length;
  await page.press('#gap', 'ArrowRight');
  const longer = await render();
  assert.equal(longer.length - first.length, 2400);
  assert.deepEqual(first.slice(-24000), longer.slice(-24000));
  assert.equal(parts.length, count);

  // Two identical lines share the first take. This gives exact row boundaries
  // for the comparison even if the new take has a different duration.
  await page.click('#import-script');
  await page.fill('#script-text', '一二：等一下\n一二：等一下');
  await page.click('#replace-script');
  await page.press('#speed', 'End');
  assert.equal(await page.inputValue('#speed'), '1.2');
  const gap = Math.round(Number(await page.inputValue('#gap')) * rate);
  const fast = await render();
  const length = (fast.length - gap) / 2;
  assert.ok(Number.isInteger(length) && length > 0);
  const original = fast.slice(0, length);
  assert.ok(original.some((x) => Math.abs(x) > 0.01));
  assert.deepEqual(fast.slice(-length), original);
  await page.click('#rows .line:first-child .retake');
  await waitForRender();
  // After the preview ends, the old mix must no longer be downloadable.
  await page.waitForSelector('#studio-save:disabled');
  const mixed = await render();
  const replacement = mixed.slice(0, mixed.length - length - gap);
  assert.ok(replacement.some((x) => Math.abs(x) > 0.01));
  assert.notDeepEqual(replacement, original);
  assert.deepEqual(mixed.slice(-length), original);

  // A new line must go through the model using the selected guest, even
  // after the earlier bear prompts and the faster setting were cached.
  await page.click('#import-script');
  await page.fill('#script-text', '泊泊：扶稳了，咱们出发吧！');
  await page.click('#replace-script');
  await page.locator('#speed').evaluate((el) => {
    el.value = '1';
    el.dispatchEvent(new Event('input'));
  });
  assert.ok(await page.isVisible('[data-guest="bobo"]'));
  const guest = checkVoice(await render());
  t.diagnostic(JSON.stringify(guest));
  assert.equal(guest.status, 'pass');
  assert.ok(guest.durationMs > 1000 && guest.peakDb <= -0.95);
  assert.deepEqual(errors, []);
});
