// src/audio.ts
const TAU = Math.PI * 2;
/** Fast deterministic PRNG (mulberry32), returning floats in [0, 1). */
function mulberry32(seed) {
	let a = seed >>> 0 || 1;
	return () => {
		a = a + 0x6d2b79f5 >>> 0;
		let x = Math.imul(a ^ a >>> 15, 1 | a);
		x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
		return ((x ^ x >>> 14) >>> 0) / 4294967296;
	};
}
/** One-pole filter alpha coefficient for cutoff `hz` at sample rate `sr`. */
function onePoleAlpha(hz, sr) {
	if (!(hz > 0) || !(sr > 0)) return 1;
	const clamped = Math.min(hz, sr * .45);
	return 1 - Math.exp(-TAU * clamped / sr);
}
/** Smooth soft-saturation limiter preventing harsh digital clipping while preserving warmth. */
function softClipSample(x, knee = .85) {
	const ax = Math.abs(x);
	if (ax <= knee) return x;
	const headroom = Math.max(.05, 1 - knee);
	return Math.sign(x) * (knee + headroom * Math.tanh((ax - knee) / headroom));
}
function foleyDuration(layers) {
	let end = 0;
	for (const l of layers) {
		const t0 = l.t ?? 0;
		const len = l.kind === "noise" ? (l.a ?? .006) + (l.h ?? .01) + (l.d ?? .08) : l.kind === "bubbles" ? l.span + (l.durMax ?? .024) + .01 : (l.a ?? .002) + (l.d ?? .05);
		if (t0 + len > end) end = t0 + len;
	}
	return end;
}
function renderNoiseLayer(out, sr, l) {
	const a = Math.max(5e-4, l.a ?? .006);
	const h = Math.max(0, l.h ?? .01);
	const d = Math.max(.002, l.d ?? .08);
	const len = a + h + d;
	const i0 = Math.max(0, Math.round((l.t ?? 0) * sr));
	const n = Math.min(Math.ceil(len * sr), out.length - i0);
	if (n <= 0) return;
	const aN = Math.max(1, a * sr);
	const hN = h * sr;
	const dN = Math.max(1, d * sr);
	const vol = l.vol ?? .5;
	const color = l.color ?? "pink";
	const curve = l.curve ?? "exp";
	const rand = mulberry32(l.seed ?? 0x9e3779b9);
	let p0 = 0, p1 = 0, p2 = 0, brown = 0;
	const useBp = typeof l.bp === "number" && Number.isFinite(l.bp) && l.bp > 0;
	const bpMax = Math.max(20, sr * .32);
	const bp0 = useBp ? Math.max(20, Math.min(l.bp, bpMax)) : 0;
	const bp1 = useBp ? Math.max(20, Math.min(typeof l.bp1 === "number" && Number.isFinite(l.bp1) ? l.bp1 : bp0, bpMax)) : 0;
	const damp = 1 / Math.max(.35, Math.min(8, l.q ?? .85));
	let svfLow = 0, svfBand = 0, svfF = 0;
	const useLp = typeof l.lp === "number" && Number.isFinite(l.lp) && l.lp > 0;
	const lpMax = Math.max(20, sr * .45);
	const lp0 = useLp ? Math.max(20, Math.min(l.lp, lpMax)) : 0;
	const lp1 = useLp ? Math.max(20, Math.min(typeof l.lp1 === "number" && Number.isFinite(l.lp1) ? l.lp1 : lp0, lpMax)) : 0;
	let lpY = 0, lpK = 0;
	const hpA = typeof l.hp === "number" && l.hp > 0 ? Math.exp(-TAU * Math.min(l.hp, sr * .4) / sr) : 0;
	let hpX = 0, hpY = 0;
	for (let i = 0; i < n; i++) {
		const frac = i / n;
		const w = rand() * 2 - 1;
		let s;
		if (color === "pink") {
			p0 = .99765 * p0 + w * .099046;
			p1 = .963 * p1 + w * .2965164;
			p2 = .57 * p2 + w * 1.0526913;
			s = (p0 + p1 + p2 + w * .1848) * .22;
		} else if (color === "brown") {
			brown = .985 * brown + w * .095;
			s = brown * 1.9;
		} else s = w;
		if (useBp) {
			if ((i & 15) === 0) {
				const fc = bp0 * Math.pow(bp1 / bp0, frac);
				svfF = Math.min(.92, 2 * Math.sin(Math.PI * fc / sr));
			}
			svfLow += svfF * svfBand;
			const svfHigh = s - svfLow - damp * svfBand;
			svfBand += svfF * svfHigh;
			s = svfBand;
		}
		if (useLp) {
			if ((i & 15) === 0) lpK = onePoleAlpha(lp0 * Math.pow(lp1 / lp0, frac), sr);
			lpY += (s - lpY) * lpK;
			s = lpY;
		}
		if (hpA) {
			const y = hpA * (hpY + s - hpX);
			hpX = s;
			hpY = y;
			s = y;
		}
		let env;
		if (i < aN) {
			const u = i / aN;
			env = curve === "cosine" ? .5 - .5 * Math.cos(Math.PI * u) : u;
		} else if (i < aN + hN) env = 1;
		else {
			const u = Math.min(1, (i - aN - hN) / dN);
			if (curve === "cosine") {
				const c = .5 + .5 * Math.cos(Math.PI * u);
				env = c * c;
			} else {
				const r = 1 - u;
				env = r * r * r;
			}
		}
		out[i0 + i] += s * env * vol;
	}
}
function renderModalLayer(out, sr, l) {
	const a = Math.max(5e-4, l.a ?? .002);
	const d = Math.max(.004, l.d ?? .05);
	const len = a + d;
	const i0 = Math.max(0, Math.round((l.t ?? 0) * sr));
	const n = Math.min(Math.ceil(len * sr), out.length - i0);
	if (n <= 0) return;
	const aN = Math.max(1, a * sr);
	const dN = Math.max(1, d * sr);
	const f0 = Math.max(20, l.f);
	const f1 = Math.max(20, l.f1 ?? f0);
	const slideN = Math.max(1, (l.slide ?? len) * sr);
	const slideK = f0 === f1 ? 1 : Math.pow(f1 / f0, 1 / slideN);
	const vol = l.vol ?? .4;
	const harm2 = Math.max(0, Math.min(.5, l.harm2 ?? 0));
	let freq = f0;
	let ph = 0;
	for (let i = 0; i < n; i++) {
		if (i < slideN) freq *= slideK;
		ph += TAU * freq / sr;
		let s = Math.sin(ph);
		if (harm2 > 0) s += harm2 * Math.sin(ph * 2);
		let env;
		if (i < aN) env = .5 - .5 * Math.cos(Math.PI * (i / aN));
		else {
			const u = (i - aN) / dN;
			env = Math.exp(-4.6 * u) * (1 - u);
		}
		out[i0 + i] += s * env * vol;
	}
}
function renderBubbleLayer(out, sr, l) {
	const count = Math.max(1, Math.min(48, Math.floor(l.count)));
	const t0 = l.t ?? 0;
	const span = Math.max(.01, l.span);
	const fMin = Math.max(120, l.fMin);
	const fMax = Math.max(fMin, l.fMax);
	const rise = Math.max(1, Math.min(1.6, l.rise ?? 1.24));
	const dMin = Math.max(.004, l.durMin ?? .008);
	const dMax = Math.max(dMin, l.durMax ?? .022);
	const vol = l.vol ?? .22;
	const rand = mulberry32(l.seed ?? 726343225);
	for (let b = 0; b < count; b++) {
		const u = (b + .15 + rand() * .7) / count;
		const startSec = t0 + u * span;
		const bell = Math.sin(Math.PI * Math.min(1, Math.max(.05, u)));
		const f0 = fMin * Math.pow(fMax / fMin, rand());
		const f1 = f0 * (1 + (rise - 1) * (.65 + rand() * .7));
		const dur = dMin + rand() * (dMax - dMin);
		renderModalLayer(out, sr, {
			kind: "modal",
			t: startSec,
			f: f0,
			f1,
			slide: dur,
			a: .0018,
			d: dur,
			vol: vol * (.45 + .55 * rand()) * (.45 + .55 * bell)
		});
	}
}
/**
* Render a layered procedural foley sound into a mono Float32Array at `sr` Hz.
* Pure & deterministic: runs identically in browsers and Node.
*/
function renderFoley(layers, sr = 44100, opts = {}) {
	const dur = foleyDuration(layers);
	const total = Math.max(1, Math.ceil((dur + .015) * sr));
	const out = new Float32Array(total);
	for (const layer of layers) if (layer.kind === "noise") renderNoiseLayer(out, sr, layer);
	else if (layer.kind === "bubbles") renderBubbleLayer(out, sr, layer);
	else renderModalLayer(out, sr, layer);
	let dcX = 0, dcY = 0, maxAbs = 0;
	for (let i = 0; i < out.length; i++) {
		const x = out[i];
		const y = x - dcX + .995 * dcY;
		dcX = x;
		dcY = y;
		out[i] = y;
		const ay = Math.abs(y);
		if (ay > maxAbs) maxAbs = ay;
	}
	const targetPeak = opts.peak ?? .82;
	const clipKnee = opts.clip ?? .85;
	const scale = targetPeak > 0 && maxAbs > 1e-5 ? Math.min(2.2, targetPeak / maxAbs) : 1;
	for (let i = 0; i < out.length; i++) out[i] = softClipSample(out[i] * scale, clipKnee);
	return out;
}
/** Deterministically pre-render `count` acoustic variations of a foley builder (eliminates robotic repetition). */
function renderFoleyVariants(builder, count, sr = 44100, opts = {}) {
	const n = Math.max(1, Math.floor(count));
	const out = [];
	for (let i = 0; i < n; i++) out.push(renderFoley(builder(i), sr, opts));
	return out;
}
/** Non-repeating deterministic variant selector so consecutive steps/strokes always sound organic. */
function createVariantPicker(count, seed = 20903) {
	const n = Math.max(1, Math.floor(count));
	let rand = mulberry32(seed);
	let prev = -1;
	return {
		count: n,
		next() {
			if (n <= 1) return 0;
			let idx = Math.floor(rand() * n);
			if (idx === prev) idx = (idx + 1 + Math.floor(rand() * (n - 1))) % n;
			prev = idx;
			return idx;
		},
		reset() {
			rand = mulberry32(seed);
			prev = -1;
		}
	};
}
/** Compute distance attenuation & stereo pan from listener delta `(dx, dy)` in world tiles, or `null` if out of earshot. */
function spatialMix(dx, dy, near = 4, far = 13, farVol = .3, panSpan = 8) {
	const d = Math.hypot(dx, dy);
	if (d > far + 1) return null;
	return {
		vol: d <= near ? 1 : Math.max(farVol, 1 - (d - near) / Math.max(.001, far - near) * (1 - farVol)),
		pan: Math.max(-.5, Math.min(.5, dx / Math.max(.1, panSpan)))
	};
}
/** Encode mono Float32 samples (-1..1) as a standard 16-bit PCM WAV byte array (for Node preview / asset export). */
function encodeWavPcm16(samples, sr = 44100) {
	const n = samples.length;
	const buf = new ArrayBuffer(44 + n * 2);
	const v = new DataView(buf);
	const writeStr = (off, s) => {
		for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
	};
	writeStr(0, "RIFF");
	v.setUint32(4, 36 + n * 2, true);
	writeStr(8, "WAVE");
	writeStr(12, "fmt ");
	v.setUint32(16, 16, true);
	v.setUint16(20, 1, true);
	v.setUint16(22, 1, true);
	v.setUint32(24, sr, true);
	v.setUint32(28, sr * 2, true);
	v.setUint16(32, 2, true);
	v.setUint16(34, 16, true);
	writeStr(36, "data");
	v.setUint32(40, n * 2, true);
	for (let i = 0; i < n; i++) {
		const raw = samples[i];
		const c = Number.isFinite(raw) ? Math.max(-1, Math.min(1, raw)) : 0;
		v.setInt16(44 + i * 2, Math.round(c * 32767), true);
	}
	return new Uint8Array(buf);
}
/** Gentle hydrodynamic water paddle stroke: soft water wash + delicate Minnaert micro-bubbles (never wind-like or laser-like). */
function buildSwimStrokeFoley(variant = 0) {
	const v = (variant % 4 + 4) % 4;
	const fShift = [
		1,
		.92,
		1.07,
		.96
	][v];
	const dShift = [
		1,
		1.06,
		.95,
		1.02
	][v];
	const seedBase = 701 + v * 97;
	return [
		{
			kind: "noise",
			color: "brown",
			t: 0,
			a: .045 * dShift,
			h: .025 * dShift,
			d: .175 * dShift,
			curve: "cosine",
			vol: .36,
			bp: 460 * fShift,
			bp1: 230 * fShift,
			q: .9,
			lp: 950 * fShift,
			lp1: 480 * fShift,
			hp: 130,
			seed: seedBase
		},
		{
			kind: "noise",
			color: "pink",
			t: .022 * dShift,
			a: .042 * dShift,
			h: .02 * dShift,
			d: .175 * dShift,
			curve: "cosine",
			vol: .32,
			bp: 1050 * fShift,
			bp1: 440 * fShift,
			q: .85,
			lp: 1800 * fShift,
			lp1: 760 * fShift,
			hp: 300,
			seed: seedBase + 19
		},
		{
			kind: "bubbles",
			t: .024 * dShift,
			span: .19 * dShift,
			count: 9,
			fMin: 400 * fShift,
			fMax: 920 * fShift,
			rise: 1.18,
			durMin: .008,
			durMax: .018,
			vol: .08,
			seed: seedBase + 41
		}
	];
}
/** Soft character plunge into water: cozy liquid "plop" + frothy splash + shimmering water droplets. */
function buildDiveInFoley(variant = 0) {
	const v = (variant % 3 + 3) % 3;
	const fShift = [
		1,
		.94,
		1.06
	][v];
	const seedBase = 1103 + v * 131;
	return [
		{
			kind: "modal",
			t: 0,
			f: 250 * fShift,
			f1: 115 * fShift,
			slide: .052,
			a: .004,
			d: .068,
			vol: .24
		},
		{
			kind: "modal",
			t: .032,
			f: 330 * fShift,
			f1: 455 * fShift,
			slide: .026,
			a: .003,
			d: .032,
			vol: .16
		},
		{
			kind: "noise",
			color: "pink",
			t: .01,
			a: .014,
			h: .024,
			d: .23,
			curve: "exp",
			vol: .42,
			bp: 1280 * fShift,
			bp1: 460 * fShift,
			q: .85,
			lp: 2300 * fShift,
			lp1: 760 * fShift,
			hp: 260,
			seed: seedBase + 29
		},
		{
			kind: "bubbles",
			t: .035,
			span: .24,
			count: 11,
			fMin: 460 * fShift,
			fMax: 1380 * fShift,
			rise: 1.28,
			durMin: .007,
			durMax: .021,
			vol: .15,
			seed: seedBase + 53
		}
	];
}
/** Climbing out of water onto a wooden dock/deck: light wet wooden step + brief trickling droplets. */
function buildClimbOutFoley(variant = 0) {
	const v = (variant % 3 + 3) % 3;
	const fShift = [
		1,
		.95,
		1.05
	][v];
	const seedBase = 1409 + v * 113;
	return [
		{
			kind: "modal",
			t: 0,
			f: 265 * fShift,
			f1: 165 * fShift,
			slide: .024,
			a: .002,
			d: .034,
			vol: .26,
			harm2: .1
		},
		{
			kind: "noise",
			color: "pink",
			t: .012,
			a: .018,
			h: .012,
			d: .135,
			curve: "cosine",
			vol: .3,
			bp: 1220 * fShift,
			bp1: 520 * fShift,
			q: .95,
			lp: 1950 * fShift,
			lp1: 780 * fShift,
			hp: 280,
			seed: seedBase
		},
		{
			kind: "bubbles",
			t: .03,
			span: .14,
			count: 5,
			fMin: 560 * fShift,
			fMax: 1280 * fShift,
			rise: 1.24,
			durMin: .006,
			durMax: .015,
			vol: .11,
			seed: seedBase + 31
		}
	];
}
/** Warm wooden plank footstep (light wooden knock + soft step — never booming). */
function buildStepWoodFoley(variant = 0) {
	const v = (variant % 4 + 4) % 4;
	const fShift = [
		1,
		.92,
		1.08,
		.96
	][v];
	const seed = 2111 + v * 89;
	return [
		{
			kind: "modal",
			t: 0,
			f: 285 * fShift,
			f1: 175 * fShift,
			slide: .018,
			a: .0015,
			d: .026,
			vol: .34,
			harm2: .14
		},
		{
			kind: "modal",
			t: .001,
			f: 520 * fShift,
			f1: 360 * fShift,
			slide: .012,
			a: .001,
			d: .016,
			vol: .13
		},
		{
			kind: "noise",
			color: "pink",
			t: 0,
			a: .002,
			h: .003,
			d: .024,
			curve: "exp",
			vol: .28,
			bp: 1050 * fShift,
			bp1: 580 * fShift,
			q: .85,
			lp: 1650,
			hp: 220,
			seed
		}
	];
}
/** Soft grass / cherry meadow footstep (plush leafy brush + faint muted step). */
function buildStepGrassFoley(variant = 0) {
	const v = (variant % 4 + 4) % 4;
	const fShift = [
		1,
		.93,
		1.09,
		.97
	][v];
	const seed = 2503 + v * 97;
	return [{
		kind: "modal",
		t: 0,
		f: 165 * fShift,
		f1: 105 * fShift,
		slide: .02,
		a: .003,
		d: .024,
		vol: .14
	}, {
		kind: "noise",
		color: "pink",
		t: .002,
		a: .014,
		h: .008,
		d: .064,
		curve: "cosine",
		vol: .44,
		bp: 1320 * fShift,
		bp1: 740 * fShift,
		q: .78,
		lp: 2050,
		hp: 320,
		seed
	}];
}
/** Warm beach sand footstep (two overlapping soft fine-grain puffs). */
function buildStepSandFoley(variant = 0) {
	const v = (variant % 4 + 4) % 4;
	const fShift = [
		1,
		.92,
		1.07,
		.96
	][v];
	const seed = 2909 + v * 101;
	return [
		{
			kind: "modal",
			t: 0,
			f: 145 * fShift,
			f1: 92 * fShift,
			slide: .018,
			a: .003,
			d: .024,
			vol: .12
		},
		{
			kind: "noise",
			color: "pink",
			t: 0,
			a: .01,
			h: .006,
			d: .056,
			curve: "cosine",
			vol: .38,
			bp: 1580 * fShift,
			bp1: 880 * fShift,
			q: .88,
			lp: 2550,
			hp: 420,
			seed
		},
		{
			kind: "noise",
			color: "pink",
			t: .022,
			a: .01,
			h: .004,
			d: .058,
			curve: "exp",
			vol: .26,
			bp: 1850 * fShift,
			bp1: 960 * fShift,
			q: .92,
			lp: 2650,
			hp: 500,
			seed: seed + 17
		}
	];
}
/** Clean flagstone / cobble footstep (warm rounded pebble tap). */
function buildStepStoneFoley(variant = 0) {
	const v = (variant % 4 + 4) % 4;
	const fShift = [
		1,
		.93,
		1.08,
		.97
	][v];
	const seed = 3301 + v * 83;
	return [
		{
			kind: "modal",
			t: 0,
			f: 470 * fShift,
			f1: 290 * fShift,
			slide: .014,
			a: .001,
			d: .02,
			vol: .26
		},
		{
			kind: "modal",
			t: 0,
			f: 235 * fShift,
			f1: 145 * fShift,
			slide: .018,
			a: .001,
			d: .024,
			vol: .24
		},
		{
			kind: "noise",
			color: "pink",
			t: 0,
			a: .0015,
			h: .003,
			d: .022,
			curve: "exp",
			vol: .24,
			bp: 1520 * fShift,
			bp1: 920 * fShift,
			q: 1.05,
			lp: 2400,
			hp: 400,
			seed
		}
	];
}
/** Muffled carpet / rug / tatami footstep (soft cloth pad). */
function buildStepSoftFoley(variant = 0) {
	const v = (variant % 4 + 4) % 4;
	const fShift = [
		1,
		.94,
		1.06,
		.97
	][v];
	const seed = 3701 + v * 73;
	return [{
		kind: "modal",
		t: 0,
		f: 145 * fShift,
		f1: 92 * fShift,
		slide: .02,
		a: .004,
		d: .028,
		vol: .18
	}, {
		kind: "noise",
		color: "pink",
		t: 0,
		a: .01,
		h: .006,
		d: .048,
		curve: "cosine",
		vol: .34,
		lp: 760 * fShift,
		hp: 110,
		seed
	}];
}
/** MIDI note number -> frequency in Hz. */
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SYNTH_NOTE = {
	c: 0,
	d: 2,
	e: 4,
	f: 5,
	g: 7,
	a: 9,
	b: 11
};
/** Parse note name ('c5', 'g#4', 'bb3') -> MIDI number. */
function noteNum(s) {
	const m = /^([a-g])([#b]?)(-?\d)$/.exec(s);
	if (!m) throw new Error("note " + s);
	return SYNTH_NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (+m[3] + 1) * 12;
}
/** Parse note name -> frequency in Hz. */
const hz = (s) => midi(noteNum(s));
function synthRng(seed) {
	let h = seed >>> 0 || 1;
	return () => {
		h ^= h << 13;
		h ^= h >>> 17;
		h ^= h << 5;
		return (h >>> 0) / 4294967296 * 2 - 1;
	};
}
/** Render one chiptune/chime voice additively into `out` (Float32Array at `sr`). */
function synthVoice(out, sr, v) {
	const a = v.a ?? .003, h = v.h ?? .05, d = v.d ?? .1, len = a + h + d, i0 = Math.round((v.t ?? 0) * sr);
	const n = Math.min(Math.ceil(len * sr), out.length - i0), f0 = v.f, f1 = v.f1 ?? v.f, slideN = (v.slide ?? len) * sr, vol = v.vol ?? .5;
	const W = {
		sq: 0,
		tri: 1,
		saw: 2,
		sin: 3
	}[v.w ?? "sq"] ?? 4;
	const duty0 = v.duty ?? .5, dDuty = ((v.duty1 ?? duty0) - duty0) / (len * sr), vib = v.vib, arp = v.arp, punch = v.punch ?? 0;
	const lp0 = v.lp ?? 0, dLp = ((v.lp1 ?? lp0) - lp0) / (len * sr), hpA = v.hp ? Math.exp(-2 * Math.PI * v.hp / sr) : 0, q = v.bits ? Math.pow(2, v.bits - 1) : 0;
	const slideK = f0 === f1 ? 1 : Math.pow(f1 / f0, 1 / slideN), aN = a * sr, hN = h * sr, dN = d * sr;
	const vibW = vib ? TAU * vib[1] / sr : 0, vibD = vib ? vib[0] / 12 : 0, vib0 = vib ? (vib[2] ?? 0) * sr : 0;
	const rnd = synthRng(v.seed ?? 7);
	let ph = 0, nz = rnd(), lpY = 0, lpK = 0, hpX = 0, hpY = 0, fs = f0, mult = 1, ai = 0;
	for (let i = 0; i < n; i++) {
		if (i < slideN) fs *= slideK;
		if (arp && ai < arp.length && i >= arp[ai][0] * sr) mult = arp[ai++][1];
		let f = fs * mult;
		if (vib && i > vib0) f *= 1 + vibD * .693 * Math.sin(vibW * i);
		ph += f / sr;
		let s;
		if (ph >= 1) {
			ph -= Math.floor(ph);
			if (W === 4) nz = rnd();
		}
		if (W === 0) s = ph < duty0 + dDuty * i ? 1 : -1;
		else if (W === 1) s = Math.round((ph < .5 ? 4 * ph - 1 : 3 - 4 * ph) * 7.5) / 7.5;
		else if (W === 2) s = 2 * ph - 1;
		else if (W === 3) s = Math.sin(TAU * ph);
		else {
			if (f > sr / 2) nz = rnd();
			s = nz;
		}
		let e;
		if (i < aN) e = i / aN;
		else if (i < aN + hN) e = 1 + punch * (1 - (i - aN) / hN);
		else {
			const r = 1 - (i - aN - hN) / dN;
			e = r * r;
		}
		s *= e * vol;
		if (lp0) {
			if ((i & 31) === 0) lpK = 1 - Math.exp(-TAU * (lp0 + dLp * i) / sr);
			lpY += (s - lpY) * lpK;
			s = lpY;
		}
		if (hpA) {
			const y = hpA * (hpY + s - hpX);
			hpX = s;
			hpY = y;
			s = y;
		}
		if (q) s = Math.round(s * q) / q;
		out[i0 + i] += s;
	}
}
const voicesDuration = (vs) => Math.max(...vs.map((v) => (v.t ?? 0) + (v.a ?? .003) + (v.h ?? .05) + (v.d ?? .1)));
/** Sequence of notes (`[[note, beats], ...]`) at `step` seconds per beat, using `base` voice settings. */
const tune = (notes, step, base, t0 = 0) => {
	let t = t0;
	const out = [];
	for (const [n, b] of notes) {
		if (n) out.push({
			...base,
			t,
			f: hz(n),
			h: base.h ?? step * b * .6
		});
		t += step * b;
	}
	return out;
};
/** Render a list of synth voices to a soft-clipped mono Float32Array at `sr`. Pure. */
function renderVoices(vs, sr = 44100) {
	const out = new Float32Array(Math.ceil((voicesDuration(vs) + .01) * sr));
	for (const v of vs) synthVoice(out, sr, v);
	for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i]);
	return out;
}
export { buildClimbOutFoley, buildDiveInFoley, buildStepGrassFoley, buildStepSandFoley, buildStepSoftFoley, buildStepStoneFoley, buildStepWoodFoley, buildSwimStrokeFoley, createVariantPicker, encodeWavPcm16, hz, midi, mulberry32, noteNum, onePoleAlpha, renderFoley, renderFoleyVariants, renderVoices, softClipSample, spatialMix, synthVoice, tune };
