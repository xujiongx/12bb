// The extra collections share a hat origin and a right/left paw grip, allowing
// each piece to be worn independently of the garment it was designed for.
import { brocadeHat, brocadePendant } from './brocade.js';
import { TAU, PI, clamp, mix } from '../../shared/math.js';
import {
  group,
  contour,
  matte,
  felt,
  ball,
  box,
  tube,
  ring,
  loft,
  star,
  flower,
  heart,
} from '../../characters/geometry.js';
import { ivory, choco, lemon, shade } from './details.js';

const { sin, cos } = Math;
const scarlet = '#ed454c',
  ink = '#313249',
  leaf = '#599547';
const sides = [-1, 1];

export function collectionHat(b, id, color) {
  if (id >= 22 && id <= 26) return brocadeHat(b, id, color);
  const hat = group(b.hat, 0, 1.535, 0.089);
  hat.rotation.x = 0.116;
  const fabric = felt(color, true);
  const darker = shade(color, 0.66);
  const crown = (material, r, h, peak) =>
    contour(
      loft(
        hat,
        material,
        [
          [-0.029, r * 0.91, r * 0.91],
          [0, r, r],
          [h * 0.46, r * 0.94, r * 0.94],
          [h * 0.89, peak, peak],
          [h, peak * 0.63, peak * 0.63],
          [h, 0, 0],
        ],
        2,
        48,
        22,
      ),
      0.011,
    );
  if (id === 12 || id === 13) {
    const garden = id === 13;
    const r = garden ? 0.907 : 0.815;
    crown(fabric, 0.61, 0.398, garden ? 0.403 : 0.519);
    contour(
      loft(
        hat,
        fabric,
        [
          [-0.02, 0.52, 0.52],
          [-0.052, r, r],
          [-0.02, r, r],
          [0.062, 0.55, 0.55],
        ],
        2,
        56,
        12,
        ([x, y, z], a) => [x, y + 0.032 * sin(a * 5), z],
      ),
      0.011,
    );
    ring(hat, garden ? '#ce603e' : darker, 0.079, 0.575, 0.575, 0.058);
    if (garden) {
      flower(hat, -0.313, 0.155, 0.551, 0.161, ivory, lemon, 7).rotation.y = -0.545;
      for (const z of [0.665, 0.727, 0.805])
        ring(hat, '#d3a561', 0.058 - (z - 0.635) * 0.286, z, z, 0.009);
    } else {
      ball(hat, lemon, 0, 0.159, 0.552, 0.154, 0.119, 0.079);
      ball(hat, '#f98a48', 0, 0.135, 0.638, 0.072, 0.029, 0.045);
      for (const s of sides) ball(hat, ink, s * 0.057, 0.195, 0.624, 0.017);
    }
  }
  if (id === 14) {
    crown(fabric, 0.655, 0.456, 0.281);
    ring(hat, ivory, 0.042, 0.612, 0.612, 0.092);
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12;
      tube(
        hat,
        darker,
        [
          [0.634 * sin(a), 0.085, 0.634 * cos(a)],
          [0.579 * sin(a), 0.246, 0.579 * cos(a)],
          [0.258 * sin(a), 0.412, 0.258 * cos(a)],
          [0, 0.459, 0],
        ],
        0.011,
        false,
        12,
      );
    }
    contour(ball(hat, ivory, 0, 0.498, 0, 0.139), 0.013);
  }
  if (id === 15) {
    contour(
      loft(
        hat,
        ivory,
        [
          [0, 0.608, 0.608],
          [0.164, 0.692, 0.694],
          [0.324, 0.767, 0.753],
          [0.39, 0.612, 0.61],
          [0.392, 0, 0],
        ],
        2,
        48,
        16,
      ),
      0.012,
    );
    ring(hat, fabric, 0.082, 0.61, 0.616, 0.088);
    ring(hat, lemon, 0.149, 0.669, 0.674, 0.018);
    ball(hat, ink, 0, -0.003, 0.548, 0.568, 0.049, 0.411);
    ball(hat, fabric, 0, 0.204, 0.714, 0.144, 0.149, 0.067);
    star(hat, lemon, 0, 0.214, 0.775, 0.109);
  }
  if (id === 16) {
    const planet = group(hat, 0, 0.403, 0.051);
    planet.rotation.z = 0.323;
    ball(planet, matte(color, 0.394), 0, 0, 0, 0.194);
    ring(planet, lemon, 0, 0.348, 0.348, 0.029);
    star(planet, ivory, 0.343, 0.126, 0, 0.079);
    star(planet, lemon, -0.245, 0.127, 0, 0.053);
    ring(hat, fabric, 0, 0.624, 0.624, 0.033);
    tube(
      hat,
      darker,
      [
        [-0.6, 0.012, 0],
        [0, 0.256, 0],
        [0.6, 0.012, 0],
      ],
      0.032,
    );
  }
  if (id === 17) {
    hat.position.set(-0.124, 1.694, 0.089);
    hat.rotation.z = 0.196;
    contour(
      loft(
        hat,
        fabric,
        [
          [0, 0.343, 0.343],
          [0.037, 0.324, 0.324],
          [0.487, 0.036, 0.036],
          [0.545, 0, 0],
        ],
        2,
        40,
        14,
      ),
      0.011,
    );
    for (const y of [0.068, 0.21, 0.352]) {
      const r = 0.349 - 0.632 * y;
      ring(hat, ivory, y, r, r, 0.024);
    }
    ball(hat, lemon, 0, 0.536, 0, 0.078);
    star(hat, lemon, 0, 0.145, 0.299, 0.082).rotation.x = -0.45;
  }
  if (id === 18) {
    hat.position.set(-0.086, 1.627, 0.084);
    hat.rotation.z = 0.111;
    contour(ball(hat, fabric, 0, 0, 0, 0.656, 0.057, 0.629), 0.009);
    contour(
      loft(
        hat,
        fabric,
        [
          [0, 0.381, 0.381],
          [0.108, 0.39, 0.39],
          [0.474, 0.442, 0.442],
          [0.493, 0.422, 0.422],
          [0.493, 0, 0],
        ],
        2,
        48,
        16,
      ),
      0.012,
    );
    ring(hat, scarlet, 0.136, 0.352, 0.352, 0.079);
    star(hat, lemon, 0, 0.147, 0.431, 0.093);
  }
  if (id === 19) {
    for (const s of sides) {
      const antler = group(hat, s * 0.302, 0, 0.347);
      const tip = [s * 0.064, 0.589, 0];
      const fork = [s * 0.24, 0.452, 0];
      tube(antler, fabric, [[0, 0, 0], [s * 0.098, 0.312, 0], tip], 0.062);
      tube(antler, fabric, [[s * 0.084, 0.273, 0], [s * 0.215, 0.353, 0], fork], 0.051);
      ball(antler, fabric, ...tip, 0.062);
      ball(antler, fabric, ...fork, 0.051);
      for (const j of sides)
        ball(antler, leaf, j * 0.097, 0.123, 0.156, 0.129, 0.058, 0.044).rotation.z = j * 0.47;
      ball(antler, scarlet, 0, 0.097, 0.192, 0.081);
    }
  }
  if (id === 20) {
    crown(fabric, 0.617, 0.413, 0.275);
    ring(hat, ink, 0.041, 0.598, 0.598, 0.062);
    ring(hat, lemon, 0.101, 0.613, 0.613, 0.014);
    ball(hat, lemon, 0, 0.059, 0.66, 0.094, 0.092, 0.038);
    ball(hat, lemon, 0, 0.46, 0, 0.085);
  }
  if (id === 21) {
    // The band follows the tapered forehead, so both its edges stay above the fur.
    hat.position.set(0, 1.24, -0.037);
    hat.rotation.x = 0;
    contour(
      loft(
        hat,
        fabric,
        [
          [-0.106, 0.919, 0.863],
          [-0.092, 0.995, 0.947],
          [0.01, 0.962, 0.914],
          [0.103, 0.895, 0.844],
          [0.112, 0.812, 0.77],
        ],
        2.23,
        72,
        16,
      ),
      0.009,
    );
    for (const s of sides)
      for (const x of [0.172, 0.484])
        star(hat, ivory, s * x, 0, 0.929 - x * x * 0.431, 0.067).rotation.set(
          -0.486,
          s * x * 1.12,
          0,
          'YXZ',
        );
    for (const s of sides)
      ball(hat, fabric, 0.961, s * 0.105, 0.366, 0.181, 0.086, 0.069).rotation.z = 0.54 * s;
    ball(hat, darker, 0.918, 0, 0.396, 0.118);
  }
}

