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
var x = {
	initial: 1 / 10,
	min: .2 / 5,
	max: 1
}, S = "raw-denoise", C = `${S}.params`, w = [
	`${S}.red`,
	`${S}.green`,
	`${S}.blue`
], te = [C, ...w], T = {
	on: `${C}.on`,
	threshold: `${C}.threshold`,
	curves: `${C}.curves`
}, E = (e) => `${w[e]}.thresholds`, D = (e) => `${w[e]}.draws`, O = (e) => `${w[e]}.sensor`, k = {
	min: 0,
	max: 1,
	sliderMax: .1,
	step: .001
}, ne = (e) => Number((Math.round(e / k.step) * k.step).toFixed(3)), A = 5;
function re() {
	return {
		on: !1,
		threshold: i,
		curves: o()
	};
}
var j = (e) => typeof e == "number" && Number.isFinite(e);
function ie(t) {
	let n = o();
	return !Array.isArray(t) || t.length !== e.length * 5 ? n : n.map((e, n) => e.map((e, r) => {
		let i = t[n * 5 + r];
		return j(i) ? Math.min(1, Math.max(0, i)) : e;
	}));
}
function M(e) {
	let t = re(), n = e[T.on], r = e[T.threshold];
	return {
		on: j(n) ? n > .5 : t.on,
		threshold: j(r) ? Math.min(k.max, Math.max(k.min, r)) : t.threshold,
		curves: ie(e[T.curves])
	};
}
function ae(e) {
	return {
		[T.on]: +!!e.on,
		[T.threshold]: e.threshold,
		[T.curves]: e.curves.flat()
	};
}
function N(e, n = h) {
	let r = {}, i = d(e.on, e.threshold);
	for (let a of t) {
		let t = Math.sqrt(n.gain);
		r[E(a)] = i ? u(e.threshold, e.curves, a).map((e) => e * t) : [
			0,
			0,
			0,
			0,
			0
		], r[D(a)] = i ? A : 0, r[O(a)] = i && n.sensor !== "bayer" ? f[n.sensor] : void 0;
	}
	return r;
}
function oe(e, t = h) {
	return {
		...ae(e),
		...N(e, t)
	};
}
var se = (e, t) => Array.isArray(e) && Array.isArray(t) ? e.length === t.length && e.every((e, n) => e === t[n]) : e === t;
function ce(e, t = h) {
	let n = N(M(e), t), r = N(re()), i = {};
	for (let [t, a] of Object.entries(n)) se(t in e ? e[t] : r[t], a) || (i[t] = a);
	return Object.keys(i).length > 0 ? i : null;
}
function le() {
	let e = {
		[T.on]: void 0,
		[T.threshold]: void 0,
		[T.curves]: void 0
	};
	for (let n of t) e[E(n)] = void 0, e[D(n)] = void 0, e[O(n)] = void 0;
	return e;
}
function ue(e) {
	return typeof e == "string" && e.startsWith("image/x-");
}
//#endregion
//#region src/photo.ts
function P(e) {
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
function F(e) {
	let t = e.stores.useDevelopStore((e) => e.photoId);
	return P(e.stores.useCatalogStore((e) => t ? e.photos.find((e) => e.id === t) : void 0));
}
//#endregion
//#region src/glsl.ts
function fe(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var I = fe, { A: L, B: R, C: z, D: B, E: V, F: H, G: U } = g, pe = -1e4, me = "< -1000.0", W = (e) => `vec3(${e.map(I).join(", ")})`, G = (e) => W(y[e]), he = (e) => W(_.map((t) => t[e])), K = `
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
`, ge = `${K}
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
function _e(e) {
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
    c = vec3(hat, removed, ${I(pe)});
  }
}`;
}
function ve(e) {
	return `
if (stageResult.z ${me} && stageResult.y != 0.0) {
  vec3 x = rdLinear3(lin);
  float camera = dot(${G(e)}, x);
  vec3 denoised = x + (rdLower(rdLift(camera) - stageResult.y) - camera) * ${he(e)};
  lin += uApplyBaseCurve ? rdBase3(denoised) - rdBase3(x) : denoised - x;
}`;
}
var ye = "\n{\n  lin = lin;\n}", be = Math.ceil(f.bayer * 31 / A), xe = [
	"red",
	"green",
	"blue"
];
function Se() {
	return {
		id: C,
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
		glsl: ye,
		dormantWhen: { on: 0 },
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
		id: w[e],
		name: `RAW Denoise ${xe[e]}`,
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
			glsl: _e(e),
			helpers: ge,
			uniforms: [t, r],
			iterations: {
				key: "draws",
				max: A
			},
			reach: be
		}],
		glsl: ve(e),
		helpers: K,
		computeUniforms: ({ photo: t, paramBag: n }) => {
			let r = N(M(n), P(t).capture);
			return {
				thresholds: r[E(e)],
				draws: r[D(e)],
				sensor: r[O(e)] ?? f.bayer
			};
		},
		dormantWhen: { draws: 0 },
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
	let e = q.stores.useDevelopStore.getState(), t = ce(e.paramBag, P(de(q, e.photoId)).capture);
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
	if (J = [], q) for (let e of te) q.unregisterProcessingStage(e);
	q = null;
}
function De() {
	if (!q) return;
	let e = q.stores.useDevelopStore.getState();
	e.setDynParams(le()), e.commitEdit("RAW denoise reset", { detail: "All settings" });
}
//#endregion
//#region src/rt.ts
var X, Z;
function Oe(e) {
	Z = e, X = e.react;
}
//#endregion
//#region src/Panel.tsx
var ke = "RAW denoise works on RAW photos only.", Ae = "Drag the graph to shape the strength from coarse to fine detail; the wheel sets how wide a drag reaches; double-click resets the curve.", je = "curveTab", Me = e.map((e, t) => ({
	value: String(t),
	label: e === "all" ? "All" : e
})), Q = e.map((e) => e === "all" ? "all channels" : e), $ = {
	left: "coarse",
	right: "fine",
	top: "smooth",
	bottom: "noisy"
}, Ne = [x.min, x.max], Pe = (e, t) => b(t, e);
function Fe() {
	let { BandCurveEditor: t, Slider: a } = Z.components, { SegmentedControl: o, Stack: c } = Z.ui, l = Z.develop.useParamScope(), u = Z.i18n.useT(), { isRaw: d, capture: f } = F(Z), [p, m] = X.useState(() => Z.settings.get(je, 0)), [h, ee] = X.useState(x.initial), g = Z.ui.useResolvedTokens(), _ = M(l.getParams()), v = (e) => l.setParams(oe(e, f)), y = () => M(l.getParams()), b = (e, t) => {
		let n = s(y().curves);
		n[t] = e, v({
			...y(),
			curves: n
		});
	}, S = [
		void 0,
		g.labelRed,
		g.labelGreen,
		g.labelBlue
	], C = e.map((e, t) => ({
		values: _.curves[t],
		label: t === 0 ? u(Q[t]) : Q[t],
		color: S[t],
		baseline: r,
		evaluate: Pe
	}));
	return /* @__PURE__ */ X.createElement(c, {
		gap: 6,
		style: { padding: 12 }
	}, /* @__PURE__ */ X.createElement(o, {
		size: "sm",
		disabled: !d,
		value: String(p),
		options: Me.map((e, t) => t === 0 ? {
			...e,
			label: u(e.label)
		} : e),
		onChange: (e) => {
			m(Number(e)), Z.settings.set(je, Number(e));
		}
	}), /* @__PURE__ */ X.createElement(t, {
		label: p === 0 ? u("Noise curve, all channels") : u("Noise curve, {channel}", { channel: Q[p] }),
		positions: n,
		curves: C,
		active: p,
		radius: h,
		radiusBounds: Ne,
		onRadiusChange: ee,
		labels: {
			left: u($.left),
			right: u($.right),
			top: u($.top),
			bottom: u($.bottom)
		},
		onChange: b,
		onCommit: (e, t) => l.commit("RAW denoise curve", { detail: Q[t] }),
		onReset: (e) => {
			b(n.map(() => r), e), l.commit("RAW denoise curve", { detail: Q[e] });
		},
		title: u(Ae),
		disabled: !d
	}), /* @__PURE__ */ X.createElement(a, {
		label: u("Noise threshold"),
		value: ne(_.threshold),
		min: k.min,
		max: k.sliderMax,
		step: k.step,
		defaultValue: i,
		disabled: !d,
		onChange: (e) => v({
			...y(),
			threshold: Math.min(k.max, Math.max(k.min, e))
		}),
		onCommit: () => l.commit("RAW denoise threshold")
	}));
}
//#endregion
//#region src/index.tsx
var Ie = `${S}.panel`;
function Le(e) {
	Oe(e), Te(e), e.registerPanel({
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
		onReset: De,
		switch: {
			param: T.on,
			useDisabled: () => {
				let t = e.i18n.useT();
				return F(e).isRaw ? void 0 : t(ke);
			}
		}
	});
}
function Re() {
	Ee();
}
//#endregion
export { Ie as PANEL_ID, Le as activate, Re as deactivate };

//# sourceMappingURL=index.js.map