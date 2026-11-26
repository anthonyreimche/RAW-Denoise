// The noise graph follows the theme through the host's theme store, and its
// canvas carries the explanation as a tooltip.

import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultCurves } from "../src/model";
import { Graph } from "../src/Graph";
import { initRuntime, React } from "../src/rt";
import { fakeApi, type Rig } from "./support/fake-api";

let rig: Rig;

beforeEach(() => {
  rig = fakeApi();
  initRuntime(rig.api);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(new Proxy({}, { get: () => () => undefined }) as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const mount = () => render(<Graph curves={defaultCurves()} selected={0} onChange={() => undefined} onCommit={() => undefined} />);

describe("Graph theme", () => {
  it("redraws when the active theme changes", () => {
    mount();
    const read = vi.spyOn(window, "getComputedStyle");
    act(() => rig.theme.setState({ activeId: "ivory" }));
    expect(read).toHaveBeenCalled();
  });

  it("does not watch the document's attributes", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    mount();
    expect(observe).not.toHaveBeenCalled();
  });

  it("paints its surface from the ui tokens", () => {
    const { container } = mount();
    expect(container.querySelector("canvas")?.style.background).toContain("--token-surface-0");
  });
});
