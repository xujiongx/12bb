import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { episode } from '../../src/features/theatre/script.js';
import { buffet } from '../fixtures/buffet.js';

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
      assert.equal(await p.locator('#stage, #rows, #movie-canvas, #play-frame').count(), 0);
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
  await scenario('chin outlines survive waving and removing outfits', 'wardrobe', chinOutlines);
  await scenario('play both references and export the demo', 'studio', playback);
  await scenario('switch, restore and edit recorded demos offline', 'studio', studioDemos);
  await scenario('preview, edit and export a movie without the model', 'broadcast', broadcast);
  await scenario('preview and export a vertical play without a model', 'theatre', theatre);
  await scenario('edit, import and restore a play on mobile', 'theatre', theatreDraft, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await scenario('paste, validate, undo, append and copy dialogue', 'studio', scripts, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await scenario('touch editing, presets and saved draft', 'studio', editing, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
});

async function visiblePage(p, section) {
  await p.locator('#' + section + '-page:not([hidden])').waitFor({ state: 'attached' });
  const active = p.locator(
    ':is(#home-page, #wardrobe-page, #studio-page, #broadcast-page, #theatre-page):not([hidden])',
  );
  assert.equal(await active.count(), 1);
}

async function broadcast(p) {
  const script = p.locator('#movie-script');
  const position = () => p.locator('#movie-seek').evaluate((el) => el.valueAsNumber);
  const duration = async () => Number(await p.getAttribute('#movie-seek', 'max'));
  await p.locator('#movie-play:enabled').waitFor();
  assert.ok(await p.isVisible('#movie-canvas'));
  assert.equal(await script.inputValue(), buffet.join('\n'));
  assert.ok(Math.abs((await duration()) - 33.263) < 0.02);
  await p.click('#movie-play');
  await p.waitForFunction(() => document.querySelector('#movie-seek').valueAsNumber > 0.1);
  await p.click('#movie-play');
  await p.locator('#movie-seek').evaluate(async (slider) => {
    slider.value = '9.25';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  assert.equal(await position(), 9.25);
  const scenes = ['buffet', 'daily', 'radio', 'train', 'picnic', 'coast', 'camp', 'party'];
  const buttons = p.locator('button[data-scene]');
  assert.deepEqual(await buttons.evaluateAll((els) => els.map((el) => el.dataset.scene)), scenes);
  async function checkScene(selected) {
    assert.deepEqual(
      await buttons.evaluateAll((els) => els.map((el) => el.getAttribute('aria-pressed'))),
      scenes.map((scene) => String(scene === selected)),
    );
    assert.equal(await position(), 9.25);
    assert.equal(await script.inputValue(), buffet.join('\n'));
  }
  for (const scene of scenes) {
    await p.click('[data-scene="' + scene + '"]');
    await checkScene(scene);
  }
  await p.click('#movie-auto');
  await checkScene('buffet');
  await p.click('#movie-play');
  await p.waitForFunction(() => document.querySelector('#movie-seek').valueAsNumber > 9.35);
  await p.click('#movie-play');

  await p.click('#movie-tour');
  assert.equal((await script.inputValue()).trim().split('\n').length, 6);
  assert.ok(Math.abs((await duration()) - 18.596) < 0.02);
  assert.equal(await position(), 0);
  await p.click('#movie-demo');
  assert.equal(await script.inputValue(), buffet.join('\n'));
  assert.ok(Math.abs((await duration()) - 33.263) < 0.02);

  await script.fill(buffet[0] + '\n小兔：好呀！');
  assert.match(await p.textContent('#movie-status'), /第 2 行/);
  assert.ok(await p.isDisabled('#movie-generate'));
  assert.ok(await p.isDisabled('#movie-export'));
  await script.fill(buffet.slice(0, 2).join('\\\n'));
  await p.click('#movie-generate');
  await p.locator('#movie-play:enabled').waitFor();
  assert.ok(Math.abs((await duration()) - 8.37) < 0.02);
  assert.equal(await position(), 0);

  // Export an unpreviewed edit. The result must use only the short third line.
  await script.fill(buffet[2]);
  await p.click('[data-scene="camp"]');
  const [file] = await Promise.all([
    p.waitForEvent('download', { timeout: 90000 }),
    p.click('#movie-export'),
  ]);
  assert.match(file.suggestedFilename(), /星空露营.*[.](mp4|webm)$/);
  const media = await decodeMovie(p, file);
  assert.ok(media.picture && media.firstSpeech >= 0);
  assert.ok(Math.abs(media.duration - 1.303) < 0.1);
  assert.ok(Math.abs(media.audioDuration - media.duration) < 0.1);
  await p.click('#movie-demo');
  assert.equal(await script.inputValue(), buffet.join('\n'));
  await p.click('#broadcast-page a[href="#home"]');
  await visiblePage(p, 'home');
}

async function decodeMovie(p, file) {
  const movie = await readFile(await file.path());
  return p.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    const video = document.createElement('video');
    const url = URL.createObjectURL(new Blob([bytes]));
    try {
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = () => {
          video.currentTime = video.duration / 2;
        };
        video.onseeked = resolve;
        video.onerror = () => reject(new Error(video.error.message));
        video.src = url;
      });
      const ctx = new OffscreenCanvas(64, 36).getContext('2d');
      ctx.drawImage(video, 0, 0, 64, 36);
      const pixels = ctx.getImageData(0, 0, 64, 36).data;
      const audio = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes.buffer);
      return {
        duration: video.duration,
        size: [video.videoWidth, video.videoHeight],
        picture: pixels.some((v, i) => i % 4 === 0 && Math.abs(v - pixels[0]) > 30),
        firstSpeech: audio.getChannelData(0).findIndex((v) => Math.abs(v) > 0.05) / audio.sampleRate,
        audioDuration: audio.duration,
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }, movie.toString('base64'));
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

async function chinOutlines(p) {
  await p.waitForFunction(() => !!window.workspace);
  const samples = await p.evaluate(() => {
    const { stage, state, apply, draw } = window.workspace;
    state.choices[0] = [[11, 1], [6, 1], [6, 0]];
    state.choices[1] = [[11, 2], [3, 2], [0, 0]];
    apply(0);
    apply(1);
    state.paused = true;
    Object.assign(stage, { pitch: 0.038, yaw: 0.4, zoom: 1.085 });
    stage.resize();
    const { canvas, cam, scale, dpr } = stage;
    // Follow the projected chin as each bear tilts. Search the middle third
    // of the jaw for dark ink, allowing its height to vary across columns.
    const strip = new OffscreenCanvas(scale * dpr * 0.7, scale * dpr * 0.22);
    const { width, height } = strip;
    const ctx = strip.getContext('2d', { willReadFrequently: true });
    ctx.globalCompositeOperation = 'copy';
    function sample(move, time) {
      Object.assign(state, { time, moves: [move, move], phase: [time, time] });
      draw();
      return stage.bears.map(({ head, root }) => {
        const chin = head.getWorldPosition(head.position.clone()).project(cam);
        const x = Math.round((canvas.width * (1 + chin.x) - width) / 2);
        const y = Math.round((canvas.height * (1 - chin.y) - height) / 2);
        ctx.drawImage(canvas, -x, -y);
        const { data } = ctx.getImageData(0, 0, width, height);
        const columns = new Set();
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] < 145 && data[i + 1] < 90 && data[i + 2] < 90 && data[i + 3] > 235)
            columns.add((i / 4) % width);
        }
        return { bear: root.name, move, time, coverage: columns.size / width };
      });
    }
    const dressed = [...sample(1, 0.28), ...sample(1, 0.81)];
    for (const i of [0, 1]) {
      state.choices[i] = [[0, 0], [0, 0], [0, 0]];
      apply(i);
    }
    const turned = sample(1, 0.81);
    stage.reset();
    return [...dressed, ...turned, ...sample(0, 0.2), ...sample(8, 0.5)];
  });
  for (const { bear, move, time, coverage } of samples)
    assert.ok(coverage > 0.95, `${bear} move ${move} at ${time}s: chin coverage ${coverage}`);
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

