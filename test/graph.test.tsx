// The noise graph is core's band curve editor: four curves over darktable's
// five nodes, its Gaussian pull (which core's own tests pin to darktable's
// get_params, as 1.1 ran it), the curve through the nodes as darktable draws
// it, and every gesture's values stored exactly as the hand-drawn graph of 1.1
// stored them.

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { CURVES, NEUTRAL, NODE_X, RADIUS, defaultCurves, graphCurve, type Curves } from "../src/model";
import { HINT, RawDenoisePanel } from "../src/Panel";
import { deriveAll, readParams } from "../src/params";
import { React } from "../src/rt";
import type { BandCurveEditorProps } from "../src/safelight";
import { RESOLVED_TOKENS, fakeApi, type FakePhoto } from "./support/fake-api";

function setup(params: Record<string, unknown> = {}, photo?: FakePhoto) {
  const rig = fakeApi(params, photo);
  activate(rig.api);
  render(<RawDenoisePanel />);
  const editor = (): BandCurveEditorProps => {
    const props = rig.bandEditor();
    if (!props) throw new Error("no band curve editor");
    return props;
  };
  return { rig, editor };
}

afterEach(() => {
  cleanup();
  deactivate();
});

const CURVES_EDITED: Curves = [
  [0.1, 0.2, 0.3, 0.4, 0.9],
  [0.9, 0.9, 0.9, 0.9, 0.9],
  [0.5, 0.6, 0.5, 0.4, 0.5],
  [0.3, 0.3, 0.3, 0.3, 0.3],
];
const STATE = { on: true, threshold: 0.02, curves: CURVES_EDITED };

describe("Noise graph", () => {
  it("draws the four curves over darktable's nodes, the selected one active", () => {
    const { editor } = setup(deriveAll(STATE));
    const e = editor();
    expect(e.positions).toEqual(NODE_X);
    expect(e.curves.map((c) => c.values)).toEqual(CURVES_EDITED);
    expect(e.curves.map((c) => c.baseline)).toEqual(CURVES.map(() => NEUTRAL));
    expect(e.active).toBe(0);
    expect(e.range ?? [0, 1]).toEqual([0, 1]);
    expect(e.label).toBe("Noise curve, all channels");
  });

  it("pulls with core's Gaussian, the weight darktable's get_params uses", () => {
    const e = setup().editor();
    expect(e.pull === undefined || (e.pull.kind === "toward" && e.pull.weight === undefined)).toBe(true);
  });

  it("draws and picks from darktable's curve through the nodes", () => {
    const e = setup(deriveAll(STATE)).editor();
    for (const c of e.curves) {
      for (let i = 0; i <= 20; i++) expect(c.evaluate?.(i / 20, c.values)).toBe(graphCurve(c.values, i / 20));
    }
  });

  it("starts the reach at darktable's 1/(2·bands) and lets the wheel scale it inside its bounds", () => {
    const { editor } = setup();
    expect(editor().radius).toBeCloseTo(0.1, 12);
    expect(editor().radiusBounds?.[0]).toBeCloseTo(0.04, 12);
    expect(editor().radiusBounds?.[1]).toBe(1);
    expect(editor().radiusBounds).toEqual([RADIUS.min, RADIUS.max]);
    act(() => editor().onRadiusChange?.(0.3));
    expect(editor().radius).toBe(0.3);
  });

  it("stores a drag's values on the curve it edits, the others and the threshold as they were", () => {
    const { rig, editor } = setup(deriveAll(STATE));
    const pulled = [0.4, 0.55, 0.7, 0.55, 0.4];
    act(() => editor().onChange(pulled, 2));
    const expected = CURVES_EDITED.map((row, i) => (i === 2 ? pulled : row));
    expect(rig.params()).toEqual(deriveAll({ ...STATE, curves: expected }));
    expect(rig.commits).toEqual([]);
    act(() => editor().onCommit("pull", 2));
    expect(rig.commits).toEqual(["RAW denoise curve"]);
  });

  it("resets only the curve the double-click was on", () => {
    const { rig, editor } = setup(deriveAll(STATE));
    act(() => editor().onReset?.(1));
    const after = readParams(rig.params()).curves;
    expect(after[1]).toEqual([NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
    expect(after[0]).toEqual(CURVES_EDITED[0]);
    expect(rig.commits).toEqual(["RAW denoise curve"]);
  });

  it("names the plot's edges as darktable does", () => {
    expect(setup().editor().labels).toEqual({ left: "coarse", right: "fine", top: "smooth", bottom: "noisy" });
  });

  it("draws R, G and B in the theme's red, green and blue, and All in the curve colour", () => {
    const e = setup().editor();
    expect(e.curves.map((c) => c.color)).toEqual([undefined, RESOLVED_TOKENS.labelRed, RESOLVED_TOKENS.labelGreen, RESOLVED_TOKENS.labelBlue]);
  });

  it("carries the how-to as its tooltip", () => {
    expect(setup().editor().title).toBe(HINT);
  });

  it("is disabled on a rendered file", () => {
    expect(setup({}, { mimeType: "image/jpeg" }).editor().disabled).toBe(true);
    cleanup();
    deactivate();
    expect(setup().editor().disabled).toBe(false);
  });

  it("keeps darktable's neutral curves untouched until a gesture", () => {
    const { rig } = setup();
    expect(readParams(rig.params()).curves).toEqual(defaultCurves());
  });
});
