// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// The stages: one that holds the edit keys and three that denoise a colour
// channel each. They sit in the decode phase after lens corrections' colour
// fringing fix (priority 0) and before capture sharpening (10), where
// darktable runs raw denoise: after chromatic aberration correction, before
// demosaic. The colour stages read the image as edited up to them, so heal
// spots and earlier decode stages are denoised as they show.

import { inlineGlsl, passGlsl, PARAMS_INLINE, PASS_HELPERS, TRANSFORM_HELPERS } from "./glsl";
import { BANDS, COLOURS, CURVES, DEFAULT_THRESHOLD, NEUTRAL, SENSOR_STEP, type Colour } from "./model";
import { COLOUR_STAGE_IDS, DRAWS, PARAMS_STAGE_ID } from "./params";
import type { ProcessingStageContribution, UniformDeclaration } from "./safelight";

/** Ahead of capture sharpening, behind lens corrections' fringe fix. */
export const PRIORITY = 5;

const NAMES = ["red", "green", "blue"] as const;

export function paramsStage(): ProcessingStageContribution {
  return {
    id: PARAMS_STAGE_ID,
    name: "RAW Denoise",
    phase: "decode",
    priority: PRIORITY,
    uniforms: [
      { key: "on", glslType: "float", default: 0 },
      { key: "threshold", glslType: "float", default: DEFAULT_THRESHOLD, range: { min: 0, max: 1, step: 0.001 }, label: "Noise threshold" },
      { key: "curves", glslType: "float", length: CURVES.length * BANDS, default: Array.from({ length: CURVES.length * BANDS }, () => NEUTRAL) },
    ],
    glsl: PARAMS_INLINE,
    presetScope: "global",
  };
}

export function colourStage(colour: Colour): ProcessingStageContribution {
  const thresholds: UniformDeclaration = { key: "thresholds", glslType: "float", length: BANDS, default: [0, 0, 0, 0, 0] };
  const draws: UniformDeclaration = { key: "draws", glslType: "int", default: 0 };
  const sensor: UniformDeclaration = { key: "sensor", glslType: "float", default: SENSOR_STEP.bayer };
  return {
    id: COLOUR_STAGE_IDS[colour],
    name: `RAW Denoise ${NAMES[colour]}`,
    phase: "decode",
    priority: PRIORITY + 0.1 * (colour + 1),
    reads: "current",
    uniforms: [thresholds, draws, sensor],
    passes: [{ glsl: passGlsl(colour), helpers: PASS_HELPERS, uniforms: [thresholds, sensor], iterations: { key: "draws", max: DRAWS } }],
    glsl: inlineGlsl(colour),
    helpers: TRANSFORM_HELPERS,
    presetScope: "global",
  };
}

export function allStages(): ProcessingStageContribution[] {
  return [paramsStage(), ...COLOURS.map(colourStage)];
}
