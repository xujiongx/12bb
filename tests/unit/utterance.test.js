import assert from 'node:assert/strict';
import test from 'node:test';
import { assessSpeech, modelSpeed, reference, synthesize } from '../../src/audio/utterance.js';
import { shortenPauses } from '../../src/audio/voice.js';
import { rate } from '../../src/audio/wav.js';
import { inlineAssets } from '../fixtures/inline-assets.js';

const assets = inlineAssets();
const { clips, transcripts } = await import('../../src/audio/recordings.js');
assets.deregister();

const sine = (seconds, hz = 240, amplitude = 0.1) =>
  Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) =>
    amplitude * Math.sin((2 * Math.PI * hz * i) / rate),
  );

function hiss() {
  let n = 120031;
  return Float32Array.from({ length: rate }, () => {
    n = (1664525 * n + 1013904223) >>> 0;
    return (n / 2 ** 32 - 0.5) * 0.02;
  });
}

function clean() {
  const voice = new Float32Array(rate);
  voice.set(sine(0.8, 220));
  return voice;
}

test('短参考音只取自然结束的前半段，替换录音不会误切', () => {
  const yier = clips.yier;
  const short = reference(yier, transcripts.yier, 'yier', true);
  const full = reference(yier, transcripts.yier, 'yier', false);
  assert.ok(short.audio.length < full.audio.length);
  assert.match(short.text, /大家好，我叫一二。/);
  assert.match(short.text, /一二。$/);

  const replacement = yier.slice();
  replacement[replacement.length / 5] += 1e-5;
  const untouched = reference(replacement, transcripts.yier, 'yier', true);
  assert.equal(untouched.audio.length, full.audio.length);
  assert.equal(untouched.text, transcripts.yier);
  const edited = transcripts.bubu.replace('一二宝', '一二');
  const changed = reference(clips.bubu, edited, 'bubu', true);
  assert.equal(changed.text, edited);
  assert.equal(changed.audio.length, clips.bubu.length);
  const bubu = reference(clips.bubu, transcripts.bubu, 'bubu', true);
  assert.equal(bubu.audio.length, 4.5 * rate);
  assert.equal(bubu.text, '大家好，我叫布布。上个视频，一二宝做了自我介绍。');
});

test('速度折算在短句和长句上都保持正值，滑块方向正确', () => {
  const prompt = { audio: sine(4.5), text: '大家好，我叫布布。上个视频，一二宝做了自我介绍。' };
  const short = [0.8, 1, 1.2].map((speed) => modelSpeed('好呀。', prompt, speed, false));
  assert.ok(short.every((value) => Number.isFinite(value) && value > 0));
  assert.ok(short[0] < short[1] && short[1] < short[2]);
  // Even with just one target token the encoder must retain time after
  // dropping the prompt. The old direct speed of 1.2 left a negative budget.
  const total = 4.5 * (1 + 1 / 43);
  assert.ok(total / 1.2 - 4.5 < 0);
  assert.ok(total / modelSpeed('嗯。', prompt, 1.2, false) - 4.5 > 0.5);
  const long = modelSpeed('今天我们一起去草莓园里摘草莓。', prompt, 1, false);
  assert.ok(long > 0 && long < 1.5);
});

test('空音频换完整参考重试，连续噪声拒绝返回，中止不再重试', async () => {
  const prompt = clips.bubu;
  let calls = 0;
  const stable = clean();
  const output = await synthesize('好呀', 'bubu', 1, prompt, transcripts.bubu, async (text, config) => {
    calls++;
    assert.equal(text, '好呀。');
    assert.ok(config.speed > 0);
    assert.equal(config.referenceText === transcripts.bubu, calls === 2);
    assert.equal(config.numSteps, 8);
    assert.equal(config.extra.guidance_scale, 2.5);
    return calls === 1 ? new Float32Array() : stable;
  });
  assert.ok(output.length > 0);
  assert.equal(calls, 2);

  calls = 0;
  await assert.rejects(
    synthesize('嗯', 'bubu', 1, prompt, transcripts.bubu, async () => {
      calls++;
      return hiss();
    }),
    /未能生成清晰人声/,
  );
  assert.equal(calls, 3);

  calls = 0;
  const abort = new DOMException('取消', 'AbortError');
  await assert.rejects(
    synthesize('嗯', 'bubu', 1, prompt, transcripts.bubu, async () => {
      calls++;
      throw abort;
    }),
    abort,
  );
  assert.equal(calls, 1);
});

test('句内过长静音会缩短，短停顿和全静音保持不变', () => {
  const a = sine(0.2), b = sine(0.2);
  const input = new Float32Array(a.length + Math.round(0.6 * rate) + b.length);
  input.set(a);
  input.set(b, a.length + Math.round(0.6 * rate));
  const output = shortenPauses(input, true);
  assert.ok(output.length < input.length - Math.round(0.15 * rate));
  assert.ok(output.some((x) => Math.abs(x) > 0.05));
  assert.ok(output.every(Number.isFinite));

  const shortGap = new Float32Array(a.length + Math.round(0.2 * rate) + b.length);
  shortGap.set(a);
  shortGap.set(b, a.length + Math.round(0.2 * rate));
  assert.equal(shortenPauses(shortGap, true).length, shortGap.length);
  assert.equal(shortenPauses(new Float32Array(rate), true).length, rate);
});

