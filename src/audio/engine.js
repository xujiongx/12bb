import { resample } from './pitch.js';
import workerCode from './inference.worker.js?raw';
import { clips, transcripts } from './recordings.js';
import { preparePrompt, trimMargins } from './voice.js';
import { rate } from './wav.js';

export { clips, rate };
export { wav } from './wav.js';

// The pinned loader and chunks are classic scripts so file:// works without fetch.
// Only this adapter touches their globals. Reject a missing or empty chunk on load.
const modelPath = './zipvoice/runtime/';
const missing = '语音模型缺失或不完整，请按使用说明恢复。';
let session;

function loadScript(filename, signal) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    let part;
    const receive = (value) => {
      if (document.currentScript === script) part = value;
    };
    // A cancelled script can still execute after the next one starts.
    window.studioModelPart = receive;
    function finish(value, error) {
      script.remove();
      if (window.studioModelPart === receive) window.studioModelPart = () => {};
      signal.removeEventListener('abort', cancel);
      if (error) reject(error);
      else resolve(value);
    }
    const cancel = () => finish(null, signal.reason);
    script.onload = () => {
      const value = filename === 'loader.js' ? window.studioRuntime : part;
      finish(value, value ? null : new Error(missing));
    };
    script.onerror = () => finish(null, new Error(missing));
    script.src = modelPath + filename;
    signal.addEventListener('abort', cancel, { once: true });
    document.head.append(script);
  });
}

function createWorker(program) {
  // Keep the generated Emscripten loader and the worker in the same scope even
  // after Vite minification. Neither the WASM binary nor the data go through Vite.
  const source = [
    'function boot(Module) {\nModule.createModel = () => createOfflineTts(Module);\n',
    program,
    '\n}\n',
    workerCode,
  ];
  const url = URL.createObjectURL(new Blob(source, { type: 'text/javascript' }));
  try {
    return new Worker(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// A session has at most one outstanding request. Rendering a script is sequential.
function request(job, data) {
  return new Promise((resolve, reject) => {
    job.pending = { resolve, reject };
    job.worker.postMessage(data);
  });
}

async function start(job, progress) {
  const { signal } = job.controller;
  const runtime = window.studioRuntime || (await loadScript('loader.js', signal));
  signal.throwIfAborted();
  const { program, size, dataSize, parts } = runtime;
  if (!program || !size || !dataSize || !parts?.length) throw Error(missing);
  const worker = (job.worker = createWorker(program));
  worker.onmessage = ({ data }) => {
    if (data.error) job.pending?.reject(new Error(data.error));
    else job.pending?.resolve(data);
    job.pending = null;
  };
  worker.onerror = (event) => {
    job.failure = new Error(event.message);
    job.pending?.reject(job.failure);
  };
  worker.postMessage({ size });
  for (const name of parts) {
    const embedded = document.getElementById(name);
    const part = embedded ? embedded.textContent : await loadScript(name, signal);
    signal.throwIfAborted();
    if (job.failure) throw job.failure;
    if (!part) throw Error(missing);
    const { loaded } = await request(job, { part });
    progress(loaded / size);
  }
  if (!(await request(job, { dataSize })).ready) throw Error('模型初始化失败');
}

export function dispose() {
  if (!session) return;
  const { controller, worker, pending } = session;
  session = undefined;
  controller.abort();
  pending?.reject(controller.signal.reason);
  worker?.terminate();
}

export async function speak(text, who, speed, progress) {
  const job = (session ??= { controller: new AbortController() });
  try {
    if (!job.worker) await start(job, progress);
    job.controller.signal.throwIfAborted();
    if (job.failure) throw job.failure;
    progress(1);
    const pitch = who === 'yier' ? 39 : 43;
    const { samples } = await request(job, {
      text,
      config: {
        speed,
        numSteps: 6,
        // speechText already splits at natural pauses (at most 38 characters).
        // Keep the model from hard-splicing more clips or cutting quiet tails.
        silenceScale: 1,
        extra: { guidance_scale: 2.6, min_words_in_sentence: 40, max_words_in_sentence: 40 },
        referenceText: transcripts[who],
        referenceAudio: resample(preparePrompt(clips[who], who), 50, pitch),
        referenceSampleRate: rate,
      },
    });
    return trimMargins(resample(samples, pitch, 50));
  } catch (error) {
    if (job === session) dispose();
    throw error;
  }
}
