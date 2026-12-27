import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeWav, rate } from '../../src/audio/wav.js';
import { getVoice } from '../../src/audio/registry.js';
import { checkVoice } from '../../scripts/check-voices.js';
import { captions } from '../../src/features/broadcast/captions.js';
import { preset } from '../../src/features/studio/presets.js';
import { parseScript } from '../../src/features/studio/script.js';
import { buffet } from '../fixtures/buffet.js';
import { inlineAssets } from '../fixtures/inline-assets.js';

const assets = inlineAssets();
const { createTracks, demoText, tourText } = await import('../../src/features/broadcast/track.js');
const { matchDemo } = await import('../../src/features/studio/demos.js');
const { planScenes, readScene, selectScene } = await import(
  '../../src/features/broadcast/scenes.js'
);
const { referenceClips, transcripts } = await import('../../src/audio/references.js');
const { mouthOpenness } = await import('../../src/audio/audition.js');
assets.deregister();
const lines = parseScript(demoText);
const clip = ({ samples, regions }, row) => samples.subarray(regions[row].start, regions[row].end);

test('录音棚按角色、语速和台词顺序恢复四套示例，停顿只改变静音', () => {
  for (const [i, id] of ['picnic', 'buffet', 'forest', 'cloud'].entries()) {
    const draft = { lines: preset(i), speed: '1', gap: '0.3' };
    const expected = matchDemo(draft);
    assert.equal(expected.demo, id);
    assert.equal(expected.regions.length, [2, 8, 3, 3][i]);
    assert.equal(expected.regions.at(-1).end, expected.samples.length);
    const changed = matchDemo({ ...draft, gap: '0.4' });
    for (const { row, who } of changed.regions) {
      assert.equal(draft.lines[row].who, who);
      assert.deepEqual(clip(changed, row), clip(expected, row));
      if (row) assert.equal(changed.regions[row].start - changed.regions[row - 1].end, 0.4 * rate);
    }
    assert.equal(matchDemo({ ...draft, speed: '1.1' }), undefined);
    assert.equal(matchDemo({ ...draft, lines: [...draft.lines].reverse() }), undefined);
    draft.lines[0].who = draft.lines[1].who;
    assert.equal(matchDemo(draft), undefined);
  }
});

test('口型随当前播放时间改变，静音、回放、强音和结束时使用同一尺度', () => {
  const samples = new Float32Array(rate);
  samples.fill(-0.125, rate / 4, rate / 2);
  samples.fill(0.8, rate / 2);
  assert.equal(mouthOpenness(samples, 0), 0);
  assert.equal(mouthOpenness(samples, 0.8), 1);
  assert.equal(mouthOpenness(samples, 0.35), 0.5);
  assert.equal(mouthOpenness(samples, 1), 0);
});

test('七份独立设计录音与两组对白逐句吻合，正常和零停顿连播无爆点或重复块', () => {
  const voices = ['yoyo', 'bobo', 'sprout', 'fm', 'moss', 'bolt', 'nova'];
  const references = [];
  for (const id of voices) {
    const voice = getVoice(id);
    assert.equal(voice.source, id);
    assert.equal(voice.pitch, 0);
    assert.equal(voice.effect, 'dry');
    const samples = referenceClips[id];
    assert.equal(samples.length / rate, voice.duration);
    assert.ok(voice.duration >= 2 && voice.duration <= 15);
    assert.ok(transcripts[id].length >= 10);
    for (const previous of references) assert.notDeepEqual(previous, samples);
    references.push(samples);
    const report = checkVoice(samples);
    assert.equal(report.status, 'pass', id + JSON.stringify(report));
    assert.ok(report.peakDb <= -0.95 && report.rmsDb > -24);
  }
  for (const index of [2, 3]) {
    const lines = preset(index);
    const standard = matchDemo({ lines, speed: 1, gap: 0.3 });
    assert.equal(checkVoice(standard.samples).status, 'pass');
    const track = matchDemo({ lines, speed: 1, gap: 0 });
    for (const [row, { who, text }] of lines.entries()) {
      assert.equal(text, transcripts[who]);
      assert.deepEqual(clip(track, row), referenceClips[who]);
    }
    assert.equal(checkVoice(track.samples).status, 'pass');
  }
});

test('多场景示例逐句换景，手选场景覆盖自动匹配，旧草稿仍可读取', async () => {
  const script = parseScript(tourText);
  const tracks = createTracks();
  assert.equal(await tracks.generate(script), tracks.tour());
  assert.equal(tracks.tour().regions.at(-1).end, tracks.tour().samples.length);
  assert.deepEqual(planScenes(script, 'cuts'), [
    'radio',
    'train',
    'picnic',
    'coast',
    'camp',
    'party',
  ]);
  assert.deepEqual(planScenes([...script, { text: '快来许个心愿吧' }], 'cuts').at(-1), 'party');
  assert.deepEqual(planScenes(script, 'coast'), Array(6).fill('coast'));
  assert.equal(selectScene('去海边吧！'), 'coast');
  assert.equal(selectScene(demoText, 'train'), 'train');
  assert.equal(readScene(false), 'daily');
  assert.equal(readScene(true), 'buffet');
  assert.equal(readScene('camp'), 'camp');
  assert.equal(readScene('unknown'), undefined);
});

