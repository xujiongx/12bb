import { Zip, ZipDeflate, ZipPassThrough, strToU8 } from 'fflate';
import { rate, wav } from '../../audio/wav.js';

const pad = (n, width = 2) => String(n).padStart(width, '0');
function timestamp(sample) {
  const ms = Math.round((sample * 1000) / rate);
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => pad(part)).join(':') + ',' + pad(ms % 1000, 3);
}

// Prefixes preserve order and avoid filename collisions after removing unsafe characters.
function filename(i, name) {
  return pad(i + 1, 3) + '-' + name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_') + '.wav';
}

export async function studioBundle({ samples, regions }, lines, names) {
  // Snapshot names and text before the first await. The live editor can change during export.
  const speakers = new Map();
  const cuts = regions.map(({ who, row, start, end }, i) => {
    const name = names[who];
    if (!speakers.has(who)) {
      speakers.set(who, { id: who, name, file: 'tracks/' + filename(speakers.size, name) });
    }
    return { who, row, start, end, text: lines[row].text, file: 'lines/' + filename(i, name) };
  });
  const manifest = {
    type: '12bb-timeline', version: 1, sampleRate: rate, sampleCount: samples.length,
    mix: 'mix.wav', subtitles: 'subtitles.srt', speakers: [...speakers.values()], lines: cuts,
  };
  const subtitles = cuts.map(({ who, text, start, end }, i) => [
    String(i + 1), timestamp(start) + ' --> ' + timestamp(end),
    speakers.get(who).name + '：' + text.trim().replace(/[\n\r]+/g, ' '),
  ].join('\r\n')).join('\r\n\r\n');

  const chunks = [];
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    chunks.push(chunk);
  });
  function add(path, data, compress = false) {
    const entry = compress ? new ZipDeflate(path, { level: 1 }) : new ZipPassThrough(path);
    zip.add(entry);
    entry.push(data, true);
  }
  const encode = async (audio) => new Uint8Array(await wav(audio).arrayBuffer());
  add('timeline.json', strToU8(JSON.stringify(manifest, null, 2)));
  add(manifest.subtitles, strToU8(subtitles + '\r\n'));
  add(manifest.mix, await encode(samples));
  for (const { start, end, file } of cuts) add(file, await encode(samples.subarray(start, end)));

  // One reusable buffer for all stems. Deflate the silence instead of storing a full copy
  // of the mix per voice. All offsets use half-open PCM sample ranges [start, end).
  const stem = new Float32Array(samples.length);
  for (const { id, file } of speakers.values()) {
    stem.fill(0);
    for (const { who, start, end } of cuts) {
      if (who === id) stem.set(samples.subarray(start, end), start);
    }
    add(file, await encode(stem), true);
  }
  zip.end();
  return new Blob(chunks, { type: 'application/zip' });
}
