// Small ornaments share the same gold cord, jade insets and silk fringe.
import { ball, contour, felt, flower, group, loft, matte, ring, surface, tube } from '../../characters/geometry.js';
import { choco, ivory, shade } from './details.js';

const gold = '#ffc85a', jade = '#4ec8ac', ruby = '#c42342';
const sides = [-1, 1];

function fringe(p, x, y, z, color) {
  const g = group(p, x, y, z);
  ball(g, gold, 0, 0, 0, 0.035);
  for (const i of [-1, 0, 1]) {
    ball(g, color, i * 0.022, -0.077, 0, 0.016, 0.075, 0.019, 14).rotation.z = i * 0.14;
  }
  ring(g, gold, -0.038, 0.034, 0.018, 0.008);
}

export function carp(p, x, y, z, color, angle) {
  const fish = group(p, x, y, z);
  fish.rotation.z = angle;
  for (const s of sides)
    ball(fish, gold, -0.102, 0.036 * s, 0, 0.059, 0.026, 0.018, 16).rotation.z = -s * 0.57;
  ball(fish, color, 0.018, 0, 0, 0.108, 0.074, 0.035, 20);
  ball(fish, ivory, -0.009, 0, 0, 0.019, 0.07, 0.037, 16);
  ball(fish, choco, 0.071, 0.016, 0.032, 0.013);
  return fish;
}

