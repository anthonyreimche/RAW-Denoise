var e = [
	"all",
	"R",
	"G",
	"B"
], t = [
	0,
	1,
	2
], n = Array.from({ length: 5 }, (e, t) => t / 4), r = .5, i = .01, a = [
	.8002,
	.2735,
	.1202,
	.0585,
	.0291
];
function o() {
	return e.map(() => Array.from({ length: 5 }, () => r));
}
function s(e) {
	return e.map((e) => [...e]);
}
var c = Math.fround;
function l(e) {
	let t = Math.trunc(c(c(e) * 65535) + .5);
	return Math.min(65535, Math.max(0, t)) / 65536;
}
function u(e, t, n) {
	let r = t[n + 1], i = t[0];
	return a.map((t, n) => {
		let a = c(l(r[4 - n]));
		a = c(a * a), a = c(a * a);
		let o = c(l(i[4 - n]));
		return o = c(o * o), o = c(o * o), c(c(c(c(c(c(t) * o) * a) * 16) * 16) * c(e));
	});
}
function d(e, t) {
	return e && t > 0;
}
var f = {
	bayer: 2,
	xtrans: 1
}, p = /^(?:FINEPIX\s+)?(?:X-PRO\d|X-E\d|X-T(?!100\b|200\b)\d+|X-H\d+S?|X-S\d+|X100(?:S|T|F|V|VI)|X70|XQ[12]|X-M[15]|X[23]0)\b/i;
function m(e, t) {
	return (/fuji/i.test(e ?? "") || /^(?:FINEPIX\s+)?X/i.test(t ?? "")) && p.test((t ?? "").trim()) ? "xtrans" : "bayer";
}
var h = {
	sensor: "bayer",
	gain: 1
};
function ee(e) {
	return typeof e == "number" && Number.isFinite(e) ? 2 ** -e : 1;
}
var g = {
	A: .5323,
	B: 1.2015,
	C: .0293,
	D: -.4781,
	E: 1.9616,
	F: .2281,
	G: +.051500000000000073.toFixed(4)
}, _ = [
	[
		1.6638,
		-.5403,
		-.1235
	],
	[
		-.1671,
		1.568,
		-.4009
	],
	[
		.0207,
		-.4477,
		1.427
	]
];
function v(e) {
	let [[t, n, r], [i, a, o], [s, c, l]] = e, u = a * l - o * c, d = o * s - i * l, f = i * c - a * s, p = 1 / (t * u + n * d + r * f);
	return [
		[
			u * p,
			(r * c - n * l) * p,
			(n * o - r * a) * p
		],
		[
			d * p,
			(t * l - r * s) * p,
			(r * i - t * o) * p
		],
		[
			f * p,
			(n * s - t * c) * p,
			(t * a - n * i) * p
		]
	];
}
var y = v(_);
function b(e, t) {
	let r = [
		n[3] - 1,
		...n,
		n[1] + 1
	], i = [
		e[0],
		...e,
		e[4]
	], a = r.length, o = r.map((e, t) => t === 0 ? (i[1] - i[0]) / (r[1] - r[0]) : t === a - 1 ? (i[a - 1] - i[a - 2]) / (r[a - 1] - r[a - 2]) : (i[t + 1] - i[t - 1]) / (r[t + 1] - r[t - 1])), s = 0;
	for (; s < a - 2 && t >= r[s + 1];) s++;
	let c = r[s + 1] - r[s], l = (t - r[s]) / c, u = l * l, d = u * l, f = (2 * d - 3 * u + 1) * i[s] + (d - 2 * u + l) * c * o[s] + (-2 * d + 3 * u) * i[s + 1] + (d - u) * c * o[s + 1];
	return Math.min(1, Math.max(0, f));
}
function x(e, t, r, i) {
	return e.map((e, a) => {
		let o = Math.exp(-((t - n[a]) ** 2) / (i * i));
		return Math.min(1, Math.max(0, (1 - o) * e + o * r));
	});
}
var S = {
	initial: 1 / 10,
	min: .2 / 5,
	max: 1
};
function te(e, t) {
	return Math.min(S.max, Math.max(S.min, e * (1 + .1 * t)));
}
//#endregion
//#region src/params.ts
var C = "raw-denoise", w = `${C}.params`, T = [
	`${C}.red`,
	`${C}.green`,
	`${C}.blue`
], ne = [w, ...T], E = {
	on: `${w}.on`,
	threshold: `${w}.threshold`,
	curves: `${w}.curves`
}, D = (e) => `${T[e]}.thresholds`, O = (e) => `${T[e]}.draws`, k = (e) => `${T[e]}.sensor`, A = {
	min: 0,
	max: 1,
	sliderMax: .1,
	step: .001
}, j = 5;
function re() {
	return {
		on: !1,
		threshold: i,
		curves: o()
	};
}
var M = (e) => typeof e == "number" && Number.isFinite(e);
function ie(t) {
	let n = o();
	return !Array.isArray(t) || t.length !== e.length * 5 ? n : n.map((e, n) => e.map((e, r) => {
		let i = t[n * 5 + r];
		return M(i) ? Math.min(1, Math.max(0, i)) : e;
	}));
}
function N(e) {
	let t = re(), n = e[E.on], r = e[E.threshold];
	return {
		on: M(n) ? n > .5 : t.on,
		threshold: M(r) ? Math.min(A.max, Math.max(A.min, r)) : t.threshold,
		curves: ie(e[E.curves])
	};
}
function ae(e) {
	return {
		[E.on]: +!!e.on,
		[E.threshold]: e.threshold,
		[E.curves]: e.curves.flat()
	};
}
function P(e, n = h) {
	let r = {}, i = d(e.on, e.threshold);
	for (let a of t) {
		let t = Math.sqrt(n.gain);
		r[D(a)] = i ? u(e.threshold, e.curves, a).map((e) => e * t) : [
			0,
			0,
			0,
			0,
			0
		], r[O(a)] = i ? j : 0, r[k(a)] = i && n.sensor !== "bayer" ? f[n.sensor] : void 0;
	}
	return r;
}
function oe(e, t = h) {
	return {
		...ae(e),
		...P(e, t)
	};
}
var se = (e, t) => Array.isArray(e) && Array.isArray(t) ? e.length === t.length && e.every((e, n) => e === t[n]) : e === t;
function ce(e, t = h) {
	let n = P(N(e), t), r = P(re()), i = {};
	for (let [t, a] of Object.entries(n)) se(t in e ? e[t] : r[t], a) || (i[t] = a);
	return Object.keys(i).length > 0 ? i : null;
}
function le() {
	let e = {
		[E.on]: void 0,
		[E.threshold]: void 0,
		[E.curves]: void 0
	};
	for (let n of t) e[D(n)] = void 0, e[O(n)] = void 0, e[k(n)] = void 0;
	return e;
}
function ue(e) {
	return typeof e == "string" && e.startsWith("image/x-");
}
//#endregion
//#region src/photo.ts
function F(e) {
	return {
		isRaw: ue(e?.mimeType),
		capture: {
			sensor: m(e?.exif?.cameraMake, e?.exif?.cameraModel),
			gain: ee(e?.exif?.rawExposureBias)
		}
	};
}
function de(e, t) {
	return t ? e.stores.useCatalogStore.getState().photos.find((e) => e.id === t) : void 0;
}
function fe(e) {
	let t = e.stores.useDevelopStore((e) => e.photoId);
	return F(e.stores.useCatalogStore((e) => t ? e.photos.find((e) => e.id === t) : void 0));
}
//#endregion
//#region src/glsl.ts
function pe(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var I = pe, { A: L, B: R, C: z, D: B, E: V, F: H, G: U } = g, me = -1e4, he = "< -1000.0", W = (e) => `vec3(${e.map(I).join(", ")})`, G = (e) => W(y[e]), ge = (e) => W(_.map((t) => t[e])), K = `
float rdLift(float x) { return sign(x) * sqrt(abs(x)); }
float rdLower(float y) { return sign(y) * y * y; }
float rdBase(float x) {
  float c = clamp(x, 0.0, 1.0);
  return c * ((${I(L)} * c + ${I(R)}) * c + ${I(z)}) / (((${I(B)} * c + ${I(V)}) * c + ${I(H)}) * c + ${I(U)})
       + max(x - 1.0, 0.0) + min(x, 0.0) * ${I(z / U)};
}
float rdUnbase(float y) {
  if (y >= 1.0) return y;
  if (y <= 0.0) return y * ${I(U / z)};
  float c = y * y;
  float a = ${I(L)} - y * ${I(B)};
  float b = ${I(R)} - y * ${I(V)};
  float k = ${I(z)} - y * ${I(H)};
  for (int i = 0; i < 6; i++) {
    float p = ((a * c + b) * c + k) * c - y * ${I(U)};
    float dp = (3.0 * a * c + 2.0 * b) * c + k;
    c = clamp(c - p / dp, 0.0, 1.0);
  }
  return c;
}
float rdLinear(float v) { return uApplyBaseCurve ? rdUnbase(v) : v; }
vec3 rdLinear3(vec3 v) { return vec3(rdLinear(v.r), rdLinear(v.g), rdLinear(v.b)); }
vec3 rdBase3(vec3 v) { return vec3(rdBase(v.r), rdBase(v.g), rdBase(v.b)); }
`, _e = `${K}
float rdReflect(float p, float offset, float stride, float n, bool subImages) {
  bool sub = subImages && stride > 1.5 && abs(stride - 2.0 * floor(stride * 0.5 + 0.5)) < 1e-4;
  float first = sub ? mod(p, 2.0) : 0.0;
  float last = sub ? n - 1.0 - mod(n - 1.0 - first, 2.0) : n - 1.0;
  float q = p + offset;
  q = q < first ? 2.0 * first - q : q;
  q = q > last ? 2.0 * last - q : q;
  return q;
}
`;
function ve(e) {
	return `
{
  if (!uSrcLinear) {
    c = vec3(0.0);
  } else {
    vec2 res = floor(1.0 / uTexel + 0.5);
    vec2 p = floor(vUv * res);
    float passLong = max(res.x, res.y);
    float sourceLong = uSourceSize.x > 0.0 ? max(uSourceSize.x, uSourceSize.y) : passLong;
    float stride = sensor * exp2(float(uPassIndex)) * passLong / sourceLong;
    bool subImages = sensor > 1.5;
    float fade = clamp(1.0 + log2(stride), 0.0, 1.0);
    bool first = uPassIndex == 0;
    float acc = 0.0;
    float centre = 0.0;
    float removed = 0.0;
    for (int j = -1; j <= 1; j++) {
      float qy = rdReflect(p.y, float(j) * stride, stride, res.y, subImages);
      for (int i = -1; i <= 1; i++) {
        float qx = rdReflect(p.x, float(i) * stride, stride, res.x, subImages);
        vec3 t = readPrev((vec2(qx, qy) + 0.5) * uTexel);
        float v = first ? rdLift(dot(${G(e)}, rdLinear3(t))) : t.x;
        acc += (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0) * v;
        if (i == 0 && j == 0) {
          centre = v;
          removed = first ? 0.0 : t.y;
        }
      }
    }
    float hat = acc / 16.0;
    float th = thresholds[uPassIndex];
    removed += fade * clamp(centre - hat, -th, th);
    c = vec3(hat, removed, ${I(me)});
  }
}`;
}
function ye(e) {
	return `
if (stageResult.z ${he} && stageResult.y != 0.0) {
  vec3 x = rdLinear3(lin);
  float camera = dot(${G(e)}, x);
  vec3 denoised = x + (rdLower(rdLift(camera) - stageResult.y) - camera) * ${ge(e)};
  lin += uApplyBaseCurve ? rdBase3(denoised) - rdBase3(x) : denoised - x;
}`;
}
var be = "\n{\n  lin = lin;\n}", xe = [
	"red",
	"green",
	"blue"
];
function Se() {
	return {
		id: w,
		name: "RAW Denoise",
		phase: "decode",
		priority: 5,
		uniforms: [
			{
				key: "on",
				glslType: "float",
				default: 0
			},
			{
				key: "threshold",
				glslType: "float",
				default: i,
				range: {
					min: 0,
					max: 1,
					step: .001
				},
				label: "Noise threshold"
			},
			{
				key: "curves",
				glslType: "float",
				length: e.length * 5,
				default: Array.from({ length: e.length * 5 }, () => r)
			}
		],
		glsl: be,
		presetScope: "global"
	};
}
function Ce(e) {
	let t = {
		key: "thresholds",
		glslType: "float",
		length: 5,
		default: [
			0,
			0,
			0,
			0,
			0
		]
	}, n = {
		key: "draws",
		glslType: "int",
		default: 0
	}, r = {
		key: "sensor",
		glslType: "float",
		default: f.bayer
	};
	return {
		id: T[e],
		name: `RAW Denoise ${xe[e]}`,
		phase: "decode",
		priority: 5 + .1 * (e + 1),
		reads: "current",
		uniforms: [
			t,
			n,
			r
		],
		passes: [{
			glsl: ve(e),
			helpers: _e,
			uniforms: [t, r],
			iterations: {
				key: "draws",
				max: j
			}
		}],
		glsl: ye(e),
		helpers: K,
		presetScope: "global"
	};
}
function we() {
	return [Se(), ...t.map(Ce)];
}
//#endregion
//#region src/controller.ts
var q = null, J = [];
function Y() {
	if (!q) return;
	let e = q.stores.useDevelopStore.getState(), t = ce(e.paramBag, F(de(q, e.photoId)).capture);
	t && e.setDynParams(t);
}
function Te(e) {
	q = e;
	for (let t of we()) e.registerProcessingStage(t);
	let t = e.stores.useDevelopStore, n = (e) => {
		let n = t.getState().photoId;
		return n ? e.find((e) => e.id === n) : void 0;
	};
	J = [t.subscribe((e, t) => {
		(e.paramBag !== t.paramBag || e.photoId !== t.photoId) && Y();
	}), e.stores.useCatalogStore.subscribe((e, t) => {
		e.photos !== t.photos && n(e.photos) !== n(t.photos) && Y();
	})], Y();
}
function Ee() {
	for (let e of J) e();
	if (J = [], q) for (let e of ne) q.unregisterProcessingStage(e);
	q = null;
}
function De() {
	if (!q) return;
	let e = q.stores.useDevelopStore.getState();
	e.setDynParams(le()), e.commitEdit("RAW denoise reset");
}
//#endregion
//#region src/rt.ts
var X, Z;
function Oe(e) {
	Z = e, X = e.react;
}
//#endregion
//#region src/Graph.tsx
var Q = 6, ke = 64, Ae = [
	[
		.7,
		.7,
		.7
	],
	[
		.7,
		.1,
		.1
	],
	[
		.1,
		.7,
		.1
	],
	[
		.1,
		.1,
		.7
	]
], je = (e) => Math.min(1, Math.max(0, e));
function Me(e, t, n) {
	let r = n ? 1 : .6;
	return `rgba(${Math.round(e[0] * 255 * r)},${Math.round(e[1] * 255 * r)},${Math.round(e[2] * 255 * r)},${t})`;
}
function Ne(e, t, n, r) {
	for (let i = 0; i < ke; i++) {
		let a = i / 63, o = n(a), s = r(b(t, a));
		i === 0 ? e.moveTo(o, s) : e.lineTo(o, s);
	}
}
function Pe(t, r, i, a, o, s, c, l) {
	let u = l ? "224,224,224" : "43,43,43", d = r - 12, f = i - 12, p = (e) => Q + e * d, m = (e) => Q + (1 - e) * f;
	t.clearRect(0, 0, r, i), t.lineWidth = 1, t.strokeStyle = `rgba(${u},0.8)`, t.strokeRect(Q, Q, d, f), t.strokeStyle = `rgba(${u},0.2)`;
	for (let e = 1; e < 8; e++) t.beginPath(), t.moveTo(p(e / 8), Q), t.lineTo(p(e / 8), Q + f), t.moveTo(Q, Q + e / 8 * f), t.lineTo(Q + d, Q + e / 8 * f), t.stroke();
	let h = a[o];
	if (s) {
		let e = x(h, s.x, 1, c), n = x(h, s.x, 0, c);
		t.beginPath(), Ne(t, e, p, m);
		for (let e = 63; e >= 0; e--) {
			let r = e / 63;
			t.lineTo(p(r), m(b(n, r)));
		}
		t.closePath(), t.fillStyle = `rgba(${u},0.15)`, t.fill();
	}
	t.lineWidth = 2;
	for (let n = 0; n < e.length; n++) {
		let r = (o + n + 1) % e.length;
		t.beginPath(), Ne(t, a[r], p, m), t.strokeStyle = Me(Ae[r], r === o ? 1 : .3, l), t.stroke();
	}
	t.lineWidth = 1, t.strokeStyle = `rgba(${u},0.9)`;
	for (let e = 0; e < 5; e++) t.beginPath(), t.arc(p(n[e]), m(h[e]), 3, 0, 2 * Math.PI), t.stroke();
	s && (t.beginPath(), t.arc(p(s.x), m(b(h, s.x)), c * d, 0, 2 * Math.PI), t.strokeStyle = l ? "rgba(230,230,230,0.5)" : "rgba(0,0,0,0.45)", t.stroke()), t.fillStyle = `rgba(${u},0.75)`, t.font = `bold ${Math.max(9, Math.round(.08 * f))}px sans-serif`, t.textAlign = "center", t.textBaseline = "middle";
	for (let [e, n] of [["coarse", Q + .04 * d], ["fine", Q + .96 * d]]) t.save(), t.translate(n, Q + f / 2), t.rotate(-Math.PI / 2), t.fillText(e, 0, 0), t.restore();
	t.fillText("smooth", Q + d / 2, Q + .08 * f), t.fillText("noisy", Q + d / 2, Q + .92 * f);
}
function Fe(e) {
	let t = getComputedStyle(e).backgroundColor.match(/\d+(?:\.\d+)?/g);
	return !t || (Number(t[0]) + Number(t[1]) + Number(t[2])) / 765 < .5;
}
function Ie({ curves: t, selected: n, onChange: i, onCommit: a }) {
	let o = X.useRef(null), c = X.useRef(null), l = X.useRef(null), [u, d] = X.useState(240), [f, p] = X.useState(null), [m, h] = X.useState(S.initial), [ee, g] = X.useState(0), _ = X.useRef(m);
	_.current = m;
	let v = Math.round(u * .6);
	X.useEffect(() => {
		let e = c.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = e[0].contentRect.width;
			t > 0 && d(Math.round(t));
		});
		return t.observe(e), () => t.disconnect();
	}, []), X.useEffect(() => {
		let e = new MutationObserver(() => g((e) => e + 1));
		return e.observe(document.documentElement, { attributes: !0 }), e.observe(document.body, { attributes: !0 }), () => e.disconnect();
	}, []), X.useEffect(() => {
		let e = o.current;
		if (!e) return;
		let t = (e) => {
			e.preventDefault(), h(te(_.current, Math.sign(e.deltaY)));
		};
		return e.addEventListener("wheel", t, { passive: !1 }), () => e.removeEventListener("wheel", t);
	}, []), X.useEffect(() => {
		let e = o.current, r = e?.getContext("2d");
		if (!e || !r) return;
		let i = window.devicePixelRatio || 1;
		e.width = u * i, e.height = v * i, r.setTransform(i, 0, 0, i, 0, 0), Pe(r, u, v, t, n, f, m, Fe(e));
	}, [
		t,
		n,
		f,
		m,
		u,
		v,
		ee
	]);
	let y = (e) => {
		let t = e.currentTarget.getBoundingClientRect(), n = t.width > 0 ? u / t.width : 1, r = t.height > 0 ? v / t.height : 1;
		return {
			x: je(((e.clientX - t.left) * n - Q) / (u - 12)),
			y: je(1 - ((e.clientY - t.top) * r - Q) / (v - 12))
		};
	};
	return /* @__PURE__ */ X.createElement("div", {
		ref: c,
		style: { width: "100%" }
	}, /* @__PURE__ */ X.createElement("canvas", {
		ref: o,
		role: "img",
		"aria-label": `Noise curve, ${e[n] === "all" ? "all channels" : e[n]}`,
		style: {
			width: u,
			height: v,
			display: "block",
			borderRadius: 4,
			background: "var(--color-surface-0)",
			touchAction: "none",
			cursor: "crosshair"
		},
		onPointerDown: (e) => {
			if (e.button !== 0) return;
			let r = y(e);
			e.currentTarget.setPointerCapture?.(e.pointerId), l.current = {
				start: s(t),
				x: r.x,
				pick: b(t[n], r.x) - r.y,
				moved: !1
			}, p(r);
		},
		onPointerMove: (e) => {
			let t = y(e), r = l.current;
			if (!r) {
				p(t);
				return;
			}
			let a = s(r.start);
			a[n] = x(r.start[n], r.x, t.y + r.pick, m), r.moved = !0, i(a), p({
				x: r.x,
				y: t.y
			});
		},
		onPointerUp: () => {
			let e = l.current;
			l.current = null, e?.moved && a();
		},
		onPointerLeave: () => {
			l.current || p(null);
		},
		onDoubleClick: () => {
			let e = s(t);
			e[n] = Array.from({ length: 5 }, () => r), i(e), a();
		}
	}));
}
//#endregion
//#region src/Panel.tsx
var Le = "RAW denoise works on RAW photos only.", Re = "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.", ze = "curveTab", Be = e.map((e, t) => ({
	value: String(t),
	label: e
})), Ve = {
	fontSize: "10px",
	color: "var(--color-text-muted)",
	lineHeight: 1.4
};
function He() {
	let { Slider: e } = Z.components, { Toggle: t, SegmentedControl: n, Stack: r } = Z.ui, a = Z.develop.useParamScope(), { isRaw: o, capture: s } = fe(Z), [c, l] = X.useState(() => Z.settings.get(ze, 0)), u = N(a.getParams()), d = (e) => a.setParams(oe(e, s)), f = () => N(a.getParams());
	return /* @__PURE__ */ X.createElement(r, {
		gap: 6,
		style: { padding: "6px 8px 8px" }
	}, o ? null : /* @__PURE__ */ X.createElement("div", { style: Ve }, Le), /* @__PURE__ */ X.createElement("div", {
		"data-testid": "raw-denoise-controls",
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 6,
			pointerEvents: o ? "auto" : "none",
			opacity: o ? 1 : .5
		}
	}, /* @__PURE__ */ X.createElement(t, {
		checked: u.on,
		label: "RAW denoise",
		onChange: (e) => {
			d({
				...f(),
				on: e
			}), a.commit(e ? "RAW denoise on" : "RAW denoise off");
		}
	}), /* @__PURE__ */ X.createElement(n, {
		size: "sm",
		value: String(c),
		options: Be,
		onChange: (e) => {
			l(Number(e)), Z.settings.set(ze, Number(e));
		}
	}), /* @__PURE__ */ X.createElement(Ie, {
		curves: u.curves,
		selected: c,
		onChange: (e) => d({
			...f(),
			curves: e
		}),
		onCommit: () => a.commit("RAW denoise curve")
	}), /* @__PURE__ */ X.createElement(e, {
		label: "Noise threshold",
		value: u.threshold,
		min: A.min,
		max: A.sliderMax,
		step: A.step,
		defaultValue: i,
		onChange: (e) => d({
			...f(),
			threshold: Math.min(A.max, Math.max(A.min, e))
		}),
		onCommit: () => a.commit("RAW denoise threshold")
	}), /* @__PURE__ */ X.createElement("div", { style: Ve }, Re)));
}
//#endregion
//#region src/index.tsx
var $ = `${C}.panel`;
function Ue(e) {
	Oe(e), Te(e), e.registerPanel({
		id: $,
		title: "RAW Denoise",
		component: He,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 6,
			width: 268
		},
		onReset: De
	});
}
function We() {
	Ee();
}
//#endregion
export { $ as PANEL_ID, Ue as activate, We as deactivate };

//# sourceMappingURL=index.js.map