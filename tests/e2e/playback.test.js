import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { builtins } from '../../src/audio/registry.js';

let browser, outDir;
test.before(async () => {
  outDir = await mkdtemp(join(tmpdir(), '12bb-playback-'));
  await build({ logLevel: 'warn', build: { outDir, emptyOutDir: false, copyPublicDir: false } });
  browser = await chromium.launch({ channel: 'chrome' });
});
test.after(async () => {
  await browser?.close();
  if (outDir) await rm(outDir, { recursive: true, force: true });
});

test('断网连续切换声音，旧回调不会截断新声，切页后不再发声', async (t) => {
  const page = await browser.newPage({ offline: true });
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pathToFileURL(join(outDir, 'index.html')).href + '#voices');
  await page.waitForSelector('.v-listen');
  await page.evaluate(() => {
    window.clips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const entry = { source: this, start: args[0], ended: false };
      window.clips.push(entry);
      this.addEventListener('ended', () => { entry.ended = this.context.currentTime; });
      return start.apply(this, args);
    };
  });
  // Stop before the first async reference read resolves. No late start.
  await page.locator('[data-voice="bubu"] .v-listen').evaluate((button) => {
    button.click();
    button.click();
  });
  assert.equal(await page.evaluate(() => window.clips.length), 0);
  await page.click('[data-voice="yier"] .v-listen');
  await page.waitForFunction(() => window.clips[0]?.source.context.currentTime > 0.04);
  const active = await page.evaluate(async (voices) => {
    const buttons = voices.map((id) => document.querySelector('[data-voice="' + id + '"] .v-listen'));
    for (let i = 1; i <= 32; i++) {
      buttons[i % buttons.length].click();
      if (i % 4 === 0) await new Promise(requestAnimationFrame);
      else await Promise.resolve();
    }
    return voices[32 % buttons.length];
  }, builtins.map(({ id }) => id));
  await page.waitForFunction(() => window.clips.slice(0, -1).every((clip) => clip.ended));
  const counts = await page.evaluate(() => ({
    starts: window.clips.length,
    live: window.clips.filter((clip) => !clip.ended).length,
    contexts: new Set(window.clips.map(({ source }) => source.context)).size,
    buffers: new Set(window.clips.map(({ source }) => source.buffer)).size,
    cards: Array.from(document.querySelectorAll('#voice-cards .playing'), (el) => el.dataset.voice),
  }));
  assert.equal(counts.starts, 33);
  assert.equal(counts.live, 1);
  assert.equal(counts.contexts, 1);
  assert.equal(counts.buffers, builtins.length);
  assert.deepEqual(counts.cards, [active]);
  await page.waitForFunction(() => window.clips.at(-1).ended !== false);
  const last = await page.evaluate(() => {
    const { source, start, ended } = window.clips.at(-1);
    return {
      duration: source.buffer.duration,
      elapsed: ended - start,
      stats: source.context.playbackStats?.toJSON(),
    };
  });
  // Device underruns also reflect the load on the host. Keep them as diagnostics
  // and check the Web Audio clock separately for unexpected early completion.
  t.diagnostic(JSON.stringify({ ...counts, ...last }));
  assert.ok(last.elapsed >= last.duration - 0.01);
  assert.equal(await page.locator('#voice-cards .playing').count(), 0);
  await page.click('[data-voice="yier"] .v-listen');
  await page.waitForSelector('#voice-cards .playing');
  await page.click('#voices-page [href="#studio"]');
  await page.waitForFunction(() => window.clips.every((clip) => clip.ended));
  assert.equal(await page.locator('#voice-cards .playing').count(), 0);
  assert.deepEqual(errors, []);
});

test('实测淡入中断、连续换声和自然收尾的输出波形，无削波、跳变或意外空白', async (t) => {
  const page = await browser.newPage({ offline: true });
  t.after(() => page.close());
  await page.goto(pathToFileURL(join(outDir, 'index.html')).href + '#voices');
  await page.waitForSelector('.v-listen');
  const report = await page.evaluate(async () => {
    // Render real GainNodes at known sample boundaries. Inject constant input
    // just before the buffer copy so every jump or gap belongs to the player.
    const rate = 24000;
    const ctx = new OfflineAudioContext(1, 8 * rate, rate);
    const resume = ctx.resume.bind(ctx);
    ctx.resume = () => Promise.resolve();
    window.AudioContext = class { constructor() { return ctx; } };
    const create = ctx.createBuffer.bind(ctx);
    let sign = 1;
    ctx.createBuffer = (...args) => {
      const buffer = create(...args);
      buffer.copyToChannel = (data) => {
        data.fill(1.3 * sign);
        buffer.getChannelData(0).set(data);
        sign *= -1;
      };
      return buffer;
    };
    const click = async (id) => {
      document.querySelector('[data-voice="' + id + '"] .v-listen').click();
      await Promise.resolve();
    };
    await click('yier');
    const attack = ctx.suspend(128 / rate);
    const sustain = ctx.suspend(2048 / rate);
    const out = ctx.startRendering();
    await attack;
    await click('bubu');
    await resume();
    await sustain;
    await click('yier');
    await resume();
    const x = (await out).getChannelData(0);
    let peak = 0, jump = 0, silence = 0, gap = 0, last = 0;
    for (let i = 0; i < x.length; i++) {
      peak = Math.max(peak, Math.abs(x[i]));
      jump = Math.max(jump, Math.abs(x[i] - (x[i - 1] || 0)));
      if (Math.abs(x[i]) > 0.001) {
        gap = Math.max(gap, silence);
        silence = 0;
        last = i;
      } else silence++;
    }
    return { peak, jump, gap, last, early: x[100], middle: x[1024], late: x[2800] };
  });
  t.diagnostic(JSON.stringify(report));
  assert.ok(report.peak > 0.88 && report.peak < 0.891, JSON.stringify(report));
  assert.ok(report.jump < 0.007 && report.gap <= 1, JSON.stringify(report));
  assert.ok(report.early > 0 && report.middle < 0 && report.late > 0, JSON.stringify(report));
  // The final sample falls at 2048 + 6 ms of release + the full 7.3 s reference.
  assert.equal(report.last, 2048 + 144 + 7.3 * 24000 - 1);
});
