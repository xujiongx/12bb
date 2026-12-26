import { rate } from '../../audio/wav.js';

// Render into the same PCM as the dialogue. All times are in seconds. Random
// variations are repeatable across scrubbing, aspect changes and re-exports.
export function addAmbience(samples, shots) {
  let seed = 7393;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const noise = () => 2 * random() - 1;
  const tau = 2 * Math.PI;
  const { sin, exp, min } = Math;
  function layer(from, duration, sample) {
    const first = Math.round(from * rate);
    const count = Math.round(duration * rate);
    const end = min(first + count, samples.length);
    for (let i = Math.max(first, 0); i < end; i++) {
      const value = sample((i - first) / rate, (i - first) / count);
      samples[i] = Math.max(-1, min(1, samples[i] + value));
    }
  }

  // A filtered air bed shared by consecutive shots. Two slow swells give
  // the lake a soft wash, with little splashes along the bank.
  function outside(scene, start, end) {
    const water = scene === 'lake';
    let air = 0,
      low = 0,
      leaves = 0;
    layer(start, end - start, (t) => {
      const n = noise();
      air += (n - air) * 0.071;
      low += (air - low) * 0.015;
      leaves += (n - leaves) * 0.36;
      const fade = min(1, t * 3, (end - start - t) * 3);
      const breeze = 0.82 + 0.18 * sin(1.31 * t) + 0.1 * sin(3.2 * t);
      const wave = water ? 0.55 + 0.35 * sin(2.3 * t) + 0.13 * sin(4.1 * t) : 0;
      return fade * ((air - low) * 0.023 * breeze + (leaves - air) * (0.002 + wave * 0.01));
    });
    if (water) {
      for (let t = start + 0.38; t < end - 0.25; t += 0.65 + random() * 1.54) {
        for (let j = 0; j < 4; j++) {
          pop(t + random() * 0.18, 0.033, 670 + random() * 1130, 0.006);
        }
      }
    }
  }

  // A distant bird's irregular whistle. Keep its pitch moving to avoid a
  // steady electronic tone, with a single faint reflection from the trees.
  function bird(at) {
    const pitch = 2210 + 550 * random();
    const calls = random() > 0.6 ? 3 : 2;
    for (let j = 0; j < calls; j++) {
      const length = 0.093 + random() * 0.088;
      const start = pitch + 360 * noise();
      const bend = -470 + 800 * noise();
      for (const echo of [false, true]) {
        let phase = 0;
        layer(at + (echo ? 0.085 : 0), length, (t, u) => {
          const hz = start + 647 * sin(u * 3.4) + bend * u + 80 * sin(120 * t);
          phase += (tau * hz) / rate;
          return (
            (sin(phase) + 0.1 * sin(phase * 2)) * sin(Math.PI * u) ** 2 * (echo ? 0.002 : 0.012)
          );
        });
      }
      at += length + 0.052 + random() * 0.12;
    }
  }

  // Short, rounded transients. Positive pitch bends for droplets, falling
  // pitch for the weight of a footfall or a landing.
  function pop(at, length, hz, volume, bend = 1.25) {
    layer(at, length, (t, u) => {
      const phase = tau * hz * t * (1 + bend * u * 0.5);
      return volume * sin(phase) * min(1, t * 680) * exp(-5 * u) * (1 - u);
    });
  }
  function rustle(at, length, volume, color) {
    let grain = 0;
    layer(at, length, (t, u) => {
      grain += color * (noise() - grain);
      return grain * volume * min(1, t * 300) * (1 - u) ** 2;
    });
  }
  function foot(at, strength, wood) {
    pop(at, 0.135, wood ? 215 : 142, strength * 0.054, -0.46);
    rustle(at, 0.15, strength * 0.07, wood ? 0.19 : 0.32);
    rustle(at + 0.052, 0.118, strength * 0.034, 0.24);
  }
  function berry(at, bite) {
    rustle(at, bite ? 0.24 : 0.13, 0.052, 0.47);
    for (let i = 0; i < (bite ? 18 : 8); i++) {
      const t = at + random() ** 2 * (bite ? 0.18 : 0.085);
      rustle(t, 0.009 + 0.023 * random(), 0.045, 0.7);
    }
    pop(at + 0.017, 0.084, bite ? 318 : 653, 0.058);
    pop(at + (bite ? 0.19 : 0.065), 0.08, bite ? 390 : 886, 0.036);
  }

  let nextBird = 0.24;
  for (let i = 0; i < shots.length; ) {
    const { scene, from } = shots[i];
    let j = i + 1;
    while (j < shots.length && shots[j].scene === scene) j++;
    const end = shots[j - 1].to;
    outside(scene, from, end);
    if (scene !== 'lake') {
      for (let t = Math.max(from + 0.16, nextBird); t < end - 0.85; t = nextBird) {
        bird(t);
        nextBird = t + 6 + random() * 4;
      }
    }
    i = j;
  }
  for (const { action, scene, from, to } of shots) {
    const span = to - from;
    if (action === 'walk') {
      for (let k = 0; 0.31 * k + 0.24 < span; k++) {
        foot(from + 0.13 + 0.31 * k, k % 2 ? 0.65 : 0.81, scene === 'porch');
      }
    } else if (action === 'pick') {
      rustle(from + span * 0.2, 0.33, 0.085, 0.21);
      pop(from + span * 0.3, 0.064, 726, 0.04);
      berry(from + span * 0.71, true);
    } else if (action === 'eat' || action === 'split') {
      berry(from + span * (action === 'eat' ? 0.47 : 0.4), action === 'eat');
    } else if (action === 'jump') {
      rustle(from + span * 0.21, 0.22, 0.065, 0.17);
      foot(from + span * 0.61, 1.15, scene === 'porch');
    } else if (action === 'hug') {
      rustle(from + span * 0.32, 0.28, 0.068, 0.13);
      pop(from + span * 0.45, 0.17, 511, 0.042, 2.3);
    }
  }
  return samples;
}
