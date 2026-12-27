import { ball, contour, felt, group, loft, tube } from './geometry.js';
import { companionEar, companionFace, companionTail } from './companions.js';

const companions = new Set(['fox', 'otter', 'dragon']);

// The moving ear joint is shared with the original rig. Separate child transforms
// retain the species-specific tilt when the motion controller flicks the ears.
export function animalEar(b, side, joint) {
  const { template, fur } = b;
  if (companions.has(template)) return companionEar(b, side, joint);
  const pink = felt('#ffa69f');
  if (template === 'rabbit') {
    joint.position.set(0.636 * side, 1.476, -0.13);
    const ear = group(joint, 0, 0, 0, '兔耳');
    ear.rotation.z = -side * 0.19;
    contour(ball(ear, fur, 0, 0.315, 0, 0.198, 0.513, 0.151), 0.021);
    ball(ear, pink, 0, 0.365, 0.069, 0.117, 0.372, 0.098);
  } else if (template === 'cat') {
    joint.position.set(0.663 * side, 1.413, -0.03);
    const ear = group(joint, 0, 0, 0, '三角耳');
    ear.rotation.z = -side * 0.336;
    const taper = [
      [-0.175, 0, 0],
      [-0.02, 0.304, 0.172],
      [0.12, 0.293, 0.157],
      [0.34, 0.164, 0.102],
      [0.481, 0.08, 0.057],
      [0.524, 0, 0],
    ];
    contour(loft(ear, fur, taper), 0.024);
    const lining = loft(ear, pink, taper);
    lining.position.set(0, 0.072, 0.104);
    lining.scale.set(0.667, 0.64, 0.59);
  } else if (template === 'puppy') {
    joint.position.set(0.762 * side, 1.389, 0.259);
    const ear = group(joint, 0, 0, 0, '垂耳');
    ear.rotation.z = side * 0.365;
    contour(ball(ear, felt('#965642'), 0, -0.292, 0.017, 0.242, 0.527, 0.237), 0.02);
    ball(ear, felt('#c18058'), -side * 0.068, -0.584, 0.163, 0.089, 0.119, 0.053);
  } else if (template === 'fawn') {
    joint.position.set(0.722 * side, 1.421, -0.105);
    const ear = group(joint, 0, 0, 0, '鹿耳');
    ear.rotation.z = -side * 0.957;
    contour(ball(ear, fur, 0, 0.094, 0, 0.162, 0.325, 0.099), 0.02);
    ball(ear, felt('#ffdcad'), 0, 0.134, 0.046, 0.119, 0.223, 0.069);
    const antler = group(b.head, 0.536 * side, 1.488, -0.235, '鹿角');
    const twig = felt('#8a4536');
    const tip = [side * 0.197, 0.57, 0.026];
    const fork = [side * 0.356, 0.39, 0.03];
    tube(antler, twig, [[0, 0, 0], [side * 0.175, 0.312, 0], tip], 0.058);
    tube(antler, twig, [[side * 0.152, 0.273, 0], [side * 0.298, 0.312, 0], fork], 0.056);
    for (const point of [tip, fork]) ball(antler, twig, ...point, 0.058);
  }
}

// Patches are sampled on the head loft, keeping their depth behind the eyes
// and expression meshes. No billboarding when the user rotates a costume.
export function animalMarkings(b, patch, stroke) {
  const { head, template } = b;
  if (companions.has(template)) return companionFace(b, patch, stroke);
  const milk = felt('#fff4d7');
  if (template === 'puppy') patch(head, felt('#ce8460'), -0.387, 0.701, 0.291, 0.325, 0.003, 0.002);
  if (template === 'rabbit' || template === 'puppy' || template === 'fawn') {
    for (const side of [-1, 1]) {
      patch(head, milk, 0.111 * side, 0.508, 0.166, 0.152, 0.004, 0.001);
    }
  }
  if (template === 'cat') {
    for (const i of [-1, 0, 1]) {
      patch(head, felt('#ce6a38'), i * 0.196, 1.33, 0.062, i ? 0.193 : 0.266, 0.006, 0.003);
    }
    for (const s of [-1, 1]) {
      for (const i of [-1, 1]) {
        const y = 0.498 + i * 0.048;
        stroke(
          head,
          [
            [s * 0.588, y],
            [s * 0.691, y + i * 0.025],
            [s * 0.783, y + i * 0.047],
          ],
          0.012,
        );
      }
    }
  }
  if (template === 'fawn' || template === 'rabbit') {
    for (const s of [-1, 1]) {
      const marks =
        template === 'fawn'
          ? [
              [0.468, 1.118],
              [0.64, 0.989],
              [0.627, 1.202],
            ]
          : [
              [0.515, 0.417],
              [0.639, 0.52],
              [0.741, 0.457],
            ];
      for (const [x, y] of marks) {
        const size = template === 'fawn' ? 0.054 : 0.021;
        patch(head, template === 'fawn' ? milk : '#eb786e', s * x, y, size, size, 0.011, 0.004);
      }
    }
  }
  const pink = template === 'rabbit' || template === 'cat';
  patch(head, pink ? '#e5776f' : '#69382e', 0, 0.664, pink ? 0.061 : 0.083, 0.047, 0.008, 0.026);
  patch(head, '#fffaf5', -0.021, 0.681, 0.015, 0.01, 0.035, 0.003);
}

export function animalTail(b) {
  if (companions.has(b.template)) return companionTail(b);
  if (b.template === 'cat' || b.template === 'puppy') {
    const tail = group(b.body, 0, 0.464, -0.588);
    const path = [
      [0, 0, 0],
      [0.231, 0.07, -0.215],
      [0.512, 0.249, -0.238],
      [0.62, 0.477, -0.197],
    ];
    contour(tube(tail, b.fur, path, 0.103, false, 28, 14));
    ball(tail, '#fff4d7', ...path.at(-1), 0.115, 0.131, 0.112);
    return tail;
  }
  return contour(
    ball(b.body, b.template === 'rabbit' ? '#fffdfa' : b.fur, 0, 0.575, -0.588, 0.181, 0.211, 0.18),
    0.024,
  );
}
