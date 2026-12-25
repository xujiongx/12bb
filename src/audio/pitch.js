// Lower the model prompt and restore the output to the character's register.
// Rational factors repeat the same few fractional delays. A low-pass sinc kernel
// at the smaller Nyquist limit keeps harmonics from folding during the return.
export function resample(input, up, down) {
  const cutoff = Math.min(1, up / down);
  const radius = Math.ceil(12 / cutoff);
  const kernels = Array.from({ length: up }, (_, phase) => {
    const weights = Float64Array.from({ length: 2 * radius }, (_, k) => {
      const t = k - radius + 1 - phase / up;
      const x = Math.PI * cutoff * t;
      const window = 0.5 + 0.5 * Math.cos((Math.PI * t) / radius);
      return (x === 0 ? 1 : Math.sin(x) / x) * window;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map((w) => w / sum);
  });
  const output = new Float32Array(Math.ceil((input.length * up) / down));
  for (let i = 0; i < output.length; i++) {
    const start = Math.floor((i * down) / up) + 1 - radius;
    const weights = kernels[(i * down) % up];
    const end = Math.min(weights.length, input.length - start);
    let sample = 0;
    for (let k = Math.max(0, -start); k < end; k++) sample += input[start + k] * weights[k];
    output[i] = sample;
  }
  return output;
}
