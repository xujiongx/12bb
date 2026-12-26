import { Vector3 } from 'three';
import { rate } from '../../audio/wav.js';
import { pose } from '../../characters/motion.js';
import { Stage } from '../../render/stage.js';
import { clamp } from '../../shared/math.js';
import { classicLook } from '../wardrobe/catalog.js';
import { wardrobe, fitWardrobe } from '../wardrobe/wardrobe.js';
import { paintSet } from './graphics.js';

const { sin, cos, PI } = Math;
const down = new Vector3(0, -1, 0);
const wrist = new Vector3();
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const pulse = (x, width) => smooth(1 - Math.abs(x) / width);

// Use the sound at the playhead, so a seek and an offline encode give the same pose.
function voiceAt(samples, time) {
  const center = Math.round((time + 0.019) * rate);
  const half = Math.round(rate * 0.035);
  let power = 0;
  for (let i = Math.max(0, center - half); i < Math.min(samples.length, center + half); i++) {
    power += samples[i] ** 2;
  }
  return clamp((Math.sqrt(power / (2 * half)) - 0.007) * 7.1);
}

function act(b, t, line, voice, finale) {
  const side = b.index ? 1 : -1;
  const speaking = b.white === (line.who === 'yier');
  const age = t - line.start;
  const left = line.end - t;
  const turn = smooth((age + 0.15) / 0.45) * smooth((left + 0.13) / 0.39);
  const talk = speaking ? turn : 0;
  const listen = speaking ? 0 : turn;
  const question = line.question ? talk : 0;
  const ask = question * smooth(1 - left / 1.1);
  const nod = listen * (pulse(age - 0.76, 0.34) + 0.75 * pulse(left - 0.54, 0.3));
  const beat = sin(5.8 * t + b.index * 1.8);
  const point =
    talk * (0.84 + 0.16 * cos(4.2 * age)) * (1 - finale) * (1 - 0.87 * pulse(age - 2.13, 0.56));
  const bounce = line.excited ? talk * pulse(age - 0.47, 0.32) : 0;
  const look = 0.17 + 0.27 * listen + 0.2 * question - 0.12 * talk + 0.035 * sin(2.9 * t);
  pose(b, 0, t, t, 0, -side * 0.08, true, true);
  b.bounce.position.y = bounce * 0.088;
  b.spine.rotation.z = side * (0.017 * sin(2.7 * t) + 0.032 * listen - 0.02 * talk);
  b.neck.rotation.y = -side * (look * (1 - finale) - 0.055);
  b.neck.rotation.z = side * (0.043 * sin(t * 2.8) + 0.116 * ask - 0.044 * listen);
  b.neck.rotation.x = -0.032 + 0.123 * nod + 0.036 * beat * talk - 0.061 * ask - 0.056 * bounce;
  b.bib.rotation.set(b.neck.rotation.x * 0.85, 0, b.neck.rotation.z * 0.8);
  for (const [j, arm] of b.arms.entries()) {
    const inner = j !== b.index;
    const present = inner ? point : point * (line.excited ? 0.9 : 0.15);
    const wave = inner ? 0 : finale;
    const lift = present + wave;
    const dx = arm.side * (0.16 + 0.58 * present + 0.83 * wave);
    const dy = -0.94 + (1.02 + 0.28 * beat) * present + (1.19 + 0.32 * sin(11 * t)) * wave;
    const dz = 0.24 + present * 0.52;
    arm.pivot.quaternion.setFromUnitVectors(down, wrist.set(dx, dy, dz).normalize());
    arm.pivot.scale.y = 0.78 + 0.25 * lift;
    arm.relaxed = 1 - lift;
  }
  fitWardrobe(b);
  const open = speaking ? voice : 0;
  const round = open > 0.13 && sin(12.5 * t) > 0.8 && open < 0.75;
  b.smile.visible = open < 0.085;
  b.pout.visible = round;
  b.mouth.visible = !b.smile.visible && !round;
  const height = 0.33 + 0.78 * open;
  b.mouth.scale.set(0.83 + 0.22 * open, height, 1);
  b.mouth.position.set(0, 0.589 * (1 - height), 0.004);
  if (bounce > 0.56 || (finale > 0.86 && !speaking)) {
    for (const eye of b.eyes) {
      eye.opened.visible = false;
      eye.closed.visible = true;
    }
  }
}

export function createDirector(canvas) {
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d', { alpha: false });
  const layer = document.createElement('canvas');
  const stage = new Stage(layer, new Image(), layer);
  const { cam, renderer, bg, bears } = stage;
  stage.setScene('cafe');
  stage.setPieces.visible = false;
  stage.key.shadow.mapSize.set(768, 768);
  stage.key.shadow.radius = 2.1;
  renderer.setSize(canvas.width, canvas.height, false);
  cam.aspect = canvas.width / canvas.height;
  bears.forEach((b, i) => {
    b.originX = i ? 1.31 : -1.31;
    const look = classicLook();
    if (!i) look[1] = [1, 0];
    wardrobe(b, look);
  });

  function scene(track, lines, subtitles, buffet) {
    const buffetTopic = buffet && lines.some(({ text }) => text.includes('自助餐'));
    const turns = track.regions.map(({ start, end, who, row }) => ({
      start: start / rate,
      end: end / rate,
      who,
      row,
      question: /[?？]/.test(lines[row].text),
      excited: /[!！哈嘿哇]/.test(lines[row].text),
    }));
    return function draw(seconds) {
      const t = clamp(seconds, 0, track.duration);
      const line = turns.find((entry) => t < entry.end + 0.14) || turns.at(-1);
      const voice = t >= line.start && t < line.end ? voiceAt(track.samples, t) : 0;
      const finale = smooth(1 - (track.duration - t) / 1.42);
      for (const b of bears) act(b, t, line, voice, finale);
      // Cut on dialogue breaks. Leave enough headroom for both ears and the bow.
      const close = line.row % 3 === 1 && line.row !== turns.length - 1;
      const pan = close ? (line.who === 'yier' ? -0.29 : 0.21) : 0;
      const push = 0.5 - 0.5 * cos(t * 0.8);
      const height = (buffet ? (close ? 3.63 : 3.91) : 4.02) - 0.087 * push;
      const frame = (buffet ? 3.24 : 3.32) - height / 2;
      cam.position.set(pan, frame + 1.18, 11.74);
      cam.lookAt(pan, frame, 0);
      cam.fov = (360 / PI) * Math.atan(height / 23.6);
      cam.updateProjectionMatrix();
      stage.render();
      const w = 1280 * (1.06 + (close ? 0.09 : 0) + 0.012 * push);
      const h = (w * bg.naturalHeight) / bg.naturalWidth;
      ctx.drawImage(bg, (1280 - w) / 2 - pan * 95, (720 - h) / 2, w, h);
      ctx.drawImage(layer, 0, 0);
      const caption = subtitles.find((c) => t >= c.start && t <= c.end);
      paintSet(ctx, t, caption, buffet, buffetTopic, finale);
    };
  }
  return { ready: bg.decode(), scene };
}
