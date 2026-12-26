import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { finishVoice, preparePrompt, trimMargins } from '../../src/audio/voice.js';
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
    assert.ok(Math.abs(rms(preparePrompt(ref, actor)) - 0.105) < 1e-6);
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

test('一二提示音在末尾气声前淡出，并留出静音，布布和更换后的干净录音不裁剪', () => {
  const yier = asset('一二布布声音/yier_self_introduction.wav');
  const bubu = asset('一二布布声音/bubu_self_introduction.wav');
  const prompt = preparePrompt(yier, 'yier');
  const end = Math.round(7.22 * rate);
  const fade = Math.round(0.025 * rate);
  assert.equal(prompt.length, end + Math.round(0.16 * rate));
  assert.ok(prompt.subarray(end - 1).every((x) => x === 0));
  const gain = rms(prompt.subarray(0, rate)) / rms(yier.subarray(0, rate));
  for (const i of [0, fade / 2, fade - 1]) {
    const expected = yier[end - fade + i] * gain * (1 + Math.cos((Math.PI * i) / (fade - 1))) / 2;
    assert.ok(Math.abs(prompt[end - fade + i] - expected) < 1e-6);
  }
  assert.deepEqual(preparePrompt(bubu, 'bubu'), preparePrompt(bubu));
  yier.fill(0.25, end);
  assert.deepEqual(preparePrompt(yier, 'yier'), preparePrompt(yier));
  yier.fill(0, end);
  assert.deepEqual(preparePrompt(yier, 'yier'), preparePrompt(yier));
  assert.equal(preparePrompt(yier.subarray(0, end), 'yier').length, end);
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
  assert.ok(span(y) > 8 && span(y) < span(speech) - 3);
  assert.ok(rms(y.slice(11520, 12480)) < 1e-5);
});

function band(samples, hz) {
  let sin = 0,
    cos = 0;
  for (let i = 10800; i < 13200; i++) {
    sin += samples[i] * tone(hz, i);
    cos += samples[i] * Math.cos((2 * Math.PI * hz * i) / rate);
  }
  return 20 * Math.log10(Math.hypot(sin, cos));
}

test('相对基音轻压中高频尖锐声，保留中频', () => {
  const x = second((i) => 0.25 * tone(400, i) + 0.05 * (tone(1200, i) + tone(3750, i)));
  const y = finishVoice(x);
  const gain = (hz) => band(y, hz) - band(x, hz);
  const cut = gain(400) - gain(3750);
  assert.ok(cut > 1.8 && cut < 2.5);
  assert.ok(Math.abs(gain(1200) - gain(400)) < 0.4);
});

test('抑制突出的高频嘶声，保留同一时刻的中频人声', () => {
  const x = second((i) => 0.25 * tone(400, i) + (i > 9000 && i < 15000 ? 0.22 * tone(8400, i) : 0));
  const y = finishVoice(x);
  assert.ok(band(y, 8400) < band(x, 8400) - 8);
  assert.ok(Math.abs(band(y, 400) - band(x, 400)) < 3);
});

test('静音只处理首尾，保留声母、末尾余音和所有句中空白', () => {
  const input = new Float32Array(rate);
  const speech = second((i) => tone(288, i)).subarray(0, rate * 0.2);
  input.set(speech, rate * 0.2);
  input.set(speech, rate * 0.6);
  const before = input.slice();
  const output = trimMargins(input);
  assert.deepEqual(input, before);
  assert.deepEqual(output, input.subarray(rate * 0.16, rate * 0.86));
  assert.deepEqual(trimMargins(new Float32Array(rate)), new Float32Array(rate));
  assert.deepEqual(trimMargins(speech), speech);
});

test('裁剪保留轻声起音和尾音，不会把微弱的辅音当成空白', () => {
  const input = new Float32Array(rate);
  input.fill(0.004, rate * 0.2, rate * 0.8);
  input.fill(0.2, rate * 0.3, rate * 0.7);
  assert.deepEqual(trimMargins(input), input.subarray(rate * 0.16, rate * 0.86));
  assert.equal(trimMargins(new Float32Array()).length, 0);
});

test('收住末尾 10 到 15 毫秒的突发声，保持尾字主体音量和短音频有效', () => {
  const x = second((i) => 0.2 * tone(400, i));
  const ms = rate / 1000;
  for (let i = x.length - 15 * ms; i < x.length - 10 * ms; i++) x[i] *= 3;
  const y = finishVoice(x);
  const vowel = db(y.subarray(-150 * ms, -50 * ms));
  assert.ok(Math.abs(vowel - db(y.subarray(100 * ms, 500 * ms))) < 1);
  assert.ok(db(y.subarray(-15 * ms, -10 * ms)) < vowel - 2);
  for (const n of [1, 2, 3, 200]) {
    const short = finishVoice(x.slice(1, 1 + n));
    assert.equal(short.length, n);
    assert.ok(short.every(Number.isFinite));
  }
});

test('新配音单独校正两个角色的音色，预制示例沿用原有处理', () => {
  const x = second((i) => 0.25 * tone(400, i) + 0.05 * (tone(2000, i) + tone(3100, i)));
  const reference = finishVoice(x);
  const delta = (who, hz) => {
    const voice = finishVoice(x, who);
    return band(voice, hz) - band(reference, hz) - (band(voice, 400) - band(reference, 400));
  };
  assert.ok(delta('yier', 2000) > 1.5);
  assert.ok(delta('bubu', 3100) < -1);
  assert.deepEqual(finishVoice(x), reference);
});
