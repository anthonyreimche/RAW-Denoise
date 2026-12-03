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
function g(e) {
	return typeof e == "number" && Number.isFinite(e) ? 2 ** -e : 1;
}
var _ = {
	A: .5323,
	B: 1.2015,
	C: .0293,
	D: -.4781,
	E: 1.9616,
	F: .2281,
	G: +.051500000000000073.toFixed(4)
}, v = [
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
function y(e) {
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
var b = y(v);
function x(e, t) {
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
function S(e, t, r, i) {
	return e.map((e, a) => {
		let o = Math.exp(-((t - n[a]) ** 2) / (i * i));
		return Math.min(1, Math.max(0, (1 - o) * e + o * r));
	});
}
var C = {
	initial: 1 / 10,
	min: .2 / 5,
	max: 1
};
function ee(e, t) {
	return Math.min(C.max, Math.max(C.min, e * (1 + .1 * t)));
}
//#endregion
//#region src/params.ts
var w = "raw-denoise", T = `${w}.params`, E = [
	`${w}.red`,
	`${w}.green`,
	`${w}.blue`
], te = [T, ...E], D = {
	on: `${T}.on`,
	threshold: `${T}.threshold`,
	curves: `${T}.curves`
}, ne = (e) => `${E[e]}.thresholds`, re = (e) => `${E[e]}.draws`, O = (e) => `${E[e]}.sensor`, k = {
	min: 0,
	max: 1,
	sliderMax: .1,
	step: .001
}, ie = (e) => Number((Math.round(e / k.step) * k.step).toFixed(3)), A = 5;
function j() {
	return {
		on: !1,
		threshold: i,
		curves: o()
	};
}
var M = (e) => typeof e == "number" && Number.isFinite(e);
function ae(t) {
	let n = o();
	return !Array.isArray(t) || t.length !== e.length * 5 ? n : n.map((e, n) => e.map((e, r) => {
		let i = t[n * 5 + r];
		return M(i) ? Math.min(1, Math.max(0, i)) : e;
	}));
}
function N(e) {
	let t = j(), n = e[D.on], r = e[D.threshold];
	return {
		on: M(n) ? n > .5 : t.on,
		threshold: M(r) ? Math.min(k.max, Math.max(k.min, r)) : t.threshold,
		curves: ae(e[D.curves])
	};
}
function oe(e) {
	return {
		[D.on]: +!!e.on,
		[D.threshold]: e.threshold,
		[D.curves]: e.curves.flat()
	};
}
function P(e, n = h) {
	let r = {}, i = d(e.on, e.threshold);
	for (let a of t) {
		let t = Math.sqrt(n.gain);
		r[ne(a)] = i ? u(e.threshold, e.curves, a).map((e) => e * t) : [
			0,
			0,
			0,
			0,
			0
		], r[re(a)] = i ? A : 0, r[O(a)] = i && n.sensor !== "bayer" ? f[n.sensor] : void 0;
	}
	return r;
}
function se(e, t = h) {
	return {
		...oe(e),
		...P(e, t)
	};
}
var ce = (e, t) => Array.isArray(e) && Array.isArray(t) ? e.length === t.length && e.every((e, n) => e === t[n]) : e === t;
function le(e, t = h) {
	let n = P(N(e), t), r = P(j()), i = {};
	for (let [t, a] of Object.entries(n)) ce(t in e ? e[t] : r[t], a) || (i[t] = a);
	return Object.keys(i).length > 0 ? i : null;
}
function ue() {
	let e = {
		[D.on]: void 0,
		[D.threshold]: void 0,
		[D.curves]: void 0
	};
	for (let n of t) e[ne(n)] = void 0, e[re(n)] = void 0, e[O(n)] = void 0;
	return e;
}
function de(e) {
	return typeof e == "string" && e.startsWith("image/x-");
}
//#endregion
//#region src/photo.ts
function F(e) {
	return {
		isRaw: de(e?.mimeType),
		capture: {
			sensor: m(e?.exif?.cameraMake, e?.exif?.cameraModel),
			gain: g(e?.exif?.rawExposureBias)
		}
	};
}
function fe(e, t) {
	return t ? e.stores.useCatalogStore.getState().photos.find((e) => e.id === t) : void 0;
}
function pe(e) {
	let t = e.stores.useDevelopStore((e) => e.photoId);
	return F(e.stores.useCatalogStore((e) => t ? e.photos.find((e) => e.id === t) : void 0));
}
//#endregion
//#region src/glsl.ts
function me(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var I = me, { A: L, B: R, C: z, D: B, E: V, F: H, G: U } = _, he = -1e4, ge = "< -1000.0", W = (e) => `vec3(${e.map(I).join(", ")})`, G = (e) => W(b[e]), _e = (e) => W(v.map((t) => t[e])), K = `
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
`, ve = `${K}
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
function ye(e) {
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
    c = vec3(hat, removed, ${I(he)});
  }
}`;
}
function be(e) {
	return `
if (stageResult.z ${ge} && stageResult.y != 0.0) {
  vec3 x = rdLinear3(lin);
  float camera = dot(${G(e)}, x);
  vec3 denoised = x + (rdLower(rdLift(camera) - stageResult.y) - camera) * ${_e(e)};
  lin += uApplyBaseCurve ? rdBase3(denoised) - rdBase3(x) : denoised - x;
}`;
}
var xe = "\n{\n  lin = lin;\n}", Se = Math.ceil(f.bayer * 31 / A), Ce = [
	"red",
	"green",
	"blue"
];
function we() {
	return {
		id: T,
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
		glsl: xe,
		dormantWhen: { on: 0 },
		presetScope: "global"
	};
}
function Te(e) {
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
		id: E[e],
		name: `RAW Denoise ${Ce[e]}`,
		phase: "decode",
		priority: 5 + .1 * (e + 1),
		reads: "current",
		windowSafe: !0,
		uniforms: [
			t,
			n,
			r
		],
		passes: [{
			glsl: ye(e),
			helpers: ve,
			uniforms: [t, r],
			iterations: {
				key: "draws",
				max: A
			},
			reach: Se
		}],
		glsl: be(e),
		helpers: K,
		dormantWhen: { draws: 0 },
		presetScope: "global"
	};
}
function Ee() {
	return [we(), ...t.map(Te)];
}
//#endregion
//#region src/controller.ts
var q = null, J = [];
function Y() {
	if (!q) return;
	let e = q.stores.useDevelopStore.getState(), t = le(e.paramBag, F(fe(q, e.photoId)).capture);
	t && e.setDynParams(t);
}
function De(e) {
	q = e;
	for (let t of Ee()) e.registerProcessingStage(t);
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
function Oe() {
	for (let e of J) e();
	if (J = [], q) for (let e of te) q.unregisterProcessingStage(e);
	q = null;
}
function ke() {
	if (!q) return;
	let e = q.stores.useDevelopStore.getState();
	e.setDynParams(ue()), e.commitEdit("RAW denoise reset");
}
//#endregion
//#region src/rt.ts
var X, Z;
function Ae(e) {
	Z = e, X = e.react;
}
//#endregion
//#region src/Graph.tsx
var Q = 6, je = 64, Me = [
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
], Ne = .45;
function Pe(e) {
	let t = e.match(/\d+(?:\.\d+)?/g);
	return t !== null && t.length >= 3 && (Number(t[0]) + Number(t[1]) + Number(t[2])) / 765 >= .5;
}
function Fe(e) {
	let t = Pe(e) ? .6 : 1;
	return Me.map((e) => `rgb(${e.map((e) => Math.round(e * 255 * t)).join(",")})`);
}
var Ie = (e) => ({
	fg: e.textPrimary,
	all: e.textSecondary,
	channels: Fe(e.surface0),
	family: e.fontFamily,
	minSize: Number.parseFloat(e.textXs) || 9
}), Le = (e) => Math.min(1, Math.max(0, e));
function Re(e, t) {
	return e === 0 ? t.all : t.channels[e - 1];
}
function ze(e, t, n, r) {
	for (let i = 0; i < je; i++) {
		let a = i / 63, o = n(a), s = r(x(t, a));
		i === 0 ? e.moveTo(o, s) : e.lineTo(o, s);
	}
}
function Be(t, r, i, a, o, s, c, l) {
	let u = r - 12, d = i - 12, f = (e) => Q + e * u, p = (e) => Q + (1 - e) * d;
	t.clearRect(0, 0, r, i), t.lineWidth = 1, t.strokeStyle = l.fg, t.globalAlpha = .8, t.strokeRect(Q, Q, u, d), t.globalAlpha = .2;
	for (let e = 1; e < 8; e++) t.beginPath(), t.moveTo(f(e / 8), Q), t.lineTo(f(e / 8), Q + d), t.moveTo(Q, Q + e / 8 * d), t.lineTo(Q + u, Q + e / 8 * d), t.stroke();
	let m = a[o];
	if (s) {
		let e = S(m, s.x, 1, c), n = S(m, s.x, 0, c);
		t.beginPath(), ze(t, e, f, p);
		for (let e = 63; e >= 0; e--) {
			let r = e / 63;
			t.lineTo(f(r), p(x(n, r)));
		}
		t.closePath(), t.fillStyle = l.fg, t.globalAlpha = .15, t.fill();
	}
	t.lineWidth = 2;
	for (let n = 0; n < e.length; n++) {
		let r = (o + n + 1) % e.length;
		t.beginPath(), ze(t, a[r], f, p), t.strokeStyle = Re(r, l), t.globalAlpha = r === o ? 1 : .3, t.stroke();
	}
	t.lineWidth = 1, t.strokeStyle = l.fg, t.globalAlpha = .9;
	for (let e = 0; e < 5; e++) t.beginPath(), t.arc(f(n[e]), p(m[e]), 3, 0, 2 * Math.PI), t.stroke();
	s && (t.beginPath(), t.arc(f(s.x), p(x(m, s.x)), c * u, 0, 2 * Math.PI), t.globalAlpha = .5, t.stroke()), t.fillStyle = l.fg, t.globalAlpha = .75, t.font = `bold ${Math.max(l.minSize, Math.round(.08 * d))}px ${l.family}`, t.textAlign = "center", t.textBaseline = "middle";
	for (let [e, n] of [["coarse", Q + .04 * u], ["fine", Q + .96 * u]]) t.save(), t.translate(n, Q + d / 2), t.rotate(-Math.PI / 2), t.fillText(e, 0, 0), t.restore();
	t.fillText("smooth", Q + u / 2, Q + .08 * d), t.fillText("noisy", Q + u / 2, Q + .92 * d), t.globalAlpha = 1;
}
function Ve({ curves: t, selected: n, onChange: i, onCommit: a, title: o, disabled: c = !1 }) {
	let l = X.useRef(null), u = X.useRef(null), d = X.useRef(null), [f, p] = X.useState(240), [m, h] = X.useState(null), [g, _] = X.useState(C.initial), v = Z.ui.useResolvedTokens(), y = X.useRef(g);
	y.current = g;
	let b = X.useRef(c);
	b.current = c;
	let w = Math.round(f * .6);
	X.useEffect(() => {
		let e = u.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = e[0].contentRect.width;
			t > 0 && p(Math.round(t));
		});
		return t.observe(e), () => t.disconnect();
	}, []), X.useEffect(() => {
		c && (d.current = null, h(null));
	}, [c]), X.useEffect(() => {
		let e = l.current;
		if (!e) return;
		let t = (e) => {
			b.current || (e.preventDefault(), _(ee(y.current, Math.sign(e.deltaY))));
		};
		return e.addEventListener("wheel", t, { passive: !1 }), () => e.removeEventListener("wheel", t);
	}, []), X.useEffect(() => {
		let e = l.current, r = e?.getContext("2d");
		if (!e || !r) return;
		let i = window.devicePixelRatio || 1;
		e.width = f * i, e.height = w * i, r.setTransform(i, 0, 0, i, 0, 0), Be(r, f, w, t, n, m, g, Ie(v));
	}, [
		t,
		n,
		m,
		g,
		f,
		w,
		v
	]);
	let T = (e) => {
		let t = e.currentTarget.getBoundingClientRect(), n = t.width > 0 ? f / t.width : 1, r = t.height > 0 ? w / t.height : 1;
		return {
			x: Le(((e.clientX - t.left) * n - Q) / (f - 12)),
			y: Le(1 - ((e.clientY - t.top) * r - Q) / (w - 12))
		};
	};
	return /* @__PURE__ */ X.createElement("div", {
		ref: u,
		style: { width: "100%" }
	}, /* @__PURE__ */ X.createElement("canvas", {
		ref: l,
		role: "img",
		"aria-label": `Noise curve, ${e[n] === "all" ? "all channels" : e[n]}`,
		"aria-disabled": c,
		title: c ? void 0 : o,
		style: {
			width: f,
			height: w,
			display: "block",
			borderRadius: 4,
			background: Z.ui.tokens.surface0,
			touchAction: "none",
			cursor: Z.cursors.resolve(c ? "default" : "crosshair"),
			opacity: c ? Ne : 1
		},
		onPointerDown: (e) => {
			if (c || e.button !== 0) return;
			let r = T(e);
			e.currentTarget.setPointerCapture?.(e.pointerId), d.current = {
				start: s(t),
				x: r.x,
				pick: x(t[n], r.x) - r.y,
				moved: !1
			}, h(r);
		},
		onPointerMove: (e) => {
			if (c) return;
			let t = T(e), r = d.current;
			if (!r) {
				h(t);
				return;
			}
			let a = s(r.start);
			a[n] = S(r.start[n], r.x, t.y + r.pick, g), r.moved = !0, i(a), h({
				x: r.x,
				y: t.y
			});
		},
		onPointerUp: () => {
			let e = d.current;
			d.current = null, e?.moved && a();
		},
		onPointerLeave: () => {
			d.current || h(null);
		},
		onDoubleClick: () => {
			if (c) return;
			let e = s(t);
			e[n] = Array.from({ length: 5 }, () => r), i(e), a();
		}
	}));
}
//#endregion
//#region src/Panel.tsx
var He = "RAW denoise works on RAW photos only.", Ue = "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.", We = "curveTab", Ge = e.map((e, t) => ({
	value: String(t),
	label: e === "all" ? "All" : e
}));
function Ke() {
	let { Slider: e } = Z.components, { Toggle: t, SegmentedControl: n, Stack: r } = Z.ui, a = Z.develop.useParamScope(), { isRaw: o, capture: s } = pe(Z), [c, l] = X.useState(() => Z.settings.get(We, 0)), u = N(a.getParams()), d = (e) => a.setParams(se(e, s)), f = () => N(a.getParams());
	return /* @__PURE__ */ X.createElement(r, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ X.createElement("div", {
		"data-testid": "raw-denoise-controls",
		title: o ? void 0 : He
	}, /* @__PURE__ */ X.createElement(r, { gap: 6 }, /* @__PURE__ */ X.createElement(t, {
		checked: u.on,
		disabled: !o,
		label: "RAW denoise",
		onChange: (e) => {
			d({
				...f(),
				on: e
			}), a.commit(e ? "RAW denoise on" : "RAW denoise off");
		}
	}), /* @__PURE__ */ X.createElement(n, {
		size: "sm",
		disabled: !o,
		value: String(c),
		options: Ge,
		onChange: (e) => {
			l(Number(e)), Z.settings.set(We, Number(e));
		}
	}), /* @__PURE__ */ X.createElement(Ve, {
		curves: u.curves,
		selected: c,
		onChange: (e) => d({
			...f(),
			curves: e
		}),
		onCommit: () => a.commit("RAW denoise curve"),
		title: Ue,
		disabled: !o
	}), /* @__PURE__ */ X.createElement(e, {
		label: "Noise threshold",
		value: ie(u.threshold),
		min: k.min,
		max: k.sliderMax,
		step: k.step,
		defaultValue: i,
		disabled: !o,
		onChange: (e) => d({
			...f(),
			threshold: Math.min(k.max, Math.max(k.min, e))
		}),
		onCommit: () => a.commit("RAW denoise threshold")
	}))));
}
//#endregion
//#region src/index.tsx
var $ = `${w}.panel`;
function qe(e) {
	Ae(e), De(e), e.registerPanel({
		id: $,
		title: "RAW Denoise",
		component: Ke,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 6,
			width: 268
		},
		modules: ["develop"],
		onReset: ke
	});
}
function Je() {
	Oe();
}
//#endregion
export { $ as PANEL_ID, qe as activate, Je as deactivate };

//# sourceMappingURL=index.js.map