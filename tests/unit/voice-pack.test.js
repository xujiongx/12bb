import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeVoicePack, encodeVoicePack, validateVoice, checkSamples } from '../../src/audio/voice-pack.js';
import { effects, listVoices, getVoice, checkName, newVoiceId } from '../../src/audio/registry.js';
import { addBundledVoice, storedSamples } from '../../src/audio/library.js';
import { stylize } from '../../src/audio/effects.js';
import { assessSpeech, synthesize } from '../../src/audio/utterance.js';
import { rate } from '../../src/audio/wav.js';
import { builtInCharacters } from '../../src/characters/profiles.js';

const profile = {
  type: '12bb-voice', version: 1, name: '老橡树', id: newVoiceId(), avatar: 'leaf',
  transcript: '太阳出来了。', pitch: 0, speed: 1, effect: 'dry', tags: ['森林'],
};
const tone = (hz) => Float32Array.from({ length: 2 * rate }, (_, i) => 0.1 * Math.sin(i * 2 * Math.PI * hz / rate));

test('声音包传递 PCM16 和纯数据，拒绝占用内置声音、非法参数或无效录音', async () => {
  const audio = tone(245);
  const raw = await encodeVoicePack(profile, audio);
  const { profile: valid, samples } = decodeVoicePack({ ...raw, source: 'bubu', builtin: true, revision: 0 });
  assert.deepEqual(valid, profile);
  assert.equal(samples.length, audio.length);
  assert.ok(samples.every((v, i) => Math.abs(v - audio[i]) <= 1 / 32768));
  for (const patch of [{ id: 'bubu' }, { id: '__proto__' }, { pitch: NaN }, { speed: '1' },
    { effect: 'toString' }, { name: '跑：步' }, { name: '<img>' }, { transcript: '----' },
    { tags: [true] }, { avatar: ['leaf'] }, { version: 3 }, { type: '12bb-character' }]) {
    assert.throws(() => validateVoice({ ...profile, ...patch }));
  }
  assert.throws(() => decodeVoicePack({ ...raw, wavBase64: 'broken' }));
  assert.throws(() => checkSamples(new Float32Array(rate)));
  assert.throws(() => checkSamples(new Float32Array(2 * rate).fill(0.35)));
  assert.throws(() => checkSamples(new Float32Array(2 * rate).fill(NaN)));
  assert.throws(() => checkName({ ...profile, name: '一二' }));
  addBundledVoice(raw);
  const installed = getVoice(profile.id);
  assert.equal(installed.builtin, true);
  assert.deepEqual(await storedSamples(installed), samples);
  assert.throws(() => addBundledVoice(raw));
});

test('所有预设角色可关联声音，风格处理不修改源录音', () => {
  for (const { voiceId } of builtInCharacters) assert.ok(getVoice(voiceId));
  for (const entry of listVoices()) assert.ok(Object.hasOwn(effects, entry.effect));
  const input = tone(260);
  const original = input.slice();
  assert.equal(stylize(input, profile), input);
  assert.ok(stylize(input, { ...profile, pitch: 3 }).length < input.length);
  for (const effect of Object.keys(effects).slice(1)) {
    const out = stylize(input, { pitch: -3, effect });
    assert.ok(out.every(Number.isFinite));
    assert.notDeepEqual(out, input);
  }
  assert.deepEqual(input, original);
});

test('新增音色保持参考音原采样和低音区，原两位角色的调音不外溢', async () => {
  const input = tone(110);
  const spoken = tone(110);
  spoken.fill(0, -rate / 5);
  assert.ok(Number.isFinite(assessSpeech(spoken, 4, 1, true)));
  const result = await synthesize('你好呀', profile.id, 1, input, profile.transcript, async (_, config) => {
    assert.deepEqual(config.referenceAudio, input);
    assert.equal(config.referenceText, profile.transcript);
    return spoken;
  });
  assert.deepEqual(result.subarray(0, rate), spoken.subarray(0, rate));
});
