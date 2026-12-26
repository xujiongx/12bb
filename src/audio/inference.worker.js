// The model loader provides boot(Module) when the browser creates this worker.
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
      // A duration shorter than the reference can return zero frames and rate 0.
      // Let the caller retry without tearing down the model or swallowing real errors.
      if (samples.length && (sampleRate !== 24000 || !samples.every(Number.isFinite))) {
        throw Error('没有可播放的音频');
      }
      postMessage({ samples }, [samples.buffer]);
    }
  } catch (error) {
    fail(error);
  }
};
