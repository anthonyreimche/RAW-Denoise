// The model against the transcription of darktable's C (dt-reference.ts): the
// level thresholds are compute_channel_noise's, denoising a full-size channel
// with doubled steps gives each colour's sensels exactly what wavelet_denoise
// gives them on the mosaic, and denoising a working-space image does it in
// camera RGB, as darktable's mosaic is.

import { describe, expect, it } from "vitest";
import {
  BANDS,
  CAMERA_FROM_WORKING,
  COLOURS,
  WORKING_FROM_CAMERA,
  NEUTRAL,
  NODE_X,
  NOISE_ALL,
  RADIUS,
  baseline,
  defaultCurves,
  denoiseImage,
  denoisePlane,
  graphCurve,
  levelFade,
  levelStep,
  levelThresholds,
  lift,
  lower,
  nodeForce,
  pull,
  removal,
  sensorOf,
  unbaseline,
  wheelRadius,
  type Curves,
} from "../src/model";
import { computeChannelNoise, dwtDenoise, force, rawdenoise, rggb } from "./dt-reference";
import { channel, noisyScene, rng } from "./scene";

const FULL_STEPS = [2, 4, 8, 16, 32];

function randomCurves(seed: number): Curves {
  const r = rng(seed);
  return defaultCurves().map((row) => row.map(() => r()));
}

describe("level thresholds", () => {
  it("are compute_channel_noise's for every colour, threshold and curve", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const curves = randomCurves(seed);
      const threshold = rng(seed + 100)() * 0.2;
      const data = { threshold, force: force({ threshold, y: curves }) };
      for (const colour of COLOURS) {
        expect(levelThresholds(threshold, curves, colour)).toEqual(computeChannelNoise(colour, data));
      }
    }
  });

  it("are noise_all times the threshold with every node at 0.5", () => {
    const t = levelThresholds(0.01, defaultCurves(), 1);
    t.forEach((v, i) => expect(v).toBeCloseTo(NOISE_ALL[i] * 0.01, 9));
  });

  it("read the graph's right end for the finest level", () => {
    const curves = defaultCurves();
    curves[2][BANDS - 1] = 0;
    const t = levelThresholds(0.01, curves, 1);
    expect(t[0]).toBe(0);
    expect(t.slice(1).every((v) => v > 0)).toBe(true);
  });

  it("go through darktable's 16-bit curve table", () => {
    expect(nodeForce(NEUTRAL)).toBe(0.5);
    expect(nodeForce(1)).toBe(65535 / 65536);
    expect(nodeForce(0)).toBe(0);
  });
});

describe("denoising a full-size channel with doubled steps", () => {
  const W = 300;
  const H = 260;
  const scene = noisyScene(W, H, 0.05);

  // Sensels are never negative where darktable reads them: it clamps at 0
  // before the square root, and the model keeps a negative's sign instead.
  for (const [w, h] of [
    [W, H],
    [W + 1, H - 1],
  ]) {
    const positive = noisyScene(w, h, 0.05, 7, true);
    const mosaic = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mosaic[y * w + x] = positive.data[(y * w + x) * 3 + rggb(y, x)];

    for (const [name, threshold, curves] of [
      ["neutral curves", 0.02, defaultCurves()],
      ["shaped curves", 0.05, randomCurves(3)],
      ["a strong threshold", 0.3, defaultCurves()],
    ] as const) {
      it(`matches darktable's mosaic result at every sensel, borders included: ${w}×${h}, ${name}`, () => {
        const dt = rawdenoise(mosaic, w, h, { threshold, y: curves.map((r) => [...r]) });
        let worst = 0;
        let changed = 0;
        for (const colour of COLOURS) {
          const ours = denoisePlane(channel(positive, colour), levelThresholds(threshold, curves as Curves, colour), FULL_STEPS);
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              if (rggb(y, x) !== colour) continue;
              const o = y * w + x;
              worst = Math.max(worst, Math.abs(ours.data[o] - dt[o]));
              if (Math.abs(dt[o] - mosaic[o]) > 1e-3) changed++;
            }
          }
        }
        expect(changed).toBeGreaterThan(5000);
        expect(worst).toBeLessThan(2e-6);
      });
    }
  }

  it("keeps a negative channel's sign where darktable would clamp it to 0", () => {
    const plane = { width: 64, height: 64, data: new Float64Array(64 * 64).fill(-0.04) };
    const out = denoisePlane(plane, levelThresholds(0.05, defaultCurves(), 1), FULL_STEPS);
    out.data.forEach((v) => expect(v).toBeCloseTo(-0.04, 12));
  });

  it("changes nothing at threshold 0", () => {
    const plane = channel(scene, 1);
    const out = denoisePlane(plane, [0, 0, 0, 0, 0], FULL_STEPS);
    out.data.forEach((v, i) => expect(v).toBeCloseTo(plane.data[i], 12));
  });

  it("removes noise from the flat field and keeps the disc's edge", () => {
    const clean = noisyScene(W, H, 0);
    const plane = channel(scene, 1);
    const out = denoisePlane(plane, levelThresholds(0.05, defaultCurves(), 1), FULL_STEPS);
    const rms = (img: Float64Array) => {
      let s = 0;
      let n = 0;
      for (let y = 40; y < 120; y++)
        for (let x = 20; x < 120; x++) {
          s += (img[y * W + x] - clean.data[(y * W + x) * 3 + 1]) ** 2;
          n++;
        }
      return Math.sqrt(s / n);
    };
    expect(rms(out.data)).toBeLessThan(0.5 * rms(plane.data));
    const edgeRow = Math.round(H * 0.4) * W;
    const inside = Math.round(W * 0.7) + edgeRow;
    const outside = Math.round(W * 0.7 - H * 0.18) - 12 + edgeRow;
    expect(out.data[inside] - out.data[outside]).toBeGreaterThan(0.25);
  });
});