async function studioDemos(p) {
  const picnic = p.locator('[data-studio-demo="picnic"]');
  const meal = p.locator('[data-studio-demo="buffet"]');
  const samples = async () => Math.round(Number(await p.getAttribute('#seek', 'max')) * 24000);
  const unavailable = async () => {
    assert.ok(await p.isDisabled('#studio-play'));
    assert.ok(await p.isDisabled('#studio-save'));
    assert.equal(await p.locator('#room.playing, #rows .reading, #room .speaking').count(), 0);
  };

  const original = await samples();
  await p.click('#studio-play');
  await meal.click();
  assert.equal(await samples(), 798315);
  await picnic.click();
  assert.equal(await samples(), original);
  await p.click('#undo');
  await p.press('#gap', 'ArrowRight');
  await p.reload();
  await visiblePage(p, 'studio');
  assert.equal(await meal.getAttribute('aria-pressed'), 'true');
  assert.equal(await p.inputValue('#gap'), '0.4');
  assert.equal(await p.locator('#rows textarea').count(), buffet.length);
  const full = 746795 + 7 * 9600; // Eight recorded lines and seven 400 ms pauses at 24 kHz.
  assert.equal(await samples(), full);
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#studio-save')]);
  assert.match(file.suggestedFilename(), /自助餐[.]wav$/);
  const wav = await readFile(await file.path());
  assert.equal(wav.length, 44 + full * 2);
  assert.ok(wav.subarray(44, 44 + 80738 * 2).some((byte) => byte !== 0));
  assert.ok(wav.subarray(44 + 80738 * 2, 44 + (80738 + 9600) * 2).every((byte) => byte === 0));

  await p.click('#studio-play');
  await p.locator('#rows .line:first-child.reading').waitFor();
  assert.ok(await p.isVisible('#bear-bubu.speaking'));
  await p.locator('#rows .single').nth(1).click();
  await p.locator('#rows .line:nth-child(2).reading').waitFor();
  assert.ok(await p.isVisible('#bear-yier.speaking'));
  assert.equal(await samples(), 200986 - 88019);
  await p.click('#studio-save'); // Return from the second line to the complete demo.
  assert.equal(await samples(), full);

  await p.click('#studio-play');
  await p.locator('#rows textarea').first().fill('一二，今晚我们吃什么？');
  await unavailable();
  await meal.click();
  assert.equal(await samples(), full);
  const speaker = p.locator('#rows select').first();
  await speaker.selectOption('yier');
  await unavailable();
  await speaker.selectOption('bubu');
  assert.equal(await samples(), full);
  assert.ok(await p.isEnabled('#studio-play'));
  assert.ok(await p.isEnabled('#studio-save'));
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

async function scripts(p) {
  const script = p.locator('#script-text');
  const rows = () => p.locator('#rows .line').evaluateAll((items) =>
    items.map((item) => {
      const name = item.querySelector('select').selectedOptions[0].textContent;
      return name + '：' + item.querySelector('textarea').value;
    }),
  );
  const original = await rows();
  const pasted = buffet.join('\\\n');
  await p.click('#import-script');
  assert.ok(await p.isDisabled('#append-script'));
  await script.fill('布布：早上好！\n小兔：你好！');
  assert.match(await p.textContent('#script-status'), /第 2 行/);
  assert.ok(await p.isDisabled('#replace-script'));
  assert.ok(await p.isDisabled('#append-script'));
  assert.deepEqual(await rows(), original);
  await script.fill(pasted);
  assert.equal(await p.textContent('#script-status'), '共 8 句 · 布布 4 句 · 一二 4 句');
  assert.ok(await p.locator('#script-dialog').evaluate((el) => el.scrollWidth <= el.clientWidth));
  await p.click('#replace-script');
  assert.deepEqual(await rows(), buffet);
  await p.click('#undo');
  assert.deepEqual(await rows(), original);

  // Paste the entire script into a card with maxlength=120. The preview must see it all.
  await p.click('#add');
  await p.locator('#rows textarea').last().evaluate((el, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  }, pasted);
  assert.equal(await script.inputValue(), pasted);
  await p.click('#append-script');
  const combined = original.concat(buffet);
  assert.deepEqual(await rows(), combined);
  await p.reload();
  await visiblePage(p, 'studio');
  assert.deepEqual(await rows(), combined);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  // Keep the host clipboard untouched and exercise both permission outcomes.
  await p.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value) => { window.copied = value; } },
    });
  });
  await p.click('#copy-script');
  assert.equal(await p.evaluate(() => window.copied), combined.join('\n'));
  await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await p.click('#copy-script');
  assert.equal(await script.inputValue(), combined.join('\n'));
  assert.ok(await script.evaluate((el) => el.readOnly && !el.selectionStart && el.selectionEnd === el.value.length));
  await p.keyboard.press('Escape');
  await p.click('#import-script');
  assert.ok(await script.isEditable());
  assert.ok(await p.isDisabled('#replace-script'));
}

