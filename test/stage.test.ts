// The stage contract: ids under the manifest's, distinct under the core's
// four-character stage hash, the order darktable runs raw denoise in, idle by
// default, and each draw cheap enough that no GPU watchdog fires.

import { describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { glslLiteral, inlineGlsl, passGlsl } from "../src/glsl";
import { BANDS, CAMERA_FROM_WORKING, COLOURS, CURVES, SENSOR_STEP, WORKING_FROM_CAMERA, defaultCurves } from "../src/model";
import { COLOUR_STAGE_IDS, DRAWS, KEY, PARAMS_STAGE_ID, STAGE_IDS, defaultParams, deriveAll, derivedPatch, drawsKey, editPatch, readParams, sensorKey, thresholdsKey } from "../src/params";
import { kindOf } from "../src/photo";
import type { ComputeUniformsInput } from "../src/safelight";
import { PRIORITY, allStages, colourStage, paramsStage } from "../src/stage";
import { passFetches } from "./fetch-budget";

/** shader-compiler.ts hashStageId, which namespaces a stage's uniforms. */
function hashStageId(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36).slice(0, 4);
}

describe("stages", () => {
  it("are named under the manifest's id and hash apart", () => {
    for (const id of STAGE_IDS) expect(id.startsWith(`${manifest.id}.`)).toBe(true);
    expect(new Set(STAGE_IDS.map(hashStageId)).size).toBe(STAGE_IDS.length);
    expect(allStages().map((s) => s.id)).toEqual([...STAGE_IDS]);
  });

  it("run in the decode phase after lens fringe correction and before capture sharpening", () => {
    for (const s of allStages()) {
      expect(s.phase).toBe("decode");
      expect(s.priority).toBeGreaterThan(0);
      expect(s.priority).toBeLessThan(10);
    }
    expect(paramsStage().priority).toBe(PRIORITY);
  });

  it("read the image as edited up to them", () => {
    for (const colour of COLOURS) expect(colourStage(colour).reads).toBe("current");
  });

  it("run on a crop of the photo, five draws reaching as far as the coarsest Bayer level", () => {
    for (const colour of COLOURS) {
      const stage = colourStage(colour);
      expect(stage.windowSafe).toBe(true);
      const reach = stage.passes?.[0].reach;
      expect(typeof reach).toBe("number");
      // The five levels' taps sit 2, 4, 8, 16 and 32 pixels out on a Bayer sensor.
      expect((reach as number) * DRAWS).toBeGreaterThanOrEqual(2 + 4 + 8 + 16 + 32);
    }
  });

  it("are idle by default: no draws, zero thresholds, off", () => {
    for (const colour of COLOURS) {
      const s = colourStage(colour);
      expect(s.uniforms.find((u) => u.key === "draws")?.default).toBe(0);
      expect(s.uniforms.find((u) => u.key === "thresholds")?.default).toEqual([0, 0, 0, 0, 0]);
      expect(s.passes?.[0].iterations).toEqual({ key: "draws", max: DRAWS });
    }
    expect(paramsStage().uniforms.find((u) => u.key === "on")?.default).toBe(0);
    expect(paramsStage().uniforms.find((u) => u.key === "curves")?.default).toHaveLength(CURVES.length * BANDS);
  });

  it("keep what the extension works out from the edit out of History", () => {
    expect(paramsStage().uniforms.filter((u) => u.computed)).toEqual([]);
    for (const colour of COLOURS) {
      expect(colourStage(colour).uniforms.map((u) => [u.key, u.computed])).toEqual([
        ["thresholds", true],
        ["draws", true],
        ["sensor", true],
      ]);
    }
  });

  it("work the mirrors out for a photo never opened in Develop, as the panel writes them", async () => {
    const edit = deriveAll({ on: true, threshold: 0.02, curves: defaultCurves() });
    const photos = [
      { mimeType: "image/x-fuji-raf", exif: { cameraMake: "FUJIFILM", cameraModel: "X-T4" } },
      { mimeType: "image/x-canon-cr2", exif: { cameraMake: "Canon", cameraModel: "EOS R5", rawExposureBias: 1 } },
    ];
    for (const photo of photos) {
      const { capture } = kindOf(photo);
      const written = deriveAll(readParams(edit), capture);
      for (const colour of COLOURS) {
        const run = colourStage(colour).computeUniforms;
        const input = { photo, paramBag: edit } as unknown as ComputeUniformsInput;
        expect(await run?.(input)).toEqual({
          thresholds: written[thresholdsKey(colour)],
          draws: written[drawsKey(colour)],
          sensor: written[sensorKey(colour)] ?? SENSOR_STEP.bayer,
        });
      }
    }
    const idle = colourStage(0).computeUniforms?.({ photo: photos[0], paramBag: {} } as unknown as ComputeUniformsInput);
    expect(idle).toMatchObject({ draws: 0, thresholds: [0, 0, 0, 0, 0] });
  });

  it("declare dormantWhen at the values an untouched edit writes", () => {
    const derived = derivedPatch(defaultParams());
    for (const colour of COLOURS) {
      const s = colourStage(colour);
      expect(s.dormantWhen).toEqual({ draws: 0 });
      expect(derived[drawsKey(colour)]).toBe(s.dormantWhen?.draws);
      expect(s.uniforms.find((u) => u.key === "draws")?.default).toBe(s.dormantWhen?.draws);
    }
    expect(paramsStage().dormantWhen).toEqual({ on: 0 });
    expect(editPatch(defaultParams())[KEY.on]).toBe(paramsStage().dormantWhen?.on);
  });

  it("each denoise their own camera channel", () => {
    expect(COLOUR_STAGE_IDS).toHaveLength(3);
    for (const colour of COLOURS) {
      const row = `vec3(${CAMERA_FROM_WORKING[colour].map(glslLiteral).join(", ")})`;
      const column = `vec3(${WORKING_FROM_CAMERA.map((r) => glslLiteral(r[colour])).join(", ")})`;
      expect(passGlsl(colour)).toContain(row);
      expect(inlineGlsl(colour)).toContain(row);
      expect(inlineGlsl(colour)).toContain(column);
    }
    expect(new Set(COLOURS.map(passGlsl)).size).toBe(3);
  });

  it("take their params stage id from the edit keys' stage", () => {
    expect(PARAMS_STAGE_ID).toBe(`${manifest.id}.params`);
  });
});

describe("cost", () => {
  it("reads at most ten texels per draw, five draws a chain", () => {
    for (const colour of COLOURS) {
      const pass = colourStage(colour).passes![0];
      expect(passFetches(pass)).toBeLessThanOrEqual(10);
      expect(DRAWS).toBe(BANDS);
    }
  });
});

describe("glslLiteral", () => {
  it("always prints a decimal point", () => {
    for (const v of [1, -10000, 0.0515, 1e-12, 3e21]) {
      expect(glslLiteral(v)).toMatch(/^-?\d+\.\d*(e-?\d+)?$/);
      expect(Number(glslLiteral(v))).toBeCloseTo(v, 9);
    }
  });

  it("leaves no bare integer float constant in the GLSL", () => {
    for (const colour of COLOURS) {
      const src = colourStage(colour).passes![0].helpers! + passGlsl(colour) + inlineGlsl(colour);
      expect(src).not.toMatch(/float\s+\w+\s*=\s*-?\d+\s*;/);
    }
  });
});
