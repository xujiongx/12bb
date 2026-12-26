import { resample } from './pitch.js';
import { rate } from './wav.js';

// The model's duration target compensates for the final pitch shift. All effects
// run before the existing speech leveller and peak limiter, never on cached PCM.
export const pitchRatio = (semitones) => Math.round(256 * 2 ** (semitones / 12)) / 256;
export function stylize(input, { pitch, effect }) {
  const dry = pitch ? resample(input, 256, pitchRatio(pitch) * 256) : input;
  if (effect === 'dry') return dry;
  const result = new Float32Array(dry.length);
  const harmony = effect === 'fairy' && resample(dry, 256, 264);
  let bass = 0, treble = 0;
  for (let i = 0; i < dry.length; i++) {
    const x = dry[i];
    if (effect === 'robot') {
      const p = 2 * Math.PI * i / rate;
      result[i] = x * (0.57 + 0.48 * Math.sin(46 * p) + 0.26 * Math.sin(92 * p));
    } else if (effect === 'radio') {
      bass += 0.094 * (x - bass);
      treble += 0.52 * (x - treble);
      result[i] = Math.tanh((treble - bass) * 5) / 4;
    } else if (effect === 'echo') {
      result[i] = x + 0.25 * (dry[i - 3360] || 0) + 0.11 * (dry[i - 6360] || 0);
    } else if (effect === 'fairy') {
      result[i] = x + 0.38 * (harmony[i - 960] || 0) + 0.13 * (dry[i - 1800] || 0);
    } else throw Error('未知声音效果');
  }
  return result;
}
