import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { c as parseHexRgb, d as rgbToHex, o as encodePngRgba } from "./pixel-Ca9yOdNe.js";
// src/ai3d.ts
var ai3d_exports = /* @__PURE__ */ __exportAll({
	STYLE_PRESETS_3D: () => STYLE_PRESETS_3D,
	buildStylized3DPrompt: () => buildStylized3DPrompt,
	createCozyChibiVillagerGlb: () => createCozyChibiVillagerGlb,
	createStylizedQuadrupedGlb: () => createStylizedQuadrupedGlb,
	createTripo3DClient: () => createTripo3DClient,
	extractReferenceImagePalette: () => extractReferenceImagePalette,
	inspectGlbBytes3D: () => inspectGlbBytes3D,
	normalizeGlbBytes3D: () => normalizeGlbBytes3D,
	parseChibiCharacterDesignSpec3D: () => parseChibiCharacterDesignSpec3D,
	prepareReferenceImageFor3D: () => prepareReferenceImageFor3D,
	runStylizedCharacterPipeline3D: () => runStylizedCharacterPipeline3D
});
const STYLE_PRESETS_3D = {
	"cozy-island-chibi": {
		id: "cozy-island-chibi",
		label: "Cozy Island Chibi Villager (2.1:1 Rounded Proportions)",
		rigType: "biped",
		targetHeightMeters: 1.35,
		roughnessRange: [.62, .9],
		maxMetalness: .08,
		specularFactor: .35,
		stylePromptPrefix: "cozy life-sim island villager 3D character, adorable 2.1:1 large rounded chibi head-to-body ratio, warm oval button eyes, soft rosy cheeks, rounded pastel matte clay and woven fabric finish, clean toy-like silhouette",
		poseDirective: "full-body front view standing in a symmetric 35-degree A-pose, arms clearly separated from torso, legs slightly apart, flat shoes planted level on ground, no floor pedestal",
		negativePrompt: "photorealistic human skin pores, uncanny realistic proportions, merged arms, touching legs, floating pedestal base, harsh metallic glare, dark horror clutter, motion blur, cropped feet"
	},
	"stylized-quadruped-companion": {
		id: "stylized-quadruped-companion",
		label: "Stylized Quadruped Companion (Wolf / Dog / Fox)",
		rigType: "quadruped",
		targetHeightMeters: .78,
		roughnessRange: [.64, .92],
		maxMetalness: .06,
		specularFactor: .32,
		stylePromptPrefix: "stylized cozy adventure 3D quadruped animal companion, soft sculpted fur clumps, expressive friendly eyes, clean stylized silhouette, warm matte finish",
		poseDirective: "full-body neutral standing 4-legged pose facing forward, all four paws clearly separated and planted flat on ground, tail extended cleanly behind, no ground base",
		negativePrompt: "merged legs, sitting pose, curled tail touching body, pedestal base, photorealistic noisy fur strands, cropped paws"
	},
	"lowpoly-adventure": {
		id: "lowpoly-adventure",
		label: "Clean Stylized Adventure Character",
		rigType: "biped",
		targetHeightMeters: 1.65,
		roughnessRange: [.52, .86],
		maxMetalness: .15,
		specularFactor: .42,
		stylePromptPrefix: "clean stylized 3D adventure game character, crisp readable color blocks, soft hand-painted matte shading, charming proportions",
		poseDirective: "full-body symmetric A-pose, arms and legs cleanly separated for skeletal skinning, no floor stand",
		negativePrompt: "photorealistic noise, pedestal stand, merged fingers, tangled cape touching legs, cropped feet"
	},
	"cozy-island-prop": {
		id: "cozy-island-prop",
		label: "Cozy Island Diorama Prop / Building",
		rigType: "none",
		targetHeightMeters: 1.2,
		roughnessRange: [.58, .88],
		maxMetalness: .12,
		specularFactor: .38,
		stylePromptPrefix: "cozy stylized 3D island game prop, bevelled rounded wood and pastel painted clay edges, warm inviting miniature diorama aesthetic",
		poseDirective: "isolated single 3D object centered on flat bottom base, clean silhouette",
		negativePrompt: "background room, messy wires, realistic grime, cropped edges, thin floating splinters"
	}
};
/** Build a rigging-safe, proportion-locked stylized 3D generation prompt & negative prompt. */
function buildStylized3DPrompt(subject, options = "cozy-island-chibi") {
	var _opts$preset;
	const opts = typeof options === "string" ? { preset: options } : options;
	const preset = STYLE_PRESETS_3D[(_opts$preset = opts.preset) !== null && _opts$preset !== void 0 ? _opts$preset : "cozy-island-chibi"];
	const parts = [preset.stylePromptPrefix];
	if (subject.trim()) parts.push(subject.trim());
	if (opts.extraTraits && opts.extraTraits.length > 0) parts.push(opts.extraTraits.map((t) => t.trim()).filter(Boolean).join(", "));
	if (opts.paletteHint) parts.push(`harmonious color palette featuring ${opts.paletteHint.topHex} headwear/hair, ${opts.paletteHint.midHex} outfit, and ${opts.paletteHint.accentHex} accents`);
	parts.push(preset.poseDirective);
	const neg = opts.customNegativePrompt ? `${preset.negativePrompt}, ${opts.customNegativePrompt}` : preset.negativePrompt;
	return {
		preset,
		prompt: parts.join(", "),
		negativePrompt: neg
	};
}
/** Extract dominant regional colors (hair/hat, outfit, shoes, warm skin, saturated accent) from an RGBA8 reference image. */
function extractReferenceImagePalette(rgba, width, height) {
	if (width <= 0 || height <= 0 || rgba.length < width * height * 4) return {
		topHex: "#6d4c3d",
		midHex: "#5bb5a2",
		lowerHex: "#4f5d75",
		skinHex: "#ffdfc4",
		accentHex: "#f4a261"
	};
	const c0 = [
		rgba[0],
		rgba[1],
		rgba[2]
	];
	const cornerAlpha = rgba[3];
	let minY = height, maxY = -1, minX = width, maxX = -1;
	const isFg = (idx4) => {
		if (rgba[idx4 + 3] < 32) return false;
		if (cornerAlpha >= 245) {
			const dr = Math.abs(rgba[idx4] - c0[0]);
			const dg = Math.abs(rgba[idx4 + 1] - c0[1]);
			const db = Math.abs(rgba[idx4 + 2] - c0[2]);
			if (dr + dg + db < 28) return false;
		}
		return true;
	};
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (isFg((y * width + x) * 4)) {
		if (x < minX) minX = x;
		if (x > maxX) maxX = x;
		if (y < minY) minY = y;
		if (y > maxY) maxY = y;
	}
	if (maxY < minY) {
		minX = 0;
		maxX = width - 1;
		minY = 0;
		maxY = height - 1;
	}
	const spanH = Math.max(1, maxY - minY + 1);
	let topR = 0, topG = 0, topB = 0, topN = 0;
	let midR = 0, midG = 0, midB = 0, midN = 0;
	let lowR = 0, lowG = 0, lowB = 0, lowN = 0;
	let skinR = 0, skinG = 0, skinB = 0, skinN = 0;
	let bestSat = -1;
	let accent = [
		244,
		162,
		97
	];
	for (let y = minY; y <= maxY; y++) {
		const relY = (y - minY) / spanH;
		for (let x = minX; x <= maxX; x++) {
			const i = (y * width + x) * 4;
			if (!isFg(i)) continue;
			const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
			const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
			const sat = mx > 0 ? (mx - mn) / mx : 0;
			if (relY >= .12 && relY <= .55 && r > 135 && g > 95 && b > 70 && r > g && g >= b - 12 && sat < .58) {
				skinR += r;
				skinG += g;
				skinB += b;
				skinN++;
			} else if (relY < .34) {
				topR += r;
				topG += g;
				topB += b;
				topN++;
			} else if (relY < .74) {
				midR += r;
				midG += g;
				midB += b;
				midN++;
			} else {
				lowR += r;
				lowG += g;
				lowB += b;
				lowN++;
			}
			if (sat > bestSat && mx > 64 && mn < 230) {
				bestSat = sat;
				accent = [
					r,
					g,
					b
				];
			}
		}
	}
	const avgHex = (sr, sg, sb, n, fallback) => n > 0 ? rgbToHex([
		Math.round(sr / n),
		Math.round(sg / n),
		Math.round(sb / n)
	]) : fallback;
	return {
		topHex: avgHex(topR, topG, topB, topN, "#6d4c3d"),
		midHex: avgHex(midR, midG, midB, midN, "#5bb5a2"),
		lowerHex: avgHex(lowR, lowG, lowB, lowN, "#4f5d75"),
		skinHex: skinN > 4 ? avgHex(skinR, skinG, skinB, skinN, "#ffdfc4") : "#ffdfc4",
		accentHex: bestSat > .15 ? rgbToHex(accent) : "#f4a261"
	};
}
/**
* Auto-trim, center, and pad an arbitrary reference photo/sketch into a clean `1:1` square studio PNG
* so Image-to-3D generation preserves full head-to-shoe proportions without clipping hats, ears, or feet!
*/
function prepareReferenceImageFor3D(rgba, width, height, options = {}) {
	var _options$targetSize, _options$marginRatio, _options$backgroundRg, _options$backgroundTo, _rgba$, _rgba$2, _rgba$3, _rgba$4;
	const size = Math.max(32, Math.min(2048, ((_options$targetSize = options.targetSize) !== null && _options$targetSize !== void 0 ? _options$targetSize : 512) | 0));
	const margin = Math.max(.04, Math.min(.32, (_options$marginRatio = options.marginRatio) !== null && _options$marginRatio !== void 0 ? _options$marginRatio : .12));
	const bg = (_options$backgroundRg = options.backgroundRgba) !== null && _options$backgroundRg !== void 0 ? _options$backgroundRg : [
		245,
		244,
		240,
		255
	];
	const tol = Math.max(4, (_options$backgroundTo = options.backgroundTolerance) !== null && _options$backgroundTo !== void 0 ? _options$backgroundTo : 24);
	const cornerR = (_rgba$ = rgba[0]) !== null && _rgba$ !== void 0 ? _rgba$ : 255;
	const cornerG = (_rgba$2 = rgba[1]) !== null && _rgba$2 !== void 0 ? _rgba$2 : 255;
	const cornerB = (_rgba$3 = rgba[2]) !== null && _rgba$3 !== void 0 ? _rgba$3 : 255;
	const cornerA = (_rgba$4 = rgba[3]) !== null && _rgba$4 !== void 0 ? _rgba$4 : 0;
	let minX = width, minY = height, maxX = -1, maxY = -1;
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
		var _rgba;
		const i = (y * width + x) * 4;
		if (((_rgba = rgba[i + 3]) !== null && _rgba !== void 0 ? _rgba : 0) < 16) continue;
		if (cornerA >= 245) {
			var _rgba$i, _rgba2, _rgba3;
			if (Math.abs(((_rgba$i = rgba[i]) !== null && _rgba$i !== void 0 ? _rgba$i : 0) - cornerR) + Math.abs(((_rgba2 = rgba[i + 1]) !== null && _rgba2 !== void 0 ? _rgba2 : 0) - cornerG) + Math.abs(((_rgba3 = rgba[i + 2]) !== null && _rgba3 !== void 0 ? _rgba3 : 0) - cornerB) <= tol) continue;
		}
		if (x < minX) minX = x;
		if (x > maxX) maxX = x;
		if (y < minY) minY = y;
		if (y > maxY) maxY = y;
	}
	if (maxX < minX || maxY < minY) {
		minX = 0;
		minY = 0;
		maxX = Math.max(0, width - 1);
		maxY = Math.max(0, height - 1);
	}
	const cropW = Math.max(1, maxX - minX + 1);
	const cropH = Math.max(1, maxY - minY + 1);
	const innerSpan = Math.max(8, Math.round(size * (1 - margin * 2)));
	const scale = Math.min(innerSpan / cropW, innerSpan / cropH);
	const dstW = Math.max(1, Math.round(cropW * scale));
	const dstH = Math.max(1, Math.round(cropH * scale));
	const offX = Math.floor((size - dstW) * .5);
	const offY = Math.floor((size - dstH) * .5);
	const out = new Uint8Array(size * size * 4);
	for (let p = 0; p < out.length; p += 4) {
		out[p] = bg[0];
		out[p + 1] = bg[1];
		out[p + 2] = bg[2];
		out[p + 3] = bg[3];
	}
	for (let dy = 0; dy < dstH; dy++) {
		const sy = minY + (dy + .5) / dstH * cropH - .5;
		const y0 = Math.max(minY, Math.min(maxY, Math.floor(sy)));
		const y1 = Math.max(minY, Math.min(maxY, y0 + 1));
		const ty = Math.max(0, Math.min(1, sy - y0));
		for (let dx = 0; dx < dstW; dx++) {
			const sx = minX + (dx + .5) / dstW * cropW - .5;
			const x0 = Math.max(minX, Math.min(maxX, Math.floor(sx)));
			const x1 = Math.max(minX, Math.min(maxX, x0 + 1));
			const tx = Math.max(0, Math.min(1, sx - x0));
			const i00 = (y0 * width + x0) * 4;
			const i10 = (y0 * width + x1) * 4;
			const i01 = (y1 * width + x0) * 4;
			const i11 = (y1 * width + x1) * 4;
			const sampleC = (c) => {
				var _rgba4, _rgba5, _rgba6, _rgba7;
				return (((_rgba4 = rgba[i00 + c]) !== null && _rgba4 !== void 0 ? _rgba4 : 0) * (1 - tx) + ((_rgba5 = rgba[i10 + c]) !== null && _rgba5 !== void 0 ? _rgba5 : 0) * tx) * (1 - ty) + (((_rgba6 = rgba[i01 + c]) !== null && _rgba6 !== void 0 ? _rgba6 : 0) * (1 - tx) + ((_rgba7 = rgba[i11 + c]) !== null && _rgba7 !== void 0 ? _rgba7 : 0) * tx) * ty;
			};
			const sr = sampleC(0);
			const sg = sampleC(1);
			const sb = sampleC(2);
			const sa = Math.max(0, Math.min(255, sampleC(3))) / 255;
			const dstIdx = ((offY + dy) * size + (offX + dx)) * 4;
			out[dstIdx] = Math.round(sr * sa + bg[0] * (1 - sa));
			out[dstIdx + 1] = Math.round(sg * sa + bg[1] * (1 - sa));
			out[dstIdx + 2] = Math.round(sb * sa + bg[2] * (1 - sa));
			out[dstIdx + 3] = Math.round(255 * (sa + bg[3] / 255 * (1 - sa)));
		}
	}
	return {
		width: size,
		height: size,
		rgba: out,
		pngBytes: encodePngRgba(size, size, out),
		subjectBounds: {
			minX,
			minY,
			maxX,
			maxY
		},
		palette: extractReferenceImagePalette(rgba, width, height)
	};
}
function encodeUtf8Bytes(str) {
	const g = globalThis;
	if (typeof g.TextEncoder === "function") return new g.TextEncoder().encode(str);
	const bytes = [];
	for (let i = 0; i < str.length; i++) {
		let c = str.charCodeAt(i);
		if (c < 128) bytes.push(c);
		else if (c < 2048) bytes.push(192 | c >> 6, 128 | c & 63);
		else bytes.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
	}
	return new Uint8Array(bytes);
}
function decodeUtf8Bytes(bytes) {
	const g = globalThis;
	if (typeof g.TextDecoder === "function") return new g.TextDecoder().decode(bytes);
	let out = "";
	for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
	return out;
}
function decodeGlbChunks(glb) {
	if (glb.byteLength < 20) throw new Error("Invalid .glb: buffer shorter than 20-byte header.");
	const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
	const magic = dv.getUint32(0, true);
	if (magic !== 0x46546c67) throw new Error(`Invalid .glb magic 0x${magic.toString(16)} (expected 0x46546c67 "glTF").`);
	let offset = 12;
	let json = null;
	let bin = /* @__PURE__ */ new Uint8Array(0);
	while (offset + 8 <= glb.byteLength) {
		const chunkLen = dv.getUint32(offset, true);
		const chunkType = dv.getUint32(offset + 4, true);
		const chunkBytes = glb.subarray(offset + 8, offset + 8 + chunkLen);
		if (chunkType === 0x4e4f534a) json = JSON.parse(decodeUtf8Bytes(chunkBytes));
		else if (chunkType === 5130562) bin = new Uint8Array(chunkBytes);
		offset += 8 + chunkLen;
	}
	if (!json) throw new Error("Invalid .glb: missing JSON chunk.");
	return {
		json,
		bin
	};
}
function encodeGlbChunks(json, bin) {
	const jsonRaw = encodeUtf8Bytes(JSON.stringify(json));
	const jsonPad = 4 - (jsonRaw.byteLength & 3) & 3;
	const jsonChunkLen = jsonRaw.byteLength + jsonPad;
	const binPad = 4 - (bin.byteLength & 3) & 3;
	const binChunkLen = bin.byteLength + binPad;
	const hasBin = bin.byteLength > 0;
	const totalLen = 20 + jsonChunkLen + (hasBin ? 8 + binChunkLen : 0);
	const out = new Uint8Array(totalLen);
	const dv = new DataView(out.buffer);
	dv.setUint32(0, 0x46546c67, true);
	dv.setUint32(4, 2, true);
	dv.setUint32(8, totalLen, true);
	dv.setUint32(12, jsonChunkLen, true);
	dv.setUint32(16, 0x4e4f534a, true);
	out.set(jsonRaw, 20);
	for (let i = 0; i < jsonPad; i++) out[20 + jsonRaw.byteLength + i] = 32;
	if (hasBin) {
		const bOff = 20 + jsonChunkLen;
		dv.setUint32(bOff, binChunkLen, true);
		dv.setUint32(bOff + 4, 5130562, true);
		out.set(bin, bOff + 8);
	}
	return out;
}
function measureGlbJsonBounds(json, bin) {
	var _json$accessors, _json$bufferViews, _json$meshes, _json$nodes, _json$scene, _json$scenes$sceneIdx, _json$scenes, _m$primitives;
	let minX = 1e400, minY = 1e400, minZ = 1e400;
	let maxX = -1e400, maxY = -1e400, maxZ = -1e400;
	let vertexCount = 0;
	let triangleCount = 0;
	const accessors = (_json$accessors = json.accessors) !== null && _json$accessors !== void 0 ? _json$accessors : [];
	const bufferViews = (_json$bufferViews = json.bufferViews) !== null && _json$bufferViews !== void 0 ? _json$bufferViews : [];
	const meshes = (_json$meshes = json.meshes) !== null && _json$meshes !== void 0 ? _json$meshes : [];
	const nodes = (_json$nodes = json.nodes) !== null && _json$nodes !== void 0 ? _json$nodes : [];
	let rootScale = 1;
	let rootTx = 0, rootTy = 0, rootTz = 0;
	const sceneIdx = (_json$scene = json.scene) !== null && _json$scene !== void 0 ? _json$scene : 0;
	const sceneNodes = (_json$scenes$sceneIdx = (_json$scenes = json.scenes) === null || _json$scenes === void 0 || (_json$scenes = _json$scenes[sceneIdx]) === null || _json$scenes === void 0 ? void 0 : _json$scenes.nodes) !== null && _json$scenes$sceneIdx !== void 0 ? _json$scenes$sceneIdx : [];
	if (sceneNodes.length === 1) {
		const rn = nodes[sceneNodes[0]];
		if (rn) {
			if (Array.isArray(rn.scale) && typeof rn.scale[1] === "number") rootScale = rn.scale[1];
			if (Array.isArray(rn.translation)) {
				rootTx = Number(rn.translation[0]) || 0;
				rootTy = Number(rn.translation[1]) || 0;
				rootTz = Number(rn.translation[2]) || 0;
			}
		}
	}
	const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
	for (const m of meshes) for (const prim of (_m$primitives = m.primitives) !== null && _m$primitives !== void 0 ? _m$primitives : []) {
		var _prim$attributes;
		const posAccIdx = (_prim$attributes = prim.attributes) === null || _prim$attributes === void 0 ? void 0 : _prim$attributes.POSITION;
		if (typeof posAccIdx !== "number") continue;
		const acc = accessors[posAccIdx];
		if (!acc) continue;
		const count = Number(acc.count) || 0;
		vertexCount += count;
		if (typeof prim.indices === "number" && accessors[prim.indices]) triangleCount += Math.floor((Number(accessors[prim.indices].count) || 0) / 3);
		else triangleCount += Math.floor(count / 3);
		if (acc.componentType === 5126 && typeof acc.bufferView === "number" && bufferViews[acc.bufferView]) {
			const bv = bufferViews[acc.bufferView];
			const stride = Number(bv.byteStride) || 12;
			const baseOff = (Number(bv.byteOffset) || 0) + (Number(acc.byteOffset) || 0);
			for (let i = 0; i < count; i++) {
				const o = baseOff + i * stride;
				if (o + 12 > bin.byteLength) break;
				const x = dv.getFloat32(o, true) * rootScale + rootTx;
				const y = dv.getFloat32(o + 4, true) * rootScale + rootTy;
				const z = dv.getFloat32(o + 8, true) * rootScale + rootTz;
				if (x < minX) minX = x;
				if (y < minY) minY = y;
				if (z < minZ) minZ = z;
				if (x > maxX) maxX = x;
				if (y > maxY) maxY = y;
				if (z > maxZ) maxZ = z;
			}
		} else if (Array.isArray(acc.min) && Array.isArray(acc.max)) {
			const ax0 = Number(acc.min[0]) * rootScale + rootTx;
			const ay0 = Number(acc.min[1]) * rootScale + rootTy;
			const az0 = Number(acc.min[2]) * rootScale + rootTz;
			const ax1 = Number(acc.max[0]) * rootScale + rootTx;
			const ay1 = Number(acc.max[1]) * rootScale + rootTy;
			const az1 = Number(acc.max[2]) * rootScale + rootTz;
			if (ax0 < minX) minX = ax0;
			if (ay0 < minY) minY = ay0;
			if (az0 < minZ) minZ = az0;
			if (ax1 > maxX) maxX = ax1;
			if (ay1 > maxY) maxY = ay1;
			if (az1 > maxZ) maxZ = az1;
		}
	}
	if (!Number.isFinite(minX)) {
		minX = minY = minZ = 0;
		maxX = maxY = maxZ = 0;
	}
	return {
		min: [
			minX,
			minY,
			minZ
		],
		max: [
			maxX,
			maxY,
			maxZ
		],
		vertexCount,
		triangleCount
	};
}
/** Audit a binary `.glb` asset's geometry bounds, triangle budget, rig joint names, and embedded animation clips. */
function inspectGlbBytes3D(glb) {
	var _json$nodes2, _json$skins, _sk$joints, _json$animations, _json$asset$generator, _json$asset, _json$meshes2, _json$materials;
	const { json, bin } = decodeGlbChunks(glb);
	const b = measureGlbJsonBounds(json, bin);
	const nodes = (_json$nodes2 = json.nodes) !== null && _json$nodes2 !== void 0 ? _json$nodes2 : [];
	const skins = (_json$skins = json.skins) !== null && _json$skins !== void 0 ? _json$skins : [];
	const jointSet = /* @__PURE__ */ new Set();
	for (const sk of skins) for (const jIdx of (_sk$joints = sk.joints) !== null && _sk$joints !== void 0 ? _sk$joints : []) {
		var _nodes$jIdx;
		const jName = (_nodes$jIdx = nodes[jIdx]) === null || _nodes$jIdx === void 0 ? void 0 : _nodes$jIdx.name;
		if (typeof jName === "string" && jName) jointSet.add(jName);
	}
	const jointNames = Array.from(jointSet);
	const joinedLower = jointNames.join(" ").toLowerCase();
	const hasHip = /(hips|pelvis)/.test(joinedLower);
	const isRiggedQuadruped = hasHip && /(tail|paw|fl_|fr_|bl_|br_|front.*leg|hind.*leg)/.test(joinedLower);
	const isRiggedHumanoid = hasHip && !isRiggedQuadruped && /(arm|hand|foot|thigh|upleg|upperleg)/.test(joinedLower);
	const animationNames = ((_json$animations = json.animations) !== null && _json$animations !== void 0 ? _json$animations : []).map((a, idx) => typeof (a === null || a === void 0 ? void 0 : a.name) === "string" && a.name ? a.name : `clip_${idx}`);
	return {
		byteLength: glb.byteLength,
		generator: String((_json$asset$generator = (_json$asset = json.asset) === null || _json$asset === void 0 ? void 0 : _json$asset.generator) !== null && _json$asset$generator !== void 0 ? _json$asset$generator : "unknown"),
		meshCount: ((_json$meshes2 = json.meshes) !== null && _json$meshes2 !== void 0 ? _json$meshes2 : []).length,
		vertexCount: b.vertexCount,
		triangleCount: b.triangleCount,
		materialCount: ((_json$materials = json.materials) !== null && _json$materials !== void 0 ? _json$materials : []).length,
		skinCount: skins.length,
		jointNames,
		animationNames,
		isRiggedHumanoid,
		isRiggedQuadruped,
		boundsMin: b.min,
		boundsMax: b.max,
		size: [
			b.max[0] - b.min[0],
			b.max[1] - b.min[1],
			b.max[2] - b.min[2]
		]
	};
}
/**
* Normalize a binary `.glb` in-place (`0` external dependencies):
* - Wraps scene root nodes in a clean normalization root node that scales height to `targetHeightMeters`,
*   centers `[X, Z]` at `(0, 0)`, and plants `minY = groundY` (`0`) without breaking skin `inverseBindMatrices`!
* - Calibrates `materials[]` roughness, metalness, and `KHR_materials_specular` to match `stylePreset` (`'cozy-island-chibi'`).
*/
function normalizeGlbBytes3D(glb, options = {}) {
	var _options$stylePreset, _ref, _options$targetHeight, _options$groundY;
	const { json, bin } = decodeGlbChunks(glb);
	const preset = options.stylePreset === null ? null : STYLE_PRESETS_3D[(_options$stylePreset = options.stylePreset) !== null && _options$stylePreset !== void 0 ? _options$stylePreset : "cozy-island-chibi"];
	const targetH = (_ref = (_options$targetHeight = options.targetHeightMeters) !== null && _options$targetHeight !== void 0 ? _options$targetHeight : preset === null || preset === void 0 ? void 0 : preset.targetHeightMeters) !== null && _ref !== void 0 ? _ref : 1.35;
	const centerXZ = options.centerXZ !== false;
	const groundToZero = options.groundToZeroY !== false;
	const groundY = (_options$groundY = options.groundY) !== null && _options$groundY !== void 0 ? _options$groundY : 0;
	const measured = measureGlbJsonBounds(json, bin);
	const rawH = measured.max[1] - measured.min[1];
	const s = targetH > 1e-4 && rawH > 1e-5 ? targetH / rawH : 1;
	const cx = (measured.min[0] + measured.max[0]) * .5 * s;
	const cz = (measured.min[2] + measured.max[2]) * .5 * s;
	const minYScaled = measured.min[1] * s;
	const tx = centerXZ ? -cx : 0;
	const ty = groundToZero ? groundY - minYScaled : 0;
	const tz = centerXZ ? -cz : 0;
	if (Math.abs(s - 1) > 1e-4 || Math.abs(tx) > 1e-4 || Math.abs(ty) > 1e-4 || Math.abs(tz) > 1e-4) {
		var _json$nodes3, _json$scene2, _json$scenes2;
		json.nodes = (_json$nodes3 = json.nodes) !== null && _json$nodes3 !== void 0 ? _json$nodes3 : [];
		const sceneIdx = (_json$scene2 = json.scene) !== null && _json$scene2 !== void 0 ? _json$scene2 : 0;
		const sceneObj = (_json$scenes2 = json.scenes) === null || _json$scenes2 === void 0 ? void 0 : _json$scenes2[sceneIdx];
		if (sceneObj && Array.isArray(sceneObj.nodes) && sceneObj.nodes.length > 0) {
			const firstNode = sceneObj.nodes.length === 1 ? json.nodes[sceneObj.nodes[0]] : null;
			if (firstNode && firstNode.name === "NormalizedCharacterRoot") {
				const prevS = Array.isArray(firstNode.scale) ? Number(firstNode.scale[1]) || 1 : 1;
				const prevT = Array.isArray(firstNode.translation) ? firstNode.translation : [
					0,
					0,
					0
				];
				const nextS = prevS * s;
				firstNode.scale = [
					nextS,
					nextS,
					nextS
				];
				firstNode.translation = [
					prevT[0] * s + tx,
					prevT[1] * s + ty,
					prevT[2] * s + tz
				];
			} else {
				const wrapperIdx = json.nodes.length;
				json.nodes.push({
					name: "NormalizedCharacterRoot",
					children: sceneObj.nodes.slice(),
					scale: [
						s,
						s,
						s
					],
					translation: [
						tx,
						ty,
						tz
					]
				});
				sceneObj.nodes = [wrapperIdx];
			}
		}
	}
	if (preset && Array.isArray(json.materials)) {
		const extUsed = new Set(Array.isArray(json.extensionsUsed) ? json.extensionsUsed : []);
		for (const mat of json.materials) {
			var _mat$pbrMetallicRough, _mat$extensions;
			mat.pbrMetallicRoughness = (_mat$pbrMetallicRough = mat.pbrMetallicRoughness) !== null && _mat$pbrMetallicRough !== void 0 ? _mat$pbrMetallicRough : {};
			const pbr = mat.pbrMetallicRoughness;
			const curR = typeof pbr.roughnessFactor === "number" ? pbr.roughnessFactor : .72;
			const curM = typeof pbr.metallicFactor === "number" ? pbr.metallicFactor : 0;
			pbr.roughnessFactor = Math.max(preset.roughnessRange[0], Math.min(preset.roughnessRange[1], curR));
			pbr.metallicFactor = Math.min(preset.maxMetalness, Math.max(0, curM));
			mat.extensions = (_mat$extensions = mat.extensions) !== null && _mat$extensions !== void 0 ? _mat$extensions : {};
			if (!mat.extensions.KHR_materials_specular) {
				mat.extensions.KHR_materials_specular = { specularFactor: preset.specularFactor };
				extUsed.add("KHR_materials_specular");
			}
		}
		if (extUsed.size > 0) json.extensionsUsed = Array.from(extUsed);
	}
	const outGlb = encodeGlbChunks(json, bin);
	return {
		glb: outGlb,
		report: inspectGlbBytes3D(outGlb)
	};
}
function srgbByteToLinear(c255) {
	const s = Math.max(0, Math.min(255, c255)) / 255;
	return s <= .04045 ? s / 12.92 : Math.pow((s + .055) / 1.055, 2.4);
}
function hexToLinearRgb(hex) {
	const [r, g, b] = parseHexRgb(hex);
	return [
		srgbByteToLinear(r),
		srgbByteToLinear(g),
		srgbByteToLinear(b)
	];
}
function appendSkinnedEllipsoid(acc, center, radii, colorLin, jointIdx, latSegs = 12, lonSegs = 16, secondaryJoint) {
	const baseV = acc.positions.length / 3 | 0;
	const [cx, cy, cz] = center;
	const [rx, ry, rz] = radii;
	for (let y = 0; y <= latSegs; y++) {
		const v = y / latSegs;
		const theta = v * Math.PI;
		const sinT = Math.sin(theta);
		const cosT = Math.cos(theta);
		for (let x = 0; x <= lonSegs; x++) {
			const u = x / lonSegs;
			const phi = u * Math.PI * 2;
			const ux = -Math.cos(phi) * sinT;
			const uy = cosT;
			const uz = Math.sin(phi) * sinT;
			const px = cx + ux * rx;
			const py = cy + uy * ry;
			const pz = cz + uz * rz;
			let nx = ux / Math.max(1e-4, rx);
			let ny = uy / Math.max(1e-4, ry);
			let nz = uz / Math.max(1e-4, rz);
			const nl = Math.hypot(nx, ny, nz) || 1;
			nx /= nl;
			ny /= nl;
			nz /= nl;
			acc.positions.push(px, py, pz);
			acc.normals.push(nx, ny, nz);
			acc.uvs.push(u, v);
			acc.colors.push(colorLin[0], colorLin[1], colorLin[2], 1);
			if (secondaryJoint) {
				const t = Math.max(0, Math.min(1, (py - secondaryJoint.blendYMin) / Math.max(1e-4, secondaryJoint.blendYMax - secondaryJoint.blendYMin)));
				acc.joints.push(jointIdx, secondaryJoint.idx, 0, 0);
				acc.weights.push(1 - t, t, 0, 0);
			} else {
				acc.joints.push(jointIdx, 0, 0, 0);
				acc.weights.push(1, 0, 0, 0);
			}
		}
	}
	const stride = lonSegs + 1;
	for (let y = 0; y < latSegs; y++) for (let x = 0; x < lonSegs; x++) {
		const a = baseV + y * stride + x;
		const b = a + 1;
		const c = a + stride;
		const d = c + 1;
		acc.indices.push(a, c, b, b, c, d);
	}
}
function appendSkinnedTaperedCapsuleY(acc, p0, p1, r0, r1, colorLin, joint0, joint1 = joint0, rings = 8, sides = 12) {
	const baseV = acc.positions.length / 3 | 0;
	const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
	const len = Math.hypot(dx, dy, dz) || 1;
	const ax = dx / len, ay = dy / len, az = dz / len;
	const refX = Math.abs(ay) > .9 ? 1 : 0;
	const refY = Math.abs(ay) > .9 ? 0 : 1;
	let tx = refY * az, ty = -refX * az, tz = refX * ay - refY * ax;
	const tl = Math.hypot(tx, ty, tz) || 1;
	tx /= tl;
	ty /= tl;
	tz /= tl;
	const bx = ay * tz - az * ty;
	const by = az * tx - ax * tz;
	const bz = ax * ty - ay * tx;
	for (let r = 0; r <= rings; r++) {
		const v = r / rings;
		let axialT = v;
		let radScale = 1;
		let capNormalA = 0;
		if (v === 0) {
			axialT = -.18 * (r0 / len);
			radScale = .02;
			capNormalA = -1;
		} else if (v === 1) {
			axialT = 1 + .18 * (r1 / len);
			radScale = .02;
			capNormalA = 1;
		} else if (v < .18) {
			radScale = Math.sin(v / .18 * (Math.PI * .5));
			capNormalA = -Math.cos(v / .18 * (Math.PI * .5));
		} else if (v > .82) {
			radScale = Math.sin((1 - v) / .18 * (Math.PI * .5));
			capNormalA = Math.cos((1 - v) / .18 * (Math.PI * .5));
		}
		const rad = (r0 + (r1 - r0) * v) * radScale;
		const cx = p0[0] + dx * axialT;
		const cy = p0[1] + dy * axialT;
		const cz = p0[2] + dz * axialT;
		const w1 = joint1 !== joint0 ? Math.max(0, Math.min(1, (v - .35) / .3)) : 0;
		for (let s = 0; s <= sides; s++) {
			const u = s / sides;
			const phi = u * Math.PI * 2;
			const cp = Math.cos(phi), sp = Math.sin(phi);
			const rx = tx * cp + bx * sp;
			const ry = ty * cp + by * sp;
			const rz = tz * cp + bz * sp;
			acc.positions.push(cx + rx * rad, cy + ry * rad, cz + rz * rad);
			let nx = rx * Math.sqrt(Math.max(0, 1 - capNormalA * capNormalA)) + ax * capNormalA;
			let ny = ry * Math.sqrt(Math.max(0, 1 - capNormalA * capNormalA)) + ay * capNormalA;
			let nz = rz * Math.sqrt(Math.max(0, 1 - capNormalA * capNormalA)) + az * capNormalA;
			const nl = Math.hypot(nx, ny, nz) || 1;
			acc.normals.push(nx / nl, ny / nl, nz / nl);
			acc.uvs.push(u, v);
			acc.colors.push(colorLin[0], colorLin[1], colorLin[2], 1);
			acc.joints.push(joint0, joint1, 0, 0);
			acc.weights.push(1 - w1, w1, 0, 0);
		}
	}
	const stride = sides + 1;
	for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) {
		const a = baseV + r * stride + s;
		const b = a + 1;
		const c = a + stride;
		const d = c + 1;
		acc.indices.push(a, b, c, b, d, c);
	}
}
function quatFromEulerXyz(rx, ry, rz) {
	const cx = Math.cos(rx * .5), sx = Math.sin(rx * .5);
	const cy = Math.cos(ry * .5), sy = Math.sin(ry * .5);
	const cz = Math.cos(rz * .5), sz = Math.sin(rz * .5);
	return [
		sx * cy * cz + cx * sy * sz,
		cx * sy * cz - sx * cy * sz,
		cx * cy * sz + sx * sy * cz,
		cx * cy * cz - sx * sy * sz
	];
}
function compileSkinnedCharacterGlb(characterName, joints, acc, clips, roughness = .74) {
	const vCount = acc.positions.length / 3 | 0;
	const idxCount = acc.indices.length;
	const chunks = [];
	const bufferViews = [];
	const accessors = [];
	let byteLen = 0;
	const pushTyped = (arr, componentType, count, type, target, minMax) => {
		const raw = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
		const pad = 4 - (raw.byteLength & 3) & 3;
		const bvIdx = bufferViews.length;
		bufferViews.push({
			buffer: 0,
			byteOffset: byteLen,
			byteLength: raw.byteLength,
			...target ? { target } : {}
		});
		chunks.push(raw);
		if (pad > 0) chunks.push(new Uint8Array(pad));
		byteLen += raw.byteLength + pad;
		const accIdx = accessors.length;
		accessors.push({
			bufferView: bvIdx,
			componentType,
			count,
			type,
			...minMax ? {
				min: minMax.min,
				max: minMax.max
			} : {}
		});
		return accIdx;
	};
	let minX = 1e400, minY = 1e400, minZ = 1e400;
	let maxX = -1e400, maxY = -1e400, maxZ = -1e400;
	for (let i = 0; i < vCount; i++) {
		const x = acc.positions[i * 3], y = acc.positions[i * 3 + 1], z = acc.positions[i * 3 + 2];
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (z < minZ) minZ = z;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
		if (z > maxZ) maxZ = z;
	}
	const swatchMap = /* @__PURE__ */ new Map();
	const swatchSrgb = [];
	const vertSwatch = new Uint16Array(vCount);
	for (let i = 0; i < vCount; i++) {
		var _acc$colors, _acc$colors2, _acc$colors3;
		const lr = Math.max(0, Math.min(1, (_acc$colors = acc.colors[i * 4]) !== null && _acc$colors !== void 0 ? _acc$colors : 1));
		const lg = Math.max(0, Math.min(1, (_acc$colors2 = acc.colors[i * 4 + 1]) !== null && _acc$colors2 !== void 0 ? _acc$colors2 : 1));
		const lb = Math.max(0, Math.min(1, (_acc$colors3 = acc.colors[i * 4 + 2]) !== null && _acc$colors3 !== void 0 ? _acc$colors3 : 1));
		const r8 = Math.max(0, Math.min(255, Math.round(Math.pow(lr, 1 / 2.2) * 255)));
		const g8 = Math.max(0, Math.min(255, Math.round(Math.pow(lg, 1 / 2.2) * 255)));
		const b8 = Math.max(0, Math.min(255, Math.round(Math.pow(lb, 1 / 2.2) * 255)));
		const key = (r8 << 16 | g8 << 8 | b8) >>> 0;
		let sIdx = swatchMap.get(key);
		if (sIdx === void 0) {
			sIdx = swatchMap.size;
			swatchMap.set(key, sIdx);
			swatchSrgb.push(r8, g8, b8);
		}
		vertSwatch[i] = sIdx;
	}
	const palCols = Math.max(2, Math.ceil(Math.sqrt(Math.max(1, swatchMap.size))));
	const palRows = Math.max(2, Math.ceil(Math.max(1, swatchMap.size) / palCols));
	const palCell = 4;
	const palW = palCols * palCell;
	const palH = palRows * palCell;
	const palRgba = new Uint8Array(palW * palH * 4);
	palRgba.fill(255);
	for (let s = 0; s < swatchMap.size; s++) {
		const gx = s % palCols;
		const gy = s / palCols | 0;
		const r8 = swatchSrgb[s * 3];
		const g8 = swatchSrgb[s * 3 + 1];
		const b8 = swatchSrgb[s * 3 + 2];
		for (let dy = 0; dy < palCell; dy++) for (let dx = 0; dx < palCell; dx++) {
			const dst = ((gy * palCell + dy) * palW + (gx * palCell + dx)) * 4;
			palRgba[dst] = r8;
			palRgba[dst + 1] = g8;
			palRgba[dst + 2] = b8;
			palRgba[dst + 3] = 255;
		}
	}
	const paletteUvs = new Float32Array(vCount * 2);
	for (let i = 0; i < vCount; i++) {
		const s = vertSwatch[i];
		const gx = s % palCols;
		const gy = s / palCols | 0;
		paletteUvs[i * 2] = (gx * palCell + 2) / palW;
		paletteUvs[i * 2 + 1] = (gy * palCell + 2) / palH;
	}
	const palPng = encodePngRgba(palW, palH, palRgba);
	const palPad = 4 - (palPng.byteLength & 3) & 3;
	const palBvIdx = bufferViews.length;
	bufferViews.push({
		buffer: 0,
		byteOffset: byteLen,
		byteLength: palPng.byteLength
	});
	chunks.push(palPng);
	if (palPad > 0) chunks.push(new Uint8Array(palPad));
	byteLen += palPng.byteLength + palPad;
	const posAcc = pushTyped(new Float32Array(acc.positions), 5126, vCount, "VEC3", 34962, {
		min: [
			minX,
			minY,
			minZ
		],
		max: [
			maxX,
			maxY,
			maxZ
		]
	});
	const normAcc = pushTyped(new Float32Array(acc.normals), 5126, vCount, "VEC3", 34962);
	const uvAcc = pushTyped(paletteUvs, 5126, vCount, "VEC2", 34962);
	const jntAcc = pushTyped(new Uint16Array(acc.joints), 5123, vCount, "VEC4", 34962);
	const wgtAcc = pushTyped(new Float32Array(acc.weights), 5126, vCount, "VEC4", 34962);
	const idxAcc = pushTyped(new Uint32Array(acc.indices), 5125, idxCount, "SCALAR", 34963);
	const ibm = new Float32Array(joints.length * 16);
	const nodes = [{
		name: characterName,
		children: [1, 2]
	}, {
		name: `${characterName}_Mesh`,
		mesh: 0,
		skin: 0
	}];
	const jointNodeIndices = [];
	for (let j = 0; j < joints.length; j++) {
		const js = joints[j];
		const mOff = j * 16;
		ibm[mOff] = 1;
		ibm[mOff + 5] = 1;
		ibm[mOff + 10] = 1;
		ibm[mOff + 15] = 1;
		ibm[mOff + 12] = -js.worldBind[0];
		ibm[mOff + 13] = -js.worldBind[1];
		ibm[mOff + 14] = -js.worldBind[2];
		const parentWorld = js.parent >= 0 ? joints[js.parent].worldBind : [
			0,
			0,
			0
		];
		const lx = js.worldBind[0] - parentWorld[0];
		const ly = js.worldBind[1] - parentWorld[1];
		const lz = js.worldBind[2] - parentWorld[2];
		const nodeIdx = nodes.length;
		jointNodeIndices.push(nodeIdx);
		nodes.push({
			name: js.name,
			translation: [
				lx,
				ly,
				lz
			],
			rotation: [
				0,
				0,
				0,
				1
			]
		});
	}
	for (let j = 0; j < joints.length; j++) {
		const p = joints[j].parent;
		if (p >= 0) {
			var _pNode$children;
			const pNode = nodes[jointNodeIndices[p]];
			pNode.children = (_pNode$children = pNode.children) !== null && _pNode$children !== void 0 ? _pNode$children : [];
			pNode.children.push(jointNodeIndices[j]);
		}
	}
	const ibmAcc = pushTyped(ibm, 5126, joints.length, "MAT4");
	const animations = [];
	for (const clip of clips) {
		const samplers = [];
		const channels = [];
		for (const tr of clip.tracks) {
			var _tr$times$, _tr$times;
			const tAcc = pushTyped(new Float32Array(tr.times), 5126, tr.times.length, "SCALAR", void 0, {
				min: [(_tr$times$ = tr.times[0]) !== null && _tr$times$ !== void 0 ? _tr$times$ : 0],
				max: [(_tr$times = tr.times[tr.times.length - 1]) !== null && _tr$times !== void 0 ? _tr$times : 0]
			});
			const vAcc = pushTyped(new Float32Array(tr.values), 5126, tr.times.length, tr.path === "rotation" ? "VEC4" : "VEC3");
			const sampIdx = samplers.length;
			samplers.push({
				input: tAcc,
				output: vAcc,
				interpolation: "LINEAR"
			});
			channels.push({
				sampler: sampIdx,
				target: {
					node: jointNodeIndices[tr.jointIndex],
					path: tr.path
				}
			});
		}
		if (channels.length > 0) animations.push({
			name: clip.name,
			samplers,
			channels
		});
	}
	const bin = new Uint8Array(byteLen);
	let off = 0;
	for (const c of chunks) {
		bin.set(c, off);
		off += c.byteLength;
	}
	return encodeGlbChunks({
		asset: {
			version: "2.0",
			generator: "@holtjs/craft/ai3d"
		},
		extensionsUsed: ["KHR_materials_specular"],
		scene: 0,
		scenes: [{ nodes: [0] }],
		nodes,
		skins: [{
			name: `${characterName}_Armature`,
			inverseBindMatrices: ibmAcc,
			skeleton: jointNodeIndices[0],
			joints: jointNodeIndices
		}],
		meshes: [{
			name: `${characterName}_Geo`,
			primitives: [{
				attributes: {
					POSITION: posAcc,
					NORMAL: normAcc,
					TEXCOORD_0: uvAcc,
					JOINTS_0: jntAcc,
					WEIGHTS_0: wgtAcc
				},
				indices: idxAcc,
				material: 0
			}]
		}],
		images: [{
			bufferView: palBvIdx,
			mimeType: "image/png"
		}],
		samplers: [{
			magFilter: 9728,
			minFilter: 9728,
			wrapS: 33071,
			wrapT: 33071
		}],
		textures: [{
			sampler: 0,
			source: 0
		}],
		materials: [{
			name: `${characterName}_CozyClayMat`,
			pbrMetallicRoughness: {
				baseColorFactor: [
					1,
					1,
					1,
					1
				],
				baseColorTexture: { index: 0 },
				metallicFactor: .02,
				roughnessFactor: roughness
			},
			extensions: { KHR_materials_specular: { specularFactor: .25 } }
		}],
		accessors,
		bufferViews,
		buffers: [{ byteLength: byteLen }],
		...animations.length > 0 ? { animations } : {}
	}, bin);
}
/**
* Generate a ready-to-animate 15-bone skinned Animal-Crossing-style cozy chibi villager `.glb` (`2.1:1` head-to-body ratio,
* oval button eyes, rosy cheeks, selectable hat/hair, A-pose limbs, and embedded `idle` / `walk` / `wave` / `talk` clips)!
*/
function createCozyChibiVillagerGlb(options = {}) {
	var _ref2, _options$skinHex, _ref3, _options$hairHex, _ref4, _options$outfitHex, _ref5, _options$accentHex, _ref6, _options$shoeHex, _options$blushHex, _options$headwear, _options$name, _options$targetHeight2;
	const pal = options.palette;
	const skinCol = hexToLinearRgb((_ref2 = (_options$skinHex = options.skinHex) !== null && _options$skinHex !== void 0 ? _options$skinHex : pal === null || pal === void 0 ? void 0 : pal.skinHex) !== null && _ref2 !== void 0 ? _ref2 : "#ffdfc4");
	const hairCol = hexToLinearRgb((_ref3 = (_options$hairHex = options.hairHex) !== null && _options$hairHex !== void 0 ? _options$hairHex : pal === null || pal === void 0 ? void 0 : pal.topHex) !== null && _ref3 !== void 0 ? _ref3 : "#6d4c3d");
	const outfitCol = hexToLinearRgb((_ref4 = (_options$outfitHex = options.outfitHex) !== null && _options$outfitHex !== void 0 ? _options$outfitHex : pal === null || pal === void 0 ? void 0 : pal.midHex) !== null && _ref4 !== void 0 ? _ref4 : "#5bb5a2");
	const accentCol = hexToLinearRgb((_ref5 = (_options$accentHex = options.accentHex) !== null && _options$accentHex !== void 0 ? _options$accentHex : pal === null || pal === void 0 ? void 0 : pal.accentHex) !== null && _ref5 !== void 0 ? _ref5 : "#f4a261");
	const shoeCol = hexToLinearRgb((_ref6 = (_options$shoeHex = options.shoeHex) !== null && _options$shoeHex !== void 0 ? _options$shoeHex : pal === null || pal === void 0 ? void 0 : pal.lowerHex) !== null && _ref6 !== void 0 ? _ref6 : "#4a5568");
	const blushCol = hexToLinearRgb((_options$blushHex = options.blushHex) !== null && _options$blushHex !== void 0 ? _options$blushHex : "#ff8fa3");
	const eyeCol = hexToLinearRgb("#1f242d");
	const whiteCol = hexToLinearRgb("#ffffff");
	const strawCol = hexToLinearRgb("#f3c969");
	const leafCol = hexToLinearRgb("#52b788");
	const headwear = (_options$headwear = options.headwear) !== null && _options$headwear !== void 0 ? _options$headwear : "straw-hat";
	const joints = [
		{
			name: "Hips",
			parent: -1,
			worldBind: [
				0,
				.35,
				0
			]
		},
		{
			name: "Spine",
			parent: 0,
			worldBind: [
				0,
				.46,
				0
			]
		},
		{
			name: "Chest",
			parent: 1,
			worldBind: [
				0,
				.58,
				0
			]
		},
		{
			name: "Neck",
			parent: 2,
			worldBind: [
				0,
				.69,
				0
			]
		},
		{
			name: "Head",
			parent: 3,
			worldBind: [
				0,
				.74,
				0
			]
		},
		{
			name: "LeftShoulder",
			parent: 2,
			worldBind: [
				-.12,
				.63,
				0
			]
		},
		{
			name: "LeftUpperArm",
			parent: 5,
			worldBind: [
				-.18,
				.62,
				0
			]
		},
		{
			name: "LeftLowerArm",
			parent: 6,
			worldBind: [
				-.3,
				.51,
				0
			]
		},
		{
			name: "LeftHand",
			parent: 7,
			worldBind: [
				-.4,
				.42,
				0
			]
		},
		{
			name: "RightShoulder",
			parent: 2,
			worldBind: [
				.12,
				.63,
				0
			]
		},
		{
			name: "RightUpperArm",
			parent: 9,
			worldBind: [
				.18,
				.62,
				0
			]
		},
		{
			name: "RightLowerArm",
			parent: 10,
			worldBind: [
				.3,
				.51,
				0
			]
		},
		{
			name: "RightHand",
			parent: 11,
			worldBind: [
				.4,
				.42,
				0
			]
		},
		{
			name: "LeftUpperLeg",
			parent: 0,
			worldBind: [
				-.11,
				.32,
				0
			]
		},
		{
			name: "LeftLowerLeg",
			parent: 13,
			worldBind: [
				-.11,
				.19,
				0
			]
		},
		{
			name: "LeftFoot",
			parent: 14,
			worldBind: [
				-.11,
				.07,
				.02
			]
		},
		{
			name: "RightUpperLeg",
			parent: 0,
			worldBind: [
				.11,
				.32,
				0
			]
		},
		{
			name: "RightLowerLeg",
			parent: 16,
			worldBind: [
				.11,
				.19,
				0
			]
		},
		{
			name: "RightFoot",
			parent: 17,
			worldBind: [
				.11,
				.07,
				.02
			]
		}
	];
	const acc = {
		positions: [],
		normals: [],
		uvs: [],
		colors: [],
		joints: [],
		weights: [],
		indices: []
	};
	appendSkinnedEllipsoid(acc, [
		0,
		.49,
		0
	], [
		.22,
		.21,
		.18
	], outfitCol, 1, 12, 18, {
		idx: 2,
		blendYMin: .44,
		blendYMax: .64
	});
	appendSkinnedEllipsoid(acc, [
		0,
		.66,
		.02
	], [
		.14,
		.045,
		.13
	], accentCol, 2, 8, 14);
	appendSkinnedEllipsoid(acc, [
		0,
		.53,
		.175
	], [
		.028,
		.028,
		.018
	], accentCol, 2, 6, 10);
	appendSkinnedEllipsoid(acc, [
		0,
		.44,
		.18
	], [
		.028,
		.028,
		.018
	], accentCol, 1, 6, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		-.11,
		.33,
		0
	], [
		-.11,
		.09,
		0
	], .075, .062, skinCol, 13, 14, 8, 12);
	appendSkinnedTaperedCapsuleY(acc, [
		.11,
		.33,
		0
	], [
		.11,
		.09,
		0
	], .075, .062, skinCol, 16, 17, 8, 12);
	appendSkinnedEllipsoid(acc, [
		-.11,
		.062,
		.035
	], [
		.082,
		.062,
		.115
	], shoeCol, 15, 8, 14);
	appendSkinnedEllipsoid(acc, [
		.11,
		.062,
		.035
	], [
		.082,
		.062,
		.115
	], shoeCol, 18, 8, 14);
	appendSkinnedTaperedCapsuleY(acc, [
		-.17,
		.62,
		0
	], [
		-.3,
		.51,
		0
	], .066, .056, outfitCol, 6, 7, 7, 12);
	appendSkinnedTaperedCapsuleY(acc, [
		-.3,
		.51,
		0
	], [
		-.39,
		.43,
		0
	], .054, .048, skinCol, 7, 8, 6, 12);
	appendSkinnedEllipsoid(acc, [
		-.41,
		.41,
		.01
	], [
		.056,
		.054,
		.052
	], skinCol, 8, 8, 12);
	appendSkinnedTaperedCapsuleY(acc, [
		.17,
		.62,
		0
	], [
		.3,
		.51,
		0
	], .066, .056, outfitCol, 10, 11, 7, 12);
	appendSkinnedTaperedCapsuleY(acc, [
		.3,
		.51,
		0
	], [
		.39,
		.43,
		0
	], .054, .048, skinCol, 11, 12, 6, 12);
	appendSkinnedEllipsoid(acc, [
		.41,
		.41,
		.01
	], [
		.056,
		.054,
		.052
	], skinCol, 12, 8, 12);
	appendSkinnedEllipsoid(acc, [
		0,
		.97,
		.01
	], [
		.3,
		.27,
		.28
	], skinCol, 4, 16, 22);
	appendSkinnedEllipsoid(acc, [
		-.295,
		.95,
		0
	], [
		.055,
		.065,
		.045
	], skinCol, 4, 8, 10);
	appendSkinnedEllipsoid(acc, [
		.295,
		.95,
		0
	], [
		.055,
		.065,
		.045
	], skinCol, 4, 8, 10);
	appendSkinnedEllipsoid(acc, [
		0,
		.93,
		.288
	], [
		.036,
		.028,
		.032
	], blushCol, 4, 7, 10);
	appendSkinnedEllipsoid(acc, [
		-.165,
		.895,
		.242
	], [
		.054,
		.034,
		.022
	], blushCol, 4, 7, 10);
	appendSkinnedEllipsoid(acc, [
		.165,
		.895,
		.242
	], [
		.054,
		.034,
		.022
	], blushCol, 4, 7, 10);
	appendSkinnedEllipsoid(acc, [
		-.108,
		.955,
		.266
	], [
		.034,
		.048,
		.024
	], eyeCol, 4, 8, 12);
	appendSkinnedEllipsoid(acc, [
		.108,
		.955,
		.266
	], [
		.034,
		.048,
		.024
	], eyeCol, 4, 8, 12);
	appendSkinnedEllipsoid(acc, [
		-.096,
		.974,
		.285
	], [
		.013,
		.015,
		.012
	], whiteCol, 4, 6, 8);
	appendSkinnedEllipsoid(acc, [
		.12,
		.974,
		.285
	], [
		.013,
		.015,
		.012
	], whiteCol, 4, 6, 8);
	appendSkinnedEllipsoid(acc, [
		0,
		1.03,
		-.02
	], [
		.312,
		.245,
		.288
	], hairCol, 4, 12, 18);
	appendSkinnedEllipsoid(acc, [
		-.11,
		1.12,
		.21
	], [
		.11,
		.065,
		.08
	], hairCol, 4, 8, 12);
	appendSkinnedEllipsoid(acc, [
		.09,
		1.13,
		.21
	], [
		.12,
		.065,
		.08
	], hairCol, 4, 8, 12);
	if (headwear === "straw-hat") {
		appendSkinnedEllipsoid(acc, [
			0,
			1.17,
			0
		], [
			.43,
			.036,
			.42
		], strawCol, 4, 8, 20);
		appendSkinnedEllipsoid(acc, [
			0,
			1.24,
			0
		], [
			.245,
			.105,
			.24
		], strawCol, 4, 10, 18);
		appendSkinnedEllipsoid(acc, [
			0,
			1.195,
			0
		], [
			.255,
			.028,
			.25
		], accentCol, 4, 8, 18);
	} else if (headwear === "beret") {
		appendSkinnedEllipsoid(acc, [
			.04,
			1.21,
			.01
		], [
			.27,
			.095,
			.26
		], accentCol, 4, 10, 18);
		appendSkinnedEllipsoid(acc, [
			.04,
			1.305,
			.01
		], [
			.025,
			.035,
			.025
		], accentCol, 4, 6, 8);
	} else if (headwear === "leaf-sprout") {
		appendSkinnedTaperedCapsuleY(acc, [
			0,
			1.22,
			0
		], [
			.02,
			1.33,
			0
		], .018, .014, leafCol, 4, 4, 5, 8);
		appendSkinnedEllipsoid(acc, [
			.09,
			1.34,
			.02
		], [
			.085,
			.024,
			.048
		], leafCol, 4, 7, 12);
		appendSkinnedEllipsoid(acc, [
			-.06,
			1.32,
			-.01
		], [
			.072,
			.022,
			.042
		], leafCol, 4, 7, 12);
	} else if (headwear === "cat-ears") {
		appendSkinnedTaperedCapsuleY(acc, [
			-.18,
			1.16,
			.02
		], [
			-.23,
			1.33,
			.02
		], .085, .018, hairCol, 4, 4, 5, 10);
		appendSkinnedTaperedCapsuleY(acc, [
			.18,
			1.16,
			.02
		], [
			.23,
			1.33,
			.02
		], .085, .018, hairCol, 4, 4, 5, 10);
	}
	const q0 = [
		0,
		0,
		0,
		1
	];
	const idleClip = {
		name: "idle",
		tracks: [{
			jointIndex: 0,
			path: "translation",
			times: [
				0,
				.9,
				1.8
			],
			values: [
				0,
				.35,
				0,
				0,
				.362,
				0,
				0,
				.35,
				0
			]
		}, {
			jointIndex: 4,
			path: "rotation",
			times: [
				0,
				.9,
				1.8
			],
			values: [
				...q0,
				...quatFromEulerXyz(.04, .06, .03),
				...q0
			]
		}]
	};
	const walkClip = {
		name: "walk",
		tracks: [
			{
				jointIndex: 0,
				path: "translation",
				times: [
					0,
					.25,
					.5,
					.75,
					1
				],
				values: [
					0,
					.35,
					0,
					0,
					.375,
					0,
					0,
					.35,
					0,
					0,
					.375,
					0,
					0,
					.35,
					0
				]
			},
			{
				jointIndex: 13,
				path: "rotation",
				times: [
					0,
					.25,
					.5,
					.75,
					1
				],
				values: [
					...q0,
					...quatFromEulerXyz(-.52, 0, 0),
					...q0,
					...quatFromEulerXyz(.52, 0, 0),
					...q0
				]
			},
			{
				jointIndex: 16,
				path: "rotation",
				times: [
					0,
					.25,
					.5,
					.75,
					1
				],
				values: [
					...q0,
					...quatFromEulerXyz(.52, 0, 0),
					...q0,
					...quatFromEulerXyz(-.52, 0, 0),
					...q0
				]
			},
			{
				jointIndex: 6,
				path: "rotation",
				times: [
					0,
					.25,
					.5,
					.75,
					1
				],
				values: [
					...q0,
					...quatFromEulerXyz(.42, 0, 0),
					...q0,
					...quatFromEulerXyz(-.42, 0, 0),
					...q0
				]
			},
			{
				jointIndex: 10,
				path: "rotation",
				times: [
					0,
					.25,
					.5,
					.75,
					1
				],
				values: [
					...q0,
					...quatFromEulerXyz(-.42, 0, 0),
					...q0,
					...quatFromEulerXyz(.42, 0, 0),
					...q0
				]
			}
		]
	};
	const waveClip = {
		name: "wave",
		tracks: [{
			jointIndex: 10,
			path: "rotation",
			times: [
				0,
				.25,
				.5,
				.75,
				1
			],
			values: [
				...quatFromEulerXyz(0, 0, 1.25),
				...quatFromEulerXyz(0, .2, 1.52),
				...quatFromEulerXyz(0, -.2, 1.18),
				...quatFromEulerXyz(0, .2, 1.52),
				...quatFromEulerXyz(0, 0, 1.25)
			]
		}, {
			jointIndex: 4,
			path: "rotation",
			times: [
				0,
				.5,
				1
			],
			values: [
				...quatFromEulerXyz(0, 0, -.08),
				...quatFromEulerXyz(0, 0, .1),
				...quatFromEulerXyz(0, 0, -.08)
			]
		}]
	};
	const talkClip = {
		name: "talk",
		tracks: [
			{
				jointIndex: 4,
				path: "rotation",
				times: [
					0,
					.22,
					.45,
					.68,
					.9
				],
				values: [
					...q0,
					...quatFromEulerXyz(.09, .05, .04),
					...quatFromEulerXyz(-.04, -.05, -.03),
					...quatFromEulerXyz(.08, .02, .02),
					...q0
				]
			},
			{
				jointIndex: 6,
				path: "rotation",
				times: [
					0,
					.45,
					.9
				],
				values: [
					...q0,
					...quatFromEulerXyz(-.32, .18, -.22),
					...q0
				]
			},
			{
				jointIndex: 10,
				path: "rotation",
				times: [
					0,
					.45,
					.9
				],
				values: [
					...q0,
					...quatFromEulerXyz(-.32, -.18, .22),
					...q0
				]
			}
		]
	};
	return normalizeGlbBytes3D(compileSkinnedCharacterGlb((_options$name = options.name) !== null && _options$name !== void 0 ? _options$name : "CozyVillager", joints, acc, [
		idleClip,
		walkClip,
		waveClip,
		talkClip
	], .74), {
		targetHeightMeters: (_options$targetHeight2 = options.targetHeightMeters) !== null && _options$targetHeight2 !== void 0 ? _options$targetHeight2 : 1.35,
		stylePreset: "cozy-island-chibi"
	}).glb;
}
/** Generate a 14-bone skinned stylized quadruped companion `.glb` (wolf / dog / fox) with `idle` & `walk` clips! */
function createStylizedQuadrupedGlb(options = {}) {
	var _options$coatHex, _options$bellyHex, _options$accentHex2, _options$name2, _options$targetHeight3;
	const coatCol = hexToLinearRgb((_options$coatHex = options.coatHex) !== null && _options$coatHex !== void 0 ? _options$coatHex : "#7a8899");
	const bellyCol = hexToLinearRgb((_options$bellyHex = options.bellyHex) !== null && _options$bellyHex !== void 0 ? _options$bellyHex : "#e8edf2");
	const accentCol = hexToLinearRgb((_options$accentHex2 = options.accentHex) !== null && _options$accentHex2 !== void 0 ? _options$accentHex2 : "#d97757");
	const noseCol = hexToLinearRgb("#1f242d");
	const joints = [
		{
			name: "Pelvis",
			parent: -1,
			worldBind: [
				0,
				.44,
				-.2
			]
		},
		{
			name: "Spine01",
			parent: 0,
			worldBind: [
				0,
				.45,
				0
			]
		},
		{
			name: "Spine02",
			parent: 1,
			worldBind: [
				0,
				.47,
				.2
			]
		},
		{
			name: "Neck",
			parent: 2,
			worldBind: [
				0,
				.56,
				.3
			]
		},
		{
			name: "Head",
			parent: 3,
			worldBind: [
				0,
				.64,
				.38
			]
		},
		{
			name: "Jaw",
			parent: 4,
			worldBind: [
				0,
				.59,
				.48
			]
		},
		{
			name: "Tail01",
			parent: 0,
			worldBind: [
				0,
				.48,
				-.34
			]
		},
		{
			name: "Tail02",
			parent: 6,
			worldBind: [
				0,
				.54,
				-.5
			]
		},
		{
			name: "FL_UpperLeg",
			parent: 2,
			worldBind: [
				-.11,
				.4,
				.2
			]
		},
		{
			name: "FL_Paw",
			parent: 8,
			worldBind: [
				-.11,
				.05,
				.22
			]
		},
		{
			name: "FR_UpperLeg",
			parent: 2,
			worldBind: [
				.11,
				.4,
				.2
			]
		},
		{
			name: "FR_Paw",
			parent: 10,
			worldBind: [
				.11,
				.05,
				.22
			]
		},
		{
			name: "BL_UpperLeg",
			parent: 0,
			worldBind: [
				-.11,
				.4,
				-.2
			]
		},
		{
			name: "BL_Paw",
			parent: 12,
			worldBind: [
				-.11,
				.05,
				-.18
			]
		},
		{
			name: "BR_UpperLeg",
			parent: 0,
			worldBind: [
				.11,
				.4,
				-.2
			]
		},
		{
			name: "BR_Paw",
			parent: 14,
			worldBind: [
				.11,
				.05,
				-.18
			]
		}
	];
	const acc = {
		positions: [],
		normals: [],
		uvs: [],
		colors: [],
		joints: [],
		weights: [],
		indices: []
	};
	appendSkinnedTaperedCapsuleY(acc, [
		0,
		.44,
		-.24
	], [
		0,
		.47,
		.24
	], .145, .165, coatCol, 0, 2, 10, 14);
	appendSkinnedEllipsoid(acc, [
		0,
		.49,
		.23
	], [
		.175,
		.165,
		.155
	], bellyCol, 2, 10, 14);
	appendSkinnedEllipsoid(acc, [
		0,
		.56,
		.29
	], [
		.125,
		.045,
		.125
	], accentCol, 3, 8, 14);
	appendSkinnedEllipsoid(acc, [
		0,
		.65,
		.38
	], [
		.155,
		.145,
		.16
	], coatCol, 4, 12, 16);
	appendSkinnedEllipsoid(acc, [
		0,
		.6,
		.51
	], [
		.085,
		.068,
		.1
	], bellyCol, 5, 10, 14);
	appendSkinnedEllipsoid(acc, [
		0,
		.625,
		.605
	], [
		.032,
		.025,
		.028
	], noseCol, 4, 6, 10);
	appendSkinnedEllipsoid(acc, [
		-.072,
		.67,
		.5
	], [
		.022,
		.028,
		.02
	], noseCol, 4, 7, 10);
	appendSkinnedEllipsoid(acc, [
		.072,
		.67,
		.5
	], [
		.022,
		.028,
		.02
	], noseCol, 4, 7, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		-.095,
		.75,
		.36
	], [
		-.13,
		.9,
		.37
	], .056, .014, coatCol, 4, 4, 5, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		.095,
		.75,
		.36
	], [
		.13,
		.9,
		.37
	], .056, .014, coatCol, 4, 4, 5, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		0,
		.47,
		-.32
	], [
		0,
		.56,
		-.58
	], .062, .085, coatCol, 6, 7, 7, 10);
	appendSkinnedEllipsoid(acc, [
		0,
		.57,
		-.61
	], [
		.065,
		.065,
		.075
	], bellyCol, 7, 8, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		-.11,
		.4,
		.2
	], [
		-.11,
		.06,
		.21
	], .055, .042, coatCol, 8, 9, 7, 10);
	appendSkinnedEllipsoid(acc, [
		-.11,
		.045,
		.23
	], [
		.052,
		.042,
		.068
	], bellyCol, 9, 7, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		.11,
		.4,
		.2
	], [
		.11,
		.06,
		.21
	], .055, .042, coatCol, 10, 11, 7, 10);
	appendSkinnedEllipsoid(acc, [
		.11,
		.045,
		.23
	], [
		.052,
		.042,
		.068
	], bellyCol, 11, 7, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		-.11,
		.4,
		-.2
	], [
		-.11,
		.06,
		-.19
	], .058, .042, coatCol, 12, 13, 7, 10);
	appendSkinnedEllipsoid(acc, [
		-.11,
		.045,
		-.17
	], [
		.052,
		.042,
		.068
	], bellyCol, 13, 7, 10);
	appendSkinnedTaperedCapsuleY(acc, [
		.11,
		.4,
		-.2
	], [
		.11,
		.06,
		-.19
	], .058, .042, coatCol, 14, 15, 7, 10);
	appendSkinnedEllipsoid(acc, [
		.11,
		.045,
		-.17
	], [
		.052,
		.042,
		.068
	], bellyCol, 15, 7, 10);
	const q0 = [
		0,
		0,
		0,
		1
	];
	const idleClip = {
		name: "idle",
		tracks: [{
			jointIndex: 6,
			path: "rotation",
			times: [
				0,
				.3,
				.6,
				.9,
				1.2
			],
			values: [
				...q0,
				...quatFromEulerXyz(0, .38, 0),
				...q0,
				...quatFromEulerXyz(0, -.38, 0),
				...q0
			]
		}]
	};
	const walkClip = {
		name: "walk",
		tracks: [
			{
				jointIndex: 8,
				path: "rotation",
				times: [
					0,
					.2,
					.4,
					.6,
					.8
				],
				values: [
					...q0,
					...quatFromEulerXyz(-.48, 0, 0),
					...q0,
					...quatFromEulerXyz(.48, 0, 0),
					...q0
				]
			},
			{
				jointIndex: 14,
				path: "rotation",
				times: [
					0,
					.2,
					.4,
					.6,
					.8
				],
				values: [
					...q0,
					...quatFromEulerXyz(-.48, 0, 0),
					...q0,
					...quatFromEulerXyz(.48, 0, 0),
					...q0
				]
			},
			{
				jointIndex: 10,
				path: "rotation",
				times: [
					0,
					.2,
					.4,
					.6,
					.8
				],
				values: [
					...q0,
					...quatFromEulerXyz(.48, 0, 0),
					...q0,
					...quatFromEulerXyz(-.48, 0, 0),
					...q0
				]
			},
			{
				jointIndex: 12,
				path: "rotation",
				times: [
					0,
					.2,
					.4,
					.6,
					.8
				],
				values: [
					...q0,
					...quatFromEulerXyz(.48, 0, 0),
					...q0,
					...quatFromEulerXyz(-.48, 0, 0),
					...q0
				]
			}
		]
	};
	return normalizeGlbBytes3D(compileSkinnedCharacterGlb((_options$name2 = options.name) !== null && _options$name2 !== void 0 ? _options$name2 : "WolfCompanion", joints, acc, [idleClip, walkClip], .78), {
		targetHeightMeters: (_options$targetHeight3 = options.targetHeightMeters) !== null && _options$targetHeight3 !== void 0 ? _options$targetHeight3 : .78,
		stylePreset: "stylized-quadruped-companion"
	}).glb;
}
function extractGlbUrlFromTripoData(data) {
	var _ref7, _data$output;
	const out = (_ref7 = (_data$output = data === null || data === void 0 ? void 0 : data.output) !== null && _data$output !== void 0 ? _data$output : data === null || data === void 0 ? void 0 : data.result) !== null && _ref7 !== void 0 ? _ref7 : data;
	if (!out || typeof out !== "object") return null;
	for (const key of [
		"pbr_model",
		"model",
		"rigged_model",
		"animated_model",
		"base_model",
		"glb"
	]) {
		const val = out[key];
		if (typeof val === "string" && val.startsWith("http")) return val;
		if (val && typeof val === "object" && typeof val.url === "string") return val.url;
	}
	return null;
}
/** Create a zero-dependency `fetch`-based client for Tripo3D OpenAPI (`v3` default + `v2` compatibility). */
function createTripo3DClient(options) {
	var _options$apiVersion, _options$baseUrl, _options$fetchImpl, _options$pollInterval, _options$timeoutMs;
	const apiVersion = (_options$apiVersion = options.apiVersion) !== null && _options$apiVersion !== void 0 ? _options$apiVersion : "v3";
	const baseUrl = ((_options$baseUrl = options.baseUrl) !== null && _options$baseUrl !== void 0 ? _options$baseUrl : apiVersion === "v3" ? "https://openapi.tripo3d.ai/v3" : "https://api.tripo3d.ai/v2/openapi").replace(/\/+$/, "");
	const g = globalThis;
	const fetchFn = (_options$fetchImpl = options.fetchImpl) !== null && _options$fetchImpl !== void 0 ? _options$fetchImpl : g.fetch;
	if (typeof fetchFn !== "function") throw new Error("createTripo3DClient requires globalThis.fetch or options.fetchImpl.");
	const pollMs = Math.max(25, (_options$pollInterval = options.pollIntervalMs) !== null && _options$pollInterval !== void 0 ? _options$pollInterval : 2500);
	const timeoutMs = Math.max(1e3, (_options$timeoutMs = options.timeoutMs) !== null && _options$timeoutMs !== void 0 ? _options$timeoutMs : 3e5);
	const authHeaders = (json = true) => ({
		Authorization: `Bearer ${options.apiKey}`,
		...json ? { "Content-Type": "application/json" } : {}
	});
	const parseJsonChecked = async (res, endpoint) => {
		const text = await res.text();
		let parsed = {};
		try {
			parsed = text ? JSON.parse(text) : {};
		} catch {
			throw new Error(`Tripo3D ${endpoint} returned non-JSON (${res.status}): ${text.slice(0, 180)}`);
		}
		if (!res.ok || typeof parsed.code === "number" && parsed.code !== 0) {
			var _ref8, _parsed$message, _parsed$error;
			const msg = (_ref8 = (_parsed$message = parsed.message) !== null && _parsed$message !== void 0 ? _parsed$message : (_parsed$error = parsed.error) === null || _parsed$error === void 0 ? void 0 : _parsed$error.message) !== null && _ref8 !== void 0 ? _ref8 : `HTTP ${res.status}`;
			throw new Error(`Tripo3D ${endpoint} failed: ${msg}`);
		}
		return parsed;
	};
	return {
		apiVersion,
		baseUrl,
		async uploadImagePng(pngBytes, filename = "reference.png", signal) {
			var _ref9, _ref10, _json$data$image_toke, _json$data, _json$data2;
			let bodyPayload = pngBytes;
			if (typeof g.FormData === "function" && typeof g.Blob === "function") {
				const form = new g.FormData();
				const blob = new g.Blob([pngBytes], { type: "image/png" });
				form.append("file", blob, filename);
				bodyPayload = form;
			}
			const res = await fetchFn(`${baseUrl}/upload`, {
				method: "POST",
				headers: authHeaders(false),
				body: bodyPayload,
				signal
			});
			const json = await parseJsonChecked(res, "POST /upload");
			const token = (_ref9 = (_ref10 = (_json$data$image_toke = (_json$data = json.data) === null || _json$data === void 0 ? void 0 : _json$data.image_token) !== null && _json$data$image_toke !== void 0 ? _json$data$image_toke : (_json$data2 = json.data) === null || _json$data2 === void 0 ? void 0 : _json$data2.file_token) !== null && _ref10 !== void 0 ? _ref10 : json.image_token) !== null && _ref9 !== void 0 ? _ref9 : json.file_token;
			if (typeof token !== "string" || !token) throw new Error("Tripo3D /upload response missing image_token / file_token.");
			return token;
		},
		async createGenerationTask(input, signal) {
			var _input$prompt2, _json$data$task_id2, _json$data4;
			const isImage = Boolean(input.imageToken || input.imageUrl);
			if (apiVersion === "v3") {
				var _input$prompt, _json$data$task_id, _json$data3;
				const path = isImage ? "/generation/image-to-model" : "/generation/text-to-model";
				const body = isImage ? {
					file: input.imageToken ? {
						type: "png",
						file_token: input.imageToken
					} : {
						type: "png",
						url: input.imageUrl
					},
					texture: true,
					pbr: input.pbr !== false,
					...input.prompt ? { prompt: input.prompt } : {},
					...input.faceLimit ? { face_limit: input.faceLimit } : {},
					...input.modelVersion ? { model: input.modelVersion } : {}
				} : {
					prompt: (_input$prompt = input.prompt) !== null && _input$prompt !== void 0 ? _input$prompt : "",
					...input.negativePrompt ? { negative_prompt: input.negativePrompt } : {},
					texture: true,
					pbr: input.pbr !== false,
					...input.faceLimit ? { face_limit: input.faceLimit } : {},
					...input.modelVersion ? { model: input.modelVersion } : {}
				};
				const res = await fetchFn(`${baseUrl}${path}`, {
					method: "POST",
					headers: authHeaders(true),
					body: JSON.stringify(body),
					signal
				});
				const json = await parseJsonChecked(res, `POST ${path}`);
				const id = (_json$data$task_id = (_json$data3 = json.data) === null || _json$data3 === void 0 ? void 0 : _json$data3.task_id) !== null && _json$data$task_id !== void 0 ? _json$data$task_id : json.task_id;
				if (typeof id !== "string" || !id) throw new Error(`Tripo3D ${path} missing task_id.`);
				return id;
			}
			const body = isImage ? {
				type: "image_to_model",
				file: input.imageToken ? {
					type: "png",
					file_token: input.imageToken
				} : {
					type: "png",
					url: input.imageUrl
				},
				texture: true,
				pbr: input.pbr !== false,
				...input.faceLimit ? { face_limit: input.faceLimit } : {},
				...input.modelVersion ? { model_version: input.modelVersion } : {}
			} : {
				type: "text_to_model",
				prompt: (_input$prompt2 = input.prompt) !== null && _input$prompt2 !== void 0 ? _input$prompt2 : "",
				...input.negativePrompt ? { negative_prompt: input.negativePrompt } : {},
				texture: true,
				pbr: input.pbr !== false,
				...input.faceLimit ? { face_limit: input.faceLimit } : {},
				...input.modelVersion ? { model_version: input.modelVersion } : {}
			};
			const res = await fetchFn(`${baseUrl}/task`, {
				method: "POST",
				headers: authHeaders(true),
				body: JSON.stringify(body),
				signal
			});
			const json = await parseJsonChecked(res, "POST /task (generation)");
			return String((_json$data$task_id2 = (_json$data4 = json.data) === null || _json$data4 === void 0 ? void 0 : _json$data4.task_id) !== null && _json$data$task_id2 !== void 0 ? _json$data$task_id2 : json.task_id);
		},
		async createRigTask(input, signal) {
			var _input$rigType, _input$spec, _json$data$task_id4, _json$data6;
			const rigType = (_input$rigType = input.rigType) !== null && _input$rigType !== void 0 ? _input$rigType : "biped";
			const spec = (_input$spec = input.spec) !== null && _input$spec !== void 0 ? _input$spec : "tripo";
			if (apiVersion === "v3") {
				var _json$data$task_id3, _json$data5;
				const res = await fetchFn(`${baseUrl}/animations/rig`, {
					method: "POST",
					headers: authHeaders(true),
					body: JSON.stringify({
						input: { task_id: input.originalTaskId },
						rig_type: rigType,
						spec,
						out_format: "glb"
					}),
					signal
				});
				const json = await parseJsonChecked(res, "POST /animations/rig");
				return String((_json$data$task_id3 = (_json$data5 = json.data) === null || _json$data5 === void 0 ? void 0 : _json$data5.task_id) !== null && _json$data$task_id3 !== void 0 ? _json$data$task_id3 : json.task_id);
			}
			const res = await fetchFn(`${baseUrl}/task`, {
				method: "POST",
				headers: authHeaders(true),
				body: JSON.stringify({
					type: "animate_rig",
					original_model_task_id: input.originalTaskId,
					rig_type: rigType,
					spec,
					out_format: "glb"
				}),
				signal
			});
			const json = await parseJsonChecked(res, "POST /task (animate_rig)");
			return String((_json$data$task_id4 = (_json$data6 = json.data) === null || _json$data6 === void 0 ? void 0 : _json$data6.task_id) !== null && _json$data$task_id4 !== void 0 ? _json$data$task_id4 : json.task_id);
		},
		async createRetargetTask(input, signal) {
			var _json$data$task_id6, _json$data8;
			const animList = input.animations;
			if (apiVersion === "v3") {
				var _json$data$task_id5, _json$data7;
				const res = await fetchFn(`${baseUrl}/animations/retarget`, {
					method: "POST",
					headers: authHeaders(true),
					body: JSON.stringify({
						input: { task_id: input.rigTaskId },
						animations: animList,
						animation: animList[0],
						out_format: "glb"
					}),
					signal
				});
				const json = await parseJsonChecked(res, "POST /animations/retarget");
				return String((_json$data$task_id5 = (_json$data7 = json.data) === null || _json$data7 === void 0 ? void 0 : _json$data7.task_id) !== null && _json$data$task_id5 !== void 0 ? _json$data$task_id5 : json.task_id);
			}
			const res = await fetchFn(`${baseUrl}/task`, {
				method: "POST",
				headers: authHeaders(true),
				body: JSON.stringify({
					type: "animate_retarget",
					original_model_task_id: input.rigTaskId,
					animations: animList,
					animation: animList[0],
					out_format: "glb"
				}),
				signal
			});
			const json = await parseJsonChecked(res, "POST /task (animate_retarget)");
			return String((_json$data$task_id6 = (_json$data8 = json.data) === null || _json$data8 === void 0 ? void 0 : _json$data8.task_id) !== null && _json$data$task_id6 !== void 0 ? _json$data$task_id6 : json.task_id);
		},
		async getTask(taskId, signal) {
			var _json$data9, _d$status;
			const res = await fetchFn(`${baseUrl}/task/${encodeURIComponent(taskId)}`, {
				method: "GET",
				headers: authHeaders(false),
				signal
			});
			const json = await parseJsonChecked(res, `GET /task/${taskId}`);
			const d = (_json$data9 = json.data) !== null && _json$data9 !== void 0 ? _json$data9 : json;
			const rawStatus = String((_d$status = d.status) !== null && _d$status !== void 0 ? _d$status : "RUNNING").toUpperCase();
			const normStatus = rawStatus === "COMPLETED" ? "SUCCESS" : rawStatus;
			return {
				taskId,
				status: normStatus,
				progress: typeof d.progress === "number" ? d.progress : normStatus === "SUCCESS" ? 100 : 0,
				modelGlbUrl: extractGlbUrlFromTripoData(d),
				raw: d
			};
		},
		async waitForTask(taskId, waitOpts = {}) {
			const started = Date.now();
			while (true) {
				var _waitOpts$signal, _waitOpts$onProgress;
				if ((_waitOpts$signal = waitOpts.signal) === null || _waitOpts$signal === void 0 ? void 0 : _waitOpts$signal.aborted) throw new Error(`Tripo3D task ${taskId} polling aborted.`);
				const st = await this.getTask(taskId, waitOpts.signal);
				(_waitOpts$onProgress = waitOpts.onProgress) === null || _waitOpts$onProgress === void 0 ? void 0 : _waitOpts$onProgress.call(waitOpts, st);
				if (st.status === "SUCCESS") return st;
				if (st.status === "FAILED" || st.status === "CANCELLED" || st.status === "BANNED") throw new Error(`Tripo3D task ${taskId} ended with status ${st.status}.`);
				if (Date.now() - started > timeoutMs) throw new Error(`Tripo3D task ${taskId} timed out after ${timeoutMs}ms.`);
				const setTimer = g.setTimeout;
				if (typeof setTimer === "function") await new Promise((resolve) => setTimer(resolve, pollMs));
			}
		},
		async downloadGlb(url, signal) {
			const res = await fetchFn(url, {
				method: "GET",
				signal
			});
			if (!res.ok) throw new Error(`Failed to download .glb (${res.status}) from ${url}`);
			return new Uint8Array(await res.arrayBuffer());
		}
	};
}
/**
* Complete end-to-end stylized 3D character & companion factory:
* `(Reference Photo / Prompt + Style Preset) -> Image Prep & Palette -> 3D Generation -> Auto-Rig -> Binary .glb Normalization`.
*/
async function runStylizedCharacterPipeline3D(input = {}) {
	var _input$stylePreset, _input$subject, _preparedImage$palett, _input$tripoClient, _input$tripo, _input$onStage9, _input$name, _input$targetHeightMe2, _input$name2, _preparedImage$palett2, _input$headwear, _input$targetHeightMe3;
	const presetId = (_input$stylePreset = input.stylePreset) !== null && _input$stylePreset !== void 0 ? _input$stylePreset : "cozy-island-chibi";
	const preset = STYLE_PRESETS_3D[presetId];
	const preparedImage = input.referenceImage ? prepareReferenceImageFor3D(input.referenceImage.rgba, input.referenceImage.width, input.referenceImage.height) : null;
	const builtPrompt = buildStylized3DPrompt((_input$subject = input.subject) !== null && _input$subject !== void 0 ? _input$subject : "friendly cozy island villager", {
		preset: presetId,
		paletteHint: (_preparedImage$palett = preparedImage === null || preparedImage === void 0 ? void 0 : preparedImage.palette) !== null && _preparedImage$palett !== void 0 ? _preparedImage$palett : null
	});
	const client = (_input$tripoClient = input.tripoClient) !== null && _input$tripoClient !== void 0 ? _input$tripoClient : ((_input$tripo = input.tripo) === null || _input$tripo === void 0 ? void 0 : _input$tripo.apiKey) ? createTripo3DClient(input.tripo) : null;
	if ((input.provider === "tripo" || input.provider !== "procedural" && client ? "tripo" : "procedural") === "tripo") {
		var _input$onStage2, _input$faceLimit, _input$onStage8, _input$targetHeightMe;
		if (!client) throw new Error("runStylizedCharacterPipeline3D: provider=\"tripo\" requires tripoClient or tripo.apiKey.");
		const taskIds = [];
		let imageToken;
		if (preparedImage) {
			var _input$onStage;
			(_input$onStage = input.onStage) === null || _input$onStage === void 0 ? void 0 : _input$onStage.call(input, "upload_image", {
				width: preparedImage.width,
				height: preparedImage.height
			});
			imageToken = await client.uploadImagePng(preparedImage.pngBytes, "stylized-ref.png", input.signal);
		}
		(_input$onStage2 = input.onStage) === null || _input$onStage2 === void 0 ? void 0 : _input$onStage2.call(input, "generate_model", {
			prompt: builtPrompt.prompt,
			hasImage: Boolean(imageToken)
		});
		const genTaskId = await client.createGenerationTask({
			prompt: builtPrompt.prompt,
			negativePrompt: builtPrompt.negativePrompt,
			imageToken,
			faceLimit: (_input$faceLimit = input.faceLimit) !== null && _input$faceLimit !== void 0 ? _input$faceLimit : 12e3,
			pbr: true
		}, input.signal);
		taskIds.push(genTaskId);
		let finalTask = await client.waitForTask(genTaskId, {
			signal: input.signal,
			onProgress: (t) => {
				var _input$onStage3;
				return (_input$onStage3 = input.onStage) === null || _input$onStage3 === void 0 ? void 0 : _input$onStage3.call(input, "poll_generate", {
					taskId: genTaskId,
					progress: t.progress
				});
			}
		});
		if (preset.rigType !== "none") {
			var _input$onStage4, _input$skeletonSpec, _input$skeletonSpec2;
			(_input$onStage4 = input.onStage) === null || _input$onStage4 === void 0 ? void 0 : _input$onStage4.call(input, "auto_rig", {
				rigType: preset.rigType,
				spec: (_input$skeletonSpec = input.skeletonSpec) !== null && _input$skeletonSpec !== void 0 ? _input$skeletonSpec : "tripo"
			});
			const rigTaskId = await client.createRigTask({
				originalTaskId: genTaskId,
				rigType: preset.rigType,
				spec: (_input$skeletonSpec2 = input.skeletonSpec) !== null && _input$skeletonSpec2 !== void 0 ? _input$skeletonSpec2 : "tripo"
			}, input.signal);
			taskIds.push(rigTaskId);
			finalTask = await client.waitForTask(rigTaskId, {
				signal: input.signal,
				onProgress: (t) => {
					var _input$onStage5;
					return (_input$onStage5 = input.onStage) === null || _input$onStage5 === void 0 ? void 0 : _input$onStage5.call(input, "poll_rig", {
						taskId: rigTaskId,
						progress: t.progress
					});
				}
			});
			if (input.retargetAnimations && input.retargetAnimations.length > 0) {
				var _input$onStage6;
				(_input$onStage6 = input.onStage) === null || _input$onStage6 === void 0 ? void 0 : _input$onStage6.call(input, "retarget", { animations: input.retargetAnimations });
				const retTaskId = await client.createRetargetTask({
					rigTaskId,
					animations: input.retargetAnimations
				}, input.signal);
				taskIds.push(retTaskId);
				finalTask = await client.waitForTask(retTaskId, {
					signal: input.signal,
					onProgress: (t) => {
						var _input$onStage7;
						return (_input$onStage7 = input.onStage) === null || _input$onStage7 === void 0 ? void 0 : _input$onStage7.call(input, "poll_retarget", {
							taskId: retTaskId,
							progress: t.progress
						});
					}
				});
			}
		}
		if (!finalTask.modelGlbUrl) throw new Error(`Tripo3D task ${finalTask.taskId} completed without a downloadable .glb URL.`);
		(_input$onStage8 = input.onStage) === null || _input$onStage8 === void 0 ? void 0 : _input$onStage8.call(input, "download_glb", { url: finalTask.modelGlbUrl });
		const normalized = normalizeGlbBytes3D(await client.downloadGlb(finalTask.modelGlbUrl, input.signal), {
			targetHeightMeters: (_input$targetHeightMe = input.targetHeightMeters) !== null && _input$targetHeightMe !== void 0 ? _input$targetHeightMe : preset.targetHeightMeters,
			stylePreset: presetId
		});
		return {
			providerUsed: "tripo",
			glb: normalized.glb,
			report: normalized.report,
			builtPrompt,
			preparedImage,
			taskIds
		};
	}
	(_input$onStage9 = input.onStage) === null || _input$onStage9 === void 0 ? void 0 : _input$onStage9.call(input, "procedural_synthesize", { presetId });
	const rawGlb = preset.rigType === "quadruped" ? createStylizedQuadrupedGlb({
		name: (_input$name = input.name) !== null && _input$name !== void 0 ? _input$name : "QuadrupedCompanion",
		coatHex: preparedImage === null || preparedImage === void 0 ? void 0 : preparedImage.palette.topHex,
		bellyHex: preparedImage === null || preparedImage === void 0 ? void 0 : preparedImage.palette.midHex,
		accentHex: preparedImage === null || preparedImage === void 0 ? void 0 : preparedImage.palette.accentHex,
		targetHeightMeters: (_input$targetHeightMe2 = input.targetHeightMeters) !== null && _input$targetHeightMe2 !== void 0 ? _input$targetHeightMe2 : preset.targetHeightMeters
	}) : createCozyChibiVillagerGlb({
		name: (_input$name2 = input.name) !== null && _input$name2 !== void 0 ? _input$name2 : "CozyVillager",
		palette: (_preparedImage$palett2 = preparedImage === null || preparedImage === void 0 ? void 0 : preparedImage.palette) !== null && _preparedImage$palett2 !== void 0 ? _preparedImage$palett2 : null,
		headwear: (_input$headwear = input.headwear) !== null && _input$headwear !== void 0 ? _input$headwear : "straw-hat",
		targetHeightMeters: (_input$targetHeightMe3 = input.targetHeightMeters) !== null && _input$targetHeightMe3 !== void 0 ? _input$targetHeightMe3 : preset.targetHeightMeters
	});
	return {
		providerUsed: "procedural",
		glb: rawGlb,
		report: inspectGlbBytes3D(rawGlb),
		builtPrompt,
		preparedImage,
		taskIds: []
	};
}
/**
* Parse and validate a cozy chibi villager character design spec from either a structured JSON object
* or a raw text response containing a JSON block, filling deterministic palette & headwear defaults.
*/
function parseChibiCharacterDesignSpec3D(input) {
	let parsed = {};
	if (typeof input === "string") {
		const match = /\{[\s\S]*\}/.exec(input);
		if (match) parsed = JSON.parse(match[0]);
	} else if (input && typeof input === "object") parsed = input;
	const hw = typeof parsed.headwear === "string" && [
		"straw-hat",
		"beret",
		"leaf-sprout",
		"bob-hair",
		"cat-ears"
	].includes(parsed.headwear) ? parsed.headwear : "straw-hat";
	return {
		name: typeof parsed.name === "string" && parsed.name ? parsed.name : "IslandVillager",
		subjectPrompt: typeof parsed.subjectPrompt === "string" && parsed.subjectPrompt ? parsed.subjectPrompt : "smiling cozy island villager",
		headwear: hw,
		skinHex: typeof parsed.skinHex === "string" && parsed.skinHex.startsWith("#") ? parsed.skinHex : "#ffdfc4",
		hairHex: typeof parsed.hairHex === "string" && parsed.hairHex.startsWith("#") ? parsed.hairHex : "#6d4c3d",
		outfitHex: typeof parsed.outfitHex === "string" && parsed.outfitHex.startsWith("#") ? parsed.outfitHex : "#5bb5a2",
		accentHex: typeof parsed.accentHex === "string" && parsed.accentHex.startsWith("#") ? parsed.accentHex : "#f4a261"
	};
}
export { createStylizedQuadrupedGlb as a, inspectGlbBytes3D as c, prepareReferenceImageFor3D as d, runStylizedCharacterPipeline3D as f, createCozyChibiVillagerGlb as i, normalizeGlbBytes3D as l, ai3d_exports as n, createTripo3DClient as o, buildStylized3DPrompt as r, extractReferenceImagePalette as s, STYLE_PRESETS_3D as t, parseChibiCharacterDesignSpec3D as u };
