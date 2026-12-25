import { clips, rate, speak } from '../../audio/engine.js';
import { speechText } from '../../audio/text.js';

// The same sample offsets drive playback, waveform, active speaker and WAV export.
export function compose(parts, silence) {
  const pause = Math.round(silence * rate);
  const total = parts.reduce((n, p) => n + p.audio.length, 0) + (parts.length - 1) * pause;
  const samples = new Float32Array(total);
  let start = 0;
  const regions = parts.map(({ who, audio, row }) => {
    samples.set(audio, start);
    const end = start + audio.length,
      region = { who, start, end, row };
    start = end + pause;
    return region;
  });
  return { samples, regions, duration: total / rate };
}

function level(samples) {
  // Keep some headroom, with a short ramp at the join to prevent edge clicks.
  let peak = 0;
  for (const x of samples) peak = Math.max(peak, Math.abs(x));
  if (peak < 0.001) throw Error('这句没有发出声音，请补充中文台词再试。');
  const gain = Math.min(1.2, 0.96 / peak);
  for (let i = 0; i < samples.length; i++) {
    samples[i] *= gain * Math.min(1, i / 120, (samples.length - i - 1) / 120);
  }
  return samples;
}

// Cached speech is independent of line order and of the silence inserted between lines.
export function createSynthesis(demo) {
  const cache = new Map();
  const cacheKey = (who, text, speed) => JSON.stringify([who, text, Number(speed)]);
  const samples = demo.lines.map(({ who, text }, row) => {
    const audio = clips['demo_' + who];
    cache.set(cacheKey(who, speechText(text)[0], demo.speed), audio);
    return { who, row, audio };
  });
  const demoTrack = { ...compose(samples, +demo.gap), key: JSON.stringify(demo), demo: true };

  async function render(plan, { speed, gap }, onProgress) {
    const count = plan.reduce((n, p) => n + p.parts.length, 0);
    let done = 0;
    const rendered = [];
    for (const { who, parts, row } of plan) {
      const audio = [];
      for (const text of parts) {
        const id = cacheKey(who, text, speed);
        if (!cache.has(id)) {
          const progress = (fraction) => onProgress(fraction, who, done + 1, count);
          progress(0);
          const samples = await speak(text, who, +speed, progress);
          cache.set(id, level(samples));
          if (cache.size > 64) cache.delete(cache.keys().next().value);
        }
        audio.push({ who, audio: cache.get(id) });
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
  return { demoTrack, render };
}
