// What activate() registers, and what deactivate() takes back.

import { cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { activate, deactivate, PANEL_ID } from "../src/index";
import { React } from "../src/rt";
import { RAW_ONLY, RawDenoisePanel } from "../src/Panel";
import { KEY, STAGE_IDS, drawsKey, sensorKey, thresholdsKey } from "../src/params";
import { FUJI_XTRANS, fakeApi } from "./support/fake-api";

describe("activate", () => {
  it("registers the four stages and the Develop panel", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.stages.map((s) => s.id)).toEqual([...STAGE_IDS]);
    expect(rig.panels).toHaveLength(1);
    expect(rig.panels[0]).toMatchObject({ id: PANEL_ID, title: "RAW Denoise", component: RawDenoisePanel, defaultDock: { module: "develop", direction: "right" } });
    deactivate();
  });

  it("declares the panel's switch on the on param, held off on a rendered file", () => {
    const rendered = fakeApi({}, { mimeType: "image/jpeg" });
    activate(rendered.api);
    const panelSwitch = rendered.panels[0].switch;
    expect(panelSwitch?.param).toBe(KEY.on);
    const reason = () => {
      let seen: string | undefined;
      const Probe = () => {
        seen = panelSwitch?.useDisabled?.();
        return null;
      };
      render(<Probe />);
      cleanup();
      return seen;
    };
    expect(reason()).toBe(RAW_ONLY);
    deactivate();
    const raw = fakeApi();
    activate(raw.api);
    expect(raw.panels[0].switch?.param).toBe(KEY.on);
    const Probe = () => {
      expect(raw.panels[0].switch?.useDisabled?.()).toBeUndefined();
      return null;
    };
    render(<Probe />);
    cleanup();
    deactivate();
  });

  it("leaves an untouched photo's bag empty", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.params()).toEqual({});
    deactivate();
  });

  it("repairs the mirrors of a bag that arrives with the edit alone", () => {
    const rig = fakeApi();
    activate(rig.api);
    rig.develop.getState().setDynParams({ [KEY.on]: 1, [KEY.threshold]: 0.02 });
    expect(rig.params()[drawsKey(1)]).toBe(5);
    deactivate();
  });

  it("rescales the thresholds when the open photo's decode gain is learned", () => {
    const rig = fakeApi({}, FUJI_XTRANS);
    activate(rig.api);
    rig.develop.getState().setDynParams({ [KEY.on]: 1, [KEY.threshold]: 0.02 });
    const before = (rig.params()[thresholdsKey(1)] as number[])[0];
    rig.catalog.setState({ photos: [{ id: "p1", ...FUJI_XTRANS, exif: { ...FUJI_XTRANS.exif, rawExposureBias: -2 } }] });
    expect((rig.params()[thresholdsKey(1)] as number[])[0]).toBeCloseTo(2 * before, 9);
    expect(rig.params()[sensorKey(1)]).toBe(1);
    deactivate();
  });

  it("drops its stages and stops listening on deactivate", () => {
    const rig = fakeApi();
    activate(rig.api);
    deactivate();
    expect(rig.unregistered).toEqual([...STAGE_IDS]);
    rig.develop.getState().setDynParams({ [KEY.on]: 1 });
    expect(rig.params()[drawsKey(0)]).toBeUndefined();
  });

  it("resets to darktable's defaults as one undo step", () => {
    const rig = fakeApi();
    activate(rig.api);
    rig.develop.getState().setDynParams({ [KEY.on]: 1, [KEY.threshold]: 0.02 });
    rig.panels[0].onReset?.();
    expect(rig.params()).toEqual({});
    expect(rig.commits).toEqual(["RAW denoise reset"]);
    deactivate();
  });
});
