import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright-core';

const root = new URL('../../assets/一二布布语录/', import.meta.url);
const data = async name => JSON.parse(await readFile(new URL(name, root), 'utf8'));

test('断网素材页默认只听公开剪辑，视频可按场景找对白，短剧不自动联网', async t => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 360, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  const { clips } = await data('素材清单.json');
  const { local, online } = await data('视频清单.json');
  const rows = page.locator('.record');
  await page.goto(new URL('index.html', root).href);
  assert.deepEqual(await rows.evaluateAll(els => els.map(el => el.dataset.id)),
    clips.filter(item => item.kind === '公开剪辑').map(item => item.id));
  await page.goto(new URL('index.html#new', root).href);
  await page.waitForFunction(() => document.querySelector('#kind').value === 'new');
  assert.equal(await rows.count(), 36);
  await page.fill('#query', 'P25 布布');
  assert.equal(await rows.count(), 1);
  await page.selectOption('#kind', '合成试配');
  await page.click('#clear');
  assert.equal(await page.inputValue('#kind'), '公开剪辑');

  const douyin = clips.filter(row => row.platform === '抖音');
  await page.click('a[href="#douyin"]');
  await page.waitForSelector('#story');
  assert.deepEqual(await rows.evaluateAll(els => els.map(el => el.dataset.id)), douyin.map(row => row.id));
  await page.selectOption('#story', '买早餐');
  await page.click('[data-role="布布"]');
  assert.deepEqual(await rows.evaluateAll(els => els.map(el => el.dataset.id)),
    douyin.filter(row => row.story === '买早餐' && row.role === '布布').map(row => row.id));
  await page.fill('#query', '刷牙');
  assert.equal(await rows.count(), 1);
  assert.equal(await page.getAttribute('#source', 'href'), douyin.find(row => row.id === 'P68').url);
  await page.click('a[href="#douyin"]');
  assert.equal(await rows.count(), douyin.length);
  for (const id of ['P10', 'P100', 'P18', 'P180']) {
    await page.goto(new URL('index.html#' + id, root).href);
    await page.waitForSelector('[data-id="' + id + '"][aria-current="true"]');
    assert.equal(await rows.count(), 1);
    assert.equal(await page.getAttribute('#download', 'href'), clips.find(row => row.id === id).wav);
  }

  await page.click('[href="videos.html"]');
  await page.waitForSelector('video');
  assert.equal(await page.locator('video').count(), local.length);
  const item = local[0];
  await page.selectOption('#scene', item.scene);
  await page.fill('#query', item.id);
  assert.equal(await page.locator('video').count(), 1);
  await page.waitForFunction(() => document.querySelector('video').readyState >= 1);
  const duration = await page.locator('video').evaluate(video => video.duration);
  assert.ok(Math.abs(duration - item.seconds) < 0.025);
  const audio = await page.locator('.pair a').getAttribute('href');
  await page.click('[data-tab="online"]');
  assert.equal(await page.locator('video').count(), 0);
  assert.deepEqual(await page.locator('article a').evaluateAll(els => els.map(a => a.href)),
    online.map(row => row.url));
  await page.goto(new URL(audio, root).href);
  assert.equal(await page.textContent('#phrase'), item.line);
  assert.equal(await rows.count(), 1);
  assert.deepEqual(errors, []);
});
