import { rate } from '../../audio/wav.js';
import { mix, clamp } from '../../shared/math.js';
import { drawLandscape } from './landscapes.js';
import { pair, ease } from './actors.js';

export const sizes = { wide: [1920, 1080], vertical: [1080, 1920], square: [1080, 1080] };
export function resize(canvas, aspect) {
  [canvas.width, canvas.height] = sizes[aspect];
}
function mouth({ audio, start }, time) {
  if (!audio) return 0;
  const at = Math.round(time * rate) - start;
  let p = 0;
  for (let i = Math.max(0, at - 440); i < Math.min(audio.length, at + 720); i += 5)
    p += audio[i] * audio[i];
  return clamp(Math.sqrt(p / 232) * 6.8);
}

// Fit the two actors before applying the camera move. Vertical shots restage
// the actors and keep a central caption band clear of social app controls.
function staging(w, shot, t, u) {
  const { camera, action, who, scene } = shot;
  const v = w < 600,
    square = w === 720;
  const shared = ['hug', 'split', 'give', 'stop', 'peek', 'pick', 'eat', 'walk'].includes(action);
  const close = camera === 'close' && !(shared && (v || square)),
    wide = camera === 'wide';
  const dir = who === 'yier' || (who === 'silent' && action === 'pick') ? 1 : -1;
  const forward = ease(u);
  const gap =
    action === 'hug'
      ? mix(126, 82, ease((u - 0.05) / 0.33))
      : ['split', 'eat', 'give', 'stop'].includes(action)
      ? 114
      : action === 'basket'
      ? 133
      : 121;
  const margin = action === 'ask' || action === 'stop' ? 155 : action === 'hug' ? 133 : 112;
  const group = Math.min(1.65, (w * 0.48) / ((action === 'hug' ? 123 : gap) + margin));
  const full = wide
    ? group * 0.77
    : camera === 'push'
    ? group * (0.94 + (w < 800 ? 0.09 : 0.16) * forward)
    : group;
  const portrait = close && !v && ['ask', 'talk', 'shy', 'love'].includes(action);
  const k = close
    ? (v
        ? 1.32
        : portrait
        ? square
          ? 2.37
          : 2.81
        : square
        ? 1.74
        : action === 'jump'
        ? 1.73
        : 2.01) +
      0.055 * forward
    : full;
  const solo = close && !shared && (v || square);
  const distance = k * (solo ? 158 : gap);
  let center = w / 2;
  if (close)
    center +=
      dir *
      (w *
        (v
          ? action === 'ask'
            ? -0.045
            : 0
          : square
          ? portrait
            ? -0.033
            : 0.02
          : portrait
          ? 0.148
          : 0.172) -
        distance);
  if (close && shared) center = w / 2 + dir * distance * 0.2;
  if (action === 'walk') center += (u - 0.5) * w * (close ? 0.04 : v ? 0.13 : square ? 0.2 : 0.42);
  const y = close
    ? v
      ? 521
      : portrait
      ? square
        ? 733
        : scene === 'lake'
        ? 795
        : 852
      : 614
    : v
    ? 515
    : wide
    ? 560
    : 599;
  const zoom = (close ? 1.27 : camera === 'push' ? 1.015 + forward * 0.085 : 1.025) + 0.008 * u;
  const pan = v
    ? { porch: 200, field: -192, lake: 0 }[scene]
    : square
    ? { porch: 125, field: -90, lake: 0 }[scene]
    : 0;
  return {
    k,
    center,
    distance,
    y,
    zoom,
    pan: pan + (close ? -dir * 46 : 0) + 8 * Math.sin(t * 0.42),
  };
}
function subtitle(c, text, w) {
  const vertical = w < 600;
  const base = vertical ? 24 : w === 720 ? 35 : 40;
  const chars = Array.from(text.trim().replace(/\s+/g, ' '));
  if (!chars.length) return;
  const rows = [];
  if (vertical && chars.length > 12) {
    let n =
      chars.findIndex((ch, i) => i >= chars.length - 12 && i < 11 && /[，。？！、：]/.test(ch)) + 1;
    if (!n) n = Math.ceil(chars.length / 2);
    rows.push(chars.splice(0, n).join(''));
  }
  rows.push(chars.join(''));
  const y = vertical ? 573 : 654;
  const shade = c.createLinearGradient(0, y - 90, 0, y + 100);
  shade.addColorStop(0, '#421c1200');
  shade.addColorStop(0.55, '#421c1244');
  shade.addColorStop(1, '#421c1200');
  c.fillStyle = shade;
  c.fillRect(0, y - 90, w, 190);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = '800 ' + base + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
  c.fillStyle = '#fffef9';
  c.strokeStyle = '#38211f';
  c.lineWidth = base * 0.155;
  rows.forEach((line, i) => {
    const top = y + (i - (rows.length - 1) / 2) * base * 1.27;
    const args = [line, w * 0.5, top, w * 0.88];
    c.strokeText(...args);
    c.fillText(...args);
  });
}
// Keep the ground plane under their feet as the camera pushes in.
function vOffset(w, zoom) {
  return 360 - (w < 600 ? 31 + 164 * (zoom - 1) : 0);
}
export function paint(canvas, plan, time, showText = true) {
  const { shots } = plan;
  const i = Math.max(
    0,
    shots.findLastIndex((shot) => shot.from <= time),
  );
  const shot = shots[i],
    { scene, from, to, action, who } = shot;
  const age = Math.max(0, time - from),
    u = clamp(age / (to - from));
  const c = canvas.getContext('2d', { alpha: false });
  const scale = canvas.height / 720,
    w = canvas.width / scale;
  c.save();
  c.scale(scale, scale);
  const stagingInfo = staging(w, shot, time, u);
  const { zoom, pan } = stagingInfo;
  c.save();
  c.translate(w / 2 + pan, vOffset(w, zoom));
  c.scale(zoom, w < 600 ? zoom + 0.12 : zoom);
  c.translate(-640, -360);
  drawLandscape(c, scene, time);
  c.restore();
  const prev = shots[i - 1];
  pair(c, {
    ...stagingInfo,
    scene,
    action,
    who: who === 'silent' ? (action === 'pick' ? 'yier' : 'bubu') : who,
    previous: prev?.action,
    carrier: prev?.action === 'basket' ? (prev.who === 'silent' ? 'bubu' : prev.who) : null,
    age,
    u,
    t: time,
    voice: mouth(shot, time),
  });
  const local = time - shot.start / rate;
  if (showText && shot.cues.length && local >= -0.07 && time < shot.end / rate + 0.14) {
    const cue = shot.cues.findLast((cue) => cue.start <= local) || shot.cues[0];
    subtitle(c, cue.text, w);
  }
  const out = shots[i + 1] && shots[i + 1].scene !== scene ? ease(1 - (to - time) / 0.15) : 0;
  const enter = i > 0 && shots[i - 1].scene !== scene ? ease(1 - age / 0.16) : 0;
  if (out || enter) {
    c.globalAlpha = 0.84 * Math.max(enter, out);
    c.fillStyle = '#fff4d7';
    c.fillRect(0, 0, w, 720);
  }
  c.restore();
  return i;
}
