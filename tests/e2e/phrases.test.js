import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chromium } from 'playwright-core';

const root = new URL('../../assets/一二布布语录/', import.meta.url);
const data = async name => JSON.parse(await readFile(new URL(name, root), 'utf8'));

test('断网素材页分开试听小布一二、原片和其他抖音对白，视频可按场景找对白，短剧不自动联网', async t => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 360, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  const { clips, supplement, reference } = await data('素材清单.json');
  const { local, online } = await data('视频清单.json');
  const rows = page.locator('.record');
  await page.goto(new URL('index.html', root).href);
  assert.deepEqual(await rows.evaluateAll(els => els.map(el => el.dataset.id)),
    supplement.map(item => item.id));
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.click('#save');
  await page.selectOption('#usage', '音效');
  assert.equal(await rows.count(), supplement.filter(row => row.usage === '音效').length);
  assert.ok(await page.isDisabled('#copyList'));
  await page.click('#save');
  await page.click('a[href="#saved"]');
  await page.waitForFunction(() => document.querySelector('#kind').value === 'saved');
  await page.reload();
  assert.equal(await rows.count(), 2);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.copied = value; } } });
  });
  await page.click('#copyList');
  assert.equal(await page.evaluate(() => window.copied), '布布：不怕，不怕。');
  await page.click('#save');
  await page.click('#save');
  assert.equal(await rows.count(), 0);
  assert.ok(await page.isHidden('#player'));
  await page.click('#clear');
  assert.equal(await page.inputValue('#kind'), 'fresh');
  await page.click('#listen');
  await page.waitForFunction(() => !document.querySelector('audio').paused);
  await page.click('a[href="#reference"]');
  await page.waitForSelector('#playScene');
  assert.equal(await rows.count(), 4);
  assert.ok(await page.locator('audio').evaluate(el => el.paused));
  await page.click('#playScene');
  assert.match(await page.textContent('#audition'), /两轮/);
  await page.selectOption('#kind', 'matches');
  assert.equal(await page.textContent('#audition'), '');
  assert.equal(await rows.count(), 12);
  await page.click('#compare');
  await page.waitForFunction(() => !document.querySelector('audio').paused);
  for (const hash of ['new', 'P25', 'Q09', 'R01', 'github']) {
    await page.goto(new URL('index.html#' + hash, root).href);
    await page.waitForFunction(val => document.querySelector('#query').value === val, '已下架');
    assert.equal(await rows.count(), 0);
    assert.ok(await page.isVisible('#removed'));
    assert.equal(await page.getAttribute('audio', 'src'), null);
  }
  await page.click('#clear');
  await page.fill('#query', 'N07 一二');
  assert.equal(await rows.count(), 1);
  assert.match(await page.textContent('#detail'), /N08/);
  await page.selectOption('#kind', 'all');
  assert.equal(await rows.count(), clips.length + supplement.length + reference.clips.length);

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
  for (const id of ['N01', 'N12', 'D01', 'P61', 'P100', 'P180']) {
    await page.goto(new URL('index.html#' + id, root).href);
    await page.waitForSelector('[data-id="' + id + '"][aria-current="true"]');
    assert.equal(await rows.count(), 1);
    assert.equal(await page.getAttribute('#download', 'href'), [...clips, ...supplement, ...reference.clips].find(row => row.id === id).wav);
  }

  await page.click('[href="videos.html"]');
  await page.waitForSelector('video');
  assert.equal(await page.locator('video').count(), local.length);
  const item = local.find(row => row.suggestion === 'N01');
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