async function theatre(p) {
  const frame = p.locator('#play-frame');
  const size = () => frame.evaluate((el) => [el.width, el.height]);
  const position = () => p.locator('#play-seek').evaluate((el) => el.valueAsNumber);
  assert.deepEqual(await size(), [1920, 1080]);
  assert.equal(await p.locator('#theatre-page .strip button').count(), episode().length);
  assert.match(await p.textContent('#play-status'), /可直接播放/);
  await p.click('#play-toggle');
  await p.waitForFunction(() => document.querySelector('#play-seek').valueAsNumber > 0.1);
  await p.click('#play-next');
  assert.equal(await p.getAttribute('#play-toggle', 'aria-label'), '播放');
  assert.equal(await p.textContent('#play-counter'), '02 / ' + episode().length);
  const second = await position();
  await p.click('[data-ratio="square"]');
  assert.deepEqual(await size(), [1080, 1080]);
  await p.click('[data-ratio="vertical"]');
  assert.deepEqual(await size(), [1080, 1920]);
  assert.equal(await position(), second);

  // Interrupt a full export and make sure a shorter edit can be exported immediately.
  await p.click('#play-export');
  await p.click('#play-cancel');
  await p.locator('#play-export:enabled').waitFor();
  assert.match(await p.textContent('#play-status'), /已取消/);
  assert.equal(await position(), second);
  await p.click('#play-import');
  await p.fill('#play-dialog textarea', '【夕阳湖畔/散步/全景】无对白：0.5秒\n' + buffet[2]);
  await p.click('#play-replace');
  await p.click('#theatre-page .strip button:last-child');
  assert.equal(await position(), 0.5);
  await p.uncheck('#play-effects');
  const [file] = await Promise.all([
    p.waitForEvent('download', { timeout: 90000 }),
    p.click('#play-export'),
  ]);
  assert.match(file.suggestedFilename(), /1080x1920[.](mp4|webm)$/);
  const media = await decodeMovie(p, file);
  assert.deepEqual(media.size, [1080, 1920]);
  assert.ok(media.picture && media.firstSpeech >= 0.5 && media.firstSpeech < 1);
  const duration = Number(await p.getAttribute('#play-seek', 'max'));
  assert.ok(Math.abs(media.duration - duration) < 0.1);
  assert.ok(Math.abs(media.audioDuration - duration) < 0.1);
  await p.click('#play-result .dismiss');
  assert.equal(await position(), 0.5);
}

