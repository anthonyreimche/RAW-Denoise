// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// The maths of darktable's raw denoise (src/iop/rawdenoise.c and dwt_denoise in
// src/common/dwt.c, © the darktable developers, GPL-3.0-or-later), and how it
// maps onto Safelight's demosaiced source.
//
// darktable splits the sensor mosaic into its R, G1, G2 and B planes, takes the
// square root of every sensel (a variance-stabilizing transform for photon
// noise), runs five à trous levels of a [1 2 1] hat on each half-size plane,
// keeps only the part of each level's detail that exceeds that level's
// threshold, and squares the result back. Safelight's GPU only sees the
// demosaiced image, so each colour channel is denoised at full size with every
// step doubled: a hat of step 2^(level + 1) pixels touches only pixels of the
// same row and column parity, so each of the channel's four interleaved
// sub-images gets exactly darktable's half-plane treatment. For an X-Trans
// sensor darktable fills a full-size plane per colour and steps 2^level pixels
// of it, and so do the stages.

/** darktable's DT_IOP_RAWDENOISE_BANDS. */
export const BANDS = 5;

/** Curve tabs in darktable's order (dt_iop_rawdenoise_channel_t). */
export const CURVES = ["all", "R", "G", "B"] as const;
export type CurveName = (typeof CURVES)[number];

/** Colour channels the stages denoise, as rawdenoise.c's `color` (FC codes). */
export const COLOURS = [0, 1, 2] as const;
export type Colour = (typeof COLOURS)[number];

/** Node x positions, coarse (left) to fine (right). darktable stores them but
 *  its graph never moves them. */
export const NODE_X: readonly number[] = Array.from({ length: BANDS }, (_, k) => k / (BANDS - 1));

/** The neutral node value: every threshold multiplier is 1 there. */
export const NEUTRAL = 0.5;
export const DEFAULT_THRESHOLD = 0.01;

/** Detail per level of a unit white-noise image (compute_channel_noise's
 *  noise_all, finest level first). */
export const NOISE_ALL: readonly number[] = [0.8002, 0.2735, 0.1202, 0.0585, 0.0291];

/** One y per node for each curve, CURVES order; each 0..1. */
export type Curves = number[][];

export function defaultCurves(): Curves {
  return CURVES.map(() => Array.from({ length: BANDS }, () => NEUTRAL));
}

export function cloneCurves(c: Curves): Curves {
  return c.map((row) => [...row]);
}

const f32 = Math.fround;

/** The value dt_draw_curve_calc_values hands commit_params for a node: the
 *  curve sampled at five points, which are the nodes, through CurveDataSample's
 *  16-bit table (rounded, clamped to 0..65535, read back over 65536). */
export function nodeForce(y: number): number {
  const v = Math.trunc(f32(f32(y) * 65535) + 0.5);
  return Math.min(65535, Math.max(0, v)) / 65536;
}

/** The threshold of each wavelet level (finest first) for one colour channel,
 *  in square-root units: compute_channel_noise. Level i reads node
 *  BANDS − 1 − i, so the graph's right end is the finest level. */
export function levelThresholds(threshold: number, curves: Curves, colour: Colour): number[] {
  const chan = curves[colour + 1];
  const all = curves[0];
  return NOISE_ALL.map((n, i) => {
    let c = f32(nodeForce(chan[BANDS - 1 - i]));
    c = f32(c * c);
    c = f32(c * c);
    let a = f32(nodeForce(all[BANDS - 1 - i]));
    a = f32(a * a);
    a = f32(a * a);
    const noise = f32(f32(f32(f32(f32(n) * a) * c) * 16) * 16);
    return f32(noise * f32(threshold));
  });
}

/** darktable skips the module unless the threshold is above 0. */
export function denoises(on: boolean, threshold: number): boolean {
  return on && threshold > 0;
}

// ── Sensor and scale ─────────────────────────────────────────────────────────

/** Full-size pixels per step of darktable's finest level: a Bayer half-plane
 *  sensel is two pixels, an X-Trans plane is the full image. */
export const SENSOR_STEP = { bayer: 2, xtrans: 1 } as const;
export type Sensor = keyof typeof SENSOR_STEP;

// Fujifilm's X-Trans bodies. The X-A series, X-T100, X-T200, XF10, the first
// X100, GFX and the older FinePix compacts have Bayer or EXR sensors.
const XTRANS_MODEL = /^(?:FINEPIX\s+)?(?:X-PRO\d|X-E\d|X-T(?!100\b|200\b)\d+|X-H\d+S?|X-S\d+|X100(?:S|T|F|V|VI)|X70|XQ[12]|X-M[15]|X[23]0)\b/i;

