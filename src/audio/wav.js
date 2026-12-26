export const rate = 24000;

// Reference WAVs contain an extra LIST chunk. Read RIFF chunk boundaries instead of
// guessing a fixed header size or letting AudioContext resample the voice prompt.
export function decodeWav(bytes) {
  const view = ArrayBuffer.isView(bytes)
    ? new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new DataView(bytes);
  const tag = (offset) =>
    String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + offset, 4));
  if (view.byteLength < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') {
    throw new Error('无效的 RIFF/WAVE 文件');
  }
  const end = view.getUint32(4, true) + 8;
  if (end < 12 || end > view.byteLength) throw new Error('WAV 文件长度不正确');

  let hasFormat = false;
  let dataStart, dataSize;
  let offset = 12;
  while (offset < end) {
    if (offset + 8 > end) throw new Error('WAV 数据块头不完整');
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    offset = start + size + (size % 2); // RIFF chunks are word-aligned.
    if (offset > end) throw new Error('WAV 数据块长度不正确');
    if (id === 'fmt ') {
      if (
        size < 16 ||
        view.getUint16(start, true) !== 1 ||
        view.getUint16(start + 2, true) !== 1 ||
        view.getUint32(start + 4, true) !== rate ||
        view.getUint16(start + 12, true) !== 2 ||
        view.getUint16(start + 14, true) !== 16
      ) {
        throw new Error('录音需要 24 kHz、16 位单声道 PCM WAV');
      }
      hasFormat = true;
    } else if (id === 'data') {
      dataStart = start;
      dataSize = size;
    }
  }
  if (!hasFormat || !dataSize || dataSize % 2) throw new Error('WAV 缺少格式或有效的音频数据');
  const samples = new Float32Array(dataSize / 2);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(dataStart + i * 2, true) / 32768;
  }
  return samples;
}

export function wav(samples) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const label = (offset, s) => Array.from(s, (c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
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
    view.setInt16(44 + 2 * i, Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32768))), true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}
