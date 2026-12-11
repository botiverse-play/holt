import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { c as parseHexRgb, i as derivePixelRamp, s as mixRgb, t as PixelCanvas } from "./pixel-Ca9yOdNe.js";
// src/tilemap.ts
var tilemap_exports = /* @__PURE__ */ __exportAll({
	BLOB47_CANONICAL_MASKS: () => BLOB47_CANONICAL_MASKS,
	bakeNormalMapRgba: () => bakeNormalMapRgba,
	bakePixelBlob47Sheet: () => bakePixelBlob47Sheet,
	bakePixelDualGridSheet: () => bakePixelDualGridSheet,
	computeBlob47Index: () => computeBlob47Index,
	computeDualGridMask: () => computeDualGridMask
});
function hash2D(ix, iy, seed) {
	let h = ix * 374761393 + iy * 668265263 + seed * 0x55fdc781 | 0;
	h = Math.imul(h ^ h >>> 13, 0x4bf19f61);
	return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
/** 4-corner half-offset Dual-Grid mask (`bit0=TL, bit1=TR, bit2=BL, bit3=BR` -> `0..15`). */
function computeDualGridMask(tl, tr, bl, br) {
	return (tl ? 1 : 0) | (tr ? 2 : 0) | (bl ? 4 : 0) | (br ? 8 : 0);
}
/** Canonical 47-tile Blob bitmasks (`N=1, NE=2, E=4, SE=8, S=16, SW=32, W=64, NW=128` with diagonal gating). */
const BLOB47_CANONICAL_MASKS = (() => {
	const set = /* @__PURE__ */ new Set();
	for (let m = 0; m < 256; m++) {
		const n = (m & 1) !== 0, e = (m & 4) !== 0, s = (m & 16) !== 0, w = (m & 64) !== 0;
		let gm = (n ? 1 : 0) | (e ? 4 : 0) | (s ? 16 : 0) | (w ? 64 : 0);
		if (n && e && m & 2) gm |= 2;
		if (s && e && m & 8) gm |= 8;
		if (s && w && m & 32) gm |= 32;
		if (n && w && m & 128) gm |= 128;
		set.add(gm);
	}
	return Array.from(set).sort((a, b) => a - b);
})();
const BLOB47_LOOKUP = (() => {
	const map = /* @__PURE__ */ new Map();
	BLOB47_CANONICAL_MASKS.forEach((m, idx) => map.set(m, idx));
	return map;
})();
function computeBlob47Index(n, ne, e, se, s, sw, w, nw) {
	var _BLOB47_LOOKUP$get;
	let gm = (n ? 1 : 0) | (e ? 4 : 0) | (s ? 16 : 0) | (w ? 64 : 0);
	if (n && e && ne) gm |= 2;
	if (s && e && se) gm |= 8;
	if (s && w && sw) gm |= 32;
	if (n && w && nw) gm |= 128;
	return (_BLOB47_LOOKUP$get = BLOB47_LOOKUP.get(gm)) !== null && _BLOB47_LOOKUP$get !== void 0 ? _BLOB47_LOOKUP$get : 0;
}
/** Bake a tangent-space 3x3 Sobel normal map (`RGBA`) from pixel luminance + alpha silhouette height. */
function bakeNormalMapRgba(rgba, width, height, opts) {
	var _opts$strength, _opts$alphaWeight;
	const strength = (_opts$strength = opts === null || opts === void 0 ? void 0 : opts.strength) !== null && _opts$strength !== void 0 ? _opts$strength : 2.4;
	const alphaWeight = (_opts$alphaWeight = opts === null || opts === void 0 ? void 0 : opts.alphaWeight) !== null && _opts$alphaWeight !== void 0 ? _opts$alphaWeight : .65;
	const out = new Uint8ClampedArray(width * height * 4);
	const hMap = new Float32Array(width * height);
	for (let i = 0, p = 0; i < hMap.length; i++, p += 4) {
		const a = rgba[p + 3] / 255;
		const lum = (rgba[p] * .299 + rgba[p + 1] * .587 + rgba[p + 2] * .114) / 255;
		hMap[i] = a * (alphaWeight + (1 - alphaWeight) * lum);
	}
	const sampleH = (x, y) => {
		const cx = Math.max(0, Math.min(width - 1, x));
		const cy = Math.max(0, Math.min(height - 1, y));
		return hMap[cy * width + cx];
	};
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
		const o = (y * width + x) * 4;
		if (rgba[o + 3] === 0) {
			out[o] = 128;
			out[o + 1] = 128;
			out[o + 2] = 255;
			out[o + 3] = 0;
			continue;
		}
		const tl = sampleH(x - 1, y - 1), t = sampleH(x, y - 1), tr = sampleH(x + 1, y - 1);
		const l = sampleH(x - 1, y), r = sampleH(x + 1, y);
		const bl = sampleH(x - 1, y + 1), b = sampleH(x, y + 1), br = sampleH(x + 1, y + 1);
		const dx = tr + 2 * r + br - (tl + 2 * l + bl);
		const dy = bl + 2 * b + br - (tl + 2 * t + tr);
		let nx = -dx * strength;
		let ny = -dy * strength;
		let nz = 1;
		const len = Math.hypot(nx, ny, nz) || 1;
		nx /= len;
		ny /= len;
		nz /= len;
		out[o] = Math.round((nx * .5 + .5) * 255);
		out[o + 1] = Math.round((ny * .5 + .5) * 255);
		out[o + 2] = Math.round((nz * .5 + .5) * 255);
		out[o + 3] = rgba[o + 3];
	}
	return out;
}
function sampleStyleTexel(style, px, py, ramp, seed) {
	const n = hash2D(px, py, seed);
	if (style === "cobble") {
		const row = Math.floor(py / 6);
		const shift = (row & 1) * 4;
		const lx = (px + shift) % 8;
		const ly = py % 6;
		if (ly === 0 || lx === 0) return ramp[3];
		if (ly === 1 && lx < 6) return ramp[0];
		if (ly === 5 || lx === 7) return ramp[2];
		const stoneTone = hash2D(Math.floor((px + shift) / 8), row, seed + 17);
		return stoneTone > .65 ? mixRgb(ramp[1], ramp[0], .25) : stoneTone < .28 ? mixRgb(ramp[1], ramp[2], .28) : ramp[1];
	}
	if (style === "stone_brick") {
		const lx = (px + (Math.floor(py / 8) & 1) * 8) % 16;
		const ly = py % 8;
		if (ly === 0 || lx === 0) return ramp[3];
		if (ly === 1) return ramp[0];
		if (ly === 7) return ramp[2];
		return n > .82 ? ramp[2] : ramp[1];
	}
	if (style === "grass") {
		const tuft = hash2D(px >> 1, py >> 2, seed + 31);
		if (tuft > .76 && (py & 3) < 2) return ramp[0];
		if (tuft < .2 && (py & 3) >= 2) return ramp[2];
		return n > .62 ? mixRgb(ramp[1], ramp[0], .18) : ramp[1];
	}
	if (style === "water") {
		if (Math.sin(px * .45 + (py >> 2) * 1.7) > .82 && py % 5 === 1) return ramp[0];
		return n > .55 ? ramp[1] : mixRgb(ramp[1], ramp[2], .22);
	}
	if (n > .9) return ramp[0];
	if (n < .12) return ramp[2];
	return ramp[1];
}
function evalDualGridInside(mask, u, v) {
	const tl = mask & 1 ? 1 : 0;
	const tr = mask & 2 ? 1 : 0;
	const bl = mask & 4 ? 1 : 0;
	const br = mask & 8 ? 1 : 0;
	const top = tl * (1 - u) + tr * u;
	const bot = bl * (1 - u) + br * u;
	return top * (1 - v) + bot * v;
}
/**
* Bake a 16-tile (`4x4` grid) Dual-Grid pixel-art tileset with rich surface micro-texture,
* 1px sunlit/shaded transition bevels, optional edge extrusion, and 3x3 Sobel normal map for `@holtjs/stage`.
*/
function bakePixelDualGridSheet(spec) {
	var _spec$tileSize, _spec$extrude, _spec$style, _spec$seed, _spec$normalStrength;
	const ts = Math.max(8, Math.floor((_spec$tileSize = spec.tileSize) !== null && _spec$tileSize !== void 0 ? _spec$tileSize : 32));
	const extrude = Math.max(0, Math.floor((_spec$extrude = spec.extrude) !== null && _spec$extrude !== void 0 ? _spec$extrude : 0));
	const stride = ts + extrude * 2;
	const cols = 4, rows = 4;
	const width = stride * cols, height = stride * rows;
	const canvas = new PixelCanvas(width, height);
	const ramp = derivePixelRamp(spec.baseColor);
	const bgRgb = spec.backgroundColor ? parseHexRgb(spec.backgroundColor) : null;
	const style = (_spec$style = spec.style) !== null && _spec$style !== void 0 ? _spec$style : "grass";
	const seed = (_spec$seed = spec.seed) !== null && _spec$seed !== void 0 ? _spec$seed : 1337;
	const frames = [];
	for (let mask = 0; mask < 16; mask++) {
		const ox = mask % cols * stride + extrude;
		const oy = Math.floor(mask / cols) * stride + extrude;
		frames.push({
			index: mask,
			mask,
			x: ox,
			y: oy,
			w: ts,
			h: ts
		});
		for (let ly = 0; ly < ts; ly++) {
			const v = (ly + .5) / ts;
			for (let lx = 0; lx < ts; lx++) {
				const u = (lx + .5) / ts;
				const jitter = (hash2D(lx, ly, seed + mask * 7) - .5) * .06;
				if (evalDualGridInside(mask, u, v) + jitter >= .5) {
					const fUp = evalDualGridInside(mask, u, Math.max(0, v - 1.2 / ts));
					const fDn = evalDualGridInside(mask, u, Math.min(1, v + 1.2 / ts));
					const fLf = evalDualGridInside(mask, Math.max(0, u - 1.2 / ts), v);
					const fRt = evalDualGridInside(mask, Math.min(1, u + 1.2 / ts), v);
					if (fDn < .5 || fRt < .5) canvas.setPixel(ox + lx, oy + ly, ramp[3], 255);
					else if (fUp < .5 || fLf < .5) canvas.setPixel(ox + lx, oy + ly, ramp[0], 255);
					else canvas.setPixel(ox + lx, oy + ly, sampleStyleTexel(style, lx, ly, ramp, seed), 255);
				} else if (bgRgb) canvas.setPixel(ox + lx, oy + ly, bgRgb, 255);
			}
		}
		if (extrude > 0) {
			const buf = canvas.rgba;
			const rowBytes = ts * 4;
			const topSrc = (oy * width + ox) * 4;
			const botSrc = ((oy + ts - 1) * width + ox) * 4;
			for (let e = 1; e <= extrude; e++) {
				buf.set(buf.subarray(topSrc, topSrc + rowBytes), ((oy - e) * width + ox) * 4);
				buf.set(buf.subarray(botSrc, botSrc + rowBytes), ((oy + ts - 1 + e) * width + ox) * 4);
			}
			for (let ry = oy - extrude; ry < oy + ts + extrude; ry++) {
				const leftSrc = (ry * width + ox) * 4;
				const rightSrc = (ry * width + ox + ts - 1) * 4;
				for (let e = 1; e <= extrude; e++) {
					const lDst = leftSrc - e * 4;
					buf[lDst] = buf[leftSrc];
					buf[lDst + 1] = buf[leftSrc + 1];
					buf[lDst + 2] = buf[leftSrc + 2];
					buf[lDst + 3] = buf[leftSrc + 3];
					const rDst = rightSrc + e * 4;
					buf[rDst] = buf[rightSrc];
					buf[rDst + 1] = buf[rightSrc + 1];
					buf[rDst + 2] = buf[rightSrc + 2];
					buf[rDst + 3] = buf[rightSrc + 3];
				}
			}
		}
	}
	const normalRgba = spec.bakeNormals !== false ? bakeNormalMapRgba(canvas.rgba, width, height, { strength: (_spec$normalStrength = spec.normalStrength) !== null && _spec$normalStrength !== void 0 ? _spec$normalStrength : 2.6 }) : void 0;
	return {
		id: spec.id,
		width,
		height,
		tileSize: ts,
		columns: cols,
		rows,
		tileCount: 16,
		rgba: canvas.rgba,
		...normalRgba ? { normalRgba } : {},
		frames
	};
}
/**
* Bake a 47-tile (`8x6` grid) Blob autotile spritesheet for stone masonry walls, wrought-iron fences,
* or wooden palisades with top cap highlights, front-face masonry, and paired normal map.
*/
function bakePixelBlob47Sheet(spec) {
	var _spec$tileSize2, _spec$faceColor, _spec$style2, _spec$seed2;
	const ts = Math.max(12, Math.floor((_spec$tileSize2 = spec.tileSize) !== null && _spec$tileSize2 !== void 0 ? _spec$tileSize2 : 32));
	const cols = 8, rows = 6;
	const width = ts * cols, height = ts * rows;
	const canvas = new PixelCanvas(width, height);
	const capRamp = derivePixelRamp(spec.capColor);
	const faceRamp = derivePixelRamp((_spec$faceColor = spec.faceColor) !== null && _spec$faceColor !== void 0 ? _spec$faceColor : rgbShiftDarker(spec.capColor));
	const style = (_spec$style2 = spec.style) !== null && _spec$style2 !== void 0 ? _spec$style2 : "stone_wall";
	const seed = (_spec$seed2 = spec.seed) !== null && _spec$seed2 !== void 0 ? _spec$seed2 : 2026;
	const frames = [];
	const half = ts * .5;
	const barHalf = style === "iron_fence" ? Math.max(2, Math.round(ts * .12)) : Math.max(4, Math.round(ts * .24));
	for (let idx = 0; idx < BLOB47_CANONICAL_MASKS.length; idx++) {
		const mask = BLOB47_CANONICAL_MASKS[idx];
		const ox = idx % cols * ts;
		const oy = Math.floor(idx / cols) * ts;
		frames.push({
			index: idx,
			mask,
			x: ox,
			y: oy,
			w: ts,
			h: ts
		});
		const n = (mask & 1) !== 0, e = (mask & 4) !== 0, s = (mask & 16) !== 0, w = (mask & 64) !== 0;
		const tile = new PixelCanvas(ts, ts);
		tile.fillRect(half - barHalf, half - barHalf, barHalf * 2, barHalf * 2, capRamp[1]);
		if (n) tile.fillRect(half - barHalf, 0, barHalf * 2, half, capRamp[1]);
		if (s) tile.fillRect(half - barHalf, half, barHalf * 2, half, capRamp[1]);
		if (w) tile.fillRect(0, half - barHalf, half, barHalf * 2, capRamp[1]);
		if (e) tile.fillRect(half, half - barHalf, half, barHalf * 2, capRamp[1]);
		const skirtH = Math.max(3, Math.round(ts * .22));
		for (let y = 0; y < ts - 1; y++) for (let x = 0; x < ts; x++) {
			const a = tile.getPixel(x, y)[3];
			const aBelow = tile.getPixel(x, y + 1)[3];
			if (a > 0 && y > 0 && tile.getPixel(x, y - 1)[3] === 0) tile.setPixel(x, y, capRamp[0]);
			else if (a > 0 && aBelow === 0) for (let sy = 1; sy <= skirtH && y + sy < ts; sy++) {
				const brick = (x + sy * 3) % 6 === 0 ? faceRamp[2] : faceRamp[1];
				tile.setPixel(x, y + sy, sy === skirtH ? faceRamp[3] : brick);
			}
			else if (a > 0 && hash2D(x, y, seed + idx) > .82) tile.setPixel(x, y, capRamp[2]);
		}
		if (style === "iron_fence") {
			for (let sx = 3; sx < ts - 2; sx += 6) if (w && sx < half - barHalf || e && sx > half + barHalf) tile.drawLine(sx, half - barHalf - 4, sx, half + barHalf + 2, capRamp[0]);
		}
		tile.addSelectiveOutline(capRamp[3]);
		canvas.blit(tile, ox, oy);
	}
	const normalRgba = spec.bakeNormals !== false ? bakeNormalMapRgba(canvas.rgba, width, height, { strength: 2.8 }) : void 0;
	return {
		id: spec.id,
		width,
		height,
		tileSize: ts,
		columns: cols,
		rows,
		tileCount: BLOB47_CANONICAL_MASKS.length,
		rgba: canvas.rgba,
		...normalRgba ? { normalRgba } : {},
		frames
	};
}
function rgbShiftDarker(hex) {
	const c = mixRgb(parseHexRgb(hex), [
		28,
		22,
		36
	], .32);
	const h = (n) => c[n].toString(16).padStart(2, "0");
	return `#${h(0)}${h(1)}${h(2)}`;
}
export { computeBlob47Index as a, bakePixelDualGridSheet as i, bakeNormalMapRgba as n, computeDualGridMask as o, bakePixelBlob47Sheet as r, tilemap_exports as s, BLOB47_CANONICAL_MASKS as t };
