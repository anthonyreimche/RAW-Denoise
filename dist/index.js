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
function ae() {
	return {
		on: !1,
		threshold: i,
		curves: o()
	};
}
var j = (e) => typeof e == "number" && Number.isFinite(e);
function oe(t) {
	let n = o();
	return !Array.isArray(t) || t.length !== e.length * 5 ? n : n.map((e, n) => e.map((e, r) => {
		let i = t[n * 5 + r];
		return j(i) ? Math.min(1, Math.max(0, i)) : e;
	}));
}
function M(e) {
	let t = ae(), n = e[D.on], r = e[D.threshold];
	return {
		on: j(n) ? n > .5 : t.on,
		threshold: j(r) ? Math.min(k.max, Math.max(k.min, r)) : t.threshold,
		curves: oe(e[D.curves])
	};
}
function se(e) {
	return {
		[D.on]: +!!e.on,
		[D.threshold]: e.threshold,
		[D.curves]: e.curves.flat()
	};
}
function N(e, n = h) {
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
function ce(e, t = h) {
	return {
		...se(e),
		...N(e, t)
	};
}
var le = (e, t) => Array.isArray(e) && Array.isArray(t) ? e.length === t.length && e.every((e, n) => e === t[n]) : e === t;
function ue(e, t = h) {
	let n = N(M(e), t), r = N(ae()), i = {};
	for (let [t, a] of Object.entries(n)) le(t in e ? e[t] : r[t], a) || (i[t] = a);
	return Object.keys(i).length > 0 ? i : null;
}
function de() {
	let e = {
		[D.on]: void 0,
		[D.threshold]: void 0,
		[D.curves]: void 0
	};
	for (let n of t) e[ne(n)] = void 0, e[re(n)] = void 0, e[O(n)] = void 0;
	return e;
}
function fe(e) {
	return typeof e == "string" && e.startsWith("image/x-");
}
//#endregion
//#region src/photo.ts
function P(e) {
	return {
		isRaw: fe(e?.mimeType),
		capture: {
			sensor: m(e?.exif?.cameraMake, e?.exif?.cameraModel),
			gain: g(e?.exif?.rawExposureBias)
		}
	};
}
function pe(e, t) {
	return t ? e.stores.useCatalogStore.getState().photos.find((e) => e.id === t) : void 0;
}
function me(e) {
	let t = e.stores.useDevelopStore((e) => e.photoId);
	return P(e.stores.useCatalogStore((e) => t ? e.photos.find((e) => e.id === t) : void 0));
}
//#endregion
//#region src/glsl.ts
function he(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var F = he, { A: I, B: L, C: R, D: z, E: B, F: V, G: H } = _, ge = -1e4, _e = "< -1000.0", U = (e) => `vec3(${e.map(F).join(", ")})`, W = (e) => U(b[e]), ve = (e) => U(v.map((t) => t[e])), G = `
float rdLift(float x) { return sign(x) * sqrt(abs(x)); }
float rdLower(float y) { return sign(y) * y * y; }
float rdBase(float x) {
  float c = clamp(x, 0.0, 1.0);
  return c * ((${F(I)} * c + ${F(L)}) * c + ${F(R)}) / (((${F(z)} * c + ${F(B)}) * c + ${F(V)}) * c + ${F(H)})
       + max(x - 1.0, 0.0) + min(x, 0.0) * ${F(R / H)};
}
float rdUnbase(float y) {
  if (y >= 1.0) return y;
  if (y <= 0.0) return y * ${F(H / R)};
  float c = y * y;
  float a = ${F(I)} - y * ${F(z)};
  float b = ${F(L)} - y * ${F(B)};
  float k = ${F(R)} - y * ${F(V)};
  for (int i = 0; i < 6; i++) {
    float p = ((a * c + b) * c + k) * c - y * ${F(H)};
    float dp = (3.0 * a * c + 2.0 * b) * c + k;
    c = clamp(c - p / dp, 0.0, 1.0);
  }
  return c;
}
float rdLinear(float v) { return uApplyBaseCurve ? rdUnbase(v) : v; }
vec3 rdLinear3(vec3 v) { return vec3(rdLinear(v.r), rdLinear(v.g), rdLinear(v.b)); }
vec3 rdBase3(vec3 v) { return vec3(rdBase(v.r), rdBase(v.g), rdBase(v.b)); }
`, ye = `${G}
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
function be(e) {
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
        float v = first ? rdLift(dot(${W(e)}, rdLinear3(t))) : t.x;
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
    c = vec3(hat, removed, ${F(ge)});
  }
}`;
}
function xe(e) {
	return `
if (stageResult.z ${_e} && stageResult.y != 0.0) {
  vec3 x = rdLinear3(lin);
  float camera = dot(${W(e)}, x);
  vec3 denoised = x + (rdLower(rdLift(camera) - stageResult.y) - camera) * ${ve(e)};
  lin += uApplyBaseCurve ? rdBase3(denoised) - rdBase3(x) : denoised - x;
}`;
}
var Se = "\n{\n  lin = lin;\n}", Ce = Math.ceil(f.bayer * 31 / A), we = [
	"red",
	"green",
	"blue"
];
function Te() {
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
		glsl: Se,
		dormantWhen: { on: 0 },
		presetScope: "global"
	};
}
function Ee(e) {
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
		name: `RAW Denoise ${we[e]}`,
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
			glsl: be(e),
			helpers: ye,
			uniforms: [t, r],
			iterations: {
				key: "draws",
				max: A
			},
			reach: Ce
		}],
		glsl: xe(e),
		helpers: G,
		dormantWhen: { draws: 0 },
		presetScope: "global"
	};
}
function De() {
	return [Te(), ...t.map(Ee)];
}
//#endregion
//#region src/controller.ts
var K = null, q = [];
function J() {
	if (!K) return;
	let e = K.stores.useDevelopStore.getState(), t = ue(e.paramBag, P(pe(K, e.photoId)).capture);
	t && e.setDynParams(t);
}
function Oe(e) {
	K = e;
	for (let t of De()) e.registerProcessingStage(t);
	let t = e.stores.useDevelopStore, n = (e) => {
		let n = t.getState().photoId;
		return n ? e.find((e) => e.id === n) : void 0;
	};
	q = [t.subscribe((e, t) => {
		(e.paramBag !== t.paramBag || e.photoId !== t.photoId) && J();
	}), e.stores.useCatalogStore.subscribe((e, t) => {
		e.photos !== t.photos && n(e.photos) !== n(t.photos) && J();
	})], J();
}
function ke() {
	for (let e of q) e();
	if (q = [], K) for (let e of te) K.unregisterProcessingStage(e);
	K = null;
}
function Ae() {
	if (!K) return;
	let e = K.stores.useDevelopStore.getState();
	e.setDynParams(de()), e.commitEdit("RAW denoise reset");
}
//#endregion
//#region src/rt.ts
var Y, X;
function je(e) {
	X = e, Y = e.react;
}
//#endregion
//#region src/Graph.tsx
var Z = 6, Me = 3, Ne = 2, Pe = 64, Fe = [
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
], Ie = .45;
function Le(e) {
	let t = e.match(/\d+(?:\.\d+)?/g);
	return t !== null && t.length >= 3 && (Number(t[0]) + Number(t[1]) + Number(t[2])) / 765 >= .5;
}
function Re(e) {
	let t = Le(e) ? .6 : 1;
	return Fe.map((e) => `rgb(${e.map((e) => Math.round(e * 255 * t)).join(",")})`);
}
var Q = (e) => ({
	fg: e.textPrimary,
	all: e.textSecondary,
	channels: Re(e.surface0),
	family: e.fontFamily,
	minSize: Number.parseFloat(e.textXs) || 9
}), ze = (e) => Math.min(1, Math.max(0, e));
function Be(e, t, n) {
	let r = t - 12, i = Math.max(n, Math.round(.08 * r)), a = i + 4 + Me;
	return {
		left: a,
		pw: e - 2 * a,
		ph: r,
		labelSize: i
	};
}
function Ve(e, t) {
	return e === 0 ? t.all : t.channels[e - 1];
}
function He(e, t, n, r) {
	for (let i = 0; i < Pe; i++) {
		let a = i / 63, o = n(a), s = r(x(t, a));
		i === 0 ? e.moveTo(o, s) : e.lineTo(o, s);
	}
}
function Ue(t, r, i, a, o, s, c, l) {
	let { left: u, pw: d, ph: f, labelSize: p } = Be(r, i, l.minSize), m = (e) => u + e * d, h = (e) => Z + (1 - e) * f;
	t.clearRect(0, 0, r, i), t.lineWidth = 1, t.strokeStyle = l.fg, t.globalAlpha = .8, t.strokeRect(u, Z, d, f), t.globalAlpha = .2;
	for (let e = 1; e < 8; e++) t.beginPath(), t.moveTo(m(e / 8), Z), t.lineTo(m(e / 8), Z + f), t.moveTo(u, Z + e / 8 * f), t.lineTo(u + d, Z + e / 8 * f), t.stroke();
	let g = a[o];
	if (s) {
		let e = S(g, s.x, 1, c), n = S(g, s.x, 0, c);
		t.beginPath(), He(t, e, m, h);
		for (let e = 63; e >= 0; e--) {
			let r = e / 63;
			t.lineTo(m(r), h(x(n, r)));
		}
		t.closePath(), t.fillStyle = l.fg, t.globalAlpha = .15, t.fill();
	}
	t.lineWidth = 2;
	for (let n = 0; n < e.length; n++) {
		let r = (o + n + 1) % e.length;
		t.beginPath(), He(t, a[r], m, h), t.strokeStyle = Ve(r, l), t.globalAlpha = r === o ? 1 : .3, t.stroke();
	}
	t.lineWidth = 1, t.strokeStyle = l.fg, t.globalAlpha = .9;
	for (let e = 0; e < 5; e++) t.beginPath(), t.arc(m(n[e]), h(g[e]), Me, 0, 2 * Math.PI), t.stroke();
	s && (t.beginPath(), t.arc(m(s.x), h(x(g, s.x)), c * d, 0, 2 * Math.PI), t.globalAlpha = .5, t.stroke()), t.fillStyle = l.fg, t.globalAlpha = .75, t.font = `bold ${p}px ${l.family}`, t.textAlign = "center", t.textBaseline = "middle";
	for (let [e, n] of [["coarse", Ne + p / 2], ["fine", r - Ne - p / 2]]) t.save(), t.translate(n, Z + f / 2), t.rotate(-Math.PI / 2), t.fillText(e, 0, 0), t.restore();
	t.fillText("smooth", u + d / 2, Z + .08 * f), t.fillText("noisy", u + d / 2, Z + .92 * f), t.globalAlpha = 1;
}
function We({ curves: t, selected: n, onChange: i, onCommit: a, title: o, disabled: c = !1 }) {
	let l = Y.useRef(null), u = Y.useRef(null), d = Y.useRef(null), [f, p] = Y.useState(240), [m, h] = Y.useState(null), [g, _] = Y.useState(C.initial), v = X.ui.useResolvedTokens(), y = Y.useRef(g);
	y.current = g;
	let b = Y.useRef(c);
	b.current = c;
	let w = Math.round(f * .6);
	Y.useEffect(() => {
		let e = u.current;
		if (!e || typeof ResizeObserver > "u") return;
		let t = new ResizeObserver((e) => {
			let t = e[0].contentRect.width;
			t > 0 && p(Math.round(t));
		});
		return t.observe(e), () => t.disconnect();
	}, []), Y.useEffect(() => {
		c && (d.current = null, h(null));
	}, [c]), Y.useEffect(() => {
		let e = l.current;
		if (!e) return;
		let t = (e) => {
			b.current || (e.preventDefault(), _(ee(y.current, Math.sign(e.deltaY))));
		};
		return e.addEventListener("wheel", t, { passive: !1 }), () => e.removeEventListener("wheel", t);
	}, []), Y.useEffect(() => {
		let e = l.current, r = e?.getContext("2d");
		if (!e || !r) return;
		let i = window.devicePixelRatio || 1;
		e.width = f * i, e.height = w * i, r.setTransform(i, 0, 0, i, 0, 0), Ue(r, f, w, t, n, m, g, Q(v));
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
		let t = e.currentTarget.getBoundingClientRect(), n = t.width > 0 ? f / t.width : 1, r = t.height > 0 ? w / t.height : 1, { left: i, pw: a } = Be(f, w, Q(v).minSize);
		return {
			x: ze(((e.clientX - t.left) * n - i) / a),
			y: ze(1 - ((e.clientY - t.top) * r - Z) / (w - 12))
		};
	};
	return /* @__PURE__ */ Y.createElement("div", {
		ref: u,
		style: { width: "100%" }
	}, /* @__PURE__ */ Y.createElement("canvas", {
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
			background: X.ui.tokens.surface0,
			touchAction: "none",
			cursor: X.cursors.resolve(c ? "default" : "crosshair"),
			opacity: c ? Ie : 1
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
var Ge = "RAW denoise works on RAW photos only.", Ke = "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.", qe = "curveTab", Je = e.map((e, t) => ({
	value: String(t),
	label: e === "all" ? "All" : e
}));
function Ye() {
	let { Slider: e } = X.components, { Toggle: t, SegmentedControl: n, Stack: r } = X.ui, a = X.develop.useParamScope(), { isRaw: o, capture: s } = me(X), [c, l] = Y.useState(() => X.settings.get(qe, 0)), u = M(a.getParams()), d = (e) => a.setParams(ce(e, s)), f = () => M(a.getParams());
	return /* @__PURE__ */ Y.createElement(r, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ Y.createElement("div", {
		"data-testid": "raw-denoise-controls",
		title: o ? void 0 : Ge
	}, /* @__PURE__ */ Y.createElement(r, { gap: 6 }, /* @__PURE__ */ Y.createElement(t, {
		checked: u.on,
		disabled: !o,
		label: "RAW denoise",
		onChange: (e) => {
			d({
				...f(),
				on: e
			}), a.commit(e ? "RAW denoise on" : "RAW denoise off");
		}
	}), /* @__PURE__ */ Y.createElement(n, {
		size: "sm",
		disabled: !o,
		value: String(c),
		options: Je,
		onChange: (e) => {
			l(Number(e)), X.settings.set(qe, Number(e));
		}
	}), /* @__PURE__ */ Y.createElement(We, {
		curves: u.curves,
		selected: c,
		onChange: (e) => d({
			...f(),
			curves: e
		}),
		onCommit: () => a.commit("RAW denoise curve"),
		title: Ke,
		disabled: !o
	}), /* @__PURE__ */ Y.createElement(e, {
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
function Xe(e) {
	je(e), Oe(e), e.registerPanel({
		id: $,
		title: "RAW Denoise",
		component: Ye,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 6,
			width: 268
		},
		modules: ["develop"],
		onReset: Ae
	});
}
function Ze() {
	ke();
}
//#endregion
export { $ as PANEL_ID, Xe as activate, Ze as deactivate };

//# sourceMappingURL=index.js.map