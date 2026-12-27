import { rate } from './wav.js';

const fadeSeconds = 0.006;

// A single lane per player. The audio clock handles both ramps, even if the
// page is busy drawing a frame or loading the next voice from IndexedDB.
export function createPlayback(onEnded, onError) {
  let ctx, resuming, active, tailUntil = 0;

  function unlock() {
    ctx ??= new AudioContext();
    if (ctx.state === 'running') return;
    const request = ctx.resume();
    resuming = request;
    request.catch(() => {
      if (resuming !== request || ctx.state === 'running' || !active) return;
      stop();
      onError();
    });
  }

  function prepare(samples) {
    ctx ??= new AudioContext();
    const buffer = ctx.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples, 0);
    // Layered effects and pitch interpolation can exceed full scale. Leave
    // headroom with a constant trim, preserving dynamics and the source PCM.
    let peak = 0.89;
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    return { buffer, volume: 0.89 / peak };
  }

  function stop() {
    if (!active) return;
    const { node, gain, startTime, endTime, fade, volume } = active;
    active = null;
    const now = ctx.currentTime;
    if (now <= startTime) {
      // A rapid switch can replace a queued source before its first sample.
      node.stop(now);
    } else if (now >= endTime - fade) {
      tailUntil = endTime;
    } else {
      tailUntil = Math.min(endTime, now + fadeSeconds);
      // Explicitly anchor the release at now. After cancelAndHoldAtTime in a
      // steady section Chrome can start the ramp from the earlier attack.
      gain.cancelScheduledValues(now);
      if (now <= startTime + fade) {
        gain.linearRampToValueAtTime(volume * (now - startTime) / fade, now);
      } else gain.setValueAtTime(volume, now);
      gain.linearRampToValueAtTime(0, tailUntil);
      node.stop(tailUntil);
    }
  }

  function play({ buffer, volume }, offset = 0) {
    unlock();
    stop();
    const node = ctx.createBufferSource();
    const envelope = ctx.createGain();
    const gain = envelope.gain;
    node.buffer = buffer;
    node.connect(envelope);
    envelope.connect(ctx.destination);
    const startTime = Math.max(ctx.currentTime, tailUntil);
    const remaining = buffer.duration - offset;
    const endTime = startTime + remaining;
    const fade = Math.min(fadeSeconds, remaining / 2);
    gain.setValueAtTime(0, startTime);
    gain.linearRampToValueAtTime(volume, startTime + fade);
    gain.setValueAtTime(volume, endTime - fade);
    gain.linearRampToValueAtTime(0, endTime);
    const playback = { node, gain, startTime, endTime, fade, volume, offset };
    node.onended = () => {
      node.onended = null;
      node.disconnect();
      envelope.disconnect();
      if (active !== playback) return;
      active = null;
      onEnded();
    };
    node.start(startTime, offset);
    active = playback;
  }

  return {
    unlock, prepare, play, stop,
    get playing() { return Boolean(active); },
    get position() {
      if (!active) return 0;
      const { offset, startTime, endTime } = active;
      return offset + Math.max(0, Math.min(ctx.currentTime, endTime) - startTime);
    },
  };
}
