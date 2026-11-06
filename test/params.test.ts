// The bag contract: an empty bag is darktable's default (off), the mirrors the
// colour stages read follow the edit, and a reset clears every key.

import { describe, expect, it } from "vitest";
import { BANDS, COLOURS, CURVES, PLAIN_CAPTURE, decodeGain, defaultCurves, levelThresholds, type Capture } from "../src/model";

const XTRANS: Capture = { sensor: "xtrans", gain: 1 };
import { DRAWS, KEY, defaultParams, deriveAll, derivedPatch, drawsKey, isRawMime, readParams, rederivePatch, resetPatch, sensorKey, thresholdsKey } from "../src/params";

describe("readParams", () => {
  it("reads an empty bag as darktable's defaults: off, 0.01, every node at 0.5", () => {
    expect(readParams({})).toEqual({ on: false, threshold: 0.01, curves: defaultCurves() });
  });

  it("round-trips an edit", () => {
    const curves = defaultCurves();
    curves[2][4] = 0.8;
    const p = { on: true, threshold: 0.05, curves };
    expect(readParams(deriveAll(p))).toEqual(p);
  });

  it("clamps out-of-range values and ignores malformed ones", () => {
    expect(readParams({ [KEY.threshold]: 3 }).threshold).toBe(1);
    expect(readParams({ [KEY.threshold]: -1 }).threshold).toBe(0);
    expect(readParams({ [KEY.threshold]: "x" }).threshold).toBe(0.01);
    expect(readParams({ [KEY.curves]: [1, 2] }).curves).toEqual(defaultCurves());
    const wild = Array.from({ length: CURVES.length * BANDS }, () => 4);
    expect(readParams({ [KEY.curves]: wild }).curves.flat().every((v) => v === 1)).toBe(true);
  });
});

describe("mirrors", () => {
  it("hand each colour stage its level thresholds and five draws while on", () => {
    const p = { on: true, threshold: 0.02, curves: defaultCurves() };
    const patch = derivedPatch(p);
    for (const colour of COLOURS) {
      expect(patch[thresholdsKey(colour)]).toEqual(levelThresholds(0.02, p.curves, colour));
      expect(patch[drawsKey(colour)]).toBe(DRAWS);
    }
  });

  it("draw nothing when off or at threshold 0, as darktable copies the input", () => {
    for (const p of [defaultParams(), { ...defaultParams(), on: true, threshold: 0 }]) {
      const patch = derivedPatch(p);
      for (const colour of COLOURS) {
        expect(patch[drawsKey(colour)]).toBe(0);
        expect(patch[thresholdsKey(colour)]).toEqual([0, 0, 0, 0, 0]);
      }
    }
  });

  it("leave an untouched bag alone", () => {
    expect(rederivePatch({})).toBeNull();
    expect(rederivePatch(deriveAll({ ...defaultParams(), on: true }))).toBeNull();
  });

  it("are repaired when a bag carries the edit without them", () => {
    const p = { on: true, threshold: 0.03, curves: defaultCurves() };
    const bag = { [KEY.on]: 1, [KEY.threshold]: 0.03 };
    expect(rederivePatch(bag)).toEqual(derivedPatch(p));
  });
});

describe("the sensor step", () => {
  const on = { on: true, threshold: 0.02, curves: defaultCurves() };

  it("is written for an X-Trans photo while it denoises, and left at the Bayer default otherwise", () => {
    for (const colour of COLOURS) {
      expect(derivedPatch(on, XTRANS)[sensorKey(colour)]).toBe(1);
      expect(derivedPatch(on, PLAIN_CAPTURE)[sensorKey(colour)]).toBeUndefined();
      expect(derivedPatch(defaultParams(), XTRANS)[sensorKey(colour)]).toBeUndefined();
    }
  });

  it("follows the photo it lands on", () => {
    const fromXTrans = deriveAll(on, XTRANS);
    const patch = rederivePatch(fromXTrans, PLAIN_CAPTURE);
    expect(patch).toEqual(Object.fromEntries(COLOURS.map((c) => [sensorKey(c), undefined])));
    expect(rederivePatch(deriveAll(on, PLAIN_CAPTURE), XTRANS)).toEqual(Object.fromEntries(COLOURS.map((c) => [sensorKey(c), 1])));
    expect(rederivePatch({}, XTRANS)).toBeNull();
  });
});

describe("the decode gain", () => {
  it("is 2^−bias for Fujifilm's DR modes and 1 without a bias", () => {
    expect(decodeGain(-0.72)).toBeCloseTo(2 ** 0.72, 12);
    expect(decodeGain(undefined)).toBe(1);
    expect(decodeGain(Number.NaN)).toBe(1);
  });

  it("scales the thresholds by its square root", () => {
    const on = { on: true, threshold: 0.02, curves: defaultCurves() };
    const plain = derivedPatch(on)[thresholdsKey(1)] as number[];
    const pushed = derivedPatch(on, { sensor: "xtrans", gain: 4 })[thresholdsKey(1)] as number[];
    pushed.forEach((t, i) => expect(t).toBeCloseTo(2 * plain[i], 12));
  });
});

describe("reset", () => {
  it("clears every key the extension writes", () => {
    const written = Object.keys(deriveAll({ ...defaultParams(), on: true }));
    const patch = resetPatch();
    expect(Object.keys(patch).sort()).toEqual(written.sort());
    expect(Object.values(patch).every((v) => v === undefined)).toBe(true);
  });
});

describe("isRawMime", () => {
  it("takes Safelight's RAW mime types only", () => {
    expect(isRawMime("image/x-nikon-nef")).toBe(true);
    expect(isRawMime("image/jpeg")).toBe(false);
    expect(isRawMime("image/tiff")).toBe(false);
    expect(isRawMime(undefined)).toBe(false);
  });
});
