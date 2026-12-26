import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { decodeWav } from '../../src/audio/wav.js';

// Explicit opt-in: this test requires the real local model and takes tens of seconds.
test('断网合成双人台词，切页取消后重试，导出并重排停顿', async (t) => {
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

  async function render() {
    await page.click('#generate');
    await page.locator('#busy').waitFor({ state: 'hidden', timeout: 240000 });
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
  assert.deepEqual(errors, []);
});