test('自助餐示例保留整段自然版配音以及每句对应的角色和停顿', async () => {
  const tracks = createTracks();
  const demo = tracks.demo();
  assert.equal(demoText, buffet.join('\n'));
  const source = new URL('../../src/features/broadcast/buffet.wav', import.meta.url);
  assert.deepEqual(demo.samples, decodeWav(readFileSync(source)));
  assert.equal(demo.duration, 798315 / rate);
  assert.equal(demo.regions.length, 8);
  assert.equal(demo.regions[0].start, 0);
  assert.equal(demo.regions.at(-1).end, demo.samples.length);
  for (const [row, region] of demo.regions.entries()) {
    assert.equal(region.who, lines[row].who);
    assert.equal(region.row, row);
    assert.ok(clip(demo, row).some((v) => Math.abs(v) > 0.1));
    if (row) {
      const gap = demo.samples.subarray(demo.regions[row - 1].end, region.start);
      assert.ok(gap.length >= 0.3 * rate && gap.length < 0.32 * rate);
      assert.ok(gap.every((v) => v === 0));
    }
  }
  assert.equal(await tracks.generate(parseScript(buffet.join('\\\n'))), demo);
});

test('换序、重复、插入录音棚示例均可离线复用，字幕序号和时间随之更新', async (t) => {
  const tracks = createTracks();
  t.after(tracks.cancel);
  const demo = tracks.demo();
  const list = [lines[7], preset()[0], lines[0], lines[7]];
  const track = await tracks.generate(list, () => assert.fail('已有配音不应加载语音模型'));
  assert.deepEqual(
    track.regions.map((r) => r.who),
    list.map((line) => line.who),
  );
  assert.deepEqual(
    track.regions.map((r) => r.row),
    [0, 1, 2, 3],
  );
  assert.deepEqual(clip(track, 0), clip(demo, 7));
  assert.deepEqual(clip(track, 2), clip(demo, 0));
  assert.deepEqual(clip(track, 3), clip(demo, 7));
  assert.equal(track.regions[1].start - track.regions[0].end, 0.3 * rate);
  assert.equal(track.duration, track.samples.length / rate);
});

test('换角色不能沿用原声，取消后可恢复示例，空台词在生成前报出行号', async (t) => {
  const tracks = createTracks();
  t.after(tracks.cancel);
  const edited = [lines[0], { ...lines[1], who: 'bubu' }, lines[2]];
  let progress;
  await assert.rejects(
    tracks.generate(edited, (...args) => {
      progress = args;
      tracks.cancel();
    }),
    { name: 'AbortError' },
  );
  assert.deepEqual(progress, [0, 'bubu', 2, 3]);
  const cached = tracks.generate(lines);
  tracks.cancel();
  await assert.rejects(cached, { name: 'AbortError' });
  await assert.rejects(tracks.generate([...edited, { who: 'bubu', text: '！' }]), /第 4 行/);
  assert.equal(await tracks.generate(lines), tracks.demo());
});

test('自助餐 16 段单行字幕保留原文，句内切换落在实际录音的停顿内', () => {
  const demo = createTracks().demo();
  const cues = captions(lines, demo);
  // Measured silent intervals in seconds relative to the start of each recording.
  const pauses = [
    [[0.75, 0.87]],
    [[2.43, 2.76]],
    [],
    [[2.52, 2.62]],
    [[0.91, 1.38]],
    [
      [2.21, 2.3],
      [3.83, 3.93],
    ],
    [[0.95, 1.33]],
    [[2.47, 2.52]],
  ];
  assert.equal(cues.length, 16);
  for (const { who, row, start, end } of demo.regions) {
    const parts = cues.filter((c) => c.row === row);
    assert.equal(parts.length, pauses[row].length + 1);
    assert.equal(parts.map((c) => c.text).join(''), lines[row].text);
    assert.ok(parts.every((c) => c.who === who && c.text.length <= 16 && c.end > c.start));
    assert.equal(parts[0].start, start / rate);
    assert.equal(parts.at(-1).end, end / rate);
    pauses[row].forEach(([low, high], index) => {
      assert.equal(parts[index].end, parts[index + 1].start);
      const time = parts[index].end - start / rate;
      assert.ok(time >= low && time <= high, '第 ' + (row + 1) + ' 句切换点为 ' + time);
    });
  }
});

test('新台本中英混排、无标点长句、表情和连续同角色均完整显示，时间不交叉', () => {
  const script = [
    '去过 AI 智能馆以后，再去拿点甜点和水果，最后去海边散步吧！',
    '天刚刚亮我们已经背上行囊带着好奇心沿着河边的小路寻找一家开满鲜花的甜品店',
    '好'.repeat(120),
    '一二布布'.repeat(4) + '😀🎁🍰',
  ].map((text) => ({ who: 'bubu', text }));
  const regions = script.map(({ who }, row) => ({
    start: (row * 7 + 1) * rate,
    end: (row + 1) * 7 * rate,
    row,
    who,
  }));
  const cues = captions(script, { regions });
  assert.equal(cues[0].text, '去过 AI 智能馆以后，');
  assert.equal(cues[1].text, '再去拿点甜点和水果，');
  for (const { row, start, end } of regions) {
    const parts = cues.filter((c) => c.row === row);
    assert.equal(parts.map((c) => c.text).join(''), script[row].text);
    assert.equal(parts[0].start, start / rate);
    assert.equal(parts.at(-1).end, end / rate);
    parts.forEach((c, i) => {
      assert.ok(Array.from(c.text).length <= 19 && c.end > c.start && c.text.isWellFormed());
      if (i) assert.equal(parts[i - 1].end, c.start);
    });
  }
});
