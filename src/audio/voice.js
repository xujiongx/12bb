import { rate } from './wav.js';

const hop = rate / 200; // 5 ms per gain control point
const speechDb = -14; // Active speech RMS in dBFS, measured before limiting
const ceiling = 0.89; // Approximately 1 dB of sample headroom
const db = (power) => 10 * Math.log10(Math.max(1e-12, power));
const gainFor = (decibels) => 10 ** (decibels / 20);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Sibilants have many large differences in a row. Only flag a jump that stands
// out against its neighbours, excluding the impulse and its immediate return.
export function isolatedClick(x, i, threshold = 0.25) {
  const ms = rate / 1000;
  const delta = Math.abs(x[i] - x[i - 1]);
  if (delta < threshold) return false;
  for (let j = Math.max(1, i - ms); j <= Math.min(x.length - 1, i + ms); j++) {
    if (Math.abs(i - j) > 2 && Math.abs(x[j] - x[j - 1]) * 4 >= delta) return false;
  }
  return true;
}

function fadeOut(samples, end, length) {
  const span = Math.max(1, length - 1);
  for (let i = 0; i < length; i++) {
    samples[end - 1 - i] *= (1 - Math.cos((Math.PI * i) / span)) / 2;
  }
}

function promptCopy(input, who) {
  // Only this take ends mid-breath. Match its last four PCM16 samples so a
  // replacement recording of the same duration keeps its original ending.
  const tail = [9151, 11544, 11913, 9547];
  if (
    who !== 'yier' ||
    input.length !== Math.round(7.3 * rate) ||
    !tail.every((sample, i) => input.at(i - tail.length) === sample / 32768)
  ) {
    return input.slice();
  }
  const end = Math.round(7.22 * rate);
  const samples = new Float32Array(end + Math.round(0.16 * rate));
  samples.set(input.subarray(0, end));
  fadeOut(samples, end, Math.round(0.025 * rate));
  return samples;
}

// Match the prompt levels without changing either original recording or its preview.
export function preparePrompt(input, who) {
  const samples = promptCopy(input, who);
  let power = 0;
  for (const x of samples) power += x * x;
  const rms = Math.sqrt(power / samples.length);
  // The engine raises faint prompts to 0.1 RMS but never turns loud ones down.
  if (rms > 0.105) {
    const gain = 0.105 / rms;
    for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  }
  return samples;
}

// Second-order Butterworth filter. Each utterance starts with independent state.
function filter(samples, hz, highpass) {
  const k = Math.tan((Math.PI * hz) / rate);
  const norm = 1 / (1 + Math.SQRT2 * k + k * k);
  const b0 = (highpass ? 1 : k * k) * norm;
  const b1 = (highpass ? -2 : 2) * b0;
  const a1 = 2 * (k * k - 1) * norm;
  const a2 = (1 - Math.SQRT2 * k + k * k) * norm;
  biquad(samples, b0, b1, b0, a1, a2);
}

// A shallow bell adjusts the upper mids without rolling off the consonants.
function bell(samples, hz, decibels) {
  const w = (2 * Math.PI * hz) / rate;
  const a = 10 ** (decibels / 40);
  const alpha = Math.sin(w) / (2 * 1.1); // Q = 1.1
  const norm = 1 / (1 + alpha / a);
  const mid = -2 * Math.cos(w) * norm;
  biquad(samples, (1 + alpha * a) * norm, mid, (1 - alpha * a) * norm, mid, (1 - alpha / a) * norm);
}

function biquad(samples, b0, b1, b2, a1, a2) {
  let z1 = 0,
    z2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    samples[i] = y;
  }
}

function powerFrames(samples) {
  return Float64Array.from({ length: Math.ceil(samples.length / hop) }, (_, frame) => {
    const start = frame * hop,
      end = Math.min(samples.length, start + hop);
    let power = 0;
    for (let i = start; i < end; i++) power += samples[i] ** 2;
    return power / (end - start);
  });
}

// Preserve 40 ms of lead-in and 60 ms of decay around speech. Only trim
// low-level margins so the gap control never changes a pause inside a line.
export function trimMargins(input) {
  if (!input.length) return input;
  const powers = powerFrames(input);
  const floor = (powers.reduce((sum, p) => sum + p, 0) / powers.length) * 0.00025;
  const first = powers.findIndex((p) => p > floor);
  if (first < 0) return input;
  const last = powers.findLastIndex((p) => p > floor);
  return input.subarray(Math.max(0, first - 8) * hop, (last + 1 + 12) * hop);
}

function smooth(values, radius) {
  const sums = new Float64Array(values.length + 1);
  for (let i = 0; i < values.length; i++) sums[i + 1] = sums[i] + values[i];
  return values.map((_, i) => {
    const start = Math.max(0, i - radius),
      end = Math.min(values.length, i + radius + 1);
    return (sums[end] - sums[start]) / (end - start);
  });
}

// Interpolate between frames so the gain itself never steps at a block boundary.
function applyGain(samples, gains) {
  for (let frame = 0; frame * hop < samples.length; frame++) {
    const g = gains[frame],
      slope = ((gains[frame + 1] ?? g) - g) / hop;
    const start = frame * hop,
      end = Math.min(samples.length, start + hop);
    for (let i = start; i < end; i++) samples[i] *= g + (i - start) * slope;
  }
}

