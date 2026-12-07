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
var S = {
	initial: 1 / 10,
	min: .2 / 5,
	max: 1
}, C = "raw-denoise", w = `${C}.params`, T = [
	`${C}.red`,
	`${C}.green`,
	`${C}.blue`
], ee = [w, ...T], E = {
	on: `${w}.on`,
	threshold: `${w}.threshold`,
	curves: `${w}.curves`
}, D = (e) => `${T[e]}.thresholds`, O = (e) => `${T[e]}.draws`, k = (e) => `${T[e]}.sensor`, A = {
	min: 0,
	max: 1,
	sliderMax: .1,
	step: .001
}, te = (e) => Number((Math.round(e / A.step) * A.step).toFixed(3)), j = 5;
function ne() {
	return {
		on: !1,
		threshold: i,
		curves: o()
	};
}
var M = (e) => typeof e == "number" && Number.isFinite(e);
function re(t) {
	let n = o();
	return !Array.isArray(t) || t.length !== e.length * 5 ? n : n.map((e, n) => e.map((e, r) => {
		let i = t[n * 5 + r];
		return M(i) ? Math.min(1, Math.max(0, i)) : e;
	}));
}
function N(e) {
	let t = ne(), n = e[E.on], r = e[E.threshold];
	return {
		on: M(n) ? n > .5 : t.on,
		threshold: M(r) ? Math.min(A.max, Math.max(A.min, r)) : t.threshold,
		curves: re(e[E.curves])
	};
}
function ie(e) {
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
function ae(e, t = h) {
	return {
		...ie(e),
		...P(e, t)
	};
}
var oe = (e, t) => Array.isArray(e) && Array.isArray(t) ? e.length === t.length && e.every((e, n) => e === t[n]) : e === t;
function se(e, t = h) {
	let n = P(N(e), t), r = P(ne()), i = {};
	for (let [t, a] of Object.entries(n)) oe(t in e ? e[t] : r[t], a) || (i[t] = a);
	return Object.keys(i).length > 0 ? i : null;
}
function ce() {
	let e = {
		[E.on]: void 0,
		[E.threshold]: void 0,
		[E.curves]: void 0
	};
	for (let n of t) e[D(n)] = void 0, e[O(n)] = void 0, e[k(n)] = void 0;
	return e;
}
function le(e) {
	return typeof e == "string" && e.startsWith("image/x-");
}
//#endregion
//#region src/photo.ts
function F(e) {
	return {
		isRaw: le(e?.mimeType),
		capture: {
			sensor: m(e?.exif?.cameraMake, e?.exif?.cameraModel),
			gain: g(e?.exif?.rawExposureBias)
		}
	};
}
function ue(e, t) {
	return t ? e.stores.useCatalogStore.getState().photos.find((e) => e.id === t) : void 0;
}
function I(e) {
	let t = e.stores.useDevelopStore((e) => e.photoId);
	return F(e.stores.useCatalogStore((e) => t ? e.photos.find((e) => e.id === t) : void 0));
}
//#endregion
//#region src/glsl.ts
function de(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var L = de, { A: R, B: z, C: B, D: V, E: H, F: U, G: W } = _, fe = -1e4, pe = "< -1000.0", G = (e) => `vec3(${e.map(L).join(", ")})`, K = (e) => G(b[e]), me = (e) => G(v.map((t) => t[e])), q = `
float rdLift(float x) { return sign(x) * sqrt(abs(x)); }
float rdLower(float y) { return sign(y) * y * y; }
float rdBase(float x) {
  float c = clamp(x, 0.0, 1.0);
  return c * ((${L(R)} * c + ${L(z)}) * c + ${L(B)}) / (((${L(V)} * c + ${L(H)}) * c + ${L(U)}) * c + ${L(W)})
       + max(x - 1.0, 0.0) + min(x, 0.0) * ${L(B / W)};
}
float rdUnbase(float y) {
  if (y >= 1.0) return y;
  if (y <= 0.0) return y * ${L(W / B)};
  float c = y * y;
  float a = ${L(R)} - y * ${L(V)};
  float b = ${L(z)} - y * ${L(H)};
  float k = ${L(B)} - y * ${L(U)};
  for (int i = 0; i < 6; i++) {
    float p = ((a * c + b) * c + k) * c - y * ${L(W)};
    float dp = (3.0 * a * c + 2.0 * b) * c + k;
    c = clamp(c - p / dp, 0.0, 1.0);
  }
  return c;
}
float rdLinear(float v) { return uApplyBaseCurve ? rdUnbase(v) : v; }
vec3 rdLinear3(vec3 v) { return vec3(rdLinear(v.r), rdLinear(v.g), rdLinear(v.b)); }
vec3 rdBase3(vec3 v) { return vec3(rdBase(v.r), rdBase(v.g), rdBase(v.b)); }
`, he = `${q}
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
function ge(e) {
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
        float v = first ? rdLift(dot(${K(e)}, rdLinear3(t))) : t.x;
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
    c = vec3(hat, removed, ${L(fe)});
  }
}`;
}
function _e(e) {
	return `
if (stageResult.z ${pe} && stageResult.y != 0.0) {
  vec3 x = rdLinear3(lin);
  float camera = dot(${K(e)}, x);
  vec3 denoised = x + (rdLower(rdLift(camera) - stageResult.y) - camera) * ${me(e)};
  lin += uApplyBaseCurve ? rdBase3(denoised) - rdBase3(x) : denoised - x;
}`;
}
var ve = "\n{\n  lin = lin;\n}", ye = Math.ceil(f.bayer * 31 / j), be = [
	"red",
	"green",
	"blue"
];
function xe() {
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
		glsl: ve,
		dormantWhen: { on: 0 },
		presetScope: "global"
	};
}
function Se(e) {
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
		],
		computed: !0
	}, n = {
		key: "draws",
		glslType: "int",
		default: 0,
		computed: !0
	}, r = {
		key: "sensor",
		glslType: "float",
		default: f.bayer,
		computed: !0
	};
	return {
		id: T[e],
		name: `RAW Denoise ${be[e]}`,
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
			glsl: ge(e),
			helpers: he,
			uniforms: [t, r],
			iterations: {
				key: "draws",
				max: j
			},
			reach: ye
		}],
		glsl: _e(e),
		helpers: q,
		computeUniforms: ({ photo: t, paramBag: n }) => {
			let r = P(N(n), F(t).capture);
			return {
				thresholds: r[D(e)],
				draws: r[O(e)],
				sensor: r[k(e)] ?? f.bayer
			};
		},
		dormantWhen: { draws: 0 },
		presetScope: "global"
	};
}
function Ce() {
	return [xe(), ...t.map(Se)];
}
//#endregion
//#region src/controller.ts
var J = null, Y = [];
function X() {
	if (!J) return;
	let e = J.stores.useDevelopStore.getState(), t = se(e.paramBag, F(ue(J, e.photoId)).capture);
	t && e.setDynParams(t);
}
function we(e) {
	J = e;
	for (let t of Ce()) e.registerProcessingStage(t);
	let t = e.stores.useDevelopStore, n = (e) => {
		let n = t.getState().photoId;
		return n ? e.find((e) => e.id === n) : void 0;
	};
	Y = [t.subscribe((e, t) => {
		(e.paramBag !== t.paramBag || e.photoId !== t.photoId) && X();
	}), e.stores.useCatalogStore.subscribe((e, t) => {
		e.photos !== t.photos && n(e.photos) !== n(t.photos) && X();
	})], X();
}
function Te() {
	for (let e of Y) e();
	if (Y = [], J) for (let e of ee) J.unregisterProcessingStage(e);
	J = null;
}
function Ee() {
	if (!J) return;
	let e = J.stores.useDevelopStore.getState();
	e.setDynParams(ce()), e.commitEdit("RAW denoise reset", { detail: "All settings" });
}
//#endregion
//#region src/rt.ts
var Z, Q;
function De(e) {
	Q = e, Z = e.react;
}
//#endregion
//#region src/Panel.tsx
var Oe = "RAW denoise works on RAW photos only.", ke = "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.", Ae = "curveTab", je = e.map((e, t) => ({
	value: String(t),
	label: e === "all" ? "All" : e
})), $ = e.map((e) => e === "all" ? "all channels" : e), Me = {
	left: "coarse",
	right: "fine",
	top: "smooth",
	bottom: "noisy"
}, Ne = [S.min, S.max], Pe = (e, t) => x(t, e);
function Fe() {
	let { BandCurveEditor: t, Slider: a } = Q.components, { SegmentedControl: o, Stack: c } = Q.ui, l = Q.develop.useParamScope(), { isRaw: u, capture: d } = I(Q), [f, p] = Z.useState(() => Q.settings.get(Ae, 0)), [m, h] = Z.useState(S.initial), g = Q.ui.useResolvedTokens(), _ = N(l.getParams()), v = (e) => l.setParams(ae(e, d)), y = () => N(l.getParams()), b = (e, t) => {
		let n = s(y().curves);
		n[t] = e, v({
			...y(),
			curves: n
		});
	}, x = [
		void 0,
		g.labelRed,
		g.labelGreen,
		g.labelBlue
	], C = e.map((e, t) => ({
		values: _.curves[t],
		label: $[t],
		color: x[t],
		baseline: r,
		evaluate: Pe
	}));
	return /* @__PURE__ */ Z.createElement(c, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ Z.createElement(o, {
		size: "sm",
		disabled: !u,
		value: String(f),
		options: je,
		onChange: (e) => {
			p(Number(e)), Q.settings.set(Ae, Number(e));
		}
	}), /* @__PURE__ */ Z.createElement(t, {
		label: `Noise curve, ${$[f]}`,
		positions: n,
		curves: C,
		active: f,
		radius: m,
		radiusBounds: Ne,
		onRadiusChange: h,
		labels: Me,
		onChange: b,
		onCommit: (e, t) => l.commit("RAW denoise curve", { detail: $[t] }),
		onReset: (e) => {
			b(n.map(() => r), e), l.commit("RAW denoise curve", { detail: $[e] });
		},
		title: ke,
		disabled: !u
	}), /* @__PURE__ */ Z.createElement(a, {
		label: "Noise threshold",
		value: te(_.threshold),
		min: A.min,
		max: A.sliderMax,
		step: A.step,
		defaultValue: i,
		disabled: !u,
		onChange: (e) => v({
			...y(),
			threshold: Math.min(A.max, Math.max(A.min, e))
		}),
		onCommit: () => l.commit("RAW denoise threshold")
	}));
}
//#endregion
//#region src/index.tsx
var Ie = `${C}.panel`;
function Le(e) {
	De(e), we(e), e.registerPanel({
		id: Ie,
		title: "RAW Denoise",
		component: Fe,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 6,
			width: 268
		},
		modules: ["develop"],
		onReset: Ee,
		switch: {
			param: E.on,
			useDisabled: () => I(e).isRaw ? void 0 : Oe
		}
	});
}
function Re() {
	Te();
}
//#endregion
export { Ie as PANEL_ID, Le as activate, Re as deactivate };

//# sourceMappingURL=index.js.map