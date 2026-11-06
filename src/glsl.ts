// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// The GPU side of model.ts. One pass per colour stage draws once per wavelet
// level; its three channels carry the level's coarse image (x), the removal
// summed so far (y), and RESULT_SENTINEL (z), which marks the result as this
// chain's own. The first draw reads the image as the earlier stages left it,
// takes every tap to camera RGB (model.ts CAMERA_FROM_WORKING) and lifts the
// stage's camera channel; later draws read the chain. The inline adds the
// removal back as a change of the current value, along that camera channel's
// column of WORKING_FROM_CAMERA, so the other camera channels stay as they
// are, the baseline round trip's error cancels to first order and an idle
// chain changes nothing.
//
// Every helper is prefixed `rd`; uniform keys are rewritten by whole-identifier
// replace, so the bodies name `thresholds` only as that uniform.

import { BANDS, BASELINE, CAMERA_FROM_WORKING, INVERSE_STEPS, WORKING_FROM_CAMERA, type Colour } from "./model";

/** A GLSL float literal that always carries a decimal point. */
export function glslLiteral(v: number): string {
  const s = v.toPrecision(10);
  if (/e/i.test(s)) {
    const [mantissa, exponent] = s.split(/e/i);
    return `${mantissa.includes(".") ? mantissa : `${mantissa}.0`}e${Number(exponent)}`;
  }
  return s.includes(".") ? s : `${s}.0`;
}

const lit = glslLiteral;
const { A, B, C, D, E, F, G } = BASELINE;

/** Exact in half float and far below anything a source or a result holds. */
export const RESULT_SENTINEL = -1e4;
export const SENTINEL_TEST = "< -1000.0";

const vec3Of = (v: readonly number[]) => `vec3(${v.map(lit).join(", ")})`;
/** The row that reads camera channel `colour` out of a working colour. */
const cameraRow = (colour: Colour) => vec3Of(CAMERA_FROM_WORKING[colour]);
/** The working colour one unit of camera channel `colour` makes. */
const workingColumn = (colour: Colour) => vec3Of(WORKING_FROM_CAMERA.map((row) => row[colour]));

/** model.ts lift, lower, baseline and unbaseline. */
export const TRANSFORM_HELPERS = `
float rdLift(float x) { return sign(x) * sqrt(abs(x)); }
float rdLower(float y) { return sign(y) * y * y; }
float rdBase(float x) {
  float c = clamp(x, 0.0, 1.0);
  return c * ((${lit(A)} * c + ${lit(B)}) * c + ${lit(C)}) / (((${lit(D)} * c + ${lit(E)}) * c + ${lit(F)}) * c + ${lit(G)})
       + max(x - 1.0, 0.0) + min(x, 0.0) * ${lit(C / G)};
}
float rdUnbase(float y) {
  if (y >= 1.0) return y;
  if (y <= 0.0) return y * ${lit(G / C)};
  float c = y * y;
  float a = ${lit(A)} - y * ${lit(D)};
  float b = ${lit(B)} - y * ${lit(E)};
  float k = ${lit(C)} - y * ${lit(F)};
  for (int i = 0; i < ${INVERSE_STEPS}; i++) {
    float p = ((a * c + b) * c + k) * c - y * ${lit(G)};
    float dp = (3.0 * a * c + 2.0 * b) * c + k;
    c = clamp(c - p / dp, 0.0, 1.0);
  }
  return c;
}
float rdLinear(float v) { return uApplyBaseCurve ? rdUnbase(v) : v; }
vec3 rdLinear3(vec3 v) { return vec3(rdLinear(v.r), rdLinear(v.g), rdLinear(v.b)); }
vec3 rdBase3(vec3 v) { return vec3(rdBase(v.r), rdBase(v.g), rdBase(v.b)); }
`;

/** model.ts reflect: on a Bayer sensor, mirror inside the tap's parity
 *  sub-image when the step is an even number of pixels; otherwise about the
 *  image's edge pixels. */
export const PASS_HELPERS = `${TRANSFORM_HELPERS}
float rdReflect(float p, float offset, float stride, float n, bool subImages) {
  bool sub = subImages && stride > 1.5 && abs(stride - 2.0 * floor(stride * 0.5 + 0.5)) < 1e-4;
  float first = sub ? mod(p, 2.0) : 0.0;
  float last = sub ? n - 1.0 - mod(n - 1.0 - first, 2.0) : n - 1.0;
  float q = p + offset;
  q = q < first ? 2.0 * first - q : q;
  q = q > last ? 2.0 * last - q : q;
  return q;
}
`;

/** One level per draw (model.ts removal, levelStep, levelFade); `sensor` is
 *  the sensor's SENSOR_STEP. Not a RAW decode: the chain writes no sentinel,
 *  so the inline changes nothing. */
export function passGlsl(colour: Colour): string {
  return `
{
  if (!uSrcLinear) {
    c = vec3(0.0);
  } else {
    vec2 res = floor(1.0 / uTexel + 0.5);
    vec2 p = floor(vUv * res);
    float passLong = max(res.x, res.y);
    float sourceLong = uSourceSize.x > 0.0 ? max(uSourceSize.x, uSourceSize.y) : passLong;
    float stride = sensor * exp2(float(uPassIndex)) * passLong / sourceLong;
    bool subImages = sensor > 1.5;
    float fade = clamp(1.0 + log2(stride), 0.0, 1.0);
    bool first = uPassIndex == 0;
    float acc = 0.0;
    float centre = 0.0;
    float removed = 0.0;
    for (int j = -1; j <= 1; j++) {
      float qy = rdReflect(p.y, float(j) * stride, stride, res.y, subImages);
      for (int i = -1; i <= 1; i++) {
        float qx = rdReflect(p.x, float(i) * stride, stride, res.x, subImages);
        vec3 t = readPrev((vec2(qx, qy) + 0.5) * uTexel);
        float v = first ? rdLift(dot(${cameraRow(colour)}, rdLinear3(t))) : t.x;
        acc += (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0) * v;
        if (i == 0 && j == 0) {
          centre = v;
          removed = first ? 0.0 : t.y;
        }
      }
    }
    float hat = acc / 16.0;
    float th = thresholds[uPassIndex];
    removed += fade * clamp(centre - hat, -th, th);
    c = vec3(hat, removed, ${lit(RESULT_SENTINEL)});
  }
}`;
}

/** Takes the chain's removal out of the lifted camera channel, as a change
 *  of lin. */
export function inlineGlsl(colour: Colour): string {
  return `
if (stageResult.z ${SENTINEL_TEST} && stageResult.y != 0.0) {
  vec3 x = rdLinear3(lin);
  float camera = dot(${cameraRow(colour)}, x);
  vec3 denoised = x + (rdLower(rdLift(camera) - stageResult.y) - camera) * ${workingColumn(colour)};
  lin += uApplyBaseCurve ? rdBase3(denoised) - rdBase3(x) : denoised - x;
}`;
}

/** The params stage only holds the edit keys; it changes nothing. */
export const PARAMS_INLINE = `
{
  lin = lin;
}`;

/** Draws a chain makes per frame, for the cost tests. */
export const CHAIN_DRAWS = BANDS;