/** The sensor layout a photo's camera has, by its make and model: Safelight
 *  doesn't record the mosaic, and darktable treats X-Trans differently. */
export function sensorOf(make: string | undefined, model: string | undefined): Sensor {
  const fuji = /fuji/i.test(make ?? "") || /^(?:FINEPIX\s+)?X/i.test(model ?? "");
  return fuji && XTRANS_MODEL.test((model ?? "").trim()) ? "xtrans" : "bayer";
}

/** How Safelight decoded a RAW, as far as the thresholds care: the sensor
 *  layout, and the gain the decode applied over the sensor's own scale. The
 *  decode puts sensor white at 1, as darktable's raw data has it, then
 *  brightens Fujifilm's DR modes by their RawExposureBias (2^−bias). */
export interface Capture {
  sensor: Sensor;
  gain: number;
}

export const PLAIN_CAPTURE: Capture = { sensor: "bayer", gain: 1 };

/** The decode's gain for a photo's recorded RawExposureBias, in EV. */
export function decodeGain(rawExposureBias: number | undefined): number {
  return typeof rawExposureBias === "number" && Number.isFinite(rawExposureBias) ? 2 ** -rawExposureBias : 1;
}

/** A level's hat step in pass pixels: darktable's level j steps 2^j sensels of
 *  its plane, `sensorStep`·2^j pixels of the full image. A pass drawn smaller
 *  than the decode (Develop's render cap, thumbnails) scales it, so a level
 *  covers the same stretch of the photo at every size. A source size of 0 (none
 *  yet) counts the pass as full size. */
export function levelStep(level: number, passLongEdge: number, sourceLongEdge: number, sensorStep: number = SENSOR_STEP.bayer): number {
  return sensorStep * 2 ** level * (sourceLongEdge > 0 ? passLongEdge / sourceLongEdge : 1);
}

/** How much of a level's removal applies. A level finer than a pass pixel isn't
 *  in the image at that size: over the octave below one pixel it fades out, and
 *  at half a pixel or less it is skipped. */
export function levelFade(step: number): number {
  return Math.min(1, Math.max(0, 1 + Math.log2(step)));
}

// ── Transform ────────────────────────────────────────────────────────────────

/** darktable's variance-stabilizing transform, sqrt(max(0, x)), extended to
 *  keep the sign: the demosaiced, colour-converted image holds negative
 *  channels for colours outside its primaries, which a sensel never does. */
export function lift(x: number): number {
  return Math.sign(x) * Math.sqrt(Math.abs(x));
}

export function lower(y: number): number {
  return Math.sign(y) * y * y;
}

// ── Safelight's RAW baseline ─────────────────────────────────────────────────
//
// A decode stage sees the RAW after Safelight's baseline tone (src/rendering/
// baseline-tone.ts), a per-channel curve that lifts the midtones. The noise
// thresholds are calibrated on the sensor's linear values, so the stages undo
// the curve, denoise, and apply it again. The constants are the core's, which
// process versions freeze.

const A = 0.5323;
const B = 1.2015;
const C = 0.0293;
const D = -0.4781;
const E = 1.9616;
const F = 0.2281;
const G = +(A + B + C - D - E - F).toFixed(4);

export const BASELINE = { A, B, C, D, E, F, G } as const;

/** Safelight's baselineTone, one channel. */
export function baseline(x: number): number {
  const c = Math.min(Math.max(x, 0), 1);
  return (c * ((A * c + B) * c + C)) / (((D * c + E) * c + F) * c + G) + Math.max(x - 1, 0) + (Math.min(x, 0) * C) / G;
}

/** Newton steps that solve the baseline's cubic to below 1e-10 from y². */
export const INVERSE_STEPS = 6;

/** The linear value baseline() maps to y. The curve is the identity line above
 *  1 and a line through 0 below it; between, Newton solves
 *  c(Ac² + Bc + C) = y(Dc³ + Ec² + Fc + G). */
export function unbaseline(y: number): number {
  if (y >= 1) return y;
  if (y <= 0) return (y * G) / C;
  let c = y * y;
  for (let i = 0; i < INVERSE_STEPS; i++) {
    const a = A - y * D;
    const b = B - y * E;
    const k = C - y * F;
    const p = ((a * c + b) * c + k) * c - y * G;
    const dp = (3 * a * c + 2 * b) * c + k;
    c = Math.min(1, Math.max(0, c - p / dp));
  }
  return c;
}