export const handheld = new Set([12, 13, 17, 18, 20, 21]);

export function followPaw(p, handle, side) {
  p.userData.fit = (b, occupied, seat) => {
    // Work in body space: the handle follows the outer paw, while its face
    // remains upright even when the arm swings through a complete arc.
    const arm = b.arms[b.index],
      pivot = arm.pivot;
    const pos = handle.position.set(0, -0.467, 0.137);
    pos
      .multiply(pivot.scale)
      .applyQuaternion(pivot.quaternion)
      .add(pivot.position)
      .multiply(arm.socket.scale)
      .add(arm.socket.position);
    const stow = Math.max(seat, occupied ? 1 : clamp((0.43 - side * pos.x) * 6));
    pos.x = mix(pos.x, 0.499 * side, stow);
    pos.y = mix(pos.y, 0.513 + 0.192 * seat, stow);
    pos.z = mix(pos.z, b.outfit ? 0.517 : 0.408, stow);
    const lean = clamp(0.86 - 0.945 * (pos.x * side - 0.6), 0.244, 0.95);
    const sweep = clamp(1 - pos.z * 2.2);
    handle.rotation.set(
      mix(0.295, 0.09, stow),
      side * 0.137,
      -side * mix(mix(lean, 1.265, sweep), 1.05, stow),
      'YXZ',
    );
    handle.scale.setScalar(1 - 0.229 * stow - 0.105 * clamp((side * pos.x - 0.827) * 3));
  };
}

function handheldItem(g, id, color) {
  if (id === 12) {
    tube(
      g,
      choco,
      [
        [-0.103, 0.049, 0],
        [-0.072, -0.038, 0],
        [0, 0, 0],
        [0, 0.48, 0],
      ],
      0.023,
    );
    const canopy = group(g, 0, 0.341, 0);
    contour(
      loft(
        canopy,
        color,
        [
          [0, 0.356, 0.356],
          [0.153, 0.285, 0.285],
          [0.231, 0.154, 0.154],
          [0.253, 0, 0],
        ],
        2,
        48,
        12,
        ([x, y, z], a) => [x, y - 0.032 * cos(8 * a), z],
      ),
      0.009,
    );
    ball(canopy, lemon, 0, 0.283, 0, 0.124);
    ball(canopy, '#ff913a', 0, 0.254, 0.122, 0.081, 0.032, 0.047);
    for (const s of sides) ball(canopy, ink, s * 0.052, 0.309, 0.115, 0.017);
  }
  if (id === 13) {
    tube(
      g,
      leaf,
      [
        [0, 0, 0],
        [0.027, 0.217, 0],
        [0, 0.463, 0],
      ],
      0.022,
    );
    for (const s of sides)
      ball(g, leaf, 0.096 * s, 0.234, 0, 0.106, 0.049, 0.021).rotation.z = s * 0.552;
    flower(g, 0, 0.462, 0, 0.242, color, '#824832', 11);
  }
  if (id === 17) {
    box(g, ivory, 0, 0.184, 0, 0.042, 0.442, 0.041, 0.019);
    ball(g, color, 0, 0.477, 0, 0.212, 0.212, 0.063);
    const swirl = Array.from({ length: 70 }, (_, j) => {
      const a = j * 0.208,
        r = j * 0.00279;
      return [sin(a) * r, 0.477 + cos(a) * r, 0.064 * Math.sqrt(1 - (r / 0.212) ** 2)];
    });
    tube(g, ivory, swirl, 0.02, false, 84);
  }
  if (id === 18) {
    box(g, color, 0, 0.221, 0, 0.055, 0.511, 0.055, 0.021);
    ring(g, lemon, 0.356, 0.027, 0.027, 0.023);
    star(g, lemon, 0, 0.522, 0, 0.21);
    star(g, color, 0, 0.522, 0.046, 0.114);
  }
  if (id === 20) {
    box(g, choco, 0, 0.195, 0, 0.041, 0.473, 0.041, 0.019);
    for (const y of [0.331, 0.632]) ring(g, lemon, y, 0.088, 0.088, 0.024);
    ball(g, color, 0, 0.477, 0, 0.204, 0.168, 0.174);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      tube(
        g,
        lemon,
        [0.338, 0.412, 0.477, 0.542, 0.617].map((y) => {
          const radius = Math.sqrt(1 - ((y - 0.477) / 0.168) ** 2);
          return [0.205 * sin(a) * radius, y, 0.175 * cos(a) * radius];
        }),
        0.009,
        false,
        12,
        6,
      );
    }
    ball(g, lemon, 0, 0.672, 0, 0.046);
  }
  if (id === 21) {
    contour(
      loft(
        g,
        matte(color, 0.444),
        [
          [-0.085, 0.036, 0.036],
          [0.042, 0.055, 0.055],
          [0.309, 0.074, 0.074],
        ],
        2,
        20,
        6,
      ),
      0.009,
    );
    ring(g, lemon, 0.232, 0.067, 0.067, 0.016);
    const head = matte('#586071', 0.416, 0.347);
    ball(g, head, 0, 0.373, 0, 0.132, 0.143, 0.132);
    for (const y of [0.335, 0.375, 0.415]) ring(g, ink, y, 0.13, 0.13, 0.011);
    heart(g, scarlet, 0, 0.38, 0.135, 0.06);
  }
}

