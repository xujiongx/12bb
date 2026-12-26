import { checkName, getVoice, newVoiceId, registerVoice, unregisterVoice } from './registry.js';
import { validateVoice, checkSamples, decodeVoicePack } from './voice-pack.js';
import { rate } from './wav.js';

// The catalogue is tiny. Only read large recordings when playing or rendering a voice.
const bundles = new Map();
export function addBundledVoice(pack) {
  const { profile, samples } = decodeVoicePack(pack);
  checkName(profile);
  bundles.set(profile.id, pack);
  registerVoice({ ...profile, builtin: true, duration: samples.length / rate });
}

let db, ready;
export const libraryWarnings = [];
export const canSave = () => Boolean(db);
function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('12bb-voices', 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('profiles', { keyPath: 'id' });
      store.createIndex('name', 'name', { unique: true });
      request.result.createObjectStore('recordings');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => reject(Error('浏览器存储不可用。'));
  });
}
function read(store, method, ...params) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store)[method](...params);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(Error('无法读取本地声音，请重新打开页面。'));
  });
}

async function restore() {
  try {
    db = await database();
    for (const row of await read('profiles', 'getAll')) {
      try {
        const profile = validateVoice(row);
        checkName(profile);
        registerVoice({ ...profile, duration: row.duration, stamp: row.stamp });
      } catch (error) { libraryWarnings.push('本地声音加载失败 · ' + error.message); }
    }
  } catch {
    db = null;
    libraryWarnings.push('浏览器禁用了本地存储。仍可试读和导出声音包，请换用正常窗口保存。');
  }
}
export function initLibrary() {
  return ready ??= restore();
}

export async function storedSamples(profile) {
  if (bundles.has(profile.id)) return decodeVoicePack(bundles.get(profile.id)).samples;
  const row = await read('recordings', 'get', profile.id);
  if (!row || row.stamp !== profile.stamp) throw Error('声音已被其他页面修改或删除，请刷新。');
  return checkSamples(row.samples);
}

// Metadata and PCM commit together. A stale tab must never overwrite another edit.
async function write(id, previous, next, samples) {
  if (!db) throw Error('本地存储不可用，请导出声音包。');
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['profiles', 'recordings'], 'readwrite');
    const profiles = tx.objectStore('profiles');
    const recordings = tx.objectStore('recordings');
    const request = profiles.get(id);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(Error('未能保存。请检查同名声音、存储空间，或刷新获取其他页面的更改。'));
    request.onsuccess = () => {
      if (previous ? previous.stamp !== request.result?.stamp : request.result) return tx.abort();
      if (next) {
        profiles.put(next);
        recordings.put({ samples, stamp: next.stamp }, id);
      } else {
        profiles.delete(id);
        recordings.delete(id);
      }
    };
  });
}
export async function saveVoice(raw, samples, previous) {
  const profile = validateVoice(raw);
  checkName(profile, Boolean(previous));
  if (previous && (previous.builtin || previous.id !== profile.id)) throw Error('无法覆盖该声音。');
  const row = { ...profile, duration: checkSamples(samples).length / rate, stamp: newVoiceId() };
  await write(profile.id, previous, row, samples);
  return registerVoice(row);
}
export async function removeVoice(profile) {
  if (profile.builtin || getVoice(profile.id) !== profile) throw Error('无法移除该声音。');
  await write(profile.id, profile);
  unregisterVoice(profile.id);
}
