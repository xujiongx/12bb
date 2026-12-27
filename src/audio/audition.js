import { createPlayback } from './playback.js';
import { resolveVoice } from './synthesizer.js';
import { getVoice } from './registry.js';
import { decodeVoicePack } from './voice-pack.js';
import { stylize } from './effects.js';
import { rate } from './wav.js';

// Play the selected reference directly. No inference, network or file conversion.
export function createAudition(onChange, onError) {
  let generation = 0, active = false, clip;
  const player = createPlayback(stop, () => fail(Error('播放失败，请检查浏览器的声音设置。')));
  function stop() {
    generation++;
    active = false;
    player.stop();
    clip = null;
    onChange(false);
  }
  function fail(error) {
    stop();
    onError(error);
  }
  async function play(voice) {
    stop();
    const ticket = generation;
    // A second click can cancel a pending IndexedDB read before the audio
    // starts. Keep onChange(true, transcript) tied to actual playback.
    active = true;
    try {
      player.unlock();
      const draft = typeof voice === 'string'
        ? await resolveVoice(getVoice(voice))
        : decodeVoicePack(voice);
      if (generation !== ticket) return;
      clip = stylize(draft.samples, draft.profile);
      player.play(player.prepare(clip));
      onChange(true, draft.profile.transcript);
    } catch (error) {
      if (ticket === generation) fail(error);
    }
  }
  function openness() {
    return clip && player.playing ? mouthOpenness(clip, player.position) : 0;
  }
  return { play, stop, openness, get active() { return active; } };
}

// Follow the audio clock for both references and generated WAVs, so a
// missed animation frame doesn't delay the jaw relative to speech.
export function mouthOpenness(samples, seconds) {
  const mid = Math.round(seconds * rate);
  if (!(mid >= 0 && mid < samples.length)) return 0;
  const radius = Math.round(0.022 * rate);
  const end = Math.min(samples.length, mid + radius);
  let power = 0;
  for (let i = Math.max(0, mid - radius); i < end; i++) power += samples[i] ** 2;
  return Math.min(1, Math.sqrt(power / (2 * radius)) * 4);
}
