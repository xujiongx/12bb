import * as T from 'three';
import { PI } from '../shared/math.js';
import { group, mesh, matte, ball, tube, ring, loft, canvasTex } from '../characters/geometry.js';

export function timber() {
  return canvasTex(1536, (ctx, n) => {
    let seed = 87;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const img = ctx.createImageData(n, n),
      data = img.data;
    for (let y = 0; y < n; y++) {
      const variation = (rand() - 0.5) * 6 + Math.sin(y * 0.059) * 2.1 + Math.sin(y * 0.011) * 2.7;
      for (let x = 0; x < n; x++) {
        const a = y + 5 * Math.sin(x * 0.006 + y * 0.019) + 8 * Math.sin(x * 0.003 - y * 0.0036);
        const vein =
          Math.sin(a * 0.42 + Math.sin(x * 0.012) * 0.41) * 1.9 +
          Math.sin(a * 0.121) * 1.4 +
          Math.sin(a * 0.96) +
          Math.sin(a * 0.025) * 2;
        const k = 4 * (y * n + x),
          c = variation + vein + (rand() - 0.5) * 9;
        data[k] = 224 + c;
        data[k + 1] = 180 + c;
        data[k + 2] = 133 + c;
        data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    for (let i = 0; i < 3200; i++) {
      let x = rand() * n,
        y = rand() * n,
        len = rand() * 710 + 25;
      ctx.lineWidth = rand() * 1.5 + 0.23;
      ctx.strokeStyle = rand() > 0.35 ? 'rgba(126,57,19,.083)' : 'rgba(255,252,187,.25)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len * 0.26, y + 6, x + len * 0.7, y - 2, x + len, y + 1);
      ctx.stroke();
    }
    // Diffuse window light falls diagonally across the miniature stage.
    const light = ctx.createLinearGradient(0, 0, n * 0.8, n * 0.3);
    for (const [k, a] of [
      [0, 0.16],
      [0.24, 0.12],
      [0.34, 0],
      [0.42, 0],
      [0.48, 0.09],
      [0.54, 0.07],
      [0.62, 0],
      [0.82, 0],
      [1, 0.21],
    ])
      light.addColorStop(k, 'rgba(100,52,34,' + a + ')');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, n, n);
  });
}

let softMap;
export function shadow(p, x, z, w, d, opacity = 0.47) {
  softMap ??= canvasTex(128, (c, n) => {
    let g = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    [1, 0.88, 0.62, 0.34, 0.125, 0.023, 0].forEach((a, i) =>
      g.addColorStop(i / 6, 'rgba(255,255,255,' + a + ')'),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
  const m = new T.MeshBasicMaterial({
    color: '#502611',
    map: softMap,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const o = mesh(p, new T.PlaneGeometry(w, d), m, x, 0.006, z, false);
  o.rotation.x = -PI / 2;
  return o;
}
export function props(table) {
  const cup = group(table, -3.25, 0, -1.57);
  cup.rotation.y = -0.31;
  const porcelain = matte('#fff2d8', 0.32);
  shadow(cup, 0, 0.04, 2.95, 2.59, 0.4);
  loft(
    cup,
    porcelain,
    [
      [0.015, 0.01, 0.01],
      [0.021, 0.56, 0.56],
      [0.083, 0.88, 0.88],
      [0.159, 1, 1],
      [0.184, 0.978, 0.978],
      [0.122, 0.664, 0.664],
      [0.1, 0.001, 0.001],
    ],
    2,
    52,
    27,
  );
  loft(
    cup,
    porcelain,
    [
      [0.112, 0, 0],
      [0.119, 0.377, 0.377],
      [0.203, 0.474, 0.474],
      [0.433, 0.59, 0.59],
      [0.917, 0.634, 0.634],
      [0.961, 0.632, 0.632],
      [0.975, 0.604, 0.604],
      [0.922, 0.582, 0.582],
      [0.782, 0.55, 0.55],
    ],
    2,
    52,
    36,
  );
  tube(
    cup,
    porcelain,
    [
      [-0.5, 0.811, 0],
      [-0.929, 0.804, 0],
      [-1.015, 0.588, 0],
      [-0.88, 0.342, 0],
      [-0.495, 0.275, 0],
    ],
    0.077,
    false,
    30,
    12,
  );
  ring(cup, '#cb8952', 0.852, 0.638, 0.638, 0.012);
  ring(cup, '#e7ab57', 0.801, 0.637, 0.637, 0.011);
  ball(cup, '#7f401e', 0, 0.895, 0, 0.589, 0.024, 0.589);
  ring(cup, '#ce8f4d', 0.907, 0.54, 0.54, 0.01);
  const logo = group(cup, 0, 0.531, 0.61);
  logo.rotation.x = 0.13;
  ball(logo, '#c38958', 0, -0.051, 0, 0.121, 0.09, 0.017);
  for (const s of [-1, 1]) {
    ball(logo, '#bd8252', s * 0.061, 0.082, 0.001, 0.043, 0.054, 0.013);
    ball(logo, '#bd8252', s * 0.154, 0.016, -0.008, 0.034, 0.043, 0.013);
  }
  const plant = group(table, 3.38, 0, -2.53);
  shadow(plant, 0, 0, 2.4, 2.1, 0.379);
  loft(
    plant,
    matte('#fdf0d3', 0.52),
    [
      [0, 0.01, 0.01],
      [0.037, 0.416, 0.416],
      [0.098, 0.446, 0.446],
      [0.801, 0.522, 0.522],
      [0.857, 0.494, 0.494],
      [0.831, 0.422, 0.422],
    ],
    2,
    40,
    22,
  );
  ball(plant, '#593923', 0, 0.814, 0, 0.473, 0.047, 0.473);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399,
      t = group(plant, 0, 0.795, 0);
    t.rotation.y = a;
    const h = 0.65 + 0.57 * (0.5 + Math.cos(i * 11) * 0.5),
      r = 0.257 + 0.36 * (0.5 + 0.5 * Math.sin(i * 9));
    tube(
      t,
      '#688747',
      [
        [0, 0, 0],
        [0.11, 0.46 * h, 0],
        [r * 0.65, h * 0.87, 0],
      ],
      0.014,
    );
    const leaf = ball(
      t,
      i % 3 === 0 ? '#85a242' : i % 3 === 1 ? '#567f35' : '#a5b346',
      r * 0.83,
      h,
      0,
      0.178,
      0.367,
      0.063,
      18,
    );
    leaf.rotation.z = -r * 1.32;
    leaf.rotation.y = 0.53;
  }
}
