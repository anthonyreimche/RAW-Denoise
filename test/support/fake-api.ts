// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The photo's edit is the develop store's param bag, so the panel's scope and
// the controller see the same values. Core's Slider and BandCurveEditor are
// stubs that keep the props they were last drawn with, so a test can drive
// their gestures' callbacks; the UI kit's SegmentedControl are plain buttons a
// test can click, disabled as the kit's are.

import * as React from "react";
import { create, type StoreApi, type UseBoundStore } from "zustand";
import type {
  BandCurveEditorProps,
  PanelContribution,
  ParamScope,
  ProcessingStageContribution,
  ResolvedTokens,
  SafelightAPI,
  SegmentedControlProps,
  SliderProps,
} from "../../src/safelight";

interface DevelopFake {
  photoId: string | null;
  paramBag: Record<string, unknown>;
  setDynParams(patch: Record<string, unknown>): void;
  commitEdit(label: string, options?: { detail?: string }): Promise<void>;
}

export interface FakePhoto {
  mimeType?: string;
  exif?: { cameraMake?: string; cameraModel?: string; rawExposureBias?: number };
}

interface CatalogFake {
  photos: (FakePhoto & { id: string })[];
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  unregistered: string[];
  develop: UseBoundStore<StoreApi<DevelopFake>>;
  catalog: UseBoundStore<StoreApi<CatalogFake>>;
  /** The tokens useResolvedTokens hands out; setting them re-renders whoever reads them, as a theme change does. */
  resolved: UseBoundStore<StoreApi<ResolvedTokens>>;
  settings: Map<string, unknown>;
  /** The photo's param bag, by qualified key, without defaults. */
  params(): Readonly<Record<string, unknown>>;
  /** The labels of the undo steps the extension made, in order. */
  commits: string[];
  /** The detail each undo step was committed with, in order. */
  details: (string | undefined)[];
  /** The latest props of each slider drawn in `root`, in document order. */
  sliders(root: ParentNode): SliderProps[];
  /** The latest props of the band curve editor, or null before it is drawn. */
  bandEditor(): BandCurveEditorProps | null;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

export const NIKON_RAW: FakePhoto = { mimeType: "image/x-nikon-nef", exif: { cameraMake: "NIKON CORPORATION", cameraModel: "NIKON D3100" } };
export const FUJI_XTRANS: FakePhoto = { mimeType: "image/x-fuji-raf", exif: { cameraMake: "FUJIFILM", cameraModel: "X-T3" } };

/** Resolved tokens of a dark theme, as core computes them for a canvas. */
export const RESOLVED_TOKENS: ResolvedTokens = {
  surface0: "rgb(82, 82, 82)",
  surface1: "rgb(32, 32, 32)",
  surface2: "rgb(40, 40, 40)",
  surface3: "rgb(48, 48, 48)",
  surface4: "rgb(56, 56, 56)",
  border: "rgb(59, 59, 59)",
  borderSubtle: "rgb(74, 74, 74)",
  textPrimary: "rgb(244, 244, 244)",
  textSecondary: "rgb(208, 208, 208)",
  textMuted: "rgb(156, 156, 156)",
  accent: "rgb(46, 46, 46)",
  accentHover: "rgb(60, 60, 60)",
  sliderFill: "rgb(120, 120, 120)",
  rating: "rgb(243, 156, 18)",
  labelRed: "rgb(231, 76, 60)",
  labelYellow: "rgb(243, 156, 18)",
  labelGreen: "rgb(46, 204, 113)",
  labelBlue: "rgb(52, 152, 219)",
  labelPurple: "rgb(155, 89, 182)",
  white: "rgb(255, 255, 255)",
  fontMono: "monospace",
  fontCode: "monospace",
  text2xs: "9px",
  textXs: "10px",
  textSm: "11px",
  headingCase: "none",
  headingTracking: "normal",
  shadowMenu: "none",
  shadowOverlay: "none",
  scrim: "rgba(0, 0, 0, 0.5)",
  warning: "rgb(243, 156, 18)",
  danger: "rgb(231, 76, 60)",
  rowSelected: "rgba(46, 46, 46, 0.2)",
  fontFamily: "Inter, sans-serif",
};

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export function fakeApi(
  initial: Record<string, unknown> = {},
  photo: FakePhoto = NIKON_RAW,
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const unregistered: string[] = [];
  const commits: string[] = [];
  const details: (string | undefined)[] = [];
  const settings = new Map<string, unknown>();
  const defaults = new Map<string, unknown>();
  const sliderProps = new Map<number, SliderProps>();
  let nextSlider = 0;
  let bandEditor: BandCurveEditorProps | null = null;

  const develop = create<DevelopFake>()((set) => ({
    photoId: "p1",
    paramBag: { ...initial },
    setDynParams: (patch) =>
      set((s) => {
        const next = { ...s.paramBag, ...patch };
        for (const [key, value] of Object.entries(patch)) if (value === undefined) delete next[key];
        return { paramBag: next };
      }),
    commitEdit: async (label, options) => void (commits.push(label), details.push(options?.detail)),
  }));
  const catalog = create<CatalogFake>()(() => ({ photos: [{ id: "p1", ...photo }] }));
  const resolved = create<ResolvedTokens>()(() => ({ ...RESOLVED_TOKENS }));

  function useParamScope(): ParamScope {
    const params = develop((s) => s.paramBag);
    return {
      maskId: null,
      getParam: (key) => (key in params ? params[key] : defaults.get(key)),
      getParams: () => params,
      setParams: (patch) => develop.getState().setDynParams(patch),
      commit: (label, options) => void (commits.push(label), details.push(options?.detail)),
    };
  }

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id }, `${props.label} ${props.value}`);
  }

  function BandCurveEditor(props: BandCurveEditorProps) {
    bandEditor = props;
    return React.createElement("div", { "data-band-editor": "", "aria-label": props.label, title: props.title });
  }

  function SegmentedControl(props: SegmentedControlProps) {
    return React.createElement(
      "div",
      { role: "tablist" },
      props.options.map((o) =>
        React.createElement(
          "button",
          { key: o.value, role: "tab", "aria-selected": o.value === props.value, disabled: props.disabled, onClick: () => props.onChange(o.value) },
          o.label,
        ),
      ),
    );
  }

  function Stack(props: { children: React.ReactNode; style?: React.CSSProperties }) {
    return React.createElement("div", { style: props.style }, props.children);
  }

  const members = {
    version: 1,
    extensionId: "raw-denoise",
    react: React,
    registerPanel: (c: PanelContribution) => void panels.push(c),
    registerProcessingStage: (c: ProcessingStageContribution) => {
      stages.push(c);
      for (const u of c.uniforms) defaults.set(`${c.id}.${u.key}`, u.default);
    },
    unregisterProcessingStage: (id: string) => void unregistered.push(id),
    components: { Slider, BandCurveEditor },
    ui: {
      SegmentedControl,
      Stack,
      tokens: { surface0: "var(--token-surface-0)" },
      useResolvedTokens: () => resolved((s) => s),
      resolveTokens: () => resolved.getState(),
    },
    cursors: { labels: {}, resolve: (token: string) => (token === "crosshair" ? "cell" : token) },
    develop: { useParamScope },
    settings: {
      get: <T>(key: string, fallback: T): T => (settings.has(key) ? (settings.get(key) as T) : fallback),
      set: (key: string, value: unknown) => void settings.set(key, value),
    },
    stores: { useDevelopStore: develop, useCatalogStore: catalog },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
  };

  return {
    api: strict(members, "api") as unknown as SafelightAPI,
    panels,
    stages,
    unregistered,
    develop,
    catalog,
    resolved,
    settings,
    params: () => develop.getState().paramBag,
    commits,
    details,
    asked,
    bandEditor: () => bandEditor,
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
  };
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
