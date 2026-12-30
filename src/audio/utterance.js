import { resample } from './pitch.js';
import { preparePrompt, trimMargins, shortenPauses, isolatedClick } from './voice.js';
import { rate } from './wav.js';

// The sentence boundaries apply only to the two shipped recordings. Check PCM
// samples at four positions so a replacement of the same length stays intact.
const takes = {
  yier: {
    duration: 7.3, marks: [23452, -13054, 3150, 521], from: 0.15, to: 4.9, pad: 0.11,
    prefix: '大家好，我叫一二。听说大家都在问我为什么叫一二',
  },
  bubu: {
    duration: 7, marks: [-12669, 28437, 10605, 2862], from: 0.07, to: 4.55, pad: 0.02,
    prefix: '大家好，我叫布布。上个视频，一二宝做了自我介绍',
  },
};

export function reference(input, transcript, who, shorter) {
  const take = takes[who];
  if (
    shorter && take && transcript.startsWith(take.prefix + '，') &&
    input.length === Math.round(take.duration * rate) &&
    take.marks.every((mark, i) => input[(input.length * (i + 1)) / 5] === mark / 32768)
  ) {
    const clip = input.subarray(Math.round(take.from * rate), Math.round(take.to * rate));
    const padded = new Float32Array(clip.length + Math.round(take.pad * rate));
    padded.set(clip);
    return { audio: preparePrompt(padded), text: take.prefix + '。' };
  }
  return { audio: preparePrompt(input, who), text: transcript };
}

// Most Chinese syllables use two tokens in the bundled lexicon. Punctuation
// and common syllables without an initial use one. This is a time estimate only.
function tokenCount(text) {
  return text.length * 2 - (text.match(/[，。！？二儿而啊哦哎爱安饿耳阿奥]/g)?.length ?? 0);
}

export function modelSpeed(text, prompt, speed, retry) {
  // This encoder divides the COMBINED duration by speed, then discards the
  // reference frames. Passing the slider straight through can leave zero frames
  // for a fast short reply. Solve for a budget for just the new speech instead.
  const seconds = prompt.audio.length / rate;
  const symbols = text.replace(/[，。！？]/g, '').length;
  const natural = (seconds * tokenCount(text)) / tokenCount(prompt.text);
  const spoken = 0.21 * symbols + 0.105 * (text.length - symbols);
  // Reserve time for the last syllable to decay even at the fastest speed.
  const margin = (symbols <= 2 ? 0.65 : symbols <= 5 ? 0.46 : 0.18) + (retry ? 0.18 : 0);
  return (seconds + natural) / (seconds + spoken / speed + margin);
}

// Look for a narrow, high tone in a quiet gap, such as the 1.7 kHz ring
// in Q03. A slow vowel also correlates at short lags, but stays positive
// at half the period. Only use this signal to prefer a cleaner take.
function quietTone(samples, start, end, energy) {
  for (let period = 6; period <= 20; period++) {
    let cycle = 0, half = 0;
    for (let j = start + period; j < end; j++) {
      cycle += samples[j] * samples[j - period];
      half += samples[j] * samples[j - Math.round(period / 2)];
    }
    if (cycle > energy * 0.5 && half < -energy * 0.25) return true;
  }
  return false;
}

