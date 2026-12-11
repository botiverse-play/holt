import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { o as encodePngRgba, t as PixelCanvas } from "./pixel-Ca9yOdNe.js";
// src/inspect.ts
var inspect_exports = /* @__PURE__ */ __exportAll({ renderContactSheet: () => renderContactSheet });
const GLYPHS_3X5 = {
	A: [
		2,
		5,
		7,
		5,
		5
	],
	B: [
		6,
		5,
		6,
		5,
		6
	],
	C: [
		3,
		4,
		4,
		4,
		3
	],
	D: [
		6,
		5,
		5,
		5,
		6
	],
	E: [
		7,
		4,
		6,
		4,
		7
	],
	F: [
		7,
		4,
		6,
		4,
		4
	],
	G: [
		3,
		4,
		5,
		5,
		3
	],
	H: [
		5,
		5,
		7,
		5,
		5
	],
	I: [
		7,
		2,
		2,
		2,
		7
	],
	J: [
		1,
		1,
		1,
		5,
		2
	],
	K: [
		5,
		5,
		6,
		5,
		5
	],
	L: [
		4,
		4,
		4,
		4,
		7
	],
	M: [
		5,
		7,
		7,
		5,
		5
	],
	N: [
		6,
		5,
		5,
		5,
		5
	],
	O: [
		2,
		5,
		5,
		5,
		2
	],
	P: [
		6,
		5,
		6,
		4,
		4
	],
	Q: [
		2,
		5,
		5,
		7,
		3
	],
	R: [
		6,
		5,
		6,
		5,
		5
	],
	S: [
		3,
		4,
		2,
		1,
		6
	],
	T: [
		7,
		2,
		2,
		2,
		2
	],
	U: [
		5,
		5,
		5,
		5,
		7
	],
	V: [
		5,
		5,
		5,
		5,
		2
	],
	W: [
		5,
		5,
		7,
		7,
		5
	],
	X: [
		5,
		5,
		2,
		5,
		5
	],
	Y: [
		5,
		5,
		2,
		2,
		2
	],
	Z: [
		7,
		1,
		2,
		4,
		7
	],
	"0": [
		7,
		5,
		5,
		5,
		7
	],
	"1": [
		2,
		6,
		2,
		2,
		7
	],
	"2": [
		6,
		1,
		2,
		4,
		7
	],
	"3": [
		6,
		1,
		2,
		1,
		6
	],
	"4": [
		5,
		5,
		7,
		1,
		1
	],
	"5": [
		7,
		4,
		6,
		1,
		6
	],
	"6": [
		3,
		4,
		6,
		5,
		2
	],
	"7": [
		7,
		1,
		2,
		2,
		2
	],
	"8": [
		2,
		5,
		2,
		5,
		2
	],
	"9": [
		2,
		5,
		3,
		1,
		6
	],
	":": [
		0,
		2,
		0,
		2,
		0
	],
	"-": [
		0,
		0,
		7,
		0,
		0
	],
	"_": [
		0,
		0,
		0,
		0,
		7
	],
	".": [
		0,
		0,
		0,
		0,
		2
	],
	"/": [
		1,
		1,
		2,
		4,
		4
	],
	"(": [
		2,
		4,
		4,
		4,
		2
	],
	")": [
		2,
		1,
		1,
		1,
		2
	],
	"+": [
		0,
		2,
		7,
		2,
		0
	],
	"%": [
		5,
		1,
		2,
		4,
		5
	]
};
function drawBitmapText(canvas, text, x, y, color, fontScale = 2) {
	let cx = Math.floor(x);
	const up = text.toUpperCase();
	for (let i = 0; i < up.length; i++) {
		var _GLYPHS_3X5$ch;
		const ch = up[i];
		if (ch === " ") {
			cx += 4 * fontScale;
			continue;
		}
		const rows = (_GLYPHS_3X5$ch = GLYPHS_3X5[ch]) !== null && _GLYPHS_3X5$ch !== void 0 ? _GLYPHS_3X5$ch : GLYPHS_3X5["-"];
		for (let r = 0; r < 5; r++) {
			const bits = rows[r];
			for (let c = 0; c < 3; c++) if (bits >> 2 - c & 1) canvas.fillRect(cx + c * fontScale, y + r * fontScale, fontScale, fontScale, color);
		}
		cx += 4 * fontScale;
	}
}
/**
* Render a multi-card 4x nearest-neighbor pixel-art inspection sheet onto a dark checkerboard backdrop
* with crisp bitmap labels, dimensions, cell boundaries, ground baselines, and socket markers.
*/
function renderContactSheet(items, opts = {}) {
	var _opts$scale, _opts$columns, _opts$checkerSize;
	const scale = Math.max(1, Math.min(12, Math.floor((_opts$scale = opts.scale) !== null && _opts$scale !== void 0 ? _opts$scale : 4)));
	const cols = Math.max(1, Math.min(items.length || 1, Math.floor((_opts$columns = opts.columns) !== null && _opts$columns !== void 0 ? _opts$columns : 3)));
	const rows = Math.max(1, Math.ceil(items.length / cols));
	const checker = Math.max(4, Math.floor((_opts$checkerSize = opts.checkerSize) !== null && _opts$checkerSize !== void 0 ? _opts$checkerSize : 8));
	const headerH = 22;
	const gap = 14;
	const outerPad = 16;
	const titleBarH = opts.title ? 28 : 0;
	const colW = new Array(cols).fill(120);
	const rowH = new Array(rows).fill(80);
	items.forEach((it, idx) => {
		const c = idx % cols;
		const r = Math.floor(idx / cols);
		const sw = it.sprite.width * scale + 24;
		const sh = it.sprite.height * scale + headerH + 24;
		const minLabelW = (it.label.length + 8) * 8 + 24;
		colW[c] = Math.max(colW[c], sw, minLabelW);
		rowH[r] = Math.max(rowH[r], sh);
	});
	const totalW = 32 + colW.reduce((a, b) => a + b, 0) + gap * (cols - 1);
	const totalH = 32 + titleBarH + rowH.reduce((a, b) => a + b, 0) + gap * (rows - 1);
	const sheet = new PixelCanvas(totalW, totalH);
	sheet.clear([
		17,
		20,
		28
	], 255);
	if (opts.title) drawBitmapText(sheet, opts.title, outerPad, 20, [
		166,
		226,
		54
	], 2);
	let yCursor = outerPad + titleBarH;
	for (let r = 0; r < rows; r++) {
		let xCursor = outerPad;
		for (let c = 0; c < cols; c++) {
			const idx = r * cols + c;
			const cw = colW[c], ch = rowH[r];
			if (idx < items.length) {
				var _it$markers;
				const it = items[idx];
				sheet.fillRect(xCursor, yCursor, cw, ch, [
					26,
					31,
					44
				]);
				sheet.strokeRect(xCursor, yCursor, cw, ch, [
					56,
					66,
					90
				]);
				drawBitmapText(sheet, `${it.label} (${it.sprite.width}X${it.sprite.height})`, xCursor + 8, yCursor + 7, [
					226,
					232,
					240
				], 2);
				const viewW = it.sprite.width * scale;
				const viewH = it.sprite.height * scale;
				const vx = xCursor + Math.floor((cw - viewW) * .5);
				const vy = yCursor + headerH + Math.floor((ch - headerH - viewH) * .5);
				for (let py = 0; py < viewH; py++) for (let px = 0; px < viewW; px++) {
					const dark = (px / checker | 0) + (py / checker | 0) & 1;
					sheet.setPixel(vx + px, vy + py, dark ? [
						30,
						35,
						48
					] : [
						40,
						47,
						64
					], 255);
				}
				const sp = it.sprite;
				for (let sy = 0; sy < sp.height; sy++) for (let sx = 0; sx < sp.width; sx++) {
					const o = (sy * sp.width + sx) * 4;
					const a = sp.rgba[o + 3];
					if (a === 0) continue;
					const rgb = [
						sp.rgba[o],
						sp.rgba[o + 1],
						sp.rgba[o + 2]
					];
					sheet.fillRect(vx + sx * scale, vy + sy * scale, scale, scale, rgb, a);
				}
				if (it.cellW && it.cellW < sp.width) for (let gx = it.cellW; gx < sp.width; gx += it.cellW) sheet.fillRect(vx + gx * scale, vy, 1, viewH, [
					100,
					116,
					139
				], 130);
				if (it.cellH && it.cellH < sp.height) for (let gy = it.cellH; gy < sp.height; gy += it.cellH) sheet.fillRect(vx, vy + gy * scale, viewW, 1, [
					100,
					116,
					139
				], 130);
				if (it.baseY !== void 0) {
					const by = vy + Math.round(it.baseY * scale);
					sheet.fillRect(vx, by, viewW, 1, [
						56,
						189,
						248
					], 160);
				}
				if ((_it$markers = it.markers) === null || _it$markers === void 0 ? void 0 : _it$markers.length) for (const m of it.markers) {
					var _m$color;
					const mx = vx + Math.round(m.x * scale);
					const my = vy + Math.round(m.y * scale);
					const mc = (_m$color = m.color) !== null && _m$color !== void 0 ? _m$color : [
						250,
						204,
						21
					];
					sheet.fillRect(mx - 3, my, 7, 1, mc, 235);
					sheet.fillRect(mx, my - 3, 1, 7, mc, 235);
				}
				sheet.strokeRect(vx - 1, vy - 1, viewW + 2, viewH + 2, [
					71,
					85,
					105
				]);
			}
			xCursor += cw + gap;
		}
		yCursor += rowH[r] + gap;
	}
	return {
		width: sheet.width,
		height: sheet.height,
		scale,
		rgba: sheet.rgba,
		png: encodePngRgba(sheet.width, sheet.height, sheet.rgba)
	};
}
export { renderContactSheet as n, inspect_exports as t };
