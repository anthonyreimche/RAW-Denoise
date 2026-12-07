// The panel writes the edit and its mirrors together and commits once per
// gesture; a rendered file gets the RAW-only tooltip and disabled controls.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate, deactivate } from "../src/index";
import { defaultCurves } from "../src/model";
import { HINT, RAW_ONLY, RawDenoisePanel } from "../src/Panel";
import { KEY, deriveAll, readParams, thresholdsKey } from "../src/params";
import { React } from "../src/rt";
import { fakeApi, type FakePhoto } from "./support/fake-api";

function setup(params: Record<string, unknown> = {}, photo?: FakePhoto) {
  const rig = fakeApi(params, photo);
  activate(rig.api);
  const view = render(<RawDenoisePanel />);
  return { rig, view, threshold: () => rig.sliders(view.container)[0], graph: () => rig.bandEditor() };
}

afterEach(() => {
  cleanup();
  deactivate();
});

describe("RawDenoisePanel", () => {
  it("shows darktable's defaults on a RAW that's switched on", () => {
    const { threshold } = setup({ [KEY.on]: 1 });
    expect(threshold()).toMatchObject({ label: "Noise threshold", value: 0.01, min: 0, max: 0.1, step: 0.001, defaultValue: 0.01 });
    expect(screen.queryByRole("switch")).toBeNull();
    expect(document.querySelector("h3")).toBeNull();
  });

  it("leaves every control enabled on a RAW", () => {
    const { threshold, graph } = setup({ [KEY.on]: 1 });
    for (const tab of screen.getAllByRole("tab")) expect(tab.hasAttribute("disabled")).toBe(false);
    expect(threshold().disabled).toBe(false);
    expect(graph()?.disabled).toBe(false);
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
    const { rig, threshold } = setup({ [KEY.on]: 1 });
    act(() => threshold().onChange(4));
    expect(readParams(rig.params()).threshold).toBe(1);
  });

  it("shows the threshold snapped to its step", () => {
    const { threshold, view } = setup({ [KEY.on]: 1, [KEY.threshold]: 0.01234 });
    expect(threshold().value).toBe(0.012);
    expect(view.container.textContent).toContain("Noise threshold 0.012");
  });

  // Core panels inset their content 12 px (Panel's px-3 py-3), as the
  // extensions' panels do.
  it("insets the content as the core panels do", () => {
    const { view } = setup();
    expect((view.container.firstElementChild as HTMLElement).style.padding).toBe("12px");
  });

  it("offers the All, R, G and B curves and remembers the choice", () => {
    const { rig, graph } = setup({ [KEY.on]: 1 });
    const tabs = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs).toEqual(["All", "R", "G", "B"]);
    fireEvent.click(screen.getByRole("tab", { name: "G" }));
    expect(rig.settings.get("curveTab")).toBe(2);
    expect(graph()?.label).toBe("Noise curve, G");
    expect(graph()?.active).toBe(2);
  });

  it("resets the selected curve on a double-click of the graph", () => {
    const curves = defaultCurves();
    curves[0] = [0.1, 0.2, 0.3, 0.4, 0.9];
    curves[1] = [0.9, 0.9, 0.9, 0.9, 0.9];
    const { rig, graph } = setup(deriveAll({ on: true, threshold: 0.01, curves }));
    act(() => graph()?.onReset?.(graph()?.active ?? -1));
    const after = readParams(rig.params()).curves;
    expect(after[0]).toEqual([0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(after[1]).toEqual(curves[1]);
    expect(rig.commits).toEqual(["RAW denoise curve"]);
    expect(rig.details).toEqual(["all channels"]);
  });

  it("names the curve a drag ended on", () => {
    const { rig, graph } = setup({ [KEY.on]: 1 });
    fireEvent.click(screen.getByRole("tab", { name: "G" }));
    act(() => graph()?.onCommit("pull", 2));
    expect(rig.details).toEqual(["G"]);
  });

  it("notes that a rendered file isn't denoised and disables its controls", () => {
    const { threshold, graph } = setup({ [KEY.on]: 1 }, { mimeType: "image/jpeg" });
    for (const tab of screen.getAllByRole("tab")) expect(tab.hasAttribute("disabled")).toBe(true);
    expect(threshold().disabled).toBe(true);
    expect(graph()?.disabled).toBe(true);
  });
});

describe("RawDenoisePanel explanations", () => {
  it("puts the RAW-only note in a tooltip, not in the panel's text", () => {
    setup({ [KEY.on]: 1 }, { mimeType: "image/jpeg" });
    expect(screen.queryByText(RAW_ONLY)).toBeNull();
  });

  it("puts the graph's how-to in its tooltip, not in the panel's text", () => {
    const { graph } = setup({ [KEY.on]: 1 });
    expect(screen.queryByText(HINT)).toBeNull();
    expect(graph()?.title).toBe(HINT);
  });
});