test('语音质量拒绝噪声、直流信号、明显爆尾，优先采用正常收尾的语音', async () => {
  const burst = sine(1, 240);
  for (let i = burst.length - 0.025 * rate; i < burst.length; i++) burst[i] *= 6;
  for (const x of [hiss(), new Float32Array(rate).fill(0.2), burst]) {
    assert.equal(assessSpeech(x, 2, 1), Infinity);
  }
  const calls = [];
  const result = await synthesize('今天一起去公园吗？', 'yier', 1, clips.yier, transcripts.yier,
    async (line, config, attempt) => {
      assert.equal(line, '今天一起去公园吗？');
      assert.equal(config.extra.guidance_scale, 3);
      assert.equal(config.referenceText === transcripts.yier, attempt === 1);
      calls.push(attempt);
      return attempt === 1 ? burst : clean();
    });
  assert.deepEqual(calls, [1, 2]);
  assert.equal(assessSpeech(result, 8, 1), 0);
});

test('稳定人声一次通过，不会因尾部逗号多读一个标点', async () => {
  let calls = 0;
  await synthesize('等一下，', 'yier', 1, clips.yier, transcripts.yier, async (line) => {
    calls++;
    assert.equal(line, '等一下。');
    return clean();
  });
  assert.equal(calls, 1);
});

test('只压缩多个超长句内空白，保留首尾和弱音，拼接无突跳', () => {
  const ms = rate / 1000;
  const input = new Float32Array(3 * rate);
  for (const start of [600, 1400, 2200]) input.set(sine(0.2), start * ms);
  input.fill(0.0003, 800 * ms, 1100 * ms);
  input.fill(-0.0003, 1100 * ms, 1400 * ms);
  const original = input.slice();
  for (const punctuated of [true, false]) {
    const kept = punctuated ? 360 : 220;
    const out = shortenPauses(input, punctuated);
    assert.equal(out.length, (3000 - 2 * (600 - kept)) * ms);
    assert.deepEqual(out.slice(0, 800 * ms), input.slice(0, 800 * ms));
    assert.deepEqual(out.slice(-800 * ms), input.slice(-800 * ms));
    const gap = out.subarray(800 * ms, (800 + kept) * ms);
    assert.ok(gap.every((v, i) => !i || Math.abs(v - gap[i - 1]) < 0.00001));
  }
  assert.deepEqual(input, original);
  input.fill(0.005, 800 * ms, 2200 * ms);
  assert.equal(shortenPauses(input, false), input);
  assert.equal(shortenPauses(new Float32Array(), false).length, 0);
});

test('布布开头的长空白收至 80 毫秒，两个字之后的逗号及其他称呼不变', async () => {
  const ms = rate / 1000;
  const input = new Float32Array(1630 * ms);
  input.set(sine(0.22), 40 * ms);
  input.set(sine(0.25), 670 * ms);
  input.set(sine(0.42), 1150 * ms);
  const render = line => synthesize(line, 'custom', 1, clean(), '你好呀。', async () => input);
  const result = await render('布布，你好！');
  assert.equal(result.length, input.length - 330 * ms);
  assert.deepEqual(result.slice(0, 300 * ms), input.slice(0, 300 * ms));
  assert.deepEqual(result.slice(340 * ms), input.slice(670 * ms));
  assert.deepEqual(await render('布，布，你好！'), input);
  assert.deepEqual(await render('宝宝，你好！'), input);
  const normal = new Float32Array(1200 * ms);
  normal.set(sine(0.45), 40 * ms);
  normal.set(sine(0.4), 715 * ms);
  assert.equal(shortenPauses(normal, true, true), normal);
  const separate = normal.slice();
  separate.fill(0, 145 * ms, 190 * ms);
  assert.equal(shortenPauses(separate, true, true, 0.6), separate);
});

test('孤立爆点和持续强嘶声会触发重选，短促辅音可正常通过', async () => {
  const click = clean();
  click[rate / 4] = 0.85;
  const noise = hiss().map(v => 15 * v);
  const withNoise = duration => {
    const x = clean();
    x.set(noise.subarray(0, duration * rate), rate / 4);
    return x;
  };
  assert.equal(assessSpeech(click, 4, 1), Infinity);
  assert.equal(assessSpeech(withNoise(0.05), 4, 1), 0);
  for (const take of [click, withNoise(0.175)]) {
    let attempts = 0;
    const result = await synthesize('说声晚安', 'custom', 1, clean(), '你好呀。',
      async () => ++attempts === 1 ? take : clean());
    assert.equal(attempts, 2);
    assert.deepEqual(result, clean().slice(0, 0.86 * rate));
  }
});

test('弱电平的持续尖音提示重选，短音与低声尾韵仍保留', () => {
  const withTone = (duration, hz) => {
    const samples = clean();
    samples.set(sine(duration, hz, 0.01), rate / 4);
    return samples;
  };
  assert.ok(assessSpeech(withTone(0.2, 1680), 4, 1) >= 1);
  assert.equal(assessSpeech(withTone(0.075, 1680), 4, 1), 0);
  assert.equal(assessSpeech(withTone(0.2, 350), 4, 1), 0);
});
