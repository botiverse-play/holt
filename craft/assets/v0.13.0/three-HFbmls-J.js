import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { s as writeRgbaToCanvas } from "./atlas-D4z6o6RF.js";
import { a as encodePng8Rgba, o as encodePngRgba } from "./pixel-Ca9yOdNe.js";
// src/three.ts
var three_exports = /* @__PURE__ */ __exportAll({
	THREE_CRAFT_PALETTE: () => THREE_CRAFT_PALETTE,
	THREE_DEFAULT_VIEW: () => THREE_DEFAULT_VIEW,
	addSilhouetteOutlineRgba: () => addSilhouetteOutlineRgba,
	createThreeBaker: () => createThreeBaker,
	createThreeCharKit: () => createThreeCharKit,
	createThreeKit: () => createThreeKit,
	registerThreeAtlasOnStage: () => registerThreeAtlasOnStage,
	trimRenderedSprite: () => trimRenderedSprite
});
const THREE_DEFAULT_VIEW = {
	yaw: Math.PI / 4,
	pitch: Math.PI / 6,
	scale: 2,
	pad: 6,
	outlinePx: 2.2,
	outlineColor: [
		36,
		24,
		18
	],
	outlineAlpha: .92,
	trim: true,
	trimPadPx: 1
};
const round10 = (v) => Math.round(v * 10) / 10;
/**
* Apply a smooth anti-aliased Euclidean dark ink silhouette outline around opaque pixels (`alpha > 40`)
* directly on a `Uint8ClampedArray` RGBA buffer (zero `<canvas>` 2D required!).
*/
function addSilhouetteOutlineRgba(rgba, w, h, opts = {}) {
	var _opts$outlinePx, _opts$outlineColor, _opts$outlineAlpha;
	const R = (_opts$outlinePx = opts.outlinePx) !== null && _opts$outlinePx !== void 0 ? _opts$outlinePx : THREE_DEFAULT_VIEW.outlinePx;
	if (R <= 0) return rgba;
	const r = Math.ceil(R);
	const [or, og, ob] = (_opts$outlineColor = opts.outlineColor) !== null && _opts$outlineColor !== void 0 ? _opts$outlineColor : THREE_DEFAULT_VIEW.outlineColor;
	const maxAlpha = (_opts$outlineAlpha = opts.outlineAlpha) !== null && _opts$outlineAlpha !== void 0 ? _opts$outlineAlpha : THREE_DEFAULT_VIEW.outlineAlpha;
	const src = new Uint8ClampedArray(rgba);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const i = (y * w + x) * 4;
		if (src[i + 3] > 40) continue;
		let best = 1e400;
		for (let dy = -r; dy <= r && best > R; dy++) {
			const yy = y + dy;
			if (yy < 0 || yy >= h) continue;
			for (let dx = -r; dx <= r; dx++) {
				const xx = x + dx;
				if (xx < 0 || xx >= w) continue;
				if (src[(yy * w + xx) * 4 + 3] <= 40) continue;
				const dist = Math.hypot(dx, dy);
				if (dist < best) best = dist;
			}
		}
		if (best > R) continue;
		const k = best <= R - 1 ? 1 : R - best;
		const a = Math.min(1, k * 1.4) * maxAlpha * (1 - src[i + 3] / 255);
		if (a <= 0) continue;
		const under = src[i + 3] / 255;
		rgba[i] = Math.round(or * a + src[i] * under * (1 - a));
		rgba[i + 1] = Math.round(og * a + src[i + 1] * under * (1 - a));
		rgba[i + 2] = Math.round(ob * a + src[i + 2] * under * (1 - a));
		rgba[i + 3] = Math.round(Math.max(src[i + 3], a * 255));
	}
	return rgba;
}
function cropRgbaRect(src, w, x0, y0, cw, ch) {
	const out = new Uint8ClampedArray(cw * ch * 4);
	for (let y = 0; y < ch; y++) {
		const sOff = ((y0 + y) * w + x0) * 4;
		out.set(src.subarray(sOff, sOff + cw * 4), y * cw * 4);
	}
	return out;
}
/**
* Tightly crop a rendered sprite (plus optional normal/emissive buffers) to its non-zero alpha bounding box,
* shifting `ax`, `ay`, `anchors`, and `emissiveCenter` by `(-x0, -y0)` so ground & hand sockets remain 100% exact!
*/
function trimRenderedSprite(sprite, padPx = 1) {
	const { width: w, height: h, rgba } = sprite;
	let minX = w, minY = h, maxX = -1, maxY = -1;
	for (let y = 0; y < h; y++) {
		const row = y * w * 4;
		for (let x = 0; x < w; x++) if (rgba[row + x * 4 + 3] > 0) {
			if (x < minX) minX = x;
			if (x > maxX) maxX = x;
			if (y < minY) minY = y;
			if (y > maxY) maxY = y;
		}
	}
	if (maxX < minX || maxY < minY) return {
		...sprite,
		width: 1,
		height: 1,
		w: 1,
		h: 1,
		rgba: /* @__PURE__ */ new Uint8ClampedArray(4),
		...sprite.normalRgba ? { normalRgba: new Uint8ClampedArray([
			128,
			128,
			255,
			0
		]) } : {},
		...sprite.emissiveRgba ? { emissiveRgba: /* @__PURE__ */ new Uint8ClampedArray(4) } : {},
		trimOffset: [0, 0]
	};
	const p = Math.max(0, Math.floor(padPx));
	const x0 = Math.max(0, minX - p);
	const y0 = Math.max(0, minY - p);
	const x1 = Math.min(w - 1, maxX + p);
	const y1 = Math.min(h - 1, maxY + p);
	const cw = x1 - x0 + 1;
	const ch = y1 - y0 + 1;
	if (cw === w && ch === h) return sprite;
	const shiftedAnchors = sprite.anchors ? Object.fromEntries(Object.entries(sprite.anchors).map(([k, pt]) => [k, pt.length === 8 ? [
		round10(pt[0] - x0),
		round10(pt[1] - y0),
		pt[2],
		pt[3],
		pt[4],
		pt[5],
		pt[6],
		pt[7]
	] : pt.length >= 4 ? [
		round10(pt[0] - x0),
		round10(pt[1] - y0),
		pt[2],
		pt[3]
	] : [round10(pt[0] - x0), round10(pt[1] - y0)]])) : void 0;
	return {
		width: cw,
		height: ch,
		w: cw,
		h: ch,
		ax: [round10(sprite.ax[0] - x0), round10(sprite.ax[1] - y0)],
		...shiftedAnchors ? { anchors: shiftedAnchors } : {},
		rgba: cropRgbaRect(rgba, w, x0, y0, cw, ch),
		...sprite.normalRgba ? { normalRgba: cropRgbaRect(sprite.normalRgba, w, x0, y0, cw, ch) } : {},
		...sprite.emissiveRgba ? { emissiveRgba: cropRgbaRect(sprite.emissiveRgba, w, x0, y0, cw, ch) } : {},
		...sprite.emissiveCenter ? { emissiveCenter: [round10(sprite.emissiveCenter[0] - x0), round10(sprite.emissiveCenter[1] - y0)] } : {},
		...sprite.emissivePower !== void 0 ? { emissivePower: sprite.emissivePower } : {},
		untrimmedSize: sprite.untrimmedSize,
		trimOffset: [sprite.trimOffset[0] + x0, sprite.trimOffset[1] + y0]
	};
}
/** Read WebGL framebuffer pixels top-down (`y = 0` at top) and un-premultiply if the GL context is premultiplied. */
function readGlPixelsTopDown(gl, w, h) {
	var _gl$getContextAttribu;
	const raw = new Uint8Array(w * h * 4);
	gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
	const out = new Uint8ClampedArray(w * h * 4);
	const premul = ((_gl$getContextAttribu = gl.getContextAttributes) === null || _gl$getContextAttribu === void 0 || (_gl$getContextAttribu = _gl$getContextAttribu.call(gl)) === null || _gl$getContextAttribu === void 0 ? void 0 : _gl$getContextAttribu.premultipliedAlpha) === true;
	const rowBytes = w * 4;
	for (let y = 0; y < h; y++) {
		const srcOff = (h - 1 - y) * rowBytes;
		const dstOff = y * rowBytes;
		if (!premul) out.set(raw.subarray(srcOff, srcOff + rowBytes), dstOff);
		else for (let x = 0; x < rowBytes; x += 4) {
			const a = raw[srcOff + x + 3];
			if (a === 0) continue;
			if (a === 255) {
				out[dstOff + x] = raw[srcOff + x];
				out[dstOff + x + 1] = raw[srcOff + x + 1];
				out[dstOff + x + 2] = raw[srcOff + x + 2];
				out[dstOff + x + 3] = 255;
			} else {
				out[dstOff + x] = Math.min(255, Math.round(raw[srcOff + x] * 255 / a));
				out[dstOff + x + 1] = Math.min(255, Math.round(raw[srcOff + x + 1] * 255 / a));
				out[dstOff + x + 2] = Math.min(255, Math.round(raw[srcOff + x + 2] * 255 / a));
				out[dstOff + x + 3] = a;
			}
		}
	}
	return out;
}
/**
* Create a Three.js 2:1 isometric (`45°/30°`) sprite, character, normal-map & emissive-glow baker
* matching `@holtjs/stage/projection` (`Camera25D`) 1:1.
*/
function createThreeBaker(THREE, config = {}) {
	var _config$yaw, _config$pitch, _config$scale, _config$pad, _config$outlinePx, _config$outlineColor, _config$outlineAlpha, _config$trim, _config$trimPadPx, _config$bakeNormals, _config$bakeEmissive, _config$renderer;
	const view = {
		yaw: (_config$yaw = config.yaw) !== null && _config$yaw !== void 0 ? _config$yaw : THREE_DEFAULT_VIEW.yaw,
		pitch: (_config$pitch = config.pitch) !== null && _config$pitch !== void 0 ? _config$pitch : THREE_DEFAULT_VIEW.pitch,
		scale: (_config$scale = config.scale) !== null && _config$scale !== void 0 ? _config$scale : THREE_DEFAULT_VIEW.scale,
		pad: (_config$pad = config.pad) !== null && _config$pad !== void 0 ? _config$pad : THREE_DEFAULT_VIEW.pad,
		outlinePx: (_config$outlinePx = config.outlinePx) !== null && _config$outlinePx !== void 0 ? _config$outlinePx : THREE_DEFAULT_VIEW.outlinePx,
		outlineColor: (_config$outlineColor = config.outlineColor) !== null && _config$outlineColor !== void 0 ? _config$outlineColor : THREE_DEFAULT_VIEW.outlineColor,
		outlineAlpha: (_config$outlineAlpha = config.outlineAlpha) !== null && _config$outlineAlpha !== void 0 ? _config$outlineAlpha : THREE_DEFAULT_VIEW.outlineAlpha,
		trim: (_config$trim = config.trim) !== null && _config$trim !== void 0 ? _config$trim : THREE_DEFAULT_VIEW.trim,
		trimPadPx: (_config$trimPadPx = config.trimPadPx) !== null && _config$trimPadPx !== void 0 ? _config$trimPadPx : THREE_DEFAULT_VIEW.trimPadPx,
		bakeNormals: (_config$bakeNormals = config.bakeNormals) !== null && _config$bakeNormals !== void 0 ? _config$bakeNormals : false,
		bakeEmissive: (_config$bakeEmissive = config.bakeEmissive) !== null && _config$bakeEmissive !== void 0 ? _config$bakeEmissive : false
	};
	const ownsRenderer = !config.renderer;
	const renderer = (_config$renderer = config.renderer) !== null && _config$renderer !== void 0 ? _config$renderer : new THREE.WebGLRenderer({
		...config.canvas ? { canvas: config.canvas } : {},
		antialias: true,
		alpha: true,
		premultipliedAlpha: false,
		preserveDrawingBuffer: true
	});
	renderer.setPixelRatio(1);
	renderer.setClearColor(0, 0);
	renderer.shadowMap.enabled = true;
	if (THREE.PCFSoftShadowMap !== void 0) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	if (THREE.SRGBColorSpace !== void 0) renderer.outputColorSpace = THREE.SRGBColorSpace;
	const scene = new THREE.Scene();
	const sun = new THREE.DirectionalLight(0xfff0d2, 2.7);
	const hemi = new THREE.HemisphereLight(0xdcecff, 0xb09a66, 1.9);
	const fill = new THREE.DirectionalLight(0xc8d8ff, .9);
	scene.add(sun, sun.target, hemi, fill, fill.target);
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6e3);
	const normalMat = new THREE.MeshNormalMaterial();
	const depthHoldoutMat = new THREE.MeshStandardMaterial({
		colorWrite: false,
		depthWrite: true
	});
	depthHoldoutMat.colorWrite = false;
	depthHoldoutMat.depthWrite = true;
	const tmpV = new THREE.Vector3();
	const sunDirVec = new THREE.Vector3();
	function aim(yaw, pitch) {
		camera.position.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(2e3);
		camera.up.set(0, 1, 0);
		camera.lookAt(0, 0, 0);
		camera.updateMatrixWorld(true);
		const right = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
		const down = new THREE.Vector3(-Math.sin(yaw), 0, Math.cos(yaw));
		const up = new THREE.Vector3(0, 1, 0);
		sunDirVec.copy(up).multiplyScalar(.82).addScaledVector(right, -.5).addScaledVector(down, .3).normalize();
		sun.target.position.set(0, 0, 0);
		sun.position.copy(sunDirVec);
		fill.target.position.set(0, 0, 0);
		fill.position.copy(up).multiplyScalar(.35).addScaledVector(right, .8).addScaledVector(down, .45).normalize();
	}
	function projectBox(box) {
		let minX = 1e400, minY = 1e400, maxX = -1e400, maxY = -1e400;
		for (let i = 0; i < 8; i++) {
			tmpV.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
			if (tmpV.x < minX) minX = tmpV.x;
			if (tmpV.x > maxX) maxX = tmpV.x;
			if (tmpV.y < minY) minY = tmpV.y;
			if (tmpV.y > maxY) maxY = tmpV.y;
		}
		return {
			minX,
			minY,
			maxX,
			maxY
		};
	}
	function unionBounds(a, b) {
		if (!a) return b;
		return {
			minX: Math.min(a.minX, b.minX),
			minY: Math.min(a.minY, b.minY),
			maxX: Math.max(a.maxX, b.maxX),
			maxY: Math.max(a.maxY, b.maxY)
		};
	}
	function renderSprite(object, opts = {}) {
		var _opts$yaw, _opts$pitch, _opts$bakeNormals, _opts$bakeEmissive, _opts$trim, _opts$outlinePx2, _opts$bounds;
		const yaw = (_opts$yaw = opts.yaw) !== null && _opts$yaw !== void 0 ? _opts$yaw : view.yaw;
		const pitch = (_opts$pitch = opts.pitch) !== null && _opts$pitch !== void 0 ? _opts$pitch : view.pitch;
		const doNormals = (_opts$bakeNormals = opts.bakeNormals) !== null && _opts$bakeNormals !== void 0 ? _opts$bakeNormals : view.bakeNormals;
		const doEmissive = (_opts$bakeEmissive = opts.bakeEmissive) !== null && _opts$bakeEmissive !== void 0 ? _opts$bakeEmissive : view.bakeEmissive;
		const doTrim = (_opts$trim = opts.trim) !== null && _opts$trim !== void 0 ? _opts$trim : view.trim;
		const outlineRadius = (_opts$outlinePx2 = opts.outlinePx) !== null && _opts$outlinePx2 !== void 0 ? _opts$outlinePx2 : view.outlinePx;
		let topRoot = object;
		while (topRoot.parent && topRoot.parent !== scene) topRoot = topRoot.parent;
		const addedRoots = [];
		if (topRoot.parent !== scene) {
			scene.add(topRoot);
			addedRoots.push(topRoot);
		}
		const rawHoldouts = opts.holdout ? Array.isArray(opts.holdout) ? opts.holdout : [opts.holdout] : [];
		for (const hr of rawHoldouts) {
			let hTop = hr;
			while (hTop.parent && hTop.parent !== scene) hTop = hTop.parent;
			if (hTop.parent !== scene && !addedRoots.includes(hTop)) {
				scene.add(hTop);
				addedRoots.push(hTop);
			}
		}
		for (const r of addedRoots) r.updateMatrixWorld(true);
		object.updateMatrixWorld(true);
		aim(yaw, pitch);
		const targetMeshes = /* @__PURE__ */ new Set();
		object.traverse((m) => {
			if (m.isMesh) targetMeshes.add(m);
		});
		const savedHoldouts = [];
		if (rawHoldouts.length > 0 || topRoot !== object) {
			const seenHoldout = /* @__PURE__ */ new Set();
			const collectHoldouts = (rootNode) => {
				rootNode.traverse((m) => {
					if (!m.isMesh || targetMeshes.has(m) || seenHoldout.has(m)) return;
					seenHoldout.add(m);
					savedHoldouts.push({
						mesh: m,
						material: m.material,
						renderOrder: m.renderOrder,
						castShadow: m.castShadow
					});
					m.material = depthHoldoutMat;
					m.renderOrder = -10;
					if (opts.holdoutCastShadow === false) m.castShadow = false;
				});
			};
			if (topRoot !== object) collectHoldouts(topRoot);
			for (const hr of rawHoldouts) collectHoldouts(hr);
		}
		const b = (_opts$bounds = opts.bounds) !== null && _opts$bounds !== void 0 ? _opts$bounds : projectBox(new THREE.Box3().setFromObject(object));
		const S = view.scale;
		const left = b.minX - view.pad;
		const right = b.maxX + view.pad;
		const bottom = b.minY - view.pad;
		const top = b.maxY + view.pad;
		const w = Math.max(1, Math.ceil((right - left) * S));
		const h = Math.max(1, Math.ceil((top - bottom) * S));
		camera.left = left;
		camera.right = right;
		camera.top = top;
		camera.bottom = bottom;
		camera.updateProjectionMatrix();
		renderer.setSize(w, h, false);
		const shadowRoot = savedHoldouts.length > 0 && opts.holdoutCastShadow !== false ? topRoot : object;
		const box = new THREE.Box3().setFromObject(shadowRoot);
		const size = box.getSize(new THREE.Vector3());
		const centre = box.getCenter(new THREE.Vector3());
		const extent = Math.max(size.x, size.y, size.z) * .75 + 4;
		sun.target.position.copy(centre);
		sun.position.copy(centre);
		sun.position.addScaledVector(sunDirVec, extent * 4);
		sun.updateMatrixWorld(true);
		sun.target.updateMatrixWorld(true);
		const sc = sun.shadow.camera;
		sc.left = -extent;
		sc.right = extent;
		sc.top = extent;
		sc.bottom = -extent;
		sc.near = 1;
		sc.far = extent * 8;
		sc.updateProjectionMatrix();
		sun.shadow.mapSize.set(1024, 1024);
		sun.shadow.bias = -.0015;
		sun.shadow.normalBias = .6;
		const gl = renderer.getContext();
		if (THREE.SRGBColorSpace !== void 0) renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.render(scene, camera);
		const rgba = readGlPixelsTopDown(gl, w, h);
		addSilhouetteOutlineRgba(rgba, w, h, {
			outlinePx: outlineRadius,
			outlineColor: view.outlineColor,
			outlineAlpha: view.outlineAlpha
		});
		let normalRgba;
		if (doNormals) {
			const prevColorSpace = renderer.outputColorSpace;
			const prevShadow = renderer.shadowMap.enabled;
			if (THREE.LinearSRGBColorSpace !== void 0) renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
			renderer.shadowMap.enabled = false;
			let rawNorm;
			if (savedHoldouts.length > 0) {
				const savedTargets = [...targetMeshes].map((m) => ({
					mesh: m,
					material: m.material
				}));
				for (const t of savedTargets) t.mesh.material = normalMat;
				renderer.render(scene, camera);
				rawNorm = readGlPixelsTopDown(gl, w, h);
				for (const t of savedTargets) t.mesh.material = t.material;
			} else {
				scene.overrideMaterial = normalMat;
				renderer.render(scene, camera);
				rawNorm = readGlPixelsTopDown(gl, w, h);
				scene.overrideMaterial = null;
			}
			renderer.shadowMap.enabled = prevShadow;
			renderer.outputColorSpace = prevColorSpace;
			normalRgba = new Uint8ClampedArray(w * h * 4);
			for (let i = 0; i < normalRgba.length; i += 4) {
				const ca = rgba[i + 3];
				if (ca === 0) {
					normalRgba[i] = 128;
					normalRgba[i + 1] = 128;
					normalRgba[i + 2] = 255;
					normalRgba[i + 3] = 0;
				} else if (rawNorm[i + 3] > 20) {
					normalRgba[i] = rawNorm[i];
					normalRgba[i + 1] = rawNorm[i + 1];
					normalRgba[i + 2] = Math.max(128, rawNorm[i + 2]);
					normalRgba[i + 3] = ca;
				} else {
					normalRgba[i] = 128;
					normalRgba[i + 1] = 128;
					normalRgba[i + 2] = 255;
					normalRgba[i + 3] = ca;
				}
			}
		}
		let emissiveRgba;
		let emissiveCenter;
		let emissivePower;
		if (doEmissive) {
			sun.visible = false;
			hemi.visible = false;
			fill.visible = false;
			renderer.render(scene, camera);
			const rawEm = readGlPixelsTopDown(gl, w, h);
			sun.visible = true;
			hemi.visible = true;
			fill.visible = true;
			emissiveRgba = new Uint8ClampedArray(w * h * 4);
			let sumW = 0, sumX = 0, sumY = 0, peakLum = 0;
			for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
				const i = (y * w + x) * 4;
				if (rawEm[i + 3] === 0) continue;
				const lum = Math.max(rawEm[i], rawEm[i + 1], rawEm[i + 2]);
				if (lum <= 8) continue;
				emissiveRgba[i] = rawEm[i];
				emissiveRgba[i + 1] = rawEm[i + 1];
				emissiveRgba[i + 2] = rawEm[i + 2];
				emissiveRgba[i + 3] = Math.min(255, Math.round(lum * rawEm[i + 3] / 255));
				const wt = lum / 255;
				sumW += wt;
				sumX += (x + .5) * wt;
				sumY += (y + .5) * wt;
				if (wt > peakLum) peakLum = wt;
			}
			if (sumW > 1.5) {
				emissiveCenter = [round10(sumX / sumW), round10(sumY / sumW)];
				emissivePower = round10(Math.min(1, peakLum));
			}
		}
		for (const hState of savedHoldouts) {
			var _hState$renderOrder;
			hState.mesh.material = hState.material;
			hState.mesh.renderOrder = (_hState$renderOrder = hState.renderOrder) !== null && _hState$renderOrder !== void 0 ? _hState$renderOrder : 0;
			if (hState.castShadow !== void 0) hState.mesh.castShadow = hState.castShadow;
		}
		for (const r of addedRoots) scene.remove(r);
		const round1000 = (n) => Math.round(n * 1e3) / 1e3;
		const projectCam = (v) => {
			tmpV.copy(v).applyMatrix4(camera.matrixWorldInverse);
			return [
				(tmpV.x - left) * S,
				(top - tmpV.y) * S,
				tmpV.z
			];
		};
		const originProj = projectCam(new THREE.Vector3(0, 0, 0));
		const originAx = [round10(originProj[0]), round10(originProj[1])];
		const projectAnchor = (v) => {
			if ("pos" in v && "tip" in v) {
				const p0 = projectCam(v.pos);
				const p1 = projectCam(v.tip);
				const refZ = v.ref ? projectCam(v.ref)[2] : originProj[2];
				const dx = p1[0] - p0[0];
				const dy = p1[1] - p0[1];
				const angleRad = Math.hypot(dx, dy) > 1e-5 ? round1000(Math.atan2(dy, dx)) : -1.571;
				const zBias = p0[2] >= refZ ? 1 : -1;
				if (v.bladeTip) {
					const spanU = Math.max(1e-6, tmpV.copy(v.tip).sub(v.pos).length() * S);
					const p2 = projectCam(v.bladeTip);
					const spanV = Math.max(1e-6, tmpV.copy(v.bladeTip).sub(v.pos).length() * S);
					const ux = round1000(dx / spanU);
					const uy = round1000(dy / spanU);
					const vx = round1000((p2[0] - p0[0]) / spanV);
					const vy = round1000((p2[1] - p0[1]) / spanV);
					return [
						round10(p0[0]),
						round10(p0[1]),
						angleRad,
						zBias,
						ux,
						uy,
						vx,
						vy
					];
				}
				return [
					round10(p0[0]),
					round10(p0[1]),
					angleRad,
					zBias
				];
			}
			const p = projectCam(v);
			return [round10(p[0]), round10(p[1])];
		};
		const anchorsOut = opts.anchors ? Object.fromEntries(Object.entries(opts.anchors).map(([k, v]) => [k, projectAnchor(v)])) : void 0;
		const rawSprite = {
			width: w,
			height: h,
			w,
			h,
			ax: originAx,
			...anchorsOut ? { anchors: anchorsOut } : {},
			rgba,
			...normalRgba ? { normalRgba } : {},
			...emissiveRgba ? { emissiveRgba } : {},
			...emissiveCenter ? { emissiveCenter } : {},
			...emissivePower !== void 0 ? { emissivePower } : {},
			untrimmedSize: [w, h],
			trimOffset: [0, 0]
		};
		return doTrim ? trimRenderedSprite(rawSprite, view.trimPadPx) : rawSprite;
	}
	function characterBounds(object, yaws) {
		var _b;
		aim(view.yaw, view.pitch);
		let b = null;
		for (const y of yaws) {
			object.rotation.y = y;
			object.updateMatrixWorld(true);
			b = unionBounds(b, projectBox(new THREE.Box3().setFromObject(object)));
		}
		object.rotation.y = 0;
		return (_b = b) !== null && _b !== void 0 ? _b : {
			minX: -16,
			minY: -16,
			maxX: 16,
			maxY: 16
		};
	}
	function bakeDef(def) {
		var _def$motion;
		const out = [];
		if (!("clips" in def)) {
			var _def$yaw, _def$meta;
			const sprite = renderSprite(def.build(), {
				yaw: (_def$yaw = def.yaw) !== null && _def$yaw !== void 0 ? _def$yaw : view.yaw,
				trim: def.trim
			});
			out.push({
				name: def.name,
				sprite,
				meta: (_def$meta = def.meta) !== null && _def$meta !== void 0 ? _def$meta : {}
			});
			return out;
		}
		const { root, rig, anchors } = def.build();
		const step = Math.PI * 2 / def.dirs;
		const yaws = Array.from({ length: def.dirs }, (_, d) => Math.PI / 2 - d * step);
		const restB = characterBounds(root, yaws);
		const grow = (_def$motion = def.motion) !== null && _def$motion !== void 0 ? _def$motion : 10;
		const bounds = {
			minX: restB.minX - grow,
			minY: restB.minY - grow,
			maxX: restB.maxX + grow,
			maxY: restB.maxY + grow
		};
		for (const [clip, spec] of Object.entries(def.clips)) {
			const frames = spec.frames;
			for (let d = 0; d < def.dirs; d++) for (let f = 0; f < frames; f++) {
				var _spec$loop, _def$meta2;
				root.rotation.y = 0;
				def.pose(rig, clip, frames > 1 ? f / frames : 0, f);
				root.rotation.y = yaws[d];
				root.updateMatrixWorld(true);
				const sprite = renderSprite(root, {
					yaw: view.yaw,
					bounds,
					anchors: anchors ? anchors(rig) : null,
					trim: def.trim
				});
				out.push({
					name: `${def.name}/${clip}/d${d}/f${f}`,
					sprite,
					meta: {
						char: def.name,
						clip,
						dir: d,
						frame: f,
						frames,
						loop: (_spec$loop = spec.loop) !== null && _spec$loop !== void 0 ? _spec$loop : true,
						...(_def$meta2 = def.meta) !== null && _def$meta2 !== void 0 ? _def$meta2 : {}
					}
				});
			}
		}
		root.rotation.y = 0;
		return out;
	}
	function bakeEquipment(charDef, tools, opts = {}) {
		var _charDef$motion, _opts$reach;
		const out = [];
		if (!tools.length) return out;
		const { root, rig } = charDef.build();
		const step = Math.PI * 2 / charDef.dirs;
		const yaws = Array.from({ length: charDef.dirs }, (_, d) => Math.PI / 2 - d * step);
		const restB = characterBounds(root, yaws);
		const grow = ((_charDef$motion = charDef.motion) !== null && _charDef$motion !== void 0 ? _charDef$motion : 10) + ((_opts$reach = opts.reach) !== null && _opts$reach !== void 0 ? _opts$reach : 18);
		const bounds = {
			minX: restB.minX - grow,
			minY: restB.minY - grow,
			maxX: restB.maxX + grow,
			maxY: restB.maxY + grow
		};
		for (const toolSpec of tools) {
			const socket = toolSpec.attachTo ? toolSpec.attachTo(rig) : rig.handR;
			if (!socket) throw new Error(`bakeEquipment("${toolSpec.name}"): character rig has no handR socket and attachTo() was not provided`);
			const toolRoot = toolSpec.build();
			const basePx = toolRoot.position.x, basePy = toolRoot.position.y, basePz = toolRoot.position.z;
			const baseRx = toolRoot.rotation.x, baseRy = toolRoot.rotation.y, baseRz = toolRoot.rotation.z;
			const baseSx = toolRoot.scale.x, baseSy = toolRoot.scale.y, baseSz = toolRoot.scale.z;
			socket.add(toolRoot);
			for (const [clip, spec] of Object.entries(charDef.clips)) {
				const frames = spec.frames;
				for (let d = 0; d < charDef.dirs; d++) for (let f = 0; f < frames; f++) {
					var _toolSpec$grip, _opts$trim2, _spec$loop2, _toolSpec$meta;
					const phase = frames > 1 ? f / frames : 0;
					root.rotation.y = 0;
					toolRoot.position.set(basePx, basePy, basePz);
					toolRoot.rotation.set(baseRx, baseRy, baseRz);
					toolRoot.scale.set(baseSx, baseSy, baseSz);
					charDef.pose(rig, clip, phase, f);
					(_toolSpec$grip = toolSpec.grip) === null || _toolSpec$grip === void 0 ? void 0 : _toolSpec$grip.call(toolSpec, toolRoot, clip, phase, f, rig);
					root.rotation.y = yaws[d];
					root.updateMatrixWorld(true);
					const sprite = renderSprite(toolRoot, {
						yaw: view.yaw,
						bounds,
						holdout: root,
						holdoutCastShadow: opts.holdoutCastShadow,
						outlinePx: opts.outlinePx,
						trim: (_opts$trim2 = opts.trim) !== null && _opts$trim2 !== void 0 ? _opts$trim2 : charDef.trim,
						bakeNormals: opts.bakeNormals,
						bakeEmissive: opts.bakeEmissive
					});
					out.push({
						name: `${toolSpec.name}/${clip}/d${d}/f${f}`,
						sprite,
						meta: {
							char: toolSpec.name,
							baseChar: charDef.name,
							clip,
							dir: d,
							frame: f,
							frames,
							loop: (_spec$loop2 = spec.loop) !== null && _spec$loop2 !== void 0 ? _spec$loop2 : true,
							...(_toolSpec$meta = toolSpec.meta) !== null && _toolSpec$meta !== void 0 ? _toolSpec$meta : {}
						}
					});
				}
			}
			socket.remove(toolRoot);
		}
		root.rotation.y = 0;
		return out;
	}
	function packAtlas(items, opts = {}) {
		var _opts$width, _opts$gap;
		const maxW = Math.max(64, (_opts$width = opts.width) !== null && _opts$width !== void 0 ? _opts$width : 2048);
		const maxH = opts.maxHeight !== void 0 ? Math.max(64, opts.maxHeight) : 1e400;
		const gap = Math.max(1, (_opts$gap = opts.gap) !== null && _opts$gap !== void 0 ? _opts$gap : 2);
		const order = [...items].sort((a, b) => b.sprite.h - a.sprite.h || a.name.localeCompare(b.name));
		const pageBins = [];
		let curPlaced = [];
		let x = gap, y = gap, rowH = 0, usedRight = 64;
		let untrimmedArea = 0;
		let trimmedArea = 0;
		const flushBin = () => {
			if (curPlaced.length === 0 && pageBins.length > 0) return;
			pageBins.push({
				placed: curPlaced,
				usedRight,
				height: Math.max(1, y + rowH + gap)
			});
			curPlaced = [];
			x = gap;
			y = gap;
			rowH = 0;
			usedRight = 64;
		};
		for (const item of order) {
			const sw = item.sprite.w, sh = item.sprite.h;
			untrimmedArea += item.sprite.untrimmedSize[0] * item.sprite.untrimmedSize[1];
			trimmedArea += sw * sh;
			if (x + sw + gap > maxW && x > gap) {
				x = gap;
				y += rowH + gap;
				rowH = 0;
			}
			if (y + sh + gap > maxH && curPlaced.length > 0) flushBin();
			curPlaced.push({
				item,
				x,
				y
			});
			x += sw + gap;
			if (x > usedRight) usedRight = x;
			if (sh > rowH) rowH = sh;
		}
		flushBin();
		const hasNormals = items.some((it) => Boolean(it.sprite.normalRgba));
		const hasEmissive = items.some((it) => Boolean(it.sprite.emissiveRgba));
		const isMultiPage = pageBins.length > 1;
		const frames = {};
		const pages = pageBins.map((bin, pageIdx) => {
			var _opts$width2;
			const width = (_opts$width2 = opts.width) !== null && _opts$width2 !== void 0 ? _opts$width2 : Math.min(maxW, bin.usedRight);
			const height = bin.height;
			const rgba = new Uint8ClampedArray(width * height * 4);
			const normalRgba = hasNormals ? new Uint8ClampedArray(width * height * 4) : void 0;
			const emissiveRgba = hasEmissive ? new Uint8ClampedArray(width * height * 4) : void 0;
			if (normalRgba) for (let i = 0; i < normalRgba.length; i += 4) {
				normalRgba[i] = 128;
				normalRgba[i + 1] = 128;
				normalRgba[i + 2] = 255;
				normalRgba[i + 3] = 0;
			}
			for (const { item, x: px, y: py } of bin.placed) {
				const sp = item.sprite;
				for (let r = 0; r < sp.h; r++) {
					const sOff = r * sp.w * 4;
					const dOff = ((py + r) * width + px) * 4;
					rgba.set(sp.rgba.subarray(sOff, sOff + sp.w * 4), dOff);
					if (normalRgba && sp.normalRgba) normalRgba.set(sp.normalRgba.subarray(sOff, sOff + sp.w * 4), dOff);
					if (emissiveRgba && sp.emissiveRgba) emissiveRgba.set(sp.emissiveRgba.subarray(sOff, sOff + sp.w * 4), dOff);
				}
				frames[item.name] = {
					...isMultiPage ? { page: pageIdx } : {},
					x: px,
					y: py,
					w: sp.w,
					h: sp.h,
					ax: sp.ax[0],
					ay: sp.ax[1],
					...sp.anchors ? { anchors: sp.anchors } : {},
					...sp.emissiveCenter ? { emissiveCenter: sp.emissiveCenter } : {},
					...sp.emissivePower !== void 0 ? { emissivePower: sp.emissivePower } : {},
					...item.meta
				};
			}
			return {
				page: pageIdx,
				width,
				height,
				rgba,
				...normalRgba ? { normalRgba } : {},
				...emissiveRgba ? { emissiveRgba } : {},
				toPng: () => encodePngRgba(width, height, rgba),
				toPng8: (maxColors = 256) => encodePng8Rgba(width, height, rgba, maxColors),
				toNormalPng: () => normalRgba ? encodePngRgba(width, height, normalRgba) : null,
				toEmissivePng: () => emissiveRgba ? encodePngRgba(width, height, emissiveRgba) : null
			};
		});
		const p0 = pages[0];
		const trimSavedRatio = untrimmedArea > 0 ? round10(Math.max(0, 1 - trimmedArea / untrimmedArea) * 100) / 100 : 0;
		const json = {
			scale: view.scale,
			yaw: view.yaw,
			pitch: view.pitch,
			size: [p0.width, p0.height],
			...isMultiPage ? { pageSizes: pages.map((pg) => [pg.width, pg.height]) } : {},
			frames
		};
		return {
			width: p0.width,
			height: p0.height,
			rgba: p0.rgba,
			...p0.normalRgba ? { normalRgba: p0.normalRgba } : {},
			...p0.emissiveRgba ? { emissiveRgba: p0.emissiveRgba } : {},
			pages,
			json,
			trimSavedRatio,
			toPng: p0.toPng,
			toPng8: p0.toPng8,
			toNormalPng: p0.toNormalPng,
			toEmissivePng: p0.toEmissivePng
		};
	}
	function bakeGroups(groups, opts = {}) {
		var _opts$only;
		const byGroup = {};
		const items = [];
		const only = (_opts$only = opts.only) !== null && _opts$only !== void 0 ? _opts$only : null;
		for (const [groupName, defs] of Object.entries(groups)) {
			const list = [];
			for (const def of defs) {
				if (only && !only.some((o) => o === groupName || def.name === o || def.name.startsWith(`${o}/`) || def.name.startsWith(`${o}:`))) continue;
				for (const it of bakeDef(def)) {
					list.push(it);
					items.push(it);
				}
			}
			if (list.length) byGroup[groupName] = list;
		}
		return {
			atlas: packAtlas(items, {
				width: opts.atlasWidth,
				maxHeight: opts.maxAtlasHeight,
				gap: opts.gap
			}),
			items,
			byGroup
		};
	}
	return {
		view,
		renderer,
		scene,
		camera,
		sun,
		hemi,
		fill,
		renderSprite,
		bakeDef,
		bakeEquipment,
		bakeGroups,
		packAtlas,
		dispose() {
			var _normalMat$dispose, _depthHoldoutMat$disp;
			(_normalMat$dispose = normalMat.dispose) === null || _normalMat$dispose === void 0 ? void 0 : _normalMat$dispose.call(normalMat);
			(_depthHoldoutMat$disp = depthHoldoutMat.dispose) === null || _depthHoldoutMat$disp === void 0 ? void 0 : _depthHoldoutMat$disp.call(depthHoldoutMat);
			if (ownsRenderer) renderer.dispose();
		}
	};
}
function toStageFrameMeta(r) {
	return {
		ax: r.ax,
		ay: r.ay,
		anchors: r.anchors,
		emissiveCenter: r.emissiveCenter,
		emissivePower: r.emissivePower,
		char: typeof r.char === "string" ? r.char : void 0,
		actor: typeof r.actor === "string" ? r.actor : void 0,
		clip: typeof r.clip === "string" ? r.clip : void 0,
		dir: typeof r.dir === "number" || typeof r.dir === "string" ? r.dir : void 0,
		frame: typeof r.frame === "number" ? r.frame : void 0,
		frames: typeof r.frames === "number" ? r.frames : void 0,
		loop: typeof r.loop === "boolean" ? r.loop : void 0
	};
}
function registerThreeAtlasOnStage(scene, textureKey, atlas, createCanvas, options) {
	var _scene$anims;
	if (!scene.textures.exists(textureKey)) {
		const tex = scene.textures.addCanvas(textureKey, writeRgbaToCanvas(atlas, createCanvas));
		if (tex) {
			var _tex$addSource, _r$page;
			for (let p = 1; p < atlas.pages.length; p++) (_tex$addSource = tex.addSource) === null || _tex$addSource === void 0 ? void 0 : _tex$addSource.call(tex, writeRgbaToCanvas(atlas.pages[p], createCanvas));
			tex.atlasYaw = atlas.json.yaw;
			tex.atlasPitch = atlas.json.pitch;
			tex.atlasScale = atlas.json.scale;
			for (const [name, r] of Object.entries(atlas.json.frames)) tex.add(name, (_r$page = r.page) !== null && _r$page !== void 0 ? _r$page : 0, r.x, r.y, r.w, r.h, toStageFrameMeta(r));
		}
	}
	const normalKey = `${textureKey}_normal`;
	if (atlas.normalRgba && !scene.textures.exists(normalKey)) {
		const nTex = scene.textures.addCanvas(normalKey, writeRgbaToCanvas({
			width: atlas.width,
			height: atlas.height,
			rgba: atlas.normalRgba
		}, createCanvas));
		if (nTex) {
			var _r$page2;
			for (let p = 1; p < atlas.pages.length; p++) {
				var _nTex$addSource;
				const pg = atlas.pages[p];
				if (pg.normalRgba) (_nTex$addSource = nTex.addSource) === null || _nTex$addSource === void 0 ? void 0 : _nTex$addSource.call(nTex, writeRgbaToCanvas({
					width: pg.width,
					height: pg.height,
					rgba: pg.normalRgba
				}, createCanvas));
			}
			nTex.atlasYaw = atlas.json.yaw;
			nTex.atlasPitch = atlas.json.pitch;
			nTex.atlasScale = atlas.json.scale;
			for (const [name, r] of Object.entries(atlas.json.frames)) nTex.add(name, (_r$page2 = r.page) !== null && _r$page2 !== void 0 ? _r$page2 : 0, r.x, r.y, r.w, r.h, toStageFrameMeta(r));
		}
	}
	const emissiveKey = `${textureKey}_emissive`;
	if (atlas.emissiveRgba && !scene.textures.exists(emissiveKey)) {
		const eTex = scene.textures.addCanvas(emissiveKey, writeRgbaToCanvas({
			width: atlas.width,
			height: atlas.height,
			rgba: atlas.emissiveRgba
		}, createCanvas));
		if (eTex) {
			var _r$page3;
			for (let p = 1; p < atlas.pages.length; p++) {
				var _eTex$addSource;
				const pg = atlas.pages[p];
				if (pg.emissiveRgba) (_eTex$addSource = eTex.addSource) === null || _eTex$addSource === void 0 ? void 0 : _eTex$addSource.call(eTex, writeRgbaToCanvas({
					width: pg.width,
					height: pg.height,
					rgba: pg.emissiveRgba
				}, createCanvas));
			}
			eTex.atlasYaw = atlas.json.yaw;
			eTex.atlasPitch = atlas.json.pitch;
			eTex.atlasScale = atlas.json.scale;
			for (const [name, r] of Object.entries(atlas.json.frames)) eTex.add(name, (_r$page3 = r.page) !== null && _r$page3 !== void 0 ? _r$page3 : 0, r.x, r.y, r.w, r.h, toStageFrameMeta(r));
		}
	}
	if ((options === null || options === void 0 ? void 0 : options.createAnims) && typeof ((_scene$anims = scene.anims) === null || _scene$anims === void 0 ? void 0 : _scene$anims.createFromAtlas) === "function") scene.anims.createFromAtlas(textureKey, {
		defaultFrameRate: options.defaultFrameRate,
		defaultRepeat: options.defaultRepeat,
		clips: options.clips
	});
}
/** Saturated saturated stylized material color palette (warm woods, lush greens, cool stones, glowing fire/gold). */
const THREE_CRAFT_PALETTE = {
	wood: 0xa56c3c,
	woodDark: 7620650,
	woodDeep: 4992796,
	woodLight: 0xc89256,
	woodPale: 0xe6c084,
	bark: 9067578,
	barkDark: 6307882,
	barkGrey: 9272166,
	barkGreyDark: 7101774,
	palmTrunk: 0xb07d4c,
	palmRing: 8411194,
	dry: 0xc09a62,
	dryDark: 9728074,
	leaf: 5678650,
	leafLight: 8964170,
	leafDark: 3768368,
	pine: 3969106,
	pineLight: 6075490,
	pineDark: 2781252,
	palm: 5154362,
	palmLight: 8307782,
	palmDark: 3440686,
	grass: 7125050,
	grassLight: 0x98d24c,
	grassDark: 4690990,
	stone: 0x9a9da2,
	stoneDark: 7369850,
	stoneLight: 0xbfc3c8,
	slate: 6184036,
	slateDark: 4605004,
	slateLight: 8421e3,
	iron: 8358036,
	ironDark: 5199456,
	ironLight: 0xbcc4ce,
	ore: 0xd8752a,
	oreLight: 0xf09a3c,
	oreDark: 0xa9521f,
	rope: 0xd0ac6c,
	ropeDark: 0xa5824e,
	clay: 0xb86a42,
	clayDark: 9325616,
	berry: 0xe2262e,
	berryDark: 0xa8161f,
	fireRed: 0xf2501c,
	fireOrange: 0xff9a1e,
	fireYellow: 0xffe04a,
	ember: 0xff6a1a,
	ash: 3880242,
	char: 4864560,
	gold: 0xf0c23a,
	goldDark: 0xb8862a,
	blueprint: 4160720,
	paper: 0xf0e8d2,
	glass: 0xffdc6a,
	venom: 8118346,
	cloth: 3107388,
	bone: 0xece4d0
};
/** Zero-addon vertex welding for smooth subdivided blobs (`sblob`), eliminating `three/addons` import! */
function weldGeometryVertices(THREE, geo, tolerance = 1e-4) {
	const pos = geo.attributes.position;
	const inv = 1 / tolerance;
	const map = /* @__PURE__ */ new Map();
	const uniquePos = [];
	const indices = [];
	const getIndex = (i) => {
		const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
		const key = `${Math.round(x * inv)},${Math.round(y * inv)},${Math.round(z * inv)}`;
		let idx = map.get(key);
		if (idx === void 0) {
			idx = uniquePos.length / 3;
			uniquePos.push(x, y, z);
			map.set(key, idx);
		}
		return idx;
	};
	if (geo.index) {
		const arr = geo.index.array;
		for (let i = 0; i < geo.index.count; i++) indices.push(getIndex(arr[i]));
	} else for (let i = 0; i < pos.count; i++) indices.push(getIndex(i));
	const out = new THREE.BufferGeometry();
	out.setAttribute("position", new THREE.Float32BufferAttribute(uniquePos, 3));
	out.setIndex(indices);
	out.computeVertexNormals();
	return out;
}
/**
* Create the complete procedural 3D modelling kit (`box`, `cyl`, `cone`, `ball`, `limb`, `blob`, `sblob`,
* `tube`, `stick`, `blade`, `frond`, `starCone`, `flame`, `log`, `torus`, `prism`, `beam`, `bar`, `face`, `icon`, ...).
* Note: `at(obj, x, y, z)` preserves `obj.rotation` when `rx/ry/rz` are omitted (eliminating the rotation-wipe pitfall!).
*/
function createThreeKit(THREE) {
	const TAU = Math.PI * 2;
	const UP = new THREE.Vector3(0, 1, 0);
	const CAM_RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
	const CAM_UP = new THREE.Vector3(.3536, .866, -.3536);
	function rng(seed) {
		let s = seed >>> 0;
		return () => {
			s = s + 0x6d2b79f5 >>> 0;
			let t = s;
			t = Math.imul(t ^ t >>> 15, t | 1);
			t ^= t + Math.imul(t ^ t >>> 7, t | 61);
			return ((t ^ t >>> 14) >>> 0) / 4294967296;
		};
	}
	function mat(color, opts = {}) {
		var _opts$rough, _opts$flat, _opts$emissive, _opts$emissiveIntensi;
		return new THREE.MeshStandardMaterial({
			color,
			roughness: (_opts$rough = opts.rough) !== null && _opts$rough !== void 0 ? _opts$rough : .86,
			metalness: 0,
			flatShading: (_opts$flat = opts.flat) !== null && _opts$flat !== void 0 ? _opts$flat : false,
			emissive: (_opts$emissive = opts.emissive) !== null && _opts$emissive !== void 0 ? _opts$emissive : 0,
			emissiveIntensity: (_opts$emissiveIntensi = opts.emissiveIntensity) !== null && _opts$emissiveIntensi !== void 0 ? _opts$emissiveIntensi : 1,
			...opts.side !== void 0 ? { side: opts.side } : THREE.FrontSide !== void 0 ? { side: THREE.FrontSide } : {}
		});
	}
	function mk(geo, colorOrMat, opts) {
		const m = new THREE.Mesh(geo, typeof colorOrMat === "number" ? mat(colorOrMat, opts) : colorOrMat);
		m.castShadow = true;
		m.receiveShadow = true;
		return m;
	}
	function group(...children) {
		const g = new THREE.Group();
		for (const c of children) if (c) g.add(c);
		return g;
	}
	/** Set `obj.position` and (only when `rx/ry/rz` are passed!) `obj.rotation`. */
	function at(obj, x, y, z, rx, ry, rz) {
		obj.position.set(x, y, z);
		if (rx !== void 0 || ry !== void 0 || rz !== void 0) obj.rotation.set(rx !== null && rx !== void 0 ? rx : 0, ry !== null && ry !== void 0 ? ry : 0, rz !== null && rz !== void 0 ? rz : 0);
		return obj;
	}
	function box(w, h, d, color, opts) {
		return mk(new THREE.BoxGeometry(w, h, d), color, opts);
	}
	function cyl(rTop, rBottom, h, color, opts = {}) {
		var _opts$seg;
		return mk(new THREE.CylinderGeometry(rTop, rBottom, h, (_opts$seg = opts.seg) !== null && _opts$seg !== void 0 ? _opts$seg : 10), color, opts);
	}
	function cone(r, h, color, opts = {}) {
		var _opts$seg2;
		return mk(new THREE.ConeGeometry(r, h, (_opts$seg2 = opts.seg) !== null && _opts$seg2 !== void 0 ? _opts$seg2 : 10), color, opts);
	}
	function ball(r, color, opts = {}) {
		var _opts$seg3, _opts$sx, _opts$sy, _opts$sz;
		const seg = (_opts$seg3 = opts.seg) !== null && _opts$seg3 !== void 0 ? _opts$seg3 : 14;
		const m = mk(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * .7))), color, opts);
		m.scale.set((_opts$sx = opts.sx) !== null && _opts$sx !== void 0 ? _opts$sx : 1, (_opts$sy = opts.sy) !== null && _opts$sy !== void 0 ? _opts$sy : 1, (_opts$sz = opts.sz) !== null && _opts$sz !== void 0 ? _opts$sz : 1);
		return m;
	}
	function limb(r, len, color, opts) {
		const g = new THREE.CapsuleGeometry(r, Math.max(.01, len - 2 * r), 4, 10);
		g.translate(0, -len / 2, 0);
		return mk(g, color, opts);
	}
	function blob(r, color, opts = {}) {
		var _opts$detail, _opts$seed, _opts$bump, _opts$sx2, _opts$sy2, _opts$sz2;
		const g = new THREE.IcosahedronGeometry(r, (_opts$detail = opts.detail) !== null && _opts$detail !== void 0 ? _opts$detail : 2);
		const rand = rng((_opts$seed = opts.seed) !== null && _opts$seed !== void 0 ? _opts$seed : 1);
		const bump = (_opts$bump = opts.bump) !== null && _opts$bump !== void 0 ? _opts$bump : .22;
		const p = g.attributes.position;
		const seen = /* @__PURE__ */ new Map();
		for (let i = 0; i < p.count; i++) {
			const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
			let k = seen.get(key);
			if (k === void 0) {
				k = 1 + (rand() - .5) * 2 * bump;
				seen.set(key, k);
			}
			p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
		}
		g.computeVertexNormals();
		const m = mk(g, color, opts);
		m.scale.set((_opts$sx2 = opts.sx) !== null && _opts$sx2 !== void 0 ? _opts$sx2 : 1, (_opts$sy2 = opts.sy) !== null && _opts$sy2 !== void 0 ? _opts$sy2 : 1, (_opts$sz2 = opts.sz) !== null && _opts$sz2 !== void 0 ? _opts$sz2 : 1);
		return m;
	}
	function sblob(r, color, opts = {}) {
		var _opts$detail2, _opts$seed2, _opts$bump2, _opts$sx3, _opts$sy3, _opts$sz3;
		let g = new THREE.IcosahedronGeometry(r, (_opts$detail2 = opts.detail) !== null && _opts$detail2 !== void 0 ? _opts$detail2 : 2);
		g.deleteAttribute("normal");
		g.deleteAttribute("uv");
		g = weldGeometryVertices(THREE, g, 1e-4);
		const rand = rng((_opts$seed2 = opts.seed) !== null && _opts$seed2 !== void 0 ? _opts$seed2 : 1);
		const bump = (_opts$bump2 = opts.bump) !== null && _opts$bump2 !== void 0 ? _opts$bump2 : .2;
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const k = 1 + (rand() - .5) * 2 * bump;
			p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
		}
		g.computeVertexNormals();
		const m = mk(g, color, opts);
		m.scale.set((_opts$sx3 = opts.sx) !== null && _opts$sx3 !== void 0 ? _opts$sx3 : 1, (_opts$sy3 = opts.sy) !== null && _opts$sy3 !== void 0 ? _opts$sy3 : 1, (_opts$sz3 = opts.sz) !== null && _opts$sz3 !== void 0 ? _opts$sz3 : 1);
		return m;
	}
	function tube(points, r0, r1, color, opts = {}) {
		var _opts$seg4;
		const seg = (_opts$seg4 = opts.seg) !== null && _opts$seg4 !== void 0 ? _opts$seg4 : 8;
		const curve = new THREE.CatmullRomCurve3(points.map((pt) => new THREE.Vector3(pt[0], pt[1], pt[2])));
		const tubSeg = Math.max(6, points.length * 4);
		const g = new THREE.TubeGeometry(curve, tubSeg, 1, seg, false);
		const p = g.attributes.position;
		const c = new THREE.Vector3();
		for (let i = 0; i < p.count; i++) {
			const t = Math.min(1, Math.floor(i / (seg + 1)) / Math.max(1, tubSeg));
			curve.getPointAt(t, c);
			const r = r0 + (r1 - r0) * t;
			p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r);
		}
		g.computeVertexNormals();
		return mk(g, color, opts);
	}
	function blade(len, width, thick, color, opts = {}) {
		var _opts$droop, _opts$seg5;
		const droop = (_opts$droop = opts.droop) !== null && _opts$droop !== void 0 ? _opts$droop : .5;
		const g = new THREE.BoxGeometry(width, thick, len, 1, 1, (_opts$seg5 = opts.seg) !== null && _opts$seg5 !== void 0 ? _opts$seg5 : 5);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const z = p.getZ(i) + len / 2;
			const t = z / len;
			p.setZ(i, z);
			p.setY(i, p.getY(i) - droop * len * t * t);
			p.setX(i, p.getX(i) * (1 - .75 * t * t));
		}
		g.computeVertexNormals();
		return mk(g, color, opts);
	}
	function frond(len, width, color, opts = {}) {
		var _opts$droop2, _opts$fold, _opts$seg6, _opts$serrate;
		const droop = (_opts$droop2 = opts.droop) !== null && _opts$droop2 !== void 0 ? _opts$droop2 : .55;
		const fold = (_opts$fold = opts.fold) !== null && _opts$fold !== void 0 ? _opts$fold : .22;
		const seg = (_opts$seg6 = opts.seg) !== null && _opts$seg6 !== void 0 ? _opts$seg6 : 9;
		const serrate = (_opts$serrate = opts.serrate) !== null && _opts$serrate !== void 0 ? _opts$serrate : 0;
		const pos = [];
		const idx = [];
		for (let i = 0; i <= seg; i++) {
			const t = i / seg;
			const z = len * t * (1 - .22 * droop * t);
			const y = -droop * len * t * t;
			let w = width / 2 * Math.pow(Math.sin(Math.PI * Math.pow(t, .7)), .75);
			if (serrate && i % 2 === 1 && i < seg) w *= 1 - serrate;
			pos.push(-w, y + fold * w, z, 0, y, z, w, y + fold * w, z);
		}
		for (let i = 0; i < seg; i++) {
			const a = i * 3, b = a + 3;
			idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
		g.setIndex(idx);
		g.computeVertexNormals();
		return mk(g, color, {
			side: THREE.DoubleSide,
			...opts
		});
	}
	function flame(h, r, color, opts = {}) {
		var _opts$seg7, _opts$bend, _opts$bendZ, _opts$glow;
		const seg = (_opts$seg7 = opts.seg) !== null && _opts$seg7 !== void 0 ? _opts$seg7 : 12;
		const bend = (_opts$bend = opts.bend) !== null && _opts$bend !== void 0 ? _opts$bend : 0;
		const bendZ = (_opts$bendZ = opts.bendZ) !== null && _opts$bendZ !== void 0 ? _opts$bendZ : 0;
		const pts = [];
		for (let i = 0; i <= seg; i++) {
			const t = i / seg;
			pts.push(new THREE.Vector2(Math.max(.001, r * Math.sin(Math.PI * Math.pow(t, .62)) * (1 - .3 * t)), h * t));
		}
		const g = new THREE.LatheGeometry(pts, 12);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const k = Math.pow(p.getY(i) / h, 2);
			p.setX(i, p.getX(i) + bend * k);
			p.setZ(i, p.getZ(i) + bendZ * k);
		}
		g.computeVertexNormals();
		return mk(g, color, {
			emissive: color,
			emissiveIntensity: (_opts$glow = opts.glow) !== null && _opts$glow !== void 0 ? _opts$glow : .7,
			rough: 1,
			...opts
		});
	}
	function log(r, len, color = THREE_CRAFT_PALETTE.bark, opts = {}) {
		var _opts$seg8;
		const seg = (_opts$seg8 = opts.seg) !== null && _opts$seg8 !== void 0 ? _opts$seg8 : 10;
		const g = group(cyl(r, r, len, color, { seg }));
		if (opts.caps !== false) {
			var _opts$cap, _opts$heart;
			const capCol = (_opts$cap = opts.cap) !== null && _opts$cap !== void 0 ? _opts$cap : THREE_CRAFT_PALETTE.woodPale;
			const heartCol = (_opts$heart = opts.heart) !== null && _opts$heart !== void 0 ? _opts$heart : THREE_CRAFT_PALETTE.woodLight;
			for (const s of [-1, 1]) {
				g.add(at(cyl(r * .93, r * .93, .6, capCol, { seg }), 0, s * (len / 2 + .1), 0));
				g.add(at(cyl(r * .5, r * .5, .6, heartCol, { seg }), 0, s * (len / 2 + .3), 0));
			}
		}
		return g;
	}
	function torus(R, r, color, opts = {}) {
		var _opts$tube, _opts$seg9, _opts$arc;
		const geo = new THREE.TorusGeometry(R, r, (_opts$tube = opts.tube) !== null && _opts$tube !== void 0 ? _opts$tube : 8, (_opts$seg9 = opts.seg) !== null && _opts$seg9 !== void 0 ? _opts$seg9 : 20, (_opts$arc = opts.arc) !== null && _opts$arc !== void 0 ? _opts$arc : TAU);
		geo.rotateX(Math.PI / 2);
		return mk(geo, color, opts);
	}
	function prism(pts, depth, color, opts = {}) {
		const s = new THREE.Shape();
		pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {
			depth,
			bevelEnabled: false,
			curveSegments: 8
		});
		g.translate(0, 0, -depth / 2);
		if (opts.warp) {
			const p = g.attributes.position;
			for (let i = 0; i < p.count; i++) {
				const [nx, ny, nz] = opts.warp(p.getX(i), p.getY(i), p.getZ(i));
				p.setXYZ(i, nx, ny, nz);
			}
		}
		g.computeVertexNormals();
		return mk(g, color, {
			flat: true,
			...opts
		});
	}
	function span(obj, a, b) {
		const va = new THREE.Vector3(a[0], a[1], a[2]);
		const d = new THREE.Vector3(b[0], b[1], b[2]).sub(va);
		obj.position.copy(va);
		obj.position.addScaledVector(d, .5);
		obj.quaternion.setFromUnitVectors(UP, d.clone().normalize());
		return obj;
	}
	function beam(a, b, r, color, opts = {}) {
		return span(cyl(r, r, new THREE.Vector3(b[0], b[1], b[2]).sub(new THREE.Vector3(a[0], a[1], a[2])).length(), color, {
			seg: 7,
			...opts
		}), a, b);
	}
	function bar(a, b, w, color, opts = {}) {
		return span(box(w, new THREE.Vector3(b[0], b[1], b[2]).sub(new THREE.Vector3(a[0], a[1], a[2])).length(), w, color, opts), a, b);
	}
	function logBetween(a, b, r, color = THREE_CRAFT_PALETTE.bark) {
		return span(log(r, new THREE.Vector3(b[0], b[1], b[2]).sub(new THREE.Vector3(a[0], a[1], a[2])).length(), color), a, b);
	}
	function frameBox(w, h, d, y = h / 2) {
		const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
		m.visible = false;
		m.position.y = y;
		return m;
	}
	function face(obj, yaw = 0) {
		obj.rotation.y = -Math.PI / 4 + yaw;
		return obj;
	}
	function centre(obj) {
		const v = new THREE.Vector3();
		let x0 = 1e400, x1 = -1e400, y0 = 1e400, y1 = -1e400;
		obj.updateMatrixWorld(true);
		obj.traverse((o) => {
			if (!o.isMesh || !o.visible || !o.geometry) return;
			const p = o.geometry.attributes.position;
			for (let i = 0; i < p.count; i++) {
				v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
				const sx = v.dot(CAM_RIGHT), sy = v.dot(CAM_UP);
				if (sx < x0) x0 = sx;
				if (sx > x1) x1 = sx;
				if (sy < y0) y0 = sy;
				if (sy > y1) y1 = sy;
			}
		});
		if (Number.isFinite(x0)) {
			obj.position.addScaledVector(CAM_RIGHT, -(x0 + x1) / 2);
			obj.position.addScaledVector(CAM_UP, -(y0 + y1) / 2);
			obj.updateMatrixWorld(true);
		}
		return obj;
	}
	function icon(obj, opts = {}) {
		var _opts$tilt, _opts$scale, _opts$yaw2;
		const g = new THREE.Group();
		obj.rotation.z = (_opts$tilt = opts.tilt) !== null && _opts$tilt !== void 0 ? _opts$tilt : 0;
		obj.scale.setScalar((_opts$scale = opts.scale) !== null && _opts$scale !== void 0 ? _opts$scale : 1);
		g.add(obj);
		g.rotation.y = -Math.PI / 4 + ((_opts$yaw2 = opts.yaw) !== null && _opts$yaw2 !== void 0 ? _opts$yaw2 : 0);
		return centre(g);
	}
	return {
		C: THREE_CRAFT_PALETTE,
		TAU,
		rng,
		mat,
		mk,
		group,
		at,
		box,
		cyl,
		cone,
		ball,
		limb,
		blob,
		sblob,
		tube,
		blade,
		frond,
		flame,
		log,
		torus,
		prism,
		span,
		beam,
		bar,
		logBetween,
		frameBox,
		face,
		centre,
		icon
	};
}
function createThreeCharKit(THREE) {
	const kit = createThreeKit(THREE);
	const { TAU, at, ball, box, cyl, group, limb, mk } = kit;
	const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
	function cap(r, color, opts = {}) {
		var _opts$seg10, _opts$theta, _opts$sy4;
		const m = mk(new THREE.SphereGeometry(r, (_opts$seg10 = opts.seg) !== null && _opts$seg10 !== void 0 ? _opts$seg10 : 16, 8, 0, TAU, 0, Math.PI * ((_opts$theta = opts.theta) !== null && _opts$theta !== void 0 ? _opts$theta : .55)), color, opts);
		m.scale.y = (_opts$sy4 = opts.sy) !== null && _opts$sy4 !== void 0 ? _opts$sy4 : 1;
		return m;
	}
	function ring(R, tubeR, color, opts = {}) {
		var _opts$tilt2;
		const m = mk(new THREE.TorusGeometry(R, tubeR, 8, 22), color, opts);
		m.rotation.x = Math.PI / 2 - ((_opts$tilt2 = opts.tilt) !== null && _opts$tilt2 !== void 0 ? _opts$tilt2 : 0);
		return m;
	}
	function rag(w, len, thick, color, opts = {}) {
		var _opts$taper;
		const taper = (_opts$taper = opts.taper) !== null && _opts$taper !== void 0 ? _opts$taper : .35;
		const g = new THREE.BoxGeometry(w, len, thick, 1, 3, 1);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const t = .5 - p.getY(i) / len;
			p.setX(i, p.getX(i) * (1 - taper * t));
			p.setZ(i, p.getZ(i) + Math.sin(t * 2.4) * thick * .6);
		}
		g.translate(0, -len / 2, 0);
		g.computeVertexNormals();
		return mk(g, color, opts);
	}
	function spike(r, h, color, opts) {
		const g = new THREE.ConeGeometry(r, h, 6);
		g.translate(0, h / 2, 0);
		return mk(g, color, opts);
	}
	function solveLeg(d, hips, [dz = 0, lift = 0]) {
		const h = Math.max(1, d.thigh + d.shin + d.sole + hips[1] - lift);
		const dist = Math.min(Math.hypot(h, dz), d.thigh + d.shin - .02);
		const knee = Math.acos(clamp((d.thigh ** 2 + d.shin ** 2 - dist ** 2) / (2 * d.thigh * d.shin), -1, 1));
		return [-(Math.atan2(dz, h) + Math.acos(clamp((d.thigh ** 2 + dist ** 2 - d.shin ** 2) / (2 * d.thigh * dist), -1, 1))), Math.PI - knee];
	}
	function humanoid(s) {
		const root = new THREE.Group();
		const hips = new THREE.Group();
		hips.position.y = s.hipY;
		const torso = new THREE.Group();
		torso.position.y = s.waist;
		const head = new THREE.Group();
		head.position.y = s.headY;
		const c = s.colors;
		const side = (sgn) => {
			var _ref, _ref2, _c$fore, _c$hand, _c$thigh, _c$shin;
			const arm = new THREE.Group();
			arm.position.set(sgn * s.shoulderW, s.shoulderY, 0);
			const fore = new THREE.Group();
			fore.position.y = -s.upper;
			const hand = new THREE.Group();
			hand.position.y = -s.fore;
			arm.add(fore);
			fore.add(hand);
			const sleeve = (_ref = (_ref2 = sgn > 0 ? c.sleeveL : c.sleeveR) !== null && _ref2 !== void 0 ? _ref2 : c.sleeve) !== null && _ref !== void 0 ? _ref : c.skin;
			arm.add(ball(s.armR * 1.16, sleeve));
			arm.add(at(limb(s.armR, s.upper + 2 * s.armR, sleeve), 0, s.armR, 0));
			fore.add(at(limb(s.foreR, s.fore + 2 * s.foreR, (_c$fore = c.fore) !== null && _c$fore !== void 0 ? _c$fore : c.skin), 0, s.foreR, 0));
			hand.add(ball(s.handR, (_c$hand = c.hand) !== null && _c$hand !== void 0 ? _c$hand : c.skin));
			const leg = new THREE.Group();
			leg.position.set(sgn * s.hipW, s.pelvisY, 0);
			const shin = new THREE.Group();
			shin.position.y = -s.thigh;
			const foot = new THREE.Group();
			foot.position.y = -s.shin;
			leg.add(shin);
			shin.add(foot);
			leg.add(at(limb(s.legR, s.thigh + 2 * s.legR, (_c$thigh = c.thigh) !== null && _c$thigh !== void 0 ? _c$thigh : c.pants), 0, s.legR, 0));
			shin.add(at(limb(s.shinR, s.shin - 2 + 2 * s.shinR, (_c$shin = c.shin) !== null && _c$shin !== void 0 ? _c$shin : c.pants), 0, s.shinR, 0));
			return {
				arm,
				fore,
				hand,
				leg,
				shin,
				foot
			};
		};
		const L = side(1), R = side(-1);
		torso.add(head, L.arm, R.arm);
		hips.add(torso, L.leg, R.leg);
		root.add(hips);
		const pelvis = at(cyl(s.pelvisR, s.pelvisR * .9, s.pelvisH, c.pants), 0, s.pelvisY + s.pelvisH * .32, 0);
		pelvis.scale.z = s.depth * 1.04;
		hips.add(pelvis);
		const chest = at(cyl(s.chestR, s.waistR, s.torsoH, c.shirt), 0, s.torsoH / 2, 0);
		chest.scale.z = s.depth;
		torso.add(chest);
		if (s.belt !== void 0) {
			var _s$beltH;
			const bh = (_s$beltH = s.beltH) !== null && _s$beltH !== void 0 ? _s$beltH : 2;
			const belt = at(cyl(s.waistR + .45, s.waistR + .45, bh, s.belt), 0, bh / 2, 0);
			belt.scale.z = s.depth * 1.04;
			torso.add(belt);
		}
		return {
			root,
			rig: {
				root,
				hips,
				torso,
				head,
				armL: L.arm,
				foreL: L.fore,
				handL: L.hand,
				armR: R.arm,
				foreR: R.fore,
				handR: R.hand,
				legL: L.leg,
				shinL: L.shin,
				footL: L.foot,
				legR: R.leg,
				shinR: R.shin,
				footR: R.foot,
				dim: s
			}
		};
	}
	const REST = {
		hips: [
			0,
			0,
			0,
			0,
			0,
			0
		],
		torso: [
			0,
			0,
			0
		],
		head: [
			0,
			0,
			0
		],
		armL: [
			0,
			0,
			.14
		],
		foreL: [-.12],
		armR: [
			0,
			0,
			-.14
		],
		foreR: [-.12],
		legL: [
			0,
			0,
			0
		],
		shinL: [0],
		footL: [0],
		legR: [
			0,
			0,
			0
		],
		shinR: [0],
		footR: [0],
		tail: [0, 0]
	};
	function apply(rig, pose) {
		const p = {
			...REST,
			...pose
		};
		const d = rig.dim;
		rig.hips.position.set(p.hips[0], d.hipY + p.hips[1], p.hips[2]);
		rig.hips.rotation.set(p.hips[3], p.hips[4], p.hips[5]);
		rig.torso.rotation.set(p.torso[0], p.torso[1], p.torso[2]);
		rig.head.rotation.set(p.head[0], p.head[1], p.head[2]);
		if (rig.tail) rig.tail.rotation.set(p.tail[0], 0, p.tail[1]);
		for (const s of ["L", "R"]) {
			const arm = p[`arm${s}`];
			const fore = p[`fore${s}`];
			let leg = p[`leg${s}`];
			let shin = p[`shin${s}`];
			let foot = p[`foot${s}`][0];
			const step = p[`step${s}`];
			if (step) {
				const [tx, sx] = solveLeg(d, p.hips, step);
				leg = [
					tx,
					leg[1],
					leg[2]
				];
				shin = [sx];
				foot = -(tx + sx) + Math.min(.5, step[1] * .16);
			}
			rig[`arm${s}`].rotation.set(arm[0], arm[1], arm[2]);
			rig[`fore${s}`].rotation.set(fore[0], 0, 0);
			rig[`leg${s}`].rotation.set(leg[0], leg[1], leg[2]);
			rig[`shin${s}`].rotation.set(shin[0], 0, 0);
			rig[`foot${s}`].rotation.set(foot, 0, 0);
		}
	}
	function gait(phase, o) {
		var _o$strideL, _o$strideR, _o$liftL, _o$liftR, _o$roll, _o$twist, _o$lean, _o$elbow, _o$sway, _o$bob, _o$hipRx, _o$hipRy, _o$headRx, _o$headRz, _o$armL, _o$armL2, _o$armLz, _o$armR, _o$armR2, _o$armRz, _o$elbowR;
		const a = phase * TAU, c = Math.cos(a), s = Math.sin(a);
		const sl = (_o$strideL = o.strideL) !== null && _o$strideL !== void 0 ? _o$strideL : o.stride, sr = (_o$strideR = o.strideR) !== null && _o$strideR !== void 0 ? _o$strideR : o.stride;
		const ll = (_o$liftL = o.liftL) !== null && _o$liftL !== void 0 ? _o$liftL : o.lift, lr = (_o$liftR = o.liftR) !== null && _o$liftR !== void 0 ? _o$liftR : o.lift;
		const roll = (_o$roll = o.roll) !== null && _o$roll !== void 0 ? _o$roll : 0, twist = (_o$twist = o.twist) !== null && _o$twist !== void 0 ? _o$twist : 0, lean = (_o$lean = o.lean) !== null && _o$lean !== void 0 ? _o$lean : 0;
		const elbow = (_o$elbow = o.elbow) !== null && _o$elbow !== void 0 ? _o$elbow : .3;
		return {
			hips: [
				((_o$sway = o.sway) !== null && _o$sway !== void 0 ? _o$sway : 0) * s,
				-((_o$bob = o.bob) !== null && _o$bob !== void 0 ? _o$bob : 1) * (.5 + .5 * Math.cos(2 * a)),
				0,
				(_o$hipRx = o.hipRx) !== null && _o$hipRx !== void 0 ? _o$hipRx : 0,
				((_o$hipRy = o.hipRy) !== null && _o$hipRy !== void 0 ? _o$hipRy : 0) * c,
				roll * s
			],
			torso: [
				lean,
				twist * c,
				-roll * s * .6
			],
			head: [
				(_o$headRx = o.headRx) !== null && _o$headRx !== void 0 ? _o$headRx : -lean * .6,
				-twist * c * .5,
				((_o$headRz = o.headRz) !== null && _o$headRz !== void 0 ? _o$headRz : 0) * s
			],
			stepL: [sl * c, ll * Math.max(0, -s)],
			stepR: [-sr * c, lr * Math.max(0, s)],
			armL: [
				((_o$armL = o.armL) !== null && _o$armL !== void 0 ? _o$armL : .5) * c + ((_o$armL2 = o.armL0) !== null && _o$armL2 !== void 0 ? _o$armL2 : 0),
				0,
				(_o$armLz = o.armLz) !== null && _o$armLz !== void 0 ? _o$armLz : .14
			],
			armR: [
				-((_o$armR = o.armR) !== null && _o$armR !== void 0 ? _o$armR : .5) * c + ((_o$armR2 = o.armR0) !== null && _o$armR2 !== void 0 ? _o$armR2 : 0),
				0,
				(_o$armRz = o.armRz) !== null && _o$armRz !== void 0 ? _o$armRz : -.14
			],
			foreL: [-(elbow + .3 * Math.max(0, -c))],
			foreR: [-((_o$elbowR = o.elbowR) !== null && _o$elbowR !== void 0 ? _o$elbowR : elbow + .3 * Math.max(0, c))]
		};
	}
	function handAnchor(rig) {
		return { hand: rig.handR.getWorldPosition(new THREE.Vector3()) };
	}
	/**
	* Oriented 3D->2D hand socket (`[x, y, angleRad, zBias]`): projects `handR`'s grip origin, local tool-shaft axis
	* (default `[0, 0, 1]` = anatomical thumb/tool shaft axis), and front/back occlusion relative to `hips`!
	*/
	function handSocket(rig, localAxis = [
		0,
		0,
		1
	]) {
		rig.handR.updateMatrixWorld(true);
		rig.hips.updateMatrixWorld(true);
		return { hand: {
			pos: rig.handR.getWorldPosition(new THREE.Vector3()),
			tip: new THREE.Vector3(localAxis[0] * 10, localAxis[1] * 10, localAxis[2] * 10).applyMatrix4(rig.handR.matrixWorld),
			ref: rig.hips.getWorldPosition(new THREE.Vector3())
		} };
	}
	/**
	* Full 2x2 projected 3D->2D hand basis socket (`[x, y, angleRad, zBias, ux, uy, vx, vy]`):
	* projects both the 3D tool-shaft unit vector (`localShaftAxis`, default `[0, 0, 1]`) and orthogonalized
	* blade/transverse unit vector (`localBladeAxis`, default `[0, -1, 0]`) so `@holtjs/stage@>=0.10.0`
	* `syncAttachment` solves exact perspective foreshortening + 45°/30° isometric shear + per-clip wrist angles!
	*/
	function handBasisSocket(rig, localShaftAxis = [
		0,
		0,
		1
	], localBladeAxis = [
		0,
		-1,
		0
	]) {
		rig.handR.updateMatrixWorld(true);
		rig.hips.updateMatrixWorld(true);
		const u = new THREE.Vector3(localShaftAxis[0], localShaftAxis[1], localShaftAxis[2]).normalize();
		const rawV = new THREE.Vector3(localBladeAxis[0], localBladeAxis[1], localBladeAxis[2]);
		rawV.addScaledVector(u, -rawV.dot(u));
		if (rawV.length() < 1e-5) {
			rawV.set(Math.abs(u.y) < .9 ? 0 : 1, Math.abs(u.y) < .9 ? -1 : 0, 0);
			rawV.addScaledVector(u, -rawV.dot(u));
		}
		rawV.normalize();
		return { hand: {
			pos: rig.handR.getWorldPosition(new THREE.Vector3()),
			tip: u.clone().multiplyScalar(10).applyMatrix4(rig.handR.matrixWorld),
			bladeTip: rawV.clone().multiplyScalar(10).applyMatrix4(rig.handR.matrixWorld),
			ref: rig.hips.getWorldPosition(new THREE.Vector3())
		} };
	}
	function boot(d, color) {
		return group(at(box(d.w, d.h, d.d, color), 0, -d.sole + d.h / 2, d.z));
	}
	return {
		...kit,
		cap,
		ring,
		rag,
		spike,
		solveLeg,
		humanoid,
		REST,
		apply,
		gait,
		handAnchor,
		handSocket,
		handBasisSocket,
		boot
	};
}
export { createThreeCharKit as a, three_exports as c, createThreeBaker as i, trimRenderedSprite as l, THREE_DEFAULT_VIEW as n, createThreeKit as o, addSilhouetteOutlineRgba as r, registerThreeAtlasOnStage as s, THREE_CRAFT_PALETTE as t };
