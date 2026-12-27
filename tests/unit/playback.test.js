import assert from 'node:assert/strict';
import test from 'node:test';
import { inlineAssets } from '../fixtures/inline-assets.js';

const assets = inlineAssets();
const { createPlayer } = await import('../../src/features/studio/player.js');
assets.deregister();

// Observe the actual buffer-source starts without a browser, audio device or model.
function setup(t) {
  const starts = [];
  const noop = () => {};
  const nodes = {};
  const querySelector = (id) =>
    (nodes[id] ??= {
      querySelector,
      children: [],
      classList: { toggle: noop },
      setAttribute: noop,
      clientWidth: 10,
      clientHeight: 10,
      getContext: () => ({
        setTransform: noop,
        clearRect: noop,
        beginPath: noop,
        roundRect: noop,
        fill: noop,
        fillRect: noop,
      }),
    });
  const context = {
    state: 'running',
    currentTime: 1,
    destination: {},
    createBuffer: (_, n, rate) => ({ duration: n / rate, copyToChannel: noop }),
    createBufferSource: () => ({
      connect: noop,
      stop: noop,
      start: (at, offset) => starts.push(offset),
    }),
    createGain: () => ({
      connect: noop,
      gain: { setValueAtTime: noop, linearRampToValueAtTime: noop, cancelScheduledValues: noop },
    }),
  };
  const globals = {
    document: { getElementById: () => ({ querySelector, querySelectorAll: () => [] }) },
    ResizeObserver: class {
      observe() {}
    },
    AudioContext: class {
      constructor() {
        return context;
      }
    },
    requestAnimationFrame: noop,
    cancelAnimationFrame: noop,
    devicePixelRatio: 1,
    matchMedia: () => ({ matches: false }),
  };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
    globalThis[name] = value;
  }
  const player = createPlayer();
  player.playResult({ samples: new Float32Array(72000), regions: [], duration: 3 }, 'track');
  context.currentTime += 0.1;
  const seek = nodes['#seek'];
  function input(value) {
    seek.value = value;
    seek.oninput();
  }
  return { player, starts, seek, input, play: nodes['#studio-play'] };
}

test('连续拖动只在松手时从最终位置续播，键盘调整立即生效', (t) => {
  const { starts, seek, input } = setup(t);
  seek.onpointerdown?.();
  for (const at of [0.8, 1.2, 1.7, 2.2]) input(at);
  assert.deepEqual(starts, [0]);
  seek.onpointerup?.();
  seek.onchange?.();
  assert.deepEqual(starts, [0, 2.2]);
  input(2.3);
  assert.deepEqual(starts, [0, 2.2, 2.3]);
});

test('拖到结尾不重播，暂停和离开房间时不会被迟到的松手事件唤醒', (t) => {
  const { player, starts, seek, input, play } = setup(t);
  seek.onpointerdown?.();
  input(3);
  seek.onchange?.();
  assert.deepEqual(starts, [0]);
  seek.onpointerdown?.();
  input(1.5);
  seek.onpointerup?.();
  assert.deepEqual(starts, [0]);
  play.onclick();
  seek.onpointerdown?.();
  input(1.8);
  player.pause();
  seek.onpointerup?.();
  assert.deepEqual(starts, [0, 1.5]);
});
