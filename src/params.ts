// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// The param bag contract. The edit keys (on, threshold, the four curves) live on
// the params stage and are what the panel writes and presets carry. Each colour
// stage reads mirrors of them: its five level thresholds and its draw count,
// derived here and kept in step by the panel and the controller. An empty bag
// is off, as darktable's module is by default.

import { BANDS, COLOURS, CURVES, DEFAULT_THRESHOLD, PLAIN_CAPTURE, SENSOR_STEP, defaultCurves, denoises, levelThresholds, type Capture, type Colour, type Curves } from "./model";

export const EXTENSION_ID = "raw-denoise";
export const PARAMS_STAGE_ID = `${EXTENSION_ID}.params`;
/** One stage per colour channel, COLOURS order. The names differ early, so the
 *  core's four-character stage hash keeps them apart. */
export const COLOUR_STAGE_IDS = [`${EXTENSION_ID}.red`, `${EXTENSION_ID}.green`, `${EXTENSION_ID}.blue`] as const;
export const STAGE_IDS = [PARAMS_STAGE_ID, ...COLOUR_STAGE_IDS] as const;

export const KEY = {
  on: `${PARAMS_STAGE_ID}.on`,
  threshold: `${PARAMS_STAGE_ID}.threshold`,
  curves: `${PARAMS_STAGE_ID}.curves`,
} as const;

export const thresholdsKey = (colour: Colour): string => `${COLOUR_STAGE_IDS[colour]}.thresholds`;
export const drawsKey = (colour: Colour): string => `${COLOUR_STAGE_IDS[colour]}.draws`;
export const sensorKey = (colour: Colour): string => `${COLOUR_STAGE_IDS[colour]}.sensor`;

/** The slider covers darktable's soft range; typing reaches its hard maximum. */
export const THRESHOLD = { min: 0, max: 1, sliderMax: 0.1, step: 0.001 } as const;

/** The slider prints its value raw, so the panel shows the threshold on its
 *  step; toFixed drops float artifacts such as 0.012000000000000002. */
export const snapThreshold = (v: number): number => Number((Math.round(v / THRESHOLD.step) * THRESHOLD.step).toFixed(3));

/** One draw per wavelet level. */
export const DRAWS = BANDS;

export interface Params {
  on: boolean;
  threshold: number;
  curves: Curves;
}

export type Bag = Readonly<Record<string, unknown>>;
/** undefined clears a key, so the stage's uniform default applies again. */
export type Patch = Record<string, unknown>;

export function defaultParams(): Params {
  return { on: false, threshold: DEFAULT_THRESHOLD, curves: defaultCurves() };
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function readCurves(v: unknown): Curves {
  const curves = defaultCurves();
  if (!Array.isArray(v) || v.length !== CURVES.length * BANDS) return curves;
  return curves.map((row, c) =>
    row.map((fallback, k) => {
      const y = v[c * BANDS + k];
      return finite(y) ? Math.min(1, Math.max(0, y)) : fallback;
    }),
  );
}

export function readParams(bag: Bag): Params {
  const d = defaultParams();
  const on = bag[KEY.on];
  const t = bag[KEY.threshold];
  return {
    on: finite(on) ? on > 0.5 : d.on,
    threshold: finite(t) ? Math.min(THRESHOLD.max, Math.max(THRESHOLD.min, t)) : d.threshold,
    curves: readCurves(bag[KEY.curves]),
  };
}

export function editPatch(p: Params): Patch {
  return { [KEY.on]: p.on ? 1 : 0, [KEY.threshold]: p.threshold, [KEY.curves]: p.curves.flat() };
}

/** What each colour stage reads: its level thresholds, and five draws while
 *  the module denoises, none otherwise; and, while it denoises an X-Trans
 *  photo, the sensor step (a Bayer photo keeps the stage default). The
 *  thresholds scale with the square root of the decode's gain: denoising x·k
 *  in square-root space with thresholds ·√k is denoising x, times k. */
export function derivedPatch(p: Params, capture: Capture = PLAIN_CAPTURE): Patch {
  const patch: Patch = {};
  const active = denoises(p.on, p.threshold);
  for (const colour of COLOURS) {
    const k = Math.sqrt(capture.gain);
    patch[thresholdsKey(colour)] = active ? levelThresholds(p.threshold, p.curves, colour).map((t) => t * k) : [0, 0, 0, 0, 0];
    patch[drawsKey(colour)] = active ? DRAWS : 0;
    patch[sensorKey(colour)] = active && capture.sensor !== "bayer" ? SENSOR_STEP[capture.sensor] : undefined;
  }
  return patch;
}

export function deriveAll(p: Params, capture: Capture = PLAIN_CAPTURE): Patch {
  return { ...editPatch(p), ...derivedPatch(p, capture) };
}

const sameValue = (a: unknown, b: unknown): boolean =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((v, i) => v === b[i]) : a === b;

/** The mirrors that disagree with the edit the bag carries, measured against
 *  what the GPU reads: the bag's value, or the stage default where it has none.
 *  Null when every mirror agrees, so an untouched bag stays untouched. */
export function rederivePatch(bag: Bag, capture: Capture = PLAIN_CAPTURE): Patch | null {
  const expected = derivedPatch(readParams(bag), capture);
  const defaults = derivedPatch(defaultParams());
  const patch: Patch = {};
  for (const [key, value] of Object.entries(expected)) {
    const held = key in bag ? bag[key] : defaults[key];
    if (!sameValue(held, value)) patch[key] = value;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/** The panel's Reset and darktable's defaults: off, threshold 0.01, every node
 *  at 0.5. Clearing the keys rather than writing them keeps a reset photo's bag
 *  as small as an untouched one. */
export function resetPatch(): Patch {
  const patch: Patch = { [KEY.on]: undefined, [KEY.threshold]: undefined, [KEY.curves]: undefined };
  for (const colour of COLOURS) {
    patch[thresholdsKey(colour)] = undefined;
    patch[drawsKey(colour)] = undefined;
    patch[sensorKey(colour)] = undefined;
  }
  return patch;
}

/** Safelight's RAW mime types all sit under image/x- (import-photos.ts);
 *  JPEG, PNG, TIFF and HEIF don't. */
export function isRawMime(mimeType: string | undefined): boolean {
  return typeof mimeType === "string" && mimeType.startsWith("image/x-");
}
