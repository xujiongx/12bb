import * as mp4 from 'mp4-muxer';
import * as webm from 'webm-muxer';
import { resample } from '../../audio/pitch.js';

// Chrome on macOS accepts AAC at 48 kHz, but not at the studio's 24 kHz.
const sampleRate = 48000;
const formats = [
  { type: 'video/mp4', lib: mp4, video: 'avc1.42001f', audio: 'mp4a.40.2', v: 'avc', a: 'aac' },
  { type: 'video/webm', lib: webm, video: 'vp8', audio: 'opus', v: 'V_VP8', a: 'A_OPUS' },
];

async function selectFormat({ width, height }, fps) {
  if (globalThis.VideoEncoder && globalThis.AudioEncoder) {
    for (const format of formats) {
      const video = {
        codec: format.v === 'avc' && width * height > 1280 * 720 ? 'avc1.420028' : format.video,
        width,
        height,
        framerate: fps,
        bitrate: width * height > 1280 * 720 ? 8_000_000 : 4_000_000,
        latencyMode: 'quality',
      };
      const audio = { codec: format.audio, sampleRate, numberOfChannels: 1, bitrate: 96_000 };
      const [v, a] = await Promise.all([
        VideoEncoder.isConfigSupported(video),
        AudioEncoder.isConfigSupported(audio),
      ]);
      if (v.supported && a.supported) return { format, video, audio };
    }
  }
  throw Error('当前浏览器不支持视频编码，请用桌面版 Chrome 或 Edge 导出视频。');
}

function addAudio(muxer, packets, codec, samples) {
  // Apple's AAC-LC encoder emits three extra 1024-sample packets including
  // 2112 leading samples. Skip only the two whole priming packets and keep
  // the decoder configuration reported on the first packet. Other encoders
  // and Opus retain their own timing.
  const padded =
    codec === 'aac' &&
    packets.length === Math.ceil(samples / 1024) + 3 &&
    packets[0].chunk.byteLength === 4;
  const first = padded ? 2 : 0;
  const last = padded ? first + Math.ceil((samples + 64) / 1024) : packets.length;
  for (let i = first; i < last; i++) {
    muxer.addAudioChunk(packets[i].chunk, packets[i === first ? 0 : i].meta);
  }
}

// Drive both tracks from media time. Slow frames never stretch speech or skip a shot.
export async function encodeMovie({ canvas, draw, samples, rate, fps = 24, signal, onProgress }) {
  signal?.throwIfAborted();
  if (!samples.length || (rate !== 24000 && rate !== sampleRate)) throw Error('请先生成对话音频。');
  onProgress?.(0);
  const { format, video, audio } = await selectFormat(canvas, fps);
  signal?.throwIfAborted();
  const pcm = rate === sampleRate ? samples : resample(samples, 2, 1);
  const frames = Math.ceil((pcm.length * fps) / sampleRate);
  const target = new format.lib.ArrayBufferTarget();
  const muxer = new format.lib.Muxer({
    target,
    video: { codec: format.v, width: canvas.width, height: canvas.height, frameRate: fps },
    audio: { codec: format.a, sampleRate, numberOfChannels: 1 },
    firstTimestampBehavior: 'offset',
    ...(format.lib === mp4 && { fastStart: 'in-memory' }),
  });

  // WebCodecs reports errors asynchronously, including exceptions in muxer callbacks.
  let failure;
  const error = (reason) => {
    failure ??= reason;
  };
  const packets = [];
  const output = (chunk, meta) => {
    try {
      if (!failure) muxer.addVideoChunk(chunk, meta);
    } catch (err) {
      error(err);
    }
  };
  const videoEncoder = new VideoEncoder({ output, error });
  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => packets.push({ chunk, meta }),
    error,
  });
  const check = () => {
    signal?.throwIfAborted();
    if (failure) throw failure;
  };
  const time = (i) => Math.round((i * 1e6) / fps);
  try {
    videoEncoder.configure(video);
    audioEncoder.configure(audio);
    let offset = 0;
    let lastYield = performance.now();
    for (let i = 0; i < frames; i++) {
      check();
      draw(i / fps);
      const frame = new VideoFrame(canvas, { timestamp: time(i), duration: time(i + 1) - time(i) });
      try {
        videoEncoder.encode(frame, { keyFrame: i % (2 * fps) === 0 });
      } finally {
        frame.close();
      }
      const end = Math.min(pcm.length, Math.round(((i + 1) * sampleRate) / fps));
      const sound = new AudioData({
        format: 'f32',
        sampleRate,
        numberOfChannels: 1,
        numberOfFrames: end - offset,
        timestamp: Math.round((offset * 1e6) / sampleRate),
        data: pcm.subarray(offset, end),
      });
      try {
        audioEncoder.encode(sound);
      } finally {
        sound.close();
      }
      offset = end;
      onProgress?.((i + 1) / (frames + 1));
      // Bound outstanding frames and let navigation, cancellation and progress paint.
      while (
        videoEncoder.encodeQueueSize > 5 ||
        audioEncoder.encodeQueueSize > 8 ||
        performance.now() - lastYield > 40
      ) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        check();
        lastYield = performance.now();
      }
    }
    await Promise.all([videoEncoder.flush(), audioEncoder.flush()]);
    check();
    addAudio(muxer, packets, format.a, pcm.length);
    muxer.finalize();
    const blob = new Blob([target.buffer], { type: format.type });
    onProgress?.(1);
    return blob;
  } finally {
    if (videoEncoder.state !== 'closed') videoEncoder.close();
    if (audioEncoder.state !== 'closed') audioEncoder.close();
  }
}