// Check for pitch periodicity over 25 ms frames. Ignore quiet frames, and don't
// judge isolated fricatives as noise. A failed short decode can be all hiss.
export function assessSpeech(samples, letters, speed, lowRegister = false) {
  const frame = rate / 40;
  const power = samples.reduce((sum, s) => sum + s * s, 0) / samples.length;
  if (!(power > 1e-8)) return Infinity;
  // Judge a raw take relative to its own level, before gain and limiting.
  const threshold = Math.max(0.08, 2 * Math.sqrt(power));
  for (let i = 1; i < samples.length; i++) {
    if (isolatedClick(samples, i, threshold)) return Infinity;
  }
  let active = 0, voiced = 0, rough = 0, hiss = 0, ringing = 0;
  let retry = false;
  for (let i = 0; i + frame <= samples.length; i += frame) {
    let energy = 0, delta = 0;
    for (let j = i; j < i + frame; j++) {
      energy += samples[j] ** 2;
      if (j > i) delta += (samples[j] - samples[j - 1]) ** 2;
    }
    if (energy < power * frame * 0.05) {
      const tone = energy > power * frame * 0.001 && quietTone(samples, i, i + frame, energy);
      ringing = tone ? ringing + 1 : 0;
      if (ringing >= 6) retry = true;
      rough = hiss = 0;
      continue;
    }
    ringing = 0;
    active++;
    let periodic = false;
    if (delta > 0.0002 * energy && delta < 0.6 * energy) {
      // Allow lower registers in uploaded recordings (80–600 Hz). The zero-lag energy also
      // penalizes short, isolated transients within the analysis window.
      for (let lag = 40; lag <= (lowRegister ? 300 : 144) && !periodic; lag += 2) {
        let correlation = 0, left = 0, right = 0;
        for (let j = i + lag; j < i + frame; j++) {
          correlation += samples[j] * samples[j - lag];
          left += samples[j] ** 2;
          right += samples[j - lag] ** 2;
        }
        periodic = correlation > (lag <= 144 ? 0.5 * energy : 0.35 * (left + right));
      }
    }
    if (periodic) voiced++;
    rough = periodic ? 0 : rough + 1;
    // A sustained loud wash of high frequencies merits another take. Do not
    // remove consonants or discard a whole sentence on this evidence alone.
    hiss = delta > energy && energy > power * frame * 0.5 ? hiss + 1 : 0;
    if (rough >= 10 || hiss >= 6) retry = true;
  }
  if (voiced < Math.max(3, letters * 1.5 / speed) || voiced < active * 0.28) return Infinity;
  const tail = samples.subarray(-rate / 100);
  const tailPower = tail.reduce((sum, s) => sum + s * s, 0) / tail.length;
  // A strong final 10 ms before the output fade can indicate an unfinished vowel.
  if (tailPower > power * 3) return Infinity;
  return tailPower / power + (retry ? 1 : 0) + (voiced < active * 0.52 ? 1 : 0);
}

export async function synthesize(text, who, speed, input, transcript, generate) {
  const letters = text.replace(/[，。！？]/g, '').length;
  const line = /[。！？]$/.test(text) ? text : text.replace(/，?$/, '。');
  const pitch = who === 'yier' ? 39 : who === 'bubu' ? 43 : 50;
  let best, lowest = Infinity;
  const short = letters <= 6;
  const attempts = short ? 3 : 2;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const shorter = attempt === 0 ? short : !short;
    const prompt = reference(input, transcript, who, shorter);
    const samples = await generate(line, {
      speed: modelSpeed(line, prompt, speed, attempt),
      numSteps: 8,
      silenceScale: 1,
      // A lower guidance value is less likely to turn a two-syllable reply
      // into a clipped, metallic tail. Keep the original value for sentences.
      extra: {
        guidance_scale: short ? 2.5 : 3,
        min_words_in_sentence: 40,
        max_words_in_sentence: 40,
      },
      referenceText: prompt.text,
      referenceAudio: pitch === 50 ? prompt.audio : resample(prompt.audio, 50, pitch),
      referenceSampleRate: rate,
    }, attempt + 1);
    if (!samples.length) continue;
    const result = trimMargins(pitch === 50 ? samples : resample(samples, pitch, 50));
    const score = assessSpeech(result, letters, speed, pitch === 50);
    if (score < lowest) {
      lowest = score;
      best = result;
    }
    if (score < 0.16) break;
  }
  if (!best) throw Error('台词「' + text.slice(0, 16) + '」未能生成清晰人声，请重试或改写这一句。');
  return shortenPauses(best, /[，。！？]/.test(line.slice(0, -1)), line.startsWith('布布'), speed);
}
