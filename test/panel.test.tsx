// The panel writes the edit and its mirrors together and commits once per
// gesture; a rendered file gets the RAW-only note and inert controls.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { defaultCurves } from "../src/model";
import { HINT, RAW_ONLY, RawDenoisePanel } from "../src/Panel";
import { KEY, deriveAll, drawsKey, readParams, sensorKey, thresholdsKey } from "../src/params";
import { React } from "../src/rt";
import { FUJI_XTRANS, fakeApi, type FakePhoto } from "./support/fake-api";

function setup(params: Record<string, unknown> = {}, photo?: FakePhoto) {
  const rig = fakeApi(params, photo);
  activate(rig.api);
  const view = render(<RawDenoisePanel />);
  return { rig, view, threshold: () => rig.sliders(view.container)[0] };
}

afterEach(() => {
  cleanup();
  deactivate();
});

describe("RawDenoisePanel", () => {
  it("shows darktable's defaults on an untouched RAW", () => {
    const { threshold } = setup();
    expect(threshold()).toMatchObject({ label: "Noise threshold", value: 0.01, min: 0, max: 0.1, step: 0.001, defaultValue: 0.01 });
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    expect(screen.queryByText(RAW_ONLY)).toBeNull();
  });

  it("turns on as one undo step with the mirrors written", () => {
    const { rig } = setup();
    fireEvent.click(screen.getByRole("switch"));
    expect(rig.params()[KEY.on]).toBe(1);
    expect(rig.params()[drawsKey(0)]).toBe(5);
    expect(rig.params()[sensorKey(0)]).toBeUndefined();
    expect(rig.commits).toEqual(["RAW denoise on"]);
  });

  it("steps an X-Trans photo's levels on darktable's full planes", () => {
    const { rig } = setup({}, FUJI_XTRANS);
    fireEvent.click(screen.getByRole("switch"));
    for (const colour of [0, 1, 2] as const) expect(rig.params()[sensorKey(colour)]).toBe(1);
  });

  it("writes the threshold live and commits when the drag ends", () => {
    const { rig, threshold } = setup(deriveAll({ on: true, threshold: 0.01, curves: defaultCurves() }));
    act(() => threshold().onChange(0.03));
    expect(readParams(rig.params()).threshold).toBe(0.03);
    expect((rig.params()[thresholdsKey(1)] as number[])[0]).toBeCloseTo(0.8002 * 0.03, 6);
    expect(rig.commits).toEqual([]);
    act(() => threshold().onCommit?.());
    expect(rig.commits).toEqual(["RAW denoise threshold"]);
  });

  it("keeps a typed threshold inside darktable's 0..1", () => {
    const { rig, threshold } = setup();
    act(() => threshold().onChange(4));
    expect(readParams(rig.params()).threshold).toBe(1);
  });

  it("offers the all, R, G and B curves and remembers the choice", () => {
    const { rig } = setup();
    const tabs = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs).toEqual(["all", "R", "G", "B"]);
    fireEvent.click(screen.getByRole("tab", { name: "G" }));
    expect(rig.settings.get("curveTab")).toBe(2);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Noise curve, G");
  });

  it("resets the selected curve on a double-click of the graph", () => {
    const curves = defaultCurves();
    curves[0] = [0.1, 0.2, 0.3, 0.4, 0.9];
    curves[1] = [0.9, 0.9, 0.9, 0.9, 0.9];
    const { rig } = setup(deriveAll({ on: true, threshold: 0.01, curves }));
    fireEvent.doubleClick(screen.getByRole("img"));
    const after = readParams(rig.params()).curves;
    expect(after[0]).toEqual([0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(after[1]).toEqual(curves[1]);
    expect(rig.commits).toEqual(["RAW denoise curve"]);
  });

  it("notes that a rendered file isn't denoised and leaves its controls inert", () => {
    setup({}, { mimeType: "image/jpeg" });
    expect(screen.getByText(RAW_ONLY)).toBeTruthy();
    expect(screen.getByTestId("raw-denoise-controls").style.pointerEvents).toBe("none");
  });
});

describe("RawDenoisePanel explanations", () => {
  it("puts the graph's how-to in its tooltip, not in the panel's text", () => {
    const { view } = setup();
    expect(screen.queryByText(HINT)).toBeNull();
    expect(view.container.querySelector("canvas")?.getAttribute("title")).toBe(HINT);
  });
});
