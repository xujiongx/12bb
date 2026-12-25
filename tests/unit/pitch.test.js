import test from 'node:test';
import assert from 'node:assert/strict';
import { resample } from '../../src/audio/pitch.js';
import { rate } from '../../src/audio/wav.js';

const tone = (frequency) => Float32Array.from({ length: rate }, (_, i) => Math.sin(2 * Math.PI * frequency * i / rate));
const rms = (samples) => Math.sqrt(samples.reduce((p, x) => p + x * x, 0) / samples.length);

for (const pitch of [39, 43]) {
  test('重采样后还原语调与时长，并抑制降采样混叠 ' + pitch + '/50', () => {
    const source = tone(360);
    const lowered = resample(source, 50, pitch);
    assert.equal(lowered.length, Math.ceil(source.length * 50 / pitch));
    const restored = resample(lowered, pitch, 50);
    assert.ok(Math.abs(restored.length - source.length) <= 1);
    assert.ok(rms(source.map((x, i) => restored[i] - x)) < 0.001);
    const highTone = resample(tone(11800), pitch, 50);
    assert.ok(rms(highTone.subarray(50, highTone.length - 50)) < 0.01);
  });
}
