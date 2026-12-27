import { Quaternion } from 'three';
import { PI, TAU, mix, clamp } from '../shared/math.js';
import { v } from './geometry.js';
import { pairMoves } from './actions.js';

const { sin, cos, pow, abs, max } = Math;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
// Rotate linked poses about the shared midpoint, including when the user
// turns a paused frame. Otherwise the wrists separate in side views.
export function turnBear(b, yaw) {
  const { yturn, spin, orbit } = b.motion;
  const angle = orbit * Math.atan2(sin(yaw), cos(yaw));
  b.originX ??= b.root.position.x;
  b.root.position.x = b.originX * cos(angle);
  b.root.position.z = -b.originX * sin(angle);
  b.root.rotation.y = yaw + yturn + spin;
}
// A loop with independent approach, hold and release times.
const pulse = (t, a, b, c, d) => smooth((t - a) / (b - a)) * smooth((d - t) / (d - c));
// Each wrist target defines a direction from the shoulder. Inward movements follow
// an arc around the shirt, so the hands stay in front of the body during a heart.
const down = v(0, -1, 0),
  dir = v(),
  rot = new Quaternion();
export function pose(b, id, time, phase, delta, yaw, paused, force = false) {
  b.moveId = id;
  const s = b.index ? 1 : -1,
    breath = sin(time * 2.41 + b.index * 1.08),
    wave = phase * TAU;
  let nod = 0.016 + 0.016 * breath,
    tilt = -0.032 * s + 0.018 * breath,
    yturn = -s * 0.075,
    smile = false,
    blink = false;
  let squeeze = false,
    pout = false,
    sleepy = id === 6,
    flash = 0,
    wink = -1;
  let hop = 0,
    roll = 0,
    tuck = 0,
    sway = 0,
    spin = 0,
    lean = 0,
    stretch = 1,
    rock = 0;
  // A relaxed paw ends beside the belly. Each row is a direction followed
  // by optional shoulder offsets (lateral, forward) and reach.
  const arms = [
      [-0.206, -0.94, 0.078, 0.548, 0.173, 0.765],
      [0.206, -0.94, 0.078, 0.548, 0.173, 0.765],
    ],
    feet = [0, 0];
  const outer = b.index,
    inner = 1 - outer;
  if (id === 0) {
    tilt = -s * 0.027 + 0.019 * breath;
    nod = -0.028 + breath * 0.016;
    arms[outer][0] = s * (0.209 + 0.023 * breath);
  }
  if (id === 1) {
    const k = sin(wave * 1.53),
      l = sin(wave * 0.764);
    tilt = 0.072 * s + 0.028 * l;
    roll = -0.018 * s;
    nod = -0.038 + 0.042 * l;
    // The waving paw arcs out from below the cheek. Keep the sleeve on the shoulder.
    arms[outer] = [
      s * (0.948 - 0.056 * k),
      0.267 + 0.348 * k,
      0.213 + 0.072 * l,
      0.548,
      0.127,
      1.075,
    ];
    hop = 0.028 * (1 + l);
    if (l > 0.82 && k < -0.24) wink = outer;
    smile = true;
  }
  if (id === 2) {
    // Ballistic flight between the anticipatory crouch and cushioned landing.
    const f = (phase * 0.844) % 1,
      p = clamp((f - 0.193) / 0.589),
      flight = 4 * p * (1 - p);
    const squash =
      f < 0.193 ? sin((PI * f) / 0.193) : f > 0.782 ? sin((PI * (f - 0.782)) / 0.218) : 0;
    hop = 0.616 * flight;
    stretch = 1 - 0.089 * squash + 0.021 * flight;
    tuck = 0.4 * squash;
    tilt = 0.08 * s * flight;
    nod = 0.105 * squash - 0.123 * flight;
    smile = flight > 0.04;
    squeeze = flight > 0.83 || squash > 0.7;
    for (const j of [0, 1]) {
      arms[j] = [
        (j ? 1 : -1) * (0.515 + 0.453 * flight),
        -0.826 + 1.174 * flight,
        j === inner ? 0.25 + 0.762 * flight : 0.214,
      ];
      feet[j] = flight * (j ? -0.26 : 0.33);
    }
  }
  if (id === 3) {
    let k = sin(wave * 0.78),
      l = cos(wave * 1.56);
    tilt = -0.146 * k;
    hop = 0.052 * (1 - l);
    roll = 0.067 * k;
    nod = 0.042 * l;
    rock = 0.258 * k;
    blink = l < -0.62;
    smile = true;
    for (const j of [0, 1]) {
      const sign = j ? 1 : -1;
      arms[j] = [sign * (0.78 - 0.24 * sign * k), -0.307 + 0.588 * k * sign, 0.535];
      feet[j] = -max(0, sign * k) * 0.704;
    }
  }
  if (id === 4) {
    const k = sin(wave * 0.923);
    tilt = 0.11 * s + 0.038 * k;
    nod = 0.028;
    smile = true;
    blink = k > 0.165;
    for (let i = 0; i < 2; i++)
      arms[i] = [(i ? 1 : -1) * (-0.298 + 0.04 * k), -0.33 + 0.051 * k, 0.82];
  }
  if (id === 5) {
    const cycle = (phase * 0.3333) % 1,
      k = smooth((cycle - 0.082) / 0.779);
    spin = -s * TAU * k;
    tilt = 0.075 * s;
    hop = 0.048 * (1 - cos(wave * 1.3333));
    nod = -0.039;
    smile = true;
    arms[0] = [-1, -0.105, 0.12];
    arms[1] = [1, -0.105, 0.12];
    rock = 0;
    feet[inner] = -0.433 * sin(PI * k);
  }
  if (id === 6) {
    const k = sin(wave * 0.3333);
    blink = true;
    nod = 0.171 + 0.064 * k;
    lean = 0.082;
    tilt = -0.161 * s;
    roll = -0.025 * s;
    stretch = 0.955 + 0.012 * k;
    arms[0] = [0.257, -0.49, 0.763];
    arms[1] = [-0.257, -0.49, 0.763];
  }
  // Shared timing for a gentle cheek nuzzle and hand hold. Keep both feet planted.
  let pair = 0;
  if (id === 7) {
    pair = 0.43 + 0.57 * smooth(0.5 - 0.5 * cos(wave * 0.429));
    tilt = 0.071 * s * pair;
    roll = 0.046 * s * pair;
    nod = 0.012 + 0.012 * breath;
    smile = true;
    blink = pair > 0.66;
    yturn = -s * 0.16;
    sway = -s * 0.004 * pair;
    arms[inner] = [-s * 0.635, -0.622 + 0.152 * pair, 0.397];
    arms[outer] = [s * (0.624 + 0.108 * pair), -0.736 + 0.22 * pair, 0.18];
  }
  if (id === 8) {
    // Rest both paws between the splayed feet, as in the seated turnarounds.
    nod = -0.038 + 0.016 * breath;
    tilt = 0.017 * breath;
    yturn = -s * 0.081;
    arms[0] = [0.115, -0.87, 0.515];
    arms[1] = [-0.115, -0.87, 0.515];
  }
  if (id === 9) {
    const t = (phase * 1.68) % 1;
    const clap = pulse(t, 0.08, 0.4, 0.56, 0.95);
    const bounce = sin(wave * 0.84);
    tilt = 0.062 * bounce;
    nod = 0.079 * clap - 0.021;
    stretch = 1.009 - 0.037 * clap;
    smile = true;
    blink = clap > 0.97 && bounce < 0;
    flash = pulse(t, 0.36, 0.46, 0.49, 0.8);
    for (const j of [0, 1]) {
      arms[j] = [
        (j ? 1 : -1) * (0.67 - 1.23 * clap),
        -0.26 - 0.06 * clap,
        0.85,
        0.49 - 0.047 * clap,
        0.32 + 0.115 * clap,
        1.09,
      ];
    }
  }
  if (id === 10) {
    const t = (phase * 0.43) % 1;
    const bow = pulse(t, 0.06, 0.35, 0.51, 0.87);
    const tip = pulse(t, 0.015, 0.32, 0.55, 0.8);
    lean = 0.328 * bow;
    nod = 0.595 * tip - 0.025;
    tilt = 0;
    yturn = -s * 0.03;
    stretch = 1 - 0.06 * bow;
    sleepy = tip > 0.22;
    smile = t > 0.81 || t < 0.05;
    for (const j of [0, 1]) {
      arms[j] = [(j ? 1 : -1) * (0.2 - 0.074 * bow), -1, 0.227 + 0.092 * bow, 0.586, 0.184, 0.9];
    }
  }
  if (id === 11) {
    // The lead foot swings forward as the opposite paw comes up. Both
    // feet leave the ground briefly between stance and the next landing.
    const stride = sin(wave * 1.49);
    const flight = max(0, 1.45 * stride * stride - 0.45);
    yturn = 0.51;
    lean = 0.204;
    nod = -0.212 + 0.037 * cos(wave * 2.98);
    roll = 0.046 * stride;
    rock = 0.2 * stride;
    tilt = -0.078 * stride;
    hop = 0.115 * flight;
    stretch = 0.973 + 0.037 * flight;
    smile = true;
    for (const j of [0, 1]) {
      const reach = (j ? 1 : -1) * stride;
      feet[j] = 0.98 * reach + 0.105 * flight;
      arms[j] = [0.21 * (j ? 1 : -1), -0.82 + 0.56 * abs(reach), 0.13 + 0.96 * reach, 0.607, 0.143];
    }
  }
  if (id === 12) {
    const t = (phase * 0.3) % 1;
    const lift = pulse(t, 0.1, 0.4, 0.61, 0.93);
    const shrug = pulse(t, 0.28, 0.49, 0.59, 0.8);
    nod = 0.089 - 0.22 * lift;
    lean = -0.077 * lift;
    tilt = s * 0.103 * cos(t * TAU) * lift;
    stretch = 0.977 + 0.063 * lift + 0.015 * shrug;
    sleepy = lift > 0.13;
    pout = shrug > 0.1;
    for (const j of [0, 1]) {
      const inside = j === inner ? lift : 0;
      arms[j] = [
        (j ? 1 : -1) * (0.158 + 0.59 * lift - 0.26 * shrug - 0.175 * inside),
        -0.897 + 1.59 * lift,
        0.25 + 0.386 * lift + 0.266 * inside,
        0.563 + 0.1 * lift - 0.077 * inside,
        0.173 + 0.161 * lift + 0.071 * inside,
        0.87 + 0.24 * lift,
      ];
    }
  }
  if (id === 13) {
    const peep = sin(wave * 0.47),
      fidget = sin(wave * 1.57);
    nod = 0.136 + 0.068 * peep;
    tilt = s * (0.117 + 0.061 * peep);
    rock = 0.224 * cos(wave * 0.47);
    stretch = 0.974 + 0.012 * peep;
    squeeze = peep > 0.72;
    for (const j of [0, 1]) {
      const sign = j ? 1 : -1;
      arms[j] = [
        -sign * (0.37 + 0.09 * fidget),
        0.147 + 0.092 * fidget * sign,
        0.94,
        0.444,
        0.434,
        1.095,
      ];
    }
  }
  if (id === 14) {
    const t = (phase * 0.47) % 1;
    const purse = pulse(t, 0.035, 0.284, 0.408, 0.562);
    const release = pulse(t, 0.408, 0.59, 0.705, 0.96);
    nod = 0.229 * purse - 0.061 * release;
    tilt = s * (0.078 * purse - 0.122 * release);
    squeeze = purse > 0.82;
    wink = release > 0.819 ? inner : -1;
    smile = release > 0.23;
    pout = purse > 0.34;
    arms[outer] = [
      s * (0.18 - 0.56 * purse + 0.616 * release),
      -0.833 + 1.168 * purse + 1.25 * release,
      0.32 + 0.6 * purse + 0.34 * release,
      0.558 - 0.123 * purse + 0.077 * release,
      0.16 + 0.326 * purse + 0.127 * release,
      0.91 + 0.57 * purse + 0.15 * release,
    ];
    arms[inner] = [-s * (0.25 + 0.4 * release), -0.87, 0.25];
  }
  if (id === 15) {
    const sweep = sin(wave * 0.58),
      beat = sin(wave * 1.16);
    // Rock the hips over the planted feet. The head counterbalances,
    // with a little delay on the paws as the body changes direction.
    yturn = -s * 0.09 + 0.386 * sweep;
    sway = 0.071 * sweep;
    roll = 0.105 * sweep;
    tilt = -0.24 * sweep;
    nod = 0.075 * beat;
    stretch = 0.969 + 0.028 * cos(wave * 1.16);
    smile = true;
    blink = abs(sweep) > 0.84;
    for (const j of [0, 1]) {
      const sign = j ? 1 : -1;
      arms[j] = [0.35 * sign + 0.344 * sin(wave * 0.58 - 0.49), -0.62, 0.814, 0.547, 0.292];
    }
  }
  if (id === 16) {
    const t = (phase * 0.54) % 1;
    const contact = pulse(t, 0.175, 0.43, 0.553, 0.827);
    const anticipation = pulse(t, 0, 0.136, 0.16, 0.297);
    const flight = max(0, 1 - ((t - 0.49) / 0.244) ** 2);
    yturn = -s * (0.113 + 0.21 * contact);
    tilt = -s * (0.052 + 0.14 * contact);
    nod = 0.091 * anticipation - 0.071 * contact;
    hop = 0.183 * flight;
    stretch = 1 - 0.066 * anticipation - 0.047 * pulse(t, 0.72, 0.8, 0.805, 0.962);
    smile = true;
    blink = contact > 0.92;
    flash = pulse(t, 0.402, 0.467, 0.54, 0.7);
    feet[outer] = 0.84 * flight;
    arms[outer] = [s * (0.23 + 0.684 * contact), -0.84 + 0.435 * contact, 0.19 - 0.49 * contact];
    arms[inner] = [
      -s * (0.235 + 0.015 * contact),
      -0.78 + 1.16 * contact,
      0.33 + 0.45 * contact,
      0.56 + 0.032 * contact,
      0.219 + 0.151 * contact,
      1 + 0.122 * contact,
    ];
  }
  if (id === 17) {
    const step = sin(wave * 0.716),
      lead = cos(wave * 0.716);
    const swing = 0.818 + 0.729 * step;
    yturn = -s * 0.085;
    tilt = -s * (0.106 + 0.05 * lead);
    nod = -0.021 + 0.074 * lead;
    smile = true;
    blink = step > 0.86;
    feet[inner] = -0.767 * max(0, -step);
    feet[outer] = -0.767 * max(0, step);
    hop = 0.043 * max(0, 2 * step * step - 1);
    arms[inner] = [
      -s * 0.69,
      -0.724 * cos(swing),
      0.724 * sin(swing),
      0.603 + 0.011 * max(0, -step),
    ];
    arms[outer] = [s * 0.489, -0.675, 0.154 - 0.718 * step];
  }
  // Two small consecutive nods with a longer pause for listening.
  if (id === 18) {
    const t = (phase * 0.5) % 1;
    const agree = pulse(t, 0.04, 0.19, 0.21, 0.37) + pulse(t, 0.4, 0.53, 0.57, 0.72);
    nod = -0.077 + 0.34 * agree;
    lean = 0.047 * agree;
    stretch = 1 - 0.034 * agree;
    blink = agree > 0.81;
    smile = true;
  }
  if (id === 19) {
    const no = sin(wave * 1.2) * pulse((phase * 0.4) % 1, 0, 0.19, 0.62, 0.87);
    yturn = 0.45 * no;
    roll = 0.05 * no;
    rock = -0.26 * no;
    tilt = 0.04 * no;
    pout = true;
    for (const j of [0, 1]) arms[j] = [j ? 0.62 : -0.62, -0.36, 0.68];
  }
  if (id === 20) {
    const twinkle = pulse((phase * 0.65) % 1, 0.15, 0.31, 0.47, 0.79);
    wink = twinkle > 0.55 ? outer : -1;
    tilt = -s * 0.177 * twinkle;
    smile = twinkle > 0.43;
    feet[outer] = 0.6 * twinkle;
    arms[outer] = [s * (0.38 + 0.34 * twinkle), -0.82 + 1.07 * twinkle, 0.48];
  }
  if (id === 21) {
    const peek = 0.5 - 0.5 * cos(wave * 0.4);
    lean = 0.13 * peek;
    nod = -0.26 * peek;
    tilt = s * 0.248 * peek;
    yturn = -s * (0.08 + 0.34 * peek);
    pout = peek > 0.71;
    arms[inner] = [s * 0.26, -0.74 + 0.91 * peek, 0.9, 0.46, 0.44];
    arms[outer] = [s * 0.33, -0.9, -0.34 * peek];
  }
  if (id === 22) {
    const t = (phase * 0.86) % 1;
    const cheer = pulse(t, 0.1, 0.33, 0.63, 0.94);
    const spring = max(0, 1 - ((t - 0.465) / 0.228) ** 2);
    const squat = pulse(t, 0, 0.13, 0.16, 0.24) + pulse(t, 0.69, 0.78, 0.8, 0.94);
    hop = 0.255 * spring;
    stretch = 1 - 0.09 * squat;
    tuck = 0.31 * spring;
    nod = 0.115 * squat - 0.114 * cheer;
    blink = cheer > 0.79;
    smile = true;
    for (const j of [0, 1]) {
      const sign = j ? 1 : -1;
      arms[j] = [0.69 * sign, -0.77 + 1.54 * cheer, 0.65, 0.59, 0.282, 1.077];
    }
  }
  if (id === 23) {
    const salute = pulse((phase * 0.4) % 1, 0.05, 0.21, 0.66, 0.87);
    tilt = s * 0.061 * salute;
    yturn = s * 0.132 * salute;
    nod = -0.047 * salute;
    arms[outer] = [
      s * 0.362,
      -0.85 + 1.66 * salute,
      0.18 + 0.59 * salute,
      0.58,
      0.19 + 0.29 * salute,
      0.91 + 0.52 * salute,
    ];
  }
  if (id === 24) {
    // Reach towards the viewer and draw the paw back under the chin.
    const beckon = 0.5 - 0.5 * cos(wave * 1.36);
    tilt = -s * 0.12;
    lean = 0.07;
    stretch = 1 - 0.035 * beckon;
    nod = -0.092 + 0.076 * beckon;
    smile = true;
    arms[outer] = [
      s * (0.44 - 0.36 * beckon),
      -0.28 + 0.66 * beckon,
      1,
      0.56,
      0.38,
      1.35 - 0.36 * beckon,
    ];
  }
  if (id === 25) {
    const cuddle = sin(wave * 0.61);
    tilt = -0.185 * cuddle;
    roll = 0.064 * cuddle;
    pout = true;
    squeeze = abs(cuddle) > 0.86;
    for (const j of [0, 1]) arms[j] = [j ? 0.23 : -0.23, 0.188, 1, 0.455, 0.445, 1.16];
  }
  if (id === 26) {
    const huff = sin(wave * 0.615);
    nod = -0.094 + 0.068 * huff;
    stretch = 1 + 0.024 * huff;
    tilt = s * 0.074;
    rock = 0.157 * huff;
    pout = true;
    feet[inner] = -0.62 * max(0, huff);
    for (const j of [0, 1]) arms[j] = [j ? -0.19 : 0.19, -0.76, 0.56, 0.728, 0.131, 0.84];
  }
  if (id === 27) {
    const step = sin(wave * 0.853);
    yturn = 0.277;
    roll = 0.042 * step;
    tilt = -roll;
    rock = 0.11 * step;
    nod = 0.044 * cos(wave * 1.706);
    stretch = 1 - 0.021 * step * step;
    for (const j of [0, 1]) {
      const stride = (j ? 1 : -1) * step;
      feet[j] = 0.716 * stride;
      arms[j] = [j ? 0.245 : -0.245, -0.845, 0.114 + 0.742 * stride];
    }
  }
  if (id === 28) {
    const kick = sin(wave * 0.588);
    lean = -0.146 * kick * kick;
    roll = 0.104 * kick;
    tilt = -0.18 * kick;
    smile = true;
    for (const j of [0, 1]) {
      const sign = j ? 1 : -1;
      feet[j] = -1.19 * max(0, kick * sign);
      arms[j] = [0.813 * sign, -0.368 + 0.433 * sign * kick, 0.323];
    }
  }
  if (id === 29) {
    const punch = sin(wave * 1.114);
    yturn = -0.172 * punch;
    rock = -0.238 * punch;
    nod = 0.075;
    pout = true;
    stretch = 0.962 + 0.035 * punch * punch;
    for (const j of [0, 1]) {
      const sign = j ? 1 : -1;
      const jab = max(0, sign * punch) ** 2;
      arms[j] = [-sign * 0.184, 0.094 - 0.43 * jab, 1, 0.491, 0.427, 1.025 + 0.466 * jab];
      feet[j] = 0.48 * jab;
    }
  }
  if (id === 30) {
    const balance = sin(wave * 0.54);
    sway = -0.122 * s;
    roll = s * (0.117 + 0.052 * balance);
    tilt = -1.69 * roll;
    feet[outer] = 1.017 + 0.123 * balance;
    arms[outer] = [s, -0.032 - 0.224 * balance, 0.031];
    arms[inner] = [-s, -0.032 + 0.224 * balance, 0.138];
    pout = balance > 0.53;
  }
  if (id === 31) {
    const flap = sin(wave * 1.18);
    hop = 0.38 + 0.084 * cos(wave * 1.18);
    lean = 0.287;
    nod = -0.362;
    rock = 0.223 * sin(wave * 0.276);
    smile = true;
    for (const j of [0, 1]) {
      arms[j] = [j ? 1 : -1, -0.058 + 0.617 * flap, 0.187];
      feet[j] = 0.711 + (j ? 0.14 : -0.14) * flap;
    }
  }
  if (id === 32) {
    const wish = pulse((phase * 0.274) % 1, 0.04, 0.34, 0.65, 0.95);
    sleepy = wish > 0.28;
    nod = -0.106 + 0.294 * wish;
    tilt = -s * 0.044;
    for (const j of [0, 1])
      arms[j] = [(j ? -1 : 1) * 0.505, -0.36 + 0.27 * wish, 0.91, 0.413, 0.425, 1.12];
  }
  if (id === 33) {
    const giggle = abs(sin(wave * 1.55)) * pulse((phase * 0.41) % 1, 0, 0.19, 0.59, 0.89);
    nod = -0.164 + 0.201 * giggle;
    lean = -0.048 + 0.212 * giggle;
    stretch = 1 - 0.046 * giggle;
    smile = true;
    squeeze = giggle > 0.17;
    for (const j of [0, 1]) arms[j] = [j ? -0.24 : 0.24, -0.74, 0.67, 0.49, 0.394, 1];
  }
  if (id === 34) {
    // Pull back enough to keep the foreheads separate during a mirrored bow.
    const greet = pulse((phase * 0.39) % 1, 0.12, 0.41, 0.55, 0.86);
    yturn = -s * 0.844;
    sway = s * 0.17 * greet;
    lean = 0.153 * greet;
    nod = 0.246 * greet;
    sleepy = greet > 0.32;
    smile = !sleepy;
    for (const j of [0, 1]) arms[j] = [j ? -0.52 : 0.52, -0.41, 0.974, 0.424, 0.404];
  }
  if (id === 35) {
    const beat = sin(wave * 0.612);
    const hopTime = (phase * 1.224) % 1;
    const flight = max(0, 1 - ((hopTime - 0.5) / 0.267) ** 2);
    yturn = -s * (0.272 + 0.213 * beat);
    roll = 0.085 * s * beat;
    tilt = -0.16 * s * beat;
    hop = 0.128 * flight;
    smile = true;
    blink = beat < -0.7;
    feet[inner] = -0.865 * max(0, -beat);
    feet[outer] = -0.865 * max(0, beat);
    arms[inner] = [-s * 0.624, -0.218 + 0.411 * beat, 0.767, 0.555, 0.193, 0.984];
    arms[outer] = [s * 0.906, -0.237 - 0.837 * beat, 0.312];
  }
  // Ease into a different move, then follow its keyframes exactly. This
  // keeps short contacts in sync with the effects at any display rate.
  const follow = id >= 9 ? smooth(phase / 0.25) : 0;
  const blend = force || !b.motion || paused ? 1 : 1 - (1 - follow) * Math.exp(-delta * 13);
  const target = b.motion || (b.motion = {});
  for (const [key, val] of Object.entries({
    hop,
    roll,
    tuck,
    sway,
    lean,
    stretch,
    rock,
    nod,
    tilt,
    yturn,
    orbit: pairMoves.has(id) ? 1 : 0,
    linked: id === 9 || id === 16 || id === 17 ? 1 : 0,
    stride: id === 11 || id === 16 || id === 17 || (id >= 27 && id <= 31) || id === 35 ? 1 : 0,
    seated: id === 8 ? 1 : 0,
  }))
    target[key] = mix(target[key] ?? val, val, blend);
  if (id === 5) target.spin = spin;
  else {
    let a = (target.spin || 0) % TAU;
    if (a > PI) a -= TAU;
    if (a < -PI) a += TAU;
    target.spin = mix(a, 0, blend);
  }
  turnBear(b, yaw);
  b.spine.rotation.set(target.lean, target.rock, target.roll, 'YXZ');
  b.bounce.position.set(target.sway, target.hop, 0);
  b.bounce.scale.y = target.stretch;
  // Compress the torso around its base without distorting the face or headwear.
  const seat = target.seated;
  if (!b.bear && b.tail.isGroup) {
    const wag = sin(time * 3.07 + s) * (sleepy ? 0.025 : 0.108 + target.stride * 0.095);
    b.tail.rotation.y = wag;
    b.tail.rotation.x = 0.044 * breath - 0.162 * target.hop + 0.148 * seat;
  }
  b.body.scale.set(1 + 0.104 * seat, 1 - 0.184 * seat, 1 + 0.17 * seat);
  b.body.position.y = -0.49 - mix(0.038, 0.15, seat);
  // Nest the cheeks over the shoulders. In a seated pose the shorter torso
  // already brings the chin down, so keep the seated head and collar higher.
  const neckHeight = mix(1.344, 1.407, seat) + 0.008 * breath;
  b.neck.position.y = b.body.position.y + b.body.scale.y * neckHeight;
  b.bib.position.y = neckHeight - mix(0.27, 0.275, seat);
  b.neck.rotation.set(target.nod, target.rock * -0.43, target.tilt, 'YXZ');
  // Let the band follow the underside of the jaw when the chin lifts.
  b.bib.rotation.set(clamp(target.nod, -0.26, 0.1) * 0.85, 0, target.tilt * 0.8);
  const pt = (time + b.index * 1.39) % 4.241;
  const blinkAmount = smooth(1 - abs(pt - 4.03) / 0.114);
  const close = blink || sleepy || blinkAmount > 0.83;
  for (const [j, e] of b.eyes.entries()) {
    e.opened.visible = !close && !squeeze && wink !== j;
    e.opened.scale.y = 1 - 0.9 * blinkAmount;
    e.closed.visible = (close || wink === j) && !squeeze && !sleepy;
    e.squeeze.visible = squeeze;
    e.asleep.visible = sleepy;
  }
  b.flush.visible = id === 13 || id === 25 || id === 33;
  b.pout.visible = pout;
  b.mouth.visible = smile && !pout;
  b.smile.visible = !smile && !pout;
  b.heart.visible = id === 4;
  b.heart.position.y = 0.758 + 0.024 * sin(wave * 0.923);
  b.heart.scale.setScalar(0.314 + 0.016 * cos(wave * 1.846));
  for (let j = 0; j < 2; j++) {
    const arm = b.arms[j];
    const raised = id === 1 && j === outer;
    const [dx, dy, dz, shoulder, forward, reach] = arms[j];
    const relaxed = id === 0 || (id === 1 && !raised);
    arm.relaxed = mix(arm.relaxed, relaxed ? 1 : 0, blend);
    const length = reach ?? (id === 8 ? 1.3 : 1);
    arm.pivot.scale.y = mix(arm.pivot.scale.y, length, blend);
    const flick = target.hop * 0.21 - target.tuck * 0.16 + 0.015 * breath;
    b.ears[j].rotation.z = arm.side * flick;
    b.ears[j].scale.y = 1 + flick * 0.58;
    dir.set(dx, dy, dz).normalize();
    rot.setFromUnitVectors(down, dir);
    arm.pivot.quaternion.slerp(rot, blend);
    // Bring the shoulders forward when the paws meet over the chest.
    arm.pivot.position.z = mix(
      arm.pivot.position.z,
      forward ?? (id === 8 ? 0.275 : id === 4 ? 0.403 : id === 6 ? 0.33 : 0.153),
      blend,
    );
    arm.pivot.position.x = mix(
      arm.pivot.position.x,
      arm.side * (shoulder ?? (id === 8 ? 0.296 : id === 4 ? 0.455 : id === 6 ? 0.45 : 0.563)),
      blend,
    );
    arm.pivot.position.y = mix(
      arm.pivot.position.y,
      raised ? 0.982 - 0.045 * dir.y : 1.004 - 0.082 * seat,
      blend,
    );
    const leg = b.legs[j];
    leg.hip.position.x = leg.side * mix(0.345, 0.616, seat);
    leg.hip.rotation.x = mix(leg.hip.rotation.x, feet[j] - target.tuck, blend);
    leg.foot.rotation.x = -leg.hip.rotation.x * 0.49;
    leg.hip.rotation.z = leg.side * (0.041 + target.hop * 0.204 + 0.17 * seat);
    leg.hip.position.y = 0.435 + 0.065 * abs(leg.hip.rotation.x) - 0.103 * seat;
    leg.foot.position.set(leg.side * 0.066 * seat, -0.236 + 0.095 * seat, 0.039 + 0.219 * seat);
    if (target.stride > 0.001) {
      // Extend the leading leg so the sole clears the belly. Rotate the
      // target back into hip space, keeping the toe free to flex separately.
      const a = leg.hip.rotation.x;
      const y = 0.2 + 0.029 * abs(a) + a * a * (a > 0 ? 0.017 : -0.026) - leg.hip.position.y;
      const z = 0.039 - (a < 0 ? 0.234 : 0.313) * a;
      const p = leg.foot.position;
      p.y = mix(p.y, y * cos(a) + z * sin(a), target.stride);
      p.z = mix(p.z, z * cos(a) - y * sin(a), target.stride);
    }
    leg.foot.scale.set(mix(0.88, 0.82, seat), 1, 1 - 0.16 * seat);
    leg.thigh.scale.set(mix(0.192, 0.179, seat), 0.209 - 0.036 * seat, 0.225 + 0.041 * seat);
    leg.cuff.scale.setScalar(1 - 0.26 * seat);
    leg.cuff.rotation.x = -1.25 * seat;
    leg.cuff.position.y = -0.057 * seat;
    const sh = b.feetShadow[j];
    sh.material.opacity = clamp(
      0.73 - abs(leg.hip.rotation.x) * 0.85 - target.hop * 1.251,
      0,
      0.73,
    );
    sh.position.x = leg.hip.position.x + leg.side * 0.088 * seat;
  }
  b.shade.material.opacity = 0.493 - target.hop * 0.31 + 0.1 * seat;
  b.effects.visible = id === 4 || id === 7 || id === 14;
  b.sparkles.visible = flash > 0 && (id === 9 || b.index === 0);
  if (b.sparkles.visible) {
    const high = id === 16;
    b.sparkles.rotation.y = high ? -target.yturn : 0;
    b.sparkles.children.forEach((star, j) => {
      const side = j - 1;
      const distance = 0.21 + flash * 0.115;
      star.position.set(
        (high ? -b.originX : 0) + side * distance,
        (high ? 1.432 : 0.682) + (side ? -0.13 : distance),
        high ? 0.957 : 1.115,
      );
      star.rotation.z = 0.65 * side + 0.3 * flash;
      star.scale.setScalar(flash * (side ? 0.079 : 0.115));
    });
  }
  if (id === 7) {
    b.effects.rotation.y = -target.yturn;
    b.hearts.forEach((o, j) => {
      const rise = (phase * 0.58 + j / 3) % 1;
      o.visible = b.index === 0;
      o.castShadow = false;
      o.position.set(1.134 + 0.185 * sin(j * 2 + rise * 3), 2.59 + rise * 0.81, 0.801);
      o.rotation.set(0.05, 0.25 * sin(rise * TAU), 0.275 * sin(j * 1.5));
      o.scale.setScalar((j === 0 ? 0.176 : 0.116) * Math.pow(sin(PI * rise), 0.61));
    });
  }
  if (id === 4) {
    b.effects.rotation.y = -target.yturn;
    for (let j = 0; j < 3; j++) {
      let f = (phase * 0.582 + j / 3) % 1,
        o = b.hearts[j];
      o.position.set(s * (0.888 + f * 0.156) + 0.148 * sin(f * 4 + j), 2.229 + f * 1.139, 0.813);
      o.visible = true;
      o.castShadow = false;
      o.rotation.set(
        0.064 * Math.cos(f * TAU),
        0.292 * sin(f * TAU),
        -0.241 * s + 0.146 * sin(f * TAU),
      );
      o.scale.setScalar(0.153 * pow(sin(f * PI), 0.613));
    }
  }
  if (id === 14) {
    const t = (phase * 0.47) % 1;
    b.effects.rotation.y = 0;
    b.hearts.forEach((o, j) => {
      const f = (t - 0.424 - 0.061 * j) / 0.421;
      o.visible = f > 0 && f < 1;
      if (!o.visible) return;
      o.castShadow = false;
      o.position.set(
        s * (0.093 + 1.162 * (2 * f - f * f)),
        1.426 + 0.989 * f * f + 0.083 * sin(f * PI + j),
        1.257 + 0.124 * f,
      );
      o.rotation.set(0.12, s * 0.23, -s * (0.256 + 0.144 * sin(TAU * f)));
      o.scale.setScalar((j ? 0.107 : 0.172) * sin(PI * f) ** 0.57);
    });
  }
}
