import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { checkVoice } from '../../scripts/check-voices.js';
import { decodeWav, rate } from '../../src/audio/wav.js';

const demo = fileURLToPath(new URL('../../assets/录音棚示例/forest.wav', import.meta.url));
const ms = rate / 1000;
const issue = (report, code) => report.issues.find((item) => item.code === code);

// A changing pitch with 10 ms fades, quantized like decoded WAV input.
function phrase() {
  return Float32Array.from({ length: 500 * ms }, (_, i) => {
    const gain = 0.3 * Math.min(1, i / (10 * ms), (500 * ms - i - 1) / (10 * ms));
    return Math.round(gain * Math.sin(0.05 * i + 0.000001 * i * i) * 32768) / 32768;
  });
}

test('预制对白、默认句间停顿和首尾留白可通过检查，过长的内部停顿单独复听', () => {
  const report = checkVoice(decodeWav(readFileSync(demo)));
  assert.equal(report.status, 'pass');
  assert.ok(report.peakDb < -0.9 && report.rmsDb < -10);
  for (const gap of [300, 750]) {
    const track = new Float32Array((3000 + gap) * ms);
    track.set(phrase(), 1000 * ms);
    track.set(phrase(), (1500 + gap) * ms);
    const result = checkVoice(track);
    assert.equal(result.status, gap === 300 ? 'pass' : 'review');
    assert.equal(result.longestPauseMs, gap);
    if (gap > 600) assert.equal(issue(result, 'pause').atMs, 1500);
  }
});

test('连续满幅和静音未通过，单点满幅、孤立爆点和硬截尾标记复听', () => {
  assert.equal(checkVoice(new Float32Array(rate)).status, 'fail');
  const faint = checkVoice(phrase().map((s) => Math.round(s * 100) / 32768));
  assert.equal(faint.status, 'review');
  assert.ok(issue(faint, 'quiet'));
  for (const limit of [-1, 32767 / 32768]) {
    const x = phrase();
    x[1000] = limit;
    assert.equal(checkVoice(x).status, 'review');
    x.fill(limit, 1000, 1003);
    const result = checkVoice(x);
    assert.equal(result.status, 'fail');
    assert.ok(issue(result, 'clipped'));
  }
  const x = phrase();
  x[250 * ms] = 0.78;
  x[x.length - 1] = 0.15;
  const report = checkVoice(x);
  assert.equal(report.status, 'review');
  assert.equal(issue(report, 'click').atMs, 250);
  assert.ok(issue(report, 'edge'));
});

test('语音中间突然归零与连续重复缓冲块分别定位，保留原始采样', () => {
  const x = phrase();
  x.fill(0, 250 * ms, 258 * ms);
  const saved = x.slice();
  const report = checkVoice(x);
  assert.deepEqual(x, saved);
  assert.equal(report.status, 'review');
  assert.deepEqual(issue(report, 'dropout'), { code: 'dropout', atMs: 250, durationMs: 8 });
  for (const length of [128, 741, 4096]) {
    const repeated = phrase();
    const start = 250 * ms + 1;
    repeated.copyWithin(start, start - length, start);
    const result = checkVoice(repeated);
    assert.equal(result.status, 'review');
    assert.equal(issue(result, 'repeat').atMs, 250);
    assert.equal(issue(result, 'repeat').durationMs, Math.round(length / ms));
  }
});

test('批量 JSON 报告保留错误文件及其后的正常结果', () => {
  const script = fileURLToPath(new URL('../../scripts/check-voices.js', import.meta.url));
  const run = spawnSync(process.execPath, [script, '--json', script, demo], { encoding: 'utf8' });
  assert.equal(run.status, 1, run.stderr);
  const [bad, good] = JSON.parse(run.stdout);
  assert.equal(bad.status, 'fail');
  assert.match(bad.error, /WAVE/);
  assert.equal(good.status, 'pass');
  assert.equal(good.file, demo);
});
