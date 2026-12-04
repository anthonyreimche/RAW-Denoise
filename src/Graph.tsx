// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// darktable's raw denoise graph (rawdenoise_draw and its pointer callbacks):
// x runs from coarse detail (left) to fine (right), y from noisy (bottom) to
// smooth (top). All four curves are drawn, the selected one last and solid.
// Pressing anywhere and dragging pulls every node of the selected curve toward
// the pointer with a Gaussian weight around the press position; the wheel sets
// that weight's width (the circle on the curve); double-click resets the
// selected curve. The plot sits on the panel's themed surface and its chrome
// takes the theme's resolved text colours and font.

import { BANDS, CURVES, NEUTRAL, NODE_X, RADIUS, cloneCurves, graphCurve, pull, wheelRadius, type Curves } from "./model";
import { React, api } from "./rt";
import type { ResolvedTokens } from "./safelight";

const PAD = 6;
const NODE_RADIUS = 3;
/** Between a turned label and the end nodes beside it. */
const LABEL_GAP = 2;
/** darktable's DT_IOP_RAWDENOISE_RES. */
const RES = 64;

/** darktable's R, G and B curve colours. */
const CHANNEL_RGB: readonly (readonly [number, number, number])[] = [
  [0.7, 0.1, 0.1],
  [0.1, 0.7, 0.1],
  [0.1, 0.1, 0.7],
];
/** Matches the UI kit's disabled controls. */
const DISABLED_OPACITY = 0.45;

export interface GraphProps {
  curves: Curves;
  /** Index into CURVES. */
  selected: number;
  onChange(curves: Curves): void;
  onCommit(): void;
  title?: string;
  /** Dimmed, with presses, drags, double-clicks and the wheel ignored. */
  disabled?: boolean;
}

/** The theme's colours and font for the plot: text for the chrome and the all-channels curve. */
export interface Ink {
  fg: string;
  all: string;
  /** The R, G and B curves, darkened on a light surface, where darktable's mid tones vanish. */
  channels: readonly string[];
  family: string;
  /** The smallest label size in pixels: the interface's small text. */
  minSize: number;
}

/** Whether a resolved colour reads light; one that isn't rgb() counts as dark. */
function isLight(colour: string): boolean {
  const rgb = colour.match(/\d+(?:\.\d+)?/g);
  return rgb !== null && rgb.length >= 3 && (Number(rgb[0]) + Number(rgb[1]) + Number(rgb[2])) / (3 * 255) >= 0.5;
}

function channelColours(surface: string): string[] {
  const k = isLight(surface) ? 0.6 : 1;
  return CHANNEL_RGB.map((rgb) => `rgb(${rgb.map((c) => Math.round(c * 255 * k)).join(",")})`);
}

export const inkOf = (t: ResolvedTokens): Ink => ({
  fg: t.textPrimary,
  all: t.textSecondary,
  channels: channelColours(t.surface0),
  family: t.fontFamily,
  minSize: Number.parseFloat(t.textXs) || 9,
});

interface Pointer {
  x: number;
  y: number;
}

interface Drag {
  start: Curves;
  /** darktable freezes mouse_x while dragging. */
  x: number;
  /** The gap between the curve and the press, kept so the curve doesn't jump. */
  pick: number;
  moved: boolean;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

interface Plot {
  left: number;
  pw: number;
  ph: number;
  labelSize: number;
}

/** The plot box in a w×h canvas. Coarse and fine stand turned in a gutter on
 *  either side, so the end nodes on the box's edges never cover them. */
function plotOf(w: number, h: number, minSize: number): Plot {
  const ph = h - 2 * PAD;
  const labelSize = Math.max(minSize, Math.round(0.08 * ph));
  const left = labelSize + 2 * LABEL_GAP + NODE_RADIUS;
  return { left, pw: w - 2 * left, ph, labelSize };
}

function curveColour(index: number, ink: Ink): string {
  return index === 0 ? ink.all : ink.channels[index - 1];
}

function polyline(ctx: CanvasRenderingContext2D, ys: readonly number[], toX: (t: number) => number, toY: (v: number) => number): void {
  for (let k = 0; k < RES; k++) {
    const t = k / (RES - 1);
    const px = toX(t);
    const py = toY(graphCurve(ys, t));
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
}

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, curves: Curves, selected: number, pointer: Pointer | null, radius: number, ink: Ink): void {
  const { left, pw, ph, labelSize } = plotOf(w, h, ink.minSize);
  const toX = (t: number) => left + t * pw;
  const toY = (v: number) => PAD + (1 - v) * ph;

  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1;
  ctx.strokeStyle = ink.fg;
  ctx.globalAlpha = 0.8;
  ctx.strokeRect(left, PAD, pw, ph);
  ctx.globalAlpha = 0.2;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(toX(i / 8), PAD);
    ctx.lineTo(toX(i / 8), PAD + ph);
    ctx.moveTo(left, PAD + (i / 8) * ph);
    ctx.lineTo(left + pw, PAD + (i / 8) * ph);
    ctx.stroke();
  }

