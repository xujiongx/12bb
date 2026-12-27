import { ball, contour, felt, group, loft, ring } from './geometry.js';

const cream = felt('#fff3d6');
const honey = felt('#ffbd53');
const teal = felt('#218e85');

// The coat and tip are faces of the same loft. One continuous outer edge
// follows the moving ear/tail without a second outline at the colour boundary.
function tipped(parent, coat, tip, rows, split, bend) {
  const sides = 32;
  const segments = 6 * (rows.length - 1);
  const shape = loft(parent, coat, rows, 2, sides, segments, bend);
  const seam = split * 6 * sides * 6;
  shape.geometry.addGroup(0, seam, 0);
  shape.geometry.addGroup(seam, shape.geometry.index.count - seam, 1);
  shape.material = [coat, tip];
  return contour(shape, 0.021);
}

export function companionEar({ template, head, fur }, side, joint) {
  if (template === 'fox') {
    joint.position.set(0.703 * side, 1.39, -0.141);
    const ear = group(joint, 0, 0, 0, '墨尖狐耳');
    ear.rotation.z = -side * 0.325;
    const taper = [
      [-0.19, 0, 0],
      [0, 0.322, 0.18],
      [0.212, 0.304, 0.167],
      [0.457, 0.213, 0.133],
      [0.716, 0.071, 0.075],
      [0.756, 0, 0],
    ];
    tipped(ear, fur, felt('#663835'), taper, 3);
    const lining = loft(ear, cream, taper, 2, 28, 20);
    lining.position.set(0, 0.04, 0.122);
    lining.scale.set(0.692, 0.736, 0.405);
    ball(ear, '#ffb18b', 0, 0.209, 0.166, 0.115, 0.159, 0.033);
  } else if (template === 'otter') {
    joint.position.set(0.882 * side, 1.124, -0.084);
    const ear = group(joint, 0, 0, 0, '海獭小耳');
    ear.rotation.z = -side * 0.655;
    contour(ball(ear, fur, 0, 0.088, 0, 0.193, 0.213, 0.132), 0.02);
    ball(ear, felt('#69382e'), 0, 0.092, 0.081, 0.126, 0.139, 0.064);
    ball(ear, felt('#ed9e7a'), 0, 0.058, 0.114, 0.085, 0.073, 0.035);
  } else if (template === 'dragon') {
    joint.position.set(0.821 * side, 1.137, -0.124);
    joint.scale.x = 0.743;
    const ear = group(joint, 0, 0, 0, '叶形龙鳍');
    for (let i = 0; i < 2; i++) {
      const vane = group(ear, side * 0.03, -i * 0.128, -i * 0.03);
      vane.rotation.z = -side * (0.748 + i * 0.529);
      vane.scale.setScalar(1 - i * 0.25);
      contour(ball(vane, teal, 0, 0.208, 0, 0.153, 0.359, 0.091), 0.018);
      ball(vane, fur, 0, 0.204, 0.053, 0.099, 0.244, 0.061);
    }
    const horn = group(head, 0.687 * side, 1.437, -0.193, '蜜糖龙角');
    horn.rotation.z = -side * 0.44;
    contour(
      loft(
        horn,
        honey,
        [
          [-0.14, 0, 0, 0],
          [0, 0.154, 0.165, 0],
          [0.218, 0.139, 0.14, -0.029],
          [0.398, 0.103, 0.099, -0.093],
          [0.576, 0.058, 0.057, -0.206],
          [0.616, 0, 0, -0.227],
        ],
        2,
        32,
        24,
      ),
      0.017,
    );
    ring(horn, '#ffe9a3', 0.241, 0.137, 0.135, 0.023, 0, -0.036);
  }
}

// Dye the face material itself. The edge stays attached to the cheek and
// follows the chin shader in profile without a second, nearly coplanar layer.
function mask(material, fox) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (fox ? '/fox' : '/otter');
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    const varying = 'varying vec3 cheek;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncheek = position;',
      );
    const edge = fox
      ? `
      float a = abs(atan(cheek.x, cheek.z));
      float dip = sin(3.7 * min(a, 0.849));
      float top = 0.631 + 0.204 * smoothstep(0.46, 1.48, a) - 0.183 * dip * dip;
      float side = a - 1.54 + 1.5 * (cheek.y - 0.43) * (cheek.y - 0.43);
      float border = max(cheek.y - top, side);
    `
      : `
      vec2 arc = vec2((abs(cheek.x) - 0.361) / 0.563, (cheek.y - 0.52) / 0.518);
      if (arc.y < 0.0) arc.x = max(0.0, arc.x);
      float border = max(length(arc) - 1.0, -cheek.z);
    `;
    shader.uniforms.undercoat = { value: fox ? cream.color : felt('#f9d3a1').color };
    shader.fragmentShader =
      varying +
      'uniform vec3 undercoat;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
          edge +
          `
        float feather = max(0.001, fwidth(border));
        diffuseColor.rgb = mix(undercoat, diffuseColor.rgb, smoothstep(-feather, feather, border));`,
      );
  };
}