// ── The denoise, on the CPU ──────────────────────────────────────────────────

/** One channel of an image, row-major. */
export interface Plane {
  width: number;
  height: number;
  data: Float64Array;
}

/** Mirrors the tap at p + offset back inside 0..n−1, as dwt.c mirrors about a
 *  plane's first and last sensel. On a Bayer sensor with a step of an even
 *  number of pixels the tap stays in p's parity sub-image, so it mirrors about
 *  that sub-image's own first and last pixel, as darktable's half-plane does;
 *  otherwise it mirrors about the image's edge pixels. */
export function reflect(p: number, offset: number, step: number, n: number, subImages = true): number {
  const subImage = subImages && step % 2 === 0;
  const first = subImage ? p % 2 : 0;
  const last = subImage ? n - 1 - ((n - 1 - first) % 2) : n - 1;
  let q = p + offset;
  if (q < first) q = 2 * first - q;
  if (q > last) q = 2 * last - q;
  return q;
}

/** Linear interpolation at a fractional pixel, as the GPU's filtered reads. */
function sample(p: Plane, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const at = (xx: number, yy: number) =>
    p.data[Math.min(p.height - 1, Math.max(0, yy)) * p.width + Math.min(p.width - 1, Math.max(0, xx))];
  const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
  const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}

const HAT = [1, 2, 1] as const;

/** What the passes take out of one lifted channel: per pixel, the sum over the
 *  levels of the detail each level keeps below its threshold. The denoised
 *  lifted value is the input minus this. `steps` are the levels' hat steps in
 *  pixels and `fades` their weights (levelStep, levelFade); `subImages` is
 *  false for an X-Trans sensor. */
export function removal(
  lifted: Plane,
  thresholds: readonly number[],
  steps: readonly number[],
  fades: readonly number[] = steps.map(() => 1),
  subImages = true,
): Plane {
  const { width, height } = lifted;
  let coarse = lifted.data;
  const removed = new Float64Array(width * height);
  for (let level = 0; level < steps.length; level++) {
    const d = steps[level];
    const t = thresholds[level];
    const prev: Plane = { width, height, data: coarse };
    const next = new Float64Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let acc = 0;
        for (let j = -1; j <= 1; j++) {
          const qy = reflect(y, j * d, d, height, subImages);
          for (let i = -1; i <= 1; i++) {
            acc += HAT[i + 1] * HAT[j + 1] * sample(prev, reflect(x, i * d, d, width, subImages), qy);
          }
        }
        const hat = acc / 16;
        const o = y * width + x;
        const diff = coarse[o] - hat;
        removed[o] += fades[level] * Math.min(t, Math.max(-t, diff));
        next[o] = hat;
      }
    }
    coarse = next;
  }
  return { width, height, data: removed };
}

/** One linear channel denoised the way the stages do it, without the baseline:
 *  lift, take out the removal, lower. */
export function denoisePlane(linear: Plane, thresholds: readonly number[], steps: readonly number[], fades?: readonly number[], subImages = true): Plane {
  const lifted: Plane = { ...linear, data: linear.data.map(lift) };
  const r = removal(lifted, thresholds, steps, fades, subImages);
  return { ...linear, data: lifted.data.map((v, i) => lower(v - r.data[i])) };
}

// ── Camera RGB ───────────────────────────────────────────────────────────────
//
// darktable denoises the sensor's own colours, before the camera matrix mixes
// them; after it, each working channel carries a mix of the sensor's noise,
// amplified (a red row like 1.7, −0.5, −0.1), and the same thresholds take out
// far less of it: about half at ISO 25600. The stages go back to camera RGB
// first. LibRaw doesn't hand the photo's own matrix over, so they use the
// median of LibRaw's camera-to-sRGB matrices over 65 sample bodies, rows
// normalized so grey stays grey. On those samples it closes the gap to
// darktable as well as each camera's own matrix does.

type Mat3 = readonly (readonly [number, number, number])[];

/** Linear sRGB from camera RGB, rows = output channels. */
export const WORKING_FROM_CAMERA: Mat3 = [
  [1.6638, -0.5403, -0.1235],
  [-0.1671, 1.568, -0.4009],
  [0.0207, -0.4477, 1.427],
];

