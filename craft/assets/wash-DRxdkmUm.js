import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { c as parseHexRgb, d as rgbToHex, o as encodePngRgba } from "./pixel-Ca9yOdNe.js";
// src/wash.ts
var wash_exports = /* @__PURE__ */ __exportAll({
	countKeyTintedPixels: () => countKeyTintedPixels,
	createKeyTintTest: () => createKeyTintTest,
	encodeApngRgba: () => encodeApngRgba,
	measureBlockGrid: () => measureBlockGrid,
	packWashFrames: () => packWashFrames,
	renderPoseCard: () => renderPoseCard,
	renderWashPreview: () => renderWashPreview,
	sliceSheetFrames: () => sliceSheetFrames,
	washPixelSheet: () => washPixelSheet
});
function hueSatVal(r, g, b) {
	const mx = Math.max(r, g, b);
	const d = mx - Math.min(r, g, b);
	let h = 0;
	if (d > 0) {
		if (mx === r) h = (g - b) / d % 6;
		else if (mx === g) h = (b - r) / d + 2;
		else h = (r - g) / d + 4;
		h *= 60;
		if (h < 0) h += 360;
	}
	return [
		h,
		mx === 0 ? 0 : d / mx,
		mx / 255
	];
}
/** Build a test for "this colour is the key colour or a tint/shade of it". */
function createKeyTintTest(key, tolerance = 72, hueTolerance = 25) {
	const [kh, ks, kv] = hueSatVal(key[0], key[1], key[2]);
	const chromatic = ks >= .35 && kv >= .25;
	const tol2 = tolerance * tolerance;
	return (r, g, b) => {
		const dr = r - key[0];
		const dg = g - key[1];
		const db = b - key[2];
		if (dr * dr + dg * dg + db * db <= tol2) return true;
		if (!chromatic) return false;
		const [h, s, v] = hueSatVal(r, g, b);
		if (s < .45 || s * v < .25) return false;
		const dh = Math.abs(h - kh);
		return Math.min(dh, 360 - dh) <= hueTolerance;
	};
}
/** A weaker test: any clearly coloured pixel whose hue leans towards the key (a dark outline that soaked up key colour). */
function createSoftTintTest(key, hueTolerance) {
	const [kh, ks, kv] = hueSatVal(key[0], key[1], key[2]);
	if (ks < .35 || kv < .25) return null;
	return (r, g, b) => {
		if (Math.max(r, g, b) - Math.min(r, g, b) < 20) return false;
		const [h, s] = hueSatVal(r, g, b);
		if (s < .4) return false;
		const dh = Math.abs(h - kh);
		return Math.min(dh, 360 - dh) <= hueTolerance + 20;
	};
}
function detectBorderKey(rgba, w, h) {
	const t = Math.max(1, Math.round(Math.min(w, h) * .02));
	const bins = /* @__PURE__ */ new Uint32Array(4096);
	const sums = /* @__PURE__ */ new Float64Array(12288);
	let clear = 0;
	let total = 0;
	const visit = (x, y) => {
		const i = (y * w + x) * 4;
		total++;
		if (rgba[i + 3] < 128) {
			clear++;
			return;
		}
		const bin = rgba[i] >> 4 << 8 | rgba[i + 1] >> 4 << 4 | rgba[i + 2] >> 4;
		bins[bin] = bins[bin] + 1;
		sums[bin * 3] = sums[bin * 3] + rgba[i];
		sums[bin * 3 + 1] = sums[bin * 3 + 1] + rgba[i + 1];
		sums[bin * 3 + 2] = sums[bin * 3 + 2] + rgba[i + 2];
	};
	for (let y = 0; y < h; y++) {
		const edgeRow = y < t || y >= h - t;
		for (let x = 0; x < w; x++) if (edgeRow || x < t || x >= w - t) visit(x, y);
		else if (x === t) x = w - t - 1;
	}
	if (clear * 2 > total) return {
		key: null,
		transparent: true
	};
	let best = 0;
	for (let i = 1; i < 4096; i++) if (bins[i] > bins[best]) best = i;
	const n = Math.max(1, bins[best]);
	return {
		key: [
			Math.round(sums[best * 3] / n),
			Math.round(sums[best * 3 + 1] / n),
			Math.round(sums[best * 3 + 2] / n)
		],
		transparent: false
	};
}
/**
* Edge strength per boundary coordinate along one axis inside a rectangle.
* `out[i]` = colour change between pixel `i - 1` and pixel `i` (rect-relative), summed across the other axis.
*/
function edgeProfile(rgba, w, bg, x0, y0, x1, y1, axis) {
	const n = axis === 0 ? x1 - x0 : y1 - y0;
	const out = new Float64Array(n + 1);
	const step = axis === 0 ? 1 : w;
	const xs = axis === 0 ? x0 + 1 : x0;
	const ys = axis === 1 ? y0 + 1 : y0;
	for (let y = ys; y < y1; y++) for (let x = xs; x < x1; x++) {
		const p = y * w + x;
		const q = p - step;
		if (bg && bg[p] === 1 && bg[q] === 1) continue;
		const i = p * 4;
		const j = q * 4;
		const d = Math.abs(rgba[i] - rgba[j]) + Math.abs(rgba[i + 1] - rgba[j + 1]) + Math.abs(rgba[i + 2] - rgba[j + 2]) + Math.abs(rgba[i + 3] - rgba[j + 3]);
		const k = axis === 0 ? x - x0 : y - y0;
		out[k] = out[k] + d;
	}
	const sorted = Float64Array.from(out).sort();
	const floor = sorted[sorted.length >> 1];
	for (let i = 0; i < out.length; i++) out[i] = Math.max(0, out[i] - floor);
	return out;
}
function combResponse(g, period) {
	const wv = 2 * Math.PI / period;
	let re = 0;
	let im = 0;
	for (let i = 0; i < g.length; i++) {
		const v = g[i];
		if (v === 0) continue;
		re += v * Math.cos(wv * i);
		im += v * Math.sin(wv * i);
	}
	return [Math.hypot(re, im), Math.atan2(im, re)];
}
/** Find the block period in `[lo, hi]` whose lattice carries the most edge energy; refine to sub-pixel precision. */
function fitPeriod(g, lo, hi, resolveMultiples) {
	let total = 0;
	for (let i = 0; i < g.length; i++) total += g[i];
	if (total <= 0 || hi <= lo) return {
		period: Math.max(1, lo),
		phase: 0,
		coherence: 0
	};
	const ratio = 1.004;
	let best = lo;
	let bestMag = -1;
	for (let p = lo; p <= hi; p *= ratio) {
		const m = combResponse(g, p)[0];
		if (m > bestMag) {
			bestMag = m;
			best = p;
		}
	}
	const refine = (centre) => {
		let a = centre / (ratio * ratio);
		let b = centre * ratio * ratio;
		for (let it = 0; it < 28; it++) {
			const m1 = a + (b - a) * .382;
			const m2 = a + (b - a) * .618;
			if (combResponse(g, m1)[0] < combResponse(g, m2)[0]) a = m1;
			else b = m2;
		}
		const p = (a + b) / 2;
		return [p, combResponse(g, p)[0]];
	};
	let [period, mag] = refine(best);
	if (resolveMultiples) for (let k = Math.floor(hi / period); k >= 2; k--) {
		let cand = period * k;
		let candMag = -1;
		for (let p = cand / 1.03; p <= Math.min(hi, cand * 1.03); p *= 1.002) {
			const m = combResponse(g, p)[0];
			if (m > candMag) {
				candMag = m;
				cand = p;
			}
		}
		if (candMag >= .62 * mag) {
			[period, mag] = refine(cand);
			break;
		}
	}
	let phase = combResponse(g, period)[1] / (2 * Math.PI) * period;
	phase -= Math.floor(phase / period) * period;
	return {
		period,
		phase,
		coherence: mag / total
	};
}
/**
* Fit block boundaries along one axis: a regular lattice (`phase + k * period`) that may bend a little to follow the
* real colour edges (dynamic programming over per-line offsets). Returns boundary coordinates covering `[0, n]`.
*/
function fitBoundaries(g, period, phase) {
	const n = g.length - 1;
	if (period <= 1.0001) {
		const unit = new Float64Array(n + 1);
		for (let i = 0; i <= n; i++) unit[i] = i;
		return unit;
	}
	const hw = Math.round(period / 8);
	const gs = new Float64Array(n + 1);
	let total = 0;
	for (let i = 0; i <= n; i++) {
		let acc = 0;
		for (let k = -hw; k <= hw; k++) {
			const j = i + k;
			if (j >= 0 && j <= n) acc += g[j] * (hw + 1 - Math.abs(k));
		}
		gs[i] = acc / (hw + 1);
		total += gs[i];
	}
	const norm = total > 0 ? total * period / Math.max(1, n) : 1;
	const sample = (x) => {
		if (x < 0 || x > n) return 0;
		const i = Math.floor(x);
		const f = x - i;
		const a = gs[i];
		return (a + ((i + 1 <= n ? gs[i + 1] : a) - a) * f) / norm;
	};
	const first = phase - Math.ceil(phase / period) * period;
	const count = Math.floor((n - first) / period) + 2;
	const step = Math.max(.25, period / 32);
	const reach = Math.round(1.5 * period / step);
	const states = reach * 2 + 1;
	const jump = Math.max(1, Math.floor(.35 * period / step));
	const bend = 6;
	const back = new Int16Array(count * states);
	let prev = new Float64Array(states);
	let cur = new Float64Array(states);
	for (let s = 0; s < states; s++) {
		const d = (s - reach) * step / period;
		prev[s] = sample(first + (s - reach) * step) - .05 * d * d;
	}
	for (let k = 1; k < count; k++) {
		const base = first + k * period;
		for (let s = 0; s < states; s++) {
			let bestScore = -1e400;
			let bestFrom = s;
			const lo = Math.max(0, s - jump);
			const hi = Math.min(states - 1, s + jump);
			for (let t = lo; t <= hi; t++) {
				const dd = (s - t) * step / period;
				const sc = prev[t] - bend * dd * dd;
				if (sc > bestScore) {
					bestScore = sc;
					bestFrom = t;
				}
			}
			cur[s] = bestScore + sample(base + (s - reach) * step);
			back[k * states + s] = bestFrom;
		}
		const swap = prev;
		prev = cur;
		cur = swap;
	}
	let end = 0;
	for (let s = 1; s < states; s++) if (prev[s] > prev[end]) end = s;
	const lines = new Float64Array(count);
	for (let k = count - 1; k >= 0; k--) {
		lines[k] = first + k * period + (end - reach) * step;
		end = back[k * states + end];
	}
	const kept = [];
	for (let k = 0; k < count; k++) {
		const v = Math.min(n, Math.max(0, lines[k]));
		if (kept.length === 0 || v - kept[kept.length - 1] >= period * .5) kept.push(v);
		else if (v >= n) kept[kept.length - 1] = n;
	}
	if (kept.length >= 2 && kept[1] - kept[0] < period * .5) kept.shift();
	return Float64Array.from(kept);
}
function buildBackgroundMask(rgba, w, h, isKey) {
	const mask = new Uint8Array(w * h);
	let count = 0;
	for (let p = 0, i = 0; p < w * h; p++, i += 4) if (rgba[i + 3] < 128 || isKey !== null && isKey(rgba[i], rgba[i + 1], rgba[i + 2])) {
		mask[p] = 1;
		count++;
	}
	return {
		mask,
		count
	};
}
/** Background pixels further than `radius` from any sprite pixel: flat backdrop whose texture says nothing about blocks. */
function deepBackground(bg, w, h, radius) {
	const far = w + h;
	const pass = new Uint8Array(w * h);
	const run = new Int32Array(Math.max(w, h));
	for (let y = 0; y < h; y++) {
		let d = far;
		for (let x = 0; x < w; x++) {
			d = bg[y * w + x] === 1 ? d + 1 : 0;
			run[x] = d;
		}
		d = far;
		for (let x = w - 1; x >= 0; x--) {
			d = bg[y * w + x] === 1 ? d + 1 : 0;
			pass[y * w + x] = Math.min(d, run[x]) > radius ? 1 : 0;
		}
	}
	const out = new Uint8Array(w * h);
	for (let x = 0; x < w; x++) {
		let d = far;
		for (let y = 0; y < h; y++) {
			d = pass[y * w + x] === 1 ? d + 1 : 0;
			run[y] = d;
		}
		d = far;
		for (let y = h - 1; y >= 0; y--) {
			d = pass[y * w + x] === 1 ? d + 1 : 0;
			out[y * w + x] = Math.min(d, run[y]) > radius ? 1 : 0;
		}
	}
	return out;
}
function resolveKey(rgba, w, h, opt) {
	if (opt === "none") return null;
	if (opt === void 0 || opt === "auto") return detectBorderKey(rgba, w, h).key;
	return typeof opt === "string" ? parseHexRgb(opt) : opt;
}
function measureAxes(rgba, w, h, bg) {
	const fits = [];
	for (const axis of [0, 1]) {
		const g = edgeProfile(rgba, w, bg, 0, 0, w, h, axis);
		const n = axis === 0 ? w : h;
		fits.push(fitPeriod(g, 1.8, Math.max(3, Math.min(128, n / 6)), true));
	}
	const fx = fits[0];
	const fy = fits[1];
	if (Math.abs(fx.period / fy.period - 1) > .25) {
		const [strong, weakAxis] = fx.coherence >= fy.coherence ? [fx, 1] : [fy, 0];
		const alt = fitPeriod(edgeProfile(rgba, w, bg, 0, 0, w, h, weakAxis), strong.period * .85, strong.period * 1.15, false);
		if (alt.coherence >= .5 * fits[weakAxis].coherence) fits[weakAxis] = alt;
	}
	const unit = Math.max(fits[0].coherence, fits[1].coherence) < .2;
	return {
		fits: [fits[0], fits[1]],
		unit
	};
}
/** Measure the block size and phase of a blocky picture from where its colour edges fall. */
function measureBlockGrid(rgba, width, height, opts = {}) {
	var _opts$keyTolerance;
	const key = resolveKey(rgba, width, height, opts.key);
	const { mask } = buildBackgroundMask(rgba, width, height, key ? createKeyTintTest(key, (_opts$keyTolerance = opts.keyTolerance) !== null && _opts$keyTolerance !== void 0 ? _opts$keyTolerance : 72) : null);
	const { fits } = measureAxes(rgba, width, height, deepBackground(mask, width, height, Math.max(2, Math.round(Math.min(width, height) / 200))));
	return {
		block: [fits[0].period, fits[1].period],
		phase: [fits[0].phase, fits[1].phase],
		coherence: [fits[0].coherence, fits[1].coherence]
	};
}
function labelParts(mask, w, h) {
	const labels = new Int32Array(w * h).fill(-1);
	const parts = [];
	const stack = [];
	for (let start = 0; start < w * h; start++) {
		if (mask[start] !== 1 || labels[start] !== -1) continue;
		const id = parts.length;
		const part = {
			x0: w,
			y0: h,
			x1: 0,
			y1: 0,
			area: 0
		};
		labels[start] = id;
		stack.push(start);
		while (stack.length > 0) {
			const p = stack.pop();
			const x = p % w;
			const y = (p - x) / w;
			part.area++;
			if (x < part.x0) part.x0 = x;
			if (y < part.y0) part.y0 = y;
			if (x + 1 > part.x1) part.x1 = x + 1;
			if (y + 1 > part.y1) part.y1 = y + 1;
			for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
				const q = ny * w + nx;
				if (mask[q] === 1 && labels[q] === -1) {
					labels[q] = id;
					stack.push(q);
				}
			}
		}
		parts.push(part);
	}
	return {
		parts,
		labels
	};
}
function boxGap(a, b) {
	const gx = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));
	const gy = Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1));
	return Math.max(gx, gy);
}
function mergeNearParts(parts, gap) {
	const out = parts.map((p) => ({ ...p }));
	let merged = true;
	while (merged) {
		merged = false;
		for (let i = 0; i < out.length && !merged; i++) for (let j = i + 1; j < out.length; j++) if (boxGap(out[i], out[j]) <= gap) {
			const a = out[i];
			const b = out[j];
			out[i] = {
				x0: Math.min(a.x0, b.x0),
				y0: Math.min(a.y0, b.y0),
				x1: Math.max(a.x1, b.x1),
				y1: Math.max(a.y1, b.y1),
				area: a.area + b.area
			};
			out.splice(j, 1);
			merged = true;
			break;
		}
	}
	return out;
}
function findSprites(bg, w, h, bx, by, layout, mergeGap) {
	const cw = Math.max(1, Math.ceil(w / bx));
	const ch = Math.max(1, Math.ceil(h / by));
	const fgCount = new Uint32Array(cw * ch);
	const allCount = new Uint32Array(cw * ch);
	for (let y = 0; y < h; y++) {
		const cy = Math.min(ch - 1, Math.floor(y / by));
		for (let x = 0; x < w; x++) {
			const c = cy * cw + Math.min(cw - 1, Math.floor(x / bx));
			allCount[c] = allCount[c] + 1;
			if (bg[y * w + x] === 0) fgCount[c] = fgCount[c] + 1;
		}
	}
	const coarse = new Uint8Array(cw * ch);
	for (let c = 0; c < coarse.length; c++) coarse[c] = allCount[c] > 0 && fgCount[c] * 100 >= allCount[c] * 35 ? 1 : 0;
	const { parts } = labelParts(coarse, cw, ch);
	if (parts.length === 0) return {
		sprites: [],
		dropped: 0
	};
	let groups;
	let dropped = 0;
	const sprites = [];
	if (layout) {
		const [rows, cols] = layout;
		const cells = /* @__PURE__ */ new Map();
		for (const p of parts) {
			const r = Math.min(rows - 1, Math.max(0, Math.floor((p.y0 + p.y1) / 2 * rows / ch)));
			const c = Math.min(cols - 1, Math.max(0, Math.floor((p.x0 + p.x1) / 2 * cols / cw)));
			const k = r * cols + c;
			const cur = cells.get(k);
			cells.set(k, cur ? {
				x0: Math.min(cur.x0, p.x0),
				y0: Math.min(cur.y0, p.y0),
				x1: Math.max(cur.x1, p.x1),
				y1: Math.max(cur.y1, p.y1),
				area: cur.area + p.area
			} : { ...p });
		}
		for (const k of [...cells.keys()].sort((a, b) => a - b)) sprites.push({
			box: cells.get(k),
			row: Math.floor(k / cols),
			column: k % cols
		});
		return {
			sprites,
			dropped
		};
	}
	groups = mergeNearParts(parts, mergeGap);
	let largest = 0;
	for (const g of groups) largest = Math.max(largest, g.area);
	const minArea = Math.max(4, largest * .06);
	const keep = groups.filter((g) => g.area >= minArea);
	dropped = groups.length - keep.length;
	keep.sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1));
	const rowsOut = [];
	let rowBottom = -1;
	for (const g of keep) {
		const cy = (g.y0 + g.y1) / 2;
		const last = rowsOut[rowsOut.length - 1];
		if (last && cy < rowBottom) {
			last.push(g);
			rowBottom = Math.max(rowBottom, g.y1);
		} else {
			rowsOut.push([g]);
			rowBottom = g.y1;
		}
	}
	rowsOut.forEach((row, r) => {
		row.sort((a, b) => a.x0 + a.x1 - (b.x0 + b.x1));
		row.forEach((g, c) => sprites.push({
			box: g,
			row: r,
			column: c
		}));
	});
	return {
		sprites,
		dropped
	};
}
/** Share of edge energy that lies within a fifth of a block of the fitted boundaries (1 = every edge on the lattice). */
function onLatticeShare(g, lines, period) {
	let total = 0;
	let on = 0;
	let k = 0;
	const reach = Math.max(.5, period * .2);
	for (let i = 0; i < g.length; i++) {
		const v = g[i];
		if (v === 0) continue;
		while (k + 1 < lines.length && Math.abs(lines[k + 1] - i) <= Math.abs(lines[k] - i)) k++;
		total += v;
		if (Math.abs(lines[k] - i) <= reach) on += v;
	}
	return total > 0 ? on / total : 1;
}
function spacingSpread(lines, period) {
	let sum = 0;
	let n = 0;
	for (let i = 1; i + 2 < lines.length; i++) {
		const d = (lines[i + 1] - lines[i]) / period - 1;
		sum += d * d;
		n++;
	}
	return [sum, n];
}
function restoreSprite(rgba, w, h, bg, quiet, rect, seed, range, isKey, isExactKey, isSoftTint, keyRgb, opts) {
	const lines = [];
	const block = [seed[0], seed[1]];
	let spreadSum = 0;
	let spreadN = 0;
	let latticeFit = 1;
	for (const axis of [0, 1]) {
		const g = edgeProfile(rgba, w, quiet, rect.x0, rect.y0, rect.x1, rect.y1, axis);
		const p0 = seed[axis];
		let fit = {
			period: p0,
			phase: 0,
			coherence: 0
		};
		if (p0 > 1.0001) {
			fit = range > 0 ? fitPeriod(g, p0 * (1 - range), p0 * (1 + range), false) : fitPeriod(g, p0, p0 * 1.0000001, false);
			if (range <= 0) fit.period = p0;
		}
		const ln = fitBoundaries(g, fit.period, fit.phase);
		if (ln.length < 2) return null;
		lines.push(ln);
		block[axis] = ln.length > 3 ? (ln[ln.length - 2] - ln[1]) / (ln.length - 3) : fit.period;
		latticeFit = Math.min(latticeFit, onLatticeShare(g, ln, fit.period));
		const [s, n] = spacingSpread(ln, fit.period);
		spreadSum += s;
		spreadN += n;
	}
	const lx = lines[0];
	const ly = lines[1];
	const gw = lx.length - 1;
	const gh = ly.length - 1;
	const out = new Uint8ClampedArray(gw * gh * 4);
	const tintCell = new Uint8Array(gw * gh);
	const hr = /* @__PURE__ */ new Uint16Array(256);
	const hg = /* @__PURE__ */ new Uint16Array(256);
	const hb = /* @__PURE__ */ new Uint16Array(256);
	const medianOf = (hist, n) => {
		let acc = 0;
		const half = n + 1 >> 1;
		for (let v = 0; v < 256; v++) {
			acc += hist[v];
			if (acc >= half) return v;
		}
		return 255;
	};
	const span = (a, b, origin, limit) => {
		const c = (a + b) / 2;
		const q = (b - a) * .2;
		let s = Math.round(origin + c - q);
		let e = Math.round(origin + c + q);
		if (e <= s) {
			s = Math.floor(origin + c);
			e = s + 1;
		}
		s = Math.max(0, Math.min(limit - 1, s));
		e = Math.max(s + 1, Math.min(limit, e));
		return [s, e];
	};
	for (let j = 0; j < gh; j++) {
		const [ya, yb] = span(ly[j], ly[j + 1], rect.y0, h);
		for (let i = 0; i < gw; i++) {
			const [xa, xb] = span(lx[i], lx[i + 1], rect.x0, w);
			hr.fill(0);
			hg.fill(0);
			hb.fill(0);
			let n = 0;
			let nb = 0;
			let nt = 0;
			for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
				const p = y * w + x;
				const q = p * 4;
				if (bg[p] === 1) {
					nb++;
					if (isExactKey !== null && rgba[q + 3] >= 128 && !isExactKey(rgba[q], rgba[q + 1], rgba[q + 2])) nt++;
					continue;
				}
				hr[rgba[q]] = hr[rgba[q]] + 1;
				hg[rgba[q + 1]] = hg[rgba[q + 1]] + 1;
				hb[rgba[q + 2]] = hb[rgba[q + 2]] + 1;
				n++;
			}
			if (n === 0 || nb >= n) {
				if (nt * 2 > nb) tintCell[j * gw + i] = 1;
				continue;
			}
			const o = (j * gw + i) * 4;
			out[o] = medianOf(hr, n);
			out[o + 1] = medianOf(hg, n);
			out[o + 2] = medianOf(hb, n);
			out[o + 3] = 255;
		}
	}
	let fringe = 0;
	let spill = 0;
	let specks = 0;
	let tintedLeft = 0;
	const opaque = (p) => out[p * 4 + 3] > 0;
	const tinted = (p) => isKey !== null && opaque(p) && isKey(out[p * 4], out[p * 4 + 1], out[p * 4 + 2]);
	if (isKey !== null) {
		const stack = [];
		const seen = new Uint8Array(gw * gh);
		const push = (x, y) => {
			if (x < 0 || y < 0 || x >= gw || y >= gh) return;
			const p = y * gw + x;
			if (seen[p] === 1 || !tinted(p)) return;
			seen[p] = 1;
			stack.push(p);
		};
		for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
			const p = y * gw + x;
			const edge = x === 0 || y === 0 || x === gw - 1 || y === gh - 1;
			if (!opaque(p)) {
				push(x - 1, y);
				push(x + 1, y);
				push(x, y - 1);
				push(x, y + 1);
			} else if (edge) push(x, y);
		}
		while (stack.length > 0) {
			const p = stack.pop();
			const x = p % gw;
			const y = (p - x) / gw;
			out[p * 4 + 3] = 0;
			fringe++;
			push(x - 1, y);
			push(x + 1, y);
			push(x, y - 1);
			push(x, y + 1);
		}
		const outside = new Uint8Array(gw * gh);
		const walk = [];
		const enter = (x, y) => {
			if (x < 0 || y < 0 || x >= gw || y >= gh) return;
			const p = y * gw + x;
			if (outside[p] === 1 || opaque(p)) return;
			outside[p] = 1;
			walk.push(p);
		};
		for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
			const p = y * gw + x;
			if (opaque(p)) continue;
			if (tintCell[p] === 0 || x === 0 || y === 0 || x === gw - 1 || y === gh - 1) enter(x, y);
		}
		while (walk.length > 0) {
			const p = walk.pop();
			const x = p % gw;
			const y = (p - x) / gw;
			enter(x - 1, y);
			enter(x + 1, y);
			enter(x, y - 1);
			enter(x, y + 1);
		}
		for (let p = 0; p < gw * gh; p++) {
			if (tintCell[p] === 0 || opaque(p)) continue;
			if (outside[p] === 1) fringe++;
			else if (opts.despill) {
				out[p * 4] = keyRgb[0];
				out[p * 4 + 1] = keyRgb[1];
				out[p * 4 + 2] = keyRgb[2];
				out[p * 4 + 3] = 255;
			}
		}
		if (opts.despill) {
			for (let pass = 0; pass < 8; pass++) {
				const fixes = [];
				for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
					const p = y * gw + x;
					if (!tinted(p)) continue;
					const cand = [];
					for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
						const nx = x + dx;
						const ny = y + dy;
						if (dx === 0 && dy === 0 || nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
						const q = ny * gw + nx;
						if (opaque(q) && !tinted(q)) cand.push(q);
					}
					if (cand.length === 0) continue;
					const lum = out[p * 4] + out[p * 4 + 1] + out[p * 4 + 2];
					let pick = cand[0];
					let pickD = 1e400;
					for (const q of cand) {
						const d = Math.abs(out[q * 4] + out[q * 4 + 1] + out[q * 4 + 2] - lum);
						if (d < pickD) {
							pickD = d;
							pick = q;
						}
					}
					fixes.push([
						p,
						out[pick * 4],
						out[pick * 4 + 1],
						out[pick * 4 + 2]
					]);
				}
				if (fixes.length === 0) break;
				for (const [p, r, g2, b] of fixes) {
					out[p * 4] = r;
					out[p * 4 + 1] = g2;
					out[p * 4 + 2] = b;
					spill++;
				}
			}
			for (let p = 0; p < gw * gh; p++) if (tintCell[p] === 1 && tinted(p)) out[p * 4 + 3] = 0;
		}
	}
	if (isSoftTint !== null && opts.despill) {
		const soft = new Uint8Array(gw * gh);
		for (let p = 0; p < gw * gh; p++) if (opaque(p) && isSoftTint(out[p * 4], out[p * 4 + 1], out[p * 4 + 2])) soft[p] = 1;
		const fixes = [];
		for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
			const p = y * gw + x;
			if (soft[p] !== 1) continue;
			const open = (nx, ny) => nx < 0 || ny < 0 || nx >= gw || ny >= gh || !opaque(ny * gw + nx);
			if (!open(x - 1, y) && !open(x + 1, y) && !open(x, y - 1) && !open(x, y + 1)) continue;
			const lum = out[p * 4] + out[p * 4 + 1] + out[p * 4 + 2];
			let around = 0;
			let softAround = 0;
			let pick = -1;
			let pickD = 1e400;
			for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
				const nx = x + dx;
				const ny = y + dy;
				if (dx === 0 && dy === 0 || nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
				const q = ny * gw + nx;
				if (!opaque(q)) continue;
				around++;
				if (soft[q] === 1) {
					softAround++;
					continue;
				}
				const d = Math.abs(out[q * 4] + out[q * 4 + 1] + out[q * 4 + 2] - lum);
				if (d < pickD) {
					pickD = d;
					pick = q;
				}
			}
			if (pick < 0 || softAround * 2 >= around) continue;
			let cleared = false;
			for (let t = .04; t <= .6 && !cleared; t += .04) {
				const r = Math.min(255, Math.max(0, (out[p * 4] - t * keyRgb[0]) / (1 - t)));
				const g2 = Math.min(255, Math.max(0, (out[p * 4 + 1] - t * keyRgb[1]) / (1 - t)));
				const b = Math.min(255, Math.max(0, (out[p * 4 + 2] - t * keyRgb[2]) / (1 - t)));
				if (!isSoftTint(r, g2, b)) {
					fixes.push([
						p,
						r,
						g2,
						b
					]);
					cleared = true;
				}
			}
			if (cleared) continue;
			const k = Math.min(1.5, Math.max(.5, (lum + 3) / (out[pick * 4] + out[pick * 4 + 1] + out[pick * 4 + 2] + 3)));
			fixes.push([
				p,
				out[pick * 4] * k,
				out[pick * 4 + 1] * k,
				out[pick * 4 + 2] * k
			]);
		}
		for (const [p, r, g2, b] of fixes) {
			out[p * 4] = Math.round(r);
			out[p * 4 + 1] = Math.round(g2);
			out[p * 4 + 2] = Math.round(b);
			spill++;
		}
	}
	const alpha = new Uint8Array(gw * gh);
	for (let p = 0; p < gw * gh; p++) alpha[p] = opaque(p) ? 1 : 0;
	const { parts, labels } = labelParts(alpha, gw, gh);
	if (parts.length === 0) return null;
	const keepPart = new Uint8Array(parts.length);
	let main = 0;
	for (let i = 1; i < parts.length; i++) if (parts[i].area > parts[main].area) main = i;
	keepPart[main] = 1;
	if (opts.isolate) {
		let grew = true;
		while (grew) {
			grew = false;
			for (let i = 0; i < parts.length; i++) {
				if (keepPart[i] === 1 || parts[i].area <= opts.speckSize) continue;
				for (let k = 0; k < parts.length; k++) if (keepPart[k] === 1 && boxGap(parts[i], parts[k]) <= opts.mergeGap) {
					keepPart[i] = 1;
					grew = true;
					break;
				}
			}
		}
	} else for (let i = 0; i < parts.length; i++) if (parts[i].area > opts.speckSize) keepPart[i] = 1;
	let x0 = gw;
	let y0 = gh;
	let x1 = 0;
	let y1 = 0;
	for (let p = 0; p < gw * gh; p++) {
		const id = labels[p];
		if (id < 0) continue;
		if (keepPart[id] !== 1) {
			out[p * 4 + 3] = 0;
			if (parts[id].area <= opts.speckSize) specks++;
			continue;
		}
		const x = p % gw;
		const y = (p - x) / gw;
		if (x < x0) x0 = x;
		if (y < y0) y0 = y;
		if (x + 1 > x1) x1 = x + 1;
		if (y + 1 > y1) y1 = y + 1;
	}
	if (x1 <= x0 || y1 <= y0) return null;
	const tw = x1 - x0;
	const th = y1 - y0;
	const trimmed = new Uint8ClampedArray(tw * th * 4);
	for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
		const s = ((y + y0) * gw + x + x0) * 4;
		if (out[s + 3] === 0) continue;
		const d = (y * tw + x) * 4;
		trimmed[d] = out[s];
		trimmed[d + 1] = out[s + 1];
		trimmed[d + 2] = out[s + 2];
		trimmed[d + 3] = 255;
		if (isKey !== null && isKey(out[s], out[s + 1], out[s + 2])) tintedLeft++;
	}
	if (tw >= 4) block[0] = (lx[x1] - lx[x0]) / tw;
	if (th >= 4) block[1] = (ly[y1] - ly[y0]) / th;
	const sx0 = rect.x0 + lx[x0];
	const sy0 = rect.y0 + ly[y0];
	const sx1 = rect.x0 + lx[x1];
	const sy1 = rect.y0 + ly[y1];
	return {
		w: tw,
		h: th,
		rgba: trimmed,
		bottomSourceY: sy1,
		sourceBox: {
			x: Math.round(sx0),
			y: Math.round(sy0),
			width: Math.round(sx1 - sx0),
			height: Math.round(sy1 - sy0)
		},
		block,
		unevenness: spreadN > 0 ? Math.sqrt(spreadSum / spreadN) : 0,
		latticeFit,
		spreadSum,
		spreadN,
		fringe,
		spill,
		specks,
		tintedLeft
	};
}
function bodyCentre(rgba, w, h, mode) {
	if (mode === "box") return (w - 1) / 2;
	const rows = Math.max(1, Math.round(h * .65));
	const cols = new Uint32Array(w);
	let total = 0;
	for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > 0) {
		cols[x] = cols[x] + 1;
		total++;
	}
	if (total === 0) return (w - 1) / 2;
	let acc = 0;
	for (let x = 0; x < w; x++) {
		acc += cols[x];
		if (acc * 2 >= total) return x;
	}
	return (w - 1) / 2;
}
function median(values) {
	if (values.length === 0) return 0;
	const s = [...values].sort((a, b) => a - b);
	const m = s.length >> 1;
	return s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function pair(v) {
	if (v === void 0) return void 0;
	return typeof v === "number" ? [v, v] : [v[0], v[1]];
}
/**
* Wash a blocky "pixel art" picture (any size, any block size) into aligned true-pixel frames.
*
* @example
* const { frames, sheet, report } = washPixelSheet(rgba, width, height, { layout: [2, 4] });
* // sheet.rgba is a strip of 8 cells; report.block is the measured block size in source pixels.
*/
function washPixelSheet(rgba, width, height, opts = {}) {
	var _opts$keyTolerance2, _opts$keyHueTolerance, _opts$keyHueTolerance2, _opts$keyTolerance3, _pair, _opts$mergeGap, _opts$speckSize, _opts$anchorX, _opts$ground, _opts$padding, _opts$sheetColumns;
	const w = Math.floor(width);
	const h = Math.floor(height);
	if (w < 1 || h < 1 || rgba.length < w * h * 4) throw new Error(`washPixelSheet: rgba buffer (${rgba.length} bytes) is smaller than ${w}x${h} RGBA`);
	const warnings = [];
	const key = resolveKey(rgba, w, h, opts.key);
	const isKey = key ? createKeyTintTest(key, (_opts$keyTolerance2 = opts.keyTolerance) !== null && _opts$keyTolerance2 !== void 0 ? _opts$keyTolerance2 : 72, (_opts$keyHueTolerance = opts.keyHueTolerance) !== null && _opts$keyHueTolerance !== void 0 ? _opts$keyHueTolerance : 25) : null;
	const isSoftTint = key ? createSoftTintTest(key, (_opts$keyHueTolerance2 = opts.keyHueTolerance) !== null && _opts$keyHueTolerance2 !== void 0 ? _opts$keyHueTolerance2 : 25) : null;
	const tol2 = ((_opts$keyTolerance3 = opts.keyTolerance) !== null && _opts$keyTolerance3 !== void 0 ? _opts$keyTolerance3 : 72) ** 2;
	const isExactKey = key ? (r, g, b) => (r - key[0]) ** 2 + (g - key[1]) ** 2 + (b - key[2]) ** 2 <= tol2 : null;
	const { mask: bg, count: backgroundPixels } = buildBackgroundMask(rgba, w, h, isKey);
	const keyed = opts.key !== "none";
	if (keyed && backgroundPixels === 0) warnings.push("no background found: the border colour does not occur as a key; whole picture kept as one frame");
	const given = (_pair = pair(opts.block)) !== null && _pair !== void 0 ? _pair : opts.grid ? [w / opts.grid[0], h / opts.grid[1]] : void 0;
	const quiet = deepBackground(bg, w, h, Math.max(2, Math.round(Math.min(w, h) / 200)));
	const measured = measureAxes(rgba, w, h, quiet);
	let seed;
	let blockSource;
	let range;
	if (given) {
		seed = [Math.max(1, given[0]), Math.max(1, given[1])];
		blockSource = "given";
		range = .03;
		for (const axis of [0, 1]) {
			const g = edgeProfile(rgba, w, quiet, 0, 0, w, h, axis);
			const f = seed[axis] > 1.0001 ? fitPeriod(g, seed[axis] * .999, seed[axis] * 1.001, false) : measured.fits[axis];
			measured.fits[axis] = {
				period: seed[axis],
				phase: f.phase,
				coherence: f.coherence
			};
		}
	} else if (measured.unit) {
		seed = [1, 1];
		blockSource = "unit";
		range = 0;
		warnings.push("no block structure found: picture treated as already 1:1 true pixels");
	} else {
		seed = [measured.fits[0].period, measured.fits[1].period];
		blockSource = "measured";
		range = .1;
	}
	const mergeGap = (_opts$mergeGap = opts.mergeGap) !== null && _opts$mergeGap !== void 0 ? _opts$mergeGap : 3;
	const speckSize = (_opts$speckSize = opts.speckSize) !== null && _opts$speckSize !== void 0 ? _opts$speckSize : 2;
	const wholePicture = !keyed || backgroundPixels === 0;
	const attempt = (blockSeed, blockRange) => {
		let sprites;
		const a = {
			restored: [],
			fringe: 0,
			spill: 0,
			specks: 0,
			tintedLeft: 0,
			spreadSum: 0,
			spreadN: 0,
			stray: 0,
			fit: 0
		};
		if (wholePicture) sprites = [{
			box: {
				x0: 0,
				y0: 0,
				x1: Math.ceil(w / blockSeed[0]),
				y1: Math.ceil(h / blockSeed[1]),
				area: 0
			},
			row: 0,
			column: 0
		}];
		else {
			const found = findSprites(bg, w, h, blockSeed[0], blockSeed[1], opts.layout, mergeGap);
			sprites = found.sprites;
			a.stray = found.dropped;
		}
		for (const sprite of sprites) {
			var _opts$despill;
			const margin = wholePicture ? 0 : 1.5;
			const rect = {
				x0: Math.max(0, Math.floor((sprite.box.x0 - margin) * blockSeed[0])),
				y0: Math.max(0, Math.floor((sprite.box.y0 - margin) * blockSeed[1])),
				x1: Math.min(w, Math.ceil((sprite.box.x1 + margin) * blockSeed[0])),
				y1: Math.min(h, Math.ceil((sprite.box.y1 + margin) * blockSeed[1]))
			};
			if (rect.x1 - rect.x0 < 1 || rect.y1 - rect.y0 < 1) continue;
			const r = restoreSprite(rgba, w, h, bg, quiet, rect, blockSeed, wholePicture ? 0 : blockRange, wholePicture ? null : isKey, wholePicture ? null : isExactKey, wholePicture ? null : isSoftTint, key !== null && key !== void 0 ? key : [
				0,
				0,
				0
			], {
				despill: (_opts$despill = opts.despill) !== null && _opts$despill !== void 0 ? _opts$despill : true,
				speckSize: wholePicture ? 0 : speckSize,
				mergeGap,
				isolate: !wholePicture && !opts.layout
			});
			if (!r) continue;
			a.restored.push({
				sprite,
				r
			});
			a.fringe += r.fringe;
			a.spill += r.spill;
			a.specks += r.specks;
			a.tintedLeft += r.tintedLeft;
			a.spreadSum += r.spreadSum;
			a.spreadN += r.spreadN;
		}
		a.fit = median(a.restored.map(({ r }) => r.latticeFit));
		return a;
	};
	let done = attempt(seed, range);
	if (blockSource === "measured" && (done.restored.length === 0 || done.fit < .6)) {
		seed = [1, 1];
		range = 0;
		blockSource = "unit";
		warnings.push("no block structure found: picture treated as already 1:1 true pixels");
		done = attempt(seed, range);
	}
	const { restored, fringe, spill, specks, tintedLeft, spreadSum, spreadN } = done;
	const strayPartsDropped = done.stray;
	if (restored.length === 0) throw new Error("washPixelSheet: no sprite found (is the key colour right?)");
	if (opts.layout && restored.length !== opts.layout[0] * opts.layout[1]) warnings.push(`layout ${opts.layout[0]}x${opts.layout[1]} expects ${opts.layout[0] * opts.layout[1]} frames, found ${restored.length}`);
	const anchorMode = (_opts$anchorX = opts.anchorX) !== null && _opts$anchorX !== void 0 ? _opts$anchorX : "body";
	const groundMode = (_opts$ground = opts.ground) !== null && _opts$ground !== void 0 ? _opts$ground : "frame";
	const pad = Math.max(0, Math.floor((_opts$padding = opts.padding) !== null && _opts$padding !== void 0 ? _opts$padding : 1));
	const centres = restored.map(({ r }) => wholePicture ? (r.w - 1) / 2 : bodyCentre(r.rgba, r.w, r.h, anchorMode));
	const lifts = restored.map(() => 0);
	if (groundMode === "row" && !wholePicture) {
		var _rowBase$get;
		const rowBase = /* @__PURE__ */ new Map();
		for (const { sprite, r } of restored) rowBase.set(sprite.row, Math.max((_rowBase$get = rowBase.get(sprite.row)) !== null && _rowBase$get !== void 0 ? _rowBase$get : -1e400, r.bottomSourceY));
		restored.forEach(({ sprite, r }, i) => {
			lifts[i] = Math.max(0, Math.round((rowBase.get(sprite.row) - r.bottomSourceY) / r.block[1]));
		});
	}
	let extL = 0;
	let extR = 0;
	let extUp = 0;
	restored.forEach(({ r }, i) => {
		const c = Math.round(centres[i]);
		extL = Math.max(extL, c);
		extR = Math.max(extR, r.w - 1 - c);
		extUp = Math.max(extUp, r.h + lifts[i]);
	});
	const cellOpt = pair(opts.cell);
	const cellW = Math.max(1, Math.floor(cellOpt ? cellOpt[0] : wholePicture ? restored[0].r.w : 2 * Math.max(extL, extR) + 1 + 2 * pad));
	const cellH = Math.max(1, Math.floor(cellOpt ? cellOpt[1] : wholePicture ? restored[0].r.h : extUp + 2 * pad));
	const anchorX = wholePicture && !cellOpt ? Math.round(centres[0]) : Math.floor(cellW / 2);
	const groundY = wholePicture && !cellOpt ? cellH - 1 : cellH - 1 - pad;
	const frames = [];
	const frameReports = [];
	let anyClipped = 0;
	restored.forEach(({ sprite, r }, i) => {
		const dx = anchorX - Math.round(centres[i]);
		const dy = groundY - lifts[i] - (r.h - 1);
		const cell = new Uint8ClampedArray(cellW * cellH * 4);
		let opaquePixels = 0;
		let clipped = 0;
		let bx0 = cellW;
		let by0 = cellH;
		let bx1 = 0;
		let by1 = 0;
		for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
			const s = (y * r.w + x) * 4;
			if (r.rgba[s + 3] === 0) continue;
			const tx = x + dx;
			const ty = y + dy;
			if (tx < 0 || ty < 0 || tx >= cellW || ty >= cellH) {
				clipped++;
				continue;
			}
			const d = (ty * cellW + tx) * 4;
			cell[d] = r.rgba[s];
			cell[d + 1] = r.rgba[s + 1];
			cell[d + 2] = r.rgba[s + 2];
			cell[d + 3] = 255;
			opaquePixels++;
			if (tx < bx0) bx0 = tx;
			if (ty < by0) by0 = ty;
			if (tx + 1 > bx1) bx1 = tx + 1;
			if (ty + 1 > by1) by1 = ty + 1;
		}
		anyClipped += clipped;
		frames.push({
			width: cellW,
			height: cellH,
			rgba: cell
		});
		frameReports.push({
			index: i,
			row: sprite.row,
			column: sprite.column,
			sourceBox: r.sourceBox,
			block: [r.block[0], r.block[1]],
			unevenness: r.unevenness,
			latticeFit: r.latticeFit,
			box: {
				x: bx0,
				y: by0,
				width: Math.max(0, bx1 - bx0),
				height: Math.max(0, by1 - by0)
			},
			shift: [dx, dy],
			bodyX: Math.round(centres[i]),
			lift: lifts[i],
			opaquePixels,
			clippedPixels: clipped
		});
	});
	if (anyClipped > 0) warnings.push(`${anyClipped} opaque pixels fell outside the ${cellW}x${cellH} cell`);
	const unevenness = spreadN > 0 ? Math.sqrt(spreadSum / spreadN) : 0;
	if (unevenness > .12) warnings.push(`blocks are uneven (spread ${(unevenness * 100).toFixed(0)}% of a block): fine detail may be off by a pixel`);
	if (blockSource !== "unit" && done.fit < .7) warnings.push(`only ${(done.fit * 100).toFixed(0)}% of colour edges sit on the block lattice: the picture is soft or not really blocky`);
	if (tintedLeft > 0) warnings.push(`${tintedLeft} key-tinted pixels left inside sprites`);
	const sheet = packWashFrames(frames, Math.max(1, Math.min(frames.length, Math.floor((_opts$sheetColumns = opts.sheetColumns) !== null && _opts$sheetColumns !== void 0 ? _opts$sheetColumns : frames.length))));
	const report = {
		block: [median(restored.map(({ r }) => r.block[0])), median(restored.map(({ r }) => r.block[1]))],
		phase: [measured.fits[0].phase, measured.fits[1].phase],
		blockSource,
		coherence: [measured.fits[0].coherence, measured.fits[1].coherence],
		unevenness,
		latticeFit: done.fit,
		key: wholePicture ? null : key,
		keyHex: wholePicture || !key ? null : rgbToHex(key),
		backgroundPixels,
		fringePixelsRemoved: fringe,
		spillPixelsRecoloured: spill,
		speckPixelsRemoved: specks,
		strayPartsDropped,
		keyTintedPixelsLeft: tintedLeft,
		cell: [cellW, cellH],
		groundY,
		anchorX,
		frames: frameReports,
		warnings
	};
	return {
		frames,
		sheet,
		cell: [cellW, cellH],
		report
	};
}
/** Pack equally sized frames into a sheet, `columns` per row (default: one strip). */
function packWashFrames(frames, columns = frames.length) {
	if (frames.length === 0) throw new Error("packWashFrames: no frames");
	const cw = frames[0].width;
	const ch = frames[0].height;
	const cols = Math.max(1, Math.min(frames.length, Math.floor(columns)));
	const rows = Math.ceil(frames.length / cols);
	const rgba = new Uint8ClampedArray(cols * cw * rows * ch * 4);
	frames.forEach((f, i) => {
		if (f.width !== cw || f.height !== ch) throw new Error("packWashFrames: frames differ in size");
		const ox = i % cols * cw;
		const oy = Math.floor(i / cols) * ch;
		for (let y = 0; y < ch; y++) rgba.set(f.rgba.subarray(y * cw * 4, (y + 1) * cw * 4), ((oy + y) * cols * cw + ox) * 4);
	});
	return {
		width: cols * cw,
		height: rows * ch,
		rgba,
		columns: cols,
		rows
	};
}
/** Cut a regular sheet (equal cells, no gaps) into frames, row by row. */
function sliceSheetFrames(rgba, width, height, cell) {
	const [cw, ch] = pair(cell);
	const frames = [];
	for (let oy = 0; oy + ch <= height; oy += ch) for (let ox = 0; ox + cw <= width; ox += cw) {
		const out = new Uint8ClampedArray(cw * ch * 4);
		for (let y = 0; y < ch; y++) {
			const s = ((oy + y) * width + ox) * 4;
			out.set(rgba.subarray(s, s + cw * 4), y * cw * 4);
		}
		frames.push({
			width: cw,
			height: ch,
			rgba: out
		});
	}
	return frames;
}
/** Nearest-neighbour zoom of a washed sheet or frame, optionally over a flat backdrop, for looking at the result. */
function renderWashPreview(image, opts = {}) {
	var _opts$scale;
	const s = Math.max(1, Math.floor((_opts$scale = opts.scale) !== null && _opts$scale !== void 0 ? _opts$scale : 4));
	const bgc = opts.background === void 0 ? null : typeof opts.background === "string" ? parseHexRgb(opts.background) : opts.background;
	const w = image.width * s;
	const h = image.height * s;
	const out = new Uint8ClampedArray(w * h * 4);
	for (let y = 0; y < h; y++) {
		const sy = Math.floor(y / s);
		for (let x = 0; x < w; x++) {
			const si = (sy * image.width + Math.floor(x / s)) * 4;
			const di = (y * w + x) * 4;
			const a = image.rgba[si + 3];
			if (bgc) {
				const t = a / 255;
				out[di] = Math.round(image.rgba[si] * t + bgc[0] * (1 - t));
				out[di + 1] = Math.round(image.rgba[si + 1] * t + bgc[1] * (1 - t));
				out[di + 2] = Math.round(image.rgba[si + 2] * t + bgc[2] * (1 - t));
				out[di + 3] = 255;
			} else {
				out[di] = image.rgba[si];
				out[di + 1] = image.rgba[si + 1];
				out[di + 2] = image.rgba[si + 2];
				out[di + 3] = a;
			}
		}
	}
	return {
		width: w,
		height: h,
		rgba: out
	};
}
/**
* Lay true-pixel frames (e.g. mannequin poses) out as a big blocky reference card on a key-colour backdrop,
* ready to hand to an image model as a pose reference. Frames stand on one ground line per row.
*/
function renderPoseCard(frames, opts = {}) {
	var _opts$layout, _opts$size, _opts$block;
	if (frames.length === 0) throw new Error("renderPoseCard: no frames");
	const [rows, cols] = (_opts$layout = opts.layout) !== null && _opts$layout !== void 0 ? _opts$layout : [1, frames.length];
	const [cw, ch] = (_opts$size = opts.size) !== null && _opts$size !== void 0 ? _opts$size : [2160, 1620];
	const key = opts.key === void 0 ? [
		255,
		0,
		255
	] : typeof opts.key === "string" ? parseHexRgb(opts.key) : opts.key;
	const boxes = frames.map((f) => {
		let x0 = f.width;
		let y0 = f.height;
		let x1 = 0;
		let y1 = 0;
		for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) {
			if (f.rgba[(y * f.width + x) * 4 + 3] < 128) continue;
			if (x < x0) x0 = x;
			if (y < y0) y0 = y;
			if (x + 1 > x1) x1 = x + 1;
			if (y + 1 > y1) y1 = y + 1;
		}
		return x1 > x0 ? {
			x0,
			y0,
			x1,
			y1
		} : {
			x0: 0,
			y0: 0,
			x1: 1,
			y1: 1
		};
	});
	let maxW = 1;
	let maxH = 1;
	for (const b of boxes) {
		maxW = Math.max(maxW, b.x1 - b.x0);
		maxH = Math.max(maxH, b.y1 - b.y0);
	}
	const fit = Math.floor(Math.min(cw / cols / (maxW + 4), ch / rows / (maxH + 4)));
	const block = Math.max(1, Math.floor((_opts$block = opts.block) !== null && _opts$block !== void 0 ? _opts$block : fit));
	const out = new Uint8ClampedArray(cw * ch * 4);
	for (let i = 0; i < cw * ch; i++) {
		out[i * 4] = key[0];
		out[i * 4 + 1] = key[1];
		out[i * 4 + 2] = key[2];
		out[i * 4 + 3] = 255;
	}
	const gridW = Math.floor(cw / block);
	const gridH = Math.floor(ch / block);
	frames.forEach((f, i) => {
		if (i >= rows * cols) return;
		const b = boxes[i];
		const cellX0 = Math.floor(i % cols * gridW / cols);
		const cellX1 = Math.floor((i % cols + 1) * gridW / cols);
		const cellY0 = Math.floor(Math.floor(i / cols) * gridH / rows);
		const cellY1 = Math.floor((Math.floor(i / cols) + 1) * gridH / rows);
		const ox = cellX0 + Math.floor((cellX1 - cellX0 - (b.x1 - b.x0)) / 2);
		const oy = cellY0 + Math.floor((cellY1 - cellY0 + maxH) / 2) - (b.y1 - b.y0);
		for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) {
			const s = (y * f.width + x) * 4;
			if (f.rgba[s + 3] < 128) continue;
			const px0 = (ox + x - b.x0) * block;
			const py0 = (oy + y - b.y0) * block;
			for (let yy = Math.max(0, py0); yy < Math.min(ch, py0 + block); yy++) for (let xx = Math.max(0, px0); xx < Math.min(cw, px0 + block); xx++) {
				const d = (yy * cw + xx) * 4;
				out[d] = f.rgba[s];
				out[d + 1] = f.rgba[s + 1];
				out[d + 2] = f.rgba[s + 2];
			}
		}
	});
	return {
		width: cw,
		height: ch,
		rgba: out
	};
}
let crcTable = null;
function crc32Of(bytes, start, end) {
	if (!crcTable) {
		crcTable = /* @__PURE__ */ new Uint32Array(256);
		for (let n = 0; n < 256; n++) {
			let c = n;
			for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1;
			crcTable[n] = c >>> 0;
		}
	}
	let c = 0xffffffff;
	for (let i = start; i < end; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ c >>> 8;
	return (c ^ 0xffffffff) >>> 0;
}
/** Encode equally sized RGBA frames as a looping animated PNG (APNG). */
function encodeApngRgba(frames, opts = {}) {
	var _opts$delayMs, _opts$loops;
	if (frames.length === 0) throw new Error("encodeApngRgba: no frames");
	const w = frames[0].width;
	const h = frames[0].height;
	const delay = Math.max(1, Math.round((_opts$delayMs = opts.delayMs) !== null && _opts$delayMs !== void 0 ? _opts$delayMs : 125));
	const chunks = [];
	const chunk = (type, data) => {
		const c = new Uint8Array(12 + data.length);
		const dv = new DataView(c.buffer);
		dv.setUint32(0, data.length, false);
		for (let i = 0; i < 4; i++) c[4 + i] = type.charCodeAt(i);
		c.set(data, 8);
		dv.setUint32(8 + data.length, crc32Of(c, 4, 8 + data.length), false);
		chunks.push(c);
	};
	const ihdr = /* @__PURE__ */ new Uint8Array(13);
	const ihdrView = new DataView(ihdr.buffer);
	ihdrView.setUint32(0, w, false);
	ihdrView.setUint32(4, h, false);
	ihdr[8] = 8;
	ihdr[9] = 6;
	chunk("IHDR", ihdr);
	const actl = /* @__PURE__ */ new Uint8Array(8);
	new DataView(actl.buffer).setUint32(0, frames.length, false);
	new DataView(actl.buffer).setUint32(4, Math.max(0, Math.floor((_opts$loops = opts.loops) !== null && _opts$loops !== void 0 ? _opts$loops : 0)), false);
	chunk("acTL", actl);
	let seq = 0;
	frames.forEach((f, i) => {
		if (f.width !== w || f.height !== h) throw new Error("encodeApngRgba: frames differ in size");
		const fctl = /* @__PURE__ */ new Uint8Array(26);
		const fv = new DataView(fctl.buffer);
		fv.setUint32(0, seq++, false);
		fv.setUint32(4, w, false);
		fv.setUint32(8, h, false);
		fv.setUint16(20, delay, false);
		fv.setUint16(22, 1e3, false);
		fctl[24] = 1;
		fctl[25] = 0;
		chunk("fcTL", fctl);
		const png = encodePngRgba(w, h, f.rgba);
		const pv = new DataView(png.buffer, png.byteOffset, png.byteLength);
		let pos = 8;
		while (pos + 8 <= png.length) {
			const len = pv.getUint32(pos, false);
			if (String.fromCharCode(png[pos + 4], png[pos + 5], png[pos + 6], png[pos + 7]) === "IDAT") {
				const data = png.subarray(pos + 8, pos + 8 + len);
				if (i === 0) chunk("IDAT", data);
				else {
					const fd = new Uint8Array(4 + len);
					new DataView(fd.buffer).setUint32(0, seq++, false);
					fd.set(data, 4);
					chunk("fdAT", fd);
				}
			}
			pos += 12 + len;
		}
	});
	chunk("IEND", /* @__PURE__ */ new Uint8Array(0));
	let total = 8;
	for (const c of chunks) total += c.length;
	const out = new Uint8Array(total);
	out.set([
		137,
		80,
		78,
		71,
		13,
		10,
		26,
		10
	], 0);
	let off = 8;
	for (const c of chunks) {
		out.set(c, off);
		off += c.length;
	}
	return out;
}
/** Count opaque pixels that are the key colour or a tint/shade of it (the check behind "no magenta left"). */
function countKeyTintedPixels(image, key = "#ff00ff", tolerance = 72) {
	const test = createKeyTintTest(typeof key === "string" ? parseHexRgb(key) : key, tolerance);
	let n = 0;
	for (let i = 0; i < image.width * image.height * 4; i += 4) if (image.rgba[i + 3] > 0 && test(image.rgba[i], image.rgba[i + 1], image.rgba[i + 2])) n++;
	return n;
}
export { packWashFrames as a, sliceSheetFrames as c, measureBlockGrid as i, washPixelSheet as l, createKeyTintTest as n, renderPoseCard as o, encodeApngRgba as r, renderWashPreview as s, countKeyTintedPixels as t, wash_exports as u };
