// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// The Develop panel, darktable's controls: the enable toggle, the curve tabs
// (All, R, G, B), the graph and the noise threshold. Every change writes the
// edit and its mirrors together; a drag commits when it ends. A rendered file
// gets disabled controls and a tooltip saying why: this works on sensor data.

import { CURVES, DEFAULT_THRESHOLD, type Curves } from "./model";
import { deriveAll, readParams, snapThreshold, THRESHOLD, type Params } from "./params";
import { usePhotoKind } from "./photo";
import { React, api } from "./rt";
import { Graph } from "./Graph";

export const RAW_ONLY = "RAW denoise works on RAW photos only.";
export const HINT =
  "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.";

const TAB_SETTING = "curveTab";
const TABS = CURVES.map((name, index) => ({ value: String(index), label: name === "all" ? "All" : name }));

export function RawDenoisePanel() {
  const { Slider } = api.components;
  const { Toggle, SegmentedControl, Stack } = api.ui;
  const scope = api.develop.useParamScope();
  const { isRaw, capture } = usePhotoKind(api);
  const [tab, setTab] = React.useState(() => api.settings.get(TAB_SETTING, 0));
  const p = readParams(scope.getParams());

  const write = (next: Params) => scope.setParams(deriveAll(next, capture));
  const current = () => readParams(scope.getParams());

  return (
    <Stack gap={6} style={{ padding: 12 }}>
      {/* The tooltip sits on a wrapper, since a disabled control can swallow its own. */}
      <div data-testid="raw-denoise-controls" title={isRaw ? undefined : RAW_ONLY}>
        <Stack gap={6}>
          <Toggle
            checked={p.on}
            disabled={!isRaw}
            label="RAW denoise"
            onChange={(on) => {
              write({ ...current(), on });
              scope.commit(on ? "RAW denoise on" : "RAW denoise off");
            }}
          />
          <SegmentedControl
            size="sm"
            disabled={!isRaw}
            value={String(tab)}
            options={TABS}
            onChange={(v) => {
              setTab(Number(v));
              api.settings.set(TAB_SETTING, Number(v));
            }}
          />
          <Graph
            curves={p.curves}
            selected={tab}
            onChange={(curves: Curves) => write({ ...current(), curves })}
            onCommit={() => scope.commit("RAW denoise curve")}
            title={HINT}
            disabled={!isRaw}
          />
          <Slider
            label="Noise threshold"
            value={snapThreshold(p.threshold)}
            min={THRESHOLD.min}
            max={THRESHOLD.sliderMax}
            step={THRESHOLD.step}
            defaultValue={DEFAULT_THRESHOLD}
            disabled={!isRaw}
            onChange={(v) => write({ ...current(), threshold: Math.min(THRESHOLD.max, Math.max(THRESHOLD.min, v)) })}
            onCommit={() => scope.commit("RAW denoise threshold")}
          />
        </Stack>
      </div>
    </Stack>
  );
}
