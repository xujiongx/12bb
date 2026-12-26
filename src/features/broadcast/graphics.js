import { names } from '../studio/presets.js';
import { dish } from './food.js';

const type = '"PingFang SC", "Microsoft YaHei", sans-serif';
const ink = '#502b22';
function rounded(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function twinkle(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, -1.3);
  ctx.quadraticCurveTo(0.12, -0.17, 1, 0);
  ctx.quadraticCurveTo(0.12, 0.17, 0, 1.3);
  ctx.quadraticCurveTo(-0.12, 0.17, -1, 0);
  ctx.quadraticCurveTo(-0.12, -0.17, 0, -1.3);
  ctx.closePath();
  ctx.fillStyle = '#ffcf43';
  ctx.strokeStyle = '#fffcee';
  ctx.lineWidth = 0.19;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function logo(ctx, buffet) {
  ctx.save();
  ctx.translate(35, 43);
  ctx.scale(0.93, 0.93);
  ctx.rotate(-0.065);
  ctx.font = '900 31px ' + type;
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'middle';
  const words = buffet ? ['自助餐', '怎么吃？'] : ['一二', '布布'];
  for (const [i, word] of words.entries()) {
    const y = i * 34,
      x = i * 10;
    ctx.strokeStyle = '#6235286e';
    ctx.lineWidth = 11;
    ctx.strokeText(word, x, y + 3);
    ctx.strokeStyle = '#fffdf3';
    ctx.strokeText(word, x, y);
    ctx.fillStyle = ctx.strokeStyle = i ? ink : '#e95730';
    ctx.lineWidth = 1.4;
    ctx.strokeText(word, x, y);
    ctx.fillText(word, x, y);
  }
  twinkle(ctx, buffet ? 117 : 85, -3, 11);
  ctx.restore();
}

function subtitle(ctx, caption) {
  const y = 651;
  const text = caption.text.replace(/[，。；、]$/, '');
  ctx.save();
  ctx.font = '800 48px ' + type;
  const width = Math.min(1020, ctx.measureText(text).width);
  const x = 640 - (width + 116) / 2;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#462319';
  ctx.lineWidth = 10;
  ctx.shadowColor = '#5e2b1e55';
  ctx.shadowOffsetY = 5;
  ctx.strokeText(text, x + 116, y, width);
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#fffdf1';
  ctx.fillText(text, x + 116, y, width);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 1.3;
  ctx.strokeText(text, x + 116, y, width);
  rounded(ctx, x, y - 28, 96, 56, 26, ink);
  rounded(ctx, x + 4, y - 24, 88, 46, 23, caption.who === 'bubu' ? '#ffcf63' : '#ffb1aa');
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = '800 30px ' + type;
  ctx.fillText(names[caption.who], x + 48, y);
  ctx.restore();
}

const dishes = [
  ['cake', '甜品'],
  ['seafood', '海鲜'],
  ['rice', '主食'],
  ['steak', '烤肉'],
  ['fruit', '水果'],
];
function buffetTable(ctx, t, caption) {
  const cloth = ctx.createLinearGradient(0, 502, 0, 720);
  cloth.addColorStop(0, '#fff1cb');
  cloth.addColorStop(0.52, '#ffebbd');
  cloth.addColorStop(0.55, '#ffcf93');
  cloth.addColorStop(1, '#efa268');
  rounded(ctx, -5, 499, 1290, 240, 0, '#7d422c');
  rounded(ctx, -5, 502, 1290, 240, 0, cloth);
  ctx.fillStyle = '#eb693b2d';
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 71 - 18, 502);
    ctx.lineTo(640 + i * 71 + 18, 502);
    ctx.lineTo(640 + i * 95 + 24, 720);
    ctx.lineTo(640 + i * 95 - 24, 720);
    ctx.fill();
  }
  for (let i = 0; i < 6; i++) ctx.fillRect(0, 511 + i * 21 + i * i * 3, 1280, 10 + 3 * i);
  dishes.forEach(([kind, word], i) => {
    const x = 640 + (i - 2) * 243;
    const lit = caption?.text.includes(word);
    const elapsed = lit ? t - caption.start : 0;
    const boost = lit ? Math.min(1, elapsed * 5, Math.max(0, caption.end - t) * 6) : 0;
    const y = 553 - 15 * boost;
    dish(ctx, kind, x, y, 209 + 25 * boost);
    if (boost > 0) {
      twinkle(ctx, x + 82, y - 69, boost * (12 + 3 * Math.sin(9 * t)));
      twinkle(ctx, x - 89, y - 46, boost * (8 + 2 * Math.cos(9 * t)));
    }
  });
}

export function paintSet(ctx, t, caption, scene, buffetTopic, finale) {
  if (scene === 'buffet') buffetTable(ctx, t, caption);
  if (scene === 'buffet' || scene === 'daily') logo(ctx, scene === 'buffet' && buffetTopic);
  if (finale > 0) {
    twinkle(ctx, 162, 245, 21 * finale);
    twinkle(ctx, 1090, 171, 14 * finale);
    twinkle(ctx, 1131, 206, 23 * finale);
  }
  if (caption) subtitle(ctx, caption);
}
