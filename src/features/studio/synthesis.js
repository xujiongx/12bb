import { speak } from '../../audio/engine.js';
import { finishVoice } from '../../audio/voice.js';
import { compose, demos, recordedLines } from './demos.js';

export function createSynthesis(collection = demos) {
  const take = recordedLines(collection);
  const cache = new Map();
  const cacheKey = (who, text, speed) => JSON.stringify([who, text, Number(speed)]);
  async function render(plan, { speed, gap }, onProgress) {
    const count = plan.reduce((n, p) => n + p.parts.length, 0);
    let done = 0;
    const rendered = [];
    for (const { who, parts, row } of plan) {
      const audio = [];
      for (const text of parts) {
        const id = cacheKey(who, text, speed);
        const ready = +speed === 1 && take(who, text);
        if (!ready && !cache.has(id)) {
          const progress = (fraction) => onProgress(fraction, who, done + 1, count);
          progress(0);
          const samples = await speak(text, who, +speed, progress);
          cache.set(id, finishVoice(samples));
          if (cache.size > 64) cache.delete(cache.keys().next().value);
        }
        audio.push({ who, audio: ready || cache.get(id) });
        done++;
      }
      rendered.push({
        who,
        row,
        audio: audio.length === 1 ? audio[0].audio : compose(audio, 0.12).samples,
      });
    }
    return compose(rendered, +gap);
  }
  return { render };
}
