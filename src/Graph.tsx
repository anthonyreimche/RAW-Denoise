// RAW Denoise, a Safelight extension (GPL-3.0-or-later).
// darktable's raw denoise graph (rawdenoise_draw and its pointer callbacks):
// x runs from coarse detail (left) to fine (right), y from noisy (bottom) to
// smooth (top). All four curves are drawn, the selected one last and solid.
// Pressing anywhere and dragging pulls every node of the selected curve toward
// the pointer with a Gaussian weight around the press position; the wheel sets
// that weight's width (the circle on the curve); double-click resets the
// selected curve. The plot sits on the panel's themed surface and its ink
// flips brightness against it, since canvas strokes can't read CSS variables.

import { BANDS, CURVES, NEUTRAL, NODE_X, RADIUS, cloneCurves, graphCurve, pull, wheelRadius, type Curves } from "./model";
import { React } from "./rt";

const PAD = 6;
/** darktable's DT_IOP_RAWDENOISE_RES. */
const RES = 64;

/** darktable's curve colours, all / R / G / B. */
const CURVE_RGB: readonly (readonly [number, number, number])[] = [
  [0.7, 0.7, 0.7],
  [0.7, 0.1, 0.1],
  [0.1, 0.7, 0.1],
  [0.1, 0.1, 0.7],
];

export interface GraphProps {
  curves: Curves;
  /** Index into CURVES. */
  selected: number;
  onChange(curves: Curves): void;
  onCommit(): void;
}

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

function rgba(rgb: readonly [number, number, number], alpha: number, dark: boolean): string {
  // On a light surface darktable's mid greys vanish, so the curves darken.
  const k = dark ? 1 : 0.6;
  return `rgba(${Math.round(rgb[0] * 255 * k)},${Math.round(rgb[1] * 255 * k)},${Math.round(rgb[2] * 255 * k)},${alpha})`;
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

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, curves: Curves, selected: number, pointer: Pointer | null, radius: number, dark: boolean): void {
  const ink = dark ? "224,224,224" : "43,43,43";
  const pw = w - 2 * PAD;
  const ph = h - 2 * PAD;
  const toX = (t: number) => PAD + t * pw;
  const toY = (v: number) => PAD + (1 - v) * ph;

  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${ink},0.8)`;
  ctx.strokeRect(PAD, PAD, pw, ph);
  ctx.strokeStyle = `rgba(${ink},0.2)`;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(toX(i / 8), PAD);
    ctx.lineTo(toX(i / 8), PAD + ph);
    ctx.moveTo(PAD, PAD + (i / 8) * ph);
    ctx.lineTo(PAD + pw, PAD + (i / 8) * ph);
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
    ctx.fillStyle = `rgba(${ink},0.15)`;
    ctx.fill();
  }

  ctx.lineWidth = 2;
  for (let i = 0; i < CURVES.length; i++) {
    const c = (selected + i + 1) % CURVES.length;
    ctx.beginPath();
    polyline(ctx, curves[c], toX, toY);
    ctx.strokeStyle = rgba(CURVE_RGB[c], c === selected ? 1 : 0.3, dark);
    ctx.stroke();
  }

  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${ink},0.9)`;
  for (let k = 0; k < BANDS; k++) {
    ctx.beginPath();
    ctx.arc(toX(NODE_X[k]), toY(ys[k]), 3, 0, 2 * Math.PI);
    ctx.stroke();
  }

  if (pointer) {
    ctx.beginPath();
    ctx.arc(toX(pointer.x), toY(graphCurve(ys, pointer.x)), radius * pw, 0, 2 * Math.PI);
    ctx.strokeStyle = dark ? "rgba(230,230,230,0.5)" : "rgba(0,0,0,0.45)";
    ctx.stroke();
  }

  ctx.fillStyle = `rgba(${ink},0.75)`;
  ctx.font = `bold ${Math.max(9, Math.round(0.08 * ph))}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [label, x] of [
    ["coarse", PAD + 0.04 * pw],
    ["fine", PAD + 0.96 * pw],
  ] as const) {
    ctx.save();
    ctx.translate(x, PAD + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  ctx.fillText("smooth", PAD + pw / 2, PAD + 0.08 * ph);
  ctx.fillText("noisy", PAD + pw / 2, PAD + 0.92 * ph);
}

/** Whether the canvas's resolved background reads dark. */
function darkSurface(canvas: HTMLCanvasElement): boolean {
  const rgb = getComputedStyle(canvas).backgroundColor.match(/\d+(?:\.\d+)?/g);
  return rgb ? (Number(rgb[0]) + Number(rgb[1]) + Number(rgb[2])) / (3 * 255) < 0.5 : true;
}

export function Graph({ curves, selected, onChange, onCommit }: GraphProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const dragRef = React.useRef<Drag | null>(null);
  const [width, setWidth] = React.useState(240);
  const [pointer, setPointer] = React.useState<Pointer | null>(null);
  const [radius, setRadius] = React.useState<number>(RADIUS.initial);
  const [themeEpoch, setThemeEpoch] = React.useState(0);
  const radiusRef = React.useRef(radius);
  radiusRef.current = radius;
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

  // Themes restyle the root's CSS variables in place; redraw so the ink follows.
  React.useEffect(() => {
    const mo = new MutationObserver(() => setThemeEpoch((n) => n + 1));
    mo.observe(document.documentElement, { attributes: true });
    mo.observe(document.body, { attributes: true });
    return () => mo.disconnect();
  }, []);

  // Native and non-passive, so the wheel doesn't also scroll the dock.
  React.useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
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
    draw(ctx, width, height, curves, selected, pointer, radius, darkSurface(canvas));
  }, [curves, selected, pointer, radius, width, height, themeEpoch]);

  const toData = (e: React.PointerEvent<HTMLCanvasElement>): Pointer => {
    const r = e.currentTarget.getBoundingClientRect();
    const sx = r.width > 0 ? width / r.width : 1;
    const sy = r.height > 0 ? height / r.height : 1;
    return {
      x: clamp01(((e.clientX - r.left) * sx - PAD) / (width - 2 * PAD)),
      y: clamp01(1 - ((e.clientY - r.top) * sy - PAD) / (height - 2 * PAD)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const at = toData(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { start: cloneCurves(curves), x: at.x, pick: graphCurve(curves[selected], at.x) - at.y, moved: false };
    setPointer(at);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
        style={{ width, height, display: "block", borderRadius: 4, background: "var(--color-surface-0)", touchAction: "none", cursor: "crosshair" }}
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
