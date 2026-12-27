import yier from '../../assets/一二布布声音/yier_self_introduction.wav?inline';
import bubu from '../../assets/一二布布声音/bubu_self_introduction.wav?inline';
import fm from '../../assets/伙伴配音/fm.wav?inline';
import bolt from '../../assets/伙伴配音/bolt.wav?inline';
import moss from '../../assets/伙伴配音/moss.wav?inline';
import nova from '../../assets/伙伴配音/nova.wav?inline';
import yoyo from '../../assets/伙伴配音/yoyo.wav?inline';
import bobo from '../../assets/伙伴配音/bobo.wav?inline';
import sprout from '../../assets/伙伴配音/sprout.wav?inline';
import { decodeWav } from './wav.js';

export { transcripts } from './transcripts.js';

// Vite embeds data URLs so the offline build can open via file://. Keep them encoded
// until the studio actually requests the individual demo or reference recording.
export function lazyClip(url) {
  let samples;
  return {
    enumerable: true,
    get() {
      if (!samples) {
        const base64 = url.slice(url.indexOf(',') + 1);
        const bytes = Uint8Array.fromBase64
          ? Uint8Array.fromBase64(base64)
          : Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        samples = decodeWav(bytes);
      }
      return samples;
    },
  };
}

export const referenceClips = Object.defineProperties({}, {
  yier: lazyClip(yier),
  bubu: lazyClip(bubu),
  fm: lazyClip(fm),
  bolt: lazyClip(bolt),
  moss: lazyClip(moss),
  nova: lazyClip(nova),
  yoyo: lazyClip(yoyo),
  bobo: lazyClip(bobo),
  sprout: lazyClip(sprout),
});
