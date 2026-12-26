import { speak, resolveVoice } from './synthesizer.js';
import { finishVoice } from './voice.js';
import { speechText } from './text.js';
import { getVoice } from './registry.js';
import { decodeVoicePack } from './voice-pack.js';
import { rate, wav } from './wav.js';

// One utterance, same processing for the library's audition and the portable SDK.
export async function renderLine(draft, text, speed = 1, progress = () => {}) {
  if (typeof text !== 'string' || text.length > 120 || !speechText(text).length) throw Error('请填写 1 至 120 字台词。');
  if (!Number.isFinite(speed) || speed < 0.75 || speed > 1.25) throw Error('语速应在 0.75 至 1.25 之间。');
  const parts = speechText(text);
  const chunks = [];
  const { id } = draft.profile;
  for (const [index, part] of parts.entries()) {
    const report = (fraction, attempt) => progress({ fraction, attempt, index: index + 1, count: parts.length });
    const samples = await speak(part, id, speed, report, draft);
    chunks.push(finishVoice(samples, id));
    if (index < parts.length - 1) {
      const gap = /[。！？]$/.test(part) ? 0.18 : part.endsWith('，') ? 0.1 : 0.04;
      chunks.push(new Float32Array(Math.round(gap * rate)));
    }
  }
  const output = new Float32Array(chunks.reduce((n, chunk) => n + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
  return output;
}

export async function generateVoice({ voice, text, speed, onProgress }) {
  const draft = typeof voice === 'string' ? await resolveVoice(getVoice(voice)) : decodeVoicePack(voice);
  return wav(await renderLine(draft, text, speed, onProgress));
}
