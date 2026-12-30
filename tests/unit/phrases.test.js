import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkVoice } from '../../scripts/check-voices.js';
import { decodeWav, rate } from '../../src/audio/wav.js';
import { parseScript, formatScript } from '../../src/features/studio/script.js';

const root = new URL('../../assets/一二布布语录/', import.meta.url);
const read = name => readFileSync(new URL(name, root));
const text = name => read(name).toString('utf8').trim();
const catalog = JSON.parse(text('素材清单.json'));
const { clips } = catalog;

function stamp(sample) {
  const ms = Math.round(sample * 1000 / rate);
  return new Date(ms).toISOString().slice(11, 23).replace('.', ',');
}

test('口头禅的离线索引、配图和录音棚台本与清单一致', () => {
  const json = text('index.html').match(/<script type="application\/json" id="catalog">([\s\S]+?)<\/script>/);
  assert.deepEqual(JSON.parse(json[1]), catalog);
  assert.equal(new Set(clips.map(row => row.id)).size, clips.length);
  const lines = [], publicLines = [];
  for (const row of clips) {
    assert.ok(row.source && row.url && row.note, row.id);
    assert.ok(read(row.art).length > 0, row.id);
    if (row.kind === '项目录音') assert.ok(read(row.url).length > 0);
    else assert.equal(new URL(row.url).protocol, 'https:');
    if (row.kind !== '合成试配') {
      const [start, end] = row.sourceMs;
      assert.ok(start >= 0 && end > start, row.id);
    }
    if (row.transcription !== '拟声标记') {
      const line = row.role + '：' + row.text;
      lines.push(line);
      if (row.kind === '公开剪辑') publicLines.push(line);
    }
  }
  const dialogue = text('公开对白台本.txt');
  assert.equal(dialogue, publicLines.join('\n'));
  assert.equal(formatScript(parseScript(dialogue)), dialogue);
  const script = text('录音棚台本.txt');
  assert.equal(script, lines.join('\n'));
  assert.equal(formatScript(parseScript(script)), script);
});

test('口头禅逐句音频不重复，连听轨与字幕按采样位置对齐', () => {
  assert.equal(catalog.sampleRate, rate);
  assert.equal(catalog.mixKind, '公开剪辑');
  const mix = decodeWav(read('逐句连听.wav'));
  assert.equal(checkVoice(mix).status, 'pass');
  const seen = new Set();
  const blocks = [];
  let last = 0;
  for (const row of clips) {
    const { start, end, wav, id } = row;
    const samples = decodeWav(read(wav));
    const hash = createHash('sha256').update(samples).digest('hex');
    assert.ok(!seen.has(hash), id);
    seen.add(hash);
    assert.equal(checkVoice(samples).status, 'pass', id);
    assert.equal(row.samples, samples.length, id);
    if (row.kind !== catalog.mixKind) {
      assert.equal(start, undefined, id);
      assert.equal(end, undefined, id);
      continue;
    }
    assert.ok(start >= last && end - start === samples.length, id);
    assert.ok(mix.subarray(last, start).every(sample => sample === 0), id);
    assert.deepEqual(mix.subarray(start, end), samples, id);
    last = end;
    blocks.push([blocks.length + 1, stamp(start) + ' --> ' + stamp(end), row.role + '：' + row.text].join('\n'));
  }
  assert.equal(last, mix.length);
  assert.equal(text('逐句连听.srt'), blocks.join('\n\n'));
});

test('抖音选集可追溯到原片，单句、专辑时间轴和台本相互对应', () => {
  const rows = clips.filter(row => row.platform === '抖音');
  assert.ok(rows.length >= 120);
  const mix = decodeWav(read('抖音连听.wav'));
  assert.equal(checkVoice(mix).status, 'pass');
  const lastSourceEnd = new Map(), blocks = [], lines = [];
  let last = 0;
  for (const row of rows) {
    const { id, url, sourceMs: [from, to], douyinStart: start, douyinEnd: end } = row;
    assert.equal(row.kind, catalog.mixKind, id);
    assert.match(url, /^https:\/\/www\.douyin\.com\/video\/\d+$/);
    assert.ok(row.author && row.story && row.source.includes(row.author), id);
    assert.ok(from >= (lastSourceEnd.get(url) ?? 0) && to > from && to <= row.sourceDurationMs, id);
    lastSourceEnd.set(url, to);
    assert.equal(start - last, last ? rate * 275 / 1000 : 0, id);
    assert.equal(end - start, row.samples, id);
    assert.ok(mix.subarray(last, start).every(sample => sample === 0), id);
    assert.deepEqual(mix.subarray(start, end), decodeWav(read(row.wav)), id);
    last = end;
    const line = row.role + '：' + row.text;
    lines.push(line);
    blocks.push([blocks.length + 1, stamp(start) + ' --> ' + stamp(end), line].join('\n'));
  }
  assert.equal(last, mix.length);
  assert.equal(text('抖音连听.srt'), blocks.join('\n\n'));
  assert.equal(text('抖音对白台本.txt'), lines.join('\n'));
});

test('保留修复后的称呼和逗号，降低 Q03 两个停顿里的残音', () => {
  const get = id => decodeWav(read(clips.find(row => row.id === id).wav));
  const q09 = get('Q09');
  assert.equal(checkVoice(q09.subarray(0, rate / 2)).longestPauseMs, 80);
  assert.equal(checkVoice(q09).longestPauseMs, 110);
  const q03 = get('Q03');
  for (const [start, end] of [[680, 935], [2445, 2575]]) {
    const samples = q03.subarray(start * rate / 1000, end * rate / 1000);
    assert.ok(samples.length && samples.reduce((sum, x) => sum + x*x, 0) / samples.length < 1e-5);
  }
});

test('视频索引与本地 MP4、公开对白和联网短剧一一对应', () => {
  const embedded = text('videos.html').match(/<script type="application\/json" id="videos">([\s\S]+?)<\/script>/);
  const videos = JSON.parse(text('视频清单.json'));
  assert.deepEqual(JSON.parse(embedded[1]), videos);
  const { local, online } = videos;
  const rows = [...local, ...online];
  assert.ok(local.length && online.length);
  for (const key of ['id', 'url']) assert.equal(new Set(rows.map(row => row[key])).size, rows.length);
  for (const item of rows) {
    assert.ok(item.title && item.scene && item.owner && item.seconds > 0, item.id);
    assert.equal(new URL(item.url).protocol, 'https:');
  }
  const seen = new Set();
  for (const item of local) {
    const bytes = read(item.mp4);
    assert.equal(bytes.toString('ascii', 4, 8), 'ftyp');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256);
    assert.ok(!seen.has(item.sha256), item.id);
    seen.add(item.sha256);
    assert.equal(item.audio, false);
    assert.ok(item.width > 0 && item.height > 0);
    const paired = clips.find(row => row.id === item.suggestion);
    assert.equal(paired.kind, '公开剪辑');
    assert.equal(paired.text, item.line);
  }
  for (const item of online) {
    assert.ok(item.topic && !item.mp4);
    assert.equal(new URL(item.url).hostname, 'www.bilibili.com');
  }
});