function balanceSpeech(samples) {
  const power = powerFrames(samples);
  const frames = smooth(power, 3); // 35 ms
  const average = (values) => values.reduce((a, b) => a + b, 0) / values.length;
  // Exclude pauses. A single loud consonant must not set the level of a whole line.
  const threshold = Math.max(1e-6, average(frames) * 0.01);
  const active = frames.filter((p) => p > threshold);
  if (!active.length) throw Error('这句没有发出声音，请补充中文台词再试。');
  const reference = db(average(active));
  const gain = clamp(speechDb - reference, -24, 22);
  // Follow sustained changes in level while preserving individual syllable stress.
  const local = smooth(power, 36).map((p) => {
    const delta = reference - db(p);
    return clamp(delta * 0.28, -2.5, 3) * clamp((25 - delta) / 10, 0, 1);
  });
  const correction = smooth(local, 12);
  const gains = frames.map((p, i) => {
    // Gently attenuate quiet gaps without gating off the ends of words.
    const floor = clamp((db(p) + gain + 42) * 0.8, -14, 0);
    return gainFor(gain + correction[i] + floor);
  });
  applyGain(samples, smooth(gains, 2));
}

function tameSibilance(samples) {
  // Filter forward and backward to align the high band with the dry voice.
  const high = samples.slice();
  filter(high, 5400, true);
  filter(high.reverse(), 5400, true);
  high.reverse();
  const fullPower = smooth(powerFrames(samples), 2);
  const reduction = smooth(powerFrames(high), 2).map((power, i) => {
    const level = db(power);
    const share = clamp((level - db(fullPower[i]) + 16) / 10, 0, 1);
    const cut = clamp((level + 29) * 0.7, 0, 9) * share;
    return 1 - gainFor(-cut);
  });
  applyGain(high, smooth(reduction, 1));
  for (let i = 0; i < samples.length; i++) samples[i] -= high[i];
}

function limitPeaks(samples) {
  const gains = new Float64Array(Math.ceil(samples.length / hop) + 1).fill(1);
  for (let frame = 0; frame < gains.length - 1; frame++) {
    const start = frame * hop,
      end = Math.min(samples.length, start + hop);
    let peak = 0;
    for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
    if (peak <= ceiling) continue;
    // Both endpoints cover the peak, with 10 ms lookahead and 50 ms release.
    const cut = 1 - ceiling / peak;
    for (let j = Math.max(0, frame - 2); j <= Math.min(gains.length - 1, frame + 11); j++) {
      const distance = Math.max(0, (frame - j) / 2, (j - frame - 1) / 10);
      gains[j] = Math.min(gains[j], 1 - cut * (1 - distance));
    }
  }
  applyGain(samples, gains);
}

// Process once before caching. Playback and WAV export share these exact samples.
export function finishVoice(input, who) {
  const samples = input.slice();
  filter(samples, 95, true);
  filter(samples, 8100, false);
  bell(samples, 3750, -2);
  // Mild corrections measured against the two original reference recordings.
  // Leave the original processing of the pre-recorded picnic demo unchanged.
  if (who === 'yier') bell(samples, 2000, 1.8);
  if (who === 'bubu') bell(samples, 3100, -1.2);
  balanceSpeech(samples);
  tameSibilance(samples);
  limitPeaks(samples);
  const half = Math.floor(samples.length / 2);
  const attack = Math.min(Math.round(0.008 * rate), half);
  for (let i = 0; i < attack; i++) samples[i] *= i / attack;
  // A final vowel can end with a short burst even after peak limiting.
  fadeOut(samples, samples.length, Math.min(Math.round(0.04 * rate), half));
  return samples;
}

// Work on one synthesized segment only. Deliberate gaps between rows, demo
// timings, and low-level consonants at either end of a pause are untouched.
export function shortenPauses(samples, punctuated, openingBubu = false, speed = 1) {
  if (samples.length < rate * 0.38) return samples;
  const frames = powerFrames(samples);
  const threshold = (frames.reduce((sum, p) => sum + p, 0) / frames.length) * 0.0005;
  // A comma after 布布 must not grant a full clause break between its syllables.
  // Only consider the first gap after a single short burst of speech.
  const onset = frames.findIndex(p => p >= threshold);
  const blend = 2 * hop;
  let output, read = 0, written = 0;
  for (let i = 0; i < frames.length;) {
    if (frames[i] >= threshold) {
      i++;
      continue;
    }
    const start = i;
    while (i < frames.length && frames[i] < threshold) i++;
    if (!start || i === frames.length) continue;
    const duration = (start - onset) * 5 * speed;
    const withinName = openingBubu && duration >= 90 && duration <= 300;
    if (i - start >= 5) openingBubu = false;
    const max = withinName ? 36 : punctuated ? 100 : 76;
    const keep = withinName ? 16 : punctuated ? 72 : 44; // 80 / 360 / 220 ms
    if (i - start <= max) continue;
    output ??= new Float32Array(samples.length);
    const left = (start + keep / 2) * hop;
    const right = (i - keep / 2) * hop;
    output.set(samples.subarray(read, left), written);
    written += left - read;
    for (let j = 0; j < blend; j++) {
      const w = j / (blend - 1);
      output[written++] = samples[left + j] * (1 - w) + samples[right + j] * w;
    }
    read = right + blend;
  }
  if (!output) return samples;
  output.set(samples.subarray(read), written);
  return output.subarray(0, written + samples.length - read);
}
