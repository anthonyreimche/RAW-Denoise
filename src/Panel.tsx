// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// The Develop panel, darktable's controls: the curve tabs (All, R, G, B), the
// graph and the noise threshold; the on/off switch is core's, in the panel
// header. The graph is core's band curve editor over darktable's five nodes:
// x runs from coarse detail (left) to fine (right), y from noisy to smooth, a
// drag pulls the selected curve toward the pointer with darktable's Gaussian
// and the wheel sets how far it reaches. Every change writes the edit and its
// mirrors together; a drag commits when it ends. A rendered file gets disabled
// controls and a switch held off with a tooltip saying why: this works on
// sensor data.

import { CURVES, DEFAULT_THRESHOLD, NEUTRAL, NODE_X, RADIUS, cloneCurves, graphCurve, type Curves } from "./model";
import { deriveAll, readParams, snapThreshold, THRESHOLD, type Params } from "./params";
import { usePhotoKind } from "./photo";
import { React, api } from "./rt";
import type { BandCurve } from "./safelight";

export const RAW_ONLY = "RAW denoise works on RAW photos only.";
export const HINT =
  "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.";

const TAB_SETTING = "curveTab";
const TABS = CURVES.map((name, index) => ({ value: String(index), label: name === "all" ? "All" : name }));
const CURVE_NAMES = CURVES.map((name) => (name === "all" ? "all channels" : name));
const EDGES = { left: "coarse", right: "fine", top: "smooth", bottom: "noisy" };
const RADIUS_BOUNDS = [RADIUS.min, RADIUS.max] as const;
const evaluate = (x: number, ys: readonly number[]) => graphCurve(ys, x);

export function RawDenoisePanel() {
  const { BandCurveEditor, Slider } = api.components;
  const { SegmentedControl, Stack } = api.ui;
  const scope = api.develop.useParamScope();
  const t = api.i18n.useT();
  const { isRaw, capture } = usePhotoKind(api);
  const [tab, setTab] = React.useState(() => api.settings.get(TAB_SETTING, 0));
  const [radius, setRadius] = React.useState<number>(RADIUS.initial);
  const tokens = api.ui.useResolvedTokens();
  const p = readParams(scope.getParams());

  const write = (next: Params) => scope.setParams(deriveAll(next, capture));
  const current = () => readParams(scope.getParams());
  const writeCurve = (values: number[], index: number) => {
    const curves: Curves = cloneCurves(current().curves);
    curves[index] = values;
    write({ ...current(), curves });
  };
  const inks = [undefined, tokens.labelRed, tokens.labelGreen, tokens.labelBlue];
  const curves: BandCurve[] = CURVES.map((_, i) => ({
    values: p.curves[i],
    label: i === 0 ? t(CURVE_NAMES[i]) : CURVE_NAMES[i],
    color: inks[i],
    baseline: NEUTRAL,
    evaluate,
  }));

  return (
    <Stack gap={6} style={{ padding: 12 }}>
      <SegmentedControl
        size="sm"
        disabled={!isRaw}
        value={String(tab)}
        options={TABS.map((o, i) => (i === 0 ? { ...o, label: t(o.label) } : o))}
        onChange={(v) => {
          setTab(Number(v));
          api.settings.set(TAB_SETTING, Number(v));
        }}
      />
      <BandCurveEditor
        label={tab === 0 ? t("Noise curve, all channels") : t("Noise curve, {channel}", { channel: CURVE_NAMES[tab] })}
        positions={NODE_X}
        curves={curves}
        active={tab}
        radius={radius}
        radiusBounds={RADIUS_BOUNDS}
        onRadiusChange={setRadius}
        labels={{ left: t(EDGES.left), right: t(EDGES.right), top: t(EDGES.top), bottom: t(EDGES.bottom) }}
        onChange={writeCurve}
        // Undo's step names are stored with the edit, so they stay English.
        onCommit={(_edit, curve) => scope.commit("RAW denoise curve", { detail: CURVE_NAMES[curve] })}
        onReset={(index) => {
          writeCurve(NODE_X.map(() => NEUTRAL), index);
          scope.commit("RAW denoise curve", { detail: CURVE_NAMES[index] });
        }}
        title={t(HINT)}
        disabled={!isRaw}
      />
      <Slider
        label={t("Noise threshold")}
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
  );
}
