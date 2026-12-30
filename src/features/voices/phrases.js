import { supplement, pitchBaseHz } from '../../../assets/一二布布语录/素材清单.json';

export const phrases = new Map(supplement.map(row => [row.id, row]));
export const favoritesKey = '12bb.phrases.v1';
let session;

// Keep IDs from the other collections when the standalone page shares this origin.
export function favorites() {
  if (session) return session;
  try {
    const ids = JSON.parse(localStorage.getItem(favoritesKey));
    if (Array.isArray(ids)) return new Set(ids);
  } catch { /* Private browsing may disable storage. */ }
  return new Set();
}

export function toggleFavorite(id) {
  const ids = favorites();
  if (ids.has(id)) ids.delete(id);
  else ids.add(id);
  try {
    localStorage.setItem(favoritesKey, JSON.stringify([...ids]));
    session = null;
    return true;
  } catch {
    session = ids;
    return false;
  }
}

export function savedLines() {
  return [...favorites()].map(id => phrases.get(id)).filter(row => row?.usage === '常用语')
    .map(row => row.role + '：' + row.text);
}

// Use the role's median for breaths and exclamations, which are poor pitch references.
export function suggestedPitch(row) {
  let hz = row.pitchHz;
  if (!hz) {
    const values = supplement.filter(r => r.role === row.role && r.pitchHz)
      .map(r => r.pitchHz).sort((a, b) => a - b);
    hz = values[Math.floor(values.length / 2)];
  }
  const shift = Math.round(12 * Math.log2(hz / pitchBaseHz[row.role]));
  return Math.max(-6, Math.min(6, shift)) || 0;
}
