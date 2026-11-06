// The stages on Safelight's real renderer (run with `npm run test:gpu`): every
// pass compiles on a real GLSL ES 3.00 driver, the rendered result matches the
// CPU model through the host's prepass plumbing within half-float precision,
// with and without the RAW baseline the stages undo, the level steps scale
// with uSourceSize when the texture is a capped copy of the decode, and off,
// an empty bag and a bitmap source are bit-exact no-ops.

import { describe, expect, it } from "vitest";
import { CURRENT_PROCESS_VERSION } from "@/catalog/types";
import type { ProcessingStageContribution } from "@/extensions/types";
import type { ResolvedPipeline } from "@/rendering/webgl/resolved-pipeline";
import type { WebGLRenderer } from "@/rendering/webgl/renderer";
import { OPEN_PROBE, floatImage, identityParams, rendererBuildError, withRenderer, worstDifference, type FloatImage, type Frame } from "@/rendering/webgl/webgl.test-support";
import { COLOURS, SENSOR_STEP, defaultCurves, denoiseImage, levelFade, levelStep, levelThresholds, type Curves, type Sensor } from "@rawdenoise/model";
import { deriveAll, drawsKey, type Params } from "@rawdenoise/params";
import { allStages } from "@rawdenoise/stage";
import { noisyScene, upsample2x, type RgbImage } from "@rawdenoise-test/scene";

const W = 256;
const H = 192;
const SCENE: RgbImage = scaled(noisyScene(W, H, 0.08, 11, true), 0.8);
const STAGES = allStages() as ProcessingStageContribution[];

const curves: Curves = defaultCurves();
curves[0] = [0.5, 0.55, 0.6, 0.5, 0.45];
curves[1] = [0.5, 0.5, 0.52, 0.56, 0.6];
curves[3] = [0.45, 0.5, 0.5, 0.55, 0.5];
const P: Params = { on: true, threshold: 0.04, curves };
const ON = deriveAll(P);
const OFF = deriveAll({ ...P, on: false });

/** Keeps the RAW baseline the stages undo; the shoulder stays off. */
const BASE_PROBE: ResolvedPipeline = { ...OPEN_PROBE, id: "test.base-probe", sig: "test.base-probe", skipBaseCurve: false };

function scaled(img: RgbImage, k: number): RgbImage {
  return { ...img, data: img.data.map((v) => v * k) };
}

function source(img: RgbImage): FloatImage {
  return floatImage(img.width, img.height, (x, y) => {
    const o = (y * img.width + x) * 3;
    return [img.data[o], img.data[o + 1], img.data[o + 2]];
  });
}

function frame(
  bag: Record<string, unknown> | null,
  image: FloatImage | ImageBitmap = source(SCENE),
  { maxEdge, pipeline = OPEN_PROBE }: { maxEdge?: number; pipeline?: ResolvedPipeline } = {},
): Frame {
  return withRenderer({ stages: bag ? STAGES : [], pipeline }, (renderer: WebGLRenderer) => {
    if (maxEdge === undefined) renderer.setImage(image);
    else renderer.setImage(image, maxEdge);
    renderer.setParams(identityParams({ processVersion: CURRENT_PROCESS_VERSION }));
    if (bag) renderer.setContributedParams(bag);
    const f = renderer.captureFloatFrame();
    if (!f) throw new Error("captureFloatFrame returned null");
    return f;
  });
}

/** The model's result for `img` at a pass of `passLong` over a decode of `sourceLong`. */
function cpu(img: RgbImage, passLong = Math.max(img.width, img.height), sourceLong = passLong, sensor: Sensor = "bayer"): RgbImage {
  const steps = [0, 1, 2, 3, 4].map((l) => levelStep(l, passLong, sourceLong, SENSOR_STEP[sensor]));
  const thresholds = COLOURS.map((colour) => levelThresholds(P.threshold, P.curves, colour));
  return denoiseImage(img, thresholds, steps, steps.map(levelFade), sensor === "bayer");
}