  const ys = curves[selected];
  if (pointer) {
    // The reach of a drag from here: the curve pulled fully up and fully down.
    const up = pull(ys, pointer.x, 1, radius);
    const down = pull(ys, pointer.x, 0, radius);
    ctx.beginPath();
    polyline(ctx, up, toX, toY);
    for (let k = RES - 1; k >= 0; k--) {
      const t = k / (RES - 1);
      ctx.lineTo(toX(t), toY(graphCurve(down, t)));
    }
    ctx.closePath();
    ctx.fillStyle = ink.fg;
    ctx.globalAlpha = 0.15;
    ctx.fill();
  }

  ctx.lineWidth = 2;
  for (let i = 0; i < CURVES.length; i++) {
    const c = (selected + i + 1) % CURVES.length;
    ctx.beginPath();
    polyline(ctx, curves[c], toX, toY);
    ctx.strokeStyle = curveColour(c, ink);
    ctx.globalAlpha = c === selected ? 1 : 0.3;
    ctx.stroke();
  }

  ctx.lineWidth = 1;
  ctx.strokeStyle = ink.fg;
  ctx.globalAlpha = 0.9;
  for (let k = 0; k < BANDS; k++) {
    ctx.beginPath();
    ctx.arc(toX(NODE_X[k]), toY(ys[k]), NODE_RADIUS, 0, 2 * Math.PI);
    ctx.stroke();
  }

  if (pointer) {
    ctx.beginPath();
    ctx.arc(toX(pointer.x), toY(graphCurve(ys, pointer.x)), radius * pw, 0, 2 * Math.PI);
    ctx.globalAlpha = 0.5;
    ctx.stroke();
  }

  ctx.fillStyle = ink.fg;
  ctx.globalAlpha = 0.75;
  ctx.font = `bold ${labelSize}px ${ink.family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [label, x] of [
    ["coarse", LABEL_GAP + labelSize / 2],
    ["fine", w - LABEL_GAP - labelSize / 2],
  ] as const) {
    ctx.save();
    ctx.translate(x, PAD + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  ctx.fillText("smooth", left + pw / 2, PAD + 0.08 * ph);
  ctx.fillText("noisy", left + pw / 2, PAD + 0.92 * ph);
  ctx.globalAlpha = 1;
}

export function Graph({ curves, selected, onChange, onCommit, title, disabled = false }: GraphProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const dragRef = React.useRef<Drag | null>(null);
  const [width, setWidth] = React.useState(240);
  const [pointer, setPointer] = React.useState<Pointer | null>(null);
  const [radius, setRadius] = React.useState<number>(RADIUS.initial);
  const tokens = api.ui.useResolvedTokens();
  const radiusRef = React.useRef(radius);
  radiusRef.current = radius;
  const disabledRef = React.useRef(disabled);
  disabledRef.current = disabled;
  const height = Math.round(width * 0.6);

  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      if (w > 0) setWidth(Math.round(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    if (disabled) {
      dragRef.current = null;
      setPointer(null);
    }
  }, [disabled]);

  // Native and non-passive, so the wheel doesn't also scroll the dock.
  React.useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (disabledRef.current) return;
      e.preventDefault();
      setRadius(wheelRadius(radiusRef.current, Math.sign(e.deltaY)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, width, height, curves, selected, pointer, radius, inkOf(tokens));
  }, [curves, selected, pointer, radius, width, height, tokens]);

  const toData = (e: React.PointerEvent<HTMLCanvasElement>): Pointer => {
    const r = e.currentTarget.getBoundingClientRect();
    const sx = r.width > 0 ? width / r.width : 1;
    const sy = r.height > 0 ? height / r.height : 1;
    const { left, pw } = plotOf(width, height, inkOf(tokens).minSize);
    return {
      x: clamp01(((e.clientX - r.left) * sx - left) / pw),
      y: clamp01(1 - ((e.clientY - r.top) * sy - PAD) / (height - 2 * PAD)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || e.button !== 0) return;
    const at = toData(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { start: cloneCurves(curves), x: at.x, pick: graphCurve(curves[selected], at.x) - at.y, moved: false };
    setPointer(at);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const at = toData(e);
    const drag = dragRef.current;
    if (!drag) {
      setPointer(at);
      return;
    }
    const next = cloneCurves(drag.start);
    next[selected] = pull(drag.start[selected], drag.x, at.y + drag.pick, radius);
    drag.moved = true;
    onChange(next);
    setPointer({ x: drag.x, y: at.y });
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.moved) onCommit();
  };

  const onDoubleClick = () => {
    if (disabled) return;
    const next = cloneCurves(curves);
    next[selected] = Array.from({ length: BANDS }, () => NEUTRAL);
    onChange(next);
    onCommit();
  };

  return (
    <div ref={wrapRef} style={{ width: "100%" }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Noise curve, ${CURVES[selected] === "all" ? "all channels" : CURVES[selected]}`}
        aria-disabled={disabled}
        title={disabled ? undefined : title}
        style={{
          width,
          height,
          display: "block",
          borderRadius: 4,
          background: api.ui.tokens.surface0,
          touchAction: "none",
          cursor: api.cursors.resolve(disabled ? "default" : "crosshair"),
          opacity: disabled ? DISABLED_OPACITY : 1,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          if (!dragRef.current) setPointer(null);
        }}
        onDoubleClick={onDoubleClick}
      />
    </div>
  );
}
