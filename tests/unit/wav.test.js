import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeWav, rate, wav } from '../../src/audio/wav.js';

const asset = (path) => readFileSync(new URL('../../assets/' + path, import.meta.url));

test('自我介绍的 LIST 元数据不会被当作采样点，两段示例也能解码', () => {
  const references = { yier: 175200, bubu: 168000 };
  for (const [actor, length] of Object.entries(references)) {
    const bytes = asset('一二布布声音/' + actor + '_self_introduction.wav');
    const samples = decodeWav(bytes);
    assert.ok(samples instanceof Float32Array);
    assert.equal(samples.length, length);
    assert.ok(samples.some((s) => Math.abs(s) > 0.1));
    const demo = decodeWav(asset('录音棚示例/' + actor + '.wav'));
    assert.ok(demo.length > rate && demo.some((s) => Math.abs(s) > 0.1));
  }
});

test('导出 24 kHz 单声道 PCM WAV，过载时限幅，往返误差不超过两个量化步长', async () => {
  const input = Float32Array.of(-2, -1, -0.5, 0, 0.5, 1, 2);
  const blob = wav(input);
  assert.equal(blob.type, 'audio/wav');
  const buffer = await blob.arrayBuffer();
  const view = new DataView(buffer);
  assert.equal(rate, 24000);
  assert.equal(view.getUint32(4, true), buffer.byteLength - 8);
  assert.equal(view.getUint32(28, true), rate * 2);
  assert.equal(view.getUint32(40, true), input.length * 2);
  const decoded = decodeWav(buffer);
  assert.equal(decoded.length, input.length);
  input.forEach((value, i) => {
    const clipped = Math.min(1, Math.max(-1, value));
    assert.ok(Math.abs(decoded[i] - clipped) < 2 / 32768);
  });
});

test('预录的 PCM16 再次导出不会降低电平或改变采样值', async () => {
  const samples = Float32Array.from({ length: 65536 }, (_, i) => (i - 32768) / 32768);
  assert.deepEqual(decodeWav(await wav(samples).arrayBuffer()), samples);
});

test('跳过奇数长度的可选块及对齐字节，支持具有偏移量的字节视图', async () => {
  const base = Buffer.from(await wav([0, 0.5]).arrayBuffer());
  const junk = Buffer.concat([Buffer.from('JUNK'), Buffer.from([1, 0, 0, 0, 42, 0])]);
  const bytes = Buffer.concat([
    Buffer.alloc(3),
    base.subarray(0, 12),
    junk,
    base.subarray(12),
  ]).subarray(3);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  assert.deepEqual(decodeWav(bytes), Float32Array.of(0, 0.5));
});

test('拒绝截断文件、错误格式以及越界或缺失的音频块', async () => {
  const bytes = Buffer.from(await wav([1, 0]).arrayBuffer());
  assert.throws(() => decodeWav(Buffer.alloc(0)), /RIFF/);
  assert.throws(() => decodeWav(bytes.subarray(0, -1)), /长度/);
  for (const [offset, value] of [
    [20, 3],
    [22, 2],
    [24, 44100],
    [32, 4],
    [34, 8],
  ]) {
    const invalid = Buffer.from(bytes);
    invalid.writeUInt16LE(value, offset);
    assert.throws(() => decodeWav(invalid), /PCM/);
  }
  bytes.writeUInt32LE(0xffffffff, 40);
  assert.throws(() => decodeWav(bytes), /长度/);
  bytes.writeUInt32LE(28, 4);
  assert.throws(() => decodeWav(bytes), /缺少/);
});
