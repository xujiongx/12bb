import assert from 'node:assert/strict';
import test from 'node:test';
import { unzipSync, strFromU8 } from 'fflate';
import { registerVoice, unregisterVoice, voiceNames } from '../../src/audio/registry.js';
import { decodeWav, rate } from '../../src/audio/wav.js';
import { speechText } from '../../src/audio/text.js';
import { studioBundle } from '../../src/features/studio/bundle.js';
import { parseScript, formatScript } from '../../src/features/studio/script.js';
import { inlineAssets } from '../fixtures/inline-assets.js';

const assets = inlineAssets();
const { createSynthesis } = await import('../../src/features/studio/synthesis.js');
assets.deregister();

const voice = { id: 'v-test', name: '兔子 (A)+', tags: [] };

test('录音棚以名称匹配多角色，识别标点和反斜杠，演播室与剧场仍限制双人', (t) => {
  registerVoice(voice);
  t.after(() => unregisterVoice(voice.id));
  const text = '一二：早安！\\兔子 (A)+：星铃在哪里？\n星铃：我在这儿。';
  const parsed = parseScript(text, voiceNames);
  assert.deepEqual(parsed.map(({ who }) => who), ['yier', voice.id, 'nova']);
  assert.deepEqual(parseScript(formatScript(parsed, voiceNames), voiceNames), parsed);
  assert.throws(() => parseScript(text), /第 2 行/);
  assert.throws(() => formatScript(parsed), /第 2 行/);
  registerVoice({ ...voice, name: '改名了' });
  assert.match(formatScript(parsed, voiceNames), /改名了：/);
  assert.throws(() => parseScript(text.replace('\\', '\n'), voiceNames), /第 2 行/);
  unregisterVoice(voice.id);
  assert.throws(() => formatScript(parsed, voiceNames), /第 2 行/);
});

test('更新、删除后重导入同 ID 会使指定声音的缓存和重配失效，其余行沿用', async (t) => {
  registerVoice(voice);
  t.after(() => unregisterVoice(voice.id));
  const calls = [];
  const synthesis = createSynthesis([], async (_, who) => {
    calls.push(who);
    return Float32Array.from({ length: 3600 }, (x, i) => 0.2 * Math.sin(i * 0.08));
  });
  const lines = [{ who: voice.id, text: '早上好。' }, { who: 'bubu', text: '出发吧。' }];
  const plan = lines.map(({ who, text }, row) => ({ who, row, parts: speechText(text) }));
  const draft = { lines, speed: '1', gap: '0.2' };
  const render = () => synthesis.render(plan, draft, () => {});
  await render();
  await synthesis.render([plan[0]], draft, () => {}, true);
  const key = synthesis.mixKey(draft);
  await render();
  assert.deepEqual(calls, [voice.id, 'bubu', voice.id]);
  registerVoice({ ...voice, pitch: 2 });
  assert.notEqual(synthesis.mixKey(draft), key);
  assert.equal(synthesis.canRetake(lines[0], 1), false);
  assert.equal(synthesis.canRetake(lines[1], 1), true);
  await render();
  unregisterVoice(voice.id);
  registerVoice(voice);
  await render();
  assert.deepEqual(calls, [voice.id, 'bubu', voice.id, voice.id, voice.id]);
});

test('分轨包可解压，逐句和分轨按同一采样区间精确对齐，字幕与台本一致', async () => {
  const samples = new Float32Array(rate * 2);
  const regions = [
    { who: 'moss', row: 0, start: 0, end: 6000 },
    { who: 'nova', row: 1, start: 12000, end: 21000 },
    { who: 'moss', row: 2, start: 24000, end: samples.length },
  ];
  const names = { moss: '兔*子?', nova: '星铃' };
  const lines = ['你好！', '再见！', '回头\n见'].map(text => ({ text }));
  regions.forEach(({ start, end }, i) => samples.fill(0.25 * (i + 1), start, end));
  const pending = studioBundle({ samples, regions }, lines, names);
  lines[0].text = '改过了';
  const archive = await pending;
  assert.equal(archive.type, 'application/zip');
  const files = unzipSync(new Uint8Array(await archive.arrayBuffer()));
  const manifest = JSON.parse(strFromU8(files['timeline.json']));
  assert.equal(manifest.sampleCount, samples.length);
  assert.equal(manifest.sampleRate, rate);
  assert.equal(manifest.speakers.length, 2);
  assert.equal(manifest.lines.length, 3);
  assert.equal(manifest.lines[0].text, '你好！');
  assert.equal(manifest.lines[0].file, 'lines/001-兔_子_.wav');
  assert.deepEqual(decodeWav(files[manifest.mix]), samples);
  for (const { start, end, file } of manifest.lines) {
    assert.deepEqual(decodeWav(files[file]), samples.subarray(start, end));
  }
  for (const { id, file } of manifest.speakers) {
    const expected = new Float32Array(samples.length);
    for (const { start, end, who } of regions) {
      if (id === who) expected.set(samples.subarray(start, end), start);
    }
    assert.deepEqual(decodeWav(files[file]), expected);
  }
  const srt = strFromU8(files[manifest.subtitles]);
  assert.match(srt, /00:00:00,500 --> 00:00:00,875\r\n星铃：再见！/);
  assert.match(srt, /00:00:02,000\r\n兔\*子\?：回头 见/);
});
