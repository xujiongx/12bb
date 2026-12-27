import { clips } from '../../audio/recordings.js';
import { rate } from '../../audio/wav.js';
import { finishVoice } from '../../audio/voice.js';
import { speechText } from '../../audio/text.js';
import { examples, preset } from './presets.js';

// One timeline drives the waveform, speaker highlights, subtitles and video.
export function compose(parts, silence) {
  const pauses = parts.map(({ pauseAfter }, i) =>
    i === parts.length - 1 ? 0 : Math.round((pauseAfter ?? silence) * rate),
  );
  const total = parts.reduce((n, p, i) => n + p.audio.length + pauses[i], 0);
  const samples = new Float32Array(total);
  let start = 0;
  const regions = parts.map(({ who, audio, row }, i) => {
    samples.set(audio, start);
    const end = start + audio.length;
    const region = { who, start, end, row };
    start = end + pauses[i];
    return region;
  });
  return { samples, regions, duration: total / rate };
}

// Finished recordings already have the same voice processing as the live engine.
// Bounds refer to speech only, so changes to the gap never stretch the voices.
export function recorded(id, lines, bounds) {
  let original;
  function track(gap = 0.3) {
    const samples = clips[id];
    const regions = lines.map(({ who }, row) => ({
      who,
      row,
      start: bounds[row][0],
      end: bounds[row][1],
    }));
    if (+gap === 0.3) return (original ??= { samples, regions, duration: samples.length / rate });
    return compose(
      regions.map(({ who, row, start, end }) => ({
        who,
        row,
        audio: samples.subarray(start, end),
      })),
      +gap,
    );
  }
  return { id, lines, track };
}

let picnicParts;
const picnic = {
  id: 'picnic',
  lines: preset(0),
  track(gap = 0.3) {
    picnicParts ??= this.lines.map(({ who }, row) => ({
      who,
      row,
      audio: finishVoice(clips['demo_' + who]),
    }));
    return compose(picnicParts, +gap);
  },
};
export const buffet = recorded('buffet', preset(1), [
  [0, 80738],
  [88019, 200986],
  [208252, 239512],
  [246914, 379834],
  [387289, 473516],
  [481022, 608703],
  [616023, 694490],
  [701780, 798315],
]);
// Each designed reference is a complete, mastered line. Reuse it verbatim
// for the dialogue, keeping sample boundaries tied to the actual recording.
function dialogue(id, index) {
  const lines = preset(index);
  return {
    id, lines,
    track(gap = 0.3) {
      return compose(lines.map(({ who }, row) => ({ who, row, audio: clips[who] })), +gap);
    },
  };
}
export const demos = [picnic, buffet, dialogue('forest', 2), dialogue('cloud', 3)];

export function matchDemo({ lines, speed, gap }) {
  if (+speed !== 1) return;
  const index = demos.findIndex(
    (d) =>
      d.lines.length === lines.length &&
      d.lines.every(({ who, text }, i) => who === lines[i].who && text === lines[i].text.trim()),
  );
  if (index < 0) return;
  const demo = demos[index];
  return { ...demo.track(gap), demo: demo.id, title: examples[index][0] };
}

// Look up lines by voice and spoken text. Never let the editable draft seed this map.
export function recordedLines(collection) {
  const key = (who, text) => JSON.stringify([who, text]);
  const map = new Map();
  for (const demo of collection) {
    let audio;
    demo.lines.forEach(({ who, text }, row) => {
      const parts = speechText(text);
      if (parts.length !== 1) throw Error('示例台词必须对应一段完整录音');
      map.set(key(who, parts[0]), () => {
        audio ??= demo.track();
        const { start, end } = audio.regions[row];
        return audio.samples.subarray(start, end);
      });
    });
  }
  return (who, text) => map.get(key(who, text))?.();
}
