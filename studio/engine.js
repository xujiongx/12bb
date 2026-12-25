'use strict';
// The browser gets both reference clips as raw 24 kHz PCM, even on a file:// URL.
window.studioAudio = (() => {
  const rate = 24000;
  const transcripts = {
    yier: '大家好，我叫一二。听说大家都在问我为什么叫一二，下面我来介绍一下我的来历吧。',
    bubu: '大家好，我叫布布。上个视频，一二宝做了自我介绍，我也给大家做个自我介绍吧。',
  };
  const clips = {};
  for (const [id, base64] of Object.entries(window.studioPCM)) {
    const raw = atob(base64);
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    clips[id] = Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 32768);
  }

  // Run the synchronous inference in a dedicated worker. Termination also cancels a long line.
  function inWorker() {
    let model,
      bytes,
      filled = 0;
    const fail = (error) => postMessage({ error: String(error) });
    self.onunhandledrejection = (event) => fail(event.reason);
    self.onmessage = ({ data }) => {
      try {
        if (data.size) {
          bytes = new Uint8Array(data.size);
        } else if (data.part) {
          if (bytes.setFromBase64) {
            filled += bytes.subarray(filled).setFromBase64(data.part).written;
          } else {
            const raw = atob(data.part);
            for (let i = 0; i < raw.length; i++) bytes[filled++] = raw.charCodeAt(i);
          }
          postMessage({ loaded: filled });
        } else if (data.dataSize) {
          if (filled !== bytes.length) throw Error('模型文件不完整');
          const binary = bytes.slice(data.dataSize);
          let packageBytes = bytes.buffer;
          bytes = null;
          boot({
            wasmBinary: binary,
            getPreloadedPackage: () => {
              const result = packageBytes;
              packageBytes = null;
              return result;
            },
            print: () => {},
            printErr: () => {},
            onAbort: fail,
            onRuntimeInitialized() {
              model = this.createModel();
              postMessage({ ready: true });
            },
          });
        } else if (data.text) {
          const { samples, sampleRate } = model.generateWithConfig(data.text, data.config);
          if (sampleRate !== 24000 || !samples.length || !samples.every(Number.isFinite)) {
            throw Error('没有可播放的音频');
          }
          postMessage({ samples }, [samples.buffer]);
        }
      } catch (error) {
        fail(error);
      }
    };
  }

  const base = 'vendor/zipvoice/runtime/';
  let worker,
    pending,
    ready = false;
  function dispose() {
    worker?.terminate();
    worker = null;
    ready = false;
    pending?.reject(new DOMException('取消生成', 'AbortError'));
    pending = null;
  }
  function request(payload) {
    return new Promise((resolve, reject) => {
      pending = { resolve, reject };
      worker.postMessage(payload);
    });
  }
  async function start(progress) {
    if (!window.studioRuntime) throw Error('找不到本地语音模型，请查看使用说明。');
    const { program, size, dataSize, parts } = window.studioRuntime;
    const source = [
      'function boot(Module) {',
      'Module.createModel = () => createOfflineTts(Module);',
      program,
      '}',
      '(' + inWorker.toString() + ')();',
    ].join(String.fromCharCode(10));
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    try {
      worker = new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const active = worker;
    worker.onmessage = ({ data }) => {
      if (worker !== active || !pending) return;
      if (data.error) pending.reject(new Error(data.error));
      else pending.resolve(data);
      pending = null;
    };
    worker.onerror = (event) => {
      if (worker === active) pending?.reject(new Error(event.message));
    };
    worker.postMessage({ size });
    // Chunk scripts stay outside the initial page and do not require a server or network.
    for (const filename of parts) {
      const embedded = document.getElementById(filename);
      if (embedded) {
        const { loaded } = await request({ part: embedded.textContent });
        progress(loaded / size);
        continue;
      }
      const script = document.createElement('script');
      script.src = base + filename;
      // A cancelled request may still execute after the next job has started.
      let received = false;
      const receive = (part) => {
        if (document.currentScript !== script || received || !part) return;
        received = true;
        active.postMessage({ part });
      };
      window.studioModelPart = receive;
      try {
        const { loaded } = await new Promise((resolve, reject) => {
          pending = { resolve, reject };
          script.onerror = () => reject(Error('模型文件缺失，请查看使用说明。'));
          script.onload = () => {
            if (!received) reject(Error('模型文件不完整，请查看使用说明。'));
          };
          document.head.append(script);
        });
        progress(loaded / size);
      } finally {
        script.remove();
        if (window.studioModelPart === receive) window.studioModelPart = () => {};
      }
    }
    if (!(await request({ dataSize })).ready) throw Error('模型初始化失败');
    ready = true;
  }
  async function speak(text, who, speed, progress) {
    try {
      if (!ready) await start(progress);
      progress(1);
      const { samples } = await request({
        text,
        config: {
          speed,
          numSteps: 2,
          referenceText: transcripts[who],
          referenceAudio: clips[who],
          referenceSampleRate: rate,
        },
      });
      return samples;
    } catch (error) {
      if (error.name !== 'AbortError') dispose();
      throw error;
    }
  }

  function wav(samples) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const label = (offset, s) =>
      Array.from(s, (c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
    label(0, 'RIFF');
    view.setUint32(4, buffer.byteLength - 8, true);
    label(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    label(36, 'data');
    view.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) {
      view.setInt16(44 + 2 * i, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }
  return { clips, rate, speak, dispose, wav, transcripts };
})();
