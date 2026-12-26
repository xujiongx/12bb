import { dispose } from '../../audio/engine.js';
import { speechText } from '../../audio/text.js';
import { buffet, demos, recorded } from '../studio/demos.js';
import { formatScript } from '../studio/script.js';
import { createSynthesis } from '../studio/synthesis.js';

export const demoText = formatScript(buffet.lines);
const tour = recorded(
  'tour',
  [
    { who: 'yier', text: '欢迎收听小熊电台！布布，今天想去哪儿呀？' },
    { who: 'bubu', text: '坐上小火车，去找春天！' },
    { who: 'yier', text: '樱花开啦！我们在树下野餐吧。' },
    { who: 'bubu', text: '走，去海边捡两个漂亮的贝壳！' },
    { who: 'yier', text: '露营的帐篷搭好啦！布布，先闭上眼睛。' },
    { who: 'bubu', text: '哇！原来你偷偷给我准备了生日蛋糕！' },
  ],
  [
    [0, 88415],
    [95615, 141331],
    [148531, 210146],
    [217346, 277793],
    [284993, 363900],
    [371100, 446298],
  ],
);
export const tourText = formatScript(tour.lines);
const settings = { speed: '1', gap: '0.3' };

export function createTracks(extraDemos = []) {
  let active, idleTimer;
  const synthesis = createSynthesis([...demos, tour, ...extraDemos]);
  function cancel() {
    active?.abort();
    if (active || idleTimer) dispose();
    active = undefined;
    clearTimeout(idleTimer);
    idleTimer = undefined;
  }
  async function generate(script, onProgress) {
    if (active) cancel();
    if (!script.length) throw Error('请先写下台词');
    const plan = script.map(({ who, text }, row) => {
      const parts = speechText(text);
      if (!parts.length) throw Error('请在第 ' + (row + 1) + ' 行写下要说的话');
      return { who, row, parts };
    });
    clearTimeout(idleTimer);
    const job = (active = new AbortController());
    let modelLoaded = Boolean(idleTimer);
    try {
      await Promise.resolve();
      job.signal.throwIfAborted();
      const text = formatScript(script);
      if (text === demoText) return buffet.track();
      if (text === tourText) return tour.track();
      const track = await synthesis.render(plan, settings, (...progress) => {
        job.signal.throwIfAborted();
        modelLoaded = true;
        onProgress?.(...progress);
        job.signal.throwIfAborted();
      });
      job.signal.throwIfAborted();
      return track;
    } finally {
      if (active === job) {
        active = undefined;
        if (modelLoaded) idleTimer = setTimeout(cancel, 180000);
      }
    }
  }
  return { demo: buffet.track, tour: tour.track, generate, cancel };
}
