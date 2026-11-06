// Synthetic noisy scenes for the tests: smooth gradients, a few hard edges and
// a fine stripe pattern under photon-like noise (its spread grows with the
// square root of the signal), from a seeded generator so every run sees the
// same pixels.

export interface RgbImage {
  width: number;
  height: number;
  /** Interleaved RGB, row-major, linear. */
  data: Float64Array;
}

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(random: () => number): () => number {
  return () => {
    const u = Math.max(random(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
  };
}

/** The noise-free scene at (x, y), RGB. */
export function clean(x: number, y: number, width: number, height: number): [number, number, number] {
  const u = x / width;
  const v = y / height;
  const base = 0.02 + 0.5 * u * u;
  const disc = (x - width * 0.7) ** 2 + (y - height * 0.4) ** 2 < (height * 0.18) ** 2 ? 0.35 : 0;
  const stripes = y > height * 0.75 && x < width * 0.4 ? 0.08 * (Math.floor(x / 3) % 2) : 0;
  return [base * (0.8 + 0.4 * v) + disc + stripes, base + disc * 0.6 + stripes, base * (1.2 - 0.4 * v) + disc * 0.3 + stripes];
}

/** clean() with noise of spread `amount`·sqrt(signal) per channel, clipped
 *  at 0 when `nonNegative`, as a sensel is. */
export function noisyScene(width: number, height: number, amount: number, seed = 7, nonNegative = false): RgbImage {
  const g = gaussian(rng(seed));
  const data = new Float64Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const rgb = clean(x, y, width, height);
      for (let c = 0; c < 3; c++) {
        const v = rgb[c] + amount * Math.sqrt(rgb[c]) * g();
        data[(y * width + x) * 3 + c] = nonNegative ? Math.max(0, v) : v;
      }
    }
  }
  return { width, height, data };
}

/** Every pixel repeated 2×2: a decode the renderer caps back to `img`. */
export function upsample2x(img: RgbImage): RgbImage {
  const width = img.width * 2;
  const height = img.height * 2;
  const data = new Float64Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const s = ((y >> 1) * img.width + (x >> 1)) * 3;
      data.set(img.data.subarray(s, s + 3), (y * width + x) * 3);
    }
  }
  return { width, height, data };
}

export function channel(img: RgbImage, c: number): { width: number; height: number; data: Float64Array } {
  const data = new Float64Array(img.width * img.height);
  for (let i = 0; i < data.length; i++) data[i] = img.data[i * 3 + c];
  return { width: img.width, height: img.height, data };
}
