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
  const lines = [];
  for (const row of clips) {
    assert.ok(row.source && row.url && row.note, row.id);
    assert.ok(read(row.art).length > 0, row.id);
    if (row.kind === '项目录音') assert.ok(read(row.url).length > 0);
    else assert.equal(new URL(row.url).protocol, 'https:');
    if (row.kind !== '合成试配') {
      const [start, end] = row.sourceMs;
      assert.ok(start >= 0 && end > start, row.id);
    }
    if (row.transcription !== '拟声标记') lines.push(row.role + '：' + row.text);
  }
  const script = text('录音棚台本.txt');
  assert.equal(script, lines.join('\n'));
  assert.equal(formatScript(parseScript(script)), script);
});

test('口头禅逐句音频不重复，连听轨与字幕按采样位置对齐', () => {
  assert.equal(catalog.sampleRate, rate);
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
    assert.ok(start >= last && end - start === samples.length, id);
    assert.ok(mix.subarray(last, start).every(sample => sample === 0), id);
    assert.deepEqual(mix.subarray(start, end), samples, id);
    last = end;
    blocks.push([blocks.length + 1, stamp(start) + ' --> ' + stamp(end), row.role + '：' + row.text].join('\n'));
  }
  assert.equal(last, mix.length);
  assert.equal(text('逐句连听.srt'), blocks.join('\n\n'));
});
