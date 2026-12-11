import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { a as encodePng8Rgba, o as encodePngRgba } from "./pixel-Ca9yOdNe.js";
import { n as bakeNormalMapRgba } from "./tilemap-p3hIBkWh.js";
// src/atlas.ts
var atlas_exports = /* @__PURE__ */ __exportAll({
	extrudeRectRgba: () => extrudeRectRgba,
	packMultiSpriteAtlas: () => packMultiSpriteAtlas,
	packSpriteAtlas: () => packSpriteAtlas,
	registerAtlasOnStage: () => registerAtlasOnStage,
	registerMultiAtlasOnStage: () => registerMultiAtlasOnStage,
	writeRgbaToCanvas: () => writeRgbaToCanvas
});
function nextPow2(n) {
	let p = 1;
	while (p < n) p <<= 1;
	return p;
}
/**
* Repeat the outermost edge and corner texels of rectangle `(rx, ry, rw, rh)` outward by `extrude` pixels
* inside an RGBA buffer `(bufW × bufH)` so bilinear filtering never bleeds transparent or adjacent-cell texels.
*/
function extrudeRectRgba(buf, bufW, bufH, rx, ry, rw, rh, extrude) {
	const ext = Math.max(0, Math.floor(extrude));
	if (ext <= 0 || rw <= 0 || rh <= 0) return;
	const rowBytes = rw * 4;
	const topSrc = (ry * bufW + rx) * 4;
	const botSrc = ((ry + rh - 1) * bufW + rx) * 4;
	for (let e = 1; e <= ext; e++) {
		if (ry - e >= 0) buf.set(buf.subarray(topSrc, topSrc + rowBytes), ((ry - e) * bufW + rx) * 4);
		if (ry + rh - 1 + e < bufH) buf.set(buf.subarray(botSrc, botSrc + rowBytes), ((ry + rh - 1 + e) * bufW + rx) * 4);
	}
	const yStart = Math.max(0, ry - ext);
	const yEnd = Math.min(bufH, ry + rh + ext);
	for (let cy = yStart; cy < yEnd; cy++) {
		const leftSrc = (cy * bufW + rx) * 4;
		const rightSrc = (cy * bufW + rx + rw - 1) * 4;
		for (let e = 1; e <= ext; e++) {
			if (rx - e >= 0) {
				const lDst = leftSrc - e * 4;
				buf[lDst] = buf[leftSrc];
				buf[lDst + 1] = buf[leftSrc + 1];
				buf[lDst + 2] = buf[leftSrc + 2];
				buf[lDst + 3] = buf[leftSrc + 3];
			}
			if (rx + rw - 1 + e < bufW) {
				const rDst = rightSrc + e * 4;
				buf[rDst] = buf[rightSrc];
				buf[rDst + 1] = buf[rightSrc + 1];
				buf[rDst + 2] = buf[rightSrc + 2];
				buf[rDst + 3] = buf[rightSrc + 3];
			}
		}
	}
}
/**
* Pack multiple sprites, animation strips, or tilesets into one tight RGBA sprite atlas
* (plus optional synchronized tangent-space normal-map atlas) with border padding and edge extrusion.
*/
function packSpriteAtlas(items, opts = {}) {
	var _opts$padding, _opts$maxWidth;
	const rawPad = Math.max(0, Math.floor((_opts$padding = opts.padding) !== null && _opts$padding !== void 0 ? _opts$padding : 2));
	const extrude = opts.extrude !== void 0 ? Math.max(0, Math.floor(opts.extrude)) : Math.floor(rawPad / 2);
	const pad = Math.max(rawPad, extrude * 2);
	const maxW = Math.max(64, Math.floor((_opts$maxWidth = opts.maxWidth) !== null && _opts$maxWidth !== void 0 ? _opts$maxWidth : 1024));
	const sorted = [...items].sort((a, b) => b.height - a.height || b.width - a.width);
	const placements = [];
	let curX = pad;
	let curY = pad;
	let rowH = 0;
	let usedW = pad * 2;
	for (const item of sorted) {
		if (curX + item.width + pad > maxW && curX > pad) {
			curX = pad;
			curY += rowH + pad;
			rowH = 0;
		}
		placements.push({
			item,
			x: curX,
			y: curY
		});
		curX += item.width + pad;
		if (curX > usedW) usedW = curX;
		if (item.height > rowH) rowH = item.height;
	}
	const rawW = Math.max(1, usedW);
	const rawH = Math.max(1, curY + rowH + pad);
	const width = opts.powerOfTwo ? nextPow2(rawW) : rawW;
	const height = opts.powerOfTwo ? nextPow2(rawH) : rawH;
	const rgba = new Uint8ClampedArray(width * height * 4);
	const wantNormals = opts.bakeNormals !== false;
	const normalRgba = wantNormals ? new Uint8ClampedArray(width * height * 4) : void 0;
	const frames = {};
	for (const { item, x, y } of placements) {
		var _item$normalRgba, _item$pivotX, _item$pivotY, _item$subFrames, _sf$pivotX, _sf$pivotY;
		const itemNorm = wantNormals ? (_item$normalRgba = item.normalRgba) !== null && _item$normalRgba !== void 0 ? _item$normalRgba : bakeNormalMapRgba(item.rgba, item.width, item.height) : void 0;
		for (let sy = 0; sy < item.height; sy++) {
			const srcOff = sy * item.width * 4;
			const dstOff = ((y + sy) * width + x) * 4;
			rgba.set(item.rgba.subarray(srcOff, srcOff + item.width * 4), dstOff);
			if (normalRgba && itemNorm) normalRgba.set(itemNorm.subarray(srcOff, srcOff + item.width * 4), dstOff);
		}
		if (extrude > 0) {
			extrudeRectRgba(rgba, width, height, x, y, item.width, item.height, extrude);
			if (normalRgba) extrudeRectRgba(normalRgba, width, height, x, y, item.width, item.height, extrude);
		}
		frames[item.id] = {
			key: item.id,
			x,
			y,
			w: item.width,
			h: item.height,
			pivotX: (_item$pivotX = item.pivotX) !== null && _item$pivotX !== void 0 ? _item$pivotX : .5,
			pivotY: (_item$pivotY = item.pivotY) !== null && _item$pivotY !== void 0 ? _item$pivotY : .5
		};
		if ((_item$subFrames = item.subFrames) === null || _item$subFrames === void 0 ? void 0 : _item$subFrames.length) for (const sf of item.subFrames) frames[sf.key] = {
			key: sf.key,
			x: x + sf.x,
			y: y + sf.y,
			w: sf.w,
			h: sf.h,
			pivotX: (_sf$pivotX = sf.pivotX) !== null && _sf$pivotX !== void 0 ? _sf$pivotX : .5,
			pivotY: (_sf$pivotY = sf.pivotY) !== null && _sf$pivotY !== void 0 ? _sf$pivotY : .5
		};
	}
	return {
		width,
		height,
		rgba,
		...normalRgba ? { normalRgba } : {},
		frames,
		toPng() {
			return encodePngRgba(width, height, rgba);
		},
		toPng8(maxColors = 256) {
			return encodePng8Rgba(width, height, rgba, maxColors);
		},
		toNormalPng() {
			return normalRgba ? encodePngRgba(width, height, normalRgba) : null;
		}
	};
}
/**
* Pack sprites across as many `<= maxWidth x maxHeight` pages (default `4096 x 4096`) as needed so
* no texture page ever exceeds GPU `MAX_TEXTURE_SIZE`, emitting `page: 0..P-1` on every frame for `@holtjs/stage@>=0.13.0`!
*/
function packMultiSpriteAtlas(items, opts = {}) {
	var _opts$padding2, _opts$maxWidth2, _opts$maxHeight;
	const rawPad = Math.max(0, Math.floor((_opts$padding2 = opts.padding) !== null && _opts$padding2 !== void 0 ? _opts$padding2 : 2));
	const extrude = opts.extrude !== void 0 ? Math.max(0, Math.floor(opts.extrude)) : Math.floor(rawPad / 2);
	const pad = Math.max(rawPad, extrude * 2);
	const maxW = Math.max(64, Math.floor((_opts$maxWidth2 = opts.maxWidth) !== null && _opts$maxWidth2 !== void 0 ? _opts$maxWidth2 : 4096));
	const maxH = Math.max(64, Math.floor((_opts$maxHeight = opts.maxHeight) !== null && _opts$maxHeight !== void 0 ? _opts$maxHeight : 4096));
	const wantNormals = opts.bakeNormals !== false;
	const sorted = [...items].sort((a, b) => b.height - a.height || b.width - a.width);
	const pageBins = [];
	let curPlacements = [];
	let curX = pad;
	let curY = pad;
	let rowH = 0;
	let usedW = pad * 2;
	const flushPage = () => {
		if (curPlacements.length === 0 && pageBins.length > 0) return;
		pageBins.push({
			placements: curPlacements,
			usedW: Math.max(1, usedW),
			usedH: Math.max(1, curY + rowH + pad)
		});
		curPlacements = [];
		curX = pad;
		curY = pad;
		rowH = 0;
		usedW = pad * 2;
	};
	for (const item of sorted) {
		if (curX + item.width + pad > maxW && curX > pad) {
			curX = pad;
			curY += rowH + pad;
			rowH = 0;
		}
		if (curY + item.height + pad > maxH && curPlacements.length > 0) flushPage();
		curPlacements.push({
			item,
			x: curX,
			y: curY
		});
		curX += item.width + pad;
		if (curX > usedW) usedW = curX;
		if (item.height > rowH) rowH = item.height;
	}
	flushPage();
	const frames = {};
	const pages = pageBins.map((bin, pageIdx) => {
		const width = opts.powerOfTwo ? nextPow2(bin.usedW) : bin.usedW;
		const height = opts.powerOfTwo ? nextPow2(bin.usedH) : bin.usedH;
		const rgba = new Uint8ClampedArray(width * height * 4);
		const normalRgba = wantNormals ? new Uint8ClampedArray(width * height * 4) : void 0;
		for (const { item, x, y } of bin.placements) {
			var _item$normalRgba2, _item$pivotX2, _item$pivotY2, _item$subFrames2, _sf$pivotX2, _sf$pivotY2;
			const itemNorm = wantNormals ? (_item$normalRgba2 = item.normalRgba) !== null && _item$normalRgba2 !== void 0 ? _item$normalRgba2 : bakeNormalMapRgba(item.rgba, item.width, item.height) : void 0;
			for (let sy = 0; sy < item.height; sy++) {
				const srcOff = sy * item.width * 4;
				const dstOff = ((y + sy) * width + x) * 4;
				rgba.set(item.rgba.subarray(srcOff, srcOff + item.width * 4), dstOff);
				if (normalRgba && itemNorm) normalRgba.set(itemNorm.subarray(srcOff, srcOff + item.width * 4), dstOff);
			}
			if (extrude > 0) {
				extrudeRectRgba(rgba, width, height, x, y, item.width, item.height, extrude);
				if (normalRgba) extrudeRectRgba(normalRgba, width, height, x, y, item.width, item.height, extrude);
			}
			frames[item.id] = {
				key: item.id,
				page: pageIdx,
				x,
				y,
				w: item.width,
				h: item.height,
				pivotX: (_item$pivotX2 = item.pivotX) !== null && _item$pivotX2 !== void 0 ? _item$pivotX2 : .5,
				pivotY: (_item$pivotY2 = item.pivotY) !== null && _item$pivotY2 !== void 0 ? _item$pivotY2 : .5
			};
			if ((_item$subFrames2 = item.subFrames) === null || _item$subFrames2 === void 0 ? void 0 : _item$subFrames2.length) for (const sf of item.subFrames) frames[sf.key] = {
				key: sf.key,
				page: pageIdx,
				x: x + sf.x,
				y: y + sf.y,
				w: sf.w,
				h: sf.h,
				pivotX: (_sf$pivotX2 = sf.pivotX) !== null && _sf$pivotX2 !== void 0 ? _sf$pivotX2 : .5,
				pivotY: (_sf$pivotY2 = sf.pivotY) !== null && _sf$pivotY2 !== void 0 ? _sf$pivotY2 : .5
			};
		}
		return {
			page: pageIdx,
			width,
			height,
			rgba,
			...normalRgba ? { normalRgba } : {},
			toPng: () => encodePngRgba(width, height, rgba),
			toPng8: (maxColors = 256) => encodePng8Rgba(width, height, rgba, maxColors),
			toNormalPng: () => normalRgba ? encodePngRgba(width, height, normalRgba) : null
		};
	});
	return {
		pageCount: pages.length,
		pages,
		frames
	};
}
/** Copy any `PixelSpriteLike` (`{ width, height, rgba }`) onto a browser or `@napi-rs/canvas` 2D canvas. */
function writeRgbaToCanvas(sprite, createCanvas) {
	const canvas = createCanvas(sprite.width, sprite.height);
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("writeRgbaToCanvas: 2D context unavailable");
	const img = ctx.createImageData(sprite.width, sprite.height);
	img.data.set(sprite.rgba);
	ctx.putImageData(img, 0, 0);
	return canvas;
}
/**
* Register a `PackedSpriteAtlas` (and all of its named frames) directly onto a `@holtjs/stage` `Scene`
* in one call, using `scene.textures.exists(key)` safely.
*/
function registerAtlasOnStage(scene, textureKey, atlas, createCanvas) {
	if (!scene.textures.exists(textureKey)) {
		const canvas = writeRgbaToCanvas(atlas, createCanvas);
		const tex = scene.textures.addCanvas(textureKey, canvas);
		if (tex) for (const f of Object.values(atlas.frames)) tex.add(f.key, 0, f.x, f.y, f.w, f.h, {
			pivotX: f.pivotX,
			pivotY: f.pivotY
		});
	}
	const normalKey = `${textureKey}_normal`;
	if (atlas.normalRgba && !scene.textures.exists(normalKey)) {
		const nCanvas = writeRgbaToCanvas({
			width: atlas.width,
			height: atlas.height,
			rgba: atlas.normalRgba
		}, createCanvas);
		const nTex = scene.textures.addCanvas(normalKey, nCanvas);
		if (nTex) for (const f of Object.values(atlas.frames)) nTex.add(f.key, 0, f.x, f.y, f.w, f.h, {
			pivotX: f.pivotX,
			pivotY: f.pivotY
		});
	}
}
/**
* Register a `PackedMultiSpriteAtlas` (`1..N` pages `<= 4096x4096`) directly onto a `@holtjs/stage@>=0.13.0` `Scene`!
*/
function registerMultiAtlasOnStage(scene, textureKey, atlas, createCanvas) {
	if (atlas.pages.length === 0) return;
	if (!scene.textures.exists(textureKey)) {
		const c0 = writeRgbaToCanvas(atlas.pages[0], createCanvas);
		const tex = scene.textures.addCanvas(textureKey, c0);
		if (tex) {
			var _tex$addSource, _f$page;
			for (let p = 1; p < atlas.pages.length; p++) (_tex$addSource = tex.addSource) === null || _tex$addSource === void 0 ? void 0 : _tex$addSource.call(tex, writeRgbaToCanvas(atlas.pages[p], createCanvas));
			for (const f of Object.values(atlas.frames)) tex.add(f.key, (_f$page = f.page) !== null && _f$page !== void 0 ? _f$page : 0, f.x, f.y, f.w, f.h, {
				pivotX: f.pivotX,
				pivotY: f.pivotY
			});
		}
	}
	const normalKey = `${textureKey}_normal`;
	if (atlas.pages[0].normalRgba && !scene.textures.exists(normalKey)) {
		const p0 = atlas.pages[0];
		const n0 = writeRgbaToCanvas({
			width: p0.width,
			height: p0.height,
			rgba: p0.normalRgba
		}, createCanvas);
		const nTex = scene.textures.addCanvas(normalKey, n0);
		if (nTex) {
			var _f$page2;
			for (let p = 1; p < atlas.pages.length; p++) {
				var _nTex$addSource;
				const pg = atlas.pages[p];
				if (pg.normalRgba) (_nTex$addSource = nTex.addSource) === null || _nTex$addSource === void 0 ? void 0 : _nTex$addSource.call(nTex, writeRgbaToCanvas({
					width: pg.width,
					height: pg.height,
					rgba: pg.normalRgba
				}, createCanvas));
			}
			for (const f of Object.values(atlas.frames)) nTex.add(f.key, (_f$page2 = f.page) !== null && _f$page2 !== void 0 ? _f$page2 : 0, f.x, f.y, f.w, f.h, {
				pivotX: f.pivotX,
				pivotY: f.pivotY
			});
		}
	}
}
export { registerAtlasOnStage as a, packSpriteAtlas as i, extrudeRectRgba as n, registerMultiAtlasOnStage as o, packMultiSpriteAtlas as r, writeRgbaToCanvas as s, atlas_exports as t };
