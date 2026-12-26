import demoYier from '../../assets/录音棚示例/yier.wav?inline';
import demoBubu from '../../assets/录音棚示例/bubu.wav?inline';
import forest from '../../assets/录音棚示例/forest.wav?inline';
import buffet from '../features/broadcast/buffet.wav?inline';
import tour from '../features/broadcast/tour.wav?inline';
import strawberry from '../features/theatre/strawberry.wav?inline';
import { lazyClip, referenceClips } from './references.js';
export { transcripts } from './references.js';

export const clips = Object.defineProperties(
  {},
  {
    ...Object.getOwnPropertyDescriptors(referenceClips),
    buffet: lazyClip(buffet),
    forest: lazyClip(forest),
    tour: lazyClip(tour),
    strawberry: lazyClip(strawberry),
    demo_yier: lazyClip(demoYier),
    demo_bubu: lazyClip(demoBubu),
  },
);
