import assert from 'node:assert/strict';
import test from 'node:test';
import { speechText } from '../../src/audio/text.js';
import { preset } from '../../src/features/studio/presets.js';
import { inlineAssets } from '../fixtures/inline-assets.js';

const assets = inlineAssets();
const { createSynthesis } = await import('../../src/features/studio/synthesis.js');
assets.deregister();

const clip = ({ samples, regions }, row) => samples.slice(regions[row].start, regions[row].end);

function studio(lines) {
  const calls = [];
  const draft = { lines, speed: '1', gap: '0.3' };
  const synthesis = createSynthesis(undefined, async (text, who, speed) => {
    calls.push({ text, who, speed });
    // Distinct tones exercise the real post-processing and mixer without a model.
    const frequency = 0.08 + 0.01 * calls.length;
    return Float32Array.from({ length: 3600 }, (_, i) => 0.2 * Math.sin(i * frequency));
  });
  function render(index, retake = false, progress = () => {}) {
    const plan = lines.flatMap(({ who, text }, row) =>
      index === undefined || index === row ? [{ row, who, parts: speechText(text) }] : [],
    );
    return synthesis.render(plan, draft, progress, retake);
  }
  return { calls, draft, ...synthesis, render };
}

test('单句重配只替换指定行，重复台词、原有示例和草稿保持不变', async () => {
  const line = { who: 'yier', text: '我们下午去逛书店吧！' };
  const lines = [line, { ...line }, preset()[1]];
  const { calls, draft, render, canRetake, mixKey } = studio(lines);
  const original = structuredClone(draft);
  const key = mixKey(draft);
  assert.equal(canRetake(line, 1), false);
  const first = await render();
  assert.equal(calls.length, 1);
  assert.equal(canRetake(line, 1), true);
  assert.equal(canRetake(line, 1.1), false);
  assert.equal(canRetake({ ...line, who: 'bubu' }, 1), false);
  assert.equal(canRetake(lines[2], 1), false);
  await assert.rejects(render(2, true), /请先生成/);
  const next = await render(1, true);
  assert.notDeepEqual(clip(first, 1), next.samples);
  assert.deepEqual(draft, original);
  assert.notEqual(mixKey(draft), key);
  assert.equal(mixKey(structuredClone(draft)), key);
  assert.deepEqual((await render(1)).samples, next.samples);
  draft.gap = '0.5';
  const mixed = await render();
  assert.deepEqual(clip(mixed, 0), clip(first, 0));
  assert.deepEqual(clip(mixed, 1), next.samples);
  assert.deepEqual(clip(mixed, 2), clip(first, 2));
  assert.equal(calls.length, 2);
});

test('多段台词重配中途取消或失败时，保留上次完整配音与成品标识', async () => {
  const lines = [{ who: 'bubu', text: '今天想玩什么？\n去公园捉蝴蝶吧。' }];
  const { draft, render, mixKey } = studio(lines);
  await render();
  const last = await render(0, true);
  const key = mixKey(draft);
  for (const error of [new DOMException('取消', 'AbortError'), Error('模型生成失败')]) {
    await assert.rejects(
      render(0, true, (_, who, index) => {
        if (index === 2) throw error;
      }),
      error,
    );
    assert.deepEqual((await render()).samples, last.samples);
    assert.equal(mixKey(draft), key);
  }
});

test('同一行混合示例和新台词时，重配保留示例，切换角色或语速后不沿用重配', async () => {
  const demo = preset()[0];
  const extra = '要记得带上小水壶哦。';
  const line = { ...demo, text: demo.text + '\n' + extra };
  const { draft, calls, render, canRetake } = studio([line]);
  await render();
  assert.equal(canRetake(line, 1), true);
  const retake = await render(0, true);
  assert.deepEqual(calls.map((call) => call.text), [extra, extra]);
  draft.speed = '1.1';
  assert.equal(canRetake(line, draft.speed), false);
  await render();
  assert.equal(calls.length, 4);
  draft.speed = '1';
  line.who = 'bubu';
  assert.equal(canRetake(line, draft.speed), false);
  await render();
  assert.equal(calls.length, 6);
  line.who = demo.who;
  assert.deepEqual((await render()).samples, retake.samples);
  assert.equal(calls.length, 6);
});

test('同一行按断句标点留白，整行间隔仍由滑块控制', async () => {
  const lines = [
    { who: 'yier', text: '好。\n好，\n好\n嗯' },
    { who: 'bubu', text: '走吧！' },
  ];
  const { render } = studio(lines);
  const { regions } = await render();
  assert.equal(regions[0].end, 4 * 3600 + (180 + 100 + 40) * 24);
  assert.equal(regions[1].start - regions[0].end, 300 * 24);
});
