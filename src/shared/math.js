export const PI = Math.PI;
export const TAU = 2 * PI;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
