import { avatars, effects, builtins } from './registry.js';
import { speechText } from './text.js';
import { decodeWav, rate, wav } from './wav.js';

const reserved = new Set(builtins.map(({ id }) => id));
const clean = (s) => typeof s === 'string' ? s.trim() : '';
export const maxPackBytes = 1100000;

export function validateVoice(raw) {
  if (raw?.type !== '12bb-voice' || raw.version !== 1) throw Error('需要第 1 版 12bb 声音包。');
  const { id, speed, pitch, effect, avatar, tags } = raw;
  if (typeof id !== 'string' || !/^v-[a-z0-9-]{1,62}$/.test(id) || reserved.has(id)) throw Error('声音 ID 无效。');
  const name = clean(raw.name);
  if (!name || name.length > 16 || /[:：\\<>/\x00-\x1f]/.test(name)) {
    throw Error('请填写 1 至 16 字的名称，避开冒号、斜杠和尖括号。');
  }
  const transcript = clean(raw.transcript);
  if (transcript.length > 160 || !/[一-龥]/.test(transcript) || !speechText(transcript).length) {
    throw Error('请填写与录音一致的中文逐字稿，最多 160 字。');
  }
  if (!Array.isArray(tags) || tags.length > 5 || tags.some((t) => !clean(t) || t.length > 10)) {
    throw Error('最多 5 个标签，每个限 10 字。');
  }
  if (!Number.isFinite(speed) || speed < 0.75 || speed > 1.25 || !Number.isInteger(pitch) ||
      Math.abs(pitch) > 6 || typeof effect !== 'string' || !Object.hasOwn(effects, effect) || !avatars.includes(avatar)) {
    throw Error('请检查音调、语速、效果和头像。');
  }
  return { type: '12bb-voice', version: 1, id, name, transcript, speed, pitch, effect, avatar,
    tags: [...new Set(tags.map(clean))] };
}

export function checkSamples(samples) {
  if (!(samples instanceof Float32Array) || samples.length < rate * 2 || samples.length > rate * 15) {
    throw Error('请提供 2 至 15 秒的单人录音。');
  }
  let sum = 0, power = 0;
  for (const s of samples) { sum += s; power += s * s; }
  const variance = power / samples.length - (sum / samples.length) ** 2;
  if (!Number.isFinite(variance) || variance < 0.000001) throw Error('录音过轻或没有声音，请更换录音。');
  return samples;
}

export async function encodeVoicePack(profile, samples) {
  const valid = validateVoice(profile);
  const bytes = new Uint8Array(await wav(checkSamples(samples)).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { ...valid, wavBase64: btoa(binary) };
}

export function decodeVoicePack(raw) {
  const profile = validateVoice(raw);
  const data = raw.wavBase64;
  if (typeof data !== 'string' || data.length > maxPackBytes || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    throw Error('声音包缺少有效的 WAV 录音。');
  }
  let bytes;
  try { bytes = Uint8Array.from(atob(data), (s) => s.charCodeAt(0)); }
  catch { throw Error('参考录音已损坏。'); }
  return { profile, samples: checkSamples(decodeWav(bytes)) };
}

export async function convertRecording(file) {
  if (!file?.size || file.size > 16 * 1024 * 1024) throw Error('录音为空或超过 16 MB。');
  const bytes = await file.arrayBuffer();
  let samples;
  try { samples = decodeWav(bytes); }
  catch {
    // Browser decoding resamples to the context rate. Avoid a second resampling pass.
    const context = new OfflineAudioContext(1, 1, rate);
    let decoded;
    try { decoded = await context.decodeAudioData(bytes); }
    catch { throw Error('浏览器无法解码，请换用 WAV 或 MP3 文件。'); }
    if (decoded.duration > 15) throw Error('参考录音最长 15 秒。');
    samples = new Float32Array(decoded.length);
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      const channel = decoded.getChannelData(c);
      for (let i = 0; i < samples.length; i++) samples[i] += channel[i] / decoded.numberOfChannels;
    }
    // Round-trip once so previews, local storage and exported packs have identical PCM.
    samples = decodeWav(await wav(samples).arrayBuffer());
  }
  return checkSamples(samples);
}
