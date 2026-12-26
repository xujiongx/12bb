import { rate, wav } from '../../audio/wav.js';

const limit = 10;

// List metadata without copying ten long recordings into memory. Each transaction
// commits the metadata, WAV and any evictions together, including across tabs.
function access(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('12bb-studio-history', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true });
      request.result.createObjectStore('audio');
    };
    request.onerror = request.onblocked = () => reject(Error('无法打开成品库。'));
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction(['entries', 'audio'], mode);
        tx.onabort = () => reject(tx.error);
        const result = operation(tx.objectStore('entries'), tx.objectStore('audio'));
        tx.oncomplete = () => resolve(result?.result);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export async function archive({ samples, regions }, { lines, speed, gap }, names) {
  // Freeze all editable fields before yielding. Deleted or renamed voices remain playable.
  const entry = {
    created: Date.now(),
    duration: samples.length / rate,
    lines: lines.map(({ text, who }) => ({ text, who })),
    names: Object.fromEntries(lines.map(({ who }) => [who, names[who]])),
    regions,
    speed,
    gap,
  };
  const blob = wav(samples);
  await access('readwrite', (entries, audio) => {
    entries.add(entry).onsuccess = (event) => audio.put(blob, event.target.result);
    entries.getAllKeys().onsuccess = (event) => {
      for (const id of event.target.result.slice(0, -limit)) {
        entries.delete(id);
        audio.delete(id);
      }
    };
  });
}

export const recent = () => access('readonly', (entries) => entries.getAll());
export const recording = (id) => access('readonly', (_, audio) => audio.get(id));
export const remove = (id) => access('readwrite', (entries, audio) => {
  entries.delete(id);
  audio.delete(id);
});
