import { rate } from '../../audio/wav.js';
import { recorded, demos, recordedLines } from '../studio/demos.js';
import { createTracks } from '../broadcast/track.js';
import { speechText } from '../../audio/text.js';
import { captions } from '../broadcast/captions.js';
import { lines, ranges } from './episode.js';
import { addAmbience } from './ambience.js';
import { validateScene } from './script.js';

const strawberry = recorded('strawberry', lines, ranges);
const lookup = recordedLines([strawberry, ...demos]);
const key = ({ who, text }) => JSON.stringify([who, text.trim()]);

// Every scene, including silent stage business, gets its own slot. Absolute
// times are derived from integer sample counts, not from display timestamps.
export function createScore() {
  const tracks = createTracks([strawberry]);
  const voices = new Map();
  function take(shot) {
    if (shot.who === 'silent') return;
    const parts = speechText(shot.text);
    return voices.get(key(shot)) || (parts.length === 1 ? lookup(shot.who, parts[0]) : undefined);
  }
  async function generate(script, onProgress, signal) {
    script.forEach(validateScene);
    const need = script.filter((s) => s.who !== 'silent' && !take(s));
    if (!need.length) return;
    const track = await tracks.generate(need, onProgress);
    signal.throwIfAborted();
    const current = new Set(script.map(key));
    for (const id of voices.keys()) if (!current.has(id)) voices.delete(id);
    for (const { start, end, row } of track.regions)
      voices.set(key(need[row]), track.samples.slice(start, end));
  }
  function plan(script, { preview = false } = {}) {
    let error;
    // Keep incomplete edits selectable, but never schedule an invalid duration
    // or reuse a recording for an invalid line.
    const checked = script.map((shot, row) => {
      try {
        validateScene(shot, row);
        return shot;
      } catch (e) {
        if (!preview) throw e;
        error ??= e;
        return { ...shot, text: '', seconds: 2 };
      }
    });
    let at = 0,
      missing = 0;
    const shots = checked.map((s, row) => {
      const audio = take(s);
      const silent = s.who === 'silent';
      if (!silent && !audio) missing++;
      const start = at + (silent ? 0 : Math.round(rate * (row ? 0.075 : 0.28)));
      const length = silent
        ? Math.round(rate * s.seconds)
        : audio?.length || Math.round(rate * Math.max(1.2, s.text.length * 0.2));
      const end = start + length;
      const from = at / rate;
      at = end + (silent ? 0 : Math.round(rate * (row === script.length - 1 ? 0.45 : 0.22)));
      const cues =
        silent || !s.text
          ? []
          : captions([s], {
              regions: [{ who: s.who, row: 0, start: 0, end: length }],
              samples: audio,
            });
      return { ...s, row, from, to: at / rate, audio, start, end, cues };
    });
    return { shots, missing, duration: at / rate, length: at, error };
  }
  function mix({ shots, missing, length, error }, effects) {
    if (error) throw error;
    if (missing) throw Error('请先生成新台词的配音。');
    const pcm = new Float32Array(length);
    for (const { audio, start } of shots) if (audio) pcm.set(audio, start);
    if (effects) addAmbience(pcm, shots);
    return pcm;
  }
  return { plan, generate, mix, cancel: tracks.cancel };
}