function invert3(m: Mat3): Mat3 {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const c0 = e * i - f * h;
  const c1 = f * g - d * i;
  const c2 = d * h - e * g;
  const s = 1 / (a * c0 + b * c1 + c * c2);
  return [
    [c0 * s, (c * h - b * i) * s, (b * f - c * e) * s],
    [c1 * s, (a * i - c * g) * s, (c * d - a * f) * s],
    [c2 * s, (b * g - a * h) * s, (a * e - b * d) * s],
  ];
}

export const CAMERA_FROM_WORKING: Mat3 = invert3(WORKING_FROM_CAMERA);

/** An RGB image, interleaved, row-major. */
export interface RgbPlanes {
  width: number;
  height: number;
  data: Float64Array;
}

function transform(img: RgbPlanes, m: Mat3): RgbPlanes {
  const out = new Float64Array(img.data.length);
  for (let i = 0; i < out.length; i += 3) {
    const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
    for (let k = 0; k < 3; k++) out[i + k] = m[k][0] * r + m[k][1] * g + m[k][2] * b;
  }
  return { ...img, data: out };
}

/** A linear working-space image denoised as the stages do it, without the
 *  baseline: to camera RGB, each channel through denoisePlane with its own
 *  thresholds (COLOURS order), back to the working space. */
export function denoiseImage(
  working: RgbPlanes,
  thresholds: readonly (readonly number[])[],
  steps: readonly number[],
  fades?: readonly number[],
  subImages = true,
): RgbPlanes {
  const camera = transform(working, CAMERA_FROM_WORKING);
  const { width, height } = working;
  const out = new Float64Array(camera.data.length);
  for (const colour of COLOURS) {
    const plane: Plane = { width, height, data: new Float64Array(width * height) };
    for (let i = 0; i < plane.data.length; i++) plane.data[i] = camera.data[i * 3 + colour];
    const done = denoisePlane(plane, thresholds[colour], steps, fades, subImages);
    done.data.forEach((v, i) => (out[i * 3 + colour] = v));
  }
  return transform({ width, height, data: out }, WORKING_FROM_CAMERA);
}

// ── The graph ────────────────────────────────────────────────────────────────

/** darktable's graph curve at x: Catmull-Rom (curve_tools.c) through the five
 *  nodes plus the two wrap-around anchors rawdenoise_draw adds, (x[3] − 1, y[0])
 *  and (x[1] + 1, y[4]), clamped to 0..1 like dt_draw_curve_calc_value. */
export function graphCurve(ys: readonly number[], x: number): number {
  const xs = [NODE_X[BANDS - 2] - 1, ...NODE_X, NODE_X[1] + 1];
  const yv = [ys[0], ...ys, ys[BANDS - 1]];
  const n = xs.length;
  const m = xs.map((_, i) =>
    i === 0 ? (yv[1] - yv[0]) / (xs[1] - xs[0]) : i === n - 1 ? (yv[n - 1] - yv[n - 2]) / (xs[n - 1] - xs[n - 2]) : (yv[i + 1] - yv[i - 1]) / (xs[i + 1] - xs[i - 1]),
  );
  let k = 0;
  while (k < n - 2 && x >= xs[k + 1]) k++;
  const h = xs[k + 1] - xs[k];
  const t = (x - xs[k]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const v = (2 * t3 - 3 * t2 + 1) * yv[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * yv[k + 1] + (t3 - t2) * h * m[k + 1];
  return Math.min(1, Math.max(0, v));
}

/** darktable's dt_iop_rawdenoise_get_params: every node pulled toward
 *  `target` with a Gaussian weight around `x` of width `radius`. Stored values
 *  stay inside 0..1, where the processing clamps them anyway. */
export function pull(ys: readonly number[], x: number, target: number, radius: number): number[] {
  return ys.map((y, k) => {
    const f = Math.exp(-((x - NODE_X[k]) ** 2) / (radius * radius));
    return Math.min(1, Math.max(0, (1 - f) * y + f * target));
  });
}

/** The graph's influence radius: darktable starts at 1/(2·BANDS) and the wheel
 *  scales it by 10 % a notch, between 0.2/BANDS and 1. */
export const RADIUS = { initial: 1 / (2 * BANDS), min: 0.2 / BANDS, max: 1 } as const;

export function wheelRadius(radius: number, notches: number): number {
  return Math.min(RADIUS.max, Math.max(RADIUS.min, radius * (1 + 0.1 * notches)));
}