export function brocadeHat(b, id, color) {
  const p = group(b.hat, 0, 1.59, 0.06);
  const dark = shade(color, 0.49);
  if (id === 22) {
    // Place the dangling sprig above the outside ear, clear of the other actor.
    const s = b.index ? 1 : -1;
    const pin = group(p, s * 0.648, -0.095, 0.496);
    pin.rotation.y = s * 0.37;
    tube(pin, gold, [[-s * 0.29, -0.064, -0.095], [0, 0, 0], [s * 0.365, 0.178, 0]], 0.023);
    for (const i of sides) {
      ball(pin, jade, -s * 0.132, i * 0.118, 0, 0.147, 0.058, 0.047).rotation.z = -s * i * 0.59;
      const x = s * (0.294 + 0.061 * i);
      tube(pin, gold, [[x, 0.146, 0], [x, -0.169 + i * 0.067, 0]], 0.011);
      ball(pin, ivory, x, 0.101, 0, 0.042);
      ball(pin, jade, x, -0.071 + i * 0.056, 0, 0.034);
      fringe(pin, x, -0.17 + i * 0.067, 0, color);
    }
    flower(pin, -s * 0.191, 0.125, 0.043, 0.139, ivory, gold, 5);
    flower(pin, s * 0.044, 0.019, 0.066, 0.246, dark, gold, 5);
    flower(pin, s * 0.043, 0.025, 0.107, 0.211, color, gold, 5).rotation.z = 0.45;
    flower(pin, -s * 0.171, -0.094, 0.11, 0.114, '#ffacb3', ivory, 5);
    return;
  }
  if (id === 23) {
    p.rotation.x = 0.17;
    contour(loft(p, dark, [[0, 0.449, 0.423], [0.089, 0.417, 0.395],
      [0.316, 0.282, 0.257], [0.38, 0.199, 0.179], [0.399, 0, 0]]), 0.01);
    ring(p, gold, 0.05, 0.44, 0.423, 0.034);
    ring(p, color, 0.117, 0.403, 0.385, 0.047);
    tube(p, gold, [[-0.52, 0.241, 0], [0.52, 0.241, 0]], 0.023);
    for (const s of sides) {
      ball(p, jade, s * 0.511, 0.241, 0, 0.063);
      ball(p, gold, s * 0.151, 0.213, 0.335, 0.09, 0.204, 0.057).rotation.z = -s * 0.66;
      ball(p, color, s * 0.151, 0.222, 0.374, 0.063, 0.155, 0.033).rotation.z = -s * 0.66;
    }
    ball(p, gold, 0, 0.28, 0.339, 0.136, 0.211, 0.095);
    ball(p, matte(jade, 0.25), 0, 0.288, 0.41, 0.093, 0.153, 0.063);
    ball(p, ivory, -0.03, 0.352, 0.464, 0.024);
    ball(p, gold, 0, 0.513, 0.31, 0.047);
    return;
  }
  if (id === 24) {
    p.rotation.x = 0.18;
    // A double whorl of petals around a pearl, on a jade band.
    for (let i = 0; i < 8; i++) {
      const petal = group(p);
      petal.rotation.y = (i * Math.PI) / 4;
      const outer = i % 2 === 0;
      const leaf = group(petal, 0, outer ? 0.151 : 0.228, outer ? 0.313 : 0.191);
      leaf.rotation.x = outer ? 0.94 : 0.53;
      ball(leaf, outer ? color : ivory, 0, 0, 0, 0.18, 0.296, 0.082);
      ball(leaf, gold, 0, 0, 0.077, 0.018, 0.218, 0.017);
    }
    ball(p, gold, 0, 0.309, 0, 0.144);
    ball(p, ivory, 0, 0.469, 0, 0.088);
    ring(p, jade, 0.038, 0.427, 0.425, 0.062);
    ring(p, gold, 0.089, 0.44, 0.444, 0.021);
    return;
  }
  const wool = felt(ivory, true);
  const cap = id === 25;
  p.rotation.x = 0.11;
  if (cap) {
    contour(ball(p, wool, 0, 0.088, 0, 0.637, 0.38, 0.556), 0.012);
    ring(p, color, 0.014, 0.632, 0.574, 0.065);
    ring(p, gold, -0.035, 0.628, 0.574, 0.019);
    // Scalloped fleece around a small embroidered lamb face.
    const face = group(p, 0, 0.195, 0.512);
    for (let j = 0; j < 11; j++) {
      const a = (j * 2 * Math.PI) / 11;
      ball(face, wool, 0.263 * Math.sin(a), 0.205 * Math.cos(a), 0, 0.113, 0.111, 0.086, 18);
    }
    ball(face, '#ffdab4', 0, -0.018, 0.055, 0.236, 0.199, 0.078);
    for (const s of sides) {
      ball(face, choco, s * 0.103, 0.001, 0.128, 0.023, 0.034, 0.017, 14);
      ball(face, '#ff968d', s * 0.157, -0.055, 0.115, 0.042, 0.022, 0.012, 16);
      tube(face, choco, [[0, -0.047, 0.136], [s * 0.012, -0.086, 0.128],
        [s * 0.051, -0.078, 0.126]], 0.009);
    }
    ball(face, '#843e34', 0, -0.041, 0.133, 0.029, 0.019, 0.016);
    for (const x of [-0.114, 0, 0.114]) ball(face, wool, x, 0.166, 0.113, 0.083);
    ball(p, gold, 0, 0.453, 0, 0.071);
    ball(p, color, 0, 0.53, 0, 0.087);
  } else {
    const band = [[-0.793, -0.166, 0.208], [-0.493, 0.036, 0.338],
      [0, 0.127, 0.357], [0.493, 0.036, 0.338], [0.793, -0.166, 0.208]];
    tube(p, color, band, 0.071);
    tube(p, gold, band.map(([x, y, z]) => [x, y, z + 0.069]), 0.013);
    flower(p, 0, 0.108, 0.469, 0.13, color, gold, 5);
  }
  for (const s of sides) {
    const curl = group(p, s * (cap ? 0.523 : 0.531), cap ? 0.155 : 0.12, 0.359);
    curl.rotation.y = 0.225 * s;
    curl.scale.setScalar(cap ? 0.94 : 1.04);
    ball(curl, wool, 0, 0, -0.038, 0.27, 0.235, 0.156);
    horn(curl, s);
    if (!cap) {
      flower(curl, s * 0.165, -0.182, 0.156, 0.144, color, gold, 5);
      flower(curl, s * 0.039, -0.224, 0.166, 0.074, ivory, gold, 5);
      fringe(curl, s * 0.207, -0.299, 0.163, color);
    }
  }
}