export function companionFace({ head, template, faceFur }, patch, stroke) {
  const fox = template === 'fox';
  if (fox || template === 'otter') {
    mask(faceFur, fox);
    for (const s of [-1, 1]) {
      if (fox) {
        patch(head, cream, s * 0.4, 0.946, 0.095, 0.042, 0.006, 0.003);
      } else {
        patch(head, cream, s * 0.113, 0.516, 0.188, 0.168, 0.0045, 0.0005);
        for (const [x, y] of [
          [0.173, 0.528],
          [0.224, 0.496],
          [0.175, 0.451],
        ])
          patch(head, '#875144', s * x, y, 0.013, 0.013, 0.008, 0.002);
        for (const i of [-1, 1]) {
          const y = 0.413 + i * 0.036;
          stroke(
            head,
            [
              [0.636 * s, y],
              [0.756 * s, y + i * 0.027],
              [0.881 * s, y + i * 0.059],
            ],
            0.011,
          );
        }
      }
    }
    patch(head, '#4f2c29', 0, 0.666, fox ? 0.086 : 0.124, fox ? 0.059 : 0.078, 0.01, 0.032);
    patch(head, '#ffe2b8', -0.025, 0.681, 0.025, 0.013, 0.042, 0.001);
  } else if (template === 'dragon') {
    // Pair of nostrils leaves the little mouth free to move.
    for (const s of [-1, 1]) {
      patch(head, '#286262', s * 0.076, 0.691, 0.022, 0.031, 0.009, 0.003);
      patch(head, teal, s * 0.161, 1.128, 0.057, 0.079, 0.004, 0.005);
      for (const [x, y, r] of [
        [0.616, 0.708, 0.036],
        [0.737, 0.755, 0.052],
        [0.8, 0.616, 0.029],
      ])
        patch(head, cream, s * x, y, r, r, 0.006, 0.003);
    }
    patch(head, honey, 0, 1.22, 0.083, 0.126, 0.007, 0.032);
    patch(head, cream, -0.019, 1.254, 0.024, 0.035, 0.038, 0.004);
  }
}

export function companionTail({ body, fur, template, index }) {
  const tail = group(body, 0, 0.452, -0.588);
  // Keep the curled tip on the outside when two actors share the stage.
  const s = index ? 1 : -1;
  if (template === 'fox') {
    const plume = tipped(
      tail,
      fur,
      cream,
      [
        [-0.085, 0, 0, 0],
        [0.032, 0.179, 0.149, -0.073],
        [0.296, 0.274, 0.243, -0.168],
        [0.621, 0.337, 0.298, -0.193],
        [0.923, 0.257, 0.272, -0.169],
        [1.251, 0.133, 0.145, -0.097],
        [1.403, 0, 0, -0.062],
      ],
      4,
      ([x, y, z]) => [x + s * (0.55 * y - 0.153 * y ** 3), y, z],
    );
    plume.rotation.z = -s * 0.847;
    plume.name = '白尖蓬尾';
  } else if (template === 'otter') {
    const rudder = contour(
      loft(
        tail,
        fur,
        [
          [-0.14, 0, 0],
          [0, 0.178, 0.158],
          [0.316, 0.185, 0.117],
          [0.618, 0.134, 0.092],
          [0.876, 0.069, 0.059],
          [0.936, 0, 0],
        ],
        2,
        32,
        24,
      ),
    );
    rudder.rotation.set(-1.741, -s * 0.81, 0, 'YXZ');
    rudder.name = '海獭舵尾';
  } else {
    const curl = group(tail, 0, 0, 0, '龙尾');
    curl.rotation.z = -s * 1.072;
    contour(
      loft(
        curl,
        fur,
        [
          [-0.119, 0, 0, 0],
          [0, 0.196, 0.166, 0],
          [0.325, 0.218, 0.192, -0.258],
          [0.655, 0.155, 0.148, -0.369],
          [0.944, 0.106, 0.119, -0.321],
          [1.153, 0, 0, -0.236],
        ],
        2,
        32,
        24,
        ([x, y, z]) => [x + s * y * (0.474 - 0.502 * y), y, z],
      ),
    );
    for (let i = 0; i < 3; i++) {
      const r = 0.112 - 0.02 * i;
      ball(curl, honey, s * (0.002 - 0.076 * i), 0.44 + 0.223 * i, -0.444, r, r, r * 1.38);
    }
  }
  return tail;
}