/** Largest absolute difference between a frame and an RGB image. */
function worstAgainst(gpu: Frame, img: RgbImage): number {
  let worst = 0;
  for (let i = 0; i < img.width * img.height; i++) {
    for (let ch = 0; ch < 3; ch++) worst = Math.max(worst, Math.abs(gpu.data[i * 4 + ch] - img.data[i * 3 + ch]));
  }
  return worst;
}

function rmsChange(a: RgbImage, b: RgbImage): number {
  let s = 0;
  for (let i = 0; i < a.data.length; i++) s += (a.data[i] - b.data[i]) ** 2;
  return Math.sqrt(s / a.data.length);
}

async function bitmapOf(img: RgbImage): Promise<ImageBitmap> {
  const pixels = new ImageData(img.width, img.height);
  for (let i = 0; i < img.width * img.height; i++) {
    for (let ch = 0; ch < 3; ch++) pixels.data[i * 4 + ch] = Math.round(Math.min(1, Math.max(0, img.data[i * 3 + ch])) * 255);
    pixels.data[i * 4 + 3] = 255;
  }
  return createImageBitmap(pixels);
}

describe("RAW Denoise on the GPU", () => {
  it("compiles every pass and inline", () => {
    expect(rendererBuildError({ stages: STAGES })).toBeNull();
  });

  it("captures the scene as it is with no stages", () => {
    expect(worstAgainst(frame(null), SCENE)).toBeLessThan(1e-3);
  });

  it("is a bit-exact no-op with an empty bag and when off", () => {
    const plain = frame(null);
    expect(worstDifference(frame({}), plain)).toBe(0);
    expect(worstDifference(frame(OFF), plain)).toBe(0);
  });

  it("is a bit-exact no-op when the chains draw nothing", () => {
    const idle = { ...ON, ...Object.fromEntries(COLOURS.map((c) => [drawsKey(c), 0])) };
    expect(worstDifference(frame(idle), frame(null))).toBe(0);
  });

  it("matches the CPU model within half-float precision", () => {
    const want = cpu(SCENE);
    expect(rmsChange(want, SCENE)).toBeGreaterThan(0.01);
    expect(worstAgainst(frame(ON), want)).toBeLessThan(3e-3);
  });

  it("steps an X-Trans photo's levels on full planes", () => {
    const want = cpu(SCENE, W, W, "xtrans");
    expect(worstAgainst(frame(deriveAll(P, { sensor: "xtrans", gain: 1 })), want)).toBeLessThan(3e-3);
    expect(worstAgainst(frame(ON), want)).toBeGreaterThan(1e-2);
  });

  it("undoes and reapplies the RAW baseline around the denoise", () => {
    const want = frame(null, source(cpu(SCENE)), { pipeline: BASE_PROBE });
    const got = frame(ON, source(SCENE), { pipeline: BASE_PROBE });
    expect(worstDifference(frame(null, source(SCENE), { pipeline: BASE_PROBE }), want)).toBeGreaterThan(0.02);
    expect(worstDifference(got, want)).toBeLessThan(3e-3);
  });

  it("scales the level steps to a capped texture from uSourceSize", () => {
    const gpu = frame(ON, source(upsample2x(SCENE)), { maxEdge: W });
    expect(gpu.width).toBe(W);
    const want = cpu(SCENE, W, 2 * W);
    expect(worstAgainst(gpu, want)).toBeLessThan(3e-3);
    expect(worstAgainst(gpu, cpu(SCENE))).toBeGreaterThan(1e-2);
  });

  it("leaves a bitmap source untouched", async () => {
    const bitmap = await bitmapOf(SCENE);
    try {
      expect(worstDifference(frame(ON, bitmap), frame(null, bitmap))).toBe(0);
    } finally {
      bitmap.close();
    }
  });
});
