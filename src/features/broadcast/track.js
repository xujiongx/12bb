import { dispose } from '../../audio/engine.js';
import { speechText } from '../../audio/text.js';
import { decodeWav, rate } from '../../audio/wav.js';
import { preset } from '../studio/presets.js';
import { parseScript } from '../studio/script.js';
import { compose, createSynthesis } from '../studio/synthesis.js';
import buffet from './buffet.wav?inline';

export const demoText = `布布：一二一二，去自助餐怎么吃才容易回本呀？
一二：嘿嘿布布，记住顺序很重要哦！先别着急吃主食和甜品。
布布：那我们先吃什么？
一二：优先海鲜、烤肉这些贵的硬菜，少量多次，不要一下子堆满盘子。
布布：原来是这样！那汤、炒饭、面条要放后面吗？
一二：对啦！主食很容易吃饱，留到最后想吃再吃，甜品水果当收尾。
布布：哇，学到啦，那我们今晚就去吃自助餐！
一二：哈哈，但是也不要暴饮暴食，吃得开心最重要～`;

// Sample offsets in the finished recording, excluding the pauses between speakers.
const bounds = [
  [0, 80738],
  [88019, 200986],
  [208252, 239512],
  [246914, 379834],
  [387289, 473516],
  [481022, 608703],
  [616023, 694490],
  [701780, 798315],
];
const settings = { speed: '1', gap: '0.3' };
const key = (who, parts) => JSON.stringify([who, parts]);
const lines = parseScript(demoText);
const takes = new Map(lines.map(({ who, text }, row) => [key(who, speechText(text)), row]));

function decodeDemo() {
  const base64 = buffet.slice(buffet.indexOf(',') + 1);
  const bytes = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(base64)
    : Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const samples = decodeWav(bytes);
  const regions = lines.map(({ who }, row) => {
    const [start, end] = bounds[row];
    return { who, row, start, end };
  });
  return { samples, regions, duration: samples.length / rate };
}

export function createTracks() {
  let original, synthesis, active, idleTimer;
  const demo = () => (original ??= decodeDemo());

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
      return { who, row, parts, take: takes.get(key(who, parts)) };
    });
    clearTimeout(idleTimer);
    const job = (active = new AbortController());
    const count = plan.reduce((n, line) => n + line.parts.length, 0);
    let done = 0;
    let modelLoaded = Boolean(idleTimer);
    try {
      // A cached result can also be cancelled in the same turn, e.g. when navigating away.
      await Promise.resolve();
      job.signal.throwIfAborted();
      if (plan.length === lines.length && plan.every(({ take }, row) => take === row))
        return demo();

      const rendered = [];
      for (const line of plan) {
        const { who, row, take } = line;
        let audio;
        if (take !== undefined) {
          const [start, end] = bounds[take];
          audio = demo().samples.subarray(start, end);
        } else {
          // The recording studio seeds its own picnic clips and caches each newly spoken part.
          synthesis ??= createSynthesis({ lines: preset(), ...settings });
          const track = await synthesis.render([line], settings, (fraction, speaker, index) => {
            job.signal.throwIfAborted();
            modelLoaded = true;
            onProgress?.(fraction, speaker, done + index, count);
            job.signal.throwIfAborted();
          });
          job.signal.throwIfAborted();
          audio = track.samples;
        }
        rendered.push({ who, row, audio });
        done += line.parts.length;
      }
      return compose(rendered, +settings.gap);
    } finally {
      if (active === job) {
        active = undefined;
        if (modelLoaded) idleTimer = setTimeout(cancel, 180000);
      }
    }
  }
  return { demo, generate, cancel };
}