describe("the camera matrix", () => {
  it("keeps grey grey both ways and inverts exactly", () => {
    for (const m of [WORKING_FROM_CAMERA, CAMERA_FROM_WORKING]) {
      for (const row of m) expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const v = [0, 1, 2].reduce((a, k) => a + WORKING_FROM_CAMERA[i][k] * CAMERA_FROM_WORKING[k][j], 0);
        expect(v).toBeCloseTo(i === j ? 1 : 0, 9);
      }
    }
  });
});

describe("denoising a working-space image", () => {
  const W = 300;
  const H = 260;
  const camera = noisyScene(W, H, 0.05, 9, true);
  const toWorking = (rgb: Float64Array, m: readonly (readonly number[])[]) => {
    const out = new Float64Array(rgb.length);
    for (let i = 0; i < rgb.length; i += 3) {
      for (let r = 0; r < 3; r++) out[i + r] = m[r][0] * rgb[i] + m[r][1] * rgb[i + 1] + m[r][2] * rgb[i + 2];
    }
    return out;
  };
  const working = { width: W, height: H, data: toWorking(camera.data, WORKING_FROM_CAMERA) };

  it("gives every sensel darktable's result on the camera mosaic", () => {
    const threshold = 0.05;
    const curves = randomCurves(4);
    const mosaic = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mosaic[y * W + x] = camera.data[(y * W + x) * 3 + rggb(y, x)];
    const dt = rawdenoise(mosaic, W, H, { threshold, y: curves.map((r) => [...r]) });
    const thresholds = COLOURS.map((c) => levelThresholds(threshold, curves, c));
    const ours = toWorking(denoiseImage(working, thresholds, FULL_STEPS).data, CAMERA_FROM_WORKING);
    let worst = 0;
    let changed = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const o = y * W + x;
        worst = Math.max(worst, Math.abs(ours[o * 3 + rggb(y, x)] - dt[o]));
        if (Math.abs(dt[o] - mosaic[o]) > 1e-3) changed++;
      }
    }
    expect(changed).toBeGreaterThan(5000);
    expect(worst).toBeLessThan(5e-6);
  });

  it("changes nothing at threshold 0", () => {
    const out = denoiseImage(working, COLOURS.map(() => [0, 0, 0, 0, 0]), FULL_STEPS);
    out.data.forEach((v, i) => expect(v).toBeCloseTo(working.data[i], 9));
  });
});

describe("an X-Trans channel", () => {
  it("is denoised with darktable's full-plane steps and edge mirroring", () => {
    const plane = channel(noisyScene(200, 150, 0.05, 5, true), 1);
    const lifted = plane.data.map(Math.sqrt);
    const t = levelThresholds(0.05, defaultCurves(), 1);
    const dt = Float32Array.from(lifted);
    dwtDenoise(dt, 200, 150, BANDS, t);
    const steps = [0, 1, 2, 3, 4].map((l) => levelStep(l, 200, 200, 1));
    expect(steps).toEqual([1, 2, 4, 8, 16]);
    const r = removal({ ...plane, data: lifted }, t, steps, undefined, false);
    let worst = 0;
    lifted.forEach((v, i) => (worst = Math.max(worst, Math.abs(v - r.data[i] - dt[i]))));
    expect(worst).toBeLessThan(2e-6);
  });
});

describe("sensorOf", () => {
  it("finds Fujifilm's X-Trans bodies", () => {
    for (const model of ["X-T3", "X-T30 II", "X-T10", "X-Pro2", "X-E2", "X100S", "X100V", "X100VI", "X-H2S", "X-S10", "X-M1", "XQ2", "X20", "X30", "X70"]) {
      expect(sensorOf("FUJIFILM", model), model).toBe("xtrans");
    }
  });

  it("keeps Bayer for every other camera, Fujifilm's Bayer bodies included", () => {
    for (const [make, model] of [
      ["FUJIFILM", "X-A2"],
      ["FUJIFILM", "X-T100"],
      ["FUJIFILM", "X-T200"],
      ["FUJIFILM", "XF10"],
      ["FUJIFILM", "FinePix X100"],
      ["FUJIFILM", "GFX 100S"],
      ["FUJIFILM", "X10"],
      ["NIKON CORPORATION", "NIKON Z 6_2"],
      ["SONY", "ILCE-7M4"],
      [undefined, undefined],
    ]) {
      expect(sensorOf(make, model), String(model)).toBe("bayer");
    }
  });
});