function neckpiece(p, id, color) {
  for (const s of sides) {
    tube(
      p,
      id === 19 ? color : choco,
      [
        [0.481 * s, 1.163, 0.32],
        [0.335 * s, 0.999, 0.545],
        [0.224 * s, 0.887, 0.645],
        [0, 0.779, 0.694],
      ],
      id === 19 ? 0.047 : 0.026,
    );
  }
  const item = group(p, 0, 0.712, 0.739);
  if (id === 14) {
    contour(box(item, ivory, 0, 0, 0, 0.497, 0.306, 0.054, 0.028), 0.009);
    tube(
      item,
      color,
      [
        [-0.223, 0.131, 0.03],
        [0, -0.029, 0.034],
        [0.223, 0.131, 0.03],
      ],
      0.014,
    );
    heart(item, color, 0, -0.026, 0.046, 0.085);
  }
  if (id === 15) {
    box(item, ink, 0, 0, 0, 0.328, 0.127, 0.154);
    for (const s of sides) {
      const barrel = group(item, s * 0.154, 0, 0);
      barrel.rotation.x = PI / 2;
      loft(
        barrel,
        color,
        [
          [-0.141, 0.093, 0.093],
          [-0.094, 0.101, 0.101],
          [0.128, 0.134, 0.134],
        ],
        2,
        32,
        8,
      );
      ring(barrel, ink, 0.116, 0.121, 0.121, 0.024);
      ball(barrel, '#4371a8', 0, 0.124, 0, 0.103, 0.036, 0.103);
      ball(barrel, ivory, -0.026, 0.165, -0.029, 0.027);
    }
  }
  if (id === 19) {
    ball(item, matte(lemon, 0.397, 0.163), 0, 0, 0, 0.152);
    ring(item, '#e39721', 0, 0.152, 0.152, 0.017);
    ball(item, choco, 0, -0.064, 0.133, 0.038, 0.035, 0.02);
  }
}
export function collectionAccessory(p, id, color, side) {
  if (id >= 22 && id <= 26) return brocadePendant(p, id, color, side);
  if (handheld.has(id)) {
    const grip = group(p);
    handheldItem(grip, id, color);
    followPaw(p, grip, side);
  } else if (id === 16) {
    box(p, ink, 0, 0.851, -0.554, 1.46, 0.574, 0.195, 0.081);
    for (const s of sides) {
      const jet = group(p, s * 0.818, 0.77, -0.503);
      jet.rotation.z = s * 0.122;
      contour(ball(jet, color, 0, 0, 0, 0.186, 0.435, 0.187), 0.009);
      ring(jet, ivory, 0, 0.186, 0.186, 0.037);
      ring(jet, ink, -0.348, 0.1, 0.1, 0.049);
      ball(jet, '#ff8541', 0, -0.487, 0, 0.097, 0.147, 0.097);
      ball(jet, lemon, 0, -0.474, 0.059, 0.06, 0.095, 0.059);
    }
  } else {
    const pendant = group(p);
    neckpiece(pendant, id, color);
    p.userData.fit = (b, occupied, seat) => {
      const lift = Math.max(occupied ? 1 : 0, seat);
      pendant.rotation.y = side * 0.965 * lift;
      pendant.position.y = 0.117 * lift;
      pendant.position.z = b.outfit ? 0 : -0.069;
    };
  }
}
