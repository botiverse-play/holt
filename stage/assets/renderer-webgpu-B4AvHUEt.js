import { _ as rgbToCss, a as EventEmitter, g as parseColor, h as packColorAbgr, m as createMatrix2D, o as FilterMode, p as WHITE_RGB, r as BlendModes, u as TintModes } from "./types-CXsCvp1p.js";
// src/camera.ts
var Camera = class {
	x = 0;
	y = 0;
	width;
	height;
	scrollX = 0;
	scrollY = 0;
	zoom = 1;
	/** Active device-pixel ratio applied via `configureHiDpi()` (`1` when unconfigured). */
	dpr = 1;
	alpha = 1;
	originX = .5;
	originY = .5;
	roundPixels = false;
	useBounds = false;
	boundsX = 0;
	boundsY = 0;
	boundsWidth = 0;
	boundsHeight = 0;
	backgroundColor;
	transparent;
	worldView = {
		x: 0,
		y: 0,
		width: 0,
		height: 0,
		right: 0,
		bottom: 0
	};
	matrixCombined = createMatrix2D();
	followTarget = null;
	followLerpX = 1;
	followLerpY = 1;
	followOffsetX = 0;
	followOffsetY = 0;
	deadzoneW = 0;
	deadzoneH = 0;
	constructor(width, height, transparent = false, backgroundColor) {
		this.width = Math.max(1, width);
		this.height = Math.max(1, height);
		this.transparent = transparent;
		this.backgroundColor = backgroundColor !== void 0 ? parseColor(backgroundColor, transparent ? 0 : 1) : {
			r: 0,
			g: 0,
			b: 0,
			a: transparent ? 0 : 1
		};
		this.syncMetrics();
	}
	get displayWidth() {
		return this.width / (this.zoom || 1);
	}
	get displayHeight() {
		return this.height / (this.zoom || 1);
	}
	setBackgroundColor(color) {
		this.backgroundColor = parseColor(color, 1);
		this.transparent = this.backgroundColor.a <= 0;
		return this;
	}
	setRoundPixels(v) {
		this.roundPixels = !!v;
		return this;
	}
	setOrigin(x = .5, y = x) {
		this.originX = x;
		this.originY = y;
		this.syncMetrics();
		return this;
	}
	setZoom(z) {
		this.zoom = z > 0 ? z : 1;
		if (this.useBounds) {
			this.scrollX = this.clampX(this.scrollX);
			this.scrollY = this.clampY(this.scrollY);
		}
		this.syncMetrics();
		return this;
	}
	setScroll(x, y) {
		this.scrollX = this.useBounds ? this.clampX(x) : x;
		this.scrollY = this.useBounds ? this.clampY(y) : y;
		this.syncMetrics();
		return this;
	}
	setViewport(x, y, width, height) {
		this.x = x;
		this.y = y;
		this.width = Math.max(1, width);
		this.height = Math.max(1, height);
		if (this.useBounds) {
			this.scrollX = this.clampX(this.scrollX);
			this.scrollY = this.clampY(this.scrollY);
		}
		this.syncMetrics();
		return this;
	}
	setSize(width, height) {
		this.width = Math.max(1, width);
		this.height = Math.max(1, height);
		if (this.useBounds) {
			this.scrollX = this.clampX(this.scrollX);
			this.scrollY = this.clampY(this.scrollY);
		}
		this.syncMetrics();
		return this;
	}
	setAlpha(a) {
		this.alpha = Math.max(0, Math.min(1, a));
		return this;
	}
	setBounds(x, y, width, height) {
		this.useBounds = true;
		this.boundsX = x;
		this.boundsY = y;
		this.boundsWidth = width;
		this.boundsHeight = height;
		this.scrollX = this.clampX(this.scrollX);
		this.scrollY = this.clampY(this.scrollY);
		this.syncMetrics();
		return this;
	}
	/** Disable world-bounds scroll clamping (`removeBounds()` alias included for Phaser familiarity). */
	clearBounds() {
		this.useBounds = false;
		return this;
	}
	removeBounds() {
		return this.clearBounds();
	}
	clampX(sx) {
		if (!this.useBounds || this.boundsWidth <= 0) return sx;
		const z = this.zoom || 1;
		const ox = this.width * this.originX;
		const dw = this.width / z;
		if (dw >= this.boundsWidth) return this.boundsX + this.boundsWidth * .5 - dw * .5 - ox + ox / z;
		const minSx = this.boundsX - ox + ox / z;
		const maxSx = this.boundsX + this.boundsWidth - dw - ox + ox / z;
		return sx < minSx ? minSx : sx > maxSx ? maxSx : sx;
	}
	clampY(sy) {
		if (!this.useBounds || this.boundsHeight <= 0) return sy;
		const z = this.zoom || 1;
		const oy = this.height * this.originY;
		const dh = this.height / z;
		if (dh >= this.boundsHeight) return this.boundsY + this.boundsHeight * .5 - dh * .5 - oy + oy / z;
		const minSy = this.boundsY - oy + oy / z;
		const maxSy = this.boundsY + this.boundsHeight - dh - oy + oy / z;
		return sy < minSy ? minSy : sy > maxSy ? maxSy : sy;
	}
	centerOn(x, y) {
		const z = this.zoom || 1;
		const ox = this.width * this.originX;
		const oy = this.height * this.originY;
		const dw = this.width / z;
		const dh = this.height / z;
		return this.setScroll(x - dw * .5 - ox + ox / z, y - dh * .5 - oy + oy / z);
	}
	/**
	* One-line HiDPI camera + backing-buffer configurator: maps logical `(0, 0)..(viewportW, viewportH)`
	* 1:1 onto crisp physical `viewportW * dpr` pixels without copy-pasting origin/scroll math.
	* Pass `{ fit: true }` (or configure `scale: { mode: Scale.FIT }`) for automatic aspect-preserving CSS letterboxing.
	* Returns the clamped `dpr` applied.
	*/
	configureHiDpi(scale, viewportWidth, viewportHeight, dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, maxDpr = 2, options) {
		const safeDpr = Math.min(Math.max(1, maxDpr), Math.max(1, Number.isFinite(dpr) ? dpr : 1));
		const vw = Math.max(1, Math.round(viewportWidth));
		const vh = Math.max(1, Math.round(viewportHeight));
		this.dpr = safeDpr;
		scale.logicalWidth = vw;
		scale.logicalHeight = vh;
		scale.zoom = 1 / safeDpr;
		const hadBounds = this.useBounds;
		this.useBounds = false;
		scale.resize(Math.round(vw * safeDpr), Math.round(vh * safeDpr));
		if ((options?.fit || scale.mode === 1) && typeof scale.fitToContainer === "function") scale.fitToContainer(options?.containerWidth, options?.containerHeight);
		else if (scale.canvas?.style) {
			scale.canvas.style.width = `${vw}px`;
			scale.canvas.style.height = `${vh}px`;
		}
		const ox = this.width * this.originX;
		const oy = this.height * this.originY;
		this.zoom = safeDpr;
		this.useBounds = hadBounds;
		this.setScroll(ox / safeDpr - ox, oy / safeDpr - oy);
		return safeDpr;
	}
	/** Convert canvas/backing-buffer coordinates `(screenX, screenY)` into world coordinates. */
	screenToWorld(screenX, screenY, out = {
		x: 0,
		y: 0
	}) {
		const m = this.matrixCombined;
		out.x = (screenX - m.tx) / (m.a || 1);
		out.y = (screenY - m.ty) / (m.d || 1);
		return out;
	}
	/** Convert world coordinates `(worldX, worldY)` into canvas/backing-buffer coordinates. */
	worldToScreen(worldX, worldY, out = {
		x: 0,
		y: 0
	}) {
		const m = this.matrixCombined;
		out.x = worldX * m.a + m.tx;
		out.y = worldY * m.d + m.ty;
		return out;
	}
	/** Convert logical/CSS viewport coordinates `(0..viewportW, 0..viewportH)` into world coordinates (HiDPI-aware). */
	logicalToWorld(logicalX, logicalY, out = {
		x: 0,
		y: 0
	}) {
		return this.screenToWorld(logicalX * this.dpr, logicalY * this.dpr, out);
	}
	/** Convert world coordinates into logical/CSS viewport coordinates `(0..viewportW, 0..viewportH)` (HiDPI-aware). */
	worldToLogical(worldX, worldY, out = {
		x: 0,
		y: 0
	}) {
		this.worldToScreen(worldX, worldY, out);
		const inv = 1 / (this.dpr || 1);
		out.x *= inv;
		out.y *= inv;
		return out;
	}
	/** Convert raw DOM `MouseEvent`/`PointerEvent` `(clientX, clientY)` directly into world coordinates across HiDPI & `Scale.FIT`. */
	clientToWorld(clientX, clientY, canvas, out = {
		x: 0,
		y: 0
	}) {
		const rect = canvas.getBoundingClientRect();
		const sx = (clientX - rect.left) * canvas.width / (rect.width || 1);
		const sy = (clientY - rect.top) * canvas.height / (rect.height || 1);
		return this.screenToWorld(sx, sy, out);
	}
	/** Lock or smoothly follow any `{ x, y }` actor/point (frame-rate independent lerp + optional deadzone & bounds). */
	startFollow(target, options = {}) {
		this.followTarget = target;
		this.followLerpX = Math.max(.001, Math.min(1, options.lerpX ?? 1));
		this.followLerpY = Math.max(.001, Math.min(1, options.lerpY ?? this.followLerpX));
		this.followOffsetX = options.offsetX ?? 0;
		this.followOffsetY = options.offsetY ?? 0;
		this.deadzoneW = Math.max(0, options.deadzoneWidth ?? 0);
		this.deadzoneH = Math.max(0, options.deadzoneHeight ?? 0);
		if (options.bounds) this.setBounds(options.bounds.x, options.bounds.y, options.bounds.width, options.bounds.height);
		return this;
	}
	stopFollow() {
		this.followTarget = null;
		return this;
	}
	/** Internal per-step follow update invoked automatically by `Game.step()` before rendering. */
	stepFollow(deltaMs) {
		const target = this.followTarget;
		if (!target) return;
		const tx = target.x + this.followOffsetX;
		const ty = target.y + this.followOffsetY;
		const curCx = this.worldView.x + this.worldView.width * .5;
		const curCy = this.worldView.y + this.worldView.height * .5;
		let wantCx = curCx;
		let wantCy = curCy;
		const halfDzW = this.deadzoneW * .5;
		const halfDzH = this.deadzoneH * .5;
		if (tx < curCx - halfDzW) wantCx = tx + halfDzW;
		else if (tx > curCx + halfDzW) wantCx = tx - halfDzW;
		if (ty < curCy - halfDzH) wantCy = ty + halfDzH;
		else if (ty > curCy + halfDzH) wantCy = ty - halfDzH;
		const frames = Math.max(.1, deltaMs / (1e3 / 60));
		const ax = this.followLerpX >= 1 ? 1 : 1 - Math.pow(1 - this.followLerpX, frames);
		const ay = this.followLerpY >= 1 ? 1 : 1 - Math.pow(1 - this.followLerpY, frames);
		const nextCx = curCx + (wantCx - curCx) * ax;
		const nextCy = curCy + (wantCy - curCy) * ay;
		const ox = this.width * this.originX;
		const oy = this.height * this.originY;
		const z = this.zoom || 1;
		const nextSx = nextCx - this.worldView.width * .5 - ox + ox / z;
		const nextSy = nextCy - this.worldView.height * .5 - oy + oy / z;
		this.setScroll(nextSx, nextSy);
	}
	/** Recompute `worldView` and world->canvas `matrixCombined`. */
	syncMetrics() {
		const z = this.zoom || 1;
		const ox = this.width * this.originX;
		const oy = this.height * this.originY;
		const sx = this.roundPixels ? Math.round(this.scrollX) : this.scrollX;
		const sy = this.roundPixels ? Math.round(this.scrollY) : this.scrollY;
		const dw = this.width / z;
		const dh = this.height / z;
		const vx = sx + ox - ox / z;
		const vy = sy + oy - oy / z;
		this.worldView.x = vx;
		this.worldView.y = vy;
		this.worldView.width = dw;
		this.worldView.height = dh;
		this.worldView.right = vx + dw;
		this.worldView.bottom = vy + dh;
		const m = this.matrixCombined;
		m.a = z;
		m.b = 0;
		m.c = 0;
		m.d = z;
		m.tx = (-sx - ox) * z + ox + this.x;
		m.ty = (-sy - oy) * z + oy + this.y;
		m.scaleX = z;
		m.scaleY = z;
	}
	/**
	* Compute the world/HUD -> backing-canvas transform matrix for a root node with `(scrollFactorX, scrollFactorY)`,
	* honoring `configureHiDpi()` (`this.dpr`) so `scrollFactor = 0` HUDs, `mountStage25D.root`, and lightmap overlays
	* remain anchored at logical `(0, 0)..(viewportW, viewportH)` on 2x/3x Retina displays.
	*/
	matrixForScrollFactor(sfX, sfY, out) {
		const z = this.zoom || 1;
		const dpr = this.dpr > 0 ? this.dpr : 1;
		const ox = this.width * this.originX;
		const oy = this.height * this.originY;
		const sx = this.roundPixels ? Math.round(this.scrollX) : this.scrollX;
		const sy = this.roundPixels ? Math.round(this.scrollY) : this.scrollY;
		const sx0 = dpr !== 1 ? ox / dpr - ox : 0;
		const sy0 = dpr !== 1 ? oy / dpr - oy : 0;
		const effSx = (sx - sx0) * sfX + sx0;
		const effSy = (sy - sy0) * sfY + sy0;
		out.a = z;
		out.b = 0;
		out.c = 0;
		out.d = z;
		out.tx = (-effSx - ox) * z + ox + this.x;
		out.ty = (-effSy - oy) * z + oy + this.y;
		out.scaleX = z;
		out.scaleY = z;
		return out;
	}
};
// src/renderer-2d.ts
function addPerCornerRoundedRectSubpath(ctx, x, y, w, h, tl, tr, br, bl) {
	const maxR = Math.min(w, h) * .5;
	const rTL = Math.max(0, Math.min(tl, maxR));
	const rTR = Math.max(0, Math.min(tr, maxR));
	const rBR = Math.max(0, Math.min(br, maxR));
	const rBL = Math.max(0, Math.min(bl, maxR));
	ctx.moveTo(x + rTL, y);
	ctx.lineTo(x + w - rTR, y);
	if (rTR > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + rTR);
	ctx.lineTo(x + w, y + h - rBR);
	if (rBR > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
	ctx.lineTo(x + rBL, y + h);
	if (rBL > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - rBL);
	ctx.lineTo(x, y + rTL);
	if (rTL > 0) ctx.quadraticCurveTo(x, y, x + rTL, y);
	ctx.closePath();
}
function perCornerRoundedRectPath(ctx, x, y, w, h, tl, tr, br, bl) {
	ctx.beginPath();
	addPerCornerRoundedRectSubpath(ctx, x, y, w, h, tl, tr, br, bl);
}
function paintInnerTopGlint2D(ctx, ix, iy, iw, ih, p) {
	if (p.topGlintHeight <= 0 || p.topGlintAlpha <= 0 || p.fillAlpha <= 0 || iw <= 0 || ih <= 0) return;
	const gh = Math.min(p.topGlintHeight, ih);
	ctx.save();
	ctx.clip();
	ctx.fillStyle = rgbToCss(p.topGlintColor, p.topGlintAlpha * p.fillAlpha);
	ctx.fillRect(ix, iy, iw, gh);
	ctx.restore();
}
function roundedRectPath(ctx, x, y, w, h, radius) {
	const r = Math.max(0, Math.min(radius, w * .5, h * .5));
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + w - r, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + r);
	ctx.lineTo(x + w, y + h - r);
	ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	ctx.lineTo(x + r, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
}
var Renderer2D = class Renderer2D extends EventEmitter {
	type = 1;
	canvas;
	ctx;
	gl = null;
	contextLost = false;
	maxTextures = 0;
	width;
	height;
	tintCanvas = null;
	tintCtx = null;
	tintCache = /* @__PURE__ */ new Map();
	static MAX_SLICE_BYTES = 67108864;
	sliceCache = /* @__PURE__ */ new Map();
	sliceBytes = 0;
	maskWorldMat = createMatrix2D();
	rootScrollMat = createMatrix2D();
	matPool = Array.from({ length: 16 }, () => createMatrix2D());
	pathCache = /* @__PURE__ */ new Map();
	curDrawCalls = 0;
	curFlushes = 0;
	curQuads = 0;
	curTris = 0;
	curCulled = 0;
	curSdfPanels = 0;
	curMsdfIcons = 0;
	lastStats = {
		drawCalls: 0,
		flushes: 0,
		quads: 0,
		tris: 0,
		culled: 0,
		texBinds: 0,
		batchMaxUnits: 0,
		sdfPanels: 0,
		sdfDraws: 0,
		msdfIcons: 0,
		msdfDraws: 0,
		pixelAaIcons: 0,
		pixelAaDraws: 0,
		frameSlices: 0
	};
	constructor(canvas, width, height, existingCtx) {
		super();
		this.canvas = canvas;
		this.width = Math.max(1, Math.round(width));
		this.height = Math.max(1, Math.round(height));
		const ctx = existingCtx ?? canvas.getContext("2d");
		if (!ctx) throw new Error("Stage2D: 2D canvas context unavailable");
		this.ctx = ctx;
	}
	stats() {
		return this.lastStats;
	}
	resize(width, height) {
		const w = Math.max(1, Math.round(width));
		const h = Math.max(1, Math.round(height));
		if (this.width === w && this.height === h && this.canvas.width === w && this.canvas.height === h) return;
		this.width = w;
		this.height = h;
		this.canvas.width = w;
		this.canvas.height = h;
	}
	getFrameSlice(frame) {
		const src = frame.source;
		if (!src || src.isRenderTarget) return null;
		const cw = frame.cutWidth;
		const ch = frame.cutHeight;
		const cx = frame.cutX;
		const cy = frame.cutY;
		if (cw <= 0 || ch <= 0 || cw > 1024 || ch > 1024) return null;
		if ((cx | 0) !== cx || (cy | 0) !== cy || (cw | 0) !== cw || (ch | 0) !== ch) return null;
		const atlasArea = src.width * src.height;
		const frameArea = cw * ch;
		if (atlasArea <= 262144 || atlasArea < frameArea * 4) return null;
		const hit = this.sliceCache.get(frame);
		if (hit && hit.ver === src.version && hit.cx === cx && hit.cy === cy && hit.cw === cw && hit.ch === ch) {
			if (this.sliceBytes > Renderer2D.MAX_SLICE_BYTES * .75) {
				this.sliceCache.delete(frame);
				this.sliceCache.set(frame, hit);
			}
			return hit.canvas;
		}
		const rawImg = src.image;
		if ("complete" in rawImg && !rawImg.complete) return null;
		const doc = this.canvas?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
		if (!doc) return null;
		if (hit) {
			this.sliceBytes -= hit.bytes;
			this.sliceCache.delete(frame);
		}
		const bytes = frameArea * 4;
		while (this.sliceBytes + bytes > Renderer2D.MAX_SLICE_BYTES && this.sliceCache.size > 0) {
			const oldestKey = this.sliceCache.keys().next().value;
			if (oldestKey === void 0) break;
			const oldest = this.sliceCache.get(oldestKey);
			if (oldest) this.sliceBytes -= oldest.bytes;
			this.sliceCache.delete(oldestKey);
		}
		const slice = doc.createElement("canvas");
		slice.width = cw;
		slice.height = ch;
		const sctx = slice.getContext("2d");
		if (!sctx) return null;
		sctx.imageSmoothingEnabled = false;
		sctx.drawImage(rawImg, cx, cy, cw, ch, 0, 0, cw, ch);
		this.sliceCache.set(frame, {
			canvas: slice,
			ver: src.version,
			cx,
			cy,
			cw,
			ch,
			bytes
		});
		this.sliceBytes += bytes;
		return slice;
	}
	getTintedSource(img, sx, sy, sw, sh, rgb, fill, texSource, keySx = sx, keySy = sy) {
		const iw = Math.max(1, Math.ceil(sw));
		const ih = Math.max(1, Math.ceil(sh));
		const doc = this.canvas.ownerDocument ?? (typeof document !== "undefined" ? document : null);
		if (!doc) return null;
		if (texSource && !texSource.isRenderTarget && iw <= 512 && ih <= 512) {
			const cacheKey = `${texSource.id}:${texSource.version}:${keySx},${keySy},${sw},${sh}:${rgb}:${fill ? 1 : 0}`;
			const hit = this.tintCache.get(cacheKey);
			if (hit) {
				this.tintCache.delete(cacheKey);
				this.tintCache.set(cacheKey, hit);
				return hit;
			}
			const entry = doc.createElement("canvas");
			entry.width = iw;
			entry.height = ih;
			const eg = entry.getContext("2d");
			if (eg) {
				eg.globalCompositeOperation = "source-over";
				eg.drawImage(img, sx, sy, sw, sh, 0, 0, iw, ih);
				eg.globalCompositeOperation = fill ? "source-in" : "multiply";
				eg.fillStyle = rgbToCss(rgb, 1);
				eg.fillRect(0, 0, iw, ih);
				if (!fill) {
					eg.globalCompositeOperation = "destination-in";
					eg.drawImage(img, sx, sy, sw, sh, 0, 0, iw, ih);
				}
				if (this.tintCache.size >= 256) {
					const oldest = this.tintCache.keys().next().value;
					if (oldest !== void 0) this.tintCache.delete(oldest);
				}
				this.tintCache.set(cacheKey, entry);
				return entry;
			}
		}
		if (!this.tintCanvas) {
			this.tintCanvas = doc.createElement("canvas");
			this.tintCtx = this.tintCanvas.getContext("2d");
		}
		const tc = this.tintCanvas;
		const tg = this.tintCtx;
		if (!tc || !tg) return null;
		if (tc.width < iw || tc.height < ih) {
			tc.width = Math.max(tc.width, iw);
			tc.height = Math.max(tc.height, ih);
		}
		tg.save();
		tg.globalCompositeOperation = "source-over";
		tg.clearRect(0, 0, iw, ih);
		tg.drawImage(img, sx, sy, sw, sh, 0, 0, iw, ih);
		tg.globalCompositeOperation = fill ? "source-in" : "multiply";
		tg.fillStyle = rgbToCss(rgb, 1);
		tg.fillRect(0, 0, iw, ih);
		if (!fill) {
			tg.globalCompositeOperation = "destination-in";
			tg.drawImage(img, sx, sy, sw, sh, 0, 0, iw, ih);
		}
		tg.restore();
		return tc;
	}
	isOffscreen(m, x0, y0, x1, y1) {
		const a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;
		const px0 = a * x0 + c * y0 + tx, py0 = b * x0 + d * y0 + ty;
		const px1 = a * x1 + c * y0 + tx, py1 = b * x1 + d * y0 + ty;
		const px2 = a * x1 + c * y1 + tx, py2 = b * x1 + d * y1 + ty;
		const px3 = a * x0 + c * y1 + tx, py3 = b * x0 + d * y1 + ty;
		if (px0 < 0 && px1 < 0 && px2 < 0 && px3 < 0) return true;
		if (py0 < 0 && py1 < 0 && py2 < 0 && py3 < 0) return true;
		const w = this.width, h = this.height;
		if (px0 > w && px1 > w && px2 > w && px3 > w) return true;
		if (py0 > h && py1 > h && py2 > h && py3 > h) return true;
		return false;
	}
	mulMat(parent, x, y, sx, sy, rot, out, skewX = 0, skewY = 0) {
		const pa = parent.a, pb = parent.b, pc = parent.c, pd = parent.d;
		out.tx = pa * x + pc * y + parent.tx;
		out.ty = pb * x + pd * y + parent.ty;
		if (skewX === 0 && skewY === 0) {
			if (rot === 0) {
				out.a = pa * sx;
				out.b = pb * sx;
				out.c = pc * sy;
				out.d = pd * sy;
			} else {
				const cos = Math.cos(rot), sin = Math.sin(rot);
				const la = cos * sx, lb = sin * sx, lc = -sin * sy, ld = cos * sy;
				out.a = pa * la + pc * lb;
				out.b = pb * la + pd * lb;
				out.c = pa * lc + pc * ld;
				out.d = pb * lc + pd * ld;
			}
		} else {
			const la = Math.cos(rot + skewY) * sx;
			const lb = Math.sin(rot + skewY) * sx;
			const lc = -Math.sin(rot - skewX) * sy;
			const ld = Math.cos(rot - skewX) * sy;
			out.a = pa * la + pc * lb;
			out.b = pb * la + pd * lb;
			out.c = pa * lc + pc * ld;
			out.d = pb * lc + pd * ld;
		}
		return out;
	}
	renderImage(img, ctx, m) {
		const frame = img.frame;
		if (!frame || frame.empty || frame.width <= 0 || frame.height <= 0) return;
		const sliced = this.getFrameSlice(frame);
		const srcImg = sliced ?? frame.source.image;
		const ox = img.displayOriginX, oy = img.displayOriginY;
		let sx = sliced ? 0 : frame.cutX;
		let sy = sliced ? 0 : frame.cutY;
		let keySx = frame.cutX;
		let keySy = frame.cutY;
		let sw = frame.cutWidth, sh = frame.cutHeight;
		let dx = -ox, dy = -oy, dw = img.width, dh = img.height;
		if (img.isCropped) {
			const rx = Math.max(0, Math.min(frame.width, img.cropX));
			const ry = Math.max(0, Math.min(frame.height, img.cropY));
			const rw = Math.max(0, Math.min(frame.width - rx, img.cropW));
			const rh = Math.max(0, Math.min(frame.height - ry, img.cropH));
			if (rw <= 0 || rh <= 0) return;
			sx += rx;
			sy += ry;
			keySx += rx;
			keySy += ry;
			sw = rw;
			sh = rh;
			dx = -ox + rx;
			dy = -oy + ry;
			dw = rw;
			dh = rh;
		}
		if (img.pixelAA) {
			const dispW = Math.hypot(m.a * dw, m.b * dw);
			const dispH = Math.hypot(m.c * dh, m.d * dh);
			const sxRatio = dispW / Math.max(1, sw);
			const syRatio = dispH / Math.max(1, sh);
			ctx.imageSmoothingEnabled = !(sxRatio >= .98 && syRatio >= .98 && Math.abs(sxRatio - Math.round(sxRatio)) <= .02 && Math.abs(syRatio - Math.round(syRatio)) <= .02);
		} else ctx.imageSmoothingEnabled = frame.source.filterMode !== FilterMode.NEAREST;
		if (img.flipX || img.flipY) {
			if (!(frame.customPivot && !img.customOrigin && !img.isCropped)) ctx.translate(img.flipX ? dx * 2 + dw : 0, img.flipY ? dy * 2 + dh : 0);
			ctx.scale(img.flipX ? -1 : 1, img.flipY ? -1 : 1);
		}
		if (img.isTinted && (img.tint !== 0xffffff || img.tintMode === TintModes.FILL)) {
			const tinted = this.getTintedSource(srcImg, sx, sy, sw, sh, img.tint, img.tintMode === TintModes.FILL, frame.source, keySx, keySy);
			if (tinted) {
				ctx.drawImage(tinted, 0, 0, Math.ceil(sw), Math.ceil(sh), dx, dy, dw, dh);
				this.curDrawCalls++;
				this.curQuads++;
				this.curTris += 2;
				return;
			}
		}
		ctx.drawImage(srcImg, sx, sy, sw, sh, dx, dy, dw, dh);
		this.curDrawCalls++;
		this.curQuads++;
		this.curTris += 2;
	}
	renderNineSlice(ns, ctx) {
		const frame = ns.frame;
		if (!frame || frame.empty || frame.width <= 0 || frame.height <= 0 || ns.width <= 0 || ns.height <= 0) return;
		const sliced = this.getFrameSlice(frame);
		const srcImg = sliced ?? frame.source.image;
		const baseX = sliced ? 0 : frame.cutX;
		const baseY = sliced ? 0 : frame.cutY;
		ctx.imageSmoothingEnabled = frame.source.filterMode !== FilterMode.NEAREST;
		const w = ns.width, h = ns.height;
		const ox = ns.displayOriginX, oy = ns.displayOriginY;
		let L = ns.leftWidth, R = ns.rightWidth, T = ns.topHeight, B = ns.bottomHeight;
		if (L + R > w && L + R > 0) {
			const s = w / (L + R);
			L *= s;
			R *= s;
		}
		if (T + B > h && T + B > 0) {
			const s = h / (T + B);
			T *= s;
			B *= s;
		}
		const sxs = [
			baseX,
			baseX + ns.leftWidth,
			baseX + frame.cutWidth - ns.rightWidth,
			baseX + frame.cutWidth
		];
		const sys = [
			baseY,
			baseY + ns.topHeight,
			baseY + frame.cutHeight - ns.bottomHeight,
			baseY + frame.cutHeight
		];
		const dxs = [
			-ox,
			-ox + L,
			-ox + w - R,
			-ox + w
		];
		const dys = [
			-oy,
			-oy + T,
			-oy + h - B,
			-oy + h
		];
		let patches = 0;
		for (let r = 0; r < 3; r++) {
			const sh = sys[r + 1] - sys[r], dh = dys[r + 1] - dys[r];
			if (sh <= 0 || dh <= 0) continue;
			for (let c = 0; c < 3; c++) {
				const sw = sxs[c + 1] - sxs[c], dw = dxs[c + 1] - dxs[c];
				if (sw <= 0 || dw <= 0) continue;
				ctx.drawImage(srcImg, sxs[c], sys[r], sw, sh, dxs[c], dys[r], dw, dh);
				patches++;
			}
		}
		if (patches > 0) {
			this.curDrawCalls++;
			this.curQuads += patches;
			this.curTris += patches * 2;
		}
	}
	renderTileSprite(ts, ctx) {
		const frame = ts.frame;
		if (!frame || frame.empty || frame.width <= 0 || frame.height <= 0 || ts.width <= 0 || ts.height <= 0) return;
		const sliced = this.getFrameSlice(frame);
		const srcImg = sliced ?? frame.source.image;
		ctx.imageSmoothingEnabled = frame.source.filterMode !== FilterMode.NEAREST;
		const ox = ts.displayOriginX, oy = ts.displayOriginY;
		const fw = frame.width, fh = frame.height;
		const offX = (ts.tilePositionX % fw + fw) % fw;
		const offY = (ts.tilePositionY % fh + fh) % fh;
		let drawSrc = srcImg;
		let baseSx = sliced ? 0 : frame.cutX;
		let baseSy = sliced ? 0 : frame.cutY;
		if (ts.isTinted && ts.tint !== 0xffffff) {
			const tinted = this.getTintedSource(srcImg, baseSx, baseSy, frame.cutWidth, frame.cutHeight, ts.tint, false, frame.source, frame.cutX, frame.cutY);
			if (tinted) {
				drawSrc = tinted;
				baseSx = 0;
				baseSy = 0;
			}
		}
		let tiles = 0;
		for (let y = 0; y < ts.height;) {
			const ty = (y + offY) % fh;
			const dh = Math.min(fh - ty, ts.height - y);
			for (let x = 0; x < ts.width;) {
				const tx = (x + offX) % fw;
				const dw = Math.min(fw - tx, ts.width - x);
				ctx.drawImage(drawSrc, baseSx + tx, baseSy + ty, dw, dh, -ox + x, -oy + y, dw, dh);
				tiles++;
				x += dw;
			}
			y += dh;
		}
		if (tiles > 0) {
			this.curDrawCalls++;
			this.curQuads += tiles;
			this.curTris += tiles * 2;
		}
	}
	renderRectangle(r, ctx) {
		if (r.fillAlpha <= 0 || r.width <= 0 || r.height <= 0) return;
		ctx.fillStyle = rgbToCss(r.fillColor, r.fillAlpha);
		ctx.fillRect(-r.displayOriginX, -r.displayOriginY, r.width, r.height);
		this.curDrawCalls++;
		this.curQuads++;
		this.curTris += 2;
	}
	renderPanel(p, ctx) {
		const w = p.width, h = p.height;
		if (w <= 0 || h <= 0) return;
		this.curDrawCalls++;
		this.curQuads++;
		this.curTris += 2;
		this.curSdfPanels++;
		const x = -p.displayOriginX, y = -p.displayOriginY;
		const bw = Math.max(0, Math.min(p.borderWidth, Math.min(w, h) * .5));
		if (bw > 0 && p.openSide !== 0) {
			if (p.borderAlpha > 0) {
				perCornerRoundedRectPath(ctx, x, y, w, h, p.radiusTL, p.radiusTR, p.radiusBR, p.radiusBL);
				ctx.fillStyle = rgbToCss(p.borderColor, p.borderAlpha);
				ctx.fill();
			}
			if (p.fillAlpha > 0) {
				const ix = p.openSide > 0 ? x : x + bw;
				const iw = Math.max(0, w - bw);
				const ih = Math.max(0, h - bw * 2);
				if (iw > 0 && ih > 0) {
					const irTL = p.openSide > 0 ? 0 : Math.max(0, p.radiusTL - bw);
					const irTR = p.openSide < 0 ? 0 : Math.max(0, p.radiusTR - bw);
					const irBR = p.openSide < 0 ? 0 : Math.max(0, p.radiusBR - bw);
					const irBL = p.openSide > 0 ? 0 : Math.max(0, p.radiusBL - bw);
					perCornerRoundedRectPath(ctx, ix, y + bw, iw, ih, irTL, irTR, irBR, irBL);
					ctx.fillStyle = rgbToCss(p.fillColor, p.fillAlpha);
					ctx.fill();
					paintInnerTopGlint2D(ctx, ix, y + bw, iw, ih, p);
				}
			}
			return;
		}
		if (p.fillAlpha > 0) {
			const iw = w - bw * 2, ih = h - bw * 2;
			if (iw > 0 && ih > 0) {
				const irTL = Math.max(0, p.radiusTL - bw);
				const irTR = Math.max(0, p.radiusTR - bw);
				const irBR = Math.max(0, p.radiusBR - bw);
				const irBL = Math.max(0, p.radiusBL - bw);
				perCornerRoundedRectPath(ctx, x + bw, y + bw, iw, ih, irTL, irTR, irBR, irBL);
				ctx.fillStyle = rgbToCss(p.fillColor, p.fillAlpha);
				ctx.fill();
				paintInnerTopGlint2D(ctx, x + bw, y + bw, iw, ih, p);
			}
		}
		if (bw > 0 && p.borderAlpha > 0) {
			const half = bw * .5;
			perCornerRoundedRectPath(ctx, x + half, y + half, Math.max(0, w - bw), Math.max(0, h - bw), Math.max(0, p.radiusTL - half), Math.max(0, p.radiusTR - half), Math.max(0, p.radiusBR - half), Math.max(0, p.radiusBL - half));
			ctx.lineWidth = bw;
			ctx.strokeStyle = rgbToCss(p.borderColor, p.borderAlpha);
			ctx.stroke();
		}
	}
	renderMsdfIcon(ic, ctx) {
		const w = ic.width, h = ic.height;
		if (w <= 0 || h <= 0 || !ic.svgPath || typeof Path2D !== "function") return;
		let p2d = this.pathCache.get(ic.svgPath);
		if (!p2d) {
			p2d = new Path2D(ic.svgPath);
			this.pathCache.set(ic.svgPath, p2d);
		}
		const view = Math.max(1, ic.viewSize);
		ctx.save();
		ctx.translate(-ic.displayOriginX, -ic.displayOriginY);
		ctx.scale(w / view, h / view);
		if (ic.outlineWidth > 0 && ic.outlineAlpha > 0) {
			ctx.lineJoin = "round";
			ctx.lineCap = "round";
			ctx.lineWidth = ic.outlineWidth * (view / Math.max(1, Math.min(w, h))) * 2;
			ctx.strokeStyle = rgbToCss(ic.outlineColor, ic.outlineAlpha);
			ctx.stroke(p2d);
		}
		if (ic.fillAlpha > 0) {
			ctx.fillStyle = rgbToCss(ic.fillColor, ic.fillAlpha);
			ctx.fill(p2d);
		}
		ctx.restore();
		this.curDrawCalls++;
		this.curQuads++;
		this.curTris += 2;
		this.curMsdfIcons++;
	}
	renderText(txt, ctx) {
		const cv = txt.ensureCanvas();
		if (!cv || txt.width <= 0 || txt.height <= 0) return;
		ctx.imageSmoothingEnabled = true;
		const ox = txt.displayOriginX, oy = txt.displayOriginY;
		if (!txt.isCropped) {
			ctx.drawImage(cv, 0, 0, cv.width, cv.height, -ox, -oy, txt.width, txt.height);
			this.curDrawCalls++;
			this.curQuads++;
			this.curTris += 2;
			return;
		}
		const fw = txt.frame.cutWidth || cv.width || 1;
		const fh = txt.frame.cutHeight || cv.height || 1;
		const rx = Math.max(0, Math.min(fw, txt.cropX));
		const ry = Math.max(0, Math.min(fh, txt.cropY));
		const rw = Math.max(0, Math.min(fw - rx, txt.cropW));
		const rh = Math.max(0, Math.min(fh - ry, txt.cropH));
		if (rw <= 0 || rh <= 0) return;
		const resX = fw / txt.width;
		const resY = fh / txt.height;
		ctx.drawImage(cv, rx, ry, rw, rh, -ox + rx / resX, -oy + ry / resY, rw / resX, rh / resY);
		this.curDrawCalls++;
		this.curQuads++;
		this.curTris += 2;
	}
	renderGraphics(g, ctx) {
		if (g.opLen === 0) return;
		this.curDrawCalls++;
		const cached = g._c2dCache;
		if (cached && cached.version === g.version) {
			for (let i = 0; i < cached.runs.length; i++) {
				const run = cached.runs[i];
				if (run.kind === "fill") {
					ctx.fillStyle = run.style;
					ctx.fill(run.path);
				} else {
					ctx.lineWidth = run.lw;
					ctx.strokeStyle = run.style;
					ctx.stroke(run.path);
				}
			}
			return;
		}
		if (g._c2dSeenVer === g.version && typeof Path2D === "function" && !g._hasNonSdfOps) {
			const runs = [];
			let curFillStyle = "";
			let curFillPath = null;
			let fillRgb = WHITE_RGB, fillA = 1;
			let lineW = 1, lineRgb = WHITE_RGB, lineA = 1;
			const stack = [];
			const ops = g.ops;
			const nums = g.nums;
			let ni = 0;
			const ensureFillRun = (style, canBatch) => {
				if (canBatch && curFillPath && curFillStyle === style) return curFillPath;
				const p = new Path2D();
				runs.push({
					kind: "fill",
					style,
					lw: 0,
					path: p
				});
				curFillPath = canBatch ? p : null;
				curFillStyle = canBatch ? style : "";
				return p;
			};
			const pushStrokeRun = (style, lw) => {
				curFillPath = null;
				curFillStyle = "";
				const p = new Path2D();
				runs.push({
					kind: "stroke",
					style,
					lw,
					path: p
				});
				return p;
			};
			const addRRectToPath = (p, x, y, w, h, radius) => {
				const r = Math.max(0, Math.min(radius, w * .5, h * .5));
				p.moveTo(x + r, y);
				p.lineTo(x + w - r, y);
				if (r > 0) p.quadraticCurveTo(x + w, y, x + w, y + r);
				p.lineTo(x + w, y + h - r);
				if (r > 0) p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
				p.lineTo(x + r, y + h);
				if (r > 0) p.quadraticCurveTo(x, y + h, x, y + h - r);
				p.lineTo(x, y + r);
				if (r > 0) p.quadraticCurveTo(x, y, x + r, y);
				p.closePath();
			};
			for (let oi = 0; oi < g.opLen; oi++) switch (ops[oi]) {
				case 22:
					stack.push(fillRgb, fillA, lineW, lineRgb, lineA);
					break;
				case 23:
					if (stack.length >= 5) {
						lineA = stack.pop();
						lineRgb = stack.pop();
						lineW = stack.pop();
						fillA = stack.pop();
						fillRgb = stack.pop();
					}
					break;
				case 1:
					fillRgb = nums[ni++];
					fillA = nums[ni++];
					break;
				case 2:
					lineW = nums[ni++];
					lineRgb = nums[ni++];
					lineA = nums[ni++];
					break;
				case 3: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++];
					if (fillA > 0) ensureFillRun(rgbToCss(fillRgb, fillA), fillA >= 1).rect(x, y, w, h);
					break;
				}
				case 4: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++];
					if (lineA > 0 && lineW > 0) pushStrokeRun(rgbToCss(lineRgb, lineA), lineW).rect(x, y, w, h);
					break;
				}
				case 5: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++], r = nums[ni++];
					if (fillA > 0 && w > 0 && h > 0) addRRectToPath(ensureFillRun(rgbToCss(fillRgb, fillA), fillA >= 1), x, y, w, h, r);
					break;
				}
				case 6: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++], r = nums[ni++];
					if (lineA > 0 && lineW > 0 && w > 0 && h > 0) addRRectToPath(pushStrokeRun(rgbToCss(lineRgb, lineA), lineW), x, y, w, h, r);
					break;
				}
				case 7: {
					const cx = nums[ni++], cy = nums[ni++], r = nums[ni++];
					if (fillA > 0 && r > 0) {
						const p = ensureFillRun(rgbToCss(fillRgb, fillA), fillA >= 1);
						p.moveTo(cx + r, cy);
						p.arc(cx, cy, r, 0, Math.PI * 2);
					}
					break;
				}
				case 8: {
					const cx = nums[ni++], cy = nums[ni++], r = nums[ni++];
					if (lineA > 0 && lineW > 0 && r > 0) {
						const p = pushStrokeRun(rgbToCss(lineRgb, lineA), lineW);
						p.moveTo(cx + r, cy);
						p.arc(cx, cy, r, 0, Math.PI * 2);
					}
					break;
				}
				case 9: {
					const cx = nums[ni++], cy = nums[ni++], w = nums[ni++], h = nums[ni++];
					if (fillA > 0 && w > 0 && h > 0) {
						const p = ensureFillRun(rgbToCss(fillRgb, fillA), fillA >= 1);
						p.moveTo(cx + w * .5, cy);
						p.ellipse(cx, cy, w * .5, h * .5, 0, 0, Math.PI * 2);
					}
					break;
				}
				case 10: {
					const cx = nums[ni++], cy = nums[ni++], w = nums[ni++], h = nums[ni++];
					if (lineA > 0 && lineW > 0 && w > 0 && h > 0) {
						const p = pushStrokeRun(rgbToCss(lineRgb, lineA), lineW);
						p.moveTo(cx + w * .5, cy);
						p.ellipse(cx, cy, w * .5, h * .5, 0, 0, Math.PI * 2);
					}
					break;
				}
			}
			g._c2dCache = {
				version: g.version,
				runs
			};
			for (let i = 0; i < runs.length; i++) {
				const run = runs[i];
				if (run.kind === "fill") {
					ctx.fillStyle = run.style;
					ctx.fill(run.path);
				} else {
					ctx.lineWidth = run.lw;
					ctx.strokeStyle = run.style;
					ctx.stroke(run.path);
				}
			}
			return;
		}
		g._c2dSeenVer = g.version;
		let fillRgb = WHITE_RGB, fillA = 1;
		let lineW = 1, lineRgb = WHITE_RGB, lineA = 1;
		ctx.fillStyle = rgbToCss(fillRgb, fillA);
		ctx.lineWidth = lineW;
		ctx.strokeStyle = rgbToCss(lineRgb, lineA);
		let batchFillOpen = false;
		const flushBatchFill = () => {
			if (batchFillOpen) {
				ctx.fill();
				batchFillOpen = false;
			}
		};
		const ops = g.ops;
		const nums = g.nums;
		let ni = 0;
		for (let oi = 0; oi < g.opLen; oi++) switch (ops[oi]) {
			case 22:
				flushBatchFill();
				ctx.save();
				break;
			case 23:
				flushBatchFill();
				ctx.restore();
				break;
			case 1: {
				const nextRgb = nums[ni++];
				const nextA = nums[ni++];
				if (nextRgb !== fillRgb || nextA !== fillA) {
					flushBatchFill();
					fillRgb = nextRgb;
					fillA = nextA;
					ctx.fillStyle = rgbToCss(fillRgb, fillA);
				}
				break;
			}
			case 2:
				lineW = nums[ni++];
				lineRgb = nums[ni++];
				lineA = nums[ni++];
				ctx.lineWidth = lineW;
				ctx.strokeStyle = rgbToCss(lineRgb, lineA);
				break;
			case 3: {
				const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++];
				if (fillA >= 1) {
					if (!batchFillOpen) {
						ctx.beginPath();
						batchFillOpen = true;
					}
					ctx.rect(x, y, w, h);
				} else if (fillA > 0) {
					flushBatchFill();
					ctx.fillRect(x, y, w, h);
				}
				break;
			}
			case 4: {
				const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++];
				if (lineA > 0 && lineW > 0) {
					flushBatchFill();
					ctx.strokeRect(x, y, w, h);
				}
				break;
			}
			case 5: {
				const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++], r = nums[ni++];
				if (fillA > 0 && w > 0 && h > 0) {
					flushBatchFill();
					roundedRectPath(ctx, x, y, w, h, r);
					ctx.fill();
				}
				break;
			}
			case 6: {
				const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++], r = nums[ni++];
				if (lineA > 0 && lineW > 0 && w > 0 && h > 0) {
					flushBatchFill();
					roundedRectPath(ctx, x, y, w, h, r);
					ctx.stroke();
				}
				break;
			}
			case 7: {
				const cx = nums[ni++], cy = nums[ni++], r = nums[ni++];
				if (fillA >= 1 && r > 0) {
					if (!batchFillOpen) {
						ctx.beginPath();
						batchFillOpen = true;
					}
					ctx.moveTo(cx + r, cy);
					ctx.arc(cx, cy, r, 0, Math.PI * 2);
				} else if (fillA > 0 && r > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.arc(cx, cy, r, 0, Math.PI * 2);
					ctx.fill();
				}
				break;
			}
			case 8: {
				const cx = nums[ni++], cy = nums[ni++], r = nums[ni++];
				if (lineA > 0 && lineW > 0 && r > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.arc(cx, cy, r, 0, Math.PI * 2);
					ctx.stroke();
				}
				break;
			}
			case 9: {
				const cx = nums[ni++], cy = nums[ni++], w = nums[ni++], h = nums[ni++];
				if (fillA >= 1 && w > 0 && h > 0) {
					if (!batchFillOpen) {
						ctx.beginPath();
						batchFillOpen = true;
					}
					ctx.moveTo(cx + w * .5, cy);
					ctx.ellipse(cx, cy, w * .5, h * .5, 0, 0, Math.PI * 2);
				} else if (fillA > 0 && w > 0 && h > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.ellipse(cx, cy, w * .5, h * .5, 0, 0, Math.PI * 2);
					ctx.fill();
				}
				break;
			}
			case 10: {
				const cx = nums[ni++], cy = nums[ni++], w = nums[ni++], h = nums[ni++];
				if (lineA > 0 && lineW > 0 && w > 0 && h > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.ellipse(cx, cy, w * .5, h * .5, 0, 0, Math.PI * 2);
					ctx.stroke();
				}
				break;
			}
			case 11: {
				const x0 = nums[ni++], y0 = nums[ni++], x1 = nums[ni++], y1 = nums[ni++], x2 = nums[ni++], y2 = nums[ni++];
				if (fillA > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.moveTo(x0, y0);
					ctx.lineTo(x1, y1);
					ctx.lineTo(x2, y2);
					ctx.closePath();
					ctx.fill();
				}
				break;
			}
			case 12: {
				const x0 = nums[ni++], y0 = nums[ni++], x1 = nums[ni++], y1 = nums[ni++], x2 = nums[ni++], y2 = nums[ni++];
				if (lineA > 0 && lineW > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.moveTo(x0, y0);
					ctx.lineTo(x1, y1);
					ctx.lineTo(x2, y2);
					ctx.closePath();
					ctx.stroke();
				}
				break;
			}
			case 13: {
				const x0 = nums[ni++], y0 = nums[ni++], x1 = nums[ni++], y1 = nums[ni++];
				if (lineA > 0 && lineW > 0) {
					flushBatchFill();
					ctx.beginPath();
					ctx.moveTo(x0, y0);
					ctx.lineTo(x1, y1);
					ctx.stroke();
				}
				break;
			}
			case 14:
				flushBatchFill();
				ctx.beginPath();
				break;
			case 15:
				ctx.moveTo(nums[ni++], nums[ni++]);
				break;
			case 16:
				ctx.lineTo(nums[ni++], nums[ni++]);
				break;
			case 17: {
				const cx = nums[ni++], cy = nums[ni++], r = nums[ni++], a0 = nums[ni++], a1 = nums[ni++], ccw = nums[ni++] > .5;
				ctx.arc(cx, cy, r, a0, a1, ccw);
				break;
			}
			case 18: {
				const cx = nums[ni++], cy = nums[ni++], r = nums[ni++], a0 = nums[ni++], a1 = nums[ni++], ccw = nums[ni++] > .5;
				ctx.moveTo(cx, cy);
				ctx.arc(cx, cy, r, a0, a1, ccw);
				ctx.closePath();
				break;
			}
			case 19:
				ctx.closePath();
				break;
			case 20:
				if (fillA > 0) ctx.fill();
				break;
			case 21: if (lineA > 0 && lineW > 0) ctx.stroke();
		}
		flushBatchFill();
	}
	renderInstancedBatch(batch, ctx) {
		const cols = batch.columns;
		if (!cols || cols.count <= 0) return;
		const baseAlpha = ctx.globalAlpha;
		const n = Math.min(cols.count, batch.maxCount, cols.x.length, cols.y.length);
		let vis = 0;
		let lastTintSrcId = -1;
		let lastCutX = -1, lastCutY = -1, lastCutW = -1, lastCutH = -1, lastRgb = -1;
		let cachedTinted = null;
		for (let i = 0; i < n; i++) {
			const s = cols.order ? cols.order[i] : i;
			const a = baseAlpha * (cols.alpha ? cols.alpha[s] : 1);
			if (a <= 0) continue;
			const fr = cols.frameIndex ? batch.texture.get(cols.frameIndex[s]) : batch.defaultFrame;
			if (!fr || fr.empty || fr.width <= 0 || fr.height <= 0) continue;
			const sx = cols.scaleX ? cols.scaleX[s] : 1;
			const sy = cols.scaleY ? cols.scaleY[s] : sx;
			const rot = cols.rotation ? cols.rotation[s] : 0;
			const rgb = cols.tint ? cols.tint[s] ?? 0xffffff : WHITE_RGB;
			const px = cols.x[s];
			const py = cols.y[s];
			const dx = -fr.width * batch.originX;
			const dy = -fr.height * batch.originY;
			const sliced = this.getFrameSlice(fr);
			const srcImg = sliced ?? fr.source.image;
			const drawSx = sliced ? 0 : fr.cutX;
			const drawSy = sliced ? 0 : fr.cutY;
			ctx.save();
			ctx.globalAlpha = a;
			ctx.imageSmoothingEnabled = fr.source.filterMode !== FilterMode.NEAREST;
			ctx.translate(px, py);
			if (rot !== 0) ctx.rotate(rot);
			if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
			if (rgb !== 0xffffff && fr.cutWidth > 0 && fr.cutHeight > 0) {
				if (fr.source.id !== lastTintSrcId || fr.cutX !== lastCutX || fr.cutY !== lastCutY || fr.cutWidth !== lastCutW || fr.cutHeight !== lastCutH || rgb !== lastRgb) {
					cachedTinted = this.getTintedSource(srcImg, drawSx, drawSy, fr.cutWidth, fr.cutHeight, rgb, false, fr.source, fr.cutX, fr.cutY);
					lastTintSrcId = fr.source.id;
					lastCutX = fr.cutX;
					lastCutY = fr.cutY;
					lastCutW = fr.cutWidth;
					lastCutH = fr.cutHeight;
					lastRgb = rgb;
				}
				if (cachedTinted) {
					ctx.drawImage(cachedTinted, 0, 0, Math.ceil(fr.cutWidth), Math.ceil(fr.cutHeight), dx, dy, fr.width, fr.height);
					ctx.restore();
					vis++;
					continue;
				}
			}
			ctx.drawImage(srcImg, drawSx, drawSy, fr.cutWidth, fr.cutHeight, dx, dy, fr.width, fr.height);
			ctx.restore();
			vis++;
		}
		ctx.globalAlpha = baseAlpha;
		if (vis > 0) {
			this.curDrawCalls++;
			this.curFlushes++;
			this.curQuads += vis;
			this.curTris += vis * 2;
		}
	}
	renderShapeBatch(batch, ctx) {
		const cols = batch.columns;
		if (!cols || cols.count <= 0) return;
		const baseAlpha = ctx.globalAlpha;
		const n = Math.min(cols.count, batch.maxCount, cols.x.length, cols.y.length);
		const oxRatio = batch.originX;
		const oyRatio = batch.originY;
		const wCol = typeof cols.width === "object" && cols.width ? cols.width : null;
		const wDef = typeof cols.width === "number" ? cols.width : batch.defaultWidth;
		const hCol = typeof cols.height === "object" && cols.height ? cols.height : null;
		const hDef = typeof cols.height === "number" ? cols.height : typeof cols.width === "number" ? cols.width : batch.defaultHeight;
		const rCol = typeof cols.radius === "object" && cols.radius ? cols.radius : null;
		const rDef = typeof cols.radius === "number" ? cols.radius : batch.defaultRadius;
		const fcCol = typeof cols.fillColor === "object" && cols.fillColor ? cols.fillColor : null;
		const fcDef = typeof cols.fillColor === "number" ? cols.fillColor : batch.defaultFillColor;
		const faCol = typeof cols.fillAlpha === "object" && cols.fillAlpha ? cols.fillAlpha : null;
		const faDef = typeof cols.fillAlpha === "number" ? cols.fillAlpha : batch.defaultFillAlpha;
		const bcCol = typeof cols.borderColor === "object" && cols.borderColor ? cols.borderColor : null;
		const bcDef = typeof cols.borderColor === "number" ? cols.borderColor : batch.defaultBorderColor;
		const baCol = typeof cols.borderAlpha === "object" && cols.borderAlpha ? cols.borderAlpha : null;
		const baDef = typeof cols.borderAlpha === "number" ? cols.borderAlpha : batch.defaultBorderAlpha;
		const bwCol = typeof cols.borderWidth === "object" && cols.borderWidth ? cols.borderWidth : null;
		const bwDef = typeof cols.borderWidth === "number" ? cols.borderWidth : batch.defaultBorderWidth;
		const rotCol = cols.rotation ?? null;
		const ordCol = cols.order ?? null;
		let vis = 0;
		let lastFc = -1, lastFa = -1, fillCss = "";
		let lastBc = -1, lastBa = -1, borderCss = "";
		for (let i = 0; i < n; i++) {
			const s = ordCol ? ordCol[i] : i;
			const w = wCol ? wCol[s] : wDef;
			const h = hCol ? hCol[s] : wCol ? w : hDef;
			if (w <= 0 || h <= 0) continue;
			const fa = faCol ? faCol[s] : faDef;
			const bw = bwCol ? bwCol[s] : bwDef;
			const ba = bw > 0 ? baCol ? baCol[s] : baDef : 0;
			if (fa <= 0 && ba <= 0) continue;
			const rad = Math.max(0, Math.min(rCol ? rCol[s] : rDef, Math.min(w, h) * .5));
			const px = cols.x[s];
			const py = cols.y[s];
			const rot = rotCol ? rotCol[s] : 0;
			if (fa > 0) {
				const fc = fcCol ? fcCol[s] : fcDef;
				if (fc !== lastFc || fa !== lastFa) {
					lastFc = fc;
					lastFa = fa;
					fillCss = rgbToCss(fc, fa);
				}
			}
			if (ba > 0) {
				const bc = bcCol ? bcCol[s] : bcDef;
				if (bc !== lastBc || ba !== lastBa) {
					lastBc = bc;
					lastBa = ba;
					borderCss = rgbToCss(bc, ba);
				}
			}
			const rx = rot === 0 ? px - w * oxRatio : -w * oxRatio;
			const ry = rot === 0 ? py - h * oyRatio : -h * oyRatio;
			if (rot !== 0) {
				ctx.save();
				ctx.translate(px, py);
				ctx.rotate(rot);
			}
			if (rad <= 0 && bw <= 0) {
				ctx.fillStyle = fillCss;
				ctx.fillRect(rx, ry, w, h);
			} else if (Math.abs(w - h) <= 1e-4 && rad >= w * .5 - 1e-4) {
				ctx.beginPath();
				ctx.arc(rx + w * .5, ry + h * .5, Math.max(0, w * .5 - bw * .5), 0, Math.PI * 2);
				if (fa > 0) {
					ctx.fillStyle = fillCss;
					ctx.fill();
				}
				if (ba > 0 && bw > 0) {
					ctx.lineWidth = bw;
					ctx.strokeStyle = borderCss;
					ctx.stroke();
				}
			} else {
				roundedRectPath(ctx, rx + bw * .5, ry + bw * .5, Math.max(0, w - bw), Math.max(0, h - bw), Math.max(0, rad - bw * .5));
				if (fa > 0) {
					ctx.fillStyle = fillCss;
					ctx.fill();
				}
				if (ba > 0 && bw > 0) {
					ctx.lineWidth = bw;
					ctx.strokeStyle = borderCss;
					ctx.stroke();
				}
			}
			if (rot !== 0) ctx.restore();
			vis++;
		}
		ctx.globalAlpha = baseAlpha;
		if (vis > 0) {
			this.curDrawCalls++;
			this.curFlushes++;
			this.curQuads += vis;
			this.curTris += vis * 2;
			this.curSdfPanels += vis;
		}
	}
	/** Create an offscreen Canvas2D render target backed by a registered Stage `Texture` (`key`). */
	createRenderTarget(key, width, height, textures, filterMode = FilterMode.LINEAR) {
		const w = Math.max(1, Math.round(width));
		const h = Math.max(1, Math.round(height));
		const doc = this.canvas?.ownerDocument ?? (typeof document !== "undefined" ? document : void 0);
		if (!doc) throw new Error("Stage: ownerDocument unavailable for Canvas2D RenderTarget");
		const rtCanvas = doc.createElement("canvas");
		rtCanvas.width = w;
		rtCanvas.height = h;
		const tex = textures.addCanvas(key, rtCanvas);
		if (!tex) throw new Error("Stage: failed to register Canvas2D RenderTarget texture");
		tex.source[0]?.setFilter(filterMode);
		const rtCamera = new Camera(w, h, true);
		const rtRenderer = new Renderer2D(rtCanvas, w, h);
		return {
			key,
			width: w,
			height: h,
			texture: tex,
			camera: rtCamera,
			_rtRenderer: rtRenderer,
			readPixels: (out) => {
				const byteLen = w * h * 4;
				const dst = out && out.length >= byteLen ? out : new Uint8Array(byteLen);
				const img = rtRenderer.ctx.getImageData(0, 0, w, h);
				dst.set(img.data.subarray(0, byteLen));
				return dst;
			},
			destroy: () => {
				rtRenderer.destroy();
				textures.remove(key);
			}
		};
	}
	/** Render a `DisplayList` (or callback) into an offscreen `StageRenderTarget` in Canvas2D / Headless Node (`camera` defaults to `target.camera`). */
	renderToTarget(target, content, camera = target.camera) {
		const sub = target._rtRenderer;
		if (!sub) return;
		if (typeof content === "function") {
			camera.syncMetrics();
			content(sub, camera);
		} else sub.render(content, camera);
		const src = target.texture.source[0];
		if (src) {
			src.version++;
			src.dirty = true;
		}
	}
	renderBlitter(blitter, ctx, m) {
		const list = blitter.children.list;
		const baseAlpha = ctx.globalAlpha;
		let vis = 0;
		for (let i = 0; i < list.length; i++) {
			const bob = list[i];
			if (!bob.visible || bob.alpha <= 0) continue;
			const frame = bob.frame;
			if (!frame || frame.empty) continue;
			if (this.isOffscreen(m, bob.x, bob.y, bob.x + frame.width, bob.y + frame.height)) {
				this.curCulled++;
				continue;
			}
			const sliced = this.getFrameSlice(frame);
			ctx.imageSmoothingEnabled = frame.source.filterMode !== FilterMode.NEAREST;
			ctx.globalAlpha = baseAlpha * bob.alpha;
			ctx.drawImage(sliced ?? frame.source.image, sliced ? 0 : frame.cutX, sliced ? 0 : frame.cutY, frame.cutWidth, frame.cutHeight, bob.x, bob.y, frame.width, frame.height);
			vis++;
		}
		ctx.globalAlpha = baseAlpha;
		if (vis > 0) {
			this.curDrawCalls++;
			this.curQuads += vis;
			this.curTris += vis * 2;
		}
	}
	renderNode(obj, camera, ctx, parentMat, depth) {
		if (!obj.visible || obj.alpha <= 0) return;
		let baseMat;
		if (parentMat === null) {
			if (obj.scrollFactorX === 1 && obj.scrollFactorY === 1) baseMat = camera.matrixCombined;
			else baseMat = camera.matrixForScrollFactor(obj.scrollFactorX, obj.scrollFactorY, this.rootScrollMat);
		} else baseMat = parentMat;
		while (depth >= this.matPool.length) this.matPool.push(createMatrix2D());
		const m = this.mulMat(baseMat, obj.x, obj.y, obj.scaleX, obj.scaleY, obj.rotation, this.matPool[depth], obj.skewX, obj.skewY);
		const t = obj.type;
		if ((t === "Image" || t === "Sprite") && obj.frame?.empty) return;
		if (t === "Image" || t === "Sprite" || t === "NineSlice" || t === "TileSprite" || t === "Rectangle" || t === "Panel") {
			const ox = obj.displayOriginX;
			const oy = obj.displayOriginY;
			const w = obj.width;
			const h = obj.height;
			let x0 = -ox, y0 = -oy, x1 = w - ox, y1 = h - oy;
			if (t === "Image" || t === "Sprite") {
				const img = obj;
				if (img.frame?.customPivot && !img.customOrigin && !img.isCropped) {
					if (img.flipX) {
						x0 = ox - w;
						x1 = ox;
					}
					if (img.flipY) {
						y0 = oy - h;
						y1 = oy;
					}
				}
			}
			if (this.isOffscreen(m, x0, y0, x1, y1)) {
				this.curCulled++;
				return;
			}
		}
		ctx.save();
		if (t === "Container") {
			const mask = obj.clipMask;
			if (mask && mask.active && mask.graphics?.maskRect) {
				const mr = mask.graphics.maskRect;
				const mw = mask.graphics.getWorldTransformMatrix(this.maskWorldMat);
				const cm = camera.matrixCombined;
				const wx0 = mw.a * mr.x + mw.c * mr.y + mw.tx;
				const wy0 = mw.b * mr.x + mw.d * mr.y + mw.ty;
				const wx1 = mw.a * (mr.x + mr.w) + mw.c * (mr.y + mr.h) + mw.tx;
				const wy1 = mw.b * (mr.x + mr.w) + mw.d * (mr.y + mr.h) + mw.ty;
				const sx0 = cm.a * wx0 + cm.c * wy0 + cm.tx;
				const sy0 = cm.b * wx0 + cm.d * wy0 + cm.ty;
				const sx1 = cm.a * wx1 + cm.c * wy1 + cm.tx;
				const sy1 = cm.b * wx1 + cm.d * wy1 + cm.ty;
				ctx.setTransform(1, 0, 0, 1, 0, 0);
				ctx.beginPath();
				ctx.rect(Math.min(sx0, sx1), Math.min(sy0, sy1), Math.abs(sx1 - sx0), Math.abs(sy1 - sy0));
				ctx.clip();
			}
		}
		ctx.globalAlpha *= obj.alpha;
		if (obj.blendMode === BlendModes.ADD) ctx.globalCompositeOperation = "lighter";
		else if (obj.blendMode === BlendModes.MULTIPLY) ctx.globalCompositeOperation = "multiply";
		else if (obj.blendMode === BlendModes.SCREEN) ctx.globalCompositeOperation = "screen";
		ctx.setTransform(m.a, m.b, m.c, m.d, m.tx, m.ty);
		switch (t) {
			case "Image":
			case "Sprite":
				this.renderImage(obj, ctx, m);
				break;
			case "NineSlice":
				this.renderNineSlice(obj, ctx);
				break;
			case "TileSprite":
				this.renderTileSprite(obj, ctx);
				break;
			case "Rectangle":
				this.renderRectangle(obj, ctx);
				break;
			case "Panel":
				this.renderPanel(obj, ctx);
				break;
			case "MsdfIcon":
				this.renderMsdfIcon(obj, ctx);
				break;
			case "Text":
				this.renderText(obj, ctx);
				break;
			case "Graphics":
				this.renderGraphics(obj, ctx);
				break;
			case "Blitter":
				this.renderBlitter(obj, ctx, m);
				break;
			case "InstancedBatch":
				this.renderInstancedBatch(obj, ctx);
				break;
			case "ShapeBatch":
				this.renderShapeBatch(obj, ctx);
				break;
			case "Container": {
				const list = obj.sortedChildren();
				for (let i = 0; i < list.length; i++) this.renderNode(list[i], camera, ctx, m, depth + 1);
				break;
			}
		}
		ctx.restore();
	}
	render(displayList, camera) {
		this.curDrawCalls = 0;
		this.curFlushes = 0;
		this.curQuads = 0;
		this.curTris = 0;
		this.curCulled = 0;
		this.curSdfPanels = 0;
		this.curMsdfIcons = 0;
		camera.syncMetrics();
		const ctx = this.ctx;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = "source-over";
		if (camera.transparent) ctx.clearRect(0, 0, this.width, this.height);
		else {
			const bg = camera.backgroundColor;
			ctx.fillStyle = `rgba(${Math.round(bg.r * 255)},${Math.round(bg.g * 255)},${Math.round(bg.b * 255)},${bg.a})`;
			ctx.fillRect(0, 0, this.width, this.height);
		}
		ctx.globalAlpha = camera.alpha;
		const list = displayList.sorted();
		for (let i = 0; i < list.length; i++) this.renderNode(list[i], camera, ctx, null, 0);
		this.lastStats.drawCalls = this.curDrawCalls;
		this.lastStats.flushes = this.curFlushes;
		this.lastStats.quads = this.curQuads;
		this.lastStats.tris = this.curTris;
		this.lastStats.culled = this.curCulled;
		this.lastStats.sdfPanels = this.curSdfPanels;
		this.lastStats.sdfDraws = this.curSdfPanels > 0 ? 1 : 0;
		this.lastStats.msdfIcons = this.curMsdfIcons;
		this.lastStats.msdfDraws = this.curMsdfIcons > 0 ? 1 : 0;
		this.lastStats.frameSlices = this.sliceCache.size;
	}
	destroy() {
		this.removeAllListeners();
		this.tintCache.clear();
		this.sliceCache.clear();
		this.sliceBytes = 0;
		this.tintCanvas = null;
		this.tintCtx = null;
	}
};
// src/webgpu-headless.ts
const dynamicImport = (specifier) => import(
	/* @vite-ignore */
	specifier
);
function isBunRuntime() {
	const g = globalThis;
	return Boolean(g.Bun && typeof g.Bun.version === "string");
}
function getProcessLike() {
	return globalThis.process ?? null;
}
async function tryLoadExternalModule(specifier, explicit) {
	if (explicit) return explicit;
	try {
		const mod = await dynamicImport(specifier);
		return mod?.default ?? mod;
	} catch {}
	const proc = getProcessLike();
	if (!proc || typeof proc.cwd !== "function") return null;
	try {
		const [modNs, pathNs, urlNs] = await Promise.all([
			dynamicImport("node:module"),
			dynamicImport("node:path"),
			dynamicImport("node:url")
		]);
		const req = modNs.createRequire(pathNs.join(proc.cwd(), "__stage_host_resolve__.cjs"));
		try {
			return req(specifier);
		} catch {
			const resolved = req.resolve(specifier);
			const esm = await dynamicImport(urlNs.pathToFileURL(resolved).href);
			return esm?.default ?? esm;
		}
	} catch {
		return null;
	}
}
async function resolveWgpuLibPath(explicitPath) {
	const proc = getProcessLike();
	const envPath = explicitPath ?? proc?.env?.STAGE_WGPU_LIB ?? proc?.env?.WGPU_NATIVE_LIB ?? null;
	if (envPath) return String(envPath);
	if (!proc) return null;
	try {
		const [fsNs, pathNs, osNs] = await Promise.all([
			dynamicImport("node:fs"),
			dynamicImport("node:path"),
			dynamicImport("node:os")
		]);
		const plat = proc.platform ?? "linux";
		const libNames = plat === "darwin" ? ["libwgpu_native.dylib"] : plat === "win32" ? ["wgpu_native.dll", "libwgpu_native.dll"] : ["libwgpu_native.so"];
		const cwd = typeof proc.cwd === "function" ? proc.cwd() : ".";
		const home = typeof osNs.homedir === "function" ? osNs.homedir() : "";
		const searchDirs = [
			cwd,
			pathNs.join(cwd, "lib"),
			pathNs.join(cwd, "native"),
			...home ? [
				pathNs.join(home, ".cache", "holt-stage", "wgpu", "lib"),
				pathNs.join(home, ".cache", "holt-stage", "wgpu"),
				pathNs.join(home, ".local", "lib")
			] : [],
			"/usr/local/lib",
			"/usr/lib",
			"/opt/homebrew/lib"
		];
		for (const dir of searchDirs) for (const name of libNames) {
			const candidate = pathNs.join(dir, name);
			if (fsNs.existsSync(candidate)) return candidate;
		}
	} catch {}
	return null;
}
/**
* On headless Linux servers without system `/usr/share/vulkan/icd.d/*.json`, automatically wire
* Playwright / Chromium's bundled SwiftShader Vulkan ICD (`vk_swiftshader_icd.json`) into `VK_ICD_FILENAMES`
* when the caller has not explicitly configured `VK_ICD_FILENAMES` or `VK_DRIVER_FILES`.
*/
async function ensureHeadlessVulkanIcd() {
	const proc = getProcessLike();
	if (!proc?.env || proc.platform !== "linux") return;
	if (proc.env.VK_ICD_FILENAMES || proc.env.VK_DRIVER_FILES) return;
	try {
		const [fsNs, pathNs, osNs] = await Promise.all([
			dynamicImport("node:fs"),
			dynamicImport("node:path"),
			dynamicImport("node:os")
		]);
		for (const dir of [
			"/usr/share/vulkan/icd.d",
			"/etc/vulkan/icd.d",
			"/usr/local/share/vulkan/icd.d"
		]) {
			if (!fsNs.existsSync(dir)) continue;
			if (fsNs.readdirSync(dir).some((f) => f.endsWith(".json"))) return;
		}
		const home = typeof osNs.homedir === "function" ? osNs.homedir() : "";
		const pwRoots = [proc.env.PLAYWRIGHT_BROWSERS_PATH, home ? pathNs.join(home, ".cache", "ms-playwright") : ""].filter(Boolean);
		for (const root of pwRoots) {
			if (!fsNs.existsSync(root)) continue;
			const entries = fsNs.readdirSync(root).sort().reverse();
			for (const entry of entries) {
				if (!entry.startsWith("chromium")) continue;
				for (const sub of [
					"chrome-linux64",
					"chrome-linux",
					"chrome-headless-shell-linux64",
					"chrome-headless-shell-linux"
				]) {
					const icd = pathNs.join(root, entry, sub, "vk_swiftshader_icd.json");
					if (fsNs.existsSync(icd)) {
						proc.env.VK_ICD_FILENAMES = icd;
						if (isBunRuntime()) try {
							const ffi = await dynamicImport("bun:ffi");
							const enc = new TextEncoder();
							const libc = ffi.dlopen("libc.so.6", { setenv: {
								args: [
									ffi.FFIType.ptr,
									ffi.FFIType.ptr,
									ffi.FFIType.i32
								],
								returns: ffi.FFIType.i32
							} });
							const kBuf = enc.encode("VK_ICD_FILENAMES\0");
							const vBuf = enc.encode(`${icd}\0`);
							libc.symbols.setenv(ffi.ptr(kBuf), ffi.ptr(vBuf), 0);
						} catch {}
						return;
					}
				}
			}
		}
	} catch {}
}
const WGPUSType_ShaderSourceWGSL = 2;
const WGPUCallbackMode_AllowSpontaneous = 3;
const WGPUPowerPreference_LowPower = 1;
const WGPUPowerPreference_HighPerformance = 2;
const WGPUTextureDimension_2D = 2;
const WGPUTextureFormat_RGBA8Unorm = 22;
const WGPUTextureFormat_BGRA8Unorm = 27;
const WGPUTextureViewDimension_2D = 2;
const WGPUTextureAspect_All = 1;
const WGPUFilterMode_Nearest = 1;
const WGPUFilterMode_Linear = 2;
const WGPUAddressMode_ClampToEdge = 1;
const WGPUAddressMode_Repeat = 2;
const WGPUBufferBindingType_Uniform = 2;
const WGPUBufferBindingType_Storage = 3;
const WGPUBufferBindingType_ReadOnlyStorage = 4;
const WGPUSamplerBindingType_Filtering = 2;
const WGPUSamplerBindingType_NonFiltering = 3;
const WGPUSamplerBindingType_Comparison = 4;
const WGPUTextureSampleType_Float = 2;
const WGPUVertexStepMode_Vertex = 1;
const WGPUVertexStepMode_Instance = 2;
const WGPUVertexFormat_Float32 = 28;
const WGPUVertexFormat_Float32x2 = 29;
const WGPUVertexFormat_Float32x3 = 30;
const WGPUVertexFormat_Float32x4 = 31;
const WGPUVertexFormat_Uint32 = 32;
const WGPUVertexFormat_Sint32 = 36;
const WGPUPrimitiveTopology_TriangleList = 4;
const WGPUIndexFormat_Uint16 = 1;
const WGPUIndexFormat_Uint32 = 2;
const WGPUFrontFace_CCW = 1;
const WGPUCullMode_None = 1;
const WGPUColorWriteMask_All = 15n;
const WGPULoadOp_Load = 1;
const WGPULoadOp_Clear = 2;
const WGPUStoreOp_Store = 1;
const WGPUMapMode_Read = 1n;
const WGPU_DEPTH_SLICE_UNDEFINED = 0xffffffff;
function mapBlendFactor(f) {
	switch (f) {
		case "zero": return 1;
		case "one": return 2;
		case "src": return 3;
		case "one-minus-src": return 4;
		case "src-alpha": return 5;
		case "one-minus-src-alpha": return 6;
		case "dst": return 7;
		case "one-minus-dst": return 8;
		case "dst-alpha": return 9;
		case "one-minus-dst-alpha": return 10;
		default: return 2;
	}
}
function mapBlendOp(op) {
	switch (op) {
		case "subtract": return 2;
		case "reverse-subtract": return 3;
		case "min": return 4;
		case "max": return 5;
		default: return 1;
	}
}
function mapVertexFormat(fmt) {
	switch (fmt) {
		case "float32": return WGPUVertexFormat_Float32;
		case "float32x2": return WGPUVertexFormat_Float32x2;
		case "float32x3": return WGPUVertexFormat_Float32x3;
		case "float32x4": return WGPUVertexFormat_Float32x4;
		case "uint32": return WGPUVertexFormat_Uint32;
		case "sint32": return WGPUVertexFormat_Sint32;
		default: return WGPUVertexFormat_Float32x4;
	}
}
function mapTextureFormat(fmt) {
	return fmt === "bgra8unorm" ? WGPUTextureFormat_BGRA8Unorm : WGPUTextureFormat_RGBA8Unorm;
}
const BUN_TINYCC_BRIDGE_SRC = `
#include <stdint.h>
#include <stddef.h>
typedef struct { const char* data; size_t length; } WGPUStringView;
typedef struct { const void* next; uint32_t featureLevel; uint32_t powerPreference; uint32_t forceFallback; uint32_t backendType; void* surface; } WGPURequestAdapterOptions;
typedef void (*AdapterCb)(uint32_t status, void* adapter, WGPUStringView msg, void* u1, void* u2);
typedef struct { const void* next; uint32_t mode; AdapterCb callback; void* u1; void* u2; } WGPURequestAdapterCallbackInfo;
typedef void (*DeviceCb)(uint32_t status, void* device, WGPUStringView msg, void* u1, void* u2);
typedef struct { const void* next; uint32_t mode; DeviceCb callback; void* u1; void* u2; } WGPURequestDeviceCallbackInfo;
typedef void (*MapCb)(uint32_t status, WGPUStringView msg, void* u1, void* u2);
typedef struct { const void* next; uint32_t mode; MapCb callback; void* u1; void* u2; } WGPUBufferMapCallbackInfo;

typedef uint64_t (*ReqAdapterFn)(void*, const WGPURequestAdapterOptions*, WGPURequestAdapterCallbackInfo);
typedef uint64_t (*ReqDeviceFn)(void*, const void*, WGPURequestDeviceCallbackInfo);
typedef uint64_t (*MapAsyncFn)(void*, uint64_t, size_t, size_t, WGPUBufferMapCallbackInfo);
typedef uint32_t (*PollFn)(void*, uint32_t, const void*);
typedef const void* (*GetConstRangeFn)(void*, size_t, size_t);
typedef void (*UnmapFn)(void*);

static void on_adapter(uint32_t s, void* a, WGPUStringView m, void* u1, void* u2) { (void)m; (void)u2; if (s == 1) *(void**)u1 = a; }
static void on_device(uint32_t s, void* d, WGPUStringView m, void* u1, void* u2) { (void)m; (void)u2; if (s == 1) *(void**)u1 = d; }
static void on_map(uint32_t s, WGPUStringView m, void* u1, void* u2) { (void)m; (void)u2; *(uint32_t*)u1 = s; }

uint64_t holt_req_adapter(uint64_t fn, uint64_t inst, uint32_t powerPref) {
  void* adapter = NULL;
  WGPURequestAdapterOptions opts = { NULL, 0, powerPref, 0, 0, NULL };
  WGPURequestAdapterCallbackInfo cb = { NULL, 3, on_adapter, &adapter, NULL };
  ((ReqAdapterFn)(uintptr_t)fn)((void*)(uintptr_t)inst, &opts, cb);
  return (uint64_t)(uintptr_t)adapter;
}
uint64_t holt_req_device(uint64_t fn, uint64_t adapter) {
  void* dev = NULL;
  WGPURequestDeviceCallbackInfo cb = { NULL, 3, on_device, &dev, NULL };
  ((ReqDeviceFn)(uintptr_t)fn)((void*)(uintptr_t)adapter, NULL, cb);
  return (uint64_t)(uintptr_t)dev;
}
uint32_t holt_read_buffer_sync(
  uint64_t mapFn,
  uint64_t pollFn,
  uint64_t rangeFn,
  uint64_t unmapFn,
  uint64_t dev,
  uint64_t buf,
  uint64_t dst,
  uint64_t size
) {
  uint32_t status = 0;
  WGPUBufferMapCallbackInfo cb = { NULL, 3, on_map, &status, NULL };
  ((MapAsyncFn)(uintptr_t)mapFn)((void*)(uintptr_t)buf, 1, 0, (size_t)size, cb);
  ((PollFn)(uintptr_t)pollFn)((void*)(uintptr_t)dev, 1, NULL);
  if (status != 1) return 0;
  const uint8_t* src = (const uint8_t*)((GetConstRangeFn)(uintptr_t)rangeFn)((void*)(uintptr_t)buf, 0, (size_t)size);
  if (!src) {
    ((UnmapFn)(uintptr_t)unmapFn)((void*)(uintptr_t)buf);
    return 0;
  }
  uint8_t* out = (uint8_t*)(uintptr_t)dst;
  size_t n = (size_t)size;
  size_t i = 0;
  for (; i + 8 <= n; i += 8) *(uint64_t*)(out + i) = *(const uint64_t*)(src + i);
  for (; i < n; i++) out[i] = src[i];
  ((UnmapFn)(uintptr_t)unmapFn)((void*)(uintptr_t)buf);
  return 1;
}
`;
let cachedBunHelperSymbols = null;
async function getBunStructBridge(bunFfi) {
	if (cachedBunHelperSymbols) return cachedBunHelperSymbols;
	const [fsNs, osNs, pathNs] = await Promise.all([
		dynamicImport("node:fs"),
		dynamicImport("node:os"),
		dynamicImport("node:path")
	]);
	const proc = getProcessLike();
	const cPath = pathNs.join(osNs.tmpdir(), `holt-stage-wgpu-cc-${proc?.pid ?? 0}.c`);
	fsNs.writeFileSync(cPath, BUN_TINYCC_BRIDGE_SRC);
	try {
		cachedBunHelperSymbols = bunFfi.cc({
			source: cPath,
			symbols: {
				holt_req_adapter: {
					args: [
						"u64",
						"u64",
						"u32"
					],
					returns: "u64"
				},
				holt_req_device: {
					args: ["u64", "u64"],
					returns: "u64"
				},
				holt_read_buffer_sync: {
					args: [
						"u64",
						"u64",
						"u64",
						"u64",
						"u64",
						"u64",
						"u64",
						"u64"
					],
					returns: "u32"
				}
			}
		}).symbols;
		return cachedBunHelperSymbols;
	} finally {
		try {
			fsNs.rmSync(cPath, { force: true });
		} catch {}
	}
}
async function openBunFfiDriver(libPath) {
	const bunFfi = await dynamicImport("bun:ffi");
	const { dlopen, ptr } = bunFfi;
	const s = dlopen(libPath, {
		wgpuCreateInstance: {
			args: ["u64"],
			returns: "u64"
		},
		wgpuInstanceRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuInstanceRequestAdapter: {
			args: [
				"u64",
				"u64",
				"u64"
			],
			returns: "u64"
		},
		wgpuAdapterRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuAdapterRequestDevice: {
			args: [
				"u64",
				"u64",
				"u64"
			],
			returns: "u64"
		},
		wgpuDeviceGetQueue: {
			args: ["u64"],
			returns: "u64"
		},
		wgpuDevicePoll: {
			args: [
				"u64",
				"u32",
				"u64"
			],
			returns: "u32"
		},
		wgpuDeviceDestroy: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuQueueRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateBuffer: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuBufferMapAsync: {
			args: [
				"u64",
				"u64",
				"u64",
				"u64",
				"u64"
			],
			returns: "u64"
		},
		wgpuBufferGetConstMappedRange: {
			args: [
				"u64",
				"u64",
				"u64"
			],
			returns: "u64"
		},
		wgpuBufferUnmap: {
			args: ["u64"],
			returns: "void"
		},
		wgpuBufferDestroy: {
			args: ["u64"],
			returns: "void"
		},
		wgpuBufferRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateTexture: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuTextureCreateView: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuTextureDestroy: {
			args: ["u64"],
			returns: "void"
		},
		wgpuTextureRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuTextureViewRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateSampler: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuSamplerRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateShaderModule: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuShaderModuleRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateBindGroupLayout: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuBindGroupLayoutRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreatePipelineLayout: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuPipelineLayoutRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateRenderPipeline: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuRenderPipelineRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateBindGroup: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuBindGroupRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuDeviceCreateCommandEncoder: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuCommandEncoderBeginRenderPass: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuCommandEncoderCopyTextureToBuffer: {
			args: [
				"u64",
				"u64",
				"u64",
				"u64"
			],
			returns: "void"
		},
		wgpuCommandEncoderFinish: {
			args: ["u64", "u64"],
			returns: "u64"
		},
		wgpuCommandEncoderRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuCommandBufferRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuRenderPassEncoderSetPipeline: {
			args: ["u64", "u64"],
			returns: "void"
		},
		wgpuRenderPassEncoderSetBindGroup: {
			args: [
				"u64",
				"u32",
				"u64",
				"u64",
				"u64"
			],
			returns: "void"
		},
		wgpuRenderPassEncoderSetVertexBuffer: {
			args: [
				"u64",
				"u32",
				"u64",
				"u64",
				"u64"
			],
			returns: "void"
		},
		wgpuRenderPassEncoderSetIndexBuffer: {
			args: [
				"u64",
				"u64",
				"u32",
				"u64",
				"u64"
			],
			returns: "void"
		},
		wgpuRenderPassEncoderSetScissorRect: {
			args: [
				"u64",
				"u32",
				"u32",
				"u32",
				"u32"
			],
			returns: "void"
		},
		wgpuRenderPassEncoderDrawIndexed: {
			args: [
				"u64",
				"u32",
				"u32",
				"u32",
				"i32",
				"u32"
			],
			returns: "void"
		},
		wgpuRenderPassEncoderEnd: {
			args: ["u64"],
			returns: "void"
		},
		wgpuRenderPassEncoderRelease: {
			args: ["u64"],
			returns: "void"
		},
		wgpuQueueWriteBuffer: {
			args: [
				"u64",
				"u64",
				"u64",
				"u64",
				"u64"
			],
			returns: "void"
		},
		wgpuQueueWriteTexture: {
			args: [
				"u64",
				"u64",
				"u64",
				"u64",
				"u64",
				"u64"
			],
			returns: "void"
		},
		wgpuQueueSubmit: {
			args: [
				"u64",
				"u64",
				"u64"
			],
			returns: "void"
		}
	}).symbols;
	const helper = await getBunStructBridge(bunFfi);
	const reqAdapterFnPtr = BigInt(s.wgpuInstanceRequestAdapter.ptr);
	const reqDeviceFnPtr = BigInt(s.wgpuAdapterRequestDevice.ptr);
	const mapAsyncFnPtr = BigInt(s.wgpuBufferMapAsync.ptr);
	const pollFnPtr = BigInt(s.wgpuDevicePoll.ptr);
	const rangeFnPtr = BigInt(s.wgpuBufferGetConstMappedRange.ptr);
	const unmapFnPtr = BigInt(s.wgpuBufferUnmap.ptr);
	const submitScratch = /* @__PURE__ */ new BigUint64Array(1);
	const submitScratchU8 = new Uint8Array(submitScratch.buffer);
	const nonEmptyDummy = /* @__PURE__ */ new Uint8Array(4);
	const addrOf = (buf) => {
		if (buf.byteLength === 0) return BigInt(ptr(nonEmptyDummy));
		return BigInt(ptr(buf));
	};
	return {
		backend: "wgpu-bun-ffi",
		addrOf,
		createInstance: () => BigInt(s.wgpuCreateInstance(0n)),
		instanceRelease: (inst) => s.wgpuInstanceRelease(inst),
		requestAdapter: (inst, powerPref) => BigInt(helper.holt_req_adapter(reqAdapterFnPtr, inst, powerPref)),
		adapterRelease: (a) => s.wgpuAdapterRelease(a),
		requestDevice: (a) => BigInt(helper.holt_req_device(reqDeviceFnPtr, a)),
		deviceGetQueue: (d) => BigInt(s.wgpuDeviceGetQueue(d)),
		devicePoll: (d, wait) => Number(s.wgpuDevicePoll(d, wait, 0n)),
		deviceDestroy: (d) => s.wgpuDeviceDestroy(d),
		deviceRelease: (d) => s.wgpuDeviceRelease(d),
		queueRelease: (q) => s.wgpuQueueRelease(q),
		deviceCreateBuffer: (d, p) => BigInt(s.wgpuDeviceCreateBuffer(d, p)),
		bufferDestroy: (b) => s.wgpuBufferDestroy(b),
		bufferRelease: (b) => s.wgpuBufferRelease(b),
		readBufferSync: (dev, buf, dst, byteLength) => Number(helper.holt_read_buffer_sync(mapAsyncFnPtr, pollFnPtr, rangeFnPtr, unmapFnPtr, dev, buf, addrOf(dst), BigInt(byteLength))) === 1,
		deviceCreateTexture: (d, p) => BigInt(s.wgpuDeviceCreateTexture(d, p)),
		textureCreateView: (t, p) => BigInt(s.wgpuTextureCreateView(t, p)),
		textureDestroy: (t) => s.wgpuTextureDestroy(t),
		textureRelease: (t) => s.wgpuTextureRelease(t),
		textureViewRelease: (v) => s.wgpuTextureViewRelease(v),
		deviceCreateSampler: (d, p) => BigInt(s.wgpuDeviceCreateSampler(d, p)),
		samplerRelease: (sp) => s.wgpuSamplerRelease(sp),
		deviceCreateShaderModule: (d, p) => BigInt(s.wgpuDeviceCreateShaderModule(d, p)),
		shaderModuleRelease: (m) => s.wgpuShaderModuleRelease(m),
		deviceCreateBindGroupLayout: (d, p) => BigInt(s.wgpuDeviceCreateBindGroupLayout(d, p)),
		bindGroupLayoutRelease: (bgl) => s.wgpuBindGroupLayoutRelease(bgl),
		deviceCreatePipelineLayout: (d, p) => BigInt(s.wgpuDeviceCreatePipelineLayout(d, p)),
		pipelineLayoutRelease: (pl) => s.wgpuPipelineLayoutRelease(pl),
		deviceCreateRenderPipeline: (d, p) => BigInt(s.wgpuDeviceCreateRenderPipeline(d, p)),
		renderPipelineRelease: (rp) => s.wgpuRenderPipelineRelease(rp),
		deviceCreateBindGroup: (d, p) => BigInt(s.wgpuDeviceCreateBindGroup(d, p)),
		bindGroupRelease: (bg) => s.wgpuBindGroupRelease(bg),
		deviceCreateCommandEncoder: (d, p) => BigInt(s.wgpuDeviceCreateCommandEncoder(d, p)),
		commandEncoderBeginRenderPass: (e, p) => BigInt(s.wgpuCommandEncoderBeginRenderPass(e, p)),
		commandEncoderCopyTextureToBuffer: (e, src, dst, sz) => s.wgpuCommandEncoderCopyTextureToBuffer(e, src, dst, sz),
		commandEncoderFinish: (e, p) => BigInt(s.wgpuCommandEncoderFinish(e, p)),
		commandEncoderRelease: (e) => s.wgpuCommandEncoderRelease(e),
		commandBufferRelease: (cb) => s.wgpuCommandBufferRelease(cb),
		renderPassSetPipeline: (p, rp) => s.wgpuRenderPassEncoderSetPipeline(p, rp),
		renderPassSetBindGroup: (p, idx, bg) => s.wgpuRenderPassEncoderSetBindGroup(p, idx, bg, 0n, 0n),
		renderPassSetVertexBuffer: (p, slot, buf, off, sz) => s.wgpuRenderPassEncoderSetVertexBuffer(p, slot, buf, off, sz),
		renderPassSetIndexBuffer: (p, buf, fmt, off, sz) => s.wgpuRenderPassEncoderSetIndexBuffer(p, buf, fmt, off, sz),
		renderPassSetScissorRect: (p, x, y, w, h) => s.wgpuRenderPassEncoderSetScissorRect(p, x, y, w, h),
		renderPassDrawIndexed: (p, ic, instC, fi, bv, fInst) => s.wgpuRenderPassEncoderDrawIndexed(p, ic, instC, fi, bv, fInst),
		renderPassEnd: (p) => s.wgpuRenderPassEncoderEnd(p),
		renderPassRelease: (p) => s.wgpuRenderPassEncoderRelease(p),
		queueWriteBuffer: (q, b, off, dp, sz) => s.wgpuQueueWriteBuffer(q, b, off, dp, sz),
		queueWriteTexture: (q, dst, dp, dsz, lay, sz) => s.wgpuQueueWriteTexture(q, dst, dp, dsz, lay, sz),
		queueSubmitOne: (q, cmdBuf) => {
			submitScratch[0] = cmdBuf;
			s.wgpuQueueSubmit(q, 1n, addrOf(submitScratchU8));
		}
	};
}
const koffiTypesMemo = /* @__PURE__ */ new WeakMap();
function getKoffiTypes(koffi) {
	const existing = koffiTypesMemo.get(koffi);
	if (existing) return existing;
	koffi.struct("HoltWgpuStringView", {
		data: "uint64_t",
		length: "size_t"
	});
	const ExactAdapterCb = koffi.proto("void HoltWgpuAdapterCb(uint32_t status, uint64_t adapter, HoltWgpuStringView msg, uint64_t u1, uint64_t u2)");
	const AdapterCbInfo = koffi.struct("HoltWgpuAdapterCbInfo", {
		nextInChain: "uint64_t",
		mode: "uint32_t",
		_pad: "uint32_t",
		callback: koffi.pointer(ExactAdapterCb),
		userdata1: "uint64_t",
		userdata2: "uint64_t"
	});
	const ExactDeviceCb = koffi.proto("void HoltWgpuDeviceCb(uint32_t status, uint64_t device, HoltWgpuStringView msg, uint64_t u1, uint64_t u2)");
	const DeviceCbInfo = koffi.struct("HoltWgpuDeviceCbInfo", {
		nextInChain: "uint64_t",
		mode: "uint32_t",
		_pad: "uint32_t",
		callback: koffi.pointer(ExactDeviceCb),
		userdata1: "uint64_t",
		userdata2: "uint64_t"
	});
	const ExactMapCb = koffi.proto("void HoltWgpuMapCb(uint32_t status, HoltWgpuStringView msg, uint64_t u1, uint64_t u2)");
	const MapCbInfo = koffi.struct("HoltWgpuMapCbInfo", {
		nextInChain: "uint64_t",
		mode: "uint32_t",
		_pad: "uint32_t",
		callback: koffi.pointer(ExactMapCb),
		userdata1: "uint64_t",
		userdata2: "uint64_t"
	});
	const proc = getProcessLike();
	let cRuntime;
	try {
		cRuntime = koffi.load(proc?.platform === "win32" ? "ucrtbase.dll" : null);
	} catch {
		cRuntime = koffi.load(proc?.platform === "win32" ? "msvcrt.dll" : "libc.so.6");
	}
	const memcpyAddr = cRuntime.func("uint64_t memcpy(void *dst, const void *src, size_t n)");
	const memcpyFromPtr = cRuntime.func("uint64_t memcpy(void *dst, uint64_t src, size_t n)");
	const nonEmptyDummy = /* @__PURE__ */ new Uint8Array(4);
	const addrOf = (buf) => {
		const target = buf.byteLength === 0 ? nonEmptyDummy : buf;
		return BigInt(memcpyAddr(target, target, 0));
	};
	const copyFromPtr = (dst, srcPtr, byteLen) => {
		if (byteLen > 0 && srcPtr !== 0n) memcpyFromPtr(dst, srcPtr, byteLen);
	};
	const entry = {
		AdapterCb: ExactAdapterCb,
		AdapterCbInfo,
		DeviceCb: ExactDeviceCb,
		DeviceCbInfo,
		MapCb: ExactMapCb,
		MapCbInfo,
		addrOf,
		copyFromPtr
	};
	koffiTypesMemo.set(koffi, entry);
	return entry;
}
async function openKoffiDriver(libPath, explicitKoffi) {
	const koffi = await tryLoadExternalModule("koffi", explicitKoffi);
	if (!koffi || typeof koffi.load !== "function") return null;
	const types = getKoffiTypes(koffi);
	const lib = koffi.load(libPath);
	const fCreateInstance = lib.func("uint64_t wgpuCreateInstance(uint64_t desc)");
	const fInstanceRelease = lib.func("void wgpuInstanceRelease(uint64_t inst)");
	const fReqAdapter = lib.func("uint64_t wgpuInstanceRequestAdapter(uint64_t inst, uint64_t opts, HoltWgpuAdapterCbInfo cb)");
	const fAdapterRelease = lib.func("void wgpuAdapterRelease(uint64_t adapter)");
	const fReqDevice = lib.func("uint64_t wgpuAdapterRequestDevice(uint64_t adapter, uint64_t desc, HoltWgpuDeviceCbInfo cb)");
	const fDeviceGetQueue = lib.func("uint64_t wgpuDeviceGetQueue(uint64_t dev)");
	const fDevicePoll = lib.func("uint32_t wgpuDevicePoll(uint64_t dev, uint32_t wait, uint64_t idx)");
	const fDeviceDestroy = lib.func("void wgpuDeviceDestroy(uint64_t dev)");
	const fDeviceRelease = lib.func("void wgpuDeviceRelease(uint64_t dev)");
	const fQueueRelease = lib.func("void wgpuQueueRelease(uint64_t q)");
	const fCreateBuffer = lib.func("uint64_t wgpuDeviceCreateBuffer(uint64_t dev, uint64_t desc)");
	const fBufferMapAsync = lib.func("uint64_t wgpuBufferMapAsync(uint64_t buf, uint64_t mode, size_t off, size_t sz, HoltWgpuMapCbInfo cb)");
	const fBufferGetConstMappedRange = lib.func("uint64_t wgpuBufferGetConstMappedRange(uint64_t buf, size_t off, size_t sz)");
	const fBufferUnmap = lib.func("void wgpuBufferUnmap(uint64_t buf)");
	const fBufferDestroy = lib.func("void wgpuBufferDestroy(uint64_t buf)");
	const fBufferRelease = lib.func("void wgpuBufferRelease(uint64_t buf)");
	const fCreateTexture = lib.func("uint64_t wgpuDeviceCreateTexture(uint64_t dev, uint64_t desc)");
	const fTextureCreateView = lib.func("uint64_t wgpuTextureCreateView(uint64_t tex, uint64_t desc)");
	const fTextureDestroy = lib.func("void wgpuTextureDestroy(uint64_t tex)");
	const fTextureRelease = lib.func("void wgpuTextureRelease(uint64_t tex)");
	const fTextureViewRelease = lib.func("void wgpuTextureViewRelease(uint64_t view)");
	const fCreateSampler = lib.func("uint64_t wgpuDeviceCreateSampler(uint64_t dev, uint64_t desc)");
	const fSamplerRelease = lib.func("void wgpuSamplerRelease(uint64_t samp)");
	const fCreateShaderModule = lib.func("uint64_t wgpuDeviceCreateShaderModule(uint64_t dev, uint64_t desc)");
	const fShaderModuleRelease = lib.func("void wgpuShaderModuleRelease(uint64_t mod)");
	const fCreateBgl = lib.func("uint64_t wgpuDeviceCreateBindGroupLayout(uint64_t dev, uint64_t desc)");
	const fBglRelease = lib.func("void wgpuBindGroupLayoutRelease(uint64_t bgl)");
	const fCreatePl = lib.func("uint64_t wgpuDeviceCreatePipelineLayout(uint64_t dev, uint64_t desc)");
	const fPlRelease = lib.func("void wgpuPipelineLayoutRelease(uint64_t pl)");
	const fCreateRp = lib.func("uint64_t wgpuDeviceCreateRenderPipeline(uint64_t dev, uint64_t desc)");
	const fRpRelease = lib.func("void wgpuRenderPipelineRelease(uint64_t rp)");
	const fCreateBg = lib.func("uint64_t wgpuDeviceCreateBindGroup(uint64_t dev, uint64_t desc)");
	const fBgRelease = lib.func("void wgpuBindGroupRelease(uint64_t bg)");
	const fCreateCe = lib.func("uint64_t wgpuDeviceCreateCommandEncoder(uint64_t dev, uint64_t desc)");
	const fBeginRp = lib.func("uint64_t wgpuCommandEncoderBeginRenderPass(uint64_t enc, uint64_t desc)");
	const fCopyTexToBuf = lib.func("void wgpuCommandEncoderCopyTextureToBuffer(uint64_t enc, uint64_t src, uint64_t dst, uint64_t sz)");
	const fCeFinish = lib.func("uint64_t wgpuCommandEncoderFinish(uint64_t enc, uint64_t desc)");
	const fCeRelease = lib.func("void wgpuCommandEncoderRelease(uint64_t enc)");
	const fCbRelease = lib.func("void wgpuCommandBufferRelease(uint64_t cb)");
	const fRpSetPipeline = lib.func("void wgpuRenderPassEncoderSetPipeline(uint64_t pass, uint64_t rp)");
	const fRpSetBg = lib.func("void wgpuRenderPassEncoderSetBindGroup(uint64_t pass, uint32_t idx, uint64_t bg, size_t dynCnt, uint64_t dynOff)");
	const fRpSetVbo = lib.func("void wgpuRenderPassEncoderSetVertexBuffer(uint64_t pass, uint32_t slot, uint64_t buf, uint64_t off, uint64_t sz)");
	const fRpSetIbo = lib.func("void wgpuRenderPassEncoderSetIndexBuffer(uint64_t pass, uint64_t buf, uint32_t fmt, uint64_t off, uint64_t sz)");
	const fRpSetScissor = lib.func("void wgpuRenderPassEncoderSetScissorRect(uint64_t pass, uint32_t x, uint32_t y, uint32_t w, uint32_t h)");
	const fRpDrawIndexed = lib.func("void wgpuRenderPassEncoderDrawIndexed(uint64_t pass, uint32_t ic, uint32_t instC, uint32_t fi, int32_t bv, uint32_t fInst)");
	const fRpEnd = lib.func("void wgpuRenderPassEncoderEnd(uint64_t pass)");
	const fRpEncoderRelease = lib.func("void wgpuRenderPassEncoderRelease(uint64_t pass)");
	const fQueueWriteBuffer = lib.func("void wgpuQueueWriteBuffer(uint64_t q, uint64_t buf, uint64_t off, uint64_t data, size_t sz)");
	const fQueueWriteTexture = lib.func("void wgpuQueueWriteTexture(uint64_t q, uint64_t dst, uint64_t data, size_t dsz, uint64_t lay, uint64_t sz)");
	const fQueueSubmit = lib.func("void wgpuQueueSubmit(uint64_t q, size_t cnt, uint64_t cmds)");
	const submitScratch = /* @__PURE__ */ new BigUint64Array(1);
	const submitScratchU8 = new Uint8Array(submitScratch.buffer);
	const addrOf = types.addrOf;
	return {
		backend: "wgpu-node-koffi",
		addrOf,
		createInstance: () => BigInt(fCreateInstance(0n)),
		instanceRelease: (inst) => fInstanceRelease(inst),
		requestAdapter: (inst, powerPref) => {
			const optsBuf = /* @__PURE__ */ new Uint8Array(32);
			new DataView(optsBuf.buffer).setUint32(12, powerPref, true);
			let got = 0n;
			const cbPtr = koffi.register((status, adapter) => {
				if (status === 1) got = BigInt(adapter);
			}, koffi.pointer(types.AdapterCb));
			try {
				fReqAdapter(inst, addrOf(optsBuf), {
					nextInChain: 0n,
					mode: WGPUCallbackMode_AllowSpontaneous,
					_pad: 0,
					callback: cbPtr,
					userdata1: 0n,
					userdata2: 0n
				});
			} finally {
				koffi.unregister(cbPtr);
			}
			return got;
		},
		adapterRelease: (a) => fAdapterRelease(a),
		requestDevice: (a) => {
			let got = 0n;
			const cbPtr = koffi.register((status, device) => {
				if (status === 1) got = BigInt(device);
			}, koffi.pointer(types.DeviceCb));
			try {
				fReqDevice(a, 0n, {
					nextInChain: 0n,
					mode: WGPUCallbackMode_AllowSpontaneous,
					_pad: 0,
					callback: cbPtr,
					userdata1: 0n,
					userdata2: 0n
				});
			} finally {
				koffi.unregister(cbPtr);
			}
			return got;
		},
		deviceGetQueue: (d) => BigInt(fDeviceGetQueue(d)),
		devicePoll: (d, wait) => Number(fDevicePoll(d, wait, 0n)),
		deviceDestroy: (d) => fDeviceDestroy(d),
		deviceRelease: (d) => fDeviceRelease(d),
		queueRelease: (q) => fQueueRelease(q),
		deviceCreateBuffer: (d, p) => BigInt(fCreateBuffer(d, p)),
		bufferDestroy: (b) => fBufferDestroy(b),
		bufferRelease: (b) => fBufferRelease(b),
		readBufferSync: (dev, buf, dst, byteLength) => {
			let mapStatus = 0;
			const cbPtr = koffi.register((status) => {
				mapStatus = status;
			}, koffi.pointer(types.MapCb));
			try {
				fBufferMapAsync(buf, WGPUMapMode_Read, 0, byteLength, {
					nextInChain: 0n,
					mode: WGPUCallbackMode_AllowSpontaneous,
					_pad: 0,
					callback: cbPtr,
					userdata1: 0n,
					userdata2: 0n
				});
				fDevicePoll(dev, 1, 0n);
			} finally {
				koffi.unregister(cbPtr);
			}
			if (mapStatus !== 1) return false;
			try {
				const srcPtr = BigInt(fBufferGetConstMappedRange(buf, 0, byteLength));
				if (!srcPtr) return false;
				types.copyFromPtr(dst, srcPtr, byteLength);
				return true;
			} finally {
				fBufferUnmap(buf);
			}
		},
		deviceCreateTexture: (d, p) => BigInt(fCreateTexture(d, p)),
		textureCreateView: (t, p) => BigInt(fTextureCreateView(t, p)),
		textureDestroy: (t) => fTextureDestroy(t),
		textureRelease: (t) => fTextureRelease(t),
		textureViewRelease: (v) => fTextureViewRelease(v),
		deviceCreateSampler: (d, p) => BigInt(fCreateSampler(d, p)),
		samplerRelease: (sp) => fSamplerRelease(sp),
		deviceCreateShaderModule: (d, p) => BigInt(fCreateShaderModule(d, p)),
		shaderModuleRelease: (m) => fShaderModuleRelease(m),
		deviceCreateBindGroupLayout: (d, p) => BigInt(fCreateBgl(d, p)),
		bindGroupLayoutRelease: (bgl) => fBglRelease(bgl),
		deviceCreatePipelineLayout: (d, p) => BigInt(fCreatePl(d, p)),
		pipelineLayoutRelease: (pl) => fPlRelease(pl),
		deviceCreateRenderPipeline: (d, p) => BigInt(fCreateRp(d, p)),
		renderPipelineRelease: (rp) => fRpRelease(rp),
		deviceCreateBindGroup: (d, p) => BigInt(fCreateBg(d, p)),
		bindGroupRelease: (bg) => fBgRelease(bg),
		deviceCreateCommandEncoder: (d, p) => BigInt(fCreateCe(d, p)),
		commandEncoderBeginRenderPass: (e, p) => BigInt(fBeginRp(e, p)),
		commandEncoderCopyTextureToBuffer: (e, src, dst, sz) => fCopyTexToBuf(e, src, dst, sz),
		commandEncoderFinish: (e, p) => BigInt(fCeFinish(e, p)),
		commandEncoderRelease: (e) => fCeRelease(e),
		commandBufferRelease: (cb) => fCbRelease(cb),
		renderPassSetPipeline: (p, rp) => fRpSetPipeline(p, rp),
		renderPassSetBindGroup: (p, idx, bg) => fRpSetBg(p, idx, bg, 0n, 0n),
		renderPassSetVertexBuffer: (p, slot, buf, off, sz) => fRpSetVbo(p, slot, buf, off, sz),
		renderPassSetIndexBuffer: (p, buf, fmt, off, sz) => fRpSetIbo(p, buf, fmt, off, sz),
		renderPassSetScissorRect: (p, x, y, w, h) => fRpSetScissor(p, x, y, w, h),
		renderPassDrawIndexed: (p, ic, instC, fi, bv, fInst) => fRpDrawIndexed(p, ic, instC, fi, bv, fInst),
		renderPassEnd: (p) => fRpEnd(p),
		renderPassRelease: (p) => fRpEncoderRelease(p),
		queueWriteBuffer: (q, b, off, dp, sz) => fQueueWriteBuffer(q, b, off, dp, sz),
		queueWriteTexture: (q, dst, dp, dsz, lay, sz) => fQueueWriteTexture(q, dst, dp, dsz, lay, sz),
		queueSubmitOne: (q, cmdBuf) => {
			submitScratch[0] = cmdBuf;
			fQueueSubmit(q, 1n, addrOf(submitScratchU8));
		}
	};
}
function asUint8View(data, dataOffset, size) {
	if (ArrayBuffer.isView(data)) {
		const base = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
		const bpe = data.BYTES_PER_ELEMENT ?? 1;
		const byteOff = (dataOffset ?? 0) * bpe;
		const byteLen = size !== void 0 ? size * bpe : base.byteLength - byteOff;
		return base.subarray(byteOff, byteOff + byteLen);
	}
	const full = new Uint8Array(data);
	const byteOff = dataOffset ?? 0;
	const byteLen = size ?? full.byteLength - byteOff;
	return full.subarray(byteOff, byteOff + byteLen);
}
function createWgpuDeviceWrapper(drv, instance, adapter, devPtr, queuePtr) {
	const utf8 = new TextEncoder();
	let destroyed = false;
	const trackedResources = [];
	let padScratch = /* @__PURE__ */ new Uint8Array(256);
	const destroyAll = () => {
		if (destroyed) return;
		destroyed = true;
		for (let i = trackedResources.length - 1; i >= 0; i--) try {
			trackedResources[i]();
		} catch {}
		trackedResources.length = 0;
		try {
			drv.queueRelease(queuePtr);
		} catch {}
		try {
			drv.deviceDestroy(devPtr);
		} catch {}
		try {
			drv.deviceRelease(devPtr);
		} catch {}
		try {
			drv.adapterRelease(adapter);
		} catch {}
		try {
			drv.instanceRelease(instance);
		} catch {}
	};
	return {
		device: {
			queue: {
				writeBuffer(buffer, bufferOffset, data, dataOffset, size) {
					const view = asUint8View(data, dataOffset, size);
					if (view.byteLength === 0) return;
					if ((view.byteLength & 3) === 0) {
						drv.queueWriteBuffer(queuePtr, buffer._ptr, BigInt(bufferOffset), drv.addrOf(view), BigInt(view.byteLength));
						return;
					}
					const aligned = view.byteLength + 3 & -4;
					if (padScratch.byteLength < aligned) padScratch = new Uint8Array(aligned);
					padScratch.fill(0, view.byteLength, aligned);
					padScratch.set(view, 0);
					drv.queueWriteBuffer(queuePtr, buffer._ptr, BigInt(bufferOffset), drv.addrOf(padScratch), BigInt(aligned));
				},
				writeTexture(destination, data, dataLayout, size) {
					const view = asUint8View(data);
					const w = Array.isArray(size) ? size[0] ?? 1 : size.width ?? 1;
					const h = Array.isArray(size) ? size[1] ?? 1 : size.height ?? 1;
					const d = Array.isArray(size) ? size[2] ?? 1 : size.depthOrArrayLayers ?? 1;
					const dstBuf = /* @__PURE__ */ new Uint8Array(32);
					const dstDv = new DataView(dstBuf.buffer);
					dstDv.setBigUint64(0, destination.texture._ptr, true);
					dstDv.setUint32(8, destination.mipLevel ?? 0, true);
					dstDv.setUint32(12, destination.origin?.[0] ?? 0, true);
					dstDv.setUint32(16, destination.origin?.[1] ?? 0, true);
					dstDv.setUint32(20, destination.origin?.[2] ?? 0, true);
					dstDv.setUint32(24, WGPUTextureAspect_All, true);
					const layBuf = /* @__PURE__ */ new Uint8Array(16);
					const layDv = new DataView(layBuf.buffer);
					layDv.setBigUint64(0, BigInt(dataLayout.offset ?? 0), true);
					layDv.setUint32(8, dataLayout.bytesPerRow, true);
					layDv.setUint32(12, dataLayout.rowsPerImage ?? h, true);
					const extBuf = /* @__PURE__ */ new Uint8Array(12);
					const extDv = new DataView(extBuf.buffer);
					extDv.setUint32(0, w, true);
					extDv.setUint32(4, h, true);
					extDv.setUint32(8, d, true);
					drv.queueWriteTexture(queuePtr, drv.addrOf(dstBuf), drv.addrOf(view), BigInt(view.byteLength), drv.addrOf(layBuf), drv.addrOf(extBuf));
				},
				submit(commandBuffers) {
					for (let i = 0; i < commandBuffers.length; i++) {
						const cb = commandBuffers[i];
						if (!cb?._ptr) continue;
						drv.queueSubmitOne(queuePtr, cb._ptr);
						drv.commandBufferRelease(cb._ptr);
						cb._ptr = 0n;
					}
					drv.devicePoll(devPtr, 0);
				}
			},
			createShaderModule(descriptor) {
				const codeBytes = utf8.encode(descriptor.code);
				const wgslBuf = /* @__PURE__ */ new Uint8Array(32);
				const wgslDv = new DataView(wgslBuf.buffer);
				wgslDv.setUint32(8, WGPUSType_ShaderSourceWGSL, true);
				wgslDv.setBigUint64(16, drv.addrOf(codeBytes), true);
				wgslDv.setBigUint64(24, BigInt(codeBytes.byteLength), true);
				const modBuf = /* @__PURE__ */ new Uint8Array(24);
				new DataView(modBuf.buffer).setBigUint64(0, drv.addrOf(wgslBuf), true);
				const handle = drv.deviceCreateShaderModule(devPtr, drv.addrOf(modBuf));
				if (!handle) throw new Error("wgpu-native: failed to compile WGSL shader module");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.shaderModuleRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "shader",
					_ptr: handle,
					destroy: release
				};
			},
			createBuffer(descriptor) {
				const byteSize = Math.max(4, Math.ceil(descriptor.size)) + 3 & -4;
				const descBuf = /* @__PURE__ */ new Uint8Array(48);
				const dv = new DataView(descBuf.buffer);
				dv.setBigUint64(24, BigInt(descriptor.usage), true);
				dv.setBigUint64(32, BigInt(byteSize), true);
				dv.setUint32(40, descriptor.mappedAtCreation ? 1 : 0, true);
				const handle = drv.deviceCreateBuffer(devPtr, drv.addrOf(descBuf));
				if (!handle) throw new Error("wgpu-native: failed to allocate GPUBuffer");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.bufferDestroy(handle);
						drv.bufferRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "buffer",
					_ptr: handle,
					_byteSize: byteSize,
					destroy: release
				};
			},
			createTexture(descriptor) {
				const sz = descriptor.size;
				const w = Array.isArray(sz) ? sz[0] ?? 1 : sz?.width ?? 1;
				const h = Array.isArray(sz) ? sz[1] ?? 1 : sz?.height ?? 1;
				const d = Array.isArray(sz) ? sz[2] ?? 1 : sz?.depthOrArrayLayers ?? 1;
				const descBuf = /* @__PURE__ */ new Uint8Array(80);
				const dv = new DataView(descBuf.buffer);
				dv.setBigUint64(24, BigInt(descriptor.usage), true);
				dv.setUint32(32, WGPUTextureDimension_2D, true);
				dv.setUint32(36, w, true);
				dv.setUint32(40, h, true);
				dv.setUint32(44, d, true);
				dv.setUint32(48, mapTextureFormat(descriptor.format), true);
				dv.setUint32(52, descriptor.mipLevelCount ?? 1, true);
				dv.setUint32(56, descriptor.sampleCount ?? 1, true);
				const handle = drv.deviceCreateTexture(devPtr, drv.addrOf(descBuf));
				if (!handle) throw new Error("wgpu-native: failed to allocate GPUTexture");
				const views = [];
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						for (let i = 0; i < views.length; i++) drv.textureViewRelease(views[i]);
						views.length = 0;
						drv.textureDestroy(handle);
						drv.textureRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "texture",
					_ptr: handle,
					width: w,
					height: h,
					createView: () => {
						const v = drv.textureCreateView(handle, 0n);
						if (!v) throw new Error("wgpu-native: failed to create GPUTextureView");
						views.push(v);
						return {
							_kind: "view",
							_ptr: v
						};
					},
					destroy: release
				};
			},
			createSampler(descriptor) {
				const descBuf = /* @__PURE__ */ new Uint8Array(64);
				const dv = new DataView(descBuf.buffer);
				const addrU = descriptor?.addressModeU === "repeat" ? WGPUAddressMode_Repeat : WGPUAddressMode_ClampToEdge;
				const addrV = descriptor?.addressModeV === "repeat" ? WGPUAddressMode_Repeat : WGPUAddressMode_ClampToEdge;
				const mag = descriptor?.magFilter === "linear" ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest;
				const min = descriptor?.minFilter === "linear" ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest;
				const mip = descriptor?.mipmapFilter === "linear" ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest;
				dv.setUint32(24, addrU, true);
				dv.setUint32(28, addrV, true);
				dv.setUint32(32, WGPUAddressMode_ClampToEdge, true);
				dv.setUint32(36, mag, true);
				dv.setUint32(40, min, true);
				dv.setUint32(44, mip, true);
				dv.setFloat32(48, 0, true);
				dv.setFloat32(52, 32, true);
				dv.setUint16(60, 1, true);
				const handle = drv.deviceCreateSampler(devPtr, drv.addrOf(descBuf));
				if (!handle) throw new Error("wgpu-native: failed to create GPUSampler");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.samplerRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "sampler",
					_ptr: handle,
					destroy: release
				};
			},
			createBindGroupLayout(descriptor) {
				const entries = descriptor.entries ?? [];
				const entriesBuf = new Uint8Array(Math.max(1, entries.length) * 120);
				const edv = new DataView(entriesBuf.buffer);
				for (let i = 0; i < entries.length; i++) {
					const e = entries[i];
					const base = i * 120;
					edv.setUint32(base + 8, e.binding, true);
					edv.setBigUint64(base + 16, BigInt(e.visibility), true);
					if (e.buffer) {
						const bType = e.buffer.type === "storage" ? WGPUBufferBindingType_Storage : e.buffer.type === "read-only-storage" ? WGPUBufferBindingType_ReadOnlyStorage : WGPUBufferBindingType_Uniform;
						edv.setUint32(base + 40, bType, true);
					}
					if (e.sampler) {
						const sType = e.sampler.type === "non-filtering" ? WGPUSamplerBindingType_NonFiltering : e.sampler.type === "comparison" ? WGPUSamplerBindingType_Comparison : WGPUSamplerBindingType_Filtering;
						edv.setUint32(base + 64, sType, true);
					}
					if (e.texture) {
						edv.setUint32(base + 80, WGPUTextureSampleType_Float, true);
						edv.setUint32(base + 84, WGPUTextureViewDimension_2D, true);
					}
				}
				const bglBuf = /* @__PURE__ */ new Uint8Array(40);
				const bdv = new DataView(bglBuf.buffer);
				bdv.setBigUint64(24, BigInt(entries.length), true);
				bdv.setBigUint64(32, entries.length > 0 ? drv.addrOf(entriesBuf) : 0n, true);
				const handle = drv.deviceCreateBindGroupLayout(devPtr, drv.addrOf(bglBuf));
				if (!handle) throw new Error("wgpu-native: failed to create GPUBindGroupLayout");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.bindGroupLayoutRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "bgl",
					_ptr: handle,
					destroy: release
				};
			},
			createPipelineLayout(descriptor) {
				const bgls = descriptor.bindGroupLayouts ?? [];
				const arr = new BigUint64Array(Math.max(1, bgls.length));
				for (let i = 0; i < bgls.length; i++) arr[i] = bgls[i]._ptr;
				const arrU8 = new Uint8Array(arr.buffer);
				const plBuf = /* @__PURE__ */ new Uint8Array(48);
				const dv = new DataView(plBuf.buffer);
				dv.setBigUint64(24, BigInt(bgls.length), true);
				dv.setBigUint64(32, bgls.length > 0 ? drv.addrOf(arrU8) : 0n, true);
				const handle = drv.deviceCreatePipelineLayout(devPtr, drv.addrOf(plBuf));
				if (!handle) throw new Error("wgpu-native: failed to create GPUPipelineLayout");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.pipelineLayoutRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "pl",
					_ptr: handle,
					destroy: release
				};
			},
			createRenderPipeline(descriptor) {
				const keepAlive = [];
				const vsEntry = utf8.encode(descriptor.vertex.entryPoint ?? "main");
				const fsEntry = utf8.encode(descriptor.fragment.entryPoint ?? "main");
				keepAlive.push(vsEntry, fsEntry);
				const vboSpecs = descriptor.vertex.buffers ?? [];
				const vboLayoutsBuf = new Uint8Array(Math.max(1, vboSpecs.length) * 40);
				const vboDv = new DataView(vboLayoutsBuf.buffer);
				keepAlive.push(vboLayoutsBuf);
				for (let i = 0; i < vboSpecs.length; i++) {
					const vb = vboSpecs[i];
					const attrs = vb.attributes ?? [];
					const attrBuf = new Uint8Array(Math.max(1, attrs.length) * 32);
					const attrDv = new DataView(attrBuf.buffer);
					keepAlive.push(attrBuf);
					for (let a = 0; a < attrs.length; a++) {
						const at = attrs[a];
						const ab = a * 32;
						attrDv.setUint32(ab + 8, mapVertexFormat(at.format), true);
						attrDv.setBigUint64(ab + 16, BigInt(at.offset), true);
						attrDv.setUint32(ab + 24, at.shaderLocation, true);
					}
					const lb = i * 40;
					vboDv.setUint32(lb + 8, vb.stepMode === "instance" ? WGPUVertexStepMode_Instance : WGPUVertexStepMode_Vertex, true);
					vboDv.setBigUint64(lb + 16, BigInt(vb.arrayStride), true);
					vboDv.setBigUint64(lb + 24, BigInt(attrs.length), true);
					vboDv.setBigUint64(lb + 32, attrs.length > 0 ? drv.addrOf(attrBuf) : 0n, true);
				}
				const targets = descriptor.fragment.targets ?? [];
				const targetsBuf = new Uint8Array(Math.max(1, targets.length) * 32);
				const tDv = new DataView(targetsBuf.buffer);
				keepAlive.push(targetsBuf);
				for (let i = 0; i < targets.length; i++) {
					const t = targets[i];
					const tb = i * 32;
					let blendPtr = 0n;
					if (t.blend) {
						const blendBuf = /* @__PURE__ */ new Uint8Array(24);
						const bDv = new DataView(blendBuf.buffer);
						keepAlive.push(blendBuf);
						bDv.setUint32(0, mapBlendOp(t.blend.color?.operation), true);
						bDv.setUint32(4, mapBlendFactor(t.blend.color?.srcFactor), true);
						bDv.setUint32(8, mapBlendFactor(t.blend.color?.dstFactor), true);
						bDv.setUint32(12, mapBlendOp(t.blend.alpha?.operation), true);
						bDv.setUint32(16, mapBlendFactor(t.blend.alpha?.srcFactor), true);
						bDv.setUint32(20, mapBlendFactor(t.blend.alpha?.dstFactor), true);
						blendPtr = drv.addrOf(blendBuf);
					}
					tDv.setUint32(tb + 8, mapTextureFormat(t.format), true);
					tDv.setBigUint64(tb + 16, blendPtr, true);
					tDv.setBigUint64(tb + 24, WGPUColorWriteMask_All, true);
				}
				const fragBuf = /* @__PURE__ */ new Uint8Array(64);
				const fDv = new DataView(fragBuf.buffer);
				keepAlive.push(fragBuf);
				fDv.setBigUint64(8, descriptor.fragment.module._ptr, true);
				fDv.setBigUint64(16, drv.addrOf(fsEntry), true);
				fDv.setBigUint64(24, BigInt(fsEntry.byteLength), true);
				fDv.setBigUint64(48, BigInt(targets.length), true);
				fDv.setBigUint64(56, targets.length > 0 ? drv.addrOf(targetsBuf) : 0n, true);
				const rpBuf = /* @__PURE__ */ new Uint8Array(168);
				const rDv = new DataView(rpBuf.buffer);
				rDv.setBigUint64(24, descriptor.layout?._ptr ?? 0n, true);
				rDv.setBigUint64(40, descriptor.vertex.module._ptr, true);
				rDv.setBigUint64(48, drv.addrOf(vsEntry), true);
				rDv.setBigUint64(56, BigInt(vsEntry.byteLength), true);
				rDv.setBigUint64(80, BigInt(vboSpecs.length), true);
				rDv.setBigUint64(88, vboSpecs.length > 0 ? drv.addrOf(vboLayoutsBuf) : 0n, true);
				rDv.setUint32(104, WGPUPrimitiveTopology_TriangleList, true);
				rDv.setUint32(112, WGPUFrontFace_CCW, true);
				rDv.setUint32(116, WGPUCullMode_None, true);
				rDv.setUint32(144, 1, true);
				rDv.setUint32(148, 0xffffffff, true);
				rDv.setBigUint64(160, drv.addrOf(fragBuf), true);
				const handle = drv.deviceCreateRenderPipeline(devPtr, drv.addrOf(rpBuf));
				keepAlive.length;
				if (!handle) throw new Error("wgpu-native: failed to create GPURenderPipeline");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.renderPipelineRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "pipeline",
					_ptr: handle,
					destroy: release
				};
			},
			createBindGroup(descriptor) {
				const entries = descriptor.entries ?? [];
				const entriesBuf = new Uint8Array(Math.max(1, entries.length) * 56);
				const edv = new DataView(entriesBuf.buffer);
				for (let i = 0; i < entries.length; i++) {
					const e = entries[i];
					const base = i * 56;
					edv.setUint32(base + 8, e.binding, true);
					const res = e.resource;
					if (res?.buffer) {
						edv.setBigUint64(base + 16, res.buffer._ptr, true);
						edv.setBigUint64(base + 24, BigInt(res.offset ?? 0), true);
						edv.setBigUint64(base + 32, BigInt(res.size ?? res.buffer._byteSize), true);
					} else if (res?._kind === "sampler") edv.setBigUint64(base + 40, res._ptr, true);
					else if (res?._kind === "view") edv.setBigUint64(base + 48, res._ptr, true);
				}
				const bgBuf = /* @__PURE__ */ new Uint8Array(48);
				const dv = new DataView(bgBuf.buffer);
				dv.setBigUint64(24, descriptor.layout._ptr, true);
				dv.setBigUint64(32, BigInt(entries.length), true);
				dv.setBigUint64(40, entries.length > 0 ? drv.addrOf(entriesBuf) : 0n, true);
				const handle = drv.deviceCreateBindGroup(devPtr, drv.addrOf(bgBuf));
				if (!handle) throw new Error("wgpu-native: failed to create GPUBindGroup");
				let released = false;
				const release = () => {
					if (!released) {
						released = true;
						drv.bindGroupRelease(handle);
					}
				};
				trackedResources.push(release);
				return {
					_kind: "bindgroup",
					_ptr: handle,
					destroy: release
				};
			},
			createCommandEncoder() {
				let encPtr = drv.deviceCreateCommandEncoder(devPtr, 0n);
				if (!encPtr) throw new Error("wgpu-native: failed to create GPUCommandEncoder");
				return {
					beginRenderPass(desc) {
						const ca = desc.colorAttachments[0];
						const attBuf = /* @__PURE__ */ new Uint8Array(72);
						const adv = new DataView(attBuf.buffer);
						adv.setBigUint64(8, ca.view._ptr, true);
						adv.setUint32(16, WGPU_DEPTH_SLICE_UNDEFINED, true);
						adv.setUint32(32, ca.loadOp === "load" ? WGPULoadOp_Load : WGPULoadOp_Clear, true);
						adv.setUint32(36, WGPUStoreOp_Store, true);
						adv.setFloat64(40, ca.clearValue?.r ?? 0, true);
						adv.setFloat64(48, ca.clearValue?.g ?? 0, true);
						adv.setFloat64(56, ca.clearValue?.b ?? 0, true);
						adv.setFloat64(64, ca.clearValue?.a ?? 1, true);
						const rpDescBuf = /* @__PURE__ */ new Uint8Array(64);
						const rdv = new DataView(rpDescBuf.buffer);
						rdv.setBigUint64(24, 1n, true);
						rdv.setBigUint64(32, drv.addrOf(attBuf), true);
						let passPtr = drv.commandEncoderBeginRenderPass(encPtr, drv.addrOf(rpDescBuf));
						if (!passPtr) throw new Error("wgpu-native: failed to begin render pass");
						return {
							setPipeline(pipeline) {
								drv.renderPassSetPipeline(passPtr, pipeline._ptr);
							},
							setBindGroup(index, bg) {
								drv.renderPassSetBindGroup(passPtr, index, bg._ptr);
							},
							setVertexBuffer(slot, buf, offset = 0, size) {
								drv.renderPassSetVertexBuffer(passPtr, slot, buf._ptr, BigInt(offset), BigInt(size ?? buf._byteSize - offset));
							},
							setIndexBuffer(buf, format, offset = 0, size) {
								drv.renderPassSetIndexBuffer(passPtr, buf._ptr, format === "uint32" ? WGPUIndexFormat_Uint32 : WGPUIndexFormat_Uint16, BigInt(offset), BigInt(size ?? buf._byteSize - offset));
							},
							setScissorRect(x, y, w, h) {
								drv.renderPassSetScissorRect(passPtr, x >>> 0, y >>> 0, w >>> 0, h >>> 0);
							},
							drawIndexed(indexCount, instanceCount = 1, firstIndex = 0, baseVertex = 0, firstInstance = 0) {
								drv.renderPassDrawIndexed(passPtr, indexCount, instanceCount, firstIndex, baseVertex, firstInstance);
							},
							end() {
								if (!passPtr) return;
								drv.renderPassEnd(passPtr);
								drv.renderPassRelease(passPtr);
								passPtr = 0n;
							}
						};
					},
					copyTextureToBuffer(src, dst, copySize) {
						const w = Array.isArray(copySize) ? copySize[0] ?? 1 : copySize.width ?? 1;
						const h = Array.isArray(copySize) ? copySize[1] ?? 1 : copySize.height ?? 1;
						const d = Array.isArray(copySize) ? copySize[2] ?? 1 : copySize.depthOrArrayLayers ?? 1;
						const srcBuf = /* @__PURE__ */ new Uint8Array(32);
						const sdv = new DataView(srcBuf.buffer);
						sdv.setBigUint64(0, src.texture._ptr, true);
						sdv.setUint32(8, src.mipLevel ?? 0, true);
						sdv.setUint32(12, src.origin?.[0] ?? 0, true);
						sdv.setUint32(16, src.origin?.[1] ?? 0, true);
						sdv.setUint32(20, src.origin?.[2] ?? 0, true);
						sdv.setUint32(24, WGPUTextureAspect_All, true);
						const dstBuf = /* @__PURE__ */ new Uint8Array(24);
						const ddv = new DataView(dstBuf.buffer);
						ddv.setBigUint64(0, BigInt(dst.offset ?? 0), true);
						ddv.setUint32(8, dst.bytesPerRow, true);
						ddv.setUint32(12, dst.rowsPerImage ?? h, true);
						ddv.setBigUint64(16, dst.buffer._ptr, true);
						const extBuf = /* @__PURE__ */ new Uint8Array(12);
						const edv = new DataView(extBuf.buffer);
						edv.setUint32(0, w, true);
						edv.setUint32(4, h, true);
						edv.setUint32(8, d, true);
						drv.commandEncoderCopyTextureToBuffer(encPtr, drv.addrOf(srcBuf), drv.addrOf(dstBuf), drv.addrOf(extBuf));
					},
					finish() {
						if (!encPtr) throw new Error("wgpu-native: command encoder already finished");
						const cmdBuf = drv.commandEncoderFinish(encPtr, 0n);
						drv.commandEncoderRelease(encPtr);
						encPtr = 0n;
						return {
							_kind: "cmdbuf",
							_ptr: cmdBuf
						};
					}
				};
			},
			_readBufferSync(buffer, dst, byteLength) {
				return drv.readBufferSync(devPtr, buffer._ptr, dst, byteLength);
			},
			destroy: destroyAll
		},
		destroy: destroyAll
	};
}
/**
* Open a synchronous native Headless WebGPU `GPUDevice` via `wgpu-native` (`libwgpu_native.so`/`.dylib`/`.dll`)
* using Bun's built-in `bun:ffi` or Node.js's prebuilt `koffi` C FFI.
* Returns `null` cleanly if `libwgpu_native` or the FFI driver is unavailable.
*/
async function openWgpuNativeFfi(options = {}) {
	const libPath = await resolveWgpuLibPath(options.libPath);
	if (!libPath) return null;
	await ensureHeadlessVulkanIcd();
	const wantRuntime = options.runtime ?? "auto";
	const useBun = wantRuntime === "bun" || wantRuntime === "auto" && isBunRuntime();
	let drv = null;
	try {
		drv = useBun ? await openBunFfiDriver(libPath) : await openKoffiDriver(libPath, options.koffiModule);
	} catch {
		return null;
	}
	if (!drv) return null;
	const instance = drv.createInstance();
	if (!instance) return null;
	const powerPref = options.powerPreference === "low-power" ? WGPUPowerPreference_LowPower : WGPUPowerPreference_HighPerformance;
	const adapter = drv.requestAdapter(instance, powerPref);
	if (!adapter) {
		drv.instanceRelease(instance);
		return null;
	}
	const devPtr = drv.requestDevice(adapter);
	if (!devPtr) {
		drv.adapterRelease(adapter);
		drv.instanceRelease(instance);
		return null;
	}
	const queuePtr = drv.deviceGetQueue(devPtr);
	const { device, destroy } = createWgpuDeviceWrapper(drv, instance, adapter, devPtr, queuePtr);
	return {
		backend: drv.backend,
		device,
		format: "rgba8unorm",
		supportsSyncReadback: true,
		destroy
	};
}
/**
* Open a native Headless WebGPU `GPUDevice` via Google Dawn's prebuilt N-API `'webgpu'` package
* (works identically in both Node.js and Bun!).
* Returns `null` cleanly if `'webgpu'` is not installed or no Vulkan/Metal/D3D12 adapter is available.
*/
async function openDawnWebGpu(options = {}) {
	const dawn = await tryLoadExternalModule("webgpu", options.dawnModule);
	if (!dawn || typeof dawn.create !== "function") return null;
	try {
		const gpu = dawn.create([...options.dawnFlags ?? []]);
		const adapter = await gpu.requestAdapter({ powerPreference: options.powerPreference ?? "high-performance" });
		if (!adapter) return null;
		const device = await adapter.requestDevice();
		device.__holtDawnOwner = [gpu, adapter];
		return {
			backend: "dawn",
			device,
			format: "rgba8unorm",
			supportsSyncReadback: false,
			destroy: () => {
				try {
					device.destroy?.();
				} catch {}
				device.__holtDawnOwner = null;
			}
		};
	} catch {
		return null;
	}
}
/**
* Acquire an isomorphic Headless WebGPU device across Bun (`bun:ffi` + `wgpu-native` or Dawn `webgpu`),
* Node.js (`koffi` + `wgpu-native` or Dawn `webgpu`), and Deno / Browser (`navigator.gpu`).
* Never throws when native drivers are absent — returns `null` so callers can cleanly fall back to Canvas2D.
*/
async function requestHeadlessWebGpu(options = {}) {
	const backend = options.backend ?? "auto";
	if (backend === "ffi" || backend === "auto") {
		const ffiHandle = await openWgpuNativeFfi(options);
		if (ffiHandle) return ffiHandle;
		if (backend === "ffi") return null;
	}
	if (backend === "dawn" || backend === "auto") {
		const dawnHandle = await openDawnWebGpu(options);
		if (dawnHandle) return dawnHandle;
		if (backend === "dawn") return null;
	}
	if (backend === "navigator" || backend === "auto") {
		const nav = typeof navigator !== "undefined" ? navigator : null;
		if (nav?.gpu && typeof nav.gpu.requestAdapter === "function") try {
			const adapter = await nav.gpu.requestAdapter({ powerPreference: options.powerPreference ?? "high-performance" });
			if (!adapter) return null;
			const device = await adapter.requestDevice();
			return {
				backend: "navigator",
				device,
				format: "rgba8unorm",
				supportsSyncReadback: false,
				destroy: () => {
					try {
						device.destroy?.();
					} catch {}
				}
			};
		} catch {
			return null;
		}
	}
	return null;
}
// src/renderer-webgpu.ts
const GPUShaderStage_VERTEX = 1;
const GPUShaderStage_FRAGMENT = 2;
const GPUMapMode_READ = 1;
/**
* Asynchronously acquire a browser `GPUDevice` + configured `GPUCanvasContext` ready to pass directly into
* `new Game({ type: WEBGPU, gpuDevice: gpu.device, gpuContext: gpu.context, gpuFormat: gpu.format })`.
* Returns `null` cleanly when WebGPU is unsupported on the current browser/OS.
*/
async function requestWebGpuDevice(canvas, options = {}) {
	const nav = typeof navigator !== "undefined" ? navigator : null;
	if (!nav?.gpu || typeof nav.gpu.requestAdapter !== "function") return null;
	try {
		const adapter = await nav.gpu.requestAdapter({ powerPreference: options.powerPreference ?? "high-performance" });
		if (!adapter) return null;
		const device = await adapter.requestDevice();
		const ctx = canvas.getContext("webgpu");
		if (!ctx) return null;
		const format = typeof nav.gpu.getPreferredCanvasFormat === "function" ? nav.gpu.getPreferredCanvasFormat() : "bgra8unorm";
		ctx.configure({
			device,
			format,
			alphaMode: options.transparent ? "premultiplied" : "opaque"
		});
		return {
			device,
			context: ctx,
			format
		};
	} catch {
		return null;
	}
}
const UNPREMUL_RECIP_LUT = /* @__PURE__ */ (() => {
	const lut = /* @__PURE__ */ new Uint32Array(256);
	for (let a = 1; a < 256; a++) lut[a] = Math.round(0xff0000 / a);
	return lut;
})();
/**
* Convert premultiplied-alpha `RGBA8888` pixels (`rgb = straight * a / 255`) into W3C straight-alpha `RGBA8888`
* in place using a 16.16 fixed-point reciprocal LUT, preventing `alpha^2` dark-halo fringing when exporting
* transparent WebGPU / WebGL2 frames to PNG, `yuva420p` WebM, or `ffmpeg` `overlay` pipelines.
*/
function unpremultiplyRgbaInPlace(rgba) {
	const len = rgba.length & -4;
	for (let i = 0; i < len; i += 4) {
		const a = rgba[i + 3];
		if (a === 255) continue;
		if (a === 0) {
			rgba[i] = 0;
			rgba[i + 1] = 0;
			rgba[i + 2] = 0;
			continue;
		}
		const inv = UNPREMUL_RECIP_LUT[a];
		const r = rgba[i] * inv + 32768 >>> 16;
		const g = rgba[i + 1] * inv + 32768 >>> 16;
		const b = rgba[i + 2] * inv + 32768 >>> 16;
		rgba[i] = r > 255 ? 255 : r;
		rgba[i + 1] = g > 255 ? 255 : g;
		rgba[i + 2] = b > 255 ? 255 : b;
	}
	return rgba;
}
const INITIAL_VERTS = 65536;
const INITIAL_INDICES = 98304;
const VERT_FLOATS = 6;
const VERT_STRIDE = 24;
const INITIAL_SDF_PANELS = 16384;
const SDF_FLOATS = 16;
const SDF_STRIDE = 64;
const WGSL_BATCH_SRC = `
struct Globals {
  resolution: vec2<f32>,
  _pad: vec2<f32>,
};
@group(0) @binding(0) var<uniform> uGlobals: Globals;
@group(0) @binding(1) var uSampler: sampler;
@group(0) @binding(2) var uTex: texture_2d<f32>;

struct VsIn {
  @location(0) pos: vec2<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) color: u32,
  @location(3) mode: f32,
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
  @location(2) mode: f32,
};

fn unpackAbgr(c: u32) -> vec4<f32> {
  return vec4<f32>(
    f32(c & 255u) / 255.0,
    f32((c >> 8u) & 255u) / 255.0,
    f32((c >> 16u) & 255u) / 255.0,
    f32((c >> 24u) & 255u) / 255.0,
  );
}

@vertex
fn vsMain(in: VsIn) -> VsOut {
  var out: VsOut;
  let clip = (in.pos / uGlobals.resolution) * 2.0 - 1.0;
  out.pos = vec4<f32>(clip.x, -clip.y, 0.0, 1.0);
  out.uv = in.uv;
  out.color = unpackAbgr(in.color);
  out.mode = in.mode;
  return out;
}

@fragment
fn fsMain(in: VsOut) -> @location(0) vec4<f32> {
  let tex = textureSample(uTex, uSampler, in.uv);
  if (in.mode > 1.5) {
    return vec4<f32>(in.color.rgb * in.color.a, in.color.a);
  }
  if (in.mode > 0.5) {
    let a = tex.a * in.color.a;
    return vec4<f32>(in.color.rgb * a, a);
  }
  return vec4<f32>(tex.rgb * in.color.rgb * in.color.a, tex.a * in.color.a);
}
`;
const WGSL_SDF_SRC = `
struct Globals {
  resolution: vec2<f32>,
  _pad: vec2<f32>,
};
@group(0) @binding(0) var<uniform> uGlobals: Globals;

struct SdfIn {
  @location(0) corner: vec2<f32>,
  @location(1) mat: vec4<f32>,
  @location(2) transSize: vec4<f32>,
  @location(3) radii: vec4<f32>,
  @location(4) style: vec4<f32>, // borderW, pixelStep, fillAbgrBits, borderAbgrBits
};

struct SdfOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) localPos: vec2<f32>,
  @location(1) halfSize: vec2<f32>,
  @location(2) radii: vec4<f32>,
  @location(3) borderW: f32,
  @location(4) pixelStep: f32,
  @location(5) fillCol: vec4<f32>,
  @location(6) borderCol: vec4<f32>,
};

fn unpackAbgrBits(bits: f32) -> vec4<f32> {
  let c = bitcast<u32>(bits);
  return vec4<f32>(
    f32(c & 255u) / 255.0,
    f32((c >> 8u) & 255u) / 255.0,
    f32((c >> 16u) & 255u) / 255.0,
    f32((c >> 24u) & 255u) / 255.0,
  );
}

@vertex
fn vsSdf(in: SdfIn) -> SdfOut {
  var out: SdfOut;
  let w = in.transSize.z;
  let h = in.transSize.w;
  let lx = in.corner.x * w;
  let ly = in.corner.y * h;
  let sx = in.mat.x * lx + in.mat.z * ly + in.transSize.x;
  let sy = in.mat.y * lx + in.mat.w * ly + in.transSize.y;
  let clip = (vec2<f32>(sx, sy) / uGlobals.resolution) * 2.0 - 1.0;
  out.pos = vec4<f32>(clip.x, -clip.y, 0.0, 1.0);
  out.halfSize = vec2<f32>(w * 0.5, h * 0.5);
  out.localPos = vec2<f32>(lx, ly) - out.halfSize;
  out.radii = in.radii;
  out.borderW = in.style.x;
  out.pixelStep = in.style.y;
  out.fillCol = unpackAbgrBits(in.style.z);
  out.borderCol = unpackAbgrBits(in.style.w);
  return out;
}

fn sdRoundBox(p: vec2<f32>, b: vec2<f32>, r: vec4<f32>) -> f32 {
  var rx: f32;
  if (p.x > 0.0) {
    rx = select(r.y, r.z, p.y > 0.0); // tr (y<0), br (y>0)
  } else {
    rx = select(r.x, r.w, p.y > 0.0); // tl (y<0), bl (y>0)
  }
  let q = abs(p) - b + vec2<f32>(rx, rx);
  return min(max(q.x, q.y), 0.0) + length(max(q, vec2<f32>(0.0, 0.0))) - rx;
}

@fragment
fn fsSdf(in: SdfOut) -> @location(0) vec4<f32> {
  var p = in.localPos;
  let stepPx = in.pixelStep;
  if (stepPx >= 1.0) {
    p = (floor((p + in.halfSize) / stepPx) + 0.5) * stepPx - in.halfSize;
  }
  let d = sdRoundBox(p, in.halfSize, in.radii);
  let aa = select(0.75, 0.02, stepPx >= 1.0);
  let outerMask = 1.0 - smoothstep(-aa, aa, d);
  if (outerMask <= 0.001) {
    discard;
  }
  if (in.borderW > 0.0 && in.borderCol.a > 0.0) {
    let innerMask = 1.0 - smoothstep(-aa, aa, d + in.borderW);
    let bFactor = clamp(outerMask - innerMask, 0.0, 1.0);
    let fCol = vec4<f32>(in.fillCol.rgb * in.fillCol.a, in.fillCol.a) * innerMask;
    let bCol = vec4<f32>(in.borderCol.rgb * in.borderCol.a, in.borderCol.a) * bFactor;
    return fCol + bCol;
  }
  let a = in.fillCol.a * outerMask;
  return vec4<f32>(in.fillCol.rgb * a, a);
}
`;
function blendTargetState(format, mode) {
	if (mode === BlendModes.ADD) return {
		format,
		blend: {
			color: {
				srcFactor: "one",
				dstFactor: "one",
				operation: "add"
			},
			alpha: {
				srcFactor: "one",
				dstFactor: "one",
				operation: "add"
			}
		}
	};
	if (mode === BlendModes.MULTIPLY) return {
		format,
		blend: {
			color: {
				srcFactor: "dst",
				dstFactor: "one-minus-src-alpha",
				operation: "add"
			},
			alpha: {
				srcFactor: "one",
				dstFactor: "one-minus-src-alpha",
				operation: "add"
			}
		}
	};
	if (mode === BlendModes.SCREEN) return {
		format,
		blend: {
			color: {
				srcFactor: "one",
				dstFactor: "one-minus-src",
				operation: "add"
			},
			alpha: {
				srcFactor: "one",
				dstFactor: "one-minus-src-alpha",
				operation: "add"
			}
		}
	};
	return {
		format,
		blend: {
			color: {
				srcFactor: "one",
				dstFactor: "one-minus-src-alpha",
				operation: "add"
			},
			alpha: {
				srcFactor: "one",
				dstFactor: "one-minus-src-alpha",
				operation: "add"
			}
		}
	};
}
function multiplyMat(parent, x, y, sx, sy, rot, out, skewX = 0, skewY = 0) {
	let la, lb, lc, ld;
	if (skewX === 0 && skewY === 0) {
		if (rot === 0) {
			la = sx;
			lb = 0;
			lc = 0;
			ld = sy;
		} else {
			const cs = Math.cos(rot), sn = Math.sin(rot);
			la = cs * sx;
			lb = sn * sx;
			lc = -sn * sy;
			ld = cs * sy;
		}
	} else {
		la = Math.cos(rot + skewY) * sx;
		lb = Math.sin(rot + skewY) * sx;
		lc = -Math.sin(rot - skewX) * sy;
		ld = Math.cos(rot - skewX) * sy;
	}
	out.a = parent.a * la + parent.c * lb;
	out.b = parent.b * la + parent.d * lb;
	out.c = parent.a * lc + parent.c * ld;
	out.d = parent.b * lc + parent.d * ld;
	out.tx = parent.a * x + parent.c * y + parent.tx;
	out.ty = parent.b * x + parent.d * y + parent.ty;
	return out;
}
var RendererWebGpu = class extends EventEmitter {
	type = 3;
	isWebGL2 = false;
	isWebGPU = true;
	gl = null;
	contextLost = false;
	maxTextures = 16;
	canvas;
	device;
	gpuContext;
	format;
	transparent;
	width;
	height;
	lastPassTransparent = false;
	offscreenTex = null;
	offscreenView = null;
	offscreenW = 0;
	offscreenH = 0;
	readbackBuf = null;
	readbackCap = 0;
	readbackBytesPerRow = 0;
	uploadStaging = /* @__PURE__ */ new Uint8Array(0);
	uploadScratchCanvas = null;
	uploadScratchCtx = null;
	globalsBuf;
	vbo;
	ibo;
	sdfCornerVbo;
	sdfInstVbo;
	sdfQuadIbo;
	samplerLinear;
	samplerNearest;
	samplerLinearRepeat;
	samplerNearestRepeat;
	batchBgl;
	sdfBgl;
	sdfBindGroup;
	batchMod;
	batchLayout;
	sdfMod;
	sdfLayout;
	batchPipelines = /* @__PURE__ */ new Map();
	sdfPipelines = /* @__PURE__ */ new Map();
	texCache = /* @__PURE__ */ new WeakMap();
	dummyEntry;
	vertCap = INITIAL_VERTS;
	indexCap = INITIAL_INDICES;
	vertRaw = new ArrayBuffer(INITIAL_VERTS * VERT_STRIDE);
	f32 = new Float32Array(this.vertRaw);
	u32 = new Uint32Array(this.vertRaw);
	indices = new Uint32Array(INITIAL_INDICES);
	sdfCap = INITIAL_SDF_PANELS;
	sdfRaw = new ArrayBuffer(INITIAL_SDF_PANELS * SDF_STRIDE);
	sdfF32 = new Float32Array(this.sdfRaw);
	sdfU32 = new Uint32Array(this.sdfRaw);
	vertCount = 0;
	indexCount = 0;
	cmdStartIndex = 0;
	sdfCount = 0;
	sdfCmdStart = 0;
	curTargetW = 1;
	curTargetH = 1;
	curBlend = BlendModes.NORMAL;
	curBindGroup = null;
	cmds = [];
	scissorStack = [];
	matPool = [];
	sfMat = createMatrix2D();
	maskWorldMat = createMatrix2D();
	lastStats = {
		drawCalls: 0,
		flushes: 0,
		quads: 0,
		tris: 0,
		culled: 0,
		texBinds: 0,
		batchMaxUnits: 1,
		sdfPanels: 0,
		sdfDraws: 0,
		msdfIcons: 0,
		msdfDraws: 0,
		pixelAaIcons: 0,
		pixelAaDraws: 0
	};
	constructor(canvas, width, height, opts) {
		super();
		this.canvas = canvas;
		this.width = Math.max(1, Math.round(width));
		this.height = Math.max(1, Math.round(height));
		this.device = opts.device;
		const ctx = opts.context !== void 0 ? opts.context : canvas?.getContext?.("webgpu") ?? null;
		const format = opts.format ?? (ctx ? "bgra8unorm" : "rgba8unorm");
		this.format = format;
		this.transparent = Boolean(opts.transparent);
		this.lastPassTransparent = this.transparent;
		this.gpuContext = ctx;
		if (ctx) ctx.configure({
			device: this.device,
			format,
			alphaMode: opts.transparent ? "premultiplied" : "opaque"
		});
		for (let i = 0; i < 32; i++) this.matPool.push(createMatrix2D());
		const dev = this.device;
		this.globalsBuf = dev.createBuffer({
			size: 16,
			usage: 72
		});
		this.vbo = dev.createBuffer({
			size: this.vertRaw.byteLength,
			usage: 40
		});
		this.ibo = dev.createBuffer({
			size: this.indices.byteLength,
			usage: 24
		});
		this.sdfCornerVbo = dev.createBuffer({
			size: 32,
			usage: 40
		});
		dev.queue.writeBuffer(this.sdfCornerVbo, 0, new Float32Array([
			0,
			0,
			1,
			0,
			1,
			1,
			0,
			1
		]));
		this.sdfQuadIbo = dev.createBuffer({
			size: 16,
			usage: 24
		});
		dev.queue.writeBuffer(this.sdfQuadIbo, 0, new Uint16Array([
			0,
			1,
			2,
			0,
			2,
			3,
			0,
			0
		]));
		this.sdfInstVbo = dev.createBuffer({
			size: this.sdfRaw.byteLength,
			usage: 40
		});
		this.samplerLinear = dev.createSampler({
			magFilter: "linear",
			minFilter: "linear"
		});
		this.samplerNearest = dev.createSampler({
			magFilter: "nearest",
			minFilter: "nearest"
		});
		this.samplerLinearRepeat = dev.createSampler({
			magFilter: "linear",
			minFilter: "linear",
			addressModeU: "repeat",
			addressModeV: "repeat"
		});
		this.samplerNearestRepeat = dev.createSampler({
			magFilter: "nearest",
			minFilter: "nearest",
			addressModeU: "repeat",
			addressModeV: "repeat"
		});
		this.batchBgl = dev.createBindGroupLayout({ entries: [
			{
				binding: 0,
				visibility: GPUShaderStage_VERTEX,
				buffer: { type: "uniform" }
			},
			{
				binding: 1,
				visibility: GPUShaderStage_FRAGMENT,
				sampler: { type: "filtering" }
			},
			{
				binding: 2,
				visibility: GPUShaderStage_FRAGMENT,
				texture: { sampleType: "float" }
			}
		] });
		this.sdfBgl = dev.createBindGroupLayout({ entries: [{
			binding: 0,
			visibility: GPUShaderStage_VERTEX,
			buffer: { type: "uniform" }
		}] });
		this.sdfBindGroup = dev.createBindGroup({
			layout: this.sdfBgl,
			entries: [{
				binding: 0,
				resource: { buffer: this.globalsBuf }
			}]
		});
		this.batchMod = dev.createShaderModule({ code: WGSL_BATCH_SRC });
		this.batchLayout = dev.createPipelineLayout({ bindGroupLayouts: [this.batchBgl] });
		this.sdfMod = dev.createShaderModule({ code: WGSL_SDF_SRC });
		this.sdfLayout = dev.createPipelineLayout({ bindGroupLayouts: [this.sdfBgl] });
		for (const mode of [
			BlendModes.NORMAL,
			BlendModes.ADD,
			BlendModes.MULTIPLY,
			BlendModes.SCREEN
		]) {
			this.getBatchPipeline(format, mode);
			this.getSdfPipeline(format, mode);
		}
		const dummyTex = dev.createTexture({
			size: [
				1,
				1,
				1
			],
			format: "rgba8unorm",
			usage: 6
		});
		if (typeof dev.queue.writeTexture === "function") dev.queue.writeTexture({ texture: dummyTex }, new Uint8Array([
			255,
			255,
			255,
			255
		]), {
			offset: 0,
			bytesPerRow: 4,
			rowsPerImage: 1
		}, [
			1,
			1,
			1
		]);
		const dummyView = dummyTex.createView();
		this.dummyEntry = {
			tex: dummyTex,
			view: dummyView,
			width: 1,
			height: 1,
			bindGroupLinear: this.makeBatchBindGroup(dummyView, this.samplerLinear),
			bindGroupNearest: this.makeBatchBindGroup(dummyView, this.samplerNearest)
		};
	}
	getBatchPipeline(targetFormat, mode) {
		const key = `${targetFormat}:${mode}`;
		let p = this.batchPipelines.get(key);
		if (p) return p;
		p = this.device.createRenderPipeline({
			layout: this.batchLayout,
			vertex: {
				module: this.batchMod,
				entryPoint: "vsMain",
				buffers: [{
					arrayStride: VERT_STRIDE,
					attributes: [
						{
							shaderLocation: 0,
							offset: 0,
							format: "float32x2"
						},
						{
							shaderLocation: 1,
							offset: 8,
							format: "float32x2"
						},
						{
							shaderLocation: 2,
							offset: 16,
							format: "uint32"
						},
						{
							shaderLocation: 3,
							offset: 20,
							format: "float32"
						}
					]
				}]
			},
			fragment: {
				module: this.batchMod,
				entryPoint: "fsMain",
				targets: [blendTargetState(targetFormat, mode)]
			},
			primitive: { topology: "triangle-list" }
		});
		this.batchPipelines.set(key, p);
		return p;
	}
	getSdfPipeline(targetFormat, mode) {
		const key = `${targetFormat}:${mode}`;
		let p = this.sdfPipelines.get(key);
		if (p) return p;
		p = this.device.createRenderPipeline({
			layout: this.sdfLayout,
			vertex: {
				module: this.sdfMod,
				entryPoint: "vsSdf",
				buffers: [{
					arrayStride: 8,
					stepMode: "vertex",
					attributes: [{
						shaderLocation: 0,
						offset: 0,
						format: "float32x2"
					}]
				}, {
					arrayStride: SDF_STRIDE,
					stepMode: "instance",
					attributes: [
						{
							shaderLocation: 1,
							offset: 0,
							format: "float32x4"
						},
						{
							shaderLocation: 2,
							offset: 16,
							format: "float32x4"
						},
						{
							shaderLocation: 3,
							offset: 32,
							format: "float32x4"
						},
						{
							shaderLocation: 4,
							offset: 48,
							format: "float32x4"
						}
					]
				}]
			},
			fragment: {
				module: this.sdfMod,
				entryPoint: "fsSdf",
				targets: [blendTargetState(targetFormat, mode)]
			},
			primitive: { topology: "triangle-list" }
		});
		this.sdfPipelines.set(key, p);
		return p;
	}
	ensureBatchCapacity(extraVerts, extraIndices) {
		if (this.vertCount + extraVerts > this.vertCap) {
			let nextCap = this.vertCap;
			while (nextCap < this.vertCount + extraVerts) nextCap *= 2;
			const nextRaw = new ArrayBuffer(nextCap * VERT_STRIDE);
			const nextF32 = new Float32Array(nextRaw);
			nextF32.set(this.f32.subarray(0, this.vertCount * VERT_FLOATS));
			this.vertCap = nextCap;
			this.vertRaw = nextRaw;
			this.f32 = nextF32;
			this.u32 = new Uint32Array(nextRaw);
			try {
				this.vbo?.destroy?.();
			} catch {}
			this.vbo = this.device.createBuffer({
				size: nextRaw.byteLength,
				usage: 40
			});
		}
		if (this.indexCount + extraIndices > this.indexCap) {
			let nextCap = this.indexCap;
			while (nextCap < this.indexCount + extraIndices) nextCap *= 2;
			const nextInd = new Uint32Array(nextCap);
			nextInd.set(this.indices.subarray(0, this.indexCount));
			this.indexCap = nextCap;
			this.indices = nextInd;
			try {
				this.ibo?.destroy?.();
			} catch {}
			this.ibo = this.device.createBuffer({
				size: nextInd.byteLength,
				usage: 24
			});
		}
	}
	ensureSdfCapacity(extraInstances) {
		if (this.sdfCount + extraInstances <= this.sdfCap) return;
		let nextCap = this.sdfCap;
		while (nextCap < this.sdfCount + extraInstances) nextCap *= 2;
		const nextRaw = new ArrayBuffer(nextCap * SDF_STRIDE);
		const nextF32 = new Float32Array(nextRaw);
		nextF32.set(this.sdfF32.subarray(0, this.sdfCount * SDF_FLOATS));
		this.sdfCap = nextCap;
		this.sdfRaw = nextRaw;
		this.sdfF32 = nextF32;
		this.sdfU32 = new Uint32Array(nextRaw);
		try {
			this.sdfInstVbo?.destroy?.();
		} catch {}
		this.sdfInstVbo = this.device.createBuffer({
			size: nextRaw.byteLength,
			usage: 40
		});
	}
	makeBatchBindGroup(view, sampler) {
		return this.device.createBindGroup({
			layout: this.batchBgl,
			entries: [
				{
					binding: 0,
					resource: { buffer: this.globalsBuf }
				},
				{
					binding: 1,
					resource: sampler
				},
				{
					binding: 2,
					resource: view
				}
			]
		});
	}
	stats() {
		return { ...this.lastStats };
	}
	resize(width, height) {
		const w = Math.max(1, Math.round(width));
		const h = Math.max(1, Math.round(height));
		this.width = w;
		this.height = h;
		if (this.canvas) {
			this.canvas.width = w;
			this.canvas.height = h;
		}
	}
	ensureOffscreenTarget() {
		if (this.offscreenTex && this.offscreenW === this.width && this.offscreenH === this.height) return this.offscreenView;
		try {
			this.offscreenTex?.destroy?.();
		} catch {}
		this.offscreenW = this.width;
		this.offscreenH = this.height;
		this.offscreenTex = this.device.createTexture({
			size: [
				this.width,
				this.height,
				1
			],
			format: this.format,
			usage: 21
		});
		this.offscreenView = this.offscreenTex.createView();
		return this.offscreenView;
	}
	extractAndUploadTexture(tex, image, w, h, premultiply = true) {
		if (this.gpuContext !== null && typeof this.device.queue.copyExternalImageToTexture === "function") try {
			this.device.queue.copyExternalImageToTexture({ source: image }, {
				texture: tex,
				premultipliedAlpha: premultiply
			}, [w, h]);
			return;
		} catch {}
		if (typeof this.device.queue.writeTexture !== "function") {
			if (typeof this.device.queue.copyExternalImageToTexture === "function") this.device.queue.copyExternalImageToTexture({ source: image }, {
				texture: tex,
				premultipliedAlpha: premultiply
			}, [w, h]);
			return;
		}
		let rawPixels = null;
		if (image.data && (image.data instanceof Uint8Array || image.data instanceof Uint8ClampedArray)) rawPixels = image.data;
		else if (typeof image.getContext === "function") {
			const c2d = image.getContext("2d");
			if (c2d && typeof c2d.getImageData === "function") rawPixels = c2d.getImageData(0, 0, w, h).data;
		}
		if (!rawPixels) {
			const doc = this.canvas?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
			if (doc) {
				if (!this.uploadScratchCanvas) {
					this.uploadScratchCanvas = doc.createElement("canvas");
					this.uploadScratchCtx = this.uploadScratchCanvas.getContext("2d");
				}
				if (this.uploadScratchCanvas && this.uploadScratchCtx) {
					if (this.uploadScratchCanvas.width < w || this.uploadScratchCanvas.height < h) {
						this.uploadScratchCanvas.width = Math.max(this.uploadScratchCanvas.width, w);
						this.uploadScratchCanvas.height = Math.max(this.uploadScratchCanvas.height, h);
					}
					this.uploadScratchCtx.clearRect(0, 0, w, h);
					this.uploadScratchCtx.drawImage(image, 0, 0, w, h);
					rawPixels = this.uploadScratchCtx.getImageData(0, 0, w, h).data;
				}
			}
		}
		if (!rawPixels) return;
		const rowBytes = w * 4;
		const alignedRow = rowBytes + 255 & -256;
		const totalBytes = alignedRow * h;
		if (this.uploadStaging.byteLength < totalBytes) this.uploadStaging = new Uint8Array(totalBytes);
		const dst = this.uploadStaging;
		for (let y = 0; y < h; y++) {
			const srcRowOff = y * rowBytes;
			const dstRowOff = y * alignedRow;
			if (premultiply) for (let x = 0; x < rowBytes; x += 4) {
				const s = srcRowOff + x;
				const d = dstRowOff + x;
				const a = rawPixels[s + 3];
				if (a === 255) {
					dst[d] = rawPixels[s];
					dst[d + 1] = rawPixels[s + 1];
					dst[d + 2] = rawPixels[s + 2];
					dst[d + 3] = 255;
				} else if (a === 0) {
					dst[d] = 0;
					dst[d + 1] = 0;
					dst[d + 2] = 0;
					dst[d + 3] = 0;
				} else {
					dst[d] = (rawPixels[s] * a + 127) / 255 | 0;
					dst[d + 1] = (rawPixels[s + 1] * a + 127) / 255 | 0;
					dst[d + 2] = (rawPixels[s + 2] * a + 127) / 255 | 0;
					dst[d + 3] = a;
				}
			}
			else dst.set(rawPixels.subarray(srcRowOff, srcRowOff + rowBytes), dstRowOff);
		}
		this.device.queue.writeTexture({ texture: tex }, dst.subarray(0, totalBytes), {
			offset: 0,
			bytesPerRow: alignedRow,
			rowsPerImage: h
		}, [
			w,
			h,
			1
		]);
	}
	ensureGpuTexture(keyObj, image, w, h, nearest, dirty, premultiply = true, isRenderTarget = false) {
		if (w <= 0 || h <= 0 || !image && !isRenderTarget) return null;
		let entry = this.texCache.get(keyObj);
		if (!entry || entry.width !== w || entry.height !== h) {
			try {
				entry?.tex?.destroy?.();
			} catch {}
			const tex = this.device.createTexture({
				size: [
					w,
					h,
					1
				],
				format: "rgba8unorm",
				usage: 23
			});
			const view = tex.createView();
			entry = {
				tex,
				view,
				width: w,
				height: h,
				bindGroupLinear: this.makeBatchBindGroup(view, this.samplerLinear),
				bindGroupNearest: this.makeBatchBindGroup(view, this.samplerNearest)
			};
			this.texCache.set(keyObj, entry);
			dirty = !isRenderTarget;
		}
		if (dirty && entry && !isRenderTarget) this.extractAndUploadTexture(entry.tex, image, w, h, premultiply);
		return nearest ? entry.bindGroupNearest : entry.bindGroupLinear;
	}
	ensureSourceBindGroup(src, repeat = false) {
		const nearest = src.filterMode === FilterMode.NEAREST;
		const bg = this.ensureGpuTexture(src, src.image, src.width, src.height, nearest, src.dirty, src.premultiplyAlpha, src.isRenderTarget);
		src.dirty = false;
		if (!repeat || !bg) return bg;
		const entry = this.texCache.get(src);
		if (!entry) return bg;
		if (nearest) {
			if (!entry.bindGroupNearestRepeat) entry.bindGroupNearestRepeat = this.makeBatchBindGroup(entry.view, this.samplerNearestRepeat);
			return entry.bindGroupNearestRepeat;
		}
		if (!entry.bindGroupLinearRepeat) entry.bindGroupLinearRepeat = this.makeBatchBindGroup(entry.view, this.samplerLinearRepeat);
		return entry.bindGroupLinearRepeat;
	}
	currentScissor() {
		return this.scissorStack.length > 0 ? { ...this.scissorStack[this.scissorStack.length - 1] } : null;
	}
	flushPendingBatch() {
		const count = this.indexCount - this.cmdStartIndex;
		if (count <= 0) return;
		this.cmds.push({
			kind: "batch",
			blend: this.curBlend,
			bindGroup: this.curBindGroup ?? this.dummyEntry.bindGroupLinear,
			firstIndex: this.cmdStartIndex,
			indexCount: count,
			scissor: this.currentScissor()
		});
		this.cmdStartIndex = this.indexCount;
	}
	flushPendingSdf() {
		const count = this.sdfCount - this.sdfCmdStart;
		if (count <= 0) return;
		this.cmds.push({
			kind: "sdf",
			blend: this.curBlend,
			firstInstance: this.sdfCmdStart,
			instanceCount: count,
			scissor: this.currentScissor()
		});
		this.sdfCmdStart = this.sdfCount;
	}
	flushAllPending() {
		this.flushPendingBatch();
		this.flushPendingSdf();
	}
	bindBatch(blend, bindGroup) {
		if (this.sdfCount > this.sdfCmdStart) this.flushPendingSdf();
		if (this.curBlend !== blend || this.curBindGroup !== bindGroup && this.indexCount > this.cmdStartIndex) this.flushPendingBatch();
		this.curBlend = blend;
		this.curBindGroup = bindGroup;
	}
	pushQuad(m, x0, y0, x1, y1, u0, v0, u1, v1, abgr, mode, blend, bindGroup) {
		const a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;
		const sx0 = a * x0 + c * y0 + tx, sy0 = b * x0 + d * y0 + ty;
		const sx1 = a * x1 + c * y0 + tx, sy1 = b * x1 + d * y0 + ty;
		const sx2 = a * x1 + c * y1 + tx, sy2 = b * x1 + d * y1 + ty;
		const sx3 = a * x0 + c * y1 + tx, sy3 = b * x0 + d * y1 + ty;
		const tw = this.curTargetW, th = this.curTargetH;
		if (sx0 < 0 && sx1 < 0 && sx2 < 0 && sx3 < 0 || sx0 > tw && sx1 > tw && sx2 > tw && sx3 > tw || sy0 < 0 && sy1 < 0 && sy2 < 0 && sy3 < 0 || sy0 > th && sy1 > th && sy2 > th && sy3 > th) {
			this.lastStats.culled++;
			return;
		}
		this.ensureBatchCapacity(4, 6);
		this.bindBatch(blend, bindGroup);
		const bv = this.vertCount;
		let fi = bv * VERT_FLOATS;
		const f32 = this.f32;
		const u32 = this.u32;
		f32[fi] = sx0;
		f32[fi + 1] = sy0;
		f32[fi + 2] = u0;
		f32[fi + 3] = v0;
		u32[fi + 4] = abgr;
		f32[fi + 5] = mode;
		fi += VERT_FLOATS;
		f32[fi] = sx1;
		f32[fi + 1] = sy1;
		f32[fi + 2] = u1;
		f32[fi + 3] = v0;
		u32[fi + 4] = abgr;
		f32[fi + 5] = mode;
		fi += VERT_FLOATS;
		f32[fi] = sx2;
		f32[fi + 1] = sy2;
		f32[fi + 2] = u1;
		f32[fi + 3] = v1;
		u32[fi + 4] = abgr;
		f32[fi + 5] = mode;
		fi += VERT_FLOATS;
		f32[fi] = sx3;
		f32[fi + 1] = sy3;
		f32[fi + 2] = u0;
		f32[fi + 3] = v1;
		u32[fi + 4] = abgr;
		f32[fi + 5] = mode;
		const ii = this.indexCount;
		const ind = this.indices;
		ind[ii] = bv;
		ind[ii + 1] = bv + 1;
		ind[ii + 2] = bv + 2;
		ind[ii + 3] = bv;
		ind[ii + 4] = bv + 2;
		ind[ii + 5] = bv + 3;
		this.vertCount = bv + 4;
		this.indexCount = ii + 6;
	}
	pushTri(m, x0, y0, x1, y1, x2, y2, abgr, blend) {
		const a = m.a, b = m.b, c = m.c, d = m.d, tx = m.tx, ty = m.ty;
		const sx0 = a * x0 + c * y0 + tx, sy0 = b * x0 + d * y0 + ty;
		const sx1 = a * x1 + c * y1 + tx, sy1 = b * x1 + d * y1 + ty;
		const sx2 = a * x2 + c * y2 + tx, sy2 = b * x2 + d * y2 + ty;
		const tw = this.curTargetW, th = this.curTargetH;
		if (sx0 < 0 && sx1 < 0 && sx2 < 0 || sx0 > tw && sx1 > tw && sx2 > tw || sy0 < 0 && sy1 < 0 && sy2 < 0 || sy0 > th && sy1 > th && sy2 > th) {
			this.lastStats.culled++;
			return;
		}
		this.ensureBatchCapacity(3, 3);
		this.bindBatch(blend, this.dummyEntry.bindGroupLinear);
		const bv = this.vertCount;
		let fi = bv * VERT_FLOATS;
		const f32 = this.f32;
		const u32 = this.u32;
		f32[fi] = sx0;
		f32[fi + 1] = sy0;
		f32[fi + 2] = 0;
		f32[fi + 3] = 0;
		u32[fi + 4] = abgr;
		f32[fi + 5] = 2;
		fi += VERT_FLOATS;
		f32[fi] = sx1;
		f32[fi + 1] = sy1;
		f32[fi + 2] = 0;
		f32[fi + 3] = 0;
		u32[fi + 4] = abgr;
		f32[fi + 5] = 2;
		fi += VERT_FLOATS;
		f32[fi] = sx2;
		f32[fi + 1] = sy2;
		f32[fi + 2] = 0;
		f32[fi + 3] = 0;
		u32[fi + 4] = abgr;
		f32[fi + 5] = 2;
		const ii = this.indexCount;
		this.indices[ii] = bv;
		this.indices[ii + 1] = bv + 1;
		this.indices[ii + 2] = bv + 2;
		this.vertCount = bv + 3;
		this.indexCount = ii + 3;
	}
	pushSdfInstance(m, rx, ry, w, h, rTL, rTR, rBR, rBL, borderW, pixelStep, fillAbgr, borderAbgr, blend) {
		if (w <= 0 || h <= 0) return;
		const tx = m.a * rx + m.c * ry + m.tx;
		const ty = m.b * rx + m.d * ry + m.ty;
		const sx1 = tx + m.a * w, sy1 = ty + m.b * w;
		const sx2 = sx1 + m.c * h, sy2 = sy1 + m.d * h;
		const sx3 = tx + m.c * h, sy3 = ty + m.d * h;
		const tw = this.curTargetW, th = this.curTargetH;
		if (tx < 0 && sx1 < 0 && sx2 < 0 && sx3 < 0 || tx > tw && sx1 > tw && sx2 > tw && sx3 > tw || ty < 0 && sy1 < 0 && sy2 < 0 && sy3 < 0 || ty > th && sy1 > th && sy2 > th && sy3 > th) {
			this.lastStats.culled++;
			return;
		}
		this.ensureSdfCapacity(1);
		if (this.indexCount > this.cmdStartIndex) this.flushPendingBatch();
		if (this.curBlend !== blend && this.sdfCount > this.sdfCmdStart) this.flushPendingSdf();
		this.curBlend = blend;
		const maxR = Math.min(w, h) * .5;
		const base = this.sdfCount * SDF_FLOATS;
		const f = this.sdfF32;
		const u = this.sdfU32;
		f[base] = m.a;
		f[base + 1] = m.b;
		f[base + 2] = m.c;
		f[base + 3] = m.d;
		f[base + 4] = tx;
		f[base + 5] = ty;
		f[base + 6] = w;
		f[base + 7] = h;
		f[base + 8] = Math.max(0, Math.min(maxR, rTL));
		f[base + 9] = Math.max(0, Math.min(maxR, rTR));
		f[base + 10] = Math.max(0, Math.min(maxR, rBR));
		f[base + 11] = Math.max(0, Math.min(maxR, rBL));
		f[base + 12] = Math.max(0, Math.min(maxR, borderW));
		f[base + 13] = pixelStep;
		u[base + 14] = fillAbgr;
		u[base + 15] = borderAbgr;
		this.sdfCount++;
	}
	renderPanel(panel, m, alpha) {
		const w = panel.width;
		const h = panel.height;
		if (w <= 0 || h <= 0) return;
		this.pushSdfInstance(m, -panel.displayOriginX, -panel.displayOriginY, w, h, panel.radiusTL, panel.radiusTR, panel.radiusBR, panel.radiusBL, panel.borderWidth, panel.pixelStep, packColorAbgr(panel.fillColor, panel.fillAlpha * alpha), packColorAbgr(panel.borderColor, panel.borderAlpha * alpha), panel.blendMode);
	}
	renderGraphics(g, m, alpha) {
		const ops = g.ops;
		const nums = g.nums;
		let ni = 0;
		let fillRgb = WHITE_RGB, fillA = 1;
		let lineW = 1, lineRgb = WHITE_RGB, lineA = 1;
		const stateStack = [];
		let px = [];
		let py = [];
		const lineSeg = (x0, y0, x1, y1, abgr) => {
			const dx = x1 - x0, dy = y1 - y0;
			const len = Math.hypot(dx, dy);
			if (len < 1e-5) return;
			const nx = -dy / len * lineW * .5;
			const ny = dx / len * lineW * .5;
			this.pushTri(m, x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, abgr, g.blendMode);
			this.pushTri(m, x0 + nx, y0 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny, abgr, g.blendMode);
		};
		for (let oi = 0; oi < g.opLen; oi++) {
			const op = ops[oi];
			switch (op) {
				case 22:
					stateStack.push(fillRgb, fillA, lineW, lineRgb, lineA);
					break;
				case 23:
					if (stateStack.length >= 5) {
						lineA = stateStack.pop();
						lineRgb = stateStack.pop();
						lineW = stateStack.pop();
						fillA = stateStack.pop();
						fillRgb = stateStack.pop();
					}
					break;
				case 1:
					fillRgb = nums[ni++];
					fillA = nums[ni++];
					break;
				case 2:
					lineW = nums[ni++];
					lineRgb = nums[ni++];
					lineA = nums[ni++];
					break;
				case 3: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++];
					if (fillA * alpha > 0) this.pushQuad(m, x, y, x + w, y + h, 0, 0, 1, 1, packColorAbgr(fillRgb, fillA * alpha), 2, g.blendMode, this.dummyEntry.bindGroupLinear);
					break;
				}
				case 5: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++], r = nums[ni++];
					if (fillA * alpha > 0 && w > 0 && h > 0) this.pushSdfInstance(m, x, y, w, h, r, r, r, r, 0, 0, packColorAbgr(fillRgb, fillA * alpha), 0, g.blendMode);
					break;
				}
				case 4: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++];
					if (lineA * alpha > 0 && lineW > 0) {
						const abgr = packColorAbgr(lineRgb, lineA * alpha);
						lineSeg(x, y, x + w, y, abgr);
						lineSeg(x + w, y, x + w, y + h, abgr);
						lineSeg(x + w, y + h, x, y + h, abgr);
						lineSeg(x, y + h, x, y, abgr);
					}
					break;
				}
				case 6: {
					const x = nums[ni++], y = nums[ni++], w = nums[ni++], h = nums[ni++], r = nums[ni++];
					if (lineA * alpha > 0 && lineW > 0 && w > 0 && h > 0) {
						const hw = lineW * .5, rad = Math.max(0, r) + hw;
						this.pushSdfInstance(m, x - hw, y - hw, w + lineW, h + lineW, rad, rad, rad, rad, lineW, 0, 0, packColorAbgr(lineRgb, lineA * alpha), g.blendMode);
					}
					break;
				}
				case 7: {
					const cx = nums[ni++], cy = nums[ni++], r = nums[ni++];
					if (fillA * alpha > 0 && r > 0) this.pushSdfInstance(m, cx - r, cy - r, r * 2, r * 2, r, r, r, r, 0, 0, packColorAbgr(fillRgb, fillA * alpha), 0, g.blendMode);
					break;
				}
				case 9: {
					const cx = nums[ni++], cy = nums[ni++], w = nums[ni++], h = nums[ni++];
					const rx = w * .5, ry = h * .5;
					if (fillA * alpha > 0 && rx > 0 && ry > 0) {
						if (Math.abs(w - h) <= 1e-4) this.pushSdfInstance(m, cx - rx, cy - ry, w, h, rx, rx, rx, rx, 0, 0, packColorAbgr(fillRgb, fillA * alpha), 0, g.blendMode);
						else {
							const segs = Math.max(12, Math.min(48, Math.ceil(Math.max(rx, ry) * 1.4)));
							const abgr = packColorAbgr(fillRgb, fillA * alpha);
							for (let s = 0; s < segs; s++) {
								const a0 = s / segs * Math.PI * 2;
								const a1 = (s + 1) / segs * Math.PI * 2;
								this.pushTri(m, cx, cy, cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, abgr, g.blendMode);
							}
						}
					}
					break;
				}
				case 8: {
					const cx = nums[ni++], cy = nums[ni++], r = nums[ni++];
					if (lineA * alpha > 0 && lineW > 0 && r > 0) {
						const ro = r + lineW * .5;
						this.pushSdfInstance(m, cx - ro, cy - ro, ro * 2, ro * 2, ro, ro, ro, ro, lineW, 0, 0, packColorAbgr(lineRgb, lineA * alpha), g.blendMode);
					}
					break;
				}
				case 10: {
					const cx = nums[ni++], cy = nums[ni++], w = nums[ni++], h = nums[ni++];
					const rx = w * .5, ry = h * .5;
					if (lineA * alpha > 0 && lineW > 0 && rx > 0 && ry > 0) {
						if (Math.abs(w - h) <= 1e-4) {
							const ro = rx + lineW * .5;
							this.pushSdfInstance(m, cx - ro, cy - ro, ro * 2, ro * 2, ro, ro, ro, ro, lineW, 0, 0, packColorAbgr(lineRgb, lineA * alpha), g.blendMode);
						} else {
							const segs = Math.max(12, Math.min(48, Math.ceil(Math.max(rx, ry) * 1.4)));
							const abgr = packColorAbgr(lineRgb, lineA * alpha);
							for (let s = 0; s < segs; s++) {
								const a0 = s / segs * Math.PI * 2;
								const a1 = (s + 1) / segs * Math.PI * 2;
								lineSeg(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, abgr);
							}
						}
					}
					break;
				}
				case 11: {
					const x0 = nums[ni++], y0 = nums[ni++], x1 = nums[ni++], y1 = nums[ni++], x2 = nums[ni++], y2 = nums[ni++];
					if (fillA * alpha > 0) this.pushTri(m, x0, y0, x1, y1, x2, y2, packColorAbgr(fillRgb, fillA * alpha), g.blendMode);
					break;
				}
				case 12: {
					const x0 = nums[ni++], y0 = nums[ni++], x1 = nums[ni++], y1 = nums[ni++], x2 = nums[ni++], y2 = nums[ni++];
					if (lineA * alpha > 0 && lineW > 0) {
						const abgr = packColorAbgr(lineRgb, lineA * alpha);
						lineSeg(x0, y0, x1, y1, abgr);
						lineSeg(x1, y1, x2, y2, abgr);
						lineSeg(x2, y2, x0, y0, abgr);
					}
					break;
				}
				case 13: {
					const x0 = nums[ni++], y0 = nums[ni++], x1 = nums[ni++], y1 = nums[ni++];
					if (lineA * alpha > 0 && lineW > 0) lineSeg(x0, y0, x1, y1, packColorAbgr(lineRgb, lineA * alpha));
					break;
				}
				case 14:
					px = [];
					py = [];
					break;
				case 15:
				case 16:
					px.push(nums[ni++]);
					py.push(nums[ni++]);
					break;
				case 17:
				case 18: {
					const cx = nums[ni++], cy = nums[ni++], r = nums[ni++], a0 = nums[ni++], a1 = nums[ni++];
					ni++;
					if (op === 18) {
						px.push(cx);
						py.push(cy);
					}
					const segs = 16;
					for (let s = 0; s <= segs; s++) {
						const a = a0 + (a1 - a0) * s / segs;
						px.push(cx + Math.cos(a) * r);
						py.push(cy + Math.sin(a) * r);
					}
					break;
				}
				case 19:
					if (px.length > 1) {
						px.push(px[0]);
						py.push(py[0]);
					}
					break;
				case 20:
					if (fillA * alpha > 0 && px.length >= 3) {
						const abgr = packColorAbgr(fillRgb, fillA * alpha);
						for (let i = 1; i < px.length - 1; i++) this.pushTri(m, px[0], py[0], px[i], py[i], px[i + 1], py[i + 1], abgr, g.blendMode);
					}
					break;
				case 21: if (lineA * alpha > 0 && lineW > 0 && px.length >= 2) {
					const abgr = packColorAbgr(lineRgb, lineA * alpha);
					for (let i = 0; i < px.length - 1; i++) lineSeg(px[i], py[i], px[i + 1], py[i + 1], abgr);
				}
			}
		}
	}
	renderNode(obj, camera, parentMat, parentAlpha, depth) {
		if (!obj.visible || obj.alpha <= 0) return;
		const effAlpha = parentAlpha * obj.alpha;
		if (effAlpha <= 0) return;
		let baseMat = parentMat;
		if (!baseMat) {
			if (obj.scrollFactorX === 1 && obj.scrollFactorY === 1) baseMat = camera.matrixCombined;
			else baseMat = camera.matrixForScrollFactor(obj.scrollFactorX, obj.scrollFactorY, this.sfMat);
		}
		let m;
		if (obj.x === 0 && obj.y === 0 && obj.scaleX === 1 && obj.scaleY === 1 && obj.rotation === 0 && obj.skewX === 0 && obj.skewY === 0) m = baseMat;
		else {
			if (depth >= this.matPool.length) this.matPool.push(createMatrix2D());
			m = multiplyMat(baseMat, obj.x, obj.y, obj.scaleX, obj.scaleY, obj.rotation, this.matPool[depth], obj.skewX, obj.skewY);
		}
		switch (obj.type) {
			case "Image":
			case "Sprite": {
				const img = obj;
				const fr = img.frame;
				if (!fr || fr.empty || fr.width <= 0 || fr.height <= 0) break;
				const bg = this.ensureSourceBindGroup(fr.source);
				if (!bg) break;
				const ox = img.displayOriginX, oy = img.displayOriginY;
				const pivotMirrored = fr.customPivot && !img.customOrigin && !img.isCropped;
				const x0 = pivotMirrored && img.flipX ? ox - img.width : -ox;
				const y0 = pivotMirrored && img.flipY ? oy - img.height : -oy;
				const x1 = pivotMirrored && img.flipX ? ox : img.width - ox;
				const y1 = pivotMirrored && img.flipY ? oy : img.height - oy;
				const u0 = img.flipX ? fr.u1 : fr.u0, u1 = img.flipX ? fr.u0 : fr.u1;
				const v0 = img.flipY ? fr.v1 : fr.v0, v1 = img.flipY ? fr.v0 : fr.v1;
				const rgb = img.isTinted ? img.tint : WHITE_RGB;
				const mode = img.isTinted && img.tintMode === TintModes.FILL ? 1 : 0;
				this.pushQuad(m, x0, y0, x1, y1, u0, v0, u1, v1, packColorAbgr(rgb, effAlpha), mode, img.blendMode, bg);
				break;
			}
			case "Rectangle": {
				const r = obj;
				if (r.width > 0 && r.height > 0 && r.fillAlpha * effAlpha > 0) {
					const ox = r.displayOriginX, oy = r.displayOriginY;
					this.pushQuad(m, -ox, -oy, r.width - ox, r.height - oy, 0, 0, 1, 1, packColorAbgr(r.fillColor, r.fillAlpha * effAlpha), 2, r.blendMode, this.dummyEntry.bindGroupLinear);
				}
				break;
			}
			case "Panel":
				this.renderPanel(obj, m, effAlpha);
				break;
			case "Text": {
				const txt = obj;
				const cv = txt.ensureCanvas();
				if (!cv || cv.width <= 0 || cv.height <= 0) break;
				const dirty = Boolean(txt.glDirty);
				const bg = this.ensureGpuTexture(txt, cv, cv.width, cv.height, false, dirty);
				txt.glDirty = false;
				if (!bg) break;
				const ox = txt.displayOriginX, oy = txt.displayOriginY;
				const rgb = txt.isTinted ? txt.tint : WHITE_RGB;
				if (txt.isCropped && txt.width > 0 && txt.height > 0) {
					const cx0 = Math.max(0, Math.min(txt.width, txt.cropX));
					const cy0 = Math.max(0, Math.min(txt.height, txt.cropY));
					const cx1 = Math.max(cx0, Math.min(txt.width, txt.cropX + txt.cropW));
					const cy1 = Math.max(cy0, Math.min(txt.height, txt.cropY + txt.cropH));
					if (cx1 > cx0 && cy1 > cy0) this.pushQuad(m, cx0 - ox, cy0 - oy, cx1 - ox, cy1 - oy, cx0 / txt.width, cy0 / txt.height, cx1 / txt.width, cy1 / txt.height, packColorAbgr(rgb, effAlpha), 0, txt.blendMode, bg);
				} else this.pushQuad(m, -ox, -oy, txt.width - ox, txt.height - oy, 0, 0, 1, 1, packColorAbgr(rgb, effAlpha), 0, txt.blendMode, bg);
				break;
			}
			case "NineSlice": {
				const ns = obj;
				const fr = ns.frame;
				if (!fr || ns.width <= 0 || ns.height <= 0) break;
				const bg = this.ensureSourceBindGroup(fr.source);
				if (!bg) break;
				const ox = ns.displayOriginX, oy = ns.displayOriginY;
				const abgr = packColorAbgr(ns.isTinted ? ns.tint : WHITE_RGB, effAlpha);
				const sw = fr.cutWidth, sh = fr.cutHeight;
				const lw = Math.min(ns.leftWidth, ns.width * .5, sw);
				const rw = Math.min(ns.rightWidth, ns.width * .5, sw - lw);
				const th = Math.min(ns.topHeight, ns.height * .5, sh);
				const bh = Math.min(ns.bottomHeight, ns.height * .5, sh - th);
				const xs = [
					-ox,
					lw - ox,
					ns.width - rw - ox,
					ns.width - ox
				];
				const ys = [
					-oy,
					th - oy,
					ns.height - bh - oy,
					ns.height - oy
				];
				const du = fr.u1 - fr.u0, dv = fr.v1 - fr.v0;
				const us = [
					fr.u0,
					fr.u0 + lw / sw * du,
					fr.u1 - rw / sw * du,
					fr.u1
				];
				const vs = [
					fr.v0,
					fr.v0 + th / sh * dv,
					fr.v1 - bh / sh * dv,
					fr.v1
				];
				for (let ry = 0; ry < 3; ry++) {
					if (ys[ry + 1] <= ys[ry]) continue;
					for (let rx = 0; rx < 3; rx++) {
						if (xs[rx + 1] <= xs[rx]) continue;
						this.pushQuad(m, xs[rx], ys[ry], xs[rx + 1], ys[ry + 1], us[rx], vs[ry], us[rx + 1], vs[ry + 1], abgr, 0, ns.blendMode, bg);
					}
				}
				break;
			}
			case "TileSprite": {
				const ts = obj;
				const fr = ts.frame;
				if (!fr || ts.width <= 0 || ts.height <= 0) break;
				const isFullTex = fr.cutX === 0 && fr.cutY === 0 && fr.cutWidth === fr.source.width && fr.cutHeight === fr.source.height;
				const bg = this.ensureSourceBindGroup(fr.source, isFullTex);
				if (!bg) break;
				const ox = ts.displayOriginX, oy = ts.displayOriginY;
				const abgr = packColorAbgr(ts.isTinted ? ts.tint : WHITE_RGB, effAlpha);
				if (isFullTex) {
					const sx = Math.max(1e-4, ts.tileScaleX);
					const sy = Math.max(1e-4, ts.tileScaleY);
					const u0 = ts.tilePositionX / fr.width;
					const v0 = ts.tilePositionY / fr.height;
					const u1 = u0 + ts.width / (fr.width * sx);
					const v1 = v0 + ts.height / (fr.height * sy);
					this.pushQuad(m, -ox, -oy, ts.width - ox, ts.height - oy, u0, v0, u1, v1, abgr, 0, ts.blendMode, bg);
				} else this.pushQuad(m, -ox, -oy, ts.width - ox, ts.height - oy, fr.u0, fr.v0, fr.u1, fr.v1, abgr, 0, ts.blendMode, bg);
				break;
			}
			case "Graphics":
				this.renderGraphics(obj, m, effAlpha);
				break;
			case "Blitter": {
				const blitter = obj;
				const list = blitter.children.list;
				for (let i = 0; i < list.length; i++) {
					const bob = list[i];
					if (!bob.visible || bob.alpha <= 0) continue;
					const fr = bob.frame;
					const bg = this.ensureSourceBindGroup(fr.source);
					if (!bg) continue;
					this.pushQuad(m, bob.x, bob.y, bob.x + fr.width, bob.y + fr.height, fr.u0, fr.v0, fr.u1, fr.v1, packColorAbgr(WHITE_RGB, effAlpha * bob.alpha), 0, blitter.blendMode, bg);
				}
				break;
			}
			case "InstancedBatch": {
				const batch = obj;
				const cols = batch.columns;
				if (!cols || cols.count <= 0 || !batch.texture) break;
				const n = Math.min(cols.count, batch.maxCount, cols.x.length, cols.y.length);
				let lastSrc = null;
				let lastBg = null;
				for (let i = 0; i < n; i++) {
					const s = cols.order ? cols.order[i] : i;
					const a = effAlpha * (cols.alpha ? cols.alpha[s] : 1);
					if (a <= 0) continue;
					const fr = cols.frameIndex ? batch.texture.get(cols.frameIndex[s]) : batch.defaultFrame;
					if (!fr || fr.empty || fr.width <= 0 || fr.height <= 0) continue;
					if (fr.source !== lastSrc) {
						lastSrc = fr.source;
						lastBg = this.ensureSourceBindGroup(lastSrc);
					}
					if (!lastBg) continue;
					const sx = cols.scaleX ? cols.scaleX[s] : 1;
					const sy = cols.scaleY ? cols.scaleY[s] : sx;
					const rot = cols.rotation ? cols.rotation[s] : 0;
					const im = depth + 1 >= this.matPool.length ? createMatrix2D() : this.matPool[depth + 1];
					multiplyMat(m, cols.x[s], cols.y[s], sx, sy, rot, im);
					const ox = fr.width * batch.originX, oy = fr.height * batch.originY;
					const rgb = cols.tint ? cols.tint[s] : WHITE_RGB;
					this.pushQuad(im, -ox, -oy, fr.width - ox, fr.height - oy, fr.u0, fr.v0, fr.u1, fr.v1, packColorAbgr(rgb, a), 0, batch.blendMode, lastBg);
				}
				break;
			}
			case "ShapeBatch": {
				const batch = obj;
				const cols = batch.columns;
				if (!cols || cols.count <= 0) break;
				const n = Math.min(cols.count, batch.maxCount, cols.x.length, cols.y.length);
				const wCol = typeof cols.width === "object" && cols.width ? cols.width : null;
				const wDef = typeof cols.width === "number" ? cols.width : batch.defaultWidth;
				const hCol = typeof cols.height === "object" && cols.height ? cols.height : null;
				const hDef = typeof cols.height === "number" ? cols.height : typeof cols.width === "number" ? cols.width : batch.defaultHeight;
				const rCol = typeof cols.radius === "object" && cols.radius ? cols.radius : null;
				const rDef = typeof cols.radius === "number" ? cols.radius : batch.defaultRadius;
				const fcCol = typeof cols.fillColor === "object" && cols.fillColor ? cols.fillColor : null;
				const fcDef = typeof cols.fillColor === "number" ? cols.fillColor : batch.defaultFillColor;
				const faCol = typeof cols.fillAlpha === "object" && cols.fillAlpha ? cols.fillAlpha : null;
				const faDef = typeof cols.fillAlpha === "number" ? cols.fillAlpha : batch.defaultFillAlpha;
				const bcCol = typeof cols.borderColor === "object" && cols.borderColor ? cols.borderColor : null;
				const bcDef = typeof cols.borderColor === "number" ? cols.borderColor : batch.defaultBorderColor;
				const baCol = typeof cols.borderAlpha === "object" && cols.borderAlpha ? cols.borderAlpha : null;
				const baDef = typeof cols.borderAlpha === "number" ? cols.borderAlpha : batch.defaultBorderAlpha;
				const bwCol = typeof cols.borderWidth === "object" && cols.borderWidth ? cols.borderWidth : null;
				const bwDef = typeof cols.borderWidth === "number" ? cols.borderWidth : batch.defaultBorderWidth;
				const rotCol = cols.rotation ?? null;
				const ordCol = cols.order ?? null;
				for (let i = 0; i < n; i++) {
					const s = ordCol ? ordCol[i] : i;
					const w = wCol ? wCol[s] : wDef;
					const h = hCol ? hCol[s] : wCol ? w : hDef;
					if (w <= 0 || h <= 0) continue;
					const fa = (faCol ? faCol[s] : faDef) * effAlpha;
					const bw = bwCol ? bwCol[s] : bwDef;
					const ba = bw > 0 ? (baCol ? baCol[s] : baDef) * effAlpha : 0;
					if (fa <= 0 && ba <= 0) continue;
					const rad = rCol ? rCol[s] : rDef;
					const fc = fcCol ? fcCol[s] : fcDef;
					const bc = bcCol ? bcCol[s] : bcDef;
					const rot = rotCol ? rotCol[s] : 0;
					const im = depth + 1 >= this.matPool.length ? createMatrix2D() : this.matPool[depth + 1];
					multiplyMat(m, cols.x[s], cols.y[s], 1, 1, rot, im);
					this.pushSdfInstance(im, -w * batch.originX, -h * batch.originY, w, h, rad, rad, rad, rad, bw, batch.pixelStep, packColorAbgr(fc, fa), bw > 0 ? packColorAbgr(bc, ba) : 0, batch.blendMode);
				}
				break;
			}
			case "Container": {
				const cont = obj;
				const mask = cont.clipMask;
				let clipped = false;
				if (mask && mask.active && mask.graphics?.maskRect) {
					this.flushAllPending();
					const mr = mask.graphics.maskRect;
					const mw = mask.graphics.getWorldTransformMatrix(this.maskWorldMat);
					const cm = camera.matrixCombined;
					const wx0 = mw.a * mr.x + mw.c * mr.y + mw.tx;
					const wy0 = mw.b * mr.x + mw.d * mr.y + mw.ty;
					const wx1 = mw.a * (mr.x + mr.w) + mw.c * (mr.y + mr.h) + mw.tx;
					const wy1 = mw.b * (mr.x + mr.w) + mw.d * (mr.y + mr.h) + mw.ty;
					const sx0 = cm.a * wx0 + cm.c * wy0 + cm.tx;
					const sy0 = cm.b * wx0 + cm.d * wy0 + cm.ty;
					const sx1 = cm.a * wx1 + cm.c * wy1 + cm.tx;
					const sy1 = cm.b * wx1 + cm.d * wy1 + cm.ty;
					const l = Math.max(0, Math.floor(Math.min(sx0, sx1)));
					const t = Math.max(0, Math.floor(Math.min(sy0, sy1)));
					const r = Math.min(this.curTargetW, Math.ceil(Math.max(sx0, sx1)));
					const b = Math.min(this.curTargetH, Math.ceil(Math.max(sy0, sy1)));
					this.scissorStack.push({
						x: l,
						y: t,
						w: Math.max(0, r - l),
						h: Math.max(0, b - t)
					});
					clipped = true;
				}
				const children = cont.sortedChildren();
				for (let i = 0; i < children.length; i++) this.renderNode(children[i], camera, m, effAlpha, depth + 1);
				if (clipped) {
					this.flushAllPending();
					this.scissorStack.pop();
				}
				break;
			}
			case "CustomPass": {
				this.flushAllPending();
				const pass = obj;
				pass.onRender(pass, this, camera);
				break;
			}
		}
	}
	executePass(targetView, targetFormat, targetW, targetH, displayList, camera, recordMainStats) {
		const savedState = this.cmds.length > 0 || this.vertCount > 0 || this.sdfCount > 0 ? {
			vertCount: this.vertCount,
			indexCount: this.indexCount,
			cmdStartIndex: this.cmdStartIndex,
			sdfCount: this.sdfCount,
			sdfCmdStart: this.sdfCmdStart,
			curTargetW: this.curTargetW,
			curTargetH: this.curTargetH,
			curBlend: this.curBlend,
			curBindGroup: this.curBindGroup,
			cmds: this.cmds,
			scissorStack: this.scissorStack,
			vertSnap: this.vertCount > 0 ? this.f32.slice(0, this.vertCount * VERT_FLOATS) : null,
			idxSnap: this.indexCount > 0 ? this.indices.slice(0, this.indexCount) : null,
			sdfSnap: this.sdfCount > 0 ? this.sdfF32.slice(0, this.sdfCount * SDF_FLOATS) : null
		} : null;
		if (savedState) {
			this.cmds = [];
			this.scissorStack = [];
		}
		camera.syncMetrics();
		this.vertCount = 0;
		this.indexCount = 0;
		this.cmdStartIndex = 0;
		this.sdfCount = 0;
		this.sdfCmdStart = 0;
		this.curTargetW = targetW;
		this.curTargetH = targetH;
		this.cmds.length = 0;
		this.scissorStack.length = 0;
		this.curBlend = BlendModes.NORMAL;
		this.curBindGroup = null;
		if (recordMainStats) this.lastStats.culled = 0;
		const list = displayList.sorted();
		const camAlpha = camera.alpha;
		for (let i = 0; i < list.length; i++) this.renderNode(list[i], camera, null, camAlpha, 0);
		this.flushAllPending();
		this.device.queue.writeBuffer(this.globalsBuf, 0, new Float32Array([
			targetW,
			targetH,
			0,
			0
		]));
		if (this.vertCount > 0) {
			this.device.queue.writeBuffer(this.vbo, 0, this.f32.subarray(0, this.vertCount * VERT_FLOATS));
			this.device.queue.writeBuffer(this.ibo, 0, this.indices.subarray(0, this.indexCount));
		}
		if (this.sdfCount > 0) this.device.queue.writeBuffer(this.sdfInstVbo, 0, this.sdfF32.subarray(0, this.sdfCount * SDF_FLOATS));
		const bg = camera.backgroundColor;
		const isTrans = Boolean(this.transparent || camera.transparent);
		if (recordMainStats) this.lastPassTransparent = isTrans;
		const clearColor = isTrans ? {
			r: 0,
			g: 0,
			b: 0,
			a: 0
		} : {
			r: bg.r * bg.a,
			g: bg.g * bg.a,
			b: bg.b * bg.a,
			a: bg.a
		};
		const encoder = this.device.createCommandEncoder();
		const pass = encoder.beginRenderPass({ colorAttachments: [{
			view: targetView,
			clearValue: clearColor,
			loadOp: "clear",
			storeOp: "store"
		}] });
		let sdfDraws = 0;
		for (let i = 0; i < this.cmds.length; i++) {
			const cmd = this.cmds[i];
			if (cmd.scissor) {
				if (cmd.scissor.w <= 0 || cmd.scissor.h <= 0) continue;
				pass.setScissorRect(cmd.scissor.x, cmd.scissor.y, cmd.scissor.w, cmd.scissor.h);
			} else pass.setScissorRect(0, 0, targetW, targetH);
			if (cmd.kind === "batch") {
				pass.setPipeline(this.getBatchPipeline(targetFormat, cmd.blend));
				pass.setBindGroup(0, cmd.bindGroup);
				pass.setVertexBuffer(0, this.vbo);
				pass.setIndexBuffer(this.ibo, "uint32");
				pass.drawIndexed(cmd.indexCount, 1, cmd.firstIndex, 0, 0);
			} else {
				sdfDraws++;
				pass.setPipeline(this.getSdfPipeline(targetFormat, cmd.blend));
				pass.setBindGroup(0, this.sdfBindGroup);
				pass.setVertexBuffer(0, this.sdfCornerVbo);
				pass.setVertexBuffer(1, this.sdfInstVbo);
				pass.setIndexBuffer(this.sdfQuadIbo, "uint16");
				pass.drawIndexed(6, cmd.instanceCount, 0, 0, cmd.firstInstance);
			}
		}
		pass.end();
		this.device.queue.submit([encoder.finish()]);
		if (recordMainStats) {
			this.lastStats.drawCalls = this.cmds.length;
			this.lastStats.flushes = this.cmds.length;
			this.lastStats.tris = (this.indexCount / 3 | 0) + this.sdfCount * 2;
			this.lastStats.quads = (this.vertCount >> 2) + this.sdfCount;
			this.lastStats.sdfPanels = this.sdfCount;
			this.lastStats.sdfDraws = sdfDraws;
		}
		if (savedState) {
			this.ensureBatchCapacity(savedState.vertCount, savedState.indexCount);
			this.ensureSdfCapacity(savedState.sdfCount);
			if (savedState.vertSnap) this.f32.set(savedState.vertSnap, 0);
			if (savedState.idxSnap) this.indices.set(savedState.idxSnap, 0);
			if (savedState.sdfSnap) this.sdfF32.set(savedState.sdfSnap, 0);
			this.vertCount = savedState.vertCount;
			this.indexCount = savedState.indexCount;
			this.cmdStartIndex = savedState.cmdStartIndex;
			this.sdfCount = savedState.sdfCount;
			this.sdfCmdStart = savedState.sdfCmdStart;
			this.curTargetW = savedState.curTargetW;
			this.curTargetH = savedState.curTargetH;
			this.curBlend = savedState.curBlend;
			this.curBindGroup = savedState.curBindGroup;
			this.cmds = savedState.cmds;
			this.scissorStack = savedState.scissorStack;
		}
	}
	render(displayList, camera) {
		const view = this.gpuContext ? this.gpuContext.getCurrentTexture().createView() : this.ensureOffscreenTarget();
		this.executePass(view, this.format, this.width, this.height, displayList, camera, true);
	}
	encodeCopyToStaging() {
		if (!this.offscreenTex) this.ensureOffscreenTarget();
		const w = this.width;
		const h = this.height;
		const bytesPerRow = w * 4 + 255 & -256;
		const byteLen = bytesPerRow * h;
		if (!this.readbackBuf || this.readbackCap < byteLen) {
			try {
				this.readbackBuf?.destroy?.();
			} catch {}
			this.readbackBuf = this.device.createBuffer({
				size: byteLen,
				usage: 9
			});
			this.readbackCap = byteLen;
		}
		this.readbackBytesPerRow = bytesPerRow;
		const enc = this.device.createCommandEncoder();
		enc.copyTextureToBuffer({ texture: this.offscreenTex }, {
			buffer: this.readbackBuf,
			offset: 0,
			bytesPerRow,
			rowsPerImage: h
		}, [
			w,
			h,
			1
		]);
		this.device.queue.submit([enc.finish()]);
		return {
			buf: this.readbackBuf,
			w,
			h,
			bytesPerRow,
			byteLen
		};
	}
	unpackStagingBytes(mapped, w, h, bytesPerRow, out) {
		const rowBytes = w * 4;
		const totalOut = rowBytes * h;
		const dst = out && out.byteLength >= totalOut ? out : new Uint8Array(totalOut);
		if (bytesPerRow === rowBytes && this.format !== "bgra8unorm") {
			dst.set(mapped.subarray(0, totalOut));
			return dst;
		}
		const isBgra = this.format === "bgra8unorm";
		for (let y = 0; y < h; y++) {
			const sOff = y * bytesPerRow;
			const dOff = y * rowBytes;
			if (!isBgra) dst.set(mapped.subarray(sOff, sOff + rowBytes), dOff);
			else for (let x = 0; x < rowBytes; x += 4) {
				dst[dOff + x] = mapped[sOff + x + 2];
				dst[dOff + x + 1] = mapped[sOff + x + 1];
				dst[dOff + x + 2] = mapped[sOff + x];
				dst[dOff + x + 3] = mapped[sOff + x + 3];
			}
		}
		return dst;
	}
	/**
	* Synchronously read rendered W3C `RGBA8888` pixels when backed by a synchronous native WebGPU device
	* (`wgpu-native` C FFI via `bun:ffi` or Node `koffi`).
	*/
	readPixelsSync(out) {
		if (typeof this.device._readBufferSync !== "function") throw new Error("RendererWebGpu.readPixelsSync: current GPUDevice only supports async mapAsync(); use await stage.toRgbaAsync() or stage.recordFrames() / stage.encodeVideo()");
		const { buf, w, h, bytesPerRow, byteLen } = this.encodeCopyToStaging();
		let res;
		if (bytesPerRow === w * 4 && this.format !== "bgra8unorm") {
			const totalOut = w * h * 4;
			const dst = out && out.byteLength >= totalOut ? out : new Uint8Array(totalOut);
			this.device._readBufferSync(buf, dst, totalOut);
			res = dst;
		} else {
			const raw = new Uint8Array(byteLen);
			this.device._readBufferSync(buf, raw, byteLen);
			res = this.unpackStagingBytes(raw, w, h, bytesPerRow, out);
		}
		return this.lastPassTransparent ? unpremultiplyRgbaInPlace(res) : res;
	}
	/**
	* Asynchronously read rendered W3C `RGBA8888` pixels across ALL WebGPU backends
	* (`wgpu-native` FFI, Google Dawn `webgpu`, Deno `navigator.gpu`, and Browser WebGPU).
	*/
	async readPixelsAsync(out) {
		if (typeof this.device._readBufferSync === "function") return this.readPixelsSync(out);
		const { buf, w, h, bytesPerRow, byteLen } = this.encodeCopyToStaging();
		await buf.mapAsync(GPUMapMode_READ, 0, byteLen);
		try {
			const mapped = new Uint8Array(buf.getMappedRange(0, byteLen));
			const res = this.unpackStagingBytes(mapped, w, h, bytesPerRow, out);
			return this.lastPassTransparent ? unpremultiplyRgbaInPlace(res) : res;
		} finally {
			buf.unmap();
		}
	}
	/** Create an offscreen GPU render target backed by a registered Stage `Texture` (`key`) for WebGPU passes (e.g. `Lighting2DSystem`). */
	createRenderTarget(key, width, height, textures, filterMode = FilterMode.LINEAR) {
		const w = Math.max(1, Math.round(width));
		const h = Math.max(1, Math.round(height));
		const tex = textures.addImage(key, {
			width: w,
			height: h
		}, {
			filterMode,
			isRenderTarget: true
		});
		if (!tex) throw new Error("Stage: failed to register WebGPU RenderTarget texture");
		const src = tex.source[0];
		this.ensureSourceBindGroup(src);
		const gpuEntry = this.texCache.get(src);
		const rtCamera = new Camera(w, h, true);
		let lazy2D = null;
		let lazyCanvas = null;
		let lastUsed2D = false;
		return {
			key,
			width: w,
			height: h,
			texture: tex,
			camera: rtCamera,
			_gpuEntry: gpuEntry,
			_markGpuRendered: () => {
				lastUsed2D = false;
			},
			_render2DCallback: (cb, cam) => {
				if (!lazy2D || !lazyCanvas) {
					const doc = this.canvas?.ownerDocument ?? (typeof document !== "undefined" ? document : void 0);
					if (!doc) throw new Error("Stage: ownerDocument unavailable for 2D callback RenderTarget");
					lazyCanvas = doc.createElement("canvas");
					lazyCanvas.width = w;
					lazyCanvas.height = h;
					lazy2D = new Renderer2D(lazyCanvas, w, h);
				}
				cam.syncMetrics();
				cb(lazy2D, cam);
				this.extractAndUploadTexture(gpuEntry.tex, lazyCanvas, w, h, true);
				lastUsed2D = true;
			},
			readPixels: (out) => {
				const byteLen = w * h * 4;
				const dst = out && out.length >= byteLen ? out : new Uint8Array(byteLen);
				if (lastUsed2D && lazy2D) {
					const img = lazy2D.ctx.getImageData(0, 0, w, h);
					dst.set(img.data.subarray(0, byteLen));
					return dst;
				}
				if (typeof this.device._readBufferSync === "function") {
					const bytesPerRow = w * 4 + 255 & -256;
					const totalBuf = bytesPerRow * h;
					const tmpBuf = this.device.createBuffer({
						size: totalBuf,
						usage: 9
					});
					const enc = this.device.createCommandEncoder();
					enc.copyTextureToBuffer({ texture: gpuEntry.tex }, {
						buffer: tmpBuf,
						offset: 0,
						bytesPerRow,
						rowsPerImage: h
					}, [
						w,
						h,
						1
					]);
					this.device.queue.submit([enc.finish()]);
					if (bytesPerRow === w * 4) this.device._readBufferSync(tmpBuf, dst, byteLen);
					else {
						const raw = new Uint8Array(totalBuf);
						this.device._readBufferSync(tmpBuf, raw, totalBuf);
						for (let y = 0; y < h; y++) dst.set(raw.subarray(y * bytesPerRow, y * bytesPerRow + w * 4), y * w * 4);
					}
					try {
						tmpBuf.destroy?.();
					} catch {}
					return dst;
				}
				return dst;
			},
			destroy: () => {
				lazy2D?.destroy();
				try {
					gpuEntry.tex?.destroy?.();
				} catch {}
				textures.remove(key);
			}
		};
	}
	/** Render a `DisplayList` natively on the GPU into an offscreen `StageRenderTarget` (zero CPU Canvas2D copy!). */
	renderToTarget(target, content, camera = target.camera) {
		const ext = target;
		if (typeof content === "function") {
			ext._render2DCallback?.(content, camera);
			return;
		}
		const entry = ext._gpuEntry ?? this.texCache.get(target.texture.source[0]);
		if (!entry) return;
		ext._markGpuRendered?.();
		this.executePass(entry.view, "rgba8unorm", target.width, target.height, content, camera, false);
	}
	destroy() {
		this.removeAllListeners();
		try {
			this.globalsBuf?.destroy?.();
			this.vbo?.destroy?.();
			this.ibo?.destroy?.();
			this.sdfCornerVbo?.destroy?.();
			this.sdfInstVbo?.destroy?.();
			this.sdfQuadIbo?.destroy?.();
			this.dummyEntry?.tex?.destroy?.();
			this.offscreenTex?.destroy?.();
			this.readbackBuf?.destroy?.();
		} catch {}
	}
};
export { openWgpuNativeFfi as a, Camera as c, openDawnWebGpu as i, requestWebGpuDevice as n, requestHeadlessWebGpu as o, unpremultiplyRgbaInPlace as r, Renderer2D as s, RendererWebGpu as t };
