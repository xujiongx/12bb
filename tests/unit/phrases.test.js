import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { checkVoice } from '../../scripts/check-voices.js';
import { decodeWav, rate } from '../../src/audio/wav.js';
import { parseScript, formatScript } from '../../src/features/studio/script.js';

const root = new URL('../../assets/一二布布语录/', import.meta.url);
const read = name => readFileSync(new URL(name, root));
const text = name => read(name).toString('utf8').trim();
const catalog = JSON.parse(text('素材清单.json'));
const { clips, supplement, reference } = catalog;
const all = [...supplement, ...reference.clips, ...clips];

function stamp(sample) {
  const ms = Math.round(sample * 1000 / rate);
  return new Date(ms).toISOString().slice(11, 23).replace('.', ',');
}

test('离线清单只保留可定位到抖音原片的单句，文件、配图、采样和来源相符', () => {
  const json = text('index.html').match(/<script type="application\/json" id="catalog">([\s\S]+?)<\/script>/);
  assert.deepEqual(JSON.parse(json[1]), catalog);
  assert.equal(catalog.sampleRate, rate);
  assert.equal(catalog.mixKind, '公开剪辑');
  assert.equal(new Set(all.map(row => row.id)).size, all.length);
  const seen = new Set();
  for (const row of all) {
    const isExample = reference.clips.includes(row);
    const { id, wav, sourceMs: [start, end] } = row;
    const source = isExample ? reference : row;
    assert.match(source.url, /^https:\/\/www\.douyin\.com\/video\/\d+$/);
    assert.ok(source.author && row.note && row.scene && row.text, id);
    assert.ok(read(row.art).length > 0, id);
    assert.ok(start >= 0 && end > start && end <= source.sourceDurationMs, id);
    if (!isExample) {
      assert.equal(row.kind, catalog.mixKind, id);
      assert.equal(row.platform, '抖音', id);
      assert.ok(row.source.includes(row.author), id);
      assert.match(catalog.douyinSoundIds[row.url.split('/').pop()], /^\d+$/);
    }
    const samples = decodeWav(read(wav));
    const hash = createHash('sha256').update(samples).digest('hex');
    assert.ok(!seen.has(hash), id);
    seen.add(hash);
    assert.equal(checkVoice(samples).status, 'pass', id);
    assert.equal(row.samples, samples.length, id);
  }
  const wavs = readdirSync(root, { recursive: true }).filter(file => file.endsWith('.wav'));
  assert.deepEqual(wavs.sort(), [...all.map(row => row.wav), '抖音连听.wav', reference.mix].sort());
});

test('小布一二的原声片段与字幕分开，台本只取常用语，两个角色都有音效', () => {
  assert.ok(supplement.length >= 24);
  assert.ok(new Set(supplement.map(row => row.url)).size >= 5);
  const lines = [];
  for (const [i, row] of supplement.entries()) {
    assert.equal(row.id, 'N' + String(i + 1).padStart(2, '0'));
    assert.equal(row.account, '22159860699');
    assert.equal(row.author, '小布一二');
    assert.ok(row.wav.startsWith('小布一二/' + row.id + '-'));
    assert.equal(row.samples, (row.sourceMs[1] - row.sourceMs[0]) * rate / 1000);
    if (row.usage === '常用语') {
      assert.ok(['画面字幕', '对白听写'].includes(row.transcription));
      assert.ok(row.pitchHz > 0 && catalog.pitchBaseHz[row.role] > 0);
      lines.push(row.role + '：' + row.text);
    } else {
      assert.equal(row.usage, '音效');
      assert.equal(row.transcription, '拟声标记');
      assert.equal(row.pitchHz, undefined);
    }
  }
  for (const role of ['一二', '布布']) {
    assert.ok(supplement.some(row => row.role === role && row.usage === '音效'));
    assert.ok(supplement.some(row => row.role === role && row.usage === '常用语' && row.samples >= 2 * rate));
  }
  const script = text('小布一二台本.txt');
  assert.equal(script, lines.join('\n'));
  assert.equal(formatScript(parseScript(script)), script);
});

test('指定短链的两轮问答保留原片间隔，字幕、单句采样和对照候选可追溯', () => {
  assert.equal(reference.shareUrl, 'https://v.douyin.com/bIXUoIrSeuQ/');
  assert.equal(reference.author, '布耶二');
  assert.match(reference.soundId, /^\d+$/);
  const mix = decodeWav(read(reference.mix));
  const blocks = [];
  let last = 0;
  assert.deepEqual(reference.sequence.map(r => r.id), ['D01', 'D02', 'D01', 'D03', 'D04']);
  for (const { id, start, end } of reference.sequence) {
    const row = reference.clips.find(item => item.id === id);
    assert.ok(start >= last && end - start === row.samples, id);
    assert.ok(row.occurrencesMs.includes(start * 1000 / rate + 30));
    assert.ok(mix.subarray(last, start).every(sample => sample === 0), id);
    assert.deepEqual(mix.subarray(start, end), decodeWav(read(row.wav)), id);
    blocks.push([blocks.length + 1, stamp(start) + ' --> ' + stamp(end), row.role + '：' + row.text].join('\n'));
    last = end;
  }
  assert.ok(mix.subarray(last).every(sample => sample === 0));
  assert.equal(text('抖音对照/两轮问答.srt'), blocks.join('\n\n'));
  const candidates = reference.candidates.map(id => clips.find(row => row.id === id));
  assert.equal(new Set(candidates).size, 12);
  for (const role of ['一二', '布布']) assert.equal(candidates.filter(row => row.role === role).length, 6);
});

test('抖音选集可追溯到原片，单句、专辑时间轴和台本相互对应', () => {
  const rows = clips.filter(row => row.platform === '抖音');
  assert.deepEqual(rows.map(({ id }) => id), Array.from({ length: 120 }, (_, i) => 'P' + (61 + i)));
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
  assert.equal(formatScript(parseScript(lines.join('\n'))), lines.join('\n'));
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
    const paired = [...clips, ...supplement].find(row => row.id === item.suggestion);
    assert.equal(paired.kind, '公开剪辑');
    assert.equal(paired.text, item.line);
  }
  for (const item of online) {
    assert.ok(item.topic && !item.mp4);
    assert.equal(new URL(item.url).hostname, 'www.bilibili.com');
  }
});
