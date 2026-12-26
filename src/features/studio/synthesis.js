import { speak as generateVoice } from '../../audio/engine.js';
import { getVoice } from '../../audio/registry.js';
import { speechText } from '../../audio/text.js';
import { finishVoice } from '../../audio/voice.js';
import { compose, demos, recordedLines } from './demos.js';

export function createSynthesis(collection = demos, speak = generateVoice) {
  const take = recordedLines(collection);
  const cache = new Map();
  // Repeated dialogue shares the normal cache but can be re-recorded independently.
  // Keep only the latest alternate for each live editor row, outside saved drafts.
  const retakes = new WeakMap();
  let revision = 0;
  const cacheKey = (who, text, speed) =>
    JSON.stringify([who, getVoice(who)?.revision, text, Number(speed)]);
  function mixKey(draft) {
    // Voice edits and retakes can change the audio without changing the script.
    return JSON.stringify([
      draft,
      draft.lines.map((line) => [getVoice(line.who)?.revision, retakes.get(line)?.version]),
    ]);
  }
  function canRetake(line, speed) {
    if (!line || (!cache.size && !retakes.has(line))) return false;
    const { who, text } = line;
    const parts = speechText(text);
    if (retakes.get(line)?.key === cacheKey(who, parts, speed)) return true;
    const cached = (part) => cache.has(cacheKey(who, part, speed));
    return (
      parts.some(cached) && parts.every((part) => cached(part) || (+speed === 1 && take(who, part)))
    );
  }
  async function render(plan, { lines, speed, gap }, onProgress, retake = false) {
    if (retake && (plan.length !== 1 || !canRetake(lines?.[plan[0].row], speed))) {
      throw Error('请先生成这一句台词。');
    }
    const count = plan.reduce((n, p) => n + p.parts.length, 0);
    let done = 0;
    const rendered = [];
    for (const { who, parts, row } of plan) {
      const saved = retakes.get(lines?.[row]);
      if (!retake && saved?.key === cacheKey(who, parts, speed)) {
        rendered.push({ who, row, audio: saved.audio });
        done += parts.length;
        continue;
      }
      const audio = [];
      for (const text of parts) {
        const id = cacheKey(who, text, speed);
        let ready = (+speed === 1 && take(who, text)) || (!retake && cache.get(id));
        if (!ready) {
          const progress = (fraction, ...details) => onProgress(fraction, who, done + 1, count, ...details);
          progress(0);
          const samples = await speak(text, who, +speed, progress);
          ready = finishVoice(samples, who);
          if (!retake) {
            cache.set(id, ready);
            if (cache.size > 64) cache.delete(cache.keys().next().value);
          }
        }
        // Avoid inserting a full sentence break at a forced length split.
        const pauseAfter = /[。！？]$/.test(text) ? 0.18 : text.endsWith('，') ? 0.1 : 0.04;
        audio.push({ who, audio: ready, pauseAfter });
        done++;
      }
      rendered.push({
        who,
        row,
        audio: audio.length === 1 ? audio[0].audio : compose(audio, 0).samples,
      });
    }
    const result = compose(rendered, +gap);
    if (retake) {
      // Commit only after the entire line succeeds, including its last chunk.
      const { row, who, parts } = plan[0];
      retakes.set(lines[row], {
        key: cacheKey(who, parts, speed),
        audio: result.samples,
        version: ++revision,
      });
    }
    return result;
  }
  return { render, canRetake, mixKey };
}
