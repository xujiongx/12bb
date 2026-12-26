import { rate } from '../../audio/wav.js';

const words =
  typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;

function breakCost(last, next, wordEnd) {
  if (!next) return 0;
  if (/[，。！？；、：,.!?;:～…）」”》]/.test(next) || /[（「“《]/.test(last)) return 80;
  if (/[。！？!?]/.test(last)) return 0;
  if (/[，；：,;:]/.test(last) || !last.trim()) return 1;
  if (last === '、') return 9;
  return wordEnd ? 32 : 42;
}

// Choose breaks for the entire line, so a long first caption won't leave a one-word tail.
function splitLine(text) {
  const chars = Array.from(text);
  if (chars.length <= 16) return [text];
  const boundaries = new Set();
  let offset = 0;
  for (const { segment } of words?.segment(text) ?? []) {
    offset += Array.from(segment).length;
    boundaries.add(offset);
  }
  const cost = [0];
  const previous = [];
  for (let end = 1; end <= chars.length; end++) {
    const penalty = breakCost(chars[end - 1], chars[end], boundaries.has(end));
    cost[end] = Infinity;
    for (let start = Math.max(0, end - 19); start < end; start++) {
      const size = end - start;
      const lengthCost = 2 * Math.max(0, 9 - size) + 13 * Math.max(0, size - 16);
      const score = cost[start] + 8 + lengthCost + penalty + (size - 12) ** 2 / 100;
      if (score < cost[end]) {
        cost[end] = score;
        previous[end] = start;
      }
    }
  }
  const result = [];
  for (let end = chars.length; end > 0; end = previous[end]) {
    result.unshift(chars.slice(previous[end], end).join(''));
  }
  return result;
}

// Look for a quiet interval close to the estimated break. Keep the estimate if the
// speaker doesn't pause. A bounded search keeps adjacent captions in reading order.
function atPause(samples, estimate, radius) {
  if (!samples?.length || radius < 0.04) return estimate;
  const hop = rate / 100;
  const start = Math.round((estimate - radius) * rate);
  const frames = Math.floor((2 * radius * rate) / hop);
  let quiet = 0;
  let best = estimate;
  let bestScore = Infinity;
  for (let i = 0; i <= frames; i++) {
    const pos = start + i * hop;
    let power = 0;
    // A final non-silent frame flushes any quiet stretch at the search boundary.
    if (i < frames) {
      for (let j = pos; j < pos + hop; j++) power += samples[j] ** 2;
    }
    if (i < frames && power < 0.00025 * hop) {
      // -36 dBFS
      quiet++;
      continue;
    }
    if (quiet >= 4) {
      const center = (pos - (quiet * hop) / 2) / rate;
      const score = Math.abs(center - estimate) - 0.004 * quiet;
      if (score < bestScore) {
        best = center;
        bestScore = score;
      }
    }
    quiet = 0;
  }
  return best;
}

export function captions(lines, { samples, regions }) {
  return regions.flatMap(({ start, end, who, row }) => {
    const parts = splitLine(lines[row].text);
    const sizes = parts.map((part) => Array.from(part).length);
    const secondsPerChar = (end - start) / rate / sizes.reduce((sum, n) => sum + n, 0);
    let from = start / rate;
    let used = 0;
    return parts.map((text, i) => {
      used += sizes[i];
      let to = end / rate;
      if (i + 1 < parts.length) {
        const estimate = start / rate + used * secondsPerChar;
        const radius = Math.min(0.4, 0.35 * secondsPerChar * Math.min(sizes[i], sizes[i + 1]));
        to = atPause(samples, estimate, radius);
      }
      const caption = { start: from, end: to, text, who, row };
      from = to;
      return caption;
    });
  });
}
