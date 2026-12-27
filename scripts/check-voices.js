import { readFile } from 'node:fs/promises';
import { decodeWav, rate } from '../src/audio/wav.js';

const ms = rate / 1000;
const time = (samples) => Math.round(samples / ms);
const db = (value) => value ? Number((20 * Math.log10(value)).toFixed(2)) : null;
const labels = {
  silent: '全静音', quiet: '电平过低', clipped: '连续满幅', peak: '触及满幅', edge: '边界电平偏高',
  click: '孤立跳变', dropout: '语音中骤然归零', pause: '长停顿', repeat: '相邻波形完全重复',
};

function rms(x, start, end) {
  let energy = 0;
  for (let i = start; i < end; i++) energy += x[i] ** 2;
  return Math.sqrt(energy / (end - start));
}

// Sibilants have many large differences in a row. Only flag a jump that stands
// out against its neighbours, excluding the impulse and its immediate return.
function isolated(x, i) {
  const delta = Math.abs(x[i] - x[i - 1]);
  if (delta < 0.25) return false;
  for (let j = Math.max(1, i - ms); j <= Math.min(x.length - 1, i + ms); j++) {
    if (Math.abs(i - j) > 2 && Math.abs(x[j] - x[j - 1]) * 4 >= delta) return false;
  }
  return true;
}

// Search for a duplicated 5–200 ms buffer at any alignment. The last position
// of a PCM16 value only suggests a lag. Verify a whole period sample by sample.
function repeatedBlock(x) {
  const last = new Int32Array(65536).fill(-1);
  for (let i = 0; i < x.length; i++) {
    if (Math.abs(x[i]) < 0.03) continue;
    const value = Math.round(x[i] * 32768) + 32768;
    const prev = last[value];
    last[value] = i;
    const lag = i - prev;
    if (prev < 0 || x[prev] !== x[i] || lag < 5 * ms || lag > 200 * ms) continue;
    let end = i + 1, start = i;
    while (end < x.length && end - start < lag && x[end] === x[end - lag]) end++;
    while (start > lag && end - start < lag && x[start - 1] === x[start - lag - 1]) start--;
    if (end - start === lag && rms(x, start, end) > 0.02) {
      return { code: 'repeat', atMs: time(start), durationMs: time(lag) };
    }
  }
}

// Input is a decoded 24 kHz PCM16 voice. Keep the first example of each defect
// and the longest pause. A file cannot establish whether playback stalled.
export function checkVoice(x) {
  const issues = [];
  function flag(code, start, length) {
    const issue = { code, atMs: time(start) };
    if (length) issue.durationMs = time(length);
    issues.push(issue);
  }
  let peak = 0, full = -1, clipped = -1, jump = -1, zero = 0, dropped = false;
  for (let i = 0; i < x.length; i++) {
    peak = Math.max(peak, Math.abs(x[i]));
    if (x[i] === -1 || x[i] === 32767 / 32768) {
      if (full < 0) full = i;
      if (clipped < 0 && x[i] === x[i - 1] && x[i] === x[i - 2]) clipped = i - 2;
    }
    if (i && jump < 0 && isolated(x, i)) jump = i;
    if (x[i] === 0) zero++;
    else {
      // Faded line breaks lack loud samples on both sides of the zero run.
      const start = i - zero, side = 2 * ms;
      if (!dropped && zero >= 3 * ms && start >= side && i + side <= x.length &&
          rms(x, start - side, start) > 0.03 && rms(x, i, i + side) > 0.03) {
        flag('dropout', start, zero);
        dropped = true;
      }
      zero = 0;
    }
  }
  if (!peak) flag('silent', 0);
  if (clipped >= 0) flag('clipped', clipped);
  else if (full >= 0) flag('peak', full);
  if (jump >= 0) flag('click', jump);
  if (Math.abs(x[0]) > 0.03) flag('edge', 0);
  else if (Math.abs(x.at(-1)) > 0.03) flag('edge', x.length - 1);
  const repeat = repeatedBlock(x);
  if (repeat) issues.push(repeat);

  let lastActiveEnd = -1, gap = 0, gapStart = 0;
  for (let i = 0; i < x.length; i += 5 * ms) {
    const end = Math.min(i + 5 * ms, x.length);
    if (rms(x, i, end) < 10 ** (-50 / 20)) continue;
    if (lastActiveEnd >= 0 && i - lastActiveEnd > gap) {
      gap = i - lastActiveEnd;
      gapStart = lastActiveEnd;
    }
    lastActiveEnd = end;
  }
  if (peak && lastActiveEnd < 0) flag('quiet', 0);
  if (gap > 600 * ms) flag('pause', gapStart, gap);
  const status = !peak || clipped >= 0 ? 'fail' : issues.length ? 'review' : 'pass';
  return {
    status, durationMs: time(x.length), peakDb: db(peak), rmsDb: db(rms(x, 0, x.length)),
    longestPauseMs: time(gap), issues,
  };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const files = args.filter((arg) => arg !== '--json');
  if (!files.length) {
    console.error('用法  node scripts/check-voices.js [--json] 台词.wav [更多文件.wav ...]');
    process.exitCode = 2;
  }
  const reports = [];
  for (const file of files) {
    try {
      reports.push({ file, ...checkVoice(decodeWav(await readFile(file))) });
    } catch (error) {
      reports.push({ file, status: 'fail', error: error.message });
    }
  }
  if (reports.some((r) => r.status === 'fail')) process.exitCode = 1;
  if (args.includes('--json')) console.log(JSON.stringify(reports, null, 2));
  else for (const r of reports) {
    const state = { pass: '通过', review: '需复听', fail: '未通过' }[r.status];
    console.log(state, r.file, r.error ?? [
      r.durationMs + ' ms', '峰值 ' + (r.peakDb ?? '−∞') + ' dBFS',
      '最长内部停顿 ' + r.longestPauseMs + ' ms',
      ...r.issues.map((i) => labels[i.code] + ' @ ' + i.atMs + ' ms'),
    ].join(' · '));
  }
}
