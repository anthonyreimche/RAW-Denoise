// The noise graph draws in the theme's resolved colours and font, redraws when
// they change, carries the explanation as a tooltip, and is dimmed and deaf to
// gestures while disabled.

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultCurves } from "../src/model";
import { Graph } from "../src/Graph";
import { initRuntime, React } from "../src/rt";
import { fakeApi, RESOLVED_TOKENS, type Rig } from "./support/fake-api";

let rig: Rig;
/** Every colour and font the graph set on its canvas, in order. */
let painted: string[];

beforeEach(() => {
  rig = fakeApi();
  initRuntime(rig.api);
  painted = [];
  const ctx = new Proxy(
    {},
    {
      get: () => () => undefined,
      set: (_target, key, value) => {
        if (key === "strokeStyle" || key === "fillStyle" || key === "font") painted.push(String(value));
        return true;
      },
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as CanvasRenderingContext2D);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const mount = (props: { disabled?: boolean; onChange?: () => void; onCommit?: () => void; title?: string } = {}) =>
  render(
    <Graph
      curves={defaultCurves()}
      selected={0}
      onChange={props.onChange ?? (() => undefined)}
      onCommit={props.onCommit ?? (() => undefined)}
      title={props.title}
      disabled={props.disabled}
    />,
  );

describe("Graph theme", () => {
  it("draws its chrome in the theme's text colour", () => {
    mount();
    expect(painted).toContain(RESOLVED_TOKENS.textPrimary);
  });

  it("sets its labels in the interface's font", () => {
    mount();
    expect(painted.some((v) => v.endsWith(RESOLVED_TOKENS.fontFamily))).toBe(true);
  });

  it("redraws in the new colours when the theme changes", () => {
    mount();
    painted = [];
    act(() => rig.resolved.setState({ textPrimary: "rgb(1, 2, 3)" }));
    expect(painted).toContain("rgb(1, 2, 3)");
  });

  it("draws the R, G and B curves in their own colours on a dark surface", () => {
    mount();
    expect(painted).toEqual(expect.arrayContaining(["rgb(179,26,26)", "rgb(26,179,26)", "rgb(26,26,179)"]));
  });

  it("darkens the R, G and B curves on a light surface", () => {
    rig.resolved.setState({ surface0: "rgb(236, 236, 236)" });
    mount();
    expect(painted).toEqual(expect.arrayContaining(["rgb(107,15,15)", "rgb(15,107,15)", "rgb(15,15,107)"]));
    expect(painted).not.toContain("rgb(179,26,26)");
  });

  it("doesn't read the canvas's computed style", () => {
    const read = vi.spyOn(window, "getComputedStyle");
    mount();
    expect(read).not.toHaveBeenCalled();
  });

  it("does not watch the document's attributes", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    mount();
    expect(observe).not.toHaveBeenCalled();
  });

  it("takes its cursor from the cursor theme", () => {
    const view = mount();
    expect(view.container.querySelector("canvas")?.style.cursor).toBe("cell");
  });

  it("paints its surface from the ui tokens", () => {
    const { container } = mount();
    expect(container.querySelector("canvas")?.style.background).toContain("--token-surface-0");
  });
});

describe("Graph disabled", () => {
  it("dims and drops its tooltip and crosshair", () => {
    const { container } = mount({ disabled: true, title: "How to" });
    const canvas = container.querySelector("canvas");
    expect(canvas?.getAttribute("aria-disabled")).toBe("true");
    expect(canvas?.style.opacity).toBe("0.45");
    expect(canvas?.getAttribute("title")).toBeNull();
    expect(canvas?.style.cursor).toBe("default");
  });

  it("ignores presses, drags and double-clicks", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const { container } = mount({ disabled: true, onChange, onCommit });
    const canvas = container.querySelector("canvas");
    if (!canvas) throw new Error("no canvas");
    fireEvent.pointerDown(canvas, { button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(canvas, { clientX: 50, clientY: 10 });
    fireEvent.pointerUp(canvas);
    fireEvent.doubleClick(canvas);
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("leaves the wheel to scroll the dock", () => {
    const { container } = mount({ disabled: true });
    const canvas = container.querySelector("canvas");
    if (!canvas) throw new Error("no canvas");
    const wheel = new WheelEvent("wheel", { deltaY: 100, cancelable: true });
    canvas.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);
  });
});