// Sweep a tapered, ribbed horn along a spiral. Mirror the path but keep
// the normals facing out on both sides of the hat.
function horn(parent, side) {
  const point = (u, t, lift = 0) => {
    const a = 2.872 - 7.126 * t;
    const r = 0.274 - 0.226 * t;
    const x = side * r * Math.cos(a), y = r * Math.sin(a);
    const dx = side * (-0.226 * Math.cos(a) + 7.126 * y);
    const dy = -0.226 * Math.sin(a) - 7.126 * r * Math.cos(a);
    const w = 0.106 - 0.07 * t + lift;
    const k = w * Math.sin(2 * Math.PI * u) / Math.hypot(dx, dy);
    return [x + dy * k, y - dx * k, 0.084 + 0.119 * t + w * Math.cos(2 * Math.PI * u)];
  };
  const caramel = '#e89d46';
  contour(surface(parent, caramel, 14, 56, point, true), 0.007);
  for (const t of [0.15, 0.246, 0.345, 0.455, 0.58, 0.726])
    tube(parent, '#ffda82', Array.from({ length: 12 }, (_, i) => point(i / 12, t, 0.002)),
      0.009, true, 16, 6);
  ball(parent, caramel, ...point(0, 0, -0.106), 0.106);
  ball(parent, gold, ...point(0, 1, -0.036), 0.037);
}

export function brocadePendant(p, id, color, side) {
  const g = group(p);
  tube(g, gold, [[-0.077, 0.132, 0], [0, 0.04, 0.02], [0.077, 0.132, 0]], 0.011);
  if (id === 22) {
    ball(g, color, 0, -0.029, 0.022, 0.133, 0.121, 0.076);
    ring(g, gold, 0.057, 0.099, 0.066, 0.018, 0, 0.025);
    flower(g, 0, -0.033, 0.102, 0.065, ivory, gold, 5);
    fringe(g, 0, -0.149, 0.035, gold);
  } else if (id === 23) {
    for (let i = 0; i < 4; i++) {
      const loop = group(g, 0, -0.027, 0.035);
      loop.rotation.z = Math.PI * (i / 2 + 0.25);
      tube(loop, color, [[-0.036, -0.056, 0], [-0.04, 0.103, 0.014],
        [0, 0.145, 0], [0.04, 0.103, 0], [0.036, -0.056, 0.014]], 0.02);
    }
    ball(g, gold, 0, -0.027, 0.067, 0.042);
    for (const s of sides) fringe(g, s * 0.039, -0.149, 0.051, color);
  } else if (id === 24) {
    for (const s of sides) {
      const fish = carp(g, s * 0.066, -0.025, 0.04, s < 0 ? color : jade, -s * 1.43);
      fish.scale.setScalar(0.87);
    }
    fringe(g, 0, -0.133, 0.053, color);
  } else if (id === 25) {
    for (const s of sides) {
      ball(g, gold, s * 0.087, 0, 0.042, 0.071, 0.066, 0.032);
      fringe(g, s * 0.085, -0.084, 0.044, color);
    }
    ball(g, gold, 0, -0.006, 0.033, 0.102, 0.099, 0.054);
    ball(g, color, 0, -0.003, 0.079, 0.064, 0.058, 0.014);
    ball(g, gold, 0, -0.163, 0.076, 0.059);
    ball(g, choco, 0, -0.19, 0.127, 0.014);
  } else {
    flower(g, 0, -0.012, 0.045, 0.127, gold, ivory, 5);
    flower(g, 0, -0.012, 0.078, 0.099, color, ivory, 5);
    for (const s of sides) ball(g, ivory, s * 0.061, -0.129, 0.057, 0.027);
    fringe(g, 0, -0.14, 0.062, ruby);
  }
  p.userData.fit = (b, occupied, seat) => {
    const lift = Math.max(seat, occupied ? 0.6 : 0);
    g.position.set(side * (0.321 - 0.082 * lift), 0.537 + 0.194 * lift, b.outfit ? 0.602 : 0.535);
    g.rotation.y = side * 0.452;
    g.scale.setScalar(1 - 0.23 * lift);
  };
}
