import { synthesize } from './utterance.js';
import workerCode from './inference.worker.js?raw';
import { referenceClips, transcripts } from './references.js';
import { getVoice } from './registry.js';
import { storedSamples } from './library.js';
import { pitchRatio, stylize } from './effects.js';
import { speechText } from './text.js';

// The pinned loader and chunks are classic scripts so file:// works without fetch.
// Only this adapter touches their globals. Reject a missing or empty chunk on load.
let modelPath = './zipvoice/runtime/';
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
    signal.throwIfAborted();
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

// Only an embedding application may configure this trusted script directory.
// Voice packs never supply code, provider URLs or model paths.
export function setModelPath(path) {
  if (session) throw Error('请先释放正在使用的模型。');
  modelPath = path.endsWith('/') ? path : path + '/';
}

export async function resolveVoice(profile) {
  if (!profile) throw Error('找不到声音，请检查台词角色。');
  const source = profile.source;
  return source
    ? { profile: { ...profile, transcript: transcripts[source] }, samples: referenceClips[source] }
    : { profile, samples: await storedSamples(profile) };
}

export async function speak(text, who, speed, progress = () => {}, draft) {
  if (session?.busy) throw Error('已有台词正在生成，请稍后再试。');
  const job = (session ??= { controller: new AbortController() });
  job.busy = true;
  const { signal } = job.controller;
  try {
    const { profile, samples } = draft ?? await resolveVoice(getVoice(who));
    signal.throwIfAborted();
    if (!job.worker) await start(job, progress);
    signal.throwIfAborted();
    if (job.failure) throw job.failure;
    const modelVoice = profile.source ?? profile.id;
    const transcript = profile.source ? profile.transcript : speechText(profile.transcript).join('');
    const tempo = Math.max(0.55, Math.min(1.7, speed * profile.speed / pitchRatio(profile.pitch)));
    const result = await synthesize(text, modelVoice, tempo, samples, transcript, async (line, config, attempt) => {
      progress(1, attempt);
      signal.throwIfAborted();
      const { samples } = await request(job, { text: line, config });
      return samples;
    });
    signal.throwIfAborted();
    return stylize(result, profile);
  } catch (error) {
    if (job === session) dispose();
    throw error;
  } finally {
    job.busy = false;
  }
}
