import yier from '../../assets/一二布布声音/yier_self_introduction.wav?inline';
import bubu from '../../assets/一二布布声音/bubu_self_introduction.wav?inline';
import demoYier from '../../assets/录音棚示例/yier.wav?inline';
import demoBubu from '../../assets/录音棚示例/bubu.wav?inline';
import buffet from '../features/broadcast/buffet.wav?inline';
import tour from '../features/broadcast/tour.wav?inline';
import strawberry from '../features/theatre/strawberry.wav?inline';
import { decodeWav } from './wav.js';

export const transcripts = {
  yier: '大家好，我叫一二。听说大家都在问我为什么叫一二，下面我来介绍一下我的来历吧。',
  bubu: '大家好，我叫布布。上个视频，一二宝做了自我介绍，我也给大家做个自我介绍吧。',
};

// Vite embeds data URLs so the offline build can open via file://. Keep them encoded
// until the studio actually requests the individual demo or reference recording.
function lazyClip(url) {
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

export const clips = Object.defineProperties(
  {},
  {
    yier: lazyClip(yier),
    bubu: lazyClip(bubu),
    buffet: lazyClip(buffet),
    tour: lazyClip(tour),
    strawberry: lazyClip(strawberry),
    demo_yier: lazyClip(demoYier),
    demo_bubu: lazyClip(demoBubu),
  },
);
