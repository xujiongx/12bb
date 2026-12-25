import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { finishVoice, preparePrompt } from '../../src/audio/voice.js';
import { decodeWav, rate } from '../../src/audio/wav.js';

const asset = (path) => decodeWav(readFileSync(new URL('../../assets/' + path, import.meta.url)));
const tone = (hz, i) => Math.sin((2 * Math.PI * hz * i) / rate);
const second = (f) => Float32Array.from({ length: rate }, (_, i) => f(i));
const rms = (x) => Math.sqrt(x.reduce((sum, s) => sum + s * s, 0) / x.length);
const db = (x) => 20 * Math.log10(rms(x));

test('只调整送进模型的副本，原声和示例源文件保持不变', () => {
  const levels = [];
  for (const actor of ['yier', 'bubu']) {
    const ref = asset('一二布布声音/' + actor + '_self_introduction.wav');
    const original = ref.slice();
    assert.ok(Math.abs(rms(preparePrompt(ref)) - 0.105) < 1e-6);
    assert.deepEqual(ref, original);
    const demo = asset('录音棚示例/' + actor + '.wav');
    const dry = demo.slice();
    const output = finishVoice(demo);
    assert.deepEqual(demo, dry);
    assert.equal(output.length, dry.length);
    assert.ok(db(output) > -17 && db(output) < -12);
    levels.push(db(output));
  }
  assert.ok(Math.abs(levels[0] - levels[1]) < 1);
});

test('弱声不会被个别峰值压低，两句相差 20 dB 时仍能拉齐音量', () => {
  const soft = second((i) => 0.04 * tone(360, i));
  const loud = second((i) => 0.4 * tone(300, i));
  soft[rate / 2] = 1.4;
  const a = finishVoice(soft),
    b = finishVoice(loud);
  assert.ok(Math.abs(db(a) - db(b)) < 1);
  assert.ok(db(a) > -16);
  assert.ok(a.every((v) => Math.abs(v) <= 0.89001));
  assert.ok(a[0] === 0 && a.at(-1) === 0);
  assert.throws(() => finishVoice(new Float32Array(rate)), /没有发出声音/);
});

test('平衡句中强弱，保留抑扬和停顿', () => {
  const speech = second((i) => (i < rate * 0.4 ? 0.1 : i > rate * 0.6 ? 0.42 : 0) * tone(330, i));
  const y = finishVoice(speech);
  const span = (x) => db(x.slice(16800, 21600)) - db(x.slice(2400, 7200));
  assert.ok(span(y) > 2 && span(y) < span(speech) - 3);
  assert.ok(rms(y.slice(11520, 12480)) < 1e-5);
});

test('抑制突出的高频嘶声，保留同一时刻的中频人声', () => {
  const x = second((i) => 0.25 * tone(400, i) + (i > 9000 && i < 15000 ? 0.22 * tone(8400, i) : 0));
  function band(samples, hz) {
    let sin = 0,
      cos = 0;
    for (let i = 10800; i < 13200; i++) {
      sin += samples[i] * tone(hz, i);
      cos += samples[i] * Math.cos((2 * Math.PI * hz * i) / rate);
    }
    return 20 * Math.log10(Math.hypot(sin, cos));
  }
  const y = finishVoice(x);
  assert.ok(band(y, 8400) < band(x, 8400) - 8);
  assert.ok(Math.abs(band(y, 400) - band(x, 400)) < 3);
});