async function theatreDraft(p) {
  const rows = p.locator('#theatre-page .shot');
  const first = rows.first().locator('textarea');
  const source = p.locator('#play-dialog textarea');
  const status = () => p.textContent('#play-status');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.tap('#play-import');
  await source.fill('一二：早上好！\n小兔：嗨');
  await p.tap('#play-replace');
  assert.match(await p.textContent('#play-dialog .error'), /第 2 行/);
  assert.equal(await rows.count(), episode().length);
  await source.fill(buffet.slice(0, 2).join('\\\n'));
  await p.tap('#play-replace');
  assert.equal(await rows.count(), 2);
  assert.match(await status(), /可直接播放/);

  // Changing either the speaker or the line must stop playback and invalidate its recording.
  await p.tap('#play-toggle');
  await p.locator('#play-toggle[aria-label="暂停"]').waitFor();
  await rows.first().locator('.speaker select').selectOption('yier');
  assert.equal(await p.getAttribute('#play-toggle', 'aria-label'), '播放');
  assert.match(await status(), /1 句待配音/);
  await p.tap('#play-undo');
  assert.match(await status(), /可直接播放/);
  const original = await first.inputValue();
  await first.fill('一二，我们去散步吧。');
  assert.match(await status(), /1 句待配音/);
  await first.fill(original);
  assert.match(await status(), /可直接播放/);

  await p.tap('#play-silent');
  const seconds = rows.last().locator('input');
  await seconds.fill('-3');
  assert.match(await status(), /第 3 镜.*时长/);
  assert.ok(await p.isDisabled('#play-toggle'));
  assert.ok(await p.isDisabled('#play-export'));
  await seconds.fill('1.75');
  assert.ok(await p.isEnabled('#play-export'));
  await rows.last().locator('.earlier').tap();
  await p.tap('[data-ratio="square"]');
  await p.reload();
  await visiblePage(p, 'theatre');
  assert.equal(await rows.count(), 3);
  assert.equal(await first.inputValue(), original);
  assert.equal(await rows.nth(1).locator('input').inputValue(), '1.75');
  assert.equal(await p.getAttribute('[data-ratio="square"]', 'aria-pressed'), 'true');
  assert.match(await status(), /可直接播放/);
  await p.tap('#play-demo');
  assert.equal(await rows.count(), episode().length);
  await p.tap('#play-undo');
  assert.equal(await rows.count(), 3);
}