describe("removal", () => {
  it("keeps the sum of what each level takes out within that level's threshold", () => {
    const plane = channel(noisyScene(64, 64, 0.2), 0);
    const t = [0.01, 0.02, 0.005, 0.001, 0.002];
    const r = removal({ ...plane, data: plane.data.map(lift) }, t, FULL_STEPS);
    const bound = t.reduce((a, b) => a + b, 0);
    r.data.forEach((v) => expect(Math.abs(v)).toBeLessThanOrEqual(bound + 1e-12));
  });

  it("scales a level's removal by its fade", () => {
    const plane = channel(noisyScene(64, 64, 0.2), 0);
    const lifted = { ...plane, data: plane.data.map(lift) };
    const t = [0.02, 0, 0, 0, 0];
    const full = removal(lifted, t, FULL_STEPS);
    const half = removal(lifted, t, FULL_STEPS, [0.5, 1, 1, 1, 1]);
    half.data.forEach((v, i) => expect(v).toBeCloseTo(full.data[i] / 2, 12));
  });
});

describe("scale", () => {
  it("steps darktable's levels in full-size pixels", () => {
    expect([0, 1, 2, 3, 4].map((l) => levelStep(l, 6000, 6000))).toEqual(FULL_STEPS);
    expect([0, 1, 2, 3, 4].map((l) => levelStep(l, 3000, 6000))).toEqual([1, 2, 4, 8, 16]);
    expect(levelStep(0, 4096, 0)).toBe(2);
  });

  it("fades a level out over the octave below a pixel", () => {
    expect(levelFade(2)).toBe(1);
    expect(levelFade(1)).toBe(1);
    expect(levelFade(Math.SQRT1_2)).toBeCloseTo(0.5, 12);
    expect(levelFade(0.5)).toBe(0);
    expect(levelFade(0.2)).toBe(0);
  });
});

describe("transform", () => {
  it("is darktable's square root for positive values and keeps a negative's sign", () => {
    expect(lift(0.25)).toBe(0.5);
    expect(lift(-0.25)).toBe(-0.5);
    for (const v of [-2, -0.3, 0, 1e-6, 0.5, 4]) expect(lower(lift(v))).toBeCloseTo(v, 12);
  });
});

describe("baseline", () => {
  it("inverts Safelight's baseline tone everywhere", () => {
    for (let i = -200; i <= 1200; i++) {
      const x = i / 1000;
      expect(unbaseline(baseline(x))).toBeCloseTo(x, 9);
    }
  });

  it("is the core's curve: 1 stays 1 and mid grey lifts", () => {
    expect(baseline(1)).toBeCloseTo(1, 12);
    expect(baseline(2)).toBeCloseTo(2, 12);
    expect(baseline(0.18)).toBeGreaterThan(0.25);
  });
});

describe("graph", () => {
  it("runs through the nodes, flat at 0.5 by default", () => {
    const ys = [0.1, 0.7, 0.3, 0.9, 0.5];
    NODE_X.forEach((x, k) => expect(graphCurve(ys, x)).toBeCloseTo(ys[k], 12));
    for (let i = 0; i <= 20; i++) expect(graphCurve(defaultCurves()[0], i / 20)).toBeCloseTo(NEUTRAL, 12);
  });

  it("stays inside 0..1", () => {
    const ys = [0, 1, 0, 1, 0];
    for (let i = 0; i <= 100; i++) {
      const v = graphCurve(ys, i / 100);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("pulls nodes with darktable's Gaussian weight", () => {
    const ys = [0.5, 0.5, 0.5, 0.5, 0.5];
    const out = pull(ys, 0.5, 1, 0.1);
    expect(out[2]).toBe(1);
    expect(out[1]).toBeCloseTo(0.5 + 0.5 * Math.exp(-6.25), 12);
    expect(out[0]).toBeCloseTo(0.5, 9);
  });

  it("scales the radius 10 % a wheel notch inside darktable's bounds", () => {
    expect(RADIUS.initial).toBeCloseTo(0.1, 12);
    expect(wheelRadius(0.1, 1)).toBeCloseTo(0.11, 12);
    expect(wheelRadius(0.1, -1)).toBeCloseTo(0.09, 12);
    expect(wheelRadius(RADIUS.min, -1)).toBe(RADIUS.min);
    expect(wheelRadius(RADIUS.max, 1)).toBe(RADIUS.max);
  });
});
