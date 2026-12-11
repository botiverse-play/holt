import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { i as packSpriteAtlas } from "./atlas-D4z6o6RF.js";
import { n as renderContactSheet } from "./inspect-Db3PUY5I.js";
import { c as parseHexRgb, d as rgbToHex, o as encodePngRgba, s as mixRgb } from "./pixel-Ca9yOdNe.js";
// src/portrait25d.ts
var portrait25d_exports = /* @__PURE__ */ __exportAll({
	DEFAULT_PORTRAIT_DEFORM_TUNE_25D: () => DEFAULT_PORTRAIT_DEFORM_TUNE_25D,
	GEMINI_INTERACTIONS_API_REVISION_25D: () => GEMINI_INTERACTIONS_API_REVISION_25D,
	INTERACTIONS_ASPECT_RATIOS_25D: () => INTERACTIONS_ASPECT_RATIOS_25D,
	NATIVE_ALPHA_NOISE_FLOOR_25D: () => 20,
	PORTRAIT_DEFORM_TUNE_KEYS_25D: () => PORTRAIT_DEFORM_TUNE_KEYS_25D,
	PORTRAIT_EXTENDED_LAYERS_25D: () => PORTRAIT_EXTENDED_LAYERS_25D,
	PORTRAIT_LAYERS_25D: () => PORTRAIT_LAYERS_25D,
	PORTRAIT_PRESETS_25D: () => PORTRAIT_PRESETS_25D,
	PORTRAIT_VOWELS_25D: () => PORTRAIT_VOWELS_25D,
	applyOpticalAnchorStack25D: () => applyOpticalAnchorStack25D,
	applyPortraitLayoutTweaks25D: () => applyPortraitLayoutTweaks25D,
	assembleInteractionsLayers25D: () => assembleInteractionsLayers25D,
	bowyerWatsonDelaunay25D: () => bowyerWatsonDelaunay25D,
	buildDualScaleDecompositionPrompts25D: () => buildDualScaleDecompositionPrompts25D,
	buildInteractionsDecompositionPrompts25D: () => buildInteractionsDecompositionPrompts25D,
	chooseInteractionsFrame25D: () => chooseInteractionsFrame25D,
	cleanPortraitLayerAlpha25D: () => cleanPortraitLayerAlpha25D,
	compute2dEdtSq25D: () => compute2dEdtSq25D,
	computeReferenceSquareFrameNorm25D: () => computeReferenceSquareFrameNorm25D,
	createMultimodalPortraitDecomposer25D: () => createMultimodalPortraitDecomposer25D,
	createPortraitRigState25D: () => createPortraitRigState25D,
	createProceduralPortraitLayers25D: () => createProceduralPortraitLayers25D,
	cropReturnedLayerFromPage25D: () => cropReturnedLayerFromPage25D,
	decodeImageRgbaAsync25D: () => decodeImageRgbaAsync25D,
	decodeJpegRgba25D: () => decodeJpegRgba25D,
	decodePngRgbaAsync25D: () => decodePngRgbaAsync25D,
	decomposeCompositeSheetsToLayers25D: () => decomposeCompositeSheetsToLayers25D,
	deserializePortraitBundle25D: () => deserializePortraitBundle25D,
	detectHeadCropBoxNorm25D: () => detectHeadCropBoxNorm25D,
	detectInteractionsHeadBoxPixels25D: () => detectInteractionsHeadBoxPixels25D,
	encodeJpegRgba25D: () => encodeJpegRgba25D,
	ensureNativeNeckSeamOverlap25D: () => ensureNativeNeckSeamOverlap25D,
	ensureNeckChinPlug25D: () => ensureNeckChinPlug25D,
	evaluatePortraitPoseDeform25D: () => evaluatePortraitPoseDeform25D,
	evaluateVisemeWeights25D: () => evaluateVisemeWeights25D,
	extractChromaKeyAlpha25D: () => extractChromaKeyAlpha25D,
	fillBackHairInteriorHollow25D: () => fillBackHairInteriorHollow25D,
	frameImageOnWhitePage25D: () => frameImageOnWhitePage25D,
	normalizeReferencePortrait25D: () => normalizeReferencePortrait25D,
	packPortraitBundle25D: () => packPortraitBundle25D,
	parsePortraitDeformTune25D: () => parsePortraitDeformTune25D,
	parsePortraitLayerTweaks25D: () => parsePortraitLayerTweaks25D,
	registerExtractedLayersToReference25D: () => registerExtractedLayersToReference25D,
	renderPortraitPoseRgba25D: () => renderPortraitPoseRgba25D,
	renderPortraitQaSheet25D: () => renderPortraitQaSheet25D,
	resetPortraitRigState25D: () => resetPortraitRigState25D,
	resolvePortraitDeformTune25D: () => resolvePortraitDeformTune25D,
	runPortraitAutoRigPipeline25D: () => runPortraitAutoRigPipeline25D,
	selectOptimalChromaKey25D: () => selectOptimalChromaKey25D,
	serializePortraitBundleJson25D: () => serializePortraitBundleJson25D,
	stepPortraitPhysics25D: () => stepPortraitPhysics25D,
	synthesizeMouthVowelMorphs25D: () => synthesizeMouthVowelMorphs25D,
	triangulatePortraitLayer25D: () => triangulatePortraitLayer25D,
	trimFaceBaseCrownUnderHair25D: () => trimFaceBaseCrownUnderHair25D,
	verifyPortraitBundle25D: () => verifyPortraitBundle25D,
	zeroTransparentNoiseAlpha25D: () => zeroTransparentNoiseAlpha25D
});
const PORTRAIT_VOWELS_25D = [
	"A",
	"I",
	"U",
	"E",
	"O"
];
const PORTRAIT_LAYERS_25D = [
	{
		id: "back_hair",
		zOrder: 0,
		pass: "body-pass",
		role: "hair-back",
		depthOffset: -.26,
		gridStepNorm: .11,
		description: "Rear hair silhouette behind head, neck, and shoulders at its EXACT original hair length (do NOT lengthen short/bob hair), occluded crown restored"
	},
	{
		id: "cloak_back",
		zOrder: 1,
		pass: "body-pass",
		role: "cape",
		depthOffset: -.2,
		gridStepNorm: .13,
		description: "Rear cloak, cape or hood drape behind torso (leave completely empty chroma background if character wears no rear cloak)"
	},
	{
		id: "arm_left",
		zOrder: 2,
		pass: "body-pass",
		role: "arm-l",
		depthOffset: -.05,
		gridStepNorm: .12,
		description: "Viewer-left arm and sleeve isolated from shoulder seam to cuff with restored rounded shoulder socket"
	},
	{
		id: "arm_right",
		zOrder: 3,
		pass: "body-pass",
		role: "arm-r",
		depthOffset: -.05,
		gridStepNorm: .12,
		description: "Viewer-right arm and sleeve isolated from shoulder seam to cuff with restored rounded shoulder socket"
	},
	{
		id: "neck",
		zOrder: 4,
		pass: "body-pass",
		role: "neck",
		depthOffset: -.08,
		gridStepNorm: .1,
		description: "Bare cylindrical neck skin column extended upward behind chin/jaw and downward to collarbones"
	},
	{
		id: "torso",
		zOrder: 5,
		pass: "body-pass",
		role: "torso",
		depthOffset: 0,
		gridStepNorm: .12,
		description: "SLEEVELESS / ARMLESS central chest and torso base garment ONLY — completely remove both left and right sleeves/arms at the shoulder seams, and inpaint cleanly behind any scarf or bag strap"
	},
	{
		id: "outfit_front",
		zOrder: 6,
		pass: "body-pass",
		role: "torso",
		depthOffset: .04,
		gridStepNorm: .12,
		description: "Front-most vest, crossbody bag strap, belt, or waistcoat overlay isolated cleanly above the base torso"
	},
	{
		id: "collar_ribbon",
		zOrder: 7,
		pass: "body-pass",
		role: "pendant",
		depthOffset: .08,
		gridStepNorm: .1,
		description: "Complete scarf, collar bow, necktie, or chest ribbon at its full natural width and drape"
	},
	{
		id: "shoulder_accessories",
		zOrder: 8,
		pass: "body-pass",
		role: "pendant",
		depthOffset: .06,
		gridStepNorm: .1,
		description: "Hanging earrings, hair tassels or shoulder ornaments (leave empty chroma background if none)"
	},
	{
		id: "face_base",
		zOrder: 9,
		pass: "head-pass",
		role: "skull",
		depthOffset: .1,
		gridStepNorm: .08,
		description: "BARE OVAL FACE SKIN + EARS ONLY — completely remove ALL hair (zero bangs, zero side-hair, zero back-hair), remove ALL neck/scarf/collar, and remove eyes, eyebrows, and mouth; output ONLY smooth skin-inpainted face oval and ears"
	},
	{
		id: "eye_sclera",
		zOrder: 10,
		pass: "head-pass",
		role: "sclera",
		depthOffset: .16,
		gridStepNorm: .05,
		description: "Left and right eye whites and upper/lower eyelash frames acting as pupil containment bounds (irises removed)"
	},
	{
		id: "iris_left",
		zOrder: 11,
		pass: "head-pass",
		role: "iris-l",
		depthOffset: .175,
		gridStepNorm: .05,
		description: "Viewer-left iris and pupil disc isolated cleanly without eyelashes or white catchlights"
	},
	{
		id: "iris_right",
		zOrder: 12,
		pass: "head-pass",
		role: "iris-r",
		depthOffset: .175,
		gridStepNorm: .05,
		description: "Viewer-right iris and pupil disc isolated cleanly without eyelashes or white catchlights"
	},
	{
		id: "eye_catchlight",
		zOrder: 13,
		pass: "head-pass",
		role: "catchlight",
		depthOffset: .19,
		gridStepNorm: .05,
		description: "Crisp white/tinted specular eye catchlight sparkles floating above irises"
	},
	{
		id: "mouth",
		zOrder: 14,
		pass: "head-pass",
		role: "mouth",
		depthOffset: .18,
		gridStepNorm: .04,
		description: "Closed/neutral lips line and subtle inner oral tone ready for 21-vertex 5-vowel morphing"
	},
	{
		id: "eyebrows",
		zOrder: 15,
		pass: "head-pass",
		role: "brows",
		depthOffset: .2,
		gridStepNorm: .06,
		description: "Left and right expressive eyebrows isolated cleanly from bangs and forehead"
	},
	{
		id: "front_hair",
		zOrder: 16,
		pass: "head-pass",
		role: "hair-front",
		depthOffset: .23,
		gridStepNorm: .08,
		description: "Forehead bangs and cheek-framing side-locks ONLY (face skin and rear hair omitted)"
	}
];
/**
* Extended 19-slot back-to-front anatomical layer order supporting optional native-alpha `'ears'`
* (behind `face_base`, `depthOffset = -0.02` so the far ear tucks naturally behind the cheek on head yaw)
* and `'nose'` (`depthOffset = +0.215` for 3D nose-bridge parallax across the face).
*/
const PORTRAIT_EXTENDED_LAYERS_25D = [
	...PORTRAIT_LAYERS_25D.slice(0, 9),
	{
		id: "ears",
		zOrder: 9,
		pass: "head-pass",
		role: "skull",
		depthOffset: -.02,
		gridStepNorm: .06,
		description: "Left and right ears isolated cleanly behind cheeks for 3D profile cheek-tuck parallax"
	},
	PORTRAIT_LAYERS_25D[9],
	PORTRAIT_LAYERS_25D[10],
	PORTRAIT_LAYERS_25D[11],
	PORTRAIT_LAYERS_25D[12],
	PORTRAIT_LAYERS_25D[13],
	PORTRAIT_LAYERS_25D[14],
	{
		id: "nose",
		zOrder: 16,
		pass: "head-pass",
		role: "skull",
		depthOffset: .215,
		gridStepNorm: .05,
		description: "Isolated nose line, shadow, and bridge highlight for 3D head-turn relief"
	},
	PORTRAIT_LAYERS_25D[15],
	PORTRAIT_LAYERS_25D[16]
].map((spec, idx) => ({
	...spec,
	zOrder: idx
}));
const PORTRAIT_PRESETS_25D = {
	"scholar-mage": {
		id: "scholar-mage",
		label: "Astral Scholar Mage (Silver-Lavender Hair & Amethyst Eyes)",
		skinColor: "#ffe7d6",
		hairColor: "#c7b8ea",
		eyeColor: "#7c3aed",
		outfitColor: "#1e293b",
		accentColor: "#f59e0b",
		cloakColor: "#312e81"
	},
	"island-ranger": {
		id: "island-ranger",
		label: "Cozy Island Ranger (Chestnut Locks & Emerald Eyes)",
		skinColor: "#ffdfc8",
		hairColor: "#8b4a2b",
		eyeColor: "#10b981",
		outfitColor: "#1f6f54",
		accentColor: "#fbbf24",
		cloakColor: "#365314"
	},
	"cyber-idol": {
		id: "cyber-idol",
		label: "Neon Stage Idol (Coral-Pink Strands & Cyan Eyes)",
		skinColor: "#ffe9dc",
		hairColor: "#f472b6",
		eyeColor: "#06b6d4",
		outfitColor: "#18181b",
		accentColor: "#22d3ee",
		cloakColor: "#4c1d95"
	}
};
function selectOptimalChromaKey25D(referenceImage) {
	const candidates = [
		{
			hex: "#00FF00",
			label: "pure solid chroma green (#00FF00)",
			rgb: [
				0,
				255,
				0
			]
		},
		{
			hex: "#0048FF",
			label: "pure solid chroma royal blue (#0048FF)",
			rgb: [
				0,
				72,
				255
			]
		},
		{
			hex: "#00FFFF",
			label: "pure solid chroma cyan (#00FFFF)",
			rgb: [
				0,
				255,
				255
			]
		}
	];
	if (!referenceImage || referenceImage.width <= 0 || referenceImage.height <= 0) return candidates[0];
	const { width, height, rgba } = referenceImage;
	const step = Math.max(1, Math.floor(Math.min(width, height) / 48));
	let best = candidates[0];
	let bestMinDist = -1;
	for (const cand of candidates) {
		const dists = [];
		for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
			const i = (y * width + x) * 4;
			if (rgba[i + 3] < 32) continue;
			const dr = rgba[i] - cand.rgb[0];
			const dg = rgba[i + 1] - cand.rgb[1];
			const db = rgba[i + 2] - cand.rgb[2];
			dists.push(Math.hypot(dr, dg, db));
		}
		if (dists.length === 0) return cand;
		dists.sort((a, b) => a - b);
		const p02 = dists[Math.min(dists.length - 1, Math.floor(dists.length * .02))];
		if (p02 > bestMinDist) {
			bestMinDist = p02;
			best = cand;
		}
	}
	return best;
}
function buildDualScaleDecompositionPrompts25D(options = {}) {
	var _options$bodyResoluti, _options$headResoluti, _options$headCropBoxN, _options$chromaKeyHex;
	const bodyRes = Math.max(256, Math.round((_options$bodyResoluti = options.bodyResolutionPx) !== null && _options$bodyResoluti !== void 0 ? _options$bodyResoluti : 2048));
	const headRes = Math.max(256, Math.round((_options$headResoluti = options.headResolutionPx) !== null && _options$headResoluti !== void 0 ? _options$headResoluti : 1024));
	const crop = (_options$headCropBoxN = options.headCropBoxNorm) !== null && _options$headCropBoxN !== void 0 ? _options$headCropBoxN : [
		.18,
		.04,
		.82,
		.56
	];
	const chromaKeyHex = ((_options$chromaKeyHex = options.chromaKeyHex) !== null && _options$chromaKeyHex !== void 0 ? _options$chromaKeyHex : "#00FF00").toUpperCase();
	const hint = options.characterHint ? ` Character notes: ${options.characterHint.trim()}.` : "";
	const bodySpecs = PORTRAIT_LAYERS_25D.filter((l) => l.pass === "body-pass");
	const headSpecs = PORTRAIT_LAYERS_25D.filter((l) => l.pass === "head-pass");
	return {
		bodyPassPrompt: [
			`STEP 1 (BODY PASS · ${bodyRes}x${bodyRes} 3x3 SPRITE SHEET GRID on flat solid ${chromaKeyHex} background): Decompose ONLY the character's body and rear hair from the reference portrait into a single uniform borderless 3-column by 3-row (3x3) sprite sheet containing ${bodySpecs.length} isolated parts in exact reading order (left-to-right, top-to-bottom), omitting the head/face for Step 2.${hint}`,
			"IN-PLACE 1:1 COORDINATE LOCK: Treat every cell in the 3x3 grid as an exact 1:1 miniature copy of the full square reference canvas — draw each isolated part at its EXACT original relative scale and in-frame (x, y) position within its cell (do NOT recenter, zoom, enlarge, or rotate isolated parts inside their cells).",
			"CRITICAL PART SEPARATION RULES: (1) `torso` MUST BE COMPLETELY SLEEVELESS / ARMLESS — remove both left and right arms/sleeves at the shoulder seams (put sleeves ONLY in `arm_left` and `arm_right`, NEVER duplicate sleeves onto `torso`), and inpaint `torso` cleanly behind any scarf or bag strap; (2) `back_hair` MUST BE A SOLID CONTINUOUS FILLED REAR HAIR SILHOUETTE at its exact original hair length (fill the entire area behind the head/face with continuous rear hair shading — NEVER leave a hollow face cutout hole inside `back_hair`, and do NOT stretch a short bob into long hair); (3) `neck` must be a smooth bare vertical skin column extended upward behind the jaw with ZERO drawn horizontal chin line; (4) keep `collar_ribbon` (scarf/tie/ribbon) at its full natural shoulder/neck shape.",
			`Fill the entire background of all 9 cells with completely flat, unshaded solid ${chromaKeyHex} (RGB ${parseHexRgb(chromaKeyHex).join(", ")}). Draw ZERO grid lines, ZERO text labels, ZERO numbers, ZERO drop shadows, and ZERO checkerboard patterns. If an optional accessory (such as cloak_back, collar_ribbon, or shoulder_accessories) does not exist on this character, leave that cell completely solid ${chromaKeyHex}.`,
			"Exact 3x3 cell assignment (Row 1 Col 1 -> Row 3 Col 3):",
			...bodySpecs.map((s, idx) => `  Cell ${idx + 1} (Row ${Math.floor(idx / 3) + 1}, Col ${idx % 3 + 1}) — ${s.id}: ${s.description}`),
			"Never merge facial features into body cells; preserve 100% of the artist line art weight, colors, and clean silhouettes."
		].join("\n"),
		headPassPrompt: [
			`STEP 2 (2x HEAD CLOSE-UP PASS · ${headRes}x${headRes} 4x2 SPRITE SHEET GRID on flat solid ${chromaKeyHex} background, crop=[${crop.map((v) => v.toFixed(2)).join(", ")}]): Decompose the zoomed head portrait into a single uniform borderless 4-column by 2-row (4x2) sprite sheet containing ${headSpecs.length} isolated facial & front-hair parts in exact reading order (left-to-right, top-to-bottom).${hint}`,
			"IN-PLACE 1:1 COORDINATE LOCK: Treat every cell in the 4x2 grid as an exact 1:1 miniature copy of the input head-crop frame — draw each isolated facial/hair part at its EXACT original relative scale and (x, y) position within its cell (do NOT recenter or enlarge eyes, brows, or mouth to fill the cell).",
			"CRITICAL PART SEPARATION RULES: (1) `face_base` MUST BE BARE FACIAL SKIN + EARS ONLY — completely erase ALL hair (zero bangs, zero side-hair, zero rear hair), erase ALL neck/scarf/collar clothing, and erase eyes/brows/mouth from `face_base`, leaving ONLY the smooth skin-inpainted face oval and left/right ears (keep the top forehead curve strictly below the hair crown — do NOT draw an oversized bald cranium dome higher than the hair); (2) `eye_sclera` must contain clean bright left and right eye whites + eyelash frames; (3) `iris_left` and `iris_right` must be clean isolated viewer-left and viewer-right round iris+pupil discs without white catchlights; (4) `front_hair` must contain ONLY bangs and cheek-framing side locks.",
			`Fill the entire background of all 8 cells with completely flat, unshaded solid ${chromaKeyHex} (RGB ${parseHexRgb(chromaKeyHex).join(", ")}). Draw ZERO grid lines, ZERO text labels, ZERO numbers, ZERO drop shadows, and ZERO checkerboard patterns.`,
			"Exact 4x2 cell assignment (Row 1 Col 1..4, Row 2 Col 1..4):",
			...headSpecs.map((s, idx) => `  Cell ${idx + 1} (Row ${Math.floor(idx / 4) + 1}, Col ${idx % 4 + 1}) — ${s.id}: ${s.description}`),
			"Zero part cross-bleeding across cells; preserve 100% of the artist stroke quality and cel-shading."
		].join("\n"),
		bodyLayers: bodySpecs.map((s) => s.id),
		headLayers: headSpecs.map((s) => s.id),
		bodyResolutionPx: bodyRes,
		headResolutionPx: headRes,
		headCropBoxNorm: crop,
		chromaKeyHex,
		bodyGrid: [3, 3],
		headGrid: [4, 2]
	};
}
function encodeBase64Bytes(bytes) {
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
	let out = "";
	for (let i = 0; i < bytes.length; i += 3) {
		const b0 = bytes[i];
		const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
		const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
		const n = b0 << 16 | b1 << 8 | b2;
		out += alphabet[n >>> 18 & 63];
		out += alphabet[n >>> 12 & 63];
		out += i + 1 < bytes.length ? alphabet[n >>> 6 & 63] : "=";
		out += i + 2 < bytes.length ? alphabet[n & 63] : "=";
	}
	return out;
}
function decodeBase64Bytes(b64) {
	const clean = b64.replace(/[^A-Za-z0-9+/=]/g, "");
	const lut = (/* @__PURE__ */ new Int16Array(128)).fill(-1);
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
	for (let i = 0; i < 64; i++) lut[alphabet.charCodeAt(i)] = i;
	const pad = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
	const outLen = Math.max(0, (clean.length * 3 >>> 2) - pad);
	const out = new Uint8Array(outLen);
	let p = 0;
	for (let i = 0; i < clean.length; i += 4) {
		var _lut$clean$charCodeAt, _lut$clean$charCodeAt2, _lut$clean$charCodeAt3, _lut$clean$charCodeAt4;
		const c0 = (_lut$clean$charCodeAt = lut[clean.charCodeAt(i)]) !== null && _lut$clean$charCodeAt !== void 0 ? _lut$clean$charCodeAt : 0;
		const c1 = (_lut$clean$charCodeAt2 = lut[clean.charCodeAt(i + 1)]) !== null && _lut$clean$charCodeAt2 !== void 0 ? _lut$clean$charCodeAt2 : 0;
		const c2 = (_lut$clean$charCodeAt3 = lut[clean.charCodeAt(i + 2)]) !== null && _lut$clean$charCodeAt3 !== void 0 ? _lut$clean$charCodeAt3 : 0;
		const c3 = (_lut$clean$charCodeAt4 = lut[clean.charCodeAt(i + 3)]) !== null && _lut$clean$charCodeAt4 !== void 0 ? _lut$clean$charCodeAt4 : 0;
		const n = c0 << 18 | c1 << 12 | (c2 & 63) << 6 | c3 & 63;
		if (p < outLen) out[p++] = n >>> 16 & 255;
		if (p < outLen) out[p++] = n >>> 8 & 255;
		if (p < outLen) out[p++] = n & 255;
	}
	return out;
}
async function inflateZlibBytesAsync(compressed) {
	const G = globalThis;
	if (!G.DecompressionStream) throw new Error("decodePngRgbaAsync25D: runtime lacks DecompressionStream(\"deflate\")");
	const ds = new G.DecompressionStream("deflate");
	const writer = ds.writable.getWriter();
	const writePromise = writer.write(compressed).then(() => writer.close());
	const reader = ds.readable.getReader();
	const chunks = [];
	let total = 0;
	while (true) {
		const step = await reader.read();
		if (step.done || !step.value) break;
		chunks.push(step.value);
		total += step.value.byteLength;
	}
	await writePromise;
	const out = new Uint8Array(total);
	let off = 0;
	for (const c of chunks) {
		out.set(c, off);
		off += c.byteLength;
	}
	return out;
}
function paethPredictor(a, b, c) {
	const p = a + b - c;
	const pa = Math.abs(p - a);
	const pb = Math.abs(p - b);
	const pc = Math.abs(p - c);
	if (pa <= pb && pa <= pc) return a;
	if (pb <= pc) return b;
	return c;
}
/**
* Isomorphic zero-dependency RFC-2083 PNG -> RGBA8 decoder (`8-bit` RGB, RGBA, grayscale, gray+alpha, and `PLTE`/`tRNS`).
*/
async function decodePngRgbaAsync25D(pngBytes) {
	if (pngBytes.length < 33 || pngBytes[0] !== 137 || pngBytes[1] !== 80 || pngBytes[2] !== 78 || pngBytes[3] !== 71) throw new Error("decodePngRgbaAsync25D: invalid PNG signature");
	const dv = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);
	let width = 0;
	let height = 0;
	let bitDepth = 8;
	let colorType = 6;
	let plte = null;
	let trns = null;
	const idatParts = [];
	let idatTotal = 0;
	let pos = 8;
	while (pos + 8 <= pngBytes.length) {
		const len = dv.getUint32(pos, false);
		const type = String.fromCharCode(pngBytes[pos + 4]) + String.fromCharCode(pngBytes[pos + 5]) + String.fromCharCode(pngBytes[pos + 6]) + String.fromCharCode(pngBytes[pos + 7]);
		const start = pos + 8;
		const end = start + len;
		if (end + 4 > pngBytes.length) break;
		if (type === "IHDR") {
			width = dv.getUint32(start, false);
			height = dv.getUint32(start + 4, false);
			bitDepth = pngBytes[start + 8];
			colorType = pngBytes[start + 9];
		} else if (type === "PLTE") plte = pngBytes.subarray(start, end);
		else if (type === "tRNS") trns = pngBytes.subarray(start, end);
		else if (type === "IDAT") {
			const slice = pngBytes.subarray(start, end);
			idatParts.push(slice);
			idatTotal += slice.byteLength;
		} else if (type === "IEND") break;
		pos = end + 4;
	}
	if (width <= 0 || height <= 0 || bitDepth !== 8) throw new Error(`decodePngRgbaAsync25D: unsupported IHDR (${width}x${height}, bitDepth=${bitDepth})`);
	const idat = new Uint8Array(idatTotal);
	let ioff = 0;
	for (const part of idatParts) {
		idat.set(part, ioff);
		ioff += part.byteLength;
	}
	const raw = await inflateZlibBytesAsync(idat);
	const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
	const stride = width * channels;
	const recon = new Uint8Array(height * stride);
	let srcOff = 0;
	for (let y = 0; y < height; y++) {
		var _raw$srcOff;
		const filter = (_raw$srcOff = raw[srcOff++]) !== null && _raw$srcOff !== void 0 ? _raw$srcOff : 0;
		const rowOff = y * stride;
		const prevOff = (y - 1) * stride;
		for (let x = 0; x < stride; x++) {
			var _raw$srcOff2;
			const byte = (_raw$srcOff2 = raw[srcOff++]) !== null && _raw$srcOff2 !== void 0 ? _raw$srcOff2 : 0;
			const a = x >= channels ? recon[rowOff + x - channels] : 0;
			const b = y > 0 ? recon[prevOff + x] : 0;
			const c = y > 0 && x >= channels ? recon[prevOff + x - channels] : 0;
			let val = byte;
			if (filter === 1) val = byte + a & 255;
			else if (filter === 2) val = byte + b & 255;
			else if (filter === 3) val = byte + (a + b >>> 1) & 255;
			else if (filter === 4) val = byte + paethPredictor(a, b, c) & 255;
			recon[rowOff + x] = val;
		}
	}
	const rgba = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		const di = i * 4;
		if (colorType === 6) {
			const si = i * 4;
			rgba[di] = recon[si];
			rgba[di + 1] = recon[si + 1];
			rgba[di + 2] = recon[si + 2];
			rgba[di + 3] = recon[si + 3];
		} else if (colorType === 2) {
			const si = i * 3;
			rgba[di] = recon[si];
			rgba[di + 1] = recon[si + 1];
			rgba[di + 2] = recon[si + 2];
			rgba[di + 3] = 255;
		} else if (colorType === 3 && plte) {
			var _plte, _plte2, _plte3;
			const idx = recon[i];
			rgba[di] = (_plte = plte[idx * 3]) !== null && _plte !== void 0 ? _plte : 0;
			rgba[di + 1] = (_plte2 = plte[idx * 3 + 1]) !== null && _plte2 !== void 0 ? _plte2 : 0;
			rgba[di + 2] = (_plte3 = plte[idx * 3 + 2]) !== null && _plte3 !== void 0 ? _plte3 : 0;
			rgba[di + 3] = trns && idx < trns.length ? trns[idx] : 255;
		} else if (colorType === 4) {
			const g = recon[i * 2];
			rgba[di] = g;
			rgba[di + 1] = g;
			rgba[di + 2] = g;
			rgba[di + 3] = recon[i * 2 + 1];
		} else {
			const g = recon[i];
			rgba[di] = g;
			rgba[di + 1] = g;
			rgba[di + 2] = g;
			rgba[di + 3] = 255;
		}
	}
	return {
		width,
		height,
		rgba
	};
}
function cropRgbaSubrect(rgba, width, height, boxNorm) {
	const x0 = Math.max(0, Math.min(width - 1, Math.floor(boxNorm[0] * width)));
	const y0 = Math.max(0, Math.min(height - 1, Math.floor(boxNorm[1] * height)));
	const x1 = Math.max(x0 + 1, Math.min(width, Math.ceil(boxNorm[2] * width)));
	const y1 = Math.max(y0 + 1, Math.min(height, Math.ceil(boxNorm[3] * height)));
	const cw = x1 - x0;
	const ch = y1 - y0;
	const out = new Uint8ClampedArray(cw * ch * 4);
	for (let y = 0; y < ch; y++) {
		const srcStart = ((y0 + y) * width + x0) * 4;
		out.set(rgba.subarray(srcStart, srcStart + cw * 4), y * cw * 4);
	}
	return {
		width: cw,
		height: ch,
		rgba: out
	};
}
const JPEG_ZIGZAG_25D = new Uint8Array([
	0,
	1,
	8,
	16,
	9,
	2,
	3,
	10,
	17,
	24,
	32,
	25,
	18,
	11,
	4,
	5,
	12,
	19,
	26,
	33,
	40,
	48,
	41,
	34,
	27,
	20,
	13,
	6,
	7,
	14,
	21,
	28,
	35,
	42,
	49,
	56,
	57,
	50,
	43,
	36,
	29,
	22,
	15,
	23,
	30,
	37,
	44,
	51,
	58,
	59,
	52,
	45,
	38,
	31,
	39,
	46,
	53,
	60,
	61,
	54,
	47,
	55,
	62,
	63
]);
function buildJpegHuffmanTable25D(lengths, symbols) {
	const maxCode = (/* @__PURE__ */ new Int32Array(17)).fill(-1);
	const valOffset = /* @__PURE__ */ new Int32Array(17);
	let code = 0;
	let symIdx = 0;
	for (let bits = 1; bits <= 16; bits++) {
		const count = lengths[bits - 1];
		if (count > 0) {
			valOffset[bits] = symIdx - code;
			symIdx += count;
			maxCode[bits] = code + count - 1;
			code += count;
		}
		code <<= 1;
	}
	return {
		maxCode,
		valOffset,
		symbols
	};
}
function idct8x8Block25D(coef, off, qt, out, outStride, outOff) {
	const C0 = .3535533905932738;
	const COS = JPEG_IDCT_COS_25D;
	const tmp = /* @__PURE__ */ new Float32Array(64);
	for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) {
		let sum = 0;
		for (let u = 0; u < 8; u++) {
			const cu = coef[off + v * 8 + u];
			if (cu === 0) continue;
			const dq = cu * qt[v * 8 + u];
			sum += (u === 0 ? C0 : .5) * dq * COS[x * 8 + u];
		}
		tmp[v * 8 + x] = sum;
	}
	for (let y = 0; y < 8; y++) {
		const rowBase = outOff + y * outStride;
		for (let x = 0; x < 8; x++) {
			let sum = 0;
			for (let v = 0; v < 8; v++) {
				const tv = tmp[v * 8 + x];
				if (tv === 0) continue;
				sum += (v === 0 ? C0 : .5) * tv * COS[y * 8 + v];
			}
			const px = Math.round(sum + 128);
			out[rowBase + x] = px < 0 ? 0 : px > 255 ? 255 : px;
		}
	}
}
const JPEG_IDCT_COS_25D = (() => {
	const table = /* @__PURE__ */ new Float32Array(64);
	for (let x = 0; x < 8; x++) for (let u = 0; u < 8; u++) table[x * 8 + u] = Math.cos((2 * x + 1) * u * Math.PI / 16);
	return table;
})();
/**
* Isomorphic zero-dependency ISO/IEC 10918-1 JPEG (`SOF0` Baseline, `SOF1` Extended & `SOF2` Progressive,
* `4:4:4` / `4:2:2` / `4:2:0` / Grayscale) -> RGBA8 decoder.
*/
function decodeJpegRgba25D(jpegBytes) {
	if (jpegBytes.length < 4 || jpegBytes[0] !== 255 || jpegBytes[1] !== 216) throw new Error("decodeJpegRgba25D: invalid JPEG SOI signature");
	const quantTables = [];
	const dcTables = [];
	const acTables = [];
	let width = 0;
	let height = 0;
	let progressive = false;
	let maxH = 1;
	let maxV = 1;
	let mcusPerRow = 0;
	let mcusPerCol = 0;
	let restartInterval = 0;
	const comps = [];
	const compById = /* @__PURE__ */ new Map();
	let pos = 2;
	const len = jpegBytes.length;
	while (pos < len) {
		if (jpegBytes[pos] !== 255) {
			pos++;
			continue;
		}
		while (pos < len && jpegBytes[pos] === 255) pos++;
		if (pos >= len) break;
		const marker = jpegBytes[pos++];
		if (marker === 217) break;
		if (marker === 216 || marker === 1 || marker >= 208 && marker <= 215) continue;
		if (pos + 2 > len) break;
		const segLen = jpegBytes[pos] << 8 | jpegBytes[pos + 1];
		const segEnd = Math.min(len, pos + segLen);
		let p = pos + 2;
		if (marker === 219) {
			while (p < segEnd) {
				const info = jpegBytes[p++];
				const pq = info >>> 4;
				const tq = info & 15;
				const qt = /* @__PURE__ */ new Int32Array(64);
				for (let k = 0; k < 64 && p < segEnd; k++) {
					const val = pq === 0 ? jpegBytes[p++] : jpegBytes[p++] << 8 | jpegBytes[p++];
					qt[JPEG_ZIGZAG_25D[k]] = val;
				}
				quantTables[tq] = qt;
			}
			pos = segEnd;
		} else if (marker === 192 || marker === 193 || marker === 194) {
			progressive = marker === 194;
			const precision = jpegBytes[p++];
			if (precision !== 8) throw new Error(`decodeJpegRgba25D: unsupported JPEG sample precision ${precision}`);
			height = jpegBytes[p] << 8 | jpegBytes[p + 1];
			width = jpegBytes[p + 2] << 8 | jpegBytes[p + 3];
			p += 4;
			const nf = jpegBytes[p++];
			comps.length = 0;
			compById.clear();
			maxH = 1;
			maxV = 1;
			const rawSpecs = [];
			for (let i = 0; i < nf; i++) {
				const id = jpegBytes[p++];
				const hv = jpegBytes[p++];
				const tq = jpegBytes[p++];
				const h = Math.max(1, hv >>> 4);
				const v = Math.max(1, hv & 15);
				if (h > maxH) maxH = h;
				if (v > maxV) maxV = v;
				rawSpecs.push({
					id,
					h,
					v,
					tq
				});
			}
			mcusPerRow = Math.ceil(width / (maxH * 8));
			mcusPerCol = Math.ceil(height / (maxV * 8));
			for (const s of rawSpecs) {
				const blocksX = mcusPerRow * s.h;
				const blocksY = mcusPerCol * s.v;
				const c = {
					...s,
					blocksX,
					blocksY,
					blocks: new Int32Array(blocksX * blocksY * 64),
					dcPred: 0
				};
				comps.push(c);
				compById.set(c.id, c);
			}
			pos = segEnd;
		} else if (marker === 196) {
			while (p < segEnd) {
				const info = jpegBytes[p++];
				const tc = info >>> 4;
				const th = info & 15;
				const lengths = jpegBytes.subarray(p, p + 16);
				p += 16;
				let totalSyms = 0;
				for (let i = 0; i < 16; i++) totalSyms += lengths[i];
				const symbols = new Uint8Array(jpegBytes.subarray(p, p + totalSyms));
				p += totalSyms;
				const tbl = buildJpegHuffmanTable25D(lengths, symbols);
				if (tc === 0) dcTables[th] = tbl;
				else acTables[th] = tbl;
			}
			pos = segEnd;
		} else if (marker === 221) {
			restartInterval = jpegBytes[p] << 8 | jpegBytes[p + 1];
			pos = segEnd;
		} else if (marker === 218) {
			const ns = jpegBytes[p++];
			const scanComps = [];
			for (let i = 0; i < ns; i++) {
				var _compById$get;
				const csId = jpegBytes[p++];
				const tdta = jpegBytes[p++];
				const comp = (_compById$get = compById.get(csId)) !== null && _compById$get !== void 0 ? _compById$get : comps[i];
				comp.dcPred = 0;
				scanComps.push({
					comp,
					td: tdta >>> 4,
					ta: tdta & 15
				});
			}
			const Ss = jpegBytes[p++];
			const Se = jpegBytes[p++];
			const hl = jpegBytes[p++];
			const Ah = hl >>> 4;
			const Al = hl & 15;
			let scanPos = segEnd;
			let bitBuf = 0;
			let bitCnt = 0;
			let eobrun = 0;
			let hitMarker = false;
			const fillBits = (need) => {
				while (bitCnt < need) {
					if (hitMarker || scanPos >= len) {
						bitBuf = bitBuf << 8;
						bitCnt += 8;
						continue;
					}
					const b = jpegBytes[scanPos++];
					if (b === 255) {
						let nextPos = scanPos;
						while (nextPos < len && jpegBytes[nextPos] === 255) nextPos++;
						if (nextPos < len && jpegBytes[nextPos] === 0) {
							scanPos = nextPos + 1;
							bitBuf = bitBuf << 8 | 255;
							bitCnt += 8;
						} else {
							scanPos--;
							hitMarker = true;
						}
					} else {
						bitBuf = bitBuf << 8 | b;
						bitCnt += 8;
					}
				}
			};
			const readBits = (n) => {
				if (n === 0) return 0;
				fillBits(n);
				bitCnt -= n;
				return bitBuf >>> bitCnt & (1 << n) - 1;
			};
			const decodeHuff = (tbl) => {
				if (!tbl) throw new Error("decodeJpegRgba25D: missing Huffman table");
				let code = 0;
				for (let bits = 1; bits <= 16; bits++) {
					code = code << 1 | readBits(1);
					const maxC = tbl.maxCode[bits];
					if (maxC >= 0 && code <= maxC) return tbl.symbols[code + tbl.valOffset[bits]];
				}
				return 0;
			};
			const extendSign = (v, bits) => bits > 0 && v < 1 << bits - 1 ? v - ((1 << bits) - 1) : v;
			const decodeBlock = (sc, blockOff) => {
				const blk = sc.comp.blocks;
				if (!progressive) {
					const t = decodeHuff(dcTables[sc.td]);
					const diff = t === 0 ? 0 : extendSign(readBits(t), t);
					sc.comp.dcPred += diff;
					blk[blockOff] = sc.comp.dcPred;
					let k = 1;
					const acTbl = acTables[sc.ta];
					while (k < 64) {
						const rs = decodeHuff(acTbl);
						const s = rs & 15;
						const r = rs >>> 4;
						if (s === 0) {
							if (r === 15) {
								k += 16;
								continue;
							}
							break;
						}
						k += r;
						if (k < 64) blk[blockOff + JPEG_ZIGZAG_25D[k]] = extendSign(readBits(s), s);
						k++;
					}
				} else if (Ss === 0) {
					if (Ah === 0) {
						const t = decodeHuff(dcTables[sc.td]);
						const diff = t === 0 ? 0 : extendSign(readBits(t), t);
						sc.comp.dcPred += diff;
						blk[blockOff] = sc.comp.dcPred << Al;
					} else blk[blockOff] |= readBits(1) << Al;
				} else if (Ah === 0) {
					if (eobrun > 0) {
						eobrun--;
						return;
					}
					const acTbl = acTables[sc.ta];
					for (let k = Ss; k <= Se; k++) {
						const rs = decodeHuff(acTbl);
						const s = rs & 15;
						const r = rs >>> 4;
						if (s === 0) {
							if (r < 15) {
								eobrun = (1 << r) + readBits(r) - 1;
								break;
							}
							k += 15;
						} else {
							k += r;
							if (k <= Se) blk[blockOff + JPEG_ZIGZAG_25D[k]] = extendSign(readBits(s), s) << Al;
						}
					}
				} else {
					const p1 = 1 << Al;
					const m1 = -1 << Al;
					const acTbl = acTables[sc.ta];
					let k = Ss;
					if (eobrun === 0) for (; k <= Se; k++) {
						const rs = decodeHuff(acTbl);
						const s = rs & 15;
						let r = rs >>> 4;
						let newCoef = 0;
						if (s !== 0) newCoef = readBits(1) === 1 ? p1 : m1;
						else if (r !== 15) {
							eobrun = (1 << r) + readBits(r);
							break;
						}
						do {
							const idx = blockOff + JPEG_ZIGZAG_25D[k];
							const cur = blk[idx];
							if (cur !== 0) {
								if (readBits(1) === 1 && (cur & p1) === 0) blk[idx] = cur >= 0 ? cur + p1 : cur + m1;
							} else if (--r < 0) break;
							k++;
						} while (k <= Se);
						if (newCoef !== 0 && k <= Se) blk[blockOff + JPEG_ZIGZAG_25D[k]] = newCoef;
					}
					if (eobrun > 0) {
						for (; k <= Se; k++) {
							const idx = blockOff + JPEG_ZIGZAG_25D[k];
							const cur = blk[idx];
							if (cur !== 0 && readBits(1) === 1 && (cur & p1) === 0) blk[idx] = cur >= 0 ? cur + p1 : cur + m1;
						}
						eobrun--;
					}
				}
			};
			const checkRestart = (doneCount, totalCount) => {
				if (restartInterval > 0 && doneCount > 0 && doneCount < totalCount && doneCount % restartInterval === 0) {
					bitBuf = 0;
					bitCnt = 0;
					eobrun = 0;
					hitMarker = false;
					for (const sc of scanComps) sc.comp.dcPred = 0;
					while (scanPos < len && jpegBytes[scanPos] === 255) scanPos++;
					if (scanPos < len && jpegBytes[scanPos] >= 208 && jpegBytes[scanPos] <= 215) scanPos++;
				}
			};
			if (ns === 1) {
				const sc = scanComps[0];
				const visBlocksX = Math.ceil(width * sc.comp.h / (maxH * 8));
				const visBlocksY = Math.ceil(height * sc.comp.v / (maxV * 8));
				const total = visBlocksX * visBlocksY;
				let count = 0;
				for (let by = 0; by < visBlocksY; by++) for (let bx = 0; bx < visBlocksX; bx++) {
					checkRestart(count, total);
					decodeBlock(sc, (by * sc.comp.blocksX + bx) * 64);
					count++;
				}
			} else {
				const total = mcusPerRow * mcusPerCol;
				let count = 0;
				for (let my = 0; my < mcusPerCol; my++) for (let mx = 0; mx < mcusPerRow; mx++) {
					checkRestart(count, total);
					for (const sc of scanComps) for (let vy = 0; vy < sc.comp.v; vy++) for (let vx = 0; vx < sc.comp.h; vx++) {
						const bx = mx * sc.comp.h + vx;
						decodeBlock(sc, ((my * sc.comp.v + vy) * sc.comp.blocksX + bx) * 64);
					}
					count++;
				}
			}
			pos = scanPos;
		} else pos = segEnd;
	}
	if (width <= 0 || height <= 0 || comps.length === 0) throw new Error("decodeJpegRgba25D: missing SOF header");
	const planes = comps.map((c) => {
		var _quantTables$c$tq;
		const pw = c.blocksX * 8;
		const ph = c.blocksY * 8;
		const plane = new Uint8Array(pw * ph);
		const qt = (_quantTables$c$tq = quantTables[c.tq]) !== null && _quantTables$c$tq !== void 0 ? _quantTables$c$tq : (/* @__PURE__ */ new Int32Array(64)).fill(1);
		for (let by = 0; by < c.blocksY; by++) for (let bx = 0; bx < c.blocksX; bx++) idct8x8Block25D(c.blocks, (by * c.blocksX + bx) * 64, qt, plane, pw, by * 8 * pw + bx * 8);
		return {
			comp: c,
			pw,
			ph,
			plane
		};
	});
	const samplePlane = (pl, x, y) => {
		if (pl.comp.h === maxH && pl.comp.v === maxV) return pl.plane[y * pl.pw + x];
		const sx = (x + .5) * pl.comp.h / maxH - .5;
		const sy = (y + .5) * pl.comp.v / maxV - .5;
		const x0 = Math.max(0, Math.min(pl.pw - 1, Math.floor(sx)));
		const y0 = Math.max(0, Math.min(pl.ph - 1, Math.floor(sy)));
		const x1 = Math.min(pl.pw - 1, x0 + 1);
		const y1 = Math.min(pl.ph - 1, y0 + 1);
		const fx = Math.max(0, sx - x0);
		const fy = Math.max(0, sy - y0);
		const v00 = pl.plane[y0 * pl.pw + x0];
		const v10 = pl.plane[y0 * pl.pw + x1];
		const v01 = pl.plane[y1 * pl.pw + x0];
		const v11 = pl.plane[y1 * pl.pw + x1];
		return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
	};
	const rgba = new Uint8ClampedArray(width * height * 4);
	const p0 = planes[0];
	const p1 = planes[1];
	const p2 = planes[2];
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
		const di = (y * width + x) * 4;
		const Y = samplePlane(p0, x, y);
		if (!p1 || !p2) {
			const g = Math.round(Y);
			rgba[di] = g;
			rgba[di + 1] = g;
			rgba[di + 2] = g;
			rgba[di + 3] = 255;
		} else {
			const Cb = samplePlane(p1, x, y) - 128;
			const Cr = samplePlane(p2, x, y) - 128;
			rgba[di] = Math.round(Y + 1.402 * Cr);
			rgba[di + 1] = Math.round(Y - .344136 * Cb - .714136 * Cr);
			rgba[di + 2] = Math.round(Y + 1.772 * Cb);
			rgba[di + 3] = 255;
		}
	}
	return {
		width,
		height,
		rgba
	};
}
/**
* Universal zero-dependency PNG (`image/png`) + JPEG (`image/jpeg`) -> RGBA8 decoder
* (with automatic `createImageBitmap` + `OffscreenCanvas` WebP fallback in browser runtimes).
*/
async function decodeImageRgbaAsync25D(imageBytes) {
	if (imageBytes.length >= 8 && imageBytes[0] === 137 && imageBytes[1] === 80 && imageBytes[2] === 78 && imageBytes[3] === 71) return decodePngRgbaAsync25D(imageBytes);
	if (imageBytes.length >= 4 && imageBytes[0] === 255 && imageBytes[1] === 216) return decodeJpegRgba25D(imageBytes);
	const G = globalThis;
	if (G.Blob && G.createImageBitmap && G.OffscreenCanvas) {
		const bmp = await G.createImageBitmap(new G.Blob([imageBytes]));
		try {
			const ctx = new G.OffscreenCanvas(bmp.width, bmp.height).getContext("2d");
			if (ctx) {
				ctx.drawImage(bmp, 0, 0);
				return {
					width: bmp.width,
					height: bmp.height,
					rgba: ctx.getImageData(0, 0, bmp.width, bmp.height).data
				};
			}
		} finally {
			var _bmp$close;
			(_bmp$close = bmp.close) === null || _bmp$close === void 0 ? void 0 : _bmp$close.call(bmp);
		}
	}
	throw new Error("decodeImageRgbaAsync25D: unsupported image format (expected PNG or JPEG)");
}
const JPEG_STD_DC_LUMA_NR_25D = new Uint8Array([
	0,
	1,
	5,
	1,
	1,
	1,
	1,
	1,
	1,
	0,
	0,
	0,
	0,
	0,
	0,
	0
]);
const JPEG_STD_DC_LUMA_VAL_25D = new Uint8Array([
	0,
	1,
	2,
	3,
	4,
	5,
	6,
	7,
	8,
	9,
	10,
	11
]);
const JPEG_STD_DC_CHROMA_NR_25D = new Uint8Array([
	0,
	3,
	1,
	1,
	1,
	1,
	1,
	1,
	1,
	1,
	1,
	0,
	0,
	0,
	0,
	0
]);
const JPEG_STD_DC_CHROMA_VAL_25D = new Uint8Array([
	0,
	1,
	2,
	3,
	4,
	5,
	6,
	7,
	8,
	9,
	10,
	11
]);
const JPEG_STD_AC_NR_25D = new Uint8Array([
	0,
	2,
	1,
	3,
	3,
	2,
	4,
	3,
	5,
	5,
	4,
	4,
	0,
	0,
	1,
	125
]);
const JPEG_STD_AC_VAL_25D = new Uint8Array([
	1,
	2,
	3,
	0,
	4,
	17,
	5,
	18,
	33,
	49,
	65,
	6,
	19,
	81,
	97,
	7,
	34,
	113,
	20,
	50,
	129,
	145,
	161,
	8,
	35,
	66,
	177,
	193,
	21,
	82,
	209,
	240,
	36,
	51,
	98,
	114,
	130,
	9,
	10,
	22,
	23,
	24,
	25,
	26,
	37,
	38,
	39,
	40,
	41,
	42,
	52,
	53,
	54,
	55,
	56,
	57,
	58,
	67,
	68,
	69,
	70,
	71,
	72,
	73,
	74,
	83,
	84,
	85,
	86,
	87,
	88,
	89,
	90,
	99,
	100,
	101,
	102,
	103,
	104,
	105,
	106,
	115,
	116,
	117,
	118,
	119,
	120,
	121,
	122,
	131,
	132,
	133,
	134,
	135,
	136,
	137,
	138,
	146,
	147,
	148,
	149,
	150,
	151,
	152,
	153,
	154,
	162,
	163,
	164,
	165,
	166,
	167,
	168,
	169,
	170,
	178,
	179,
	180,
	181,
	182,
	183,
	184,
	185,
	186,
	194,
	195,
	196,
	197,
	198,
	199,
	200,
	201,
	202,
	210,
	211,
	212,
	213,
	214,
	215,
	216,
	217,
	218,
	225,
	226,
	227,
	228,
	229,
	230,
	231,
	232,
	233,
	234,
	241,
	242,
	243,
	244,
	245,
	246,
	247,
	248,
	249,
	250
]);
const JPEG_BASE_LUMA_QT_25D = new Uint8Array([
	16,
	11,
	10,
	16,
	24,
	40,
	51,
	61,
	12,
	12,
	14,
	19,
	26,
	58,
	60,
	55,
	14,
	13,
	16,
	24,
	40,
	57,
	69,
	56,
	14,
	17,
	22,
	29,
	51,
	87,
	80,
	62,
	18,
	22,
	37,
	56,
	68,
	109,
	103,
	77,
	24,
	35,
	55,
	64,
	81,
	104,
	113,
	92,
	49,
	64,
	78,
	87,
	103,
	121,
	120,
	101,
	72,
	92,
	95,
	98,
	112,
	100,
	103,
	99
]);
const JPEG_INV_ZIGZAG_25D = (() => {
	const inv = /* @__PURE__ */ new Uint8Array(64);
	for (let k = 0; k < 64; k++) inv[JPEG_ZIGZAG_25D[k]] = k;
	return inv;
})();
function buildJpegEncHuffLut25D(nrcodes, values) {
	const code = /* @__PURE__ */ new Uint16Array(256);
	const len = /* @__PURE__ */ new Uint8Array(256);
	let c = 0;
	let p = 0;
	for (let bits = 1; bits <= 16; bits++) {
		const cnt = nrcodes[bits - 1];
		for (let i = 0; i < cnt; i++) {
			const sym = values[p++];
			code[sym] = c++;
			len[sym] = bits;
		}
		c <<= 1;
	}
	return {
		code,
		len
	};
}
/**
* Pure-TypeScript zero-dependency ISO/IEC 10918-1 `SOF0` baseline JPEG encoder (`image/jpeg`).
* Shrinks 768x768 reference portrait uploads from ~3 MB PNG down to ~85 KB JPEG for fast, stall-free HTTP requests.
*/
function encodeJpegRgba25D(width, height, rgba, options = {}) {
	var _options$quality, _options$subsample;
	const quality = Math.max(10, Math.min(100, Math.round((_options$quality = options.quality) !== null && _options$quality !== void 0 ? _options$quality : 88)));
	const subsample420 = (_options$subsample = options.subsample420) !== null && _options$subsample !== void 0 ? _options$subsample : true;
	const qScale = quality < 50 ? 5e3 / quality : 200 - quality * 2;
	const qt = /* @__PURE__ */ new Uint8Array(64);
	const qtZig = /* @__PURE__ */ new Uint8Array(64);
	for (let i = 0; i < 64; i++) {
		const qv = Math.max(1, Math.min(255, Math.floor((JPEG_BASE_LUMA_QT_25D[i] * qScale + 50) / 100)));
		qt[i] = qv;
	}
	for (let k = 0; k < 64; k++) qtZig[k] = qt[JPEG_ZIGZAG_25D[k]];
	const out = [255, 216];
	const u16 = (v) => out.push(v >>> 8 & 255, v & 255);
	out.push(255, 219);
	u16(67);
	out.push(0);
	for (let k = 0; k < 64; k++) out.push(qtZig[k]);
	out.push(255, 192);
	u16(17);
	out.push(8);
	u16(height);
	u16(width);
	out.push(3, 1, subsample420 ? 34 : 17, 0, 2, 17, 0, 3, 17, 0);
	const writeDht = (info, nr, vals) => {
		out.push(255, 196);
		u16(19 + vals.length);
		out.push(info);
		for (let i = 0; i < 16; i++) out.push(nr[i]);
		for (let i = 0; i < vals.length; i++) out.push(vals[i]);
	};
	writeDht(0, JPEG_STD_DC_LUMA_NR_25D, JPEG_STD_DC_LUMA_VAL_25D);
	writeDht(16, JPEG_STD_AC_NR_25D, JPEG_STD_AC_VAL_25D);
	writeDht(1, JPEG_STD_DC_CHROMA_NR_25D, JPEG_STD_DC_CHROMA_VAL_25D);
	writeDht(17, JPEG_STD_AC_NR_25D, JPEG_STD_AC_VAL_25D);
	out.push(255, 218);
	u16(12);
	out.push(3, 1, 0, 2, 17, 3, 17, 0, 63, 0);
	const dcL = buildJpegEncHuffLut25D(JPEG_STD_DC_LUMA_NR_25D, JPEG_STD_DC_LUMA_VAL_25D);
	const acL = buildJpegEncHuffLut25D(JPEG_STD_AC_NR_25D, JPEG_STD_AC_VAL_25D);
	const dcC = buildJpegEncHuffLut25D(JPEG_STD_DC_CHROMA_NR_25D, JPEG_STD_DC_CHROMA_VAL_25D);
	let bitBuf = 0;
	let bitCnt = 0;
	const putBits = (val, n) => {
		if (n === 0) return;
		bitBuf = bitBuf << n | val & (1 << n) - 1;
		bitCnt += n;
		while (bitCnt >= 8) {
			bitCnt -= 8;
			const b = bitBuf >>> bitCnt & 255;
			out.push(b);
			if (b === 255) out.push(0);
		}
	};
	const bitCategory = (v) => {
		if (v === 0) return {
			cat: 0,
			bits: 0
		};
		let cat = 0;
		let t = Math.abs(v);
		while (t > 0) {
			cat++;
			t >>>= 1;
		}
		return {
			cat,
			bits: v > 0 ? v : v + ((1 << cat) - 1)
		};
	};
	const C0 = .3535533905932738;
	const tmp = /* @__PURE__ */ new Float32Array(64);
	const zz = /* @__PURE__ */ new Int32Array(64);
	const encodeBlock = (blk, prevDc, dcLut) => {
		for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) {
			let sum = 0;
			for (let x = 0; x < 8; x++) sum += blk[y * 8 + x] * JPEG_IDCT_COS_25D[x * 8 + u];
			tmp[y * 8 + u] = sum * (u === 0 ? C0 : .5);
		}
		for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) {
			let sum = 0;
			for (let y = 0; y < 8; y++) sum += tmp[y * 8 + u] * JPEG_IDCT_COS_25D[y * 8 + v];
			const natIdx = v * 8 + u;
			zz[JPEG_INV_ZIGZAG_25D[natIdx]] = Math.round(sum * (v === 0 ? C0 : .5) / qt[natIdx]);
		}
		const dc = zz[0];
		const diff = dc - prevDc;
		const dcCat = bitCategory(diff);
		putBits(dcLut.code[dcCat.cat], dcLut.len[dcCat.cat]);
		putBits(dcCat.bits, dcCat.cat);
		let zeroRun = 0;
		for (let k = 1; k < 64; k++) {
			const ac = zz[k];
			if (ac === 0) zeroRun++;
			else {
				while (zeroRun >= 16) {
					putBits(acL.code[240], acL.len[240]);
					zeroRun -= 16;
				}
				const acCat = bitCategory(ac);
				const sym = zeroRun << 4 | acCat.cat;
				putBits(acL.code[sym], acL.len[sym]);
				putBits(acCat.bits, acCat.cat);
				zeroRun = 0;
			}
		}
		if (zeroRun > 0) putBits(acL.code[0], acL.len[0]);
		return dc;
	};
	const sampleYCbCr = (px, py) => {
		const cx = Math.min(width - 1, Math.max(0, px));
		const i = (Math.min(height - 1, Math.max(0, py)) * width + cx) * 4;
		const a = rgba[i + 3] / 255;
		const r = rgba[i] * a + 255 * (1 - a);
		const g = rgba[i + 1] * a + 255 * (1 - a);
		const b = rgba[i + 2] * a + 255 * (1 - a);
		return [
			.299 * r + .587 * g + .114 * b - 128,
			-.168736 * r - .331264 * g + .5 * b,
			.5 * r - .418688 * g - .081312 * b
		];
	};
	let dcY = 0;
	let dcCb = 0;
	let dcCr = 0;
	const blk = /* @__PURE__ */ new Float32Array(64);
	const step = subsample420 ? 16 : 8;
	for (let my = 0; my < height; my += step) for (let mx = 0; mx < width; mx += step) if (subsample420) {
		for (let vy = 0; vy < 2; vy++) for (let vx = 0; vx < 2; vx++) {
			for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) blk[y * 8 + x] = sampleYCbCr(mx + vx * 8 + x, my + vy * 8 + y)[0];
			dcY = encodeBlock(blk, dcY, dcL);
		}
		for (const chIdx of [1, 2]) {
			for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
				const s00 = sampleYCbCr(mx + x * 2, my + y * 2)[chIdx];
				const s10 = sampleYCbCr(mx + x * 2 + 1, my + y * 2)[chIdx];
				const s01 = sampleYCbCr(mx + x * 2, my + y * 2 + 1)[chIdx];
				const s11 = sampleYCbCr(mx + x * 2 + 1, my + y * 2 + 1)[chIdx];
				blk[y * 8 + x] = (s00 + s10 + s01 + s11) * .25;
			}
			if (chIdx === 1) dcCb = encodeBlock(blk, dcCb, dcC);
			else dcCr = encodeBlock(blk, dcCr, dcC);
		}
	} else for (const chIdx of [
		0,
		1,
		2
	]) {
		for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) blk[y * 8 + x] = sampleYCbCr(mx + x, my + y)[chIdx];
		if (chIdx === 0) dcY = encodeBlock(blk, dcY, dcL);
		else if (chIdx === 1) dcCb = encodeBlock(blk, dcCb, dcC);
		else dcCr = encodeBlock(blk, dcCr, dcC);
	}
	if (bitCnt > 0) putBits((1 << 8 - bitCnt) - 1, 8 - bitCnt);
	out.push(255, 217);
	return new Uint8Array(out);
}
/**
* Extracts clean alpha transparency + 2D-EDT boundary-despilled foreground RGB from an opaque studio-background
* JPEG/PNG cell (`#00FF00` green, `#FF00FF` magenta, `#00FFFF` cyan, or uniform studio backdrop).
* Leaves images that already carry native PNG transparency untouched unless `forceChromaKey` is true.
*/
function extractChromaKeyAlpha25D(rgba, width, height, options = {}) {
	var _options$chromaTolera, _options$despillStren, _options$alphaTrimPx;
	if (width <= 2 || height <= 2) return {
		rgba: new Uint8ClampedArray(rgba),
		keyed: false,
		backgroundRgb: [
			0,
			255,
			0
		]
	};
	const rs = [];
	const gs = [];
	const bs = [];
	let transparentBorder = 0;
	let totalBorder = 0;
	const pushBorder = (x, y) => {
		const i = (y * width + x) * 4;
		totalBorder++;
		if (rgba[i + 3] < 220) transparentBorder++;
		else {
			rs.push(rgba[i]);
			gs.push(rgba[i + 1]);
			bs.push(rgba[i + 2]);
		}
	};
	for (let x = 0; x < width; x++) {
		pushBorder(x, 0);
		pushBorder(x, height - 1);
	}
	for (let y = 1; y < height - 1; y++) {
		pushBorder(0, y);
		pushBorder(width - 1, y);
	}
	if (!options.forceChromaKey && !options.chromaKeyHex && totalBorder > 0 && transparentBorder / totalBorder >= .08) return {
		rgba: new Uint8ClampedArray(rgba),
		keyed: false,
		backgroundRgb: [
			0,
			0,
			0
		]
	};
	if (rs.length === 0 && !options.chromaKeyHex) return {
		rgba: new Uint8ClampedArray(rgba),
		keyed: false,
		backgroundRgb: [
			0,
			0,
			0
		]
	};
	let bgR = 0;
	let bgG = 255;
	let bgB = 0;
	if (rs.length > 0) {
		rs.sort((a, b) => a - b);
		gs.sort((a, b) => a - b);
		bs.sort((a, b) => a - b);
		const mid = rs.length >>> 1;
		bgR = rs[mid];
		bgG = gs[mid];
		bgB = bs[mid];
	}
	if (options.chromaKeyHex) {
		const explicit = parseHexRgb(options.chromaKeyHex);
		if (rs.length === 0 || Math.hypot(bgR - explicit[0], bgG - explicit[1], bgB - explicit[2]) > 95) [bgR, bgG, bgB] = explicit;
	}
	const tolScale = Math.max(.35, Math.min(2.5, (_options$chromaTolera = options.chromaTolerance) !== null && _options$chromaTolera !== void 0 ? _options$chromaTolera : 1));
	const despillStrength = Math.max(0, Math.min(2.5, (_options$despillStren = options.despillStrength) !== null && _options$despillStren !== void 0 ? _options$despillStren : 1.15));
	const alphaTrimPx = Math.max(0, Math.min(3.5, (_options$alphaTrimPx = options.alphaTrimPx) !== null && _options$alphaTrimPx !== void 0 ? _options$alphaTrimPx : .85));
	const isGreenKey = bgG - Math.max(bgR, bgB) > 55;
	const isMagentaKey = Math.min(bgR, bgB) - bgG > 55;
	const isCyanKey = Math.min(bgG, bgB) - bgR > 55;
	const isBlueKey = !isCyanKey && !isMagentaKey && bgB - Math.max(bgR, bgG) > 55;
	const isHighChroma = isGreenKey || isMagentaKey || isCyanKey || isBlueKey;
	const innerTol = (isHighChroma ? 46 : 20) * tolScale;
	const outerTol = (isHighChroma ? 96 : 46) * tolScale;
	const chromaExcessOf = (r, g, b) => {
		if (isMagentaKey) {
			if (b <= g + 3) return 0;
			if (r - b > 34 && b < r * .74) return 0;
			return Math.min(r, b) - g;
		}
		if (isGreenKey) return g - Math.max(r, b);
		if (isCyanKey) return Math.min(g, b) - r;
		if (isBlueKey) return b - Math.max(r, g);
		return 0;
	};
	const out = new Uint8ClampedArray(rgba.length);
	for (let i = 0; i < width * height; i++) {
		const i4 = i * 4;
		let r = rgba[i4];
		let g = rgba[i4 + 1];
		let b = rgba[i4 + 2];
		const srcA = rgba[i4 + 3] / 255;
		const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
		let keyA = dist <= innerTol ? 0 : dist >= outerTol ? 1 : smoothstep(innerTol, outerTol, dist);
		const excess = chromaExcessOf(r, g, b);
		if (isHighChroma && excess > 38 && dist < 138 * tolScale) keyA = Math.min(keyA, smoothstep(38 * tolScale, 136 * tolScale, dist) * .28);
		const finalA = keyA * srcA;
		if (finalA <= .02) {
			out[i4 + 3] = 0;
			continue;
		}
		if (finalA < .98) {
			const denom = Math.max(.24, keyA);
			r = Math.max(0, Math.min(255, Math.round((r - (1 - keyA) * bgR) / denom)));
			g = Math.max(0, Math.min(255, Math.round((g - (1 - keyA) * bgG) / denom)));
			b = Math.max(0, Math.min(255, Math.round((b - (1 - keyA) * bgB) / denom)));
		}
		out[i4] = r;
		out[i4 + 1] = g;
		out[i4 + 2] = b;
		out[i4 + 3] = Math.round(finalA * 255);
	}
	if (isHighChroma && (despillStrength > 0 || alphaTrimPx > 0)) {
		const n = width * height;
		const bgMask = new Uint8Array(n);
		const bfsQueue = new Int32Array(n);
		let qHead = 0;
		let qTail = 0;
		const trySeedBg = (idx) => {
			if (bgMask[idx] !== 0) return;
			if (out[idx * 4 + 3] < 52) {
				bgMask[idx] = 1;
				bfsQueue[qTail++] = idx;
			}
		};
		for (let i = 0; i < n; i++) if (out[i * 4 + 3] < 16) trySeedBg(i);
		for (let x = 0; x < width; x++) {
			trySeedBg(x);
			trySeedBg((height - 1) * width + x);
		}
		for (let y = 1; y < height - 1; y++) {
			trySeedBg(y * width);
			trySeedBg(y * width + (width - 1));
		}
		while (qHead < qTail) {
			const cur = bfsQueue[qHead++];
			const cx = cur % width;
			const cy = cur / width | 0;
			if (cx > 0) trySeedBg(cur - 1);
			if (cx + 1 < width) trySeedBg(cur + 1);
			if (cy > 0) trySeedBg(cur - width);
			if (cy + 1 < height) trySeedBg(cur + width);
		}
		let hasBg = qTail > 0;
		if (!hasBg) {
			for (let i = 0; i < n; i++) if (out[i * 4 + 3] < 20) {
				bgMask[i] = 1;
				hasBg = true;
			}
		}
		if (hasBg) {
			const distSqToBg = compute2dEdtSq25D(bgMask, width, height);
			const snap = new Uint8ClampedArray(out);
			const bandRadiusSq = 25;
			for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
				const i = y * width + x;
				const i4 = i * 4;
				const curA = snap[i4 + 3];
				if (curA === 0) continue;
				const dSq = distSqToBg[i];
				if (dSq > bandRadiusSq) continue;
				const dist = Math.sqrt(dSq);
				let r = snap[i4];
				let g = snap[i4 + 1];
				let b = snap[i4 + 2];
				let newA = curA;
				const excess = chromaExcessOf(r, g, b);
				if (alphaTrimPx > 0 && dist <= alphaTrimPx + 1.15 && excess > 14) {
					const spillRatio = clamp01((excess - 12) / 58);
					const keepEdge = clamp01((dist - alphaTrimPx * .55) / Math.max(.45, alphaTrimPx + .6));
					newA = Math.round(curA * (1 - spillRatio * (1 - keepEdge)));
					if (newA < 14) {
						out[i4 + 3] = 0;
						continue;
					}
				}
				if (despillStrength > 0 && excess > 3) {
					let bestDistSq = 999;
					let cleanR = -1;
					let cleanG = -1;
					let cleanB = -1;
					const win = 4;
					for (let dy = -4; dy <= win; dy++) {
						const ny = y + dy;
						if (ny < 0 || ny >= height) continue;
						for (let dx = -4; dx <= win; dx++) {
							const nx = x + dx;
							if (nx < 0 || nx >= width) continue;
							const ni = ny * width + nx;
							if (distSqToBg[ni] <= dSq + 1.2) continue;
							const n4 = ni * 4;
							if (snap[n4 + 3] < 185) continue;
							const nr = snap[n4];
							const ng = snap[n4 + 1];
							const nb = snap[n4 + 2];
							if (chromaExcessOf(nr, ng, nb) > 5) continue;
							const stepSq = dx * dx + dy * dy;
							if (stepSq < bestDistSq) {
								bestDistSq = stepSq;
								cleanR = nr;
								cleanG = ng;
								cleanB = nb;
							}
						}
					}
					const bandWeight = clamp01(despillStrength * (1.48 - dist / 5.5));
					let tr = r;
					let tg = g;
					let tb = b;
					if (isMagentaKey) {
						const spillAmt = Math.max(0, excess - 2);
						const targetLum = Math.max(4, .299 * r + .587 * g + .114 * b - .32 * spillAmt);
						if (cleanG >= 0) {
							const cleanLum = Math.max(10, .299 * cleanR + .587 * cleanG + .114 * cleanB);
							const uniformScale = Math.max(.28, Math.min(1.42, targetLum / cleanLum));
							tr = Math.min(255, Math.round(cleanR * uniformScale));
							tg = Math.min(255, Math.round(cleanG * uniformScale));
							tb = Math.min(255, Math.round(cleanB * uniformScale));
							if (Math.min(tr, tb) - tg > 4) tb = Math.min(tb, tg + 4);
						} else {
							const r0 = r - spillAmt;
							const b0 = b - spillAmt;
							const lift = Math.round(.32 * spillAmt);
							tr = Math.max(0, Math.min(255, r0 + lift));
							tg = Math.max(0, Math.min(255, Math.min(Math.max(tr, g + 8), g + lift)));
							tb = Math.max(0, Math.min(255, Math.min(tg + 4, b0 + lift)));
						}
					} else if (isGreenKey) {
						const spillAmt = Math.max(0, excess - 2);
						const targetLum = Math.max(4, .299 * r + .587 * g + .114 * b - .45 * spillAmt);
						if (cleanG >= 0) {
							const cleanLum = Math.max(10, .299 * cleanR + .587 * cleanG + .114 * cleanB);
							const uniformScale = Math.max(.28, Math.min(1.42, targetLum / cleanLum));
							tr = Math.min(255, Math.round(cleanR * uniformScale));
							tg = Math.min(g, Math.round(cleanG * uniformScale));
							tb = Math.min(255, Math.round(cleanB * uniformScale));
						} else tg = Math.min(g, Math.max(r, b) + 4);
					} else if (isCyanKey) {
						const spillAmt = Math.max(0, excess - 2);
						const targetLum = Math.max(4, .299 * r + .587 * g + .114 * b - .48 * spillAmt);
						if (cleanG >= 0) {
							const cleanLum = Math.max(10, .299 * cleanR + .587 * cleanG + .114 * cleanB);
							const uniformScale = Math.max(.28, Math.min(1.42, targetLum / cleanLum));
							tr = Math.min(255, Math.round(cleanR * uniformScale));
							tg = Math.min(g, Math.round(cleanG * uniformScale));
							tb = Math.min(b, Math.round(cleanB * uniformScale));
						} else {
							tg = Math.min(g, r + 6);
							tb = Math.min(b, r + 6);
						}
					} else if (isBlueKey) {
						const anchor = Math.max(r, g);
						if (cleanG >= 0) {
							const cleanLum = Math.max(10, .299 * cleanR + .587 * cleanG + .114 * cleanB);
							const spillAmt = Math.max(0, excess - 2);
							const targetLum = Math.max(4, .299 * r + .587 * g + .114 * b - .1 * spillAmt);
							const uniformScale = Math.max(.28, Math.min(1.42, targetLum / cleanLum));
							tr = Math.min(255, Math.round(cleanR * uniformScale));
							tg = Math.min(255, Math.round(cleanG * uniformScale));
							tb = Math.min(b, Math.round(cleanB * uniformScale));
						} else tb = Math.min(b, anchor + 5);
					}
					r = Math.max(0, Math.min(255, Math.round(r * (1 - bandWeight) + tr * bandWeight)));
					g = Math.max(0, Math.min(255, Math.round(g * (1 - bandWeight) + tg * bandWeight)));
					b = Math.max(0, Math.min(255, Math.round(b * (1 - bandWeight) + tb * bandWeight)));
				}
				out[i4] = r;
				out[i4 + 1] = g;
				out[i4 + 2] = b;
				out[i4 + 3] = newA;
			}
		}
	}
	return {
		rgba: out,
		keyed: true,
		backgroundRgb: [
			bgR,
			bgG,
			bgB
		]
	};
}
function keepDominantForegroundComponents25D(rgba, width, height, maxComponents, minAreaRatio) {
	const n = width * height;
	const labels = new Int32Array(n).fill(-1);
	const areas = [];
	const queue = new Int32Array(n);
	for (let i = 0; i < n; i++) {
		if (labels[i] !== -1 || rgba[i * 4 + 3] < 24) continue;
		const compId = areas.length;
		let head = 0;
		let tail = 0;
		queue[tail++] = i;
		labels[i] = compId;
		let area = 0;
		while (head < tail) {
			const cur = queue[head++];
			area++;
			const cx = cur % width;
			const cy = cur / width | 0;
			if (cx > 0) {
				const nb = cur - 1;
				if (labels[nb] === -1 && rgba[nb * 4 + 3] >= 24) {
					labels[nb] = compId;
					queue[tail++] = nb;
				}
			}
			if (cx + 1 < width) {
				const nb = cur + 1;
				if (labels[nb] === -1 && rgba[nb * 4 + 3] >= 24) {
					labels[nb] = compId;
					queue[tail++] = nb;
				}
			}
			if (cy > 0) {
				const nb = cur - width;
				if (labels[nb] === -1 && rgba[nb * 4 + 3] >= 24) {
					labels[nb] = compId;
					queue[tail++] = nb;
				}
			}
			if (cy + 1 < height) {
				const nb = cur + width;
				if (labels[nb] === -1 && rgba[nb * 4 + 3] >= 24) {
					labels[nb] = compId;
					queue[tail++] = nb;
				}
			}
		}
		areas.push(area);
	}
	if (areas.length === 0) return 0;
	const order = areas.map((area, id) => ({
		id,
		area
	})).sort((a, b) => b.area - a.area);
	const largest = order[0].area;
	const keep = new Uint8Array(areas.length);
	let totalKept = 0;
	for (let k = 0; k < Math.min(maxComponents, order.length); k++) if (order[k].area >= Math.max(6, largest * minAreaRatio)) {
		keep[order[k].id] = 1;
		totalKept += order[k].area;
	}
	for (let i = 0; i < n; i++) {
		const lbl = labels[i];
		if (lbl < 0 || !keep[lbl]) rgba[i * 4 + 3] = 0;
	}
	return totalKept;
}
const CANONICAL_LAYER_WORLD_BOX_25D = {
	back_hair: {
		box: [
			-.52,
			-.68,
			.52,
			.72
		],
		maxComponents: 3
	},
	cloak_back: {
		box: [
			-.64,
			-.95,
			.64,
			-.06
		],
		maxComponents: 2,
		optional: true
	},
	arm_left: {
		box: [
			-.54,
			-.92,
			-.16,
			-.1
		],
		maxComponents: 2
	},
	arm_right: {
		box: [
			.16,
			-.92,
			.54,
			-.1
		],
		maxComponents: 2
	},
	neck: {
		box: [
			-.105,
			-.25,
			.105,
			.18
		],
		lockExactSpan: true,
		maxComponents: 1
	},
	torso: {
		box: [
			-.36,
			-.94,
			.36,
			-.07
		],
		lockExactSpan: true,
		maxComponents: 2
	},
	outfit_front: {
		box: [
			-.31,
			-.92,
			.31,
			-.12
		],
		maxComponents: 3
	},
	collar_ribbon: {
		box: [
			-.18,
			-.42,
			.18,
			-.12
		],
		maxComponents: 3,
		optional: true
	},
	shoulder_accessories: {
		box: [
			-.36,
			-.06,
			.36,
			.22
		],
		maxComponents: 4,
		optional: true
	},
	ears: {
		box: [
			-.32,
			.16,
			.32,
			.36
		],
		maxComponents: 2,
		optional: true
	},
	face_base: {
		box: [
			-.3,
			.01,
			.3,
			.59
		],
		lockExactSpan: true,
		maxComponents: 1
	},
	eye_sclera: {
		box: [
			-.22,
			.215,
			.22,
			.325
		],
		lockExactSpan: true,
		maxComponents: 2
	},
	iris_left: {
		box: [
			-.18,
			.222,
			-.09,
			.318
		],
		lockExactSpan: true,
		maxComponents: 1
	},
	iris_right: {
		box: [
			.09,
			.222,
			.18,
			.318
		],
		lockExactSpan: true,
		maxComponents: 1
	},
	eye_catchlight: {
		box: [
			-.175,
			.232,
			.175,
			.308
		],
		lockExactSpan: true,
		maxComponents: 4,
		optional: true
	},
	mouth: {
		box: [
			-.055,
			.088,
			.055,
			.142
		],
		lockExactSpan: true,
		maxComponents: 2
	},
	nose: {
		box: [
			-.035,
			.17,
			.035,
			.25
		],
		lockExactSpan: true,
		maxComponents: 1,
		optional: true
	},
	eyebrows: {
		box: [
			-.21,
			.34,
			.21,
			.395
		],
		lockExactSpan: true,
		maxComponents: 2
	},
	front_hair: {
		box: [
			-.36,
			-.04,
			.36,
			.68
		],
		maxComponents: 4
	}
};
function sliceCompositeSheetLayer25D(sheet, id, cellIndex, gridCols, gridRows, fallbackLayer, chromaOptions, passBoxNorm = [
	0,
	0,
	1,
	1
]) {
	const col = cellIndex % gridCols;
	const row = Math.floor(cellIndex / gridCols);
	const trimX = .032;
	const trimY = .032;
	const cellNorm = [
		(col + trimX) / gridCols,
		(row + trimY) / gridRows,
		(col + 1 - trimX) / gridCols,
		(row + 1 - trimY) / gridRows
	];
	const rawCell = cropRgbaSubrect(sheet.rgba, sheet.width, sheet.height, cellNorm);
	const keyed = extractChromaKeyAlpha25D(rawCell.rgba, rawCell.width, rawCell.height, chromaOptions);
	const spec = CANONICAL_LAYER_WORLD_BOX_25D[id];
	if (keepDominantForegroundComponents25D(keyed.rgba, rawCell.width, rawCell.height, spec.maxComponents, spec.maxComponents > 1 ? .04 : .025) < 12) {
		if (spec.optional) {
			const emptyRgba = /* @__PURE__ */ new Uint8ClampedArray(256);
			const [wx0, wy0, wx1, wy1] = spec.box;
			return {
				extracted: false,
				layer: {
					id,
					width: 8,
					height: 8,
					rgba: emptyRgba,
					placementBoxNorm: [
						(wx0 + 1) * .5,
						(1 - wy1) * .5,
						(wx1 + 1) * .5,
						(1 - wy0) * .5
					]
				}
			};
		}
		return {
			extracted: false,
			layer: fallbackLayer
		};
	}
	let minX = rawCell.width;
	let minY = rawCell.height;
	let maxX = -1;
	let maxY = -1;
	for (let y = 0; y < rawCell.height; y++) for (let x = 0; x < rawCell.width; x++) if (keyed.rgba[(y * rawCell.width + x) * 4 + 3] > 10) {
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	const tightW = Math.max(1, maxX - minX + 1);
	const tightH = Math.max(1, maxY - minY + 1);
	const pad = 3;
	const outW = tightW + 6;
	const outH = tightH + 6;
	const outRgba = new Uint8ClampedArray(outW * outH * 4);
	for (let y = 0; y < tightH; y++) {
		const srcOff = ((minY + y) * rawCell.width + minX) * 4;
		outRgba.set(keyed.rgba.subarray(srcOff, srcOff + tightW * 4), ((y + pad) * outW + pad) * 4);
	}
	let [wx0, wy0, wx1, wy1] = spec.box;
	if (!spec.lockExactSpan) {
		const boxW = wx1 - wx0;
		const boxH = wy1 - wy0;
		const cx = (wx0 + wx1) * .5;
		const cy = (wy0 + wy1) * .5;
		const targetAspect = boxW / Math.max(1e-4, boxH);
		const actualAspect = tightW / Math.max(1, tightH);
		const ratio = Math.max(.55, Math.min(1.65, actualAspect / targetAspect));
		if (ratio < 1) {
			const adjW = boxW * ratio;
			wx0 = cx - adjW * .5;
			wx1 = cx + adjW * .5;
		} else {
			const adjH = boxH / ratio;
			wy0 = cy - adjH * .5;
			wy1 = cy + adjH * .5;
		}
	}
	const spanX = 1 - 2 * trimX;
	const spanY = 1 - 2 * trimY;
	const cu0 = trimX + (minX - pad) / Math.max(1, rawCell.width) * spanX;
	const cv0 = trimY + (minY - pad) / Math.max(1, rawCell.height) * spanY;
	const cu1 = trimX + (maxX + 1 + pad) / Math.max(1, rawCell.width) * spanX;
	const cv1 = trimY + (maxY + 1 + pad) / Math.max(1, rawCell.height) * spanY;
	const pw = passBoxNorm[2] - passBoxNorm[0];
	const ph = passBoxNorm[3] - passBoxNorm[1];
	const inFrameBoxNorm = [
		passBoxNorm[0] + cu0 * pw,
		passBoxNorm[1] + cv0 * ph,
		passBoxNorm[0] + cu1 * pw,
		passBoxNorm[1] + cv1 * ph
	];
	return {
		extracted: true,
		layer: {
			id,
			width: outW,
			height: outH,
			rgba: outRgba,
			placementBoxNorm: [
				(wx0 + 1) * .5,
				(1 - wy1) * .5,
				(wx1 + 1) * .5,
				(1 - wy0) * .5
			],
			inFrameBoxNorm
		}
	};
}
function normalizeReferencePortrait25D(ref, maxSide = 768) {
	var _rgba$, _rgba$2, _rgba$3, _rgba$4;
	const { width, height, rgba } = ref;
	const side = Math.min(maxSide, Math.max(width, height));
	if (width === height && width <= maxSide) return {
		width,
		height,
		rgba
	};
	const scale = Math.min(side / width, side / height);
	const dstW = Math.max(1, Math.round(width * scale));
	const dstH = Math.max(1, Math.round(height * scale));
	const offX = Math.floor((side - dstW) * .5);
	const offY = height >= width ? side - dstH : Math.floor((side - dstH) * .5);
	const out = new Uint8ClampedArray(side * side * 4);
	const c0 = [
		(_rgba$ = rgba[0]) !== null && _rgba$ !== void 0 ? _rgba$ : 255,
		(_rgba$2 = rgba[1]) !== null && _rgba$2 !== void 0 ? _rgba$2 : 255,
		(_rgba$3 = rgba[2]) !== null && _rgba$3 !== void 0 ? _rgba$3 : 255,
		(_rgba$4 = rgba[3]) !== null && _rgba$4 !== void 0 ? _rgba$4 : 255
	];
	for (let i = 0; i < side * side; i++) {
		out[i * 4] = c0[0];
		out[i * 4 + 1] = c0[1];
		out[i * 4 + 2] = c0[2];
		out[i * 4 + 3] = c0[3];
	}
	for (let y = 0; y < dstH; y++) {
		const sy = Math.min(height - 1, Math.floor((y + .5) / scale));
		for (let x = 0; x < dstW; x++) {
			const sx = Math.min(width - 1, Math.floor((x + .5) / scale));
			const si = (sy * width + sx) * 4;
			const di = ((offY + y) * side + (offX + x)) * 4;
			out[di] = rgba[si];
			out[di + 1] = rgba[si + 1];
			out[di + 2] = rgba[si + 2];
			out[di + 3] = rgba[si + 3];
		}
	}
	return {
		width: side,
		height: side,
		rgba: out
	};
}
function buildReferenceRegistrationGrid25D(normRef, size = 128) {
	const { width, height, rgba } = normRef;
	const r = new Float32Array(size * size);
	const g = new Float32Array(size * size);
	const b = new Float32Array(size * size);
	const a = new Float32Array(size * size);
	for (let gy = 0; gy < size; gy++) {
		const sy = Math.min(height - 1, Math.floor((gy + .5) / size * height));
		for (let gx = 0; gx < size; gx++) {
			const sx = Math.min(width - 1, Math.floor((gx + .5) / size * width));
			const si = (sy * width + sx) * 4;
			const gi = gy * size + gx;
			r[gi] = rgba[si];
			g[gi] = rgba[si + 1];
			b[gi] = rgba[si + 2];
			a[gi] = rgba[si + 3];
		}
	}
	const grad = new Float32Array(size * size);
	for (let gy = 1; gy < size - 1; gy++) for (let gx = 1; gx < size - 1; gx++) {
		const gi = gy * size + gx;
		grad[gi] = (Math.abs(r[gi + 1] - r[gi - 1]) + Math.abs(g[gi + 1] - g[gi - 1]) + Math.abs(b[gi + 1] - b[gi - 1]) + (Math.abs(r[gi + size] - r[gi - size]) + Math.abs(g[gi + size] - g[gi - size]) + Math.abs(b[gi + size] - b[gi - size]))) / 6;
	}
	const fg = new Uint8Array(size * size).fill(1);
	let transparentBorders = 0;
	let borderSamples = 0;
	const brs = [];
	const bgs = [];
	const bbs = [];
	const sampleBorder = (gx, gy) => {
		const gi = gy * size + gx;
		borderSamples++;
		if (a[gi] < 180) transparentBorders++;
		else {
			brs.push(r[gi]);
			bgs.push(g[gi]);
			bbs.push(b[gi]);
		}
	};
	for (let gx = 0; gx < size; gx++) sampleBorder(gx, 0);
	for (let gy = 0; gy < Math.floor(size * .7); gy++) {
		sampleBorder(0, gy);
		sampleBorder(size - 1, gy);
	}
	if (borderSamples > 0 && transparentBorders / borderSamples > .12) for (let i = 0; i < size * size; i++) fg[i] = a[i] >= 36 ? 1 : 0;
	else if (brs.length > 0) {
		brs.sort((x, y) => x - y);
		bgs.sort((x, y) => x - y);
		bbs.sort((x, y) => x - y);
		const mid = brs.length >>> 1;
		const bgR = brs[mid];
		const bgG = bgs[mid];
		const bgB = bbs[mid];
		const visited = new Uint8Array(size * size);
		const queue = new Int32Array(size * size);
		let head = 0;
		let tail = 0;
		const trySeed = (gx, gy) => {
			const gi = gy * size + gx;
			if (visited[gi]) return;
			if (Math.hypot(r[gi] - bgR, g[gi] - bgG, b[gi] - bgB) <= 28 && grad[gi] <= 24) {
				visited[gi] = 1;
				fg[gi] = 0;
				queue[tail++] = gi;
			}
		};
		for (let gx = 0; gx < size; gx++) {
			trySeed(gx, 0);
			trySeed(gx, size - 1);
		}
		for (let gy = 0; gy < size; gy++) {
			trySeed(0, gy);
			trySeed(size - 1, gy);
		}
		while (head < tail) {
			const cur = queue[head++];
			const cx = cur % size;
			const cy = cur / size | 0;
			if (cx > 0) trySeed(cx - 1, cy);
			if (cx + 1 < size) trySeed(cx + 1, cy);
			if (cy > 0) trySeed(cx, cy - 1);
			if (cy + 1 < size) trySeed(cx, cy + 1);
		}
	}
	let minX = size;
	let minY = size;
	let maxX = -1;
	let maxY = -1;
	for (let gy = 0; gy < size; gy++) for (let gx = 0; gx < size; gx++) if (fg[gy * size + gx]) {
		if (gx < minX) minX = gx;
		if (gy < minY) minY = gy;
		if (gx > maxX) maxX = gx;
		if (gy > maxY) maxY = gy;
	}
	const charBoxNorm = maxX >= minX && maxY >= minY ? [
		minX / size,
		minY / size,
		(maxX + 1) / size,
		(maxY + 1) / size
	] : [
		.1,
		.05,
		.9,
		.98
	];
	const coarseR = new Float32Array(size * size);
	const coarseG = new Float32Array(size * size);
	const coarseB = new Float32Array(size * size);
	for (let gy = 0; gy < size; gy++) {
		const y0 = Math.max(0, gy - 2);
		const y1 = Math.min(size - 1, gy + 2);
		for (let gx = 0; gx < size; gx++) {
			const x0 = Math.max(0, gx - 2);
			const x1 = Math.min(size - 1, gx + 2);
			let sr = 0;
			let sg = 0;
			let sb = 0;
			let cnt = 0;
			for (let yy = y0; yy <= y1; yy++) {
				const ro = yy * size;
				for (let xx = x0; xx <= x1; xx++) {
					sr += r[ro + xx];
					sg += g[ro + xx];
					sb += b[ro + xx];
					cnt++;
				}
			}
			const gi = gy * size + gx;
			coarseR[gi] = sr / cnt;
			coarseG[gi] = sg / cnt;
			coarseB[gi] = sb / cnt;
		}
	}
	return {
		size,
		r,
		g,
		b,
		coarseR,
		coarseG,
		coarseB,
		grad,
		fg,
		charBoxNorm
	};
}
function detectHeadCropBoxNorm25D(normRef) {
	const [cx0, cy0, cx1, cy1] = buildReferenceRegistrationGrid25D(normRef, 96).charBoxNorm;
	const charH = Math.max(.35, cy1 - cy0);
	const topY = Math.max(0, cy0 - .04);
	const botY = Math.min(.76, cy0 + Math.min(.54, charH * .56));
	const boxH = Math.max(.34, botY - topY);
	const midX = (cx0 + cx1) * .5;
	const halfW = Math.min(.46, Math.max(.28, boxH * .56));
	return [
		clamp01(midX - halfW),
		clamp01(topY),
		clamp01(midX + halfW),
		clamp01(topY + boxH)
	];
}
function matchLayerBoxToReferenceGrid25D(layer, grid, search, occludedGrid) {
	var _search$aspectRange;
	const { width, height, rgba } = layer;
	let minX = width;
	let minY = height;
	let maxX = -1;
	let maxY = -1;
	let opaqueCount = 0;
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (rgba[(y * width + x) * 4 + 3] >= 140) {
		opaqueCount++;
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	if (opaqueCount < 16 || maxX <= minX || maxY <= minY) return null;
	const tw = maxX - minX + 1;
	const th = maxY - minY + 1;
	const spriteAspect = tw / th;
	const step = Math.max(1, Math.floor(Math.sqrt(opaqueCount / 220)));
	const pts = [];
	const extProbes = [];
	const probeStride = Math.max(2, Math.floor(Math.max(tw, th) / 24));
	for (let y = minY; y <= maxY; y += step) for (let x = minX; x <= maxX; x += step) {
		const i4 = (y * width + x) * 4;
		if (rgba[i4 + 3] < 150) continue;
		const r0 = rgba[i4];
		const g0 = rgba[i4 + 1];
		const b0 = rgba[i4 + 2];
		let lGrad = 0;
		if (x > 0 && x + 1 < width && y > 0 && y + 1 < height) {
			const l4 = i4 - 4;
			const r4 = i4 + 4;
			const u4 = i4 - width * 4;
			const d4 = i4 + width * 4;
			const aL = rgba[l4 + 3];
			const aR = rgba[r4 + 3];
			const aU = rgba[u4 + 3];
			const aD = rgba[d4 + 3];
			if (!(aL < 90 || aR < 90 || aU < 90 || aD < 90)) lGrad = (Math.abs(rgba[r4] - rgba[l4]) + Math.abs(rgba[r4 + 1] - rgba[l4 + 1]) + Math.abs(rgba[r4 + 2] - rgba[l4 + 2]) + Math.abs(rgba[d4] - rgba[u4]) + Math.abs(rgba[d4 + 1] - rgba[u4 + 1]) + Math.abs(rgba[d4 + 2] - rgba[u4 + 2])) / 6;
			else if (extProbes.length < 120 && (x + y) % probeStride === 0) {
				const nx = aL - aR;
				const ny = aU - aD;
				const nLen = Math.hypot(nx, ny);
				if (nLen > 20) {
					const ux = nx / nLen;
					const uy = ny / nLen;
					const inX = Math.max(0, Math.min(width - 1, Math.round(x - ux * 3.5)));
					const in4 = (Math.max(0, Math.min(height - 1, Math.round(y - uy * 3.5))) * width + inX) * 4;
					const fillOk = rgba[in4 + 3] >= 160;
					const pushPx = Math.max(4, Math.max(tw, th) * .05);
					extProbes.push({
						uOut: (x + .5 + ux * pushPx) / width,
						vOut: (y + .5 + uy * pushPx) / height,
						r: fillOk ? rgba[in4] : r0,
						g: fillOk ? rgba[in4 + 1] : g0,
						b: fillOk ? rgba[in4 + 2] : b0
					});
				}
			}
		}
		pts.push({
			u: (x + .5) / width,
			v: (y + .5) / height,
			r: r0,
			g: g0,
			b: b0,
			grad: lGrad,
			w: lGrad > 14 ? 1.65 : 1
		});
	}
	if (pts.length < 10) return null;
	const G = grid.size;
	const padFracX = minX / width;
	const padFracW = tw / width;
	const padFracY = minY / height;
	const padFracH = th / height;
	const [aspMin, aspMax] = (_search$aspectRange = search.aspectRange) !== null && _search$aspectRange !== void 0 ? _search$aspectRange : [.96, 1.04];
	const hSpan = Math.max(.05, search.hRange[1] - search.hRange[0]);
	const priorBox = layer.inFrameBoxNorm;
	const priorValid = Boolean(priorBox && (priorBox[0] + priorBox[2]) * .5 >= search.cxRange[0] - .06 && (priorBox[0] + priorBox[2]) * .5 <= search.cxRange[1] + .06 && (priorBox[1] + priorBox[3]) * .5 >= search.cyRange[0] - .06 && (priorBox[1] + priorBox[3]) * .5 <= search.cyRange[1] + .06 && (priorBox[3] - priorBox[1]) * padFracH >= search.hRange[0] * .8 && (priorBox[3] - priorBox[1]) * padFracH <= search.hRange[1] * 1.2);
	const priorCx = priorBox ? (priorBox[0] + priorBox[2]) * .5 : .5;
	const priorCy = priorBox ? (priorBox[1] + priorBox[3]) * .5 : .5;
	const priorTightH = priorBox ? (priorBox[3] - priorBox[1]) * padFracH : .25;
	const evalLoss = (cx, cy, tightHNorm, aspMul, useCoarseRgb = false) => {
		const tightWNorm = tightHNorm * spriteAspect * aspMul;
		if (search.minWidthNorm !== void 0 && tightWNorm < search.minWidthNorm) return 1e5 + (search.minWidthNorm - tightWNorm) * 1e4;
		if (search.maxWidthNorm !== void 0 && tightWNorm > search.maxWidthNorm) return 1e5 + (tightWNorm - search.maxWidthNorm) * 1e4;
		const tightTopY = cy - tightHNorm * .5;
		if (search.topYRange !== void 0) {
			if (tightTopY < search.topYRange[0]) return 1e5 + (search.topYRange[0] - tightTopY) * 1e4;
			if (tightTopY > search.topYRange[1]) return 1e5 + (tightTopY - search.topYRange[1]) * 1e4;
		}
		const tightBotY = cy + tightHNorm * .5;
		if (search.maxBottomY !== void 0 && tightBotY > search.maxBottomY) return 1e5 + (tightBotY - search.maxBottomY) * 1e4;
		const refR = useCoarseRgb ? grid.coarseR : grid.r;
		const refG = useCoarseRgb ? grid.coarseG : grid.g;
		const refB = useCoarseRgb ? grid.coarseB : grid.b;
		const fullW = tightWNorm / Math.max(.1, padFracW);
		const fullH = tightHNorm / Math.max(.1, padFracH);
		const x0 = cx - tightWNorm * .5 - padFracX * fullW;
		const y0 = cy - tightHNorm * .5 - padFracY * fullH;
		let errSum = 0;
		let wSum = 0;
		let visWeight = 0;
		let totalWeight = 0;
		for (let k = 0; k < pts.length; k++) {
			const pt = pts[k];
			totalWeight += pt.w;
			const rx = (x0 + pt.u * fullW) * G;
			const ry = (y0 + pt.v * fullH) * G;
			if (rx < 0 || rx >= G || ry < 0 || ry >= G) {
				errSum += 95 * pt.w;
				wSum += pt.w;
				continue;
			}
			const gi = (ry | 0) * G + (rx | 0);
			if (grid.fg[gi] === 0) {
				errSum += 88 * pt.w;
				wSum += pt.w;
				continue;
			}
			if (occludedGrid && occludedGrid[gi] !== 0) {
				errSum += 11 * pt.w;
				wSum += pt.w;
				continue;
			}
			visWeight += pt.w;
			const rgbDiff = (Math.abs(pt.r - refR[gi]) + Math.abs(pt.g - refG[gi]) + Math.abs(pt.b - refB[gi])) / 3;
			const gradDiff = useCoarseRgb ? 0 : Math.abs(pt.grad - grid.grad[gi]);
			const loss = Math.min(48, rgbDiff) + .42 * Math.min(40, gradDiff);
			errSum += loss * pt.w;
			wSum += pt.w;
		}
		let haloPenalty = 0;
		if (extProbes.length >= 4) {
			let lackSum = 0;
			let haloCnt = 0;
			for (let k = 0; k < extProbes.length; k++) {
				const hp = extProbes[k];
				const rx = (x0 + hp.uOut * fullW) * G;
				const ry = (y0 + hp.vOut * fullH) * G;
				if (rx < 0 || rx >= G || ry < 0 || ry >= G) continue;
				const gi = (ry | 0) * G + (rx | 0);
				if (occludedGrid && occludedGrid[gi] !== 0) continue;
				haloCnt++;
				if (grid.fg[gi] === 0) continue;
				const contrast = (Math.abs(hp.r - refR[gi]) + Math.abs(hp.g - refG[gi]) + Math.abs(hp.b - refB[gi])) / 3;
				lackSum += Math.max(0, 30 - contrast);
			}
			if (haloCnt > 0) haloPenalty = lackSum / haloCnt * 1.15;
		}
		const visFrac = visWeight / Math.max(1e-5, totalWeight);
		const hidePenalty = visFrac < .1 ? (.1 - visFrac) * 180 : 0;
		const coverageReward = 7.2 * ((tightHNorm - search.hRange[0]) / hSpan);
		const priorPenalty = priorValid ? (Math.abs(cx - priorCx) + Math.abs(cy - priorCy) + Math.abs(tightHNorm - priorTightH)) * 6.5 : 0;
		return errSum / Math.max(1e-5, wSum) + haloPenalty + hidePenalty + priorPenalty - coverageReward;
	};
	let bestCx = (search.cxRange[0] + search.cxRange[1]) * .5;
	let bestCy = (search.cyRange[0] + search.cyRange[1]) * .5;
	let bestH = (search.hRange[0] + search.hRange[1]) * .5;
	let bestAsp = 1;
	let bestCoarseLoss = 1e400;
	const nCx = 11;
	const nCy = 11;
	const nH = 10;
	for (let ih = 0; ih < nH; ih++) {
		const hVal = search.hRange[0] + ih / Math.max(1, 9) * (search.hRange[1] - search.hRange[0]);
		for (let iy = 0; iy < nCy; iy++) {
			const cyVal = search.cyRange[0] + iy / Math.max(1, 10) * (search.cyRange[1] - search.cyRange[0]);
			for (let ix = 0; ix < nCx; ix++) {
				const cxVal = search.cxRange[0] + ix / Math.max(1, 10) * (search.cxRange[1] - search.cxRange[0]);
				const loss = evalLoss(cxVal, cyVal, hVal, 1, true);
				if (loss < bestCoarseLoss) {
					bestCoarseLoss = loss;
					bestCx = cxVal;
					bestCy = cyVal;
					bestH = hVal;
				}
			}
		}
	}
	let bestLoss = evalLoss(bestCx, bestCy, bestH, bestAsp, false);
	for (const stepScale of [
		.035,
		.014,
		.005
	]) for (let iter = 0; iter < 3; iter++) {
		for (const dCx of [-stepScale, stepScale]) {
			const cand = Math.max(search.cxRange[0], Math.min(search.cxRange[1], bestCx + dCx));
			const l = evalLoss(cand, bestCy, bestH, bestAsp);
			if (l < bestLoss) {
				bestLoss = l;
				bestCx = cand;
			}
		}
		for (const dCy of [-stepScale, stepScale]) {
			const cand = Math.max(search.cyRange[0], Math.min(search.cyRange[1], bestCy + dCy));
			const l = evalLoss(bestCx, cand, bestH, bestAsp);
			if (l < bestLoss) {
				bestLoss = l;
				bestCy = cand;
			}
		}
		for (const dH of [-stepScale * 1.1, stepScale * 1.1]) {
			const cand = Math.max(search.hRange[0], Math.min(search.hRange[1], bestH + dH));
			const l = evalLoss(bestCx, bestCy, cand, bestAsp);
			if (l < bestLoss) {
				bestLoss = l;
				bestH = cand;
			}
		}
		for (const dA of [-stepScale * 1.2, stepScale * 1.2]) {
			const cand = Math.max(aspMin, Math.min(aspMax, bestAsp + dA));
			const l = evalLoss(bestCx, bestCy, bestH, cand);
			if (l < bestLoss) {
				bestLoss = l;
				bestAsp = cand;
			}
		}
	}
	if (!Number.isFinite(bestLoss) || bestLoss >= 9e4) return null;
	const tightWNorm = bestH * spriteAspect * bestAsp;
	const fullW = tightWNorm / Math.max(.1, padFracW);
	const fullH = bestH / Math.max(.1, padFracH);
	const x0 = bestCx - tightWNorm * .5 - padFracX * fullW;
	const y0 = bestCy - bestH * .5 - padFracY * fullH;
	return [
		x0,
		y0,
		x0 + fullW,
		y0 + fullH
	];
}
function trimFaceBaseCollarSpill25D(faceLayer) {
	const { width, height, rgba } = faceLayer;
	const rs = [];
	const gs = [];
	const bs = [];
	for (let y = Math.floor(height * .36); y < Math.ceil(height * .68); y += 2) for (let x = Math.floor(width * .36); x < Math.ceil(width * .64); x += 2) {
		const i4 = (y * width + x) * 4;
		if (rgba[i4 + 3] >= 180) {
			rs.push(rgba[i4]);
			gs.push(rgba[i4 + 1]);
			bs.push(rgba[i4 + 2]);
		}
	}
	if (rs.length < 8) return {
		layer: faceLayer,
		skinBoxLocal: [
			.15,
			.15,
			.85,
			.88
		]
	};
	rs.sort((a, b) => a - b);
	gs.sort((a, b) => a - b);
	bs.sort((a, b) => a - b);
	const mid = rs.length >>> 1;
	const skinR = rs[mid];
	const skinG = gs[mid];
	const skinB = bs[mid];
	const cleaned = new Uint8ClampedArray(rgba);
	let sMinX = width;
	let sMinY = height;
	let sMaxX = -1;
	let sMaxY = -1;
	for (let y = 0; y < height; y++) {
		const vf = y / Math.max(1, height - 1);
		for (let x = 0; x < width; x++) {
			const i4 = (y * width + x) * 4;
			const a = cleaned[i4 + 3];
			if (a < 20) continue;
			const dist = Math.hypot(cleaned[i4] - skinR, cleaned[i4 + 1] - skinG, cleaned[i4 + 2] - skinB);
			if (dist <= 48) {
				if (x < sMinX) sMinX = x;
				if (y < sMinY) sMinY = y;
				if (x > sMaxX) sMaxX = x;
				if (y > sMaxY) sMaxY = y;
			}
			if (vf > .68 && dist > 62) {
				const fade = clamp01((dist - 58) / 26) * clamp01((vf - .66) / .08);
				cleaned[i4 + 3] = Math.round(a * (1 - fade));
			}
		}
	}
	const skinBoxLocal = sMaxX > sMinX && sMaxY > sMinY ? [
		sMinX / width,
		sMinY / height,
		(sMaxX + 1) / width,
		(sMaxY + 1) / height
	] : [
		.18,
		.16,
		.82,
		.86
	];
	return {
		layer: {
			...faceLayer,
			rgba: cleaned
		},
		skinBoxLocal
	};
}
function carveRedundantTorsoSleeves25D(torso, arms) {
	const tBox = torso.placementBoxNorm;
	if (!tBox) return torso;
	const [tx0, ty0, tx1, ty1] = tBox;
	const twNorm = Math.max(1e-4, tx1 - tx0);
	const thNorm = Math.max(1e-4, ty1 - ty0);
	const tMidX = (tx0 + tx1) * .5;
	const tHalfW = twNorm * .5;
	let overlapChecks = 0;
	let overlapMatches = 0;
	const sampleArmAt = (arm, uNorm, vNorm) => {
		const ab = arm.placementBoxNorm;
		if (!ab) return null;
		if (uNorm < ab[0] || uNorm > ab[2] || vNorm < ab[1] || vNorm > ab[3]) return null;
		const ax = Math.min(arm.width - 1, Math.max(0, Math.floor((uNorm - ab[0]) / Math.max(1e-4, ab[2] - ab[0]) * arm.width)));
		const ai = (Math.min(arm.height - 1, Math.max(0, Math.floor((vNorm - ab[1]) / Math.max(1e-4, ab[3] - ab[1]) * arm.height))) * arm.width + ax) * 4;
		return [
			arm.rgba[ai],
			arm.rgba[ai + 1],
			arm.rgba[ai + 2],
			arm.rgba[ai + 3]
		];
	};
	for (let y = 0; y < torso.height; y += 3) {
		const vNorm = ty0 + (y + .5) / torso.height * thNorm;
		for (let x = 0; x < torso.width; x += 3) {
			const ti = (y * torso.width + x) * 4;
			if (torso.rgba[ti + 3] < 160) continue;
			const uNorm = tx0 + (x + .5) / torso.width * twNorm;
			if (Math.abs(uNorm - tMidX) < tHalfW * .52) continue;
			for (const arm of arms) {
				const s = sampleArmAt(arm, uNorm, vNorm);
				if (s && s[3] >= 160) {
					overlapChecks++;
					if ((Math.abs(torso.rgba[ti] - s[0]) + Math.abs(torso.rgba[ti + 1] - s[1]) + Math.abs(torso.rgba[ti + 2] - s[2])) / 3 < 42) overlapMatches++;
				}
			}
		}
	}
	if (overlapChecks < 12 || overlapMatches / overlapChecks < .55) return torso;
	const carved = new Uint8ClampedArray(torso.rgba);
	for (let y = 0; y < torso.height; y++) {
		const vNorm = ty0 + (y + .5) / torso.height * thNorm;
		for (let x = 0; x < torso.width; x++) {
			const ti = (y * torso.width + x) * 4;
			const ta = carved[ti + 3];
			if (ta === 0) continue;
			const uNorm = tx0 + (x + .5) / torso.width * twNorm;
			const outerFrac = Math.abs(uNorm - tMidX) / Math.max(1e-4, tHalfW);
			if (outerFrac <= .46) continue;
			for (const arm of arms) {
				const ab = arm.placementBoxNorm;
				const s = sampleArmAt(arm, uNorm, ab && vNorm >= ab[1] - .045 && vNorm < ab[1] + .02 ? ab[1] + .025 : vNorm);
				if (s && s[3] >= 120) {
					const seamFade = smoothstep(.44, .55, outerFrac);
					carved[ti + 3] = Math.round(ta * (1 - seamFade));
				}
			}
		}
	}
	return {
		...torso,
		rgba: carved
	};
}
/**
* Front-to-back occlusion-aware multi-scale layer registration: aligns unoccluded top layers first
* (`front_hair`, `collar_ribbon`, `outfit_front`, `arm_left`, `arm_right`), stamps their occlusion mask,
* and then registers partially-occluded underlying layers (`face_base`, `torso`, `cloak_back`, `back_hair`)
* without scale-shrinking bias — preserving short/bob hair, wide scarves, sleeveless torsos, and exact facial proportions.
*/
function registerExtractedLayersToReference25D(rawLayers, normRef, extractedMask) {
	var _byId$get$placementBo, _byId$get, _byId$get2, _byId$get$placementBo2, _byId$get3;
	const grid = buildReferenceRegistrationGrid25D(normRef, 128);
	const G = grid.size;
	const [charX0, charY0, charX1, charY1] = grid.charBoxNorm;
	const charMidX = (charX0 + charX1) * .5;
	const charW = Math.max(.3, charX1 - charX0);
	const charH = Math.max(.35, charY1 - charY0);
	const byId = /* @__PURE__ */ new Map();
	for (const l of rawLayers) byId.set(l.id, l);
	const isReal = (id) => !extractedMask || extractedMask.has(id);
	const occluded = new Uint8Array(G * G);
	const stampOccluder = (id) => {
		const layer = byId.get(id);
		const box = layer === null || layer === void 0 ? void 0 : layer.placementBoxNorm;
		if (!layer || !box || !isReal(id)) return;
		const bw = Math.max(1e-4, box[2] - box[0]);
		const bh = Math.max(1e-4, box[3] - box[1]);
		const gx0 = Math.max(0, Math.floor(box[0] * G));
		const gx1 = Math.min(G - 1, Math.ceil(box[2] * G));
		const gy0 = Math.max(0, Math.floor(box[1] * G));
		const gy1 = Math.min(G - 1, Math.ceil(box[3] * G));
		for (let gy = gy0; gy <= gy1; gy++) {
			const v = (gy + .5) / G;
			const ly = Math.min(layer.height - 1, Math.max(0, Math.floor((v - box[1]) / bh * layer.height)));
			for (let gx = gx0; gx <= gx1; gx++) {
				const u = (gx + .5) / G;
				const lx = Math.min(layer.width - 1, Math.max(0, Math.floor((u - box[0]) / bw * layer.width)));
				if (layer.rgba[(ly * layer.width + lx) * 4 + 3] >= 150) occluded[gy * G + gx] = 1;
			}
		}
	};
	const registerOne = (id, spec, useOccluder = false) => {
		const cur = byId.get(id);
		if (!cur || !isReal(id)) return;
		const matched = matchLayerBoxToReferenceGrid25D(cur, grid, spec, useOccluder ? occluded : void 0);
		if (matched) byId.set(id, {
			...cur,
			placementBoxNorm: matched
		});
	};
	registerOne("front_hair", {
		cxRange: [charMidX - .14, charMidX + .14],
		cyRange: [charY0 + .08, charY0 + charH * .46],
		hRange: [.16, .6],
		topYRange: [Math.max(0, charY0 - .03), charY0 + .14]
	});
	registerOne("shoulder_accessories", {
		cxRange: [.18, .82],
		cyRange: [charY0 + .12, charY0 + charH * .68],
		hRange: [.06, .48]
	});
	registerOne("collar_ribbon", {
		cxRange: [charMidX - .18, charMidX + .18],
		cyRange: [charY0 + charH * .28, charY0 + charH * .78],
		hRange: [.08, .54]
	});
	registerOne("outfit_front", {
		cxRange: [charMidX - .24, charMidX + .24],
		cyRange: [charY0 + charH * .38, Math.min(.96, charY1 - .04)],
		hRange: [.14, .66]
	});
	const fhBox = (_byId$get$placementBo = (_byId$get = byId.get("front_hair")) === null || _byId$get === void 0 ? void 0 : _byId$get.placementBoxNorm) !== null && _byId$get$placementBo !== void 0 ? _byId$get$placementBo : [
		charMidX - .18,
		charY0,
		charMidX + .18,
		charY0 + .38
	];
	const headMidX = (fhBox[0] + fhBox[2]) * .5;
	const hairW = Math.max(.22, fhBox[2] - fhBox[0]);
	const headTopY = Math.max(0, fhBox[1]);
	stampOccluder("front_hair");
	stampOccluder("shoulder_accessories");
	stampOccluder("collar_ribbon");
	const fhH = Math.max(.18, fhBox[3] - fhBox[1]);
	const collarBoxPre = (_byId$get2 = byId.get("collar_ribbon")) === null || _byId$get2 === void 0 ? void 0 : _byId$get2.placementBoxNorm;
	const collarTopPre = collarBoxPre && isReal("collar_ribbon") ? collarBoxPre[1] : fhBox[3];
	registerOne("face_base", {
		cxRange: [headMidX - .07, headMidX + .07],
		cyRange: [headTopY + Math.min(.07, fhH * .18), headTopY + Math.min(.24, fhH * .64)],
		hRange: [Math.max(.18, hairW * .56), Math.min(.5, hairW * 1.1)],
		topYRange: [Math.max(0, headTopY - .045), headTopY + Math.min(.15, fhH * .38)],
		maxBottomY: Math.max(headTopY + .24, Math.min(fhBox[3] + .025, collarTopPre + .045)),
		minWidthNorm: hairW * .56
	}, true);
	let face = byId.get("face_base");
	let skinBoxNorm = [
		.35,
		.2,
		.65,
		.48
	];
	if (face) {
		var _face$placementBoxNor;
		const trimmed = trimFaceBaseCollarSpill25D(face);
		face = trimmed.layer;
		byId.set("face_base", face);
		const fb = (_face$placementBoxNor = face.placementBoxNorm) !== null && _face$placementBoxNor !== void 0 ? _face$placementBoxNor : [
			.32,
			.14,
			.68,
			.5
		];
		const fw = fb[2] - fb[0];
		const fh = fb[3] - fb[1];
		skinBoxNorm = [
			fb[0] + trimmed.skinBoxLocal[0] * fw,
			fb[1] + trimmed.skinBoxLocal[1] * fh,
			fb[0] + trimmed.skinBoxLocal[2] * fw,
			fb[1] + trimmed.skinBoxLocal[3] * fh
		];
	}
	stampOccluder("face_base");
	stampOccluder("outfit_front");
	const shoulderTopMin = Math.max(.36, skinBoxNorm[3] - .02);
	const shoulderTopMax = Math.min(.76, charY1 - .18);
	registerOne("arm_left", {
		cxRange: [Math.max(.05, charX0), Math.max(.16, charMidX - .1)],
		cyRange: [charY0 + charH * .46, Math.min(.95, charY1 - .05)],
		hRange: [.18, .58],
		topYRange: [shoulderTopMin, shoulderTopMax]
	}, false);
	registerOne("arm_right", {
		cxRange: [Math.min(.84, charMidX + .1), Math.min(.95, charX1)],
		cyRange: [charY0 + charH * .46, Math.min(.95, charY1 - .05)],
		hRange: [.18, .58],
		topYRange: [shoulderTopMin, shoulderTopMax]
	}, false);
	registerOne("torso", {
		cxRange: [charMidX - .08, charMidX + .08],
		cyRange: [Math.max(.42, skinBoxNorm[3] + .04), Math.min(.92, charY1 - .06)],
		hRange: [Math.max(.24, (charY1 - skinBoxNorm[3]) * .7), Math.min(.68, (charY1 - skinBoxNorm[3]) * 1.15)],
		minWidthNorm: Math.max(.24, charW * .42)
	}, true);
	const regTorso = byId.get("torso");
	const activeArms = [byId.get("arm_left"), byId.get("arm_right")].filter((x) => Boolean(x === null || x === void 0 ? void 0 : x.placementBoxNorm));
	if (regTorso && isReal("torso") && activeArms.length > 0) byId.set("torso", carveRedundantTorsoSleeves25D(regTorso, activeArms));
	stampOccluder("torso");
	stampOccluder("arm_left");
	stampOccluder("arm_right");
	registerOne("cloak_back", {
		cxRange: [charMidX - .14, charMidX + .14],
		cyRange: [charY0 + charH * .34, Math.min(.95, charY1 - .04)],
		hRange: [.22, .78],
		minWidthNorm: charW * .5
	}, true);
	registerOne("back_hair", {
		cxRange: [headMidX - .08, headMidX + .08],
		cyRange: [headTopY + .12, Math.min(.75, charY0 + charH * .62)],
		hRange: [Math.max(.2, fhBox[3] - fhBox[1]), .88],
		topYRange: [Math.max(0, headTopY - .04), headTopY + .06],
		minWidthNorm: hairW * .88
	}, true);
	const skinMidX = (skinBoxNorm[0] + skinBoxNorm[2]) * .5;
	const skinW = Math.max(.14, skinBoxNorm[2] - skinBoxNorm[0]);
	const skinH = Math.max(.14, skinBoxNorm[3] - skinBoxNorm[1]);
	const neck = byId.get("neck");
	const torsoBox = (_byId$get$placementBo2 = (_byId$get3 = byId.get("torso")) === null || _byId$get3 === void 0 ? void 0 : _byId$get3.placementBoxNorm) !== null && _byId$get$placementBo2 !== void 0 ? _byId$get$placementBo2 : [
		.24,
		.5,
		.76,
		.98
	];
	if (neck) {
		const neckHalfW = Math.max(.055, skinW * .28);
		const neckTop = Math.max(.05, skinBoxNorm[3] - Math.max(.05, skinH * .24));
		const neckBot = Math.min(.92, Math.max(skinBoxNorm[3] + .06, torsoBox[1] + .08));
		byId.set("neck", {
			...neck,
			placementBoxNorm: [
				skinMidX - neckHalfW,
				neckTop,
				skinMidX + neckHalfW,
				neckBot
			]
		});
	}
	const sclera = byId.get("eye_sclera");
	let sclBox = [
		skinMidX - skinW * .38,
		skinBoxNorm[1] + skinH * .36,
		skinMidX + skinW * .38,
		skinBoxNorm[1] + skinH * .58
	];
	if (sclera && isReal("eye_sclera")) {
		const matchedScl = matchLayerBoxToReferenceGrid25D(sclera, grid, {
			cxRange: [skinMidX - skinW * .08, skinMidX + skinW * .08],
			cyRange: [skinBoxNorm[1] + skinH * .28, skinBoxNorm[1] + skinH * .64],
			hRange: [skinH * .11, skinH * .28],
			minWidthNorm: skinW * .54,
			maxWidthNorm: skinW * .86,
			aspectRange: [.85, 1.18]
		});
		if (matchedScl && matchedScl[2] - matchedScl[0] >= .12) sclBox = matchedScl;
	}
	if (sclera) byId.set("eye_sclera", {
		...sclera,
		placementBoxNorm: sclBox
	});
	const sclMidX = (sclBox[0] + sclBox[2]) * .5;
	const sclMidY = (sclBox[1] + sclBox[3]) * .5;
	const sclW = Math.max(.13, sclBox[2] - sclBox[0]);
	const sclH = Math.max(.035, sclBox[3] - sclBox[1]);
	const irisH = sclH * .86;
	const irisW = Math.min(sclW * .24, irisH * .92);
	const leftEyeCx = Math.max(sclBox[0] + irisW * .55, sclMidX - sclW * .3);
	const rightEyeCx = Math.min(sclBox[2] - irisW * .55, sclMidX + sclW * .3);
	const irL = byId.get("iris_left");
	if (irL) byId.set("iris_left", {
		...irL,
		placementBoxNorm: [
			leftEyeCx - irisW * .5,
			sclMidY - irisH * .5,
			leftEyeCx + irisW * .5,
			sclMidY + irisH * .5
		]
	});
	const irR = byId.get("iris_right");
	if (irR) byId.set("iris_right", {
		...irR,
		placementBoxNorm: [
			rightEyeCx - irisW * .5,
			sclMidY - irisH * .5,
			rightEyeCx + irisW * .5,
			sclMidY + irisH * .5
		]
	});
	const catchlight = byId.get("eye_catchlight");
	if (catchlight) byId.set("eye_catchlight", {
		...catchlight,
		placementBoxNorm: [
			leftEyeCx - irisW * .42,
			sclMidY - irisH * .42,
			rightEyeCx + irisW * .42,
			sclMidY + irisH * .28
		]
	});
	const brows = byId.get("eyebrows");
	if (brows) {
		let browBox = [
			sclMidX - sclW * .5,
			sclBox[1] - sclH * .85,
			sclMidX + sclW * .5,
			sclBox[1] - sclH * .15
		];
		if (isReal("eyebrows")) {
			const matchedBrows = matchLayerBoxToReferenceGrid25D(brows, grid, {
				cxRange: [sclMidX - sclW * .08, sclMidX + sclW * .08],
				cyRange: [Math.max(.05, sclBox[1] - sclH * 1.1), sclBox[1] - sclH * .05],
				hRange: [sclH * .18, sclH * .65],
				minWidthNorm: sclW * .82,
				maxWidthNorm: sclW * 1.18
			});
			if (matchedBrows) browBox = matchedBrows;
		}
		byId.set("eyebrows", {
			...brows,
			placementBoxNorm: browBox
		});
	}
	const mouth = byId.get("mouth");
	if (mouth) {
		const defaultMouthY = sclBox[3] + (skinBoxNorm[3] - sclBox[3]) * .5;
		let mouthBox = [
			skinMidX - skinW * .12,
			defaultMouthY - skinH * .045,
			skinMidX + skinW * .12,
			defaultMouthY + skinH * .045
		];
		if (isReal("mouth")) {
			const matchedMouth = matchLayerBoxToReferenceGrid25D(mouth, grid, {
				cxRange: [skinMidX - skinW * .05, skinMidX + skinW * .05],
				cyRange: [sclBox[3] + (skinBoxNorm[3] - sclBox[3]) * .34, sclBox[3] + (skinBoxNorm[3] - sclBox[3]) * .68],
				hRange: [skinH * .045, skinH * .14],
				minWidthNorm: skinW * .14,
				maxWidthNorm: skinW * .34
			});
			if (matchedMouth) mouthBox = matchedMouth;
		}
		byId.set("mouth", {
			...mouth,
			placementBoxNorm: mouthBox
		});
	}
	const regFrontHair = byId.get("front_hair");
	let regBackHair = byId.get("back_hair");
	let curFace = byId.get("face_base");
	if (regBackHair && isReal("back_hair") && (curFace === null || curFace === void 0 ? void 0 : curFace.placementBoxNorm)) {
		regBackHair = fillBackHairInteriorHollow25D(regBackHair, curFace.placementBoxNorm);
		byId.set("back_hair", regBackHair);
	}
	if (curFace && isReal("face_base")) {
		curFace = trimFaceBaseCrownUnderHair25D(curFace, isReal("front_hair") ? regFrontHair : void 0, isReal("back_hair") ? regBackHair : void 0, grid);
		byId.set("face_base", curFace);
	}
	const curNeck = byId.get("neck");
	if (curNeck && curFace && isReal("face_base")) byId.set("neck", ensureNeckChinPlug25D(curNeck, curFace));
	const ordered = PORTRAIT_LAYERS_25D.map((s) => byId.get(s.id));
	if (normRef.width >= 200 && normRef.height >= 200) return applyOpticalAnchorStack25D(ordered, normRef, extractedMask);
	return ordered;
}
/**
* Smoothly feathers away any excess bald cranium pixels on `face_base` that protrude above the `(front_hair U back_hair)`
* top crown contour or outside `normRef`'s foreground silhouette, while preserving full forehead skin underneath bangs.
*/
function trimFaceBaseCrownUnderHair25D(faceLayer, frontHair, backHair, refGrid) {
	const fb = faceLayer.placementBoxNorm;
	if (!fb) return faceLayer;
	const fw = faceLayer.width;
	const fh = faceLayer.height;
	const bwNorm = Math.max(1e-4, fb[2] - fb[0]);
	const bhNorm = Math.max(1e-4, fb[3] - fb[1]);
	const sampleHairTopVAtU = (hair, uNorm) => {
		const hb = hair === null || hair === void 0 ? void 0 : hair.placementBoxNorm;
		if (!hair || !hb) return 1e400;
		const hbw = Math.max(1e-4, hb[2] - hb[0]);
		const hbh = Math.max(1e-4, hb[3] - hb[1]);
		if (uNorm < hb[0] - .015 || uNorm > hb[2] + .015) return 1e400;
		const cxCenter = Math.round((uNorm - hb[0]) / hbw * (hair.width - 1));
		const halfWin = Math.max(1, Math.round(hair.width * .025));
		let bestRow = 1e400;
		for (let dx = -halfWin; dx <= halfWin; dx++) {
			const hx = Math.max(0, Math.min(hair.width - 1, cxCenter + dx));
			const maxScanY = Math.min(hair.height, Math.ceil(hair.height * .55));
			for (let hy = 0; hy < maxScanY; hy++) if (hair.rgba[(hy * hair.width + hx) * 4 + 3] >= 110) {
				if (hy < bestRow) bestRow = hy;
				break;
			}
		}
		if (!Number.isFinite(bestRow)) return 1e400;
		return hb[1] + (bestRow + .5) / hair.height * hbh;
	};
	const colHairTopV = new Float32Array(fw);
	let validCols = 0;
	let minGlobalHairTop = 1e400;
	for (let x = 0; x < fw; x++) {
		const uNorm = fb[0] + (x + .5) / fw * bwNorm;
		const topF = sampleHairTopVAtU(frontHair, uNorm);
		const topB = sampleHairTopVAtU(backHair, uNorm);
		const topH = Math.min(topF, topB);
		colHairTopV[x] = topH;
		if (Number.isFinite(topH)) {
			validCols++;
			if (topH < minGlobalHairTop) minGlobalHairTop = topH;
		}
	}
	if (validCols === 0 && !refGrid) return faceLayer;
	const out = new Uint8ClampedArray(faceLayer.rgba);
	const maxCheckY = Math.min(fh, Math.ceil(fh * .52));
	const insetNorm = .014;
	const featherNorm = .014;
	for (let x = 0; x < fw; x++) {
		const uNorm = fb[0] + (x + .5) / fw * bwNorm;
		const colTop = Number.isFinite(colHairTopV[x]) ? colHairTopV[x] : minGlobalHairTop;
		const cutV = Number.isFinite(colTop) ? colTop + insetNorm : -1;
		for (let y = 0; y < maxCheckY; y++) {
			const i4 = (y * fw + x) * 4;
			const a0 = out[i4 + 3];
			if (a0 === 0) continue;
			const vNorm = fb[1] + (y + .5) / fh * bhNorm;
			let keepMul = 1;
			if (cutV > 0) keepMul = Math.min(keepMul, smoothstep(cutV, cutV + featherNorm, vNorm));
			if (refGrid && vNorm < fb[1] + bhNorm * .36) {
				const gx = Math.min(refGrid.size - 1, Math.max(0, Math.floor(uNorm * refGrid.size)));
				const gy = Math.min(refGrid.size - 1, Math.max(0, Math.floor(vNorm * refGrid.size)));
				if (refGrid.fg[gy * refGrid.size + gx] === 0) keepMul = 0;
			}
			if (keepMul < .999) out[i4 + 3] = Math.round(a0 * keepMul);
		}
	}
	return {
		...faceLayer,
		rgba: out
	};
}
/**
* Detects and smoothly inpaints hollow face/neck cutouts inside `back_hair` (when an image model draws a front-hair-like
* arch with an empty face hole in the middle), ensuring `+-28 deg` head turns always have continuous rear hair behind the cheeks.
*/
function fillBackHairInteriorHollow25D(backHair, faceBoxNorm) {
	const hb = backHair.placementBoxNorm;
	const bw = backHair.width;
	const bh = backHair.height;
	if (!hb || bw < 20 || bh < 20) return backHair;
	const hbh = Math.max(1e-4, hb[3] - hb[1]);
	const fillTopV = Math.max(hb[1], faceBoxNorm[1] - .01);
	const fillBotV = Math.min(hb[3], faceBoxNorm[3] + .045);
	if (fillBotV <= fillTopV + .02) return backHair;
	const out = new Uint8ClampedArray(backHair.rgba);
	const filledTag = new Uint8Array(bw * bh);
	let filledPixels = 0;
	for (let y = 0; y < bh; y++) {
		const vNorm = hb[1] + (y + .5) / bh * hbh;
		if (vNorm < fillTopV || vNorm > fillBotV) continue;
		let leftOuter = -1;
		for (let x = 0; x < bw; x++) if (backHair.rgba[(y * bw + x) * 4 + 3] >= 165) {
			leftOuter = x;
			break;
		}
		if (leftOuter < 0) continue;
		let rightOuter = -1;
		for (let x = bw - 1; x >= 0; x--) if (backHair.rgba[(y * bw + x) * 4 + 3] >= 165) {
			rightOuter = x;
			break;
		}
		if (rightOuter <= leftOuter + 8) continue;
		let leftInner = leftOuter;
		while (leftInner + 1 < rightOuter && backHair.rgba[(y * bw + leftInner + 1) * 4 + 3] >= 110) leftInner++;
		let rightInner = rightOuter;
		while (rightInner - 1 > leftInner && backHair.rgba[(y * bw + rightInner - 1) * 4 + 3] >= 110) rightInner--;
		if (rightInner <= leftInner + 4) continue;
		const lSampleX = Math.max(leftOuter, leftInner - Math.min(5, Math.floor((leftInner - leftOuter) * .5)));
		const rSampleX = Math.min(rightOuter, rightInner + Math.min(5, Math.floor((rightOuter - rightInner) * .5)));
		const li4 = (y * bw + lSampleX) * 4;
		const ri4 = (y * bw + rSampleX) * 4;
		const lR = backHair.rgba[li4];
		const lG = backHair.rgba[li4 + 1];
		const lB = backHair.rgba[li4 + 2];
		const rR = backHair.rgba[ri4];
		const rG = backHair.rgba[ri4 + 1];
		const rB = backHair.rgba[ri4 + 2];
		const botFade = 1 - smoothstep(faceBoxNorm[3] - .005, fillBotV, vNorm);
		const targetAlpha = Math.round(255 * botFade);
		if (targetAlpha < 16) continue;
		const spanStart = Math.max(leftOuter + 1, leftInner - 2);
		const spanEnd = Math.min(rightOuter - 1, rightInner + 2);
		const spanLen = Math.max(1, spanEnd - spanStart);
		for (let x = spanStart; x <= spanEnd; x++) {
			const t = (x - spanStart) / spanLen;
			const depthShade = .96 - .08 * Math.sin(t * Math.PI);
			const fillR = Math.round((lR * (1 - t) + rR * t) * depthShade);
			const fillG = Math.round((lG * (1 - t) + rG * t) * depthShade);
			const fillB = Math.round((lB * (1 - t) + rB * t) * depthShade);
			const pi4 = (y * bw + x) * 4;
			const oldA = out[pi4 + 3];
			if (oldA < targetAlpha) {
				const keepT = oldA / 255;
				out[pi4] = Math.round(out[pi4] * keepT + fillR * (1 - keepT));
				out[pi4 + 1] = Math.round(out[pi4 + 1] * keepT + fillG * (1 - keepT));
				out[pi4 + 2] = Math.round(out[pi4 + 2] * keepT + fillB * (1 - keepT));
				out[pi4 + 3] = targetAlpha;
				filledTag[y * bw + x] = 1;
				filledPixels++;
			}
		}
	}
	if (filledPixels > 0) {
		const smoothed = new Uint8ClampedArray(out);
		for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
			if (!filledTag[y * bw + x]) continue;
			let sr = 0;
			let sg = 0;
			let sb = 0;
			let wSum = 0;
			for (let dy = -6; dy <= 6; dy++) {
				const ni4 = (Math.max(0, Math.min(bh - 1, y + dy)) * bw + x) * 4;
				const a = out[ni4 + 3];
				if (a > 32) {
					sr += out[ni4] * a;
					sg += out[ni4 + 1] * a;
					sb += out[ni4 + 2] * a;
					wSum += a;
				}
			}
			if (wSum > 0) {
				const i4 = (y * bw + x) * 4;
				smoothed[i4] = Math.round(sr / wSum);
				smoothed[i4 + 1] = Math.round(sg / wSum);
				smoothed[i4 + 2] = Math.round(sb / wSum);
			}
		}
		return {
			...backHair,
			rgba: smoothed
		};
	}
	return backHair;
}
/**
* Repairs `neck` into a seamless cel-shaded cylindrical neck column matched to `face_base`'s skin tone,
* erasing any horizontal chin line drawn by the image model and extending a smooth 42px plug behind the jaw.
*/
function ensureNeckChinPlug25D(neckLayer, faceLayer) {
	const rs = [];
	const gs = [];
	const bs = [];
	const fw = faceLayer.width;
	const fh = faceLayer.height;
	for (let y = Math.floor(fh * .42); y < Math.ceil(fh * .76); y += 2) for (let x = Math.floor(fw * .36); x < Math.ceil(fw * .64); x += 2) {
		const i4 = (y * fw + x) * 4;
		if (faceLayer.rgba[i4 + 3] >= 190) {
			rs.push(faceLayer.rgba[i4]);
			gs.push(faceLayer.rgba[i4 + 1]);
			bs.push(faceLayer.rgba[i4 + 2]);
		}
	}
	if (rs.length < 8) return neckLayer;
	rs.sort((a, b) => a - b);
	gs.sort((a, b) => a - b);
	bs.sort((a, b) => a - b);
	const mid = rs.length >>> 1;
	const skinBase = [
		rs[mid],
		gs[mid],
		bs[mid]
	];
	const skinShadow = mixRgb(skinBase, [
		168,
		108,
		102
	], .28);
	const skinLine = mixRgb(skinBase, [
		68,
		38,
		36
	], .74);
	const W = 192;
	const H = 192;
	const out = /* @__PURE__ */ new Uint8ClampedArray(147456);
	for (let y = 0; y < H; y++) {
		const vf = (y + .5) / H;
		if (vf < .04 || vf > .96) continue;
		const halfW = .29 + smoothstep(.58, .96, vf) * .11;
		const topCapFade = smoothstep(.04, .11, vf);
		const botCapFade = smoothstep(.96, .88, vf);
		const jawCastShadow = 1 - smoothstep(.18, .56, vf);
		for (let x = 0; x < W; x++) {
			const uf = (x + .5) / W;
			const dx = Math.abs(uf - .5);
			if (dx > halfW + .025) continue;
			const edgeDist = halfW - dx;
			const alpha = clamp01((edgeDist + .012) / .022) * topCapFade * botCapFade;
			if (alpha <= .01) continue;
			const sideShade = smoothstep(halfW * .45, halfW, dx) * .42;
			const shadeT = clamp01(.22 + jawCastShadow * .58 + sideShade);
			let rgb = mixRgb(skinBase, skinShadow, shadeT);
			if (vf > .24 && vf < .88 && edgeDist < .022) {
				const lineMix = (1 - clamp01(edgeDist / .022)) * smoothstep(.24, .34, vf) * .82;
				rgb = mixRgb(rgb, skinLine, lineMix);
			}
			const i4 = (y * W + x) * 4;
			out[i4] = rgb[0];
			out[i4 + 1] = rgb[1];
			out[i4 + 2] = rgb[2];
			out[i4 + 3] = Math.round(alpha * 255);
		}
	}
	return {
		id: "neck",
		width: W,
		height: H,
		rgba: out,
		placementBoxNorm: neckLayer.placementBoxNorm
	};
}
function resampleRgbaBilinear25D(src, sw, sh, dw, dh) {
	if (sw === dw && sh === dh) return new Uint8ClampedArray(src);
	const out = new Uint8ClampedArray(dw * dh * 4);
	for (let y = 0; y < dh; y++) {
		const sy = Math.max(0, Math.min(sh - 1, (y + .5) / dh * sh - .5));
		const y0 = Math.floor(sy);
		const y1 = Math.min(sh - 1, y0 + 1);
		const fy = sy - y0;
		for (let x = 0; x < dw; x++) {
			const sx = Math.max(0, Math.min(sw - 1, (x + .5) / dw * sw - .5));
			const x0 = Math.floor(sx);
			const x1 = Math.min(sw - 1, x0 + 1);
			const fx = sx - x0;
			const i00 = (y0 * sw + x0) * 4;
			const i10 = (y0 * sw + x1) * 4;
			const i01 = (y1 * sw + x0) * 4;
			const i11 = (y1 * sw + x1) * 4;
			const w00 = (1 - fx) * (1 - fy);
			const w10 = fx * (1 - fy);
			const w01 = (1 - fx) * fy;
			const w11 = fx * fy;
			const a00 = src[i00 + 3] * w00;
			const a10 = src[i10 + 3] * w10;
			const a01 = src[i01 + 3] * w01;
			const a11 = src[i11 + 3] * w11;
			const aSum = a00 + a10 + a01 + a11;
			const di = (y * dw + x) * 4;
			if (aSum <= .001) continue;
			out[di] = Math.round((src[i00] * a00 + src[i10] * a10 + src[i01] * a01 + src[i11] * a11) / aSum);
			out[di + 1] = Math.round((src[i00 + 1] * a00 + src[i10 + 1] * a10 + src[i01 + 1] * a01 + src[i11 + 1] * a11) / aSum);
			out[di + 2] = Math.round((src[i00 + 2] * a00 + src[i10 + 2] * a10 + src[i01 + 2] * a01 + src[i11 + 2] * a11) / aSum);
			out[di + 3] = Math.round(aSum);
		}
	}
	return out;
}
/**
* Zero-Mosaic Full-Resolution Optical Polish:
* 1) Smoothly bilinear-upsamples extracted sprite layers toward `normRef` pixel density (up to `576px`),
* 2) Sharpens strictly front-most unoccluded layers (`front_hair`, `shoulder_accessories`, `collar_ribbon`, `outfit_front`,
*    `arm_left`, `arm_right`) where `aboveAlpha < 0.02`, `>= 3px` inside opaque silhouette, and `diff <= 26`,
* 3) Preserves occluded/inpainted base layers (`face_base`, `torso`, `cloak_back`, `back_hair`) 100% smooth and mosaic-free
*    (ZERO spatial block bias grids, ZERO reference pixel pasting onto bare skin or sleeveless vests!).
*/
function applyOpticalAnchorStack25D(layers, normRef, extractedMask) {
	const rw = normRef.width;
	const rh = normRef.height;
	const refRgba = normRef.rgba;
	const isReal = (id) => !extractedMask || extractedMask.has(id);
	const byId = /* @__PURE__ */ new Map();
	for (const l of layers) byId.set(l.id, l);
	const FRONT_LOCKABLE = /* @__PURE__ */ new Set([
		"front_hair",
		"shoulder_accessories",
		"collar_ribbon",
		"outfit_front",
		"arm_left",
		"arm_right"
	]);
	const UPSAMPLEABLE = /* @__PURE__ */ new Set([
		...FRONT_LOCKABLE,
		"face_base",
		"torso",
		"cloak_back",
		"back_hair"
	]);
	const occW = Math.min(768, rw);
	const occH = Math.min(768, rh);
	const aboveAlpha = new Float32Array(occW * occH);
	const sampleRefBilinear = (uNorm, vNorm) => {
		const sx = Math.max(0, Math.min(rw - 1, uNorm * rw - .5));
		const sy = Math.max(0, Math.min(rh - 1, vNorm * rh - .5));
		const x0 = Math.floor(sx);
		const y0 = Math.floor(sy);
		const x1 = Math.min(rw - 1, x0 + 1);
		const y1 = Math.min(rh - 1, y0 + 1);
		const fx = sx - x0;
		const fy = sy - y0;
		const i00 = (y0 * rw + x0) * 4;
		const i10 = (y0 * rw + x1) * 4;
		const i01 = (y1 * rw + x0) * 4;
		const i11 = (y1 * rw + x1) * 4;
		const lerp4 = (c) => (refRgba[i00 + c] * (1 - fx) + refRgba[i10 + c] * fx) * (1 - fy) + (refRgba[i01 + c] * (1 - fx) + refRgba[i11 + c] * fx) * fy;
		return [
			lerp4(0),
			lerp4(1),
			lerp4(2),
			lerp4(3)
		];
	};
	for (let zi = layers.length - 1; zi >= 0; zi--) {
		let layer = layers[zi];
		const box = layer.placementBoxNorm;
		if (!box || !isReal(layer.id)) continue;
		const bwNorm = Math.max(1e-4, box[2] - box[0]);
		const bhNorm = Math.max(1e-4, box[3] - box[1]);
		if (UPSAMPLEABLE.has(layer.id)) {
			const targetW = Math.min(576, Math.max(layer.width, Math.round(bwNorm * rw)));
			const targetH = Math.min(576, Math.max(layer.height, Math.round(bhNorm * rh)));
			let lw = layer.width;
			let lh = layer.height;
			let lRgba = new Uint8ClampedArray(layer.rgba);
			if (targetW > lw * 1.12 || targetH > lh * 1.12) {
				const scale = Math.min(576 / Math.max(lw, lh), Math.max(targetW / lw, targetH / lh));
				lw = Math.max(8, Math.round(lw * scale));
				lh = Math.max(8, Math.round(lh * scale));
				lRgba = resampleRgbaBilinear25D(layer.rgba, layer.width, layer.height, lw, lh);
			}
			if (FRONT_LOCKABLE.has(layer.id)) {
				const transMask = new Uint8Array(lw * lh);
				let hasTrans = false;
				for (let i = 0; i < lw * lh; i++) if (lRgba[i * 4 + 3] < 175) {
					transMask[i] = 1;
					hasTrans = true;
				}
				const inwardDistSq = hasTrans ? compute2dEdtSq25D(transMask, lw, lh) : null;
				for (let y = 0; y < lh; y++) {
					const vNorm = box[1] + (y + .5) / lh * bhNorm;
					if (vNorm < 0 || vNorm >= 1) continue;
					const oy = Math.min(occH - 1, Math.max(0, Math.floor(vNorm * occH)));
					for (let x = 0; x < lw; x++) {
						const i = y * lw + x;
						const i4 = i * 4;
						if (lRgba[i4 + 3] < 200) continue;
						if (inwardDistSq && inwardDistSq[i] < 9) continue;
						const uNorm = box[0] + (x + .5) / lw * bwNorm;
						if (uNorm < 0 || uNorm >= 1) continue;
						const ox = Math.min(occW - 1, Math.max(0, Math.floor(uNorm * occW)));
						if (aboveAlpha[oy * occW + ox] >= .02) continue;
						const refSample = sampleRefBilinear(uNorm, vNorm);
						if (refSample[3] < 200) continue;
						const lr = lRgba[i4];
						const lg = lRgba[i4 + 1];
						const lb = lRgba[i4 + 2];
						const diff = (Math.abs(lr - refSample[0]) + Math.abs(lg - refSample[1]) + Math.abs(lb - refSample[2])) / 3;
						if (diff > 26) continue;
						const lockMix = .65 * (1 - smoothstep(14, 26, diff));
						lRgba[i4] = Math.max(0, Math.min(255, Math.round(lr + (refSample[0] - lr) * lockMix)));
						lRgba[i4 + 1] = Math.max(0, Math.min(255, Math.round(lg + (refSample[1] - lg) * lockMix)));
						lRgba[i4 + 2] = Math.max(0, Math.min(255, Math.round(lb + (refSample[2] - lb) * lockMix)));
					}
				}
			}
			layer = {
				...layer,
				width: lw,
				height: lh,
				rgba: lRgba
			};
			byId.set(layer.id, layer);
		}
		const ox0 = Math.max(0, Math.floor(box[0] * occW));
		const ox1 = Math.min(occW - 1, Math.ceil(box[2] * occW));
		const oy0 = Math.max(0, Math.floor(box[1] * occH));
		const oy1 = Math.min(occH - 1, Math.ceil(box[3] * occH));
		for (let oy = oy0; oy <= oy1; oy++) {
			const vNorm = (oy + .5) / occH;
			const ly = Math.min(layer.height - 1, Math.max(0, Math.floor((vNorm - box[1]) / bhNorm * layer.height)));
			for (let ox = ox0; ox <= ox1; ox++) {
				const uNorm = (ox + .5) / occW;
				const lx = Math.min(layer.width - 1, Math.max(0, Math.floor((uNorm - box[0]) / bwNorm * layer.width)));
				const sa = layer.rgba[(ly * layer.width + lx) * 4 + 3] / 255;
				if (sa > .01) {
					const oi = oy * occW + ox;
					aboveAlpha[oi] = aboveAlpha[oi] + sa * (1 - aboveAlpha[oi]);
				}
			}
		}
	}
	return PORTRAIT_LAYERS_25D.map((s) => byId.get(s.id));
}
const PORTRAIT_DEFORM_TUNE_KEYS_25D = [
	"turnScale",
	"nodScale",
	"rollScale",
	"depthParallax",
	"cheekProfile",
	"jawDrop",
	"mouthOpenScale",
	"mouthWidthScale",
	"eyeGazeScale",
	"browScale",
	"hairSway",
	"bodyFollow"
];
const DEFAULT_PORTRAIT_DEFORM_TUNE_25D = {
	turnScale: 1,
	nodScale: 1,
	rollScale: 1,
	depthParallax: 1,
	cheekProfile: 1,
	jawDrop: 1,
	mouthOpenScale: 1,
	mouthWidthScale: 1,
	eyeGazeScale: 1,
	browScale: 1,
	hairSway: 1,
	bodyFollow: 1
};
const TUNE_KEY_ALIASES_25D = {
	turnscale: "turnScale",
	turn: "turnScale",
	yawscale: "turnScale",
	yaw: "turnScale",
	nodscale: "nodScale",
	nod: "nodScale",
	pitchscale: "nodScale",
	pitch: "nodScale",
	rollscale: "rollScale",
	roll: "rollScale",
	depthparallax: "depthParallax",
	depth: "depthParallax",
	parallax: "depthParallax",
	cheekprofile: "cheekProfile",
	cheek: "cheekProfile",
	faceforeshorten: "cheekProfile",
	jawdrop: "jawDrop",
	jaw: "jawDrop",
	mouthopenscale: "mouthOpenScale",
	mouthopen: "mouthOpenScale",
	mouthscale: "mouthOpenScale",
	mouthwidthscale: "mouthWidthScale",
	mouthwidth: "mouthWidthScale",
	eyegazescale: "eyeGazeScale",
	eyegaze: "eyeGazeScale",
	gaze: "eyeGazeScale",
	browscale: "browScale",
	brow: "browScale",
	hairsway: "hairSway",
	sway: "hairSway",
	bodyfollow: "bodyFollow",
	body: "bodyFollow"
};
/**
* Parses compact CLI `--tune` overrides (comma- or semicolon-separated `key=value` pairs in `[0, 3]`), e.g.:
* `"jawDrop=0.6,depthParallax=1.15,turnScale=0.95,mouthOpenScale=1.1,hairSway=1.2"`
*/
function parsePortraitDeformTune25D(specText) {
	const out = {};
	for (const rawPart of specText.split(/[;,]/)) {
		const part = rawPart.trim();
		if (!part) continue;
		const eq = part.indexOf("=");
		if (eq <= 0) throw new Error(`Invalid --tune "${part}" (expected "<key>=<0..3>", valid keys: ${PORTRAIT_DEFORM_TUNE_KEYS_25D.join(", ")})`);
		const rawKey = part.slice(0, eq).trim();
		const normKey = rawKey.toLowerCase().replace(/[-_]/g, "");
		const canonical = TUNE_KEY_ALIASES_25D[normKey];
		if (!canonical) throw new Error(`Unknown tuning key "${rawKey}" in --tune (valid keys: ${PORTRAIT_DEFORM_TUNE_KEYS_25D.join(", ")})`);
		const val = Number(part.slice(eq + 1).trim());
		if (!Number.isFinite(val) || val < 0 || val > 3) throw new Error(`Invalid value for "${canonical}" in --tune: expected a number in [0, 3], got "${part.slice(eq + 1).trim()}"`);
		out[canonical] = Math.round(val * 1e4) / 1e4;
	}
	return out;
}
function resolvePortraitDeformTune25D(baseTune, overrideTune) {
	const pick = (k) => {
		const ov = overrideTune === null || overrideTune === void 0 ? void 0 : overrideTune[k];
		if (ov !== void 0 && Number.isFinite(ov)) return Math.max(0, Math.min(3, ov));
		const bv = baseTune === null || baseTune === void 0 ? void 0 : baseTune[k];
		if (bv !== void 0 && Number.isFinite(bv)) return Math.max(0, Math.min(3, bv));
		return DEFAULT_PORTRAIT_DEFORM_TUNE_25D[k];
	};
	return {
		turnScale: pick("turnScale"),
		nodScale: pick("nodScale"),
		rollScale: pick("rollScale"),
		depthParallax: pick("depthParallax"),
		cheekProfile: pick("cheekProfile"),
		jawDrop: pick("jawDrop"),
		mouthOpenScale: pick("mouthOpenScale"),
		mouthWidthScale: pick("mouthWidthScale"),
		eyeGazeScale: pick("eyeGazeScale"),
		browScale: pick("browScale"),
		hairSway: pick("hairSway"),
		bodyFollow: pick("bodyFollow")
	};
}
/**
* Parses compact CLI `--tweak` expressions such as:
* `"collar_ribbon:dy=0.03,scale=1.15;back_hair:sy=0.88;cloak_back:visible=false"`
*/
function parsePortraitLayerTweaks25D(specText) {
	const validIds = new Set(PORTRAIT_EXTENDED_LAYERS_25D.map((l) => l.id));
	const out = {};
	for (const rawClause of specText.split(";")) {
		var _prev$offset$, _prev$offset, _prev$offset$2, _prev$offset2, _prev$scale$, _prev$scale, _prev$scale$2, _prev$scale2;
		const clause = rawClause.trim();
		if (!clause) continue;
		const colon = clause.indexOf(":");
		if (colon <= 0) throw new Error(`Invalid --tweak "${clause}" (expected "<layerId>:dx=...,dy=...,scale=...")`);
		const layerId = clause.slice(0, colon).trim();
		if (!validIds.has(layerId)) throw new Error(`Unknown layer "${layerId}" in --tweak (valid layers: ${PORTRAIT_EXTENDED_LAYERS_25D.map((l) => l.id).join(", ")})`);
		let dx = 0;
		let dy = 0;
		let sx = 1;
		let sy = 1;
		let visible;
		let box;
		for (const kv of clause.slice(colon + 1).split(",")) {
			const part = kv.trim();
			if (!part) continue;
			const eq = part.indexOf("=");
			if (eq <= 0) continue;
			const k = part.slice(0, eq).trim().toLowerCase();
			const v = part.slice(eq + 1).trim();
			if (k === "dx" || k === "x") dx += Number(v) || 0;
			else if (k === "dy" || k === "y") dy += Number(v) || 0;
			else if (k === "scale" || k === "s") {
				const sv = Number(v);
				if (Number.isFinite(sv) && sv > 0) {
					sx *= sv;
					sy *= sv;
				}
			} else if (k === "sx") {
				const sv = Number(v);
				if (Number.isFinite(sv) && sv > 0) sx *= sv;
			} else if (k === "sy") {
				const sv = Number(v);
				if (Number.isFinite(sv) && sv > 0) sy *= sv;
			} else if (k === "visible" || k === "show") visible = v !== "false" && v !== "0" && v !== "off";
			else if (k === "box") {
				const nums = v.split("/").map(Number);
				if (nums.length === 4 && nums.every(Number.isFinite)) box = [
					nums[0],
					nums[1],
					nums[2],
					nums[3]
				];
			}
		}
		const prev = out[layerId];
		out[layerId] = {
			offset: [((_prev$offset$ = prev === null || prev === void 0 || (_prev$offset = prev.offset) === null || _prev$offset === void 0 ? void 0 : _prev$offset[0]) !== null && _prev$offset$ !== void 0 ? _prev$offset$ : 0) + dx, ((_prev$offset$2 = prev === null || prev === void 0 || (_prev$offset2 = prev.offset) === null || _prev$offset2 === void 0 ? void 0 : _prev$offset2[1]) !== null && _prev$offset$2 !== void 0 ? _prev$offset$2 : 0) + dy],
			scale: [((_prev$scale$ = prev === null || prev === void 0 || (_prev$scale = prev.scale) === null || _prev$scale === void 0 ? void 0 : _prev$scale[0]) !== null && _prev$scale$ !== void 0 ? _prev$scale$ : 1) * sx, ((_prev$scale$2 = prev === null || prev === void 0 || (_prev$scale2 = prev.scale) === null || _prev$scale2 === void 0 ? void 0 : _prev$scale2[1]) !== null && _prev$scale$2 !== void 0 ? _prev$scale$2 : 1) * sy],
			...visible !== void 0 ? { visible } : (prev === null || prev === void 0 ? void 0 : prev.visible) !== void 0 ? { visible: prev.visible } : {},
			...box ? { placementBoxNorm: box } : {}
		};
	}
	return out;
}
/**
* Applies per-layer `offset` (`[-1..+1]`, `+Y` up), `scale` (`[sx, sy]`), `placementBoxNorm`, and `visible`
* tweaks cleanly to a 17-layer array without touching any remote API.
*/
function applyPortraitLayoutTweaks25D(rawLayers, tweaks) {
	return rawLayers.map((layer) => {
		var _ref, _tw$placementBoxNorm, _tw$scale$, _tw$scale, _tw$scale$2, _tw$scale2, _tw$offset$, _tw$offset, _tw$offset$2, _tw$offset2;
		const tw = tweaks[layer.id];
		if (!tw) return layer;
		const baseBox = (_ref = (_tw$placementBoxNorm = tw.placementBoxNorm) !== null && _tw$placementBoxNorm !== void 0 ? _tw$placementBoxNorm : layer.placementBoxNorm) !== null && _ref !== void 0 ? _ref : [
			0,
			0,
			1,
			1
		];
		if (tw.visible === false) return {
			id: layer.id,
			width: 8,
			height: 8,
			rgba: /* @__PURE__ */ new Uint8ClampedArray(256),
			placementBoxNorm: baseBox
		};
		const sx = (_tw$scale$ = (_tw$scale = tw.scale) === null || _tw$scale === void 0 ? void 0 : _tw$scale[0]) !== null && _tw$scale$ !== void 0 ? _tw$scale$ : 1;
		const sy = (_tw$scale$2 = (_tw$scale2 = tw.scale) === null || _tw$scale2 === void 0 ? void 0 : _tw$scale2[1]) !== null && _tw$scale$2 !== void 0 ? _tw$scale$2 : 1;
		const du = ((_tw$offset$ = (_tw$offset = tw.offset) === null || _tw$offset === void 0 ? void 0 : _tw$offset[0]) !== null && _tw$offset$ !== void 0 ? _tw$offset$ : 0) * .5;
		const dv = -((_tw$offset$2 = (_tw$offset2 = tw.offset) === null || _tw$offset2 === void 0 ? void 0 : _tw$offset2[1]) !== null && _tw$offset$2 !== void 0 ? _tw$offset$2 : 0) * .5;
		const cx = (baseBox[0] + baseBox[2]) * .5 + du;
		const cy = (baseBox[1] + baseBox[3]) * .5 + dv;
		const hw = (baseBox[2] - baseBox[0]) * .5 * sx;
		const hh = (baseBox[3] - baseBox[1]) * .5 * sy;
		return {
			...layer,
			placementBoxNorm: [
				cx - hw,
				cy - hh,
				cx + hw,
				cy + hh
			]
		};
	});
}
/**
* Slices and chroma-keys a `3x3` body sprite sheet and `4x2` head sprite sheet into 17 raw layers,
* registering them against `normRef` when provided (or locking to `preserveLayout`'s existing coordinates via exact
* cell-crop affine mapping during zero-API `--repack --rekey` so tuning `--despill` / `--alpha-trim` never shifts layers!).
*/
function decomposeCompositeSheetsToLayers25D(options) {
	var _ref2, _options$headCropBoxN2, _options$preserveLayo, _options$bodyGrid, _options$headGrid;
	const fallbackLayers = createProceduralPortraitLayers25D({
		resolutionPx: 384,
		...sampleReferencePalette25D(options.normRef)
	});
	const fallbackById = /* @__PURE__ */ new Map();
	for (const fl of fallbackLayers) fallbackById.set(fl.id, fl);
	const headCrop = (_ref2 = (_options$headCropBoxN2 = options.headCropBoxNorm) !== null && _options$headCropBoxN2 !== void 0 ? _options$headCropBoxN2 : (_options$preserveLayo = options.preserveLayout) === null || _options$preserveLayo === void 0 ? void 0 : _options$preserveLayo.headCropBoxNorm) !== null && _ref2 !== void 0 ? _ref2 : options.normRef ? detectHeadCropBoxNorm25D(options.normRef) : [
		.18,
		.04,
		.82,
		.56
	];
	const bodyIds = PORTRAIT_LAYERS_25D.filter((l) => l.pass === "body-pass").map((l) => l.id);
	const headIds = PORTRAIT_LAYERS_25D.filter((l) => l.pass === "head-pass").map((l) => l.id);
	const [bCols, bRows] = (_options$bodyGrid = options.bodyGrid) !== null && _options$bodyGrid !== void 0 ? _options$bodyGrid : [3, 3];
	const [hCols, hRows] = (_options$headGrid = options.headGrid) !== null && _options$headGrid !== void 0 ? _options$headGrid : [4, 2];
	const extractedIds = /* @__PURE__ */ new Set();
	const bodyLayers = bodyIds.map((id, idx) => {
		const r = sliceCompositeSheetLayer25D(options.bodySheet, id, idx, bCols, bRows, fallbackById.get(id), options.chromaOptions, [
			0,
			0,
			1,
			1
		]);
		if (r.extracted) extractedIds.add(id);
		return r.layer;
	});
	const headLayers = headIds.map((id, idx) => {
		const r = sliceCompositeSheetLayer25D(options.headSheet, id, idx, hCols, hRows, fallbackById.get(id), options.chromaOptions, headCrop);
		if (r.extracted) extractedIds.add(id);
		return r.layer;
	});
	const combined = [...bodyLayers, ...headLayers];
	const prevLayout = options.preserveLayout;
	if (prevLayout === null || prevLayout === void 0 ? void 0 : prevLayout.layers) {
		var _prevLayout$layers$fa, _prevLayout$layers$fr, _prevLayout$layers$to;
		const pFace = (_prevLayout$layers$fa = prevLayout.layers.face_base) === null || _prevLayout$layers$fa === void 0 ? void 0 : _prevLayout$layers$fa.placementBoxNorm;
		const pHair = (_prevLayout$layers$fr = prevLayout.layers.front_hair) === null || _prevLayout$layers$fr === void 0 ? void 0 : _prevLayout$layers$fr.placementBoxNorm;
		const pTorso = (_prevLayout$layers$to = prevLayout.layers.torso) === null || _prevLayout$layers$to === void 0 ? void 0 : _prevLayout$layers$to.placementBoxNorm;
		if (Boolean(pFace && pTorso && pFace[1] < pTorso[1] - .08 && (pFace[1] + pFace[3]) * .5 < pTorso[1] + .06 && (!pHair || pFace[1] <= pHair[1] + .16))) {
			const oldInFrameById = /* @__PURE__ */ new Map();
			let needPrevSlice = !prevLayout.headCropBoxNorm;
			if (!needPrevSlice) for (const spec of PORTRAIT_LAYERS_25D) {
				const entry = prevLayout.layers[spec.id];
				if (entry === null || entry === void 0 ? void 0 : entry.inFrameBoxNorm) oldInFrameById.set(spec.id, entry.inFrameBoxNorm);
				else if (extractedIds.has(spec.id)) needPrevSlice = true;
			}
			if (needPrevSlice) {
				const prevChroma = prevLayout.chromaOptions;
				bodyIds.forEach((id, idx) => {
					if (!oldInFrameById.has(id)) {
						const r = sliceCompositeSheetLayer25D(options.bodySheet, id, idx, bCols, bRows, fallbackById.get(id), prevChroma, [
							0,
							0,
							1,
							1
						]);
						if (r.layer.inFrameBoxNorm) oldInFrameById.set(id, r.layer.inFrameBoxNorm);
					}
				});
				headIds.forEach((id, idx) => {
					if (!oldInFrameById.has(id)) {
						const r = sliceCompositeSheetLayer25D(options.headSheet, id, idx, hCols, hRows, fallbackById.get(id), prevChroma, headCrop);
						if (r.layer.inFrameBoxNorm) oldInFrameById.set(id, r.layer.inFrameBoxNorm);
					}
				});
			}
			const byId = /* @__PURE__ */ new Map();
			for (const l of combined) {
				var _prevLayout$layers$l$;
				const oldPlace = (_prevLayout$layers$l$ = prevLayout.layers[l.id]) === null || _prevLayout$layers$l$ === void 0 ? void 0 : _prevLayout$layers$l$.placementBoxNorm;
				const oldFrame = oldInFrameById.get(l.id);
				const newFrame = l.inFrameBoxNorm;
				let mappedBox = oldPlace !== null && oldPlace !== void 0 ? oldPlace : l.placementBoxNorm;
				if (oldPlace && oldFrame && newFrame) {
					const ow = oldFrame[2] - oldFrame[0];
					const oh = oldFrame[3] - oldFrame[1];
					const pw = oldPlace[2] - oldPlace[0];
					const ph = oldPlace[3] - oldPlace[1];
					if (ow > .001 && oh > .001 && pw > .001 && ph > .001) {
						const sx = pw / ow;
						const sy = ph / oh;
						mappedBox = [
							oldPlace[0] + (newFrame[0] - oldFrame[0]) * sx,
							oldPlace[1] + (newFrame[1] - oldFrame[1]) * sy,
							oldPlace[2] + (newFrame[2] - oldFrame[2]) * sx,
							oldPlace[3] + (newFrame[3] - oldFrame[3]) * sy
						];
					}
				}
				byId.set(l.id, {
					...l,
					placementBoxNorm: mappedBox
				});
			}
			let face = byId.get("face_base");
			if (face && extractedIds.has("face_base")) {
				face = trimFaceBaseCollarSpill25D(face).layer;
				byId.set("face_base", face);
			}
			const torso = byId.get("torso");
			const arms = [byId.get("arm_left"), byId.get("arm_right")].filter((x) => Boolean(x === null || x === void 0 ? void 0 : x.placementBoxNorm));
			if (torso && extractedIds.has("torso") && arms.length > 0) byId.set("torso", carveRedundantTorsoSleeves25D(torso, arms));
			let backHair = byId.get("back_hair");
			if (backHair && extractedIds.has("back_hair") && (face === null || face === void 0 ? void 0 : face.placementBoxNorm)) {
				backHair = fillBackHairInteriorHollow25D(backHair, face.placementBoxNorm);
				byId.set("back_hair", backHair);
			}
			const refGrid = options.normRef ? buildReferenceRegistrationGrid25D(options.normRef, 256) : void 0;
			if (face && extractedIds.has("face_base")) {
				face = trimFaceBaseCrownUnderHair25D(face, extractedIds.has("front_hair") ? byId.get("front_hair") : void 0, extractedIds.has("back_hair") ? backHair : void 0, refGrid);
				byId.set("face_base", face);
			}
			const neck = byId.get("neck");
			if (neck && face && extractedIds.has("face_base")) byId.set("neck", ensureNeckChinPlug25D(neck, face));
			const ordered = PORTRAIT_LAYERS_25D.map((s) => byId.get(s.id));
			return options.normRef && options.normRef.width >= 200 && options.normRef.height >= 200 ? applyOpticalAnchorStack25D(ordered, options.normRef, extractedIds) : ordered;
		}
	}
	return options.normRef ? registerExtractedLayersToReference25D(combined, options.normRef, extractedIds) : combined;
}
function sampleReferencePalette25D(ref) {
	if (!ref || ref.width <= 0 || ref.height <= 0) return {};
	const { width, height, rgba } = ref;
	const sampleBox = (x0f, x1f, y0f, y1f) => {
		let r = 0;
		let g = 0;
		let b = 0;
		let n = 0;
		for (let y = Math.floor(height * y0f); y < Math.ceil(height * y1f); y += 2) for (let x = Math.floor(width * x0f); x < Math.ceil(width * x1f); x += 2) {
			if (x < 0 || x >= width || y < 0 || y >= height) continue;
			const i = (y * width + x) * 4;
			if (rgba[i + 3] > 128) {
				r += rgba[i];
				g += rgba[i + 1];
				b += rgba[i + 2];
				n++;
			}
		}
		return n > 0 ? rgbToHex([
			Math.round(r / n),
			Math.round(g / n),
			Math.round(b / n)
		]) : void 0;
	};
	return {
		hairColor: sampleBox(.32, .68, .06, .2),
		skinColor: sampleBox(.42, .58, .3, .42),
		eyeColor: sampleBox(.34, .44, .24, .31),
		outfitColor: sampleBox(.32, .68, .62, .88)
	};
}
const GEMINI_INTERACTIONS_API_REVISION_25D = "2026-05-20";
const NATIVE_ALPHA_NOISE_FLOOR_25D = 20;
const INTERACTIONS_ASPECT_RATIOS_25D = [
	[1, 1],
	[1, 4],
	[1, 8],
	[2, 3],
	[3, 2],
	[3, 4],
	[4, 1],
	[4, 3],
	[4, 5],
	[5, 4],
	[8, 1],
	[9, 16],
	[16, 9],
	[21, 9]
];
function chooseInteractionsFrame25D(width, height, preferredImageSize) {
	const w = Math.max(1, Math.round(width));
	const h = Math.max(1, Math.round(height));
	const targetLog = Math.log(w / h);
	let best = INTERACTIONS_ASPECT_RATIOS_25D[0];
	let bestOff = 1e400;
	for (const r of INTERACTIONS_ASPECT_RATIOS_25D) {
		const off = Math.abs(Math.log(r[0] / r[1]) - targetLog);
		if (off < bestOff) {
			bestOff = off;
			best = r;
		}
	}
	const [rw, rh] = best;
	const canvasW = w * rh >= h * rw ? w : Math.ceil(h * rw / rh);
	const canvasH = w * rh >= h * rw ? Math.ceil(w * rh / rw) : h;
	const padLeft = Math.floor((canvasW - w) / 2);
	const padTop = Math.floor((canvasH - h) / 2);
	const pixels = w * h;
	const imageSize = preferredImageSize !== null && preferredImageSize !== void 0 ? preferredImageSize : pixels <= 12e5 ? "1K" : pixels <= 46e5 ? "2K" : "4K";
	return {
		width: w,
		height: h,
		ratio: best,
		aspectRatio: `${rw}:${rh}`,
		canvasW,
		canvasH,
		padLeft,
		padTop,
		imageSize
	};
}
function frameImageOnWhitePage25D(img, frame) {
	const src = img.width === frame.width && img.height === frame.height ? img : {
		width: frame.width,
		height: frame.height,
		rgba: resampleRgbaBilinear25D(img.rgba, img.width, img.height, frame.width, frame.height)
	};
	const page = new Uint8ClampedArray(frame.canvasW * frame.canvasH * 4);
	page.fill(255);
	for (let y = 0; y < src.height; y++) {
		const py = frame.padTop + y;
		if (py < 0 || py >= frame.canvasH) continue;
		for (let x = 0; x < src.width; x++) {
			const px = frame.padLeft + x;
			if (px < 0 || px >= frame.canvasW) continue;
			const si = (y * src.width + x) * 4;
			const di = (py * frame.canvasW + px) * 4;
			const a = src.rgba[si + 3] / 255;
			page[di] = Math.round(src.rgba[si] * a + 255 * (1 - a));
			page[di + 1] = Math.round(src.rgba[si + 1] * a + 255 * (1 - a));
			page[di + 2] = Math.round(src.rgba[si + 2] * a + 255 * (1 - a));
			page[di + 3] = 255;
		}
	}
	return {
		width: frame.canvasW,
		height: frame.canvasH,
		rgba: page
	};
}
function cropReturnedLayerFromPage25D(layerImg, frame) {
	if (frame.padLeft === 0 && frame.padTop === 0 && frame.canvasW === frame.width && frame.canvasH === frame.height) return {
		width: layerImg.width,
		height: layerImg.height,
		rgba: new Uint8ClampedArray(layerImg.rgba)
	};
	const across = (at, of, drawn) => Math.floor((at * drawn + Math.floor(of / 2)) / Math.max(1, of));
	const x0 = Math.max(0, Math.min(layerImg.width - 1, across(frame.padLeft, frame.canvasW, layerImg.width)));
	const x1 = Math.max(x0 + 1, Math.min(layerImg.width, across(frame.padLeft + frame.width, frame.canvasW, layerImg.width)));
	const y0 = Math.max(0, Math.min(layerImg.height - 1, across(frame.padTop, frame.canvasH, layerImg.height)));
	const y1 = Math.max(y0 + 1, Math.min(layerImg.height, across(frame.padTop + frame.height, frame.canvasH, layerImg.height)));
	const cw = x1 - x0;
	const ch = y1 - y0;
	const out = new Uint8ClampedArray(cw * ch * 4);
	for (let y = 0; y < ch; y++) {
		const srcOff = ((y0 + y) * layerImg.width + x0) * 4;
		out.set(layerImg.rgba.subarray(srcOff, srcOff + cw * 4), y * cw * 4);
	}
	return {
		width: cw,
		height: ch,
		rgba: out
	};
}
/**
* Zeroes `[0, 0, 0, 0]` on all faint native-transparency noise pixels (`alpha < alphaFloor`, default `16`)
* and single-pixel isolated dust specks before bounding-box or empty-slot detection.
*/
function zeroTransparentNoiseAlpha25D(rgba, width, height, alphaFloor = 20) {
	const floor = Math.max(1, Math.min(128, Math.round(alphaFloor)));
	const out = new Uint8ClampedArray(rgba);
	const n = width * height;
	for (let i = 0; i < n; i++) {
		const i4 = i * 4;
		if (out[i4 + 3] < floor) {
			out[i4] = 0;
			out[i4 + 1] = 0;
			out[i4 + 2] = 0;
			out[i4 + 3] = 0;
		}
	}
	for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
		const i = y * width + x;
		if (out[i * 4 + 3] === 0) continue;
		if (out[(i - width) * 4 + 3] + out[(i + width) * 4 + 3] + out[(i - 1) * 4 + 3] + out[(i + 1) * 4 + 3] === 0) {
			out[i * 4] = 0;
			out[i * 4 + 1] = 0;
			out[i * 4 + 2] = 0;
			out[i * 4 + 3] = 0;
		}
	}
	return out;
}
/**
* Computes the exact isotropic `[u0, v0, u1, v1]` frame of a `width x height` portrait inside normalized
* `1:1` square `[0..1]^2` portrait space (matching `normalizeReferencePortrait25D` 1:1 with `0` aspect distortion).
*/
function computeReferenceSquareFrameNorm25D(width, height) {
	const w = Math.max(1, width);
	const h = Math.max(1, height);
	const maxDim = Math.max(w, h);
	const fw = w / maxDim;
	const fh = h / maxDim;
	const fu0 = (1 - fw) * .5;
	const fv0 = h >= w ? 1 - fh : (1 - fh) * .5;
	return [
		fu0,
		fv0,
		fu0 + fw,
		fv0 + fh
	];
}
function buildInteractionsDecompositionPrompts25D(options = {}) {
	const hint = options.characterHint ? ` Character notes: ${options.characterHint.trim()}.` : "";
	return {
		bodyPassPrompt: [
			`Decompose this character portrait into 10 separate full-canvas registered layers for a 2.5D model, where the head turns and tilts, the arms swing, and the hair sways, keeping every element at its EXACT original pixel coordinates and scale (do not re-center, enlarge, or crop any layer).${hint}`,
			"The rig stacks the layers in the order listed, from back to front. Each part appears in exactly one layer, and every layer must be smoothly inpainted where foreground layers covered it so that moving a part never opens a gap behind it.",
			"(1) The clean, fully inpainted background with the entire character removed.",
			"(2) The back hair, isolated at its exact original position and size on a transparent background: all hair behind the head, neck, shoulders, and body down to its exact original tips, filled as one continuous solid rear-hair mass behind the face (never leave a hollow face hole, and never lengthen short or bob hair).",
			"(3) The neck, isolated at its exact original position and size on a transparent background: the bare neck down below the collar line, and inpainted upwards behind the head as a continuous full-width column of neck skin behind the chin and jaw up to the height of the ears so head pitch and yaw never open a gap.",
			"(4) The arms, isolated at their exact original position and size on a transparent background: both arms whole from the shoulder sockets to the fingertips, with sleeves, hands, and wrist items, completed where hair or torso clothing covers them.",
			"(5) The base torso clothing without sleeves, isolated at its exact original position and size on a transparent background: the central chest and torso garment cut cleanly at the armholes, with any removable scarf, collar ribbon, or crossbody bag strap removed and smooth continuous fabric, buttons, and seams inpainted underneath.",
			"(6) The front torso overlay, isolated at its exact original position and size on a transparent background: any crossbody bag and strap, outer vest, harness, or belt worn over the base torso; if none exists, this layer is fully transparent.",
			"(7) The collar accessory, isolated at its exact original position and size on a transparent background: any scarf, collar bow, necktie, choker, or chest ribbon whole at its full natural drape; if none exists, this layer is fully transparent.",
			"(8) The head, isolated at its exact original position and size on a transparent background: the bald head and face with eyes, eyebrows, nose, mouth, and ears intact, without any hair and without the neck, skull completed smoothly where hair covered it.",
			"(9) The front hair, isolated at its exact original position and size on a transparent background: the forehead bangs, crown hair on top of the head, and every front or cheek-framing side lock hanging in front of the face, shoulders, or clothes down to its tips.",
			"(10) The hair and shoulder accessories, isolated at their exact original position and size on a transparent background: any hair clip, ribbon, headband, hat, or hanging earrings; if none exists, this layer is fully transparent.",
			"A strand of hair belongs to one hair layer along its whole length. Keep colors, line work, and shading exactly as in the drawing: visible parts are copied pixel for pixel without redrawing or restyling, and every inpainted region continues its neighbors seamlessly."
		].join("\n"),
		facePassPrompt: [
			`Image 1 is the isolated bald head layer of the character (without hair or neck), enlarged; Image 2 is the original drawing at the exact same framing for art-style reference only. Decompose Image 1 into 10 separate full-canvas registered layers for a 2.5D model, keeping every element at its EXACT original pixel coordinates and scale (do not re-center, enlarge, or crop any layer).${hint}`,
			"The rig stacks the layers from back to front so the eyes can blink and look around, the brows can move, and the mouth can speak: smoothly inpaint what each foreground feature covered so moving it never opens a gap.",
			"(1) The clean background with the head removed.",
			"(2) The empty face, isolated at its exact original position and size on a transparent background: the bald head and face as smooth bare skin, without eyes, eyebrows, nose, mouth, or ears — where those features were, inpaint smooth skin continuing the face skin tone, cheek blush, and cel-shading while keeping the crisp jaw, cheek, and chin outline.",
			"(3) The ears, isolated at their exact original position and size on a transparent background: both ears whole with outlines and inner folds, continued slightly where they join the head; if absent, fully transparent.",
			"(4) The eye whites, isolated at their exact original position and size on a transparent background: the white of each eye with its soft upper-lid shadow filling the eye opening out to the lash lines, inpainted cleanly underneath the irises.",
			"(5) The irises, isolated at their exact original position and size on a transparent background: each iris with its pupil, color gradient, and painted highlights, completed to a whole round disc where eyelids covered its top or bottom.",
			"(6) The lower lashes, isolated at their exact original position and size on a transparent background: each lower lash line with its lower lashes only.",
			"(7) The upper lashes, isolated at their exact original position and size on a transparent background: each upper lash arch with its outer wing tail and the eyelid crease above it, nothing else.",
			"(8) The eyebrows, isolated at their exact original position and size on a transparent background: both eyebrows whole.",
			"(9) The nose, isolated at its exact original position and size on a transparent background: the nose lines, shadow, and highlight.",
			"(10) The mouth, isolated at its exact original position and size on a transparent background: the lips line, lip color, and shading.",
			"Each part appears in exactly one layer. Keep color, line thickness, and cel-shading pixel-for-pixel faithful to Image 1."
		].join("\n")
	};
}
function detectInteractionsHeadBoxPixels25D(headLayer, fallbackRef) {
	const { width, height, rgba } = headLayer;
	let minX = width;
	let minY = height;
	let maxX = -1;
	let maxY = -1;
	let count = 0;
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (rgba[(y * width + x) * 4 + 3] > 40) {
		count++;
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	if (count >= 16 && maxX > minX && maxY > minY) {
		const hw = maxX - minX + 1;
		const hh = maxY - minY + 1;
		const side = Math.max(32, Math.round(Math.max(hw, hh) * 1.16));
		return [
			Math.round((minX + maxX + 1) * .5 - side * .5),
			Math.round((minY + maxY + 1) * .5 - side * .5),
			side
		];
	}
	const fbNorm = fallbackRef ? detectHeadCropBoxNorm25D(normalizeReferencePortrait25D(fallbackRef, 512)) : [
		.18,
		.04,
		.82,
		.56
	];
	const side = Math.max(32, Math.round(Math.max((fbNorm[2] - fbNorm[0]) * width, (fbNorm[3] - fbNorm[1]) * height)));
	const cx = (fbNorm[0] + fbNorm[2]) * .5 * width;
	const cy = (fbNorm[1] + fbNorm[3]) * .5 * height;
	return [
		Math.round(cx - side * .5),
		Math.round(cy - side * .5),
		side
	];
}
function cutSquareOnWhite25D(img, headBox, targetSide) {
	const [left, top, side] = headBox;
	const sq = new Uint8ClampedArray(side * side * 4);
	sq.fill(255);
	const x0 = Math.max(0, Math.min(img.width, left));
	const y0 = Math.max(0, Math.min(img.height, top));
	const x1 = Math.max(0, Math.min(img.width, left + side));
	const y1 = Math.max(0, Math.min(img.height, top + side));
	for (let y = y0; y < y1; y++) {
		const dy = y - top;
		for (let x = x0; x < x1; x++) {
			const dx = x - left;
			const si = (y * img.width + x) * 4;
			const di = (dy * side + dx) * 4;
			const a = img.rgba[si + 3] / 255;
			sq[di] = Math.round(img.rgba[si] * a + 255 * (1 - a));
			sq[di + 1] = Math.round(img.rgba[si + 1] * a + 255 * (1 - a));
			sq[di + 2] = Math.round(img.rgba[si + 2] * a + 255 * (1 - a));
			sq[di + 3] = 255;
		}
	}
	if (side === targetSide) return {
		width: side,
		height: side,
		rgba: sq
	};
	return {
		width: targetSide,
		height: targetSide,
		rgba: resampleRgbaBilinear25D(sq, side, side, targetSide, targetSide)
	};
}
/**
* Preserves 100% of the artist's visible painted neck & collarbones while extruding hidden skin extensions
* strictly behind `headMask` (up to ear height, erasing any top V-notch chin line) and behind `torsoMask`
* (down into the collar), guaranteeing zero neck gaps at extreme `+20 deg` pitch & `+-30 deg` yaw (Gate 05).
*/
function ensureNativeNeckSeamOverlap25D(neckFull, headMaskFull, torsoFull, canvasW, canvasH) {
	let hMinX = canvasW;
	let hMinY = canvasH;
	let hMaxX = -1;
	let hMaxY = -1;
	for (let y = 0; y < canvasH; y++) for (let x = 0; x < canvasW; x++) if (headMaskFull[(y * canvasW + x) * 4 + 3] >= 120) {
		if (x < hMinX) hMinX = x;
		if (y < hMinY) hMinY = y;
		if (x > hMaxX) hMaxX = x;
		if (y > hMaxY) hMaxY = y;
	}
	if (hMaxX <= hMinX || hMaxY <= hMinY) return neckFull;
	let nMinX = canvasW;
	let nMaxX = -1;
	let nMinY = canvasH;
	let nMaxY = -1;
	const rs = [];
	const gs = [];
	const bs = [];
	for (let y = 0; y < canvasH; y++) for (let x = 0; x < canvasW; x++) {
		const i4 = (y * canvasW + x) * 4;
		if (neckFull[i4 + 3] >= 120) {
			if (x < nMinX) nMinX = x;
			if (x > nMaxX) nMaxX = x;
			if (y < nMinY) nMinY = y;
			if (y > nMaxY) nMaxY = y;
		}
		if (y >= hMinY + Math.floor((hMaxY - hMinY) * .4) && y <= hMaxY && headMaskFull[i4 + 3] >= 190) {
			rs.push(headMaskFull[i4]);
			gs.push(headMaskFull[i4 + 1]);
			bs.push(headMaskFull[i4 + 2]);
		}
	}
	rs.sort((a, b) => a - b);
	gs.sort((a, b) => a - b);
	bs.sort((a, b) => a - b);
	const mid = rs.length >>> 1;
	const fallbackSkin = rs.length >= 8 ? [
		rs[mid],
		gs[mid],
		bs[mid]
	] : [
		244,
		212,
		194
	];
	const jawShadowSkin = mixRgb(fallbackSkin, [
		168,
		108,
		102
	], .3);
	const headMidX = Math.round((hMinX + hMaxX) * .5);
	const headW = hMaxX - hMinX + 1;
	const headH = hMaxY - hMinY + 1;
	const hasNeck = nMaxX > nMinX && nMaxY > nMinY;
	const colX0 = hasNeck ? Math.max(0, Math.min(nMinX, headMidX - Math.round(headW * .2))) : Math.max(0, headMidX - Math.round(headW * .2));
	const colX1 = hasNeck ? Math.min(canvasW - 1, Math.max(nMaxX, headMidX + Math.round(headW * .2))) : Math.min(canvasW - 1, headMidX + Math.round(headW * .2));
	let tTopY = canvasH;
	for (let y = hMaxY - Math.round(headH * .15); y < canvasH; y++) {
		if (y < 0) continue;
		let rowHits = 0;
		for (let x = colX0; x <= colX1; x++) if (torsoFull[(y * canvasW + x) * 4 + 3] >= 140) rowHits++;
		if (rowHits >= Math.max(4, Math.round((colX1 - colX0) * .25))) {
			tTopY = y;
			break;
		}
	}
	if (tTopY >= canvasH) tTopY = Math.min(canvasH - 1, hMaxY + Math.round(headH * .22));
	const wantTopY = Math.max(0, Math.round(hMinY + headH * .54));
	const wantBotY = Math.min(canvasH - 1, Math.max(hasNeck ? nMaxY : 0, tTopY + Math.round(headH * .24)));
	const out = new Uint8ClampedArray(neckFull);
	const skipOutlinePx = Math.max(3, Math.round(headH * .022));
	for (let x = colX0; x <= colX1; x++) {
		const sideAlpha = 1 - smoothstep(.84, 1, Math.abs(x - (colX0 + colX1) * .5) / Math.max(1, (colX1 - colX0) * .5));
		if (sideAlpha <= .01) continue;
		let colTop = -1;
		let colBot = -1;
		for (let y = wantTopY; y <= wantBotY; y++) if (neckFull[(y * canvasW + x) * 4 + 3] >= 150) {
			if (colTop < 0) colTop = y;
			colBot = y;
		}
		let topRgb = jawShadowSkin;
		let botRgb = fallbackSkin;
		if (colTop >= 0 && colBot >= colTop) {
			const syTop = Math.min(colBot, colTop + skipOutlinePx);
			const syBot = Math.max(colTop, colBot - skipOutlinePx);
			const iTop = (syTop * canvasW + x) * 4;
			const iBot = (syBot * canvasW + x) * 4;
			if (neckFull[iTop + 3] >= 140) topRgb = [
				neckFull[iTop],
				neckFull[iTop + 1],
				neckFull[iTop + 2]
			];
			if (neckFull[iBot + 3] >= 140) botRgb = [
				neckFull[iBot],
				neckFull[iBot + 1],
				neckFull[iBot + 2]
			];
			for (let y = colTop; y <= Math.min(colBot, colTop + skipOutlinePx); y++) {
				const idx = (y * canvasW + x) * 4;
				if (headMaskFull[idx + 3] >= 140) {
					out[idx] = topRgb[0];
					out[idx + 1] = topRgb[1];
					out[idx + 2] = topRgb[2];
					out[idx + 3] = 255;
				}
			}
		}
		const fillUpEnd = colTop >= 0 ? colTop : Math.min(wantBotY, hMaxY + Math.round(headH * .08));
		const stemHalfW = Math.max(4, Math.round(headW * .185));
		const upSideAlpha = 1 - smoothstep(.78, 1, Math.abs(x - headMidX) / stemHalfW);
		if (upSideAlpha > .01) for (let y = wantTopY; y <= fillUpEnd; y++) {
			const idx = (y * canvasW + x) * 4;
			if (headMaskFull[idx + 3] < 160 && hasNeck) continue;
			const topFade = smoothstep(wantTopY, wantTopY + Math.max(3, headH * .06), y);
			const targetA = Math.round(255 * Math.min(sideAlpha, upSideAlpha) * topFade);
			if (out[idx + 3] < targetA) {
				out[idx] = topRgb[0];
				out[idx + 1] = topRgb[1];
				out[idx + 2] = topRgb[2];
				out[idx + 3] = targetA;
			}
		}
		const fillDownStart = colBot >= 0 ? colBot : Math.max(wantTopY, hMaxY);
		for (let y = fillDownStart; y <= wantBotY; y++) {
			const idx = (y * canvasW + x) * 4;
			if (torsoFull[idx + 3] < 160 && hasNeck && y > colBot + 2) continue;
			const botFade = 1 - smoothstep(wantBotY - Math.max(3, headH * .06), wantBotY, y);
			const targetA = Math.round(255 * sideAlpha * botFade);
			if (out[idx + 3] < targetA) {
				out[idx] = botRgb[0];
				out[idx + 1] = botRgb[1];
				out[idx + 2] = botRgb[2];
				out[idx + 3] = targetA;
			}
		}
	}
	return out;
}
/**
* Deterministic zero-heuristic assembler combining 10 full-canvas Pass-1 body `RGBA PNG` layers and
* 10 zoomed `headBox` Pass-2 facial `RGBA PNG` layers into `0.0px`-registered `RawPortraitLayerRgba25D[]`
* (17 core layers + non-empty `'ears'` / `'nose'` + real-artist `nativeUpperLashes` & `nativeLowerLashes`).
*/
function assembleInteractionsLayers25D(options) {
	var _options$alphaFloor, _options$headBox, _eyeSclera$placementB, _eyeSclera$placementB2;
	if (options.bodyLayers.length < 10) throw new Error(`assembleInteractionsLayers25D: expected 10 body layers, received ${options.bodyLayers.length}`);
	if (options.faceLayers.length < 10) throw new Error(`assembleInteractionsLayers25D: expected 10 face layers, received ${options.faceLayers.length}`);
	const alphaFloor = Math.max(4, Math.min(96, Math.round((_options$alphaFloor = options.alphaFloor) !== null && _options$alphaFloor !== void 0 ? _options$alphaFloor : 20)));
	const canvasW = options.bodyLayers[0].width;
	const canvasH = options.bodyLayers[0].height;
	const faceW = options.faceLayers[0].width;
	const faceH = options.faceLayers[0].height;
	const cleanBody = options.bodyLayers.map((l, idx) => ({
		width: l.width,
		height: l.height,
		rgba: idx === 0 ? new Uint8ClampedArray(l.rgba) : zeroTransparentNoiseAlpha25D(l.width === canvasW && l.height === canvasH ? l.rgba : resampleRgbaBilinear25D(l.rgba, l.width, l.height, canvasW, canvasH), canvasW, canvasH, alphaFloor)
	}));
	const cleanFace = options.faceLayers.map((l, idx) => ({
		width: faceW,
		height: faceH,
		rgba: idx === 0 ? new Uint8ClampedArray(l.rgba) : zeroTransparentNoiseAlpha25D(l.width === faceW && l.height === faceH ? l.rgba : resampleRgbaBilinear25D(l.rgba, l.width, l.height, faceW, faceH), faceW, faceH, alphaFloor)
	}));
	const [hbLeft, hbTop, hbSide] = (_options$headBox = options.headBox) !== null && _options$headBox !== void 0 ? _options$headBox : detectInteractionsHeadBoxPixels25D(cleanBody[7]);
	const [fu0, fv0, fu1, fv1] = computeReferenceSquareFrameNorm25D(canvasW, canvasH);
	const fwNorm = fu1 - fu0;
	const fhNorm = fv1 - fv0;
	const mapBodyRectToNorm = (px0, py0, px1, py1) => [
		fu0 + px0 / canvasW * fwNorm,
		fv0 + py0 / canvasH * fhNorm,
		fu0 + px1 / canvasW * fwNorm,
		fv0 + py1 / canvasH * fhNorm
	];
	const mapFaceRectToNorm = (fx0, fy0, fx1, fy1) => mapBodyRectToNorm(hbLeft + fx0 / faceW * hbSide, hbTop + fy0 / faceH * hbSide, hbLeft + fx1 / faceW * hbSide, hbTop + fy1 / faceH * hbSide);
	const canonicalNormOf = (id) => {
		const [wx0, wy0, wx1, wy1] = CANONICAL_LAYER_WORLD_BOX_25D[id].box;
		return [
			(wx0 + 1) * .5,
			(1 - wy1) * .5,
			(wx1 + 1) * .5,
			(1 - wy0) * .5
		];
	};
	const cropTightNativeSprite = (rgba, w, h, mapRect, minPixels = 10) => {
		let minX = w;
		let minY = h;
		let maxX = -1;
		let maxY = -1;
		let count = 0;
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] >= alphaFloor) {
			count++;
			if (x < minX) minX = x;
			if (y < minY) minY = y;
			if (x > maxX) maxX = x;
			if (y > maxY) maxY = y;
		}
		if (count < minPixels || maxX < minX || maxY < minY) return {
			empty: true,
			width: 8,
			height: 8,
			rgba: /* @__PURE__ */ new Uint8ClampedArray(256)
		};
		const pad = 3;
		const tw = maxX - minX + 1;
		const th = maxY - minY + 1;
		const ow = tw + 6;
		const oh = th + 6;
		const out = new Uint8ClampedArray(ow * oh * 4);
		for (let y = 0; y < th; y++) {
			const srcOff = ((minY + y) * w + minX) * 4;
			out.set(rgba.subarray(srcOff, srcOff + tw * 4), ((y + pad) * ow + pad) * 4);
		}
		return {
			empty: false,
			width: ow,
			height: oh,
			rgba: out,
			placementBoxNorm: mapRect(minX - pad, minY - pad, maxX + 1 + pad, maxY + 1 + pad)
		};
	};
	const makeLayer = (id, rgba, w, h, mapRect, minPixels = 10) => {
		var _c$placementBoxNorm;
		const filtered = new Uint8ClampedArray(rgba);
		const maxComp = CANONICAL_LAYER_WORLD_BOX_25D[id].maxComponents;
		if (id === "mouth" || id === "nose" || id === "iris_left" || id === "iris_right" || id === "eye_sclera" || id === "eyebrows" || id === "ears" || id === "face_base") keepDominantForegroundComponents25D(filtered, w, h, maxComp, maxComp > 1 ? .06 : .04);
		const c = cropTightNativeSprite(filtered, w, h, mapRect, minPixels);
		const box = (_c$placementBoxNorm = c.placementBoxNorm) !== null && _c$placementBoxNorm !== void 0 ? _c$placementBoxNorm : canonicalNormOf(id);
		return {
			empty: c.empty,
			layer: {
				id,
				width: c.width,
				height: c.height,
				rgba: c.rgba,
				placementBoxNorm: box,
				inFrameBoxNorm: box,
				isNativeDecomposed: true
			}
		};
	};
	const armsRgba = cleanBody[3].rgba;
	const headCenterBodyX = Math.max(16, Math.min(canvasW - 16, Math.round(hbLeft + hbSide * .5)));
	const searchL = Math.max(1, Math.round(headCenterBodyX - canvasW * .12));
	const searchR = Math.min(canvasW - 1, Math.round(headCenterBodyX + canvasW * .12));
	let armSplitX = headCenterBodyX;
	let bestColAlpha = 1e400;
	for (let x = searchL; x <= searchR; x++) {
		let colSum = 0;
		for (let y = 0; y < canvasH; y += 2) colSum += armsRgba[(y * canvasW + x) * 4 + 3];
		const tieBias = Math.abs(x - headCenterBodyX) * .01;
		if (colSum + tieBias < bestColAlpha) {
			bestColAlpha = colSum + tieBias;
			armSplitX = x;
		}
	}
	const armLeftFull = new Uint8ClampedArray(canvasW * canvasH * 4);
	const armRightFull = new Uint8ClampedArray(canvasW * canvasH * 4);
	for (let y = 0; y < canvasH; y++) {
		const rowOff = y * canvasW * 4;
		const splitOff = rowOff + armSplitX * 4;
		armLeftFull.set(armsRgba.subarray(rowOff, splitOff), rowOff);
		armRightFull.set(armsRgba.subarray(splitOff, rowOff + canvasW * 4), splitOff);
	}
	const neckExtendedFull = ensureNativeNeckSeamOverlap25D(cleanBody[2].rgba, cleanBody[7].rgba, cleanBody[4].rgba, canvasW, canvasH);
	const faceSkinRgba = cleanFace[1].rgba;
	let fSkinMinX = faceW;
	let fSkinMaxX = -1;
	for (let y = 0; y < faceH; y += 2) for (let x = 0; x < faceW; x += 2) if (faceSkinRgba[(y * faceW + x) * 4 + 3] >= alphaFloor) {
		if (x < fSkinMinX) fSkinMinX = x;
		if (x > fSkinMaxX) fSkinMaxX = x;
	}
	const faceMidPx = fSkinMaxX > fSkinMinX ? Math.round((fSkinMinX + fSkinMaxX) * .5) : faceW >>> 1;
	const scleraFaceRgba = cleanFace[3].rgba;
	const scleraBgMask = new Uint8Array(faceW * faceH);
	let hasSclera = false;
	for (let i = 0; i < faceW * faceH; i++) if (scleraFaceRgba[i * 4 + 3] >= 36) {
		scleraBgMask[i] = 1;
		hasSclera = true;
	}
	const scleraDistSq = hasSclera ? compute2dEdtSq25D(scleraBgMask, faceW, faceH) : null;
	const maxIrisDist = Math.max(7, faceW * .016);
	const maxIrisDistSq = maxIrisDist * maxIrisDist;
	const irisesRgba = cleanFace[4].rgba;
	const irisLeftFace = new Uint8ClampedArray(faceW * faceH * 4);
	const irisRightFace = new Uint8ClampedArray(faceW * faceH * 4);
	for (let y = 0; y < faceH; y++) for (let x = 0; x < faceW; x++) {
		const i = y * faceW + x;
		const i4 = i * 4;
		let a = irisesRgba[i4 + 3];
		if (a < alphaFloor) continue;
		if (scleraDistSq) {
			const dSq = scleraDistSq[i];
			if (dSq > maxIrisDistSq) {
				const fade = 1 - smoothstep(maxIrisDist, maxIrisDist + 3.5, Math.sqrt(dSq));
				a = Math.round(a * fade);
				if (a < alphaFloor) continue;
			}
		}
		const dst = x < faceMidPx ? irisLeftFace : irisRightFace;
		dst[i4] = irisesRgba[i4];
		dst[i4 + 1] = irisesRgba[i4 + 1];
		dst[i4 + 2] = irisesRgba[i4 + 2];
		dst[i4 + 3] = a;
	}
	const lowerLashesCrop = cropTightNativeSprite(cleanFace[5].rgba, faceW, faceH, mapFaceRectToNorm, 6);
	const upperLashesCrop = cropTightNativeSprite(cleanFace[6].rgba, faceW, faceH, mapFaceRectToNorm, 6);
	const nativeLowerLashes = !lowerLashesCrop.empty && lowerLashesCrop.placementBoxNorm ? {
		width: lowerLashesCrop.width,
		height: lowerLashesCrop.height,
		rgba: lowerLashesCrop.rgba,
		placementBoxNorm: lowerLashesCrop.placementBoxNorm
	} : void 0;
	const nativeUpperLashes = !upperLashesCrop.empty && upperLashesCrop.placementBoxNorm ? {
		width: upperLashesCrop.width,
		height: upperLashesCrop.height,
		rgba: upperLashesCrop.rgba,
		placementBoxNorm: upperLashesCrop.placementBoxNorm
	} : void 0;
	let backHair = makeLayer("back_hair", cleanBody[1].rgba, canvasW, canvasH, mapBodyRectToNorm).layer;
	const cloakBack = makeLayer("cloak_back", /* @__PURE__ */ new Uint8ClampedArray(256), 8, 8, mapBodyRectToNorm).layer;
	const armLeft = makeLayer("arm_left", armLeftFull, canvasW, canvasH, mapBodyRectToNorm).layer;
	const armRight = makeLayer("arm_right", armRightFull, canvasW, canvasH, mapBodyRectToNorm).layer;
	const neck = makeLayer("neck", neckExtendedFull, canvasW, canvasH, mapBodyRectToNorm).layer;
	let torso = makeLayer("torso", cleanBody[4].rgba, canvasW, canvasH, mapBodyRectToNorm).layer;
	const outfitFront = makeLayer("outfit_front", cleanBody[5].rgba, canvasW, canvasH, mapBodyRectToNorm).layer;
	const collarRibbon = makeLayer("collar_ribbon", cleanBody[6].rgba, canvasW, canvasH, mapBodyRectToNorm).layer;
	const shoulderAcc = makeLayer("shoulder_accessories", cleanBody[9].rgba, canvasW, canvasH, mapBodyRectToNorm).layer;
	const frontHair = makeLayer("front_hair", cleanBody[8].rgba, canvasW, canvasH, mapBodyRectToNorm).layer;
	const earsRes = makeLayer("ears", cleanFace[2].rgba, faceW, faceH, mapFaceRectToNorm, 12);
	let faceBase = makeLayer("face_base", cleanFace[1].rgba, faceW, faceH, mapFaceRectToNorm).layer;
	const eyeSclera = makeLayer("eye_sclera", cleanFace[3].rgba, faceW, faceH, mapFaceRectToNorm, 8).layer;
	const irisLeft = makeLayer("iris_left", irisLeftFace, faceW, faceH, mapFaceRectToNorm, 6).layer;
	const irisRight = makeLayer("iris_right", irisRightFace, faceW, faceH, mapFaceRectToNorm, 6).layer;
	const mouth = makeLayer("mouth", cleanFace[9].rgba, faceW, faceH, mapFaceRectToNorm, 6).layer;
	const noseRes = makeLayer("nose", cleanFace[8].rgba, faceW, faceH, mapFaceRectToNorm, 6);
	const eyebrows = makeLayer("eyebrows", cleanFace[7].rgba, faceW, faceH, mapFaceRectToNorm, 6).layer;
	const activeArms = [armLeft, armRight].filter((a) => a.width > 8 && a.height > 8);
	if (torso.width > 8 && activeArms.length > 0) torso = carveRedundantTorsoSleeves25D(torso, activeArms);
	if (backHair.width > 8 && faceBase.placementBoxNorm) backHair = fillBackHairInteriorHollow25D(backHair, faceBase.placementBoxNorm);
	if (faceBase.width > 8) faceBase = trimFaceBaseCrownUnderHair25D(faceBase, frontHair.width > 8 ? frontHair : void 0, backHair.width > 8 ? backHair : void 0);
	const eyeCatchlight = {
		id: "eye_catchlight",
		width: 8,
		height: 8,
		rgba: /* @__PURE__ */ new Uint8ClampedArray(256),
		placementBoxNorm: (_eyeSclera$placementB = eyeSclera.placementBoxNorm) !== null && _eyeSclera$placementB !== void 0 ? _eyeSclera$placementB : canonicalNormOf("eye_catchlight"),
		inFrameBoxNorm: (_eyeSclera$placementB2 = eyeSclera.placementBoxNorm) !== null && _eyeSclera$placementB2 !== void 0 ? _eyeSclera$placementB2 : canonicalNormOf("eye_catchlight"),
		isNativeDecomposed: true,
		...nativeUpperLashes ? { nativeUpperLashes } : {},
		...nativeLowerLashes ? { nativeLowerLashes } : {}
	};
	const out = [
		backHair,
		cloakBack,
		armLeft,
		armRight,
		neck,
		torso,
		outfitFront,
		collarRibbon,
		shoulderAcc
	];
	if (!earsRes.empty) out.push(earsRes.layer);
	out.push(faceBase, eyeSclera, irisLeft, irisRight, eyeCatchlight, mouth);
	if (!noseRes.empty) out.push(noseRes.layer);
	out.push(eyebrows, frontHair);
	return out;
}
/**
* Creates a standard 2-request (`body-pass` + `head-pass`) multimodal image decomposition client.
* Defaults to the native Gemini `Interactions API` (`POST /v1beta/interactions`, `Api-Revision: 2026-05-20`,
* 10 `2K` registered body `RGBA PNG` layers + 10 `1K` zoomed face `RGBA PNG` layers, `0` pixel offset, `0` chroma key),
* while retaining full backwards-compatible support for `apiMode: 'generate-content'`.
*/
function createMultimodalPortraitDecomposer25D(config) {
	var _config$fetchImpl, _config$apiMode, _config$partialRedo, _config$partialRedo2, _config$decodeImageBy, _config$timeoutMs, _config$maxHttpRetrie, _config$uploadMaxSide, _config$faceResolutio, _config$nativeAlphaFl;
	const globalFetch = globalThis.fetch;
	const resolvedFetch = (_config$fetchImpl = config.fetchImpl) !== null && _config$fetchImpl !== void 0 ? _config$fetchImpl : globalFetch;
	if (!resolvedFetch) throw new Error("createMultimodalPortraitDecomposer25D: fetch implementation required");
	const fetchFn = resolvedFetch;
	const model = config.model || "gemini-nano-banana-3";
	const baseEndpoint = (config.endpoint || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
	const apiMode = (_config$apiMode = config.apiMode) !== null && _config$apiMode !== void 0 ? _config$apiMode : baseEndpoint.includes("openrouter") || baseEndpoint.includes(":generateContent") || Boolean(((_config$partialRedo = config.partialRedo) === null || _config$partialRedo === void 0 ? void 0 : _config$partialRedo.cachedBodySheetBytes) || ((_config$partialRedo2 = config.partialRedo) === null || _config$partialRedo2 === void 0 ? void 0 : _config$partialRedo2.cachedHeadSheetBytes)) ? "generate-content" : "interactions";
	const decodeImg = (_config$decodeImageBy = config.decodeImageBytes) !== null && _config$decodeImageBy !== void 0 ? _config$decodeImageBy : decodeImageRgbaAsync25D;
	const timeoutMs = Math.max(1e3, (_config$timeoutMs = config.timeoutMs) !== null && _config$timeoutMs !== void 0 ? _config$timeoutMs : apiMode === "interactions" ? 36e4 : 75e3);
	const maxHttpRetries = Math.max(0, (_config$maxHttpRetrie = config.maxHttpRetries) !== null && _config$maxHttpRetrie !== void 0 ? _config$maxHttpRetrie : apiMode === "interactions" ? 1 : 2);
	const uploadMaxSidePx = Math.max(64, (_config$uploadMaxSide = config.uploadMaxSidePx) !== null && _config$uploadMaxSide !== void 0 ? _config$uploadMaxSide : apiMode === "interactions" ? 1536 : 1024);
	const faceResolutionPx = Math.max(128, Math.min(2048, Math.round((_config$faceResolutio = config.faceResolutionPx) !== null && _config$faceResolutio !== void 0 ? _config$faceResolutio : 1024)));
	const nativeAlphaFloor = (_config$nativeAlphaFl = config.nativeAlphaFloor) !== null && _config$nativeAlphaFl !== void 0 ? _config$nativeAlphaFl : 20;
	async function fetchWithTimeoutAndRetry(passLabel, url, bodyStr, extraHeaders) {
		var _lastErr;
		let lastErr;
		const totalTries = maxHttpRetries + 1;
		const G = globalThis;
		const sleepMs = (ms) => new Promise((resolve) => {
			if (G.setTimeout) G.setTimeout(resolve, ms);
			else resolve();
		});
		for (let attempt = 0; attempt < totalTries; attempt++) {
			const controller = G.AbortController ? new G.AbortController() : null;
			let timerId;
			try {
				const racers = [fetchFn(url, {
					method: "POST",
					headers: {
						Accept: "application/json",
						"Content-Type": "application/json",
						"x-goog-api-key": config.apiKey,
						...extraHeaders
					},
					body: bodyStr,
					...controller ? { signal: controller.signal } : {}
				})];
				if (G.setTimeout) racers.push(new Promise((_, reject) => {
					timerId = G.setTimeout(() => {
						controller === null || controller === void 0 ? void 0 : controller.abort();
						reject(/* @__PURE__ */ new Error(`PortraitDecomposer25D ${passLabel} timed out after ${timeoutMs}ms`));
					}, timeoutMs);
				}));
				const resp = await Promise.race(racers);
				if (timerId !== void 0 && G.clearTimeout) G.clearTimeout(timerId);
				if (!resp.ok && (resp.status === 429 || resp.status >= 500) && attempt + 1 < totalTries) {
					var _config$onProgress;
					(_config$onProgress = config.onProgress) === null || _config$onProgress === void 0 ? void 0 : _config$onProgress.call(config, `${passLabel} HTTP ${resp.status}; retrying (${attempt + 2}/${totalTries})...`);
					await sleepMs(400 * (attempt + 1));
					continue;
				}
				return resp;
			} catch (err) {
				if (timerId !== void 0 && G.clearTimeout) G.clearTimeout(timerId);
				lastErr = err;
				if (attempt + 1 < totalTries) {
					var _config$onProgress2;
					const msg = err instanceof Error ? err.message : String(err);
					(_config$onProgress2 = config.onProgress) === null || _config$onProgress2 === void 0 ? void 0 : _config$onProgress2.call(config, `${passLabel} interrupted (${msg}); retrying (${attempt + 2}/${totalTries})...`);
					await sleepMs(400 * (attempt + 1));
					continue;
				}
			}
		}
		throw lastErr instanceof Error ? lastErr : new Error(String((_lastErr = lastErr) !== null && _lastErr !== void 0 ? _lastErr : "PortraitDecomposer25D request failed"));
	}
	async function runSinglePass(passId, stepPrefix, prompt, expectedIds, grid, refImg, placementBoxNorm, fallbackById) {
		var _config$onProgress3, _payload$candidates, _cand$content$parts, _cand$content, _config$onProgress4;
		const parts = [{ text: prompt }];
		let uploadKb = 0;
		if (refImg) {
			const jpgBytes = encodeJpegRgba25D(refImg.width, refImg.height, refImg.rgba, {
				quality: 88,
				subsample420: true
			});
			uploadKb = Math.max(1, Math.round(jpgBytes.byteLength / 1024));
			parts.push({ inlineData: {
				mimeType: "image/jpeg",
				data: encodeBase64Bytes(jpgBytes)
			} });
		}
		(_config$onProgress3 = config.onProgress) === null || _config$onProgress3 === void 0 ? void 0 : _config$onProgress3.call(config, `${stepPrefix} decomposing ${expectedIds.length} ${passId} layers via ${model}${refImg ? ` (${refImg.width}x${refImg.height} jpeg, ${uploadKb} KB)` : ""}...`);
		const t0 = Date.now();
		const url = `${baseEndpoint}/models/${encodeURIComponent(model)}:generateContent`;
		const bodyStr = JSON.stringify({
			contents: [{
				role: "user",
				parts
			}],
			generationConfig: {
				responseModalities: ["IMAGE", "TEXT"],
				imageConfig: {
					aspectRatio: "1:1",
					imageSize: "2K"
				}
			}
		});
		let resp = await fetchWithTimeoutAndRetry(`${passId}-pass`, url, bodyStr);
		if (!resp.ok && resp.status === 400) {
			const fallbackBody = JSON.stringify({
				contents: [{
					role: "user",
					parts
				}],
				generationConfig: { responseModalities: ["IMAGE", "TEXT"] }
			});
			resp = await fetchWithTimeoutAndRetry(`${passId}-pass`, url, fallbackBody);
		}
		if (!resp.ok) {
			let detail = "";
			if (typeof resp.text === "function") try {
				detail = (await resp.text()).slice(0, 320);
			} catch {}
			else try {
				detail = JSON.stringify(await resp.json()).slice(0, 320);
			} catch {}
			throw new Error(`PortraitDecomposer25D HTTP ${resp.status}${detail ? `: ${detail}` : ""}`);
		}
		const payload = await resp.json();
		const allImages = [];
		if (Array.isArray(payload.layers)) {
			for (const item of payload.layers) if (typeof item.data === "string" && item.data.length > 0) allImages.push({
				hintId: item.id,
				b64: item.data,
				mimeType: "image/png",
				isThought: false
			});
		}
		let lastNamedHint;
		for (const cand of (_payload$candidates = payload.candidates) !== null && _payload$candidates !== void 0 ? _payload$candidates : []) for (const part of (_cand$content$parts = (_cand$content = cand.content) === null || _cand$content === void 0 ? void 0 : _cand$content.parts) !== null && _cand$content$parts !== void 0 ? _cand$content$parts : []) {
			var _part$inlineData;
			const isThought = Boolean(part.thought);
			if (typeof part.text === "string" && !isThought) {
				for (const id of expectedIds) if (part.text.includes(id)) lastNamedHint = id;
			}
			if ((_part$inlineData = part.inlineData) === null || _part$inlineData === void 0 ? void 0 : _part$inlineData.data) {
				allImages.push({
					hintId: lastNamedHint,
					b64: part.inlineData.data,
					mimeType: part.inlineData.mimeType || "image/jpeg",
					isThought
				});
				if (!isThought) lastNamedHint = void 0;
			}
		}
		const nonThought = allImages.filter((x) => !x.isThought);
		const imageB64List = nonThought.length > 0 ? nonThought : allImages;
		if (imageB64List.length === 0) throw new Error(`PortraitDecomposer25D (${model}): response contained 0 inlineData images`);
		const elapsedSec = ((Date.now() - t0) / 1e3).toFixed(1);
		(_config$onProgress4 = config.onProgress) === null || _config$onProgress4 === void 0 ? void 0 : _config$onProgress4.call(config, `${stepPrefix} ${passId} pass received in ${elapsedSec}s`);
		const extractedIds = /* @__PURE__ */ new Set();
		if (imageB64List.length < expectedIds.length) {
			var _config$onRawSheet;
			const chosen = imageB64List[imageB64List.length - 1];
			const sheetBytes = decodeBase64Bytes(chosen.b64);
			await ((_config$onRawSheet = config.onRawSheet) === null || _config$onRawSheet === void 0 ? void 0 : _config$onRawSheet.call(config, passId, sheetBytes, chosen.mimeType));
			const sheetDecoded = await decodeImg(sheetBytes);
			return {
				layers: expectedIds.map((id, idx) => {
					const sliced = sliceCompositeSheetLayer25D(sheetDecoded, id, idx, grid[0], grid[1], fallbackById.get(id), config.chromaOptions, placementBoxNorm);
					if (sliced.extracted) extractedIds.add(id);
					return sliced.layer;
				}),
				extractedIds,
				fromCompositeSheet: true
			};
		}
		const layers = [];
		for (let i = 0; i < expectedIds.length; i++) {
			var _imageB64List$find;
			const id = expectedIds[i];
			const matched = (_imageB64List$find = imageB64List.find((x) => x.hintId === id)) !== null && _imageB64List$find !== void 0 ? _imageB64List$find : imageB64List[i];
			const decoded = await decodeImg(decodeBase64Bytes(matched.b64));
			const keyed = extractChromaKeyAlpha25D(decoded.rgba, decoded.width, decoded.height, config.chromaOptions);
			layers.push({
				id,
				width: decoded.width,
				height: decoded.height,
				rgba: keyed.rgba,
				placementBoxNorm
			});
		}
		return {
			layers,
			extractedIds,
			fromCompositeSheet: false
		};
	}
	async function sliceCachedSheet(passId, sheetBytes, expectedIds, grid, placementBoxNorm, fallbackById) {
		var _config$onProgress5;
		(_config$onProgress5 = config.onProgress) === null || _config$onProgress5 === void 0 ? void 0 : _config$onProgress5.call(config, `reusing cached ${passId}-pass sheet (${Math.round(sheetBytes.byteLength / 1024)} KB, 0 API calls)`);
		const sheetDecoded = await decodeImg(sheetBytes);
		const extractedIds = /* @__PURE__ */ new Set();
		return {
			layers: expectedIds.map((id, idx) => {
				const sliced = sliceCompositeSheetLayer25D(sheetDecoded, id, idx, grid[0], grid[1], fallbackById.get(id), config.chromaOptions, placementBoxNorm);
				if (sliced.extracted) extractedIds.add(id);
				return sliced.layer;
			}),
			extractedIds,
			fromCompositeSheet: true
		};
	}
	async function runInteractionsPass(passId, stepPrefix, pictures, prompt, frame) {
		var _config$onProgress6, _payload$steps, _config$onProgress7;
		const inputItems = [];
		let totalUploadBytes = 0;
		for (const pic of pictures) {
			const paged = frameImageOnWhitePage25D(pic, frame);
			const pngBytes = encodePngRgba(paged.width, paged.height, paged.rgba);
			totalUploadBytes += pngBytes.byteLength;
			inputItems.push({
				type: "image",
				mime_type: "image/png",
				data: encodeBase64Bytes(pngBytes)
			});
		}
		inputItems.push({
			type: "text",
			text: prompt
		});
		const uploadKb = Math.max(1, Math.round(totalUploadBytes / 1024));
		(_config$onProgress6 = config.onProgress) === null || _config$onProgress6 === void 0 ? void 0 : _config$onProgress6.call(config, `${stepPrefix} decomposing 10 full-canvas transparent RGBA ${passId} layers via ${model} Interactions API (${frame.aspectRatio} ${frame.imageSize}, ${uploadKb} KB upload)...`);
		const t0 = Date.now();
		const url = `${baseEndpoint}/interactions`;
		const bodyStr = JSON.stringify({
			model,
			input: inputItems,
			response_format: {
				type: "image",
				aspect_ratio: frame.aspectRatio,
				mime_type: "image/png",
				image_size: frame.imageSize
			},
			generation_config: { thinking_level: "high" }
		});
		const resp = await fetchWithTimeoutAndRetry(`${passId}-interactions`, url, bodyStr, { "Api-Revision": GEMINI_INTERACTIONS_API_REVISION_25D });
		if (!resp.ok) {
			let detail = "";
			if (typeof resp.text === "function") try {
				detail = (await resp.text()).slice(0, 320);
			} catch {}
			else try {
				detail = JSON.stringify(await resp.json()).slice(0, 320);
			} catch {}
			throw new Error(`PortraitDecomposer25D Interactions HTTP ${resp.status}${detail ? `: ${detail}` : ""}`);
		}
		const payload = await resp.json();
		const b64Images = [];
		for (const step of (_payload$steps = payload.steps) !== null && _payload$steps !== void 0 ? _payload$steps : []) {
			var _step$content;
			if (step.type !== "model_output") continue;
			for (const item of (_step$content = step.content) !== null && _step$content !== void 0 ? _step$content : []) if (item.type === "image" && typeof item.data === "string" && item.data.length > 0) b64Images.push(item.data);
		}
		if (b64Images.length < 10) throw new Error(`PortraitDecomposer25D (${model} Interactions API): expected 10 registered ${passId} layers, received ${b64Images.length}${payload.status ? ` (status=${payload.status})` : ""}`);
		const pngBytesList = [];
		const decodedLayers = [];
		for (let i = 0; i < 10; i++) {
			const rawBytes = decodeBase64Bytes(b64Images[i]);
			const rawImg = await decodeImg(rawBytes);
			const cropped = cropReturnedLayerFromPage25D(rawImg, frame);
			decodedLayers.push(cropped);
			pngBytesList.push(cropped.width === rawImg.width && cropped.height === rawImg.height ? rawBytes : encodePngRgba(cropped.width, cropped.height, cropped.rgba));
		}
		const elapsedSec = ((Date.now() - t0) / 1e3).toFixed(1);
		(_config$onProgress7 = config.onProgress) === null || _config$onProgress7 === void 0 ? void 0 : _config$onProgress7.call(config, `${stepPrefix} received 10 native transparent ${passId} PNG layers (${decodedLayers[0].width}x${decodedLayers[0].height}) in ${elapsedSec}s`);
		return {
			pngBytesList,
			decodedLayers
		};
	}
	return { async decomposeDualScale(input) {
		var _config$partialRedo7, _config$partialRedo8, _config$partialRedo9, _input$prompts$bodyGr, _input$prompts$bodyGr2, _input$prompts$headGr, _input$prompts$headGr2;
		if (apiMode === "interactions") {
			var _input$referenceRgba, _config$partialRedo3, _config$partialRedo4, _config$partialRedo5, _config$partialRedo6, _config$onProgress10;
			const refImg = (_input$referenceRgba = input.referenceRgba) !== null && _input$referenceRgba !== void 0 ? _input$referenceRgba : (() => {
				return renderPortraitPoseRgba25D(packPortraitBundle25D(createProceduralPortraitLayers25D({ resolutionPx: 512 }), { name: "ReferenceFallback" }), {}, {
					width: 512,
					height: 512,
					backgroundRgba: [
						255,
						255,
						255,
						255
					]
				});
			})();
			const maxSide = Math.max(refImg.width, refImg.height);
			const downScale = maxSide > uploadMaxSidePx ? uploadMaxSidePx / maxSide : 1;
			const sendW = Math.max(1, Math.round(refImg.width * downScale));
			const sendH = Math.max(1, Math.round(refImg.height * downScale));
			const sendRef = sendW === refImg.width && sendH === refImg.height ? refImg : {
				width: sendW,
				height: sendH,
				rgba: resampleRgbaBilinear25D(refImg.rgba, refImg.width, refImg.height, sendW, sendH)
			};
			const hintMatch = input.prompts.bodyPassPrompt.match(/Character notes:\s*(.+?)\.\n/);
			const interPrompts = buildInteractionsDecompositionPrompts25D({ characterHint: hintMatch ? hintMatch[1] : void 0 });
			const onlyPass = (_config$partialRedo3 = config.partialRedo) === null || _config$partialRedo3 === void 0 ? void 0 : _config$partialRedo3.onlyPass;
			const cachedBodyPngs = (_config$partialRedo4 = config.partialRedo) === null || _config$partialRedo4 === void 0 ? void 0 : _config$partialRedo4.cachedBodyInteractionsPngs;
			const cachedFacePngs = (_config$partialRedo5 = config.partialRedo) === null || _config$partialRedo5 === void 0 ? void 0 : _config$partialRedo5.cachedFaceInteractionsPngs;
			let bodyLayersDecoded;
			if (onlyPass === "head" && cachedBodyPngs && cachedBodyPngs.length >= 10) {
				var _config$onProgress8;
				(_config$onProgress8 = config.onProgress) === null || _config$onProgress8 === void 0 ? void 0 : _config$onProgress8.call(config, `[1/3] reusing 10 cached native body PNG layers (0 API calls)...`);
				bodyLayersDecoded = await Promise.all(cachedBodyPngs.slice(0, 10).map((b) => decodeImg(b)));
			} else {
				var _config$onRawInteract;
				const bodyFrame = chooseInteractionsFrame25D(sendRef.width, sendRef.height, "2K");
				const bodyRes = await runInteractionsPass("body", "[1/3]", [sendRef], interPrompts.bodyPassPrompt, bodyFrame);
				bodyLayersDecoded = bodyRes.decodedLayers;
				const headBoxForCache = detectInteractionsHeadBoxPixels25D(bodyLayersDecoded[7], sendRef);
				await ((_config$onRawInteract = config.onRawInteractionsLayers) === null || _config$onRawInteract === void 0 ? void 0 : _config$onRawInteract.call(config, "body", bodyRes.pngBytesList, {
					headBox: headBoxForCache,
					canvasSize: [bodyLayersDecoded[0].width, bodyLayersDecoded[0].height]
				}));
			}
			const canvasW = bodyLayersDecoded[0].width;
			const canvasH = bodyLayersDecoded[0].height;
			const headBox = onlyPass === "body" && ((_config$partialRedo6 = config.partialRedo) === null || _config$partialRedo6 === void 0 ? void 0 : _config$partialRedo6.cachedInteractionsHeadBox) ? config.partialRedo.cachedInteractionsHeadBox : detectInteractionsHeadBoxPixels25D(bodyLayersDecoded[7], sendRef);
			let faceLayersDecoded;
			if (onlyPass === "body" && cachedFacePngs && cachedFacePngs.length >= 10) {
				var _config$onProgress9;
				(_config$onProgress9 = config.onProgress) === null || _config$onProgress9 === void 0 ? void 0 : _config$onProgress9.call(config, `[2/3] reusing 10 cached native face PNG layers (0 API calls)...`);
				faceLayersDecoded = await Promise.all(cachedFacePngs.slice(0, 10).map((b) => decodeImg(b)));
			} else {
				var _config$onRawInteract2;
				const refAtBodyCanvas = sendRef.width === canvasW && sendRef.height === canvasH ? sendRef : {
					width: canvasW,
					height: canvasH,
					rgba: resampleRgbaBilinear25D(sendRef.rgba, sendRef.width, sendRef.height, canvasW, canvasH)
				};
				const headCropImg = cutSquareOnWhite25D(bodyLayersDecoded[7], headBox, faceResolutionPx);
				const refCropImg = cutSquareOnWhite25D(refAtBodyCanvas, headBox, faceResolutionPx);
				const faceFrame = chooseInteractionsFrame25D(faceResolutionPx, faceResolutionPx, "1K");
				const faceRes = await runInteractionsPass("head", "[2/3]", [headCropImg, refCropImg], interPrompts.facePassPrompt, faceFrame);
				faceLayersDecoded = faceRes.decodedLayers;
				await ((_config$onRawInteract2 = config.onRawInteractionsLayers) === null || _config$onRawInteract2 === void 0 ? void 0 : _config$onRawInteract2.call(config, "head", faceRes.pngBytesList, {
					headBox,
					canvasSize: [canvasW, canvasH]
				}));
			}
			(_config$onProgress10 = config.onProgress) === null || _config$onProgress10 === void 0 ? void 0 : _config$onProgress10.call(config, "[3/3] assembling 0-pixel-offset native RGBA layers, measuring real eye/lash apertures & running 13 QA gates...");
			return assembleInteractionsLayers25D({
				bodyLayers: bodyLayersDecoded,
				faceLayers: faceLayersDecoded,
				headBox,
				alphaFloor: nativeAlphaFloor
			});
		}
		const normRef = input.referenceRgba ? normalizeReferencePortrait25D(input.referenceRgba, uploadMaxSidePx) : void 0;
		const fallbackLayers = createProceduralPortraitLayers25D({
			resolutionPx: 384,
			...sampleReferencePalette25D(normRef)
		});
		const fallbackById = /* @__PURE__ */ new Map();
		for (const fl of fallbackLayers) fallbackById.set(fl.id, fl);
		const headCrop = normRef !== void 0 ? cropRgbaSubrect(normRef.rgba, normRef.width, normRef.height, input.prompts.headCropBoxNorm) : void 0;
		const onlyPass = (_config$partialRedo7 = config.partialRedo) === null || _config$partialRedo7 === void 0 ? void 0 : _config$partialRedo7.onlyPass;
		const cachedBody = (_config$partialRedo8 = config.partialRedo) === null || _config$partialRedo8 === void 0 ? void 0 : _config$partialRedo8.cachedBodySheetBytes;
		const cachedHead = (_config$partialRedo9 = config.partialRedo) === null || _config$partialRedo9 === void 0 ? void 0 : _config$partialRedo9.cachedHeadSheetBytes;
		const bodyRes = onlyPass === "head" && cachedBody ? await sliceCachedSheet("body", cachedBody, input.prompts.bodyLayers, (_input$prompts$bodyGr = input.prompts.bodyGrid) !== null && _input$prompts$bodyGr !== void 0 ? _input$prompts$bodyGr : [3, 3], [
			0,
			0,
			1,
			1
		], fallbackById) : await runSinglePass("body", "[1/3]", input.prompts.bodyPassPrompt, input.prompts.bodyLayers, (_input$prompts$bodyGr2 = input.prompts.bodyGrid) !== null && _input$prompts$bodyGr2 !== void 0 ? _input$prompts$bodyGr2 : [3, 3], normRef, [
			0,
			0,
			1,
			1
		], fallbackById);
		const headRes = onlyPass === "body" && cachedHead ? await sliceCachedSheet("head", cachedHead, input.prompts.headLayers, (_input$prompts$headGr = input.prompts.headGrid) !== null && _input$prompts$headGr !== void 0 ? _input$prompts$headGr : [4, 2], input.prompts.headCropBoxNorm, fallbackById) : await runSinglePass("head", "[2/3]", input.prompts.headPassPrompt, input.prompts.headLayers, (_input$prompts$headGr2 = input.prompts.headGrid) !== null && _input$prompts$headGr2 !== void 0 ? _input$prompts$headGr2 : [4, 2], headCrop, input.prompts.headCropBoxNorm, fallbackById);
		const allExtracted = /* @__PURE__ */ new Set([...bodyRes.extractedIds, ...headRes.extractedIds]);
		const combined = [...bodyRes.layers, ...headRes.layers];
		if (normRef && (bodyRes.fromCompositeSheet || headRes.fromCompositeSheet)) {
			var _config$onProgress11;
			(_config$onProgress11 = config.onProgress) === null || _config$onProgress11 === void 0 ? void 0 : _config$onProgress11.call(config, "[3/3] registering 17 layers to reference portrait, meshing & running 13 QA gates...");
			return registerExtractedLayersToReference25D(combined, normRef, allExtracted);
		}
		return combined;
	} };
}
function clamp01(v) {
	return v < 0 ? 0 : v > 1 ? 1 : v;
}
function smoothstep(edge0, edge1, x) {
	const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-6));
	return t * t * (3 - 2 * t);
}
function sdEllipseApprox(px, py, cx, cy, rx, ry) {
	const dx = (px - cx) / Math.max(1e-5, rx);
	const dy = (py - cy) / Math.max(1e-5, ry);
	return (Math.hypot(dx, dy) - 1) * Math.min(rx, ry);
}
function sdCapsule(px, py, ax, ay, bx, by, r) {
	const pax = px - ax;
	const pay = py - ay;
	const bax = bx - ax;
	const bay = by - ay;
	const h = clamp01((pax * bax + pay * bay) / Math.max(1e-6, bax * bax + bay * bay));
	return Math.hypot(pax - bax * h, pay - bay * h) - r;
}
function paintSdfLayer(size, evalSdfAndColor) {
	const rgba = new Uint8ClampedArray(size * size * 4);
	const pxNorm = 2 / size;
	const aa = pxNorm * 1.15;
	const outlineWidth = pxNorm * 1.65;
	for (let y = 0; y < size; y++) {
		const ny = 1 - (y + .5) / size * 2;
		for (let x = 0; x < size; x++) {
			const sample = evalSdfAndColor((x + .5) / size * 2 - 1, ny);
			if (!sample) continue;
			const { dist, rgb, outlineRgb } = sample;
			if (dist > aa) continue;
			const alpha = 1 - smoothstep(-aa, aa, dist);
			if (alpha <= .004) continue;
			let finalRgb = rgb;
			if (outlineRgb && dist > -outlineWidth) {
				const edgeMix = smoothstep(-outlineWidth - aa, -aa * .4, dist);
				finalRgb = mixRgb(rgb, outlineRgb, edgeMix * .85);
			}
			const idx = (y * size + x) * 4;
			rgba[idx] = finalRgb[0];
			rgba[idx + 1] = finalRgb[1];
			rgba[idx + 2] = finalRgb[2];
			rgba[idx + 3] = Math.round(alpha * 255);
		}
	}
	return rgba;
}
/**
* Generates all 17 clean, cel-shaded stylized anime/illustration layers offline in pure TypeScript
* (`0` network calls, `0` external assets) — ideal for instant `craft rig-25d`, unit tests & live demos.
*/
function createProceduralPortraitLayers25D(options = {}) {
	var _options$preset, _options$resolutionPx, _options$skinColor, _options$hairColor, _options$eyeColor, _options$outfitColor, _options$accentColor, _options$cloakColor;
	const preset = PORTRAIT_PRESETS_25D[(_options$preset = options.preset) !== null && _options$preset !== void 0 ? _options$preset : "scholar-mage"];
	const size = Math.max(128, Math.min(1024, Math.round((_options$resolutionPx = options.resolutionPx) !== null && _options$resolutionPx !== void 0 ? _options$resolutionPx : 384)));
	const skinBase = parseHexRgb((_options$skinColor = options.skinColor) !== null && _options$skinColor !== void 0 ? _options$skinColor : preset.skinColor);
	const skinShade = mixRgb(skinBase, [
		215,
		138,
		126
	], .28);
	const skinLine = mixRgb(skinBase, [
		92,
		48,
		46
	], .72);
	const hairBase = parseHexRgb((_options$hairColor = options.hairColor) !== null && _options$hairColor !== void 0 ? _options$hairColor : preset.hairColor);
	const hairLight = mixRgb(hairBase, [
		255,
		255,
		255
	], .36);
	const hairShade = mixRgb(hairBase, [
		38,
		28,
		68
	], .42);
	const hairLine = mixRgb(hairBase, [
		24,
		18,
		42
	], .78);
	const eyeBase = parseHexRgb((_options$eyeColor = options.eyeColor) !== null && _options$eyeColor !== void 0 ? _options$eyeColor : preset.eyeColor);
	const eyeDeep = mixRgb(eyeBase, [
		16,
		12,
		38
	], .58);
	const eyeGlow = mixRgb(eyeBase, [
		255,
		255,
		255
	], .48);
	const outfitBase = parseHexRgb((_options$outfitColor = options.outfitColor) !== null && _options$outfitColor !== void 0 ? _options$outfitColor : preset.outfitColor);
	const outfitLight = mixRgb(outfitBase, [
		255,
		255,
		255
	], .18);
	const outfitLine = mixRgb(outfitBase, [
		10,
		12,
		22
	], .75);
	const accentBase = parseHexRgb((_options$accentColor = options.accentColor) !== null && _options$accentColor !== void 0 ? _options$accentColor : preset.accentColor);
	const accentShade = mixRgb(accentBase, [
		96,
		42,
		14
	], .42);
	const cloakBase = parseHexRgb((_options$cloakColor = options.cloakColor) !== null && _options$cloakColor !== void 0 ? _options$cloakColor : preset.cloakColor);
	const cloakShade = mixRgb(cloakBase, [
		12,
		10,
		28
	], .48);
	const headCy = .28;
	const eyeY = .27;
	const eyeSep = .135;
	const builders = {
		back_hair: () => paintSdfLayer(size, (nx, ny) => {
			if (ny < -.78 || ny > .78 || Math.abs(nx) > .62) return null;
			const sway = Math.sin(ny * 5.2) * .02 * (.4 - ny);
			const widthAtY = .39 + clamp01((.45 - ny) * .42) * .18;
			const dist = sdEllipseApprox(nx - sway, ny - .04, 0, 0, widthAtY, .68) + Math.cos(nx * 22) * .025 * smoothstep(-.15, -.62, ny);
			const tShade = clamp01((.35 - ny) * .9 + Math.abs(nx) * .5);
			return {
				dist,
				rgb: mixRgb(hairBase, hairShade, tShade),
				outlineRgb: hairLine
			};
		}),
		cloak_back: () => paintSdfLayer(size, (nx, ny) => {
			if (ny > -.04 || ny < -.98 || Math.abs(nx) > .72) return null;
			const spread = .38 + (-.06 - ny) * .34;
			return {
				dist: Math.max(Math.abs(nx) - spread, Math.max(ny - -.08, -.95 - ny)),
				rgb: mixRgb(cloakBase, cloakShade, clamp01((-.1 - ny) * .85)),
				outlineRgb: outfitLine
			};
		}),
		arm_left: () => paintSdfLayer(size, (nx, ny) => {
			if (nx > -.14 || nx < -.66 || ny > -.06 || ny < -.94) return null;
			return {
				dist: sdCapsule(nx, ny, -.27, -.18, -.44, -.84, .105),
				rgb: mixRgb(outfitLight, outfitBase, clamp01((-.2 - ny) * 1.1)),
				outlineRgb: outfitLine
			};
		}),
		arm_right: () => paintSdfLayer(size, (nx, ny) => {
			if (nx < .14 || nx > .66 || ny > -.06 || ny < -.94) return null;
			return {
				dist: sdCapsule(nx, ny, .27, -.18, .44, -.84, .105),
				rgb: mixRgb(outfitLight, outfitBase, clamp01((-.2 - ny) * 1.1)),
				outlineRgb: outfitLine
			};
		}),
		neck: () => paintSdfLayer(size, (nx, ny) => {
			if (Math.abs(nx) > .18 || ny > .2 || ny < -.28) return null;
			const d = sdCapsule(nx, ny, 0, .14, 0, -.2, .088);
			const chinShadow = smoothstep(-.04, .11, ny);
			return {
				dist: d,
				rgb: mixRgb(skinBase, skinShade, .35 + chinShadow * .5),
				outlineRgb: skinLine
			};
		}),
		torso: () => paintSdfLayer(size, (nx, ny) => {
			if (ny > -.06 || ny < -.96 || Math.abs(nx) > .46) return null;
			const halfW = .27 + smoothstep(-.12, -.35, ny) * .07;
			const dBox = Math.max(Math.abs(nx) - halfW, Math.max(ny - -.12, -.94 - ny));
			const dShoulder = sdEllipseApprox(nx, ny, 0, -.2, .33, .13);
			return {
				dist: Math.min(dBox, dShoulder),
				rgb: mixRgb(outfitLight, outfitBase, clamp01(Math.abs(nx) * 1.4)),
				outlineRgb: outfitLine
			};
		}),
		outfit_front: () => paintSdfLayer(size, (nx, ny) => {
			if (ny > -.1 || ny < -.94 || Math.abs(nx) > .32) return null;
			return {
				dist: Math.max(Math.abs(nx) - (.16 + (-.12 - ny) * .12), Math.max(ny - -.15, -.92 - ny)),
				rgb: Math.abs(Math.abs(nx) - .13) < .022 ? accentBase : mixRgb(outfitBase, [
					255,
					255,
					255
				], .08),
				outlineRgb: outfitLine
			};
		}),
		collar_ribbon: () => paintSdfLayer(size, (nx, ny) => {
			if (ny > -.06 || ny < -.46 || Math.abs(nx) > .24) return null;
			const dKnot = sdEllipseApprox(nx, ny, 0, -.17, .048, .042);
			const dWingL = sdCapsule(nx, ny, -.03, -.17, -.14, -.22, .038);
			const dWingR = sdCapsule(nx, ny, .03, -.17, .14, -.22, .038);
			const dTailL = sdCapsule(nx, ny, -.02, -.19, -.08, -.38, .028);
			const dTailR = sdCapsule(nx, ny, .02, -.19, .08, -.38, .028);
			return {
				dist: Math.min(dKnot, dWingL, dWingR, dTailL, dTailR),
				rgb: mixRgb(accentBase, accentShade, clamp01((-.17 - ny) * 2.2)),
				outlineRgb: hairLine
			};
		}),
		shoulder_accessories: () => paintSdfLayer(size, (nx, ny) => {
			if (ny > .24 || ny < -.08 || Math.abs(nx) < .2 || Math.abs(nx) > .42) return null;
			const sx = Math.abs(nx);
			return {
				dist: Math.min(sdCapsule(sx, ny, .295, .18, .305, .02, .022), sdEllipseApprox(sx, ny, .305, 0, .032, .042)),
				rgb: mixRgb(accentBase, [
					255,
					250,
					220
				], .35),
				outlineRgb: accentShade
			};
		}),
		ears: () => paintSdfLayer(size, (nx, ny) => {
			if (Math.abs(nx) < .2 || Math.abs(nx) > .36 || Math.abs(ny - .26) > .12) return null;
			return {
				dist: sdEllipseApprox(Math.abs(nx), ny, .275, .26, .042, .065),
				rgb: mixRgb(skinBase, skinShade, .35),
				outlineRgb: skinLine
			};
		}),
		nose: () => paintSdfLayer(size, (nx, ny) => {
			if (Math.abs(nx) > .05 || Math.abs(ny - .20500000000000002) > .06) return null;
			return {
				dist: sdCapsule(nx, ny, 0, .23500000000000001, .006, .188, .008),
				rgb: mixRgb(skinShade, skinLine, .45)
			};
		}),
		face_base: () => paintSdfLayer(size, (nx, ny) => {
			if (Math.abs(nx) > .38 || ny < -.04 || ny > .66) return null;
			const chinTaper = ny < headCy ? (headCy - ny) * .26 : 0;
			const dHead = sdEllipseApprox(nx, ny, 0, .30000000000000004, Math.max(.11, .275 - chinTaper * .52), .285);
			const dEarL = sdEllipseApprox(nx, ny, -.275, .26, .042, .065);
			const dEarR = sdEllipseApprox(nx, ny, .275, .26, .042, .065);
			const dist = Math.min(dHead, dEarL, dEarR);
			const blush = Math.exp(-((Math.abs(nx) - .155) ** 2 / .0032 + (ny - .195) ** 2 / .0014)) * .42;
			const edgeRim = smoothstep(.14, .27, Math.abs(nx)) * .22;
			let rgb = mixRgb(skinBase, skinShade, edgeRim);
			if (blush > .02) rgb = mixRgb(rgb, [
				255,
				132,
				148
			], clamp01(blush));
			return {
				dist,
				rgb,
				outlineRgb: skinLine
			};
		}),
		eye_sclera: () => paintSdfLayer(size, (nx, ny) => {
			if (Math.abs(ny - eyeY) > .11 || Math.abs(nx) > .3) return null;
			const dEye = sdEllipseApprox(Math.abs(nx), ny, eyeSep, eyeY, .068, .052);
			return {
				dist: dEye,
				rgb: ny > .29600000000000004 && dEye < .004 ? hairLine : mixRgb([
					252,
					253,
					255
				], [
					216,
					224,
					242
				], clamp01((.31 - ny) * 5)),
				outlineRgb: hairLine
			};
		}),
		iris_left: () => paintSdfLayer(size, (nx, ny) => {
			if (nx > -.03 || nx < -.26 || Math.abs(ny - eyeY) > .09) return null;
			const d = sdEllipseApprox(nx, ny, -.135, eyeY, .043, .046);
			const rPupil = Math.hypot((nx + eyeSep) / .019, (ny - eyeY) / .022);
			let rgb = mixRgb(eyeDeep, eyeGlow, smoothstep(.03, -.035, ny - eyeY));
			if (rPupil < 1) rgb = mixRgb(eyeDeep, [
				12,
				10,
				24
			], .8);
			return {
				dist: d,
				rgb,
				outlineRgb: eyeDeep
			};
		}),
		iris_right: () => paintSdfLayer(size, (nx, ny) => {
			if (nx < .03 || nx > .26 || Math.abs(ny - eyeY) > .09) return null;
			const d = sdEllipseApprox(nx, ny, eyeSep, eyeY, .043, .046);
			const rPupil = Math.hypot((nx - eyeSep) / .019, (ny - eyeY) / .022);
			let rgb = mixRgb(eyeDeep, eyeGlow, smoothstep(.03, -.035, ny - eyeY));
			if (rPupil < 1) rgb = mixRgb(eyeDeep, [
				12,
				10,
				24
			], .8);
			return {
				dist: d,
				rgb,
				outlineRgb: eyeDeep
			};
		}),
		eye_catchlight: () => paintSdfLayer(size, (nx, ny) => {
			if (Math.abs(ny - eyeY) > .09 || Math.abs(nx) > .26) return null;
			const dL1 = sdEllipseApprox(nx, ny, -.135 - .016, .28800000000000003, .014, .013);
			const dL2 = sdEllipseApprox(nx, ny, -.135 + .015, .254, .008, .008);
			const dR1 = sdEllipseApprox(nx, ny, .11900000000000001, .28800000000000003, .014, .013);
			const dR2 = sdEllipseApprox(nx, ny, .15000000000000002, .254, .008, .008);
			return {
				dist: Math.min(dL1, dL2, dR1, dR2),
				rgb: [
					255,
					255,
					255
				]
			};
		}),
		mouth: () => paintSdfLayer(size, (nx, ny) => {
			const mouthCy = .115;
			if (Math.abs(nx) > .11 || Math.abs(ny - mouthCy) > .075) return null;
			return {
				dist: sdEllipseApprox(nx, ny, 0, mouthCy, .048, .022),
				rgb: ny > .123 && Math.abs(nx) < .028 ? [
					252,
					248,
					246
				] : mixRgb([
					214,
					92,
					108
				], [
					132,
					38,
					56
				], smoothstep(.127, .1, ny)),
				outlineRgb: skinLine
			};
		}),
		eyebrows: () => paintSdfLayer(size, (nx, ny) => {
			const browY = .365;
			if (Math.abs(ny - browY) > .06 || Math.abs(nx) > .28) return null;
			const sx = Math.abs(nx);
			const archY = browY + Math.sin((sx - .06) / .16 * Math.PI) * .014;
			return {
				dist: sdCapsule(sx, ny, .072, archY - .004, .205, archY - .008, .013),
				rgb: mixRgb(hairShade, hairLine, .45)
			};
		}),
		front_hair: () => paintSdfLayer(size, (nx, ny) => {
			if (ny < -.06 || ny > .74 || Math.abs(nx) > .46) return null;
			const dCrown = Math.max(sdEllipseApprox(nx, ny, 0, .47, .32, .21), .355 - ny - Math.cos(nx * 15) * .038);
			const dSideLock = sdCapsule(Math.abs(nx), ny, .255, .42, .285, .02, .056 - clamp01((.35 - ny) * .06));
			const dist = Math.min(dCrown, dSideLock);
			const haloBand = Math.exp(-((ny - .46) ** 2) / .0018) * .65;
			let rgb = mixRgb(hairBase, hairShade, clamp01((.4 - ny) * .75));
			if (haloBand > .05) rgb = mixRgb(rgb, hairLight, haloBand);
			return {
				dist,
				rgb,
				outlineRgb: hairLine
			};
		})
	};
	return PORTRAIT_LAYERS_25D.map((spec) => ({
		id: spec.id,
		width: size,
		height: size,
		rgba: builders[spec.id](),
		placementBoxNorm: [
			0,
			0,
			1,
			1
		]
	}));
}
const EDT_INF = 1e12;
function edt1D(f, d, v, z, n) {
	let k = 0;
	v[0] = 0;
	z[0] = -1e12;
	z[1] = EDT_INF;
	for (let q = 1; q < n; q++) {
		let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
		while (s <= z[k]) {
			k--;
			s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
		}
		k++;
		v[k] = q;
		z[k] = s;
		z[k + 1] = EDT_INF;
	}
	k = 0;
	for (let q = 0; q < n; q++) {
		while (z[k + 1] < q) k++;
		const dx = q - v[k];
		d[q] = dx * dx + f[v[k]];
	}
}
/**
* Exact `O(W * H)` Felzenszwalb-Huttenlocher separable 2D squared Euclidean Distance Transform
* (returns squared pixel distance to the nearest foreground pixel where `foregroundMask[i] !== 0`).
*/
function compute2dEdtSq25D(foregroundMask, width, height) {
	const grid = new Float64Array(width * height);
	for (let i = 0; i < width * height; i++) grid[i] = foregroundMask[i] !== 0 ? 0 : EDT_INF;
	const maxDim = Math.max(width, height);
	const f = new Float64Array(maxDim);
	const d = new Float64Array(maxDim);
	const v = new Int32Array(maxDim);
	const z = new Float64Array(maxDim + 1);
	for (let x = 0; x < width; x++) {
		for (let y = 0; y < height; y++) f[y] = grid[y * width + x];
		edt1D(f, d, v, z, height);
		for (let y = 0; y < height; y++) grid[y * width + x] = d[y];
	}
	const out = new Float32Array(width * height);
	for (let y = 0; y < height; y++) {
		const rowOff = y * width;
		for (let x = 0; x < width; x++) f[x] = grid[rowOff + x];
		edt1D(f, d, v, z, width);
		for (let x = 0; x < width; x++) out[rowOff + x] = d[x];
	}
	return out;
}
/**
* Despeckles isolated alpha dust, bleeds nearest opaque RGB outward across transparent edge pixels
* (`bleedPasses = 5`) to eliminate dark premultiplied bilinear halos, and tightly crops the layer.
*/
function cleanPortraitLayerAlpha25D(layer, bleedPasses = 5, maxLayerSidePx = 1024) {
	var _layer$placementBoxNo;
	const { width, height, rgba } = layer;
	const place = (_layer$placementBoxNo = layer.placementBoxNorm) !== null && _layer$placementBoxNo !== void 0 ? _layer$placementBoxNo : [
		0,
		0,
		1,
		1
	];
	const clean = new Uint8ClampedArray(rgba);
	for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
		const idx = (y * width + x) * 4;
		if (clean[idx + 3] <= 8) continue;
		if (clean[((y - 1) * width + x) * 4 + 3] + clean[((y + 1) * width + x) * 4 + 3] + clean[(y * width + x - 1) * 4 + 3] + clean[(y * width + x + 1) * 4 + 3] === 0) clean[idx + 3] = 0;
	}
	let minX = width;
	let minY = height;
	let maxX = -1;
	let maxY = -1;
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (clean[(y * width + x) * 4 + 3] > 6) {
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	if (maxX < minX || maxY < minY) {
		minX = width >>> 2;
		minY = height >>> 2;
		maxX = minX + 3;
		maxY = minY + 3;
	}
	const pad = 3;
	minX = Math.max(0, minX - pad);
	minY = Math.max(0, minY - pad);
	maxX = Math.min(width - 1, maxX + pad);
	maxY = Math.min(height - 1, maxY + pad);
	const rawCw = maxX - minX + 1;
	const rawCh = maxY - minY + 1;
	const rawCropRgba = new Uint8ClampedArray(rawCw * rawCh * 4);
	for (let y = 0; y < rawCh; y++) {
		const srcOff = ((minY + y) * width + minX) * 4;
		rawCropRgba.set(clean.subarray(srcOff, srcOff + rawCw * 4), y * rawCw * 4);
	}
	const maxCropSide = Math.max(rawCw, rawCh);
	const scale = maxLayerSidePx > 0 && maxCropSide > maxLayerSidePx ? maxLayerSidePx / maxCropSide : 1;
	const cw = scale < 1 ? Math.max(4, Math.round(rawCw * scale)) : rawCw;
	const ch = scale < 1 ? Math.max(4, Math.round(rawCh * scale)) : rawCh;
	const cropRgba = scale < 1 ? new Uint8ClampedArray(resampleRgbaBilinear25D(rawCropRgba, rawCw, rawCh, cw, ch)) : rawCropRgba;
	const seeded = new Uint8Array(cw * ch);
	for (let i = 0; i < cw * ch; i++) if (cropRgba[i * 4 + 3] >= 24) seeded[i] = 1;
	const nextSeeded = new Uint8Array(seeded);
	for (let pass = 0; pass < bleedPasses; pass++) {
		nextSeeded.set(seeded);
		for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
			const pi = y * cw + x;
			if (seeded[pi]) continue;
			let rSum = 0;
			let gSum = 0;
			let bSum = 0;
			let cnt = 0;
			for (let dy = -1; dy <= 1; dy++) {
				const ny = y + dy;
				if (ny < 0 || ny >= ch) continue;
				for (let dx = -1; dx <= 1; dx++) {
					const nx = x + dx;
					if (nx < 0 || nx >= cw) continue;
					const ni = ny * cw + nx;
					if (!seeded[ni]) continue;
					const n4 = ni * 4;
					rSum += cropRgba[n4];
					gSum += cropRgba[n4 + 1];
					bSum += cropRgba[n4 + 2];
					cnt++;
				}
			}
			if (cnt > 0) {
				const d4 = pi * 4;
				const br = Math.round(rSum / cnt);
				const bg = Math.round(gSum / cnt);
				const bb = Math.round(bSum / cnt);
				const bump = br + bg + bb === 0 ? 1 : 0;
				cropRgba[d4] = br + bump;
				cropRgba[d4 + 1] = bg + bump;
				cropRgba[d4 + 2] = bb + bump;
				nextSeeded[pi] = 1;
			}
		}
		seeded.set(nextSeeded);
	}
	const alphaMask = new Uint8Array(cw * ch);
	for (let i = 0; i < cw * ch; i++) alphaMask[i] = cropRgba[i * 4 + 3] > 6 ? 1 : 0;
	const u0 = place[0] + minX / width * (place[2] - place[0]);
	const u1 = place[0] + (maxX + 1) / width * (place[2] - place[0]);
	const vTop = place[1] + minY / height * (place[3] - place[1]);
	const vBot = place[1] + (maxY + 1) / height * (place[3] - place[1]);
	const worldMinX = u0 * 2 - 1;
	const worldMaxX = u1 * 2 - 1;
	const worldMaxY = 1 - vTop * 2;
	const worldMinY = 1 - vBot * 2;
	return {
		id: layer.id,
		cropWidth: cw,
		cropHeight: ch,
		cropRgba,
		alphaMask,
		worldRect: [
			worldMinX,
			worldMinY,
			worldMaxX,
			worldMaxY
		]
	};
}
function inCircumcircle2D(pts, tri, px, py) {
	const [ax, ay] = pts[tri.a];
	const [bx, by] = pts[tri.b];
	const [cx, cy] = pts[tri.c];
	const adx = ax - px;
	const ady = ay - py;
	const bdx = bx - px;
	const bdy = by - py;
	const cdx = cx - px;
	const cdy = cy - py;
	const abdet = adx * bdy - bdx * ady;
	const bcdet = bdx * cdy - cdx * bdy;
	const cadet = cdx * ady - adx * cdy;
	const alift = adx * adx + ady * ady;
	const blift = bdx * bdx + bdy * bdy;
	const clift = cdx * cdx + cdy * cdy;
	return alift * bcdet + blift * cadet + clift * abdet > 1e-11;
}
function orientTriCcw(pts, a, b, c) {
	const [ax, ay] = pts[a];
	const [bx, by] = pts[b];
	const [cx, cy] = pts[c];
	return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) >= 0 ? {
		a,
		b,
		c
	} : {
		a,
		b: c,
		c: b
	};
}
/**
* Pure-TS Bowyer-Watson 2D Delaunay triangulator returning strictly counter-clockwise (`area > 0`) triangles.
*/
function bowyerWatsonDelaunay25D(points) {
	const n = points.length;
	if (n < 3) return /* @__PURE__ */ new Uint16Array(0);
	let minX = 1e400;
	let minY = 1e400;
	let maxX = -1e400;
	let maxY = -1e400;
	for (const [x, y] of points) {
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	const span = Math.max(maxX - minX, maxY - minY, .001) * 16;
	const midX = (minX + maxX) * .5;
	const midY = (minY + maxY) * .5;
	const allPts = [
		...points,
		[midX - span, midY - span],
		[midX + span, midY - span],
		[midX, midY + span]
	];
	let tris = [orientTriCcw(allPts, n, n + 1, n + 2)];
	for (let i = 0; i < n; i++) {
		const [px, py] = allPts[i];
		const bad = [];
		const good = [];
		for (const t of tris) if (inCircumcircle2D(allPts, t, px, py)) bad.push(t);
		else good.push(t);
		const edgeCounts = /* @__PURE__ */ new Map();
		const addEdge = (u, v) => {
			const lo = u < v ? u : v;
			const hi = u < v ? v : u;
			const key = lo * 65536 + hi;
			const prev = edgeCounts.get(key);
			if (prev) prev[2]++;
			else edgeCounts.set(key, [
				u,
				v,
				1
			]);
		};
		for (const t of bad) {
			addEdge(t.a, t.b);
			addEdge(t.b, t.c);
			addEdge(t.c, t.a);
		}
		tris = good;
		for (const [u, v, count] of edgeCounts.values()) {
			if (count !== 1) continue;
			const tri = orientTriCcw(allPts, u, v, i);
			const [ax, ay] = allPts[tri.a];
			const [bx, by] = allPts[tri.b];
			const [cx, cy] = allPts[tri.c];
			if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 1e-10) tris.push(tri);
		}
	}
	const valid = tris.filter((t) => t.a < n && t.b < n && t.c < n);
	const out = new Uint16Array(valid.length * 3);
	for (let i = 0; i < valid.length; i++) {
		const t = valid[i];
		out[i * 3] = t.a;
		out[i * 3 + 1] = t.b;
		out[i * 3 + 2] = t.c;
	}
	return out;
}
function computeVertexDeformWeights25D(role, wx, wy, worldRect, faceWorldRect) {
	const [, minY, , maxY] = worldRect;
	const spanY = Math.max(1e-4, maxY - minY);
	const topToBottomT = clamp01((maxY - wy) / spanY);
	const [fMinX, fMinY, fMaxX, fMaxY] = faceWorldRect !== null && faceWorldRect !== void 0 ? faceWorldRect : [
		-.28,
		.02,
		.28,
		.58
	];
	const fMidX = (fMinX + fMaxX) * .5;
	const fHalfW = Math.max(.08, (fMaxX - fMinX) * .5);
	const fSpanY = Math.max(.12, fMaxY - fMinY);
	switch (role) {
		case "skull": return [
			1,
			smoothstep(fMinY + fSpanY * .3, fMinY + fSpanY * .04, wy) * smoothstep(fHalfW * .8, fHalfW * .08, Math.abs(wx - fMidX)),
			-1,
			0
		];
		case "sclera":
		case "iris-l":
		case "iris-r":
		case "catchlight":
		case "brows": return [
			1,
			0,
			-1,
			topToBottomT
		];
		case "mouth": return [
			1,
			smoothstep(.15, .85, topToBottomT),
			-1,
			topToBottomT
		];
		case "hair-front": return [
			1,
			0,
			0,
			smoothstep(Math.min(maxY - spanY * .16, fMinY + fSpanY * .62), minY, wy)
		];
		case "hair-back": {
			const tipT = smoothstep(Math.min(maxY - spanY * .12, fMinY + fSpanY * .62), Math.min(minY, fMinY - fSpanY * .95), wy);
			return [
				smoothstep(fMinY - fSpanY * .42, fMinY + fSpanY * .36, wy),
				0,
				3,
				tipT
			];
		}
		case "cape": return [
			0,
			0,
			5,
			smoothstep(.1, .96, topToBottomT)
		];
		case "pendant": return [
			smoothstep(fMinY - fSpanY * .36, fMinY + fSpanY * .18, wy) * .92,
			0,
			2,
			topToBottomT * .78
		];
		case "neck": return [
			1 - smoothstep(.16, .86, topToBottomT),
			0,
			-1,
			topToBottomT
		];
		case "arm-l":
		case "arm-r":
		case "torso": return [
			0,
			0,
			-1,
			topToBottomT
		];
	}
}
/**
* Synthesizes a 2-submesh (`49`-vertex, `48` CCW-triangle) Painter's-Order anatomical mouth rig:
* - Submesh A (`21` verts, `24` tris, drawn FIRST): inner oral cavity (upper teeth arch + warm oral shadow + rosy tongue),
*   tucked 100% behind the opaque lip skin flaps at rest (`0.000px` leak) and expanding smoothly across `A/I/U/E/O`;
* - Submesh B (`28` verts, `24` tris, drawn SECOND): disjoint Upper-Lip (`2x7`) & Lower-Lip (`2x7`) `face_base`-matched
*   skin flaps that meet at a crisp closed anime lip line at rest and part cleanly with zero triangle inversions!
* Falls back to the legacy single-grid `21`-vertex morph mesh when `dualZonePrepared` is `false`.
*/
function synthesizeMouthVowelMorphs25D(worldRect, atlasFrame, atlasWidth, atlasHeight, zOrder, depthOffset, dualZonePrepared = false) {
	const cols = 7;
	const [minX, minY, maxX, maxY] = worldRect;
	const spanX = maxX - minX;
	const spanY = maxY - minY;
	const midX = (minX + maxX) * .5;
	const midY = (minY + maxY) * .5;
	if (!dualZonePrepared) {
		const rows = 3;
		const vCount = 21;
		const restPositions = /* @__PURE__ */ new Float32Array(42);
		const uvs = /* @__PURE__ */ new Float32Array(42);
		const deformWeights = /* @__PURE__ */ new Float32Array(84);
		for (let r = 0; r < rows; r++) {
			const ty = r / 2;
			const wy = maxY - ty * spanY;
			for (let c = 0; c < cols; c++) {
				const tx = c / 6;
				const wx = minX + tx * spanX;
				const vi = r * cols + c;
				restPositions[vi * 2] = wx;
				restPositions[vi * 2 + 1] = wy;
				uvs[vi * 2] = (atlasFrame.x + tx * atlasFrame.w) / atlasWidth;
				uvs[vi * 2 + 1] = (atlasFrame.y + ty * atlasFrame.h) / atlasHeight;
				deformWeights[vi * 4] = 1;
				deformWeights[vi * 4 + 1] = ty * .75;
				deformWeights[vi * 4 + 2] = -1;
				deformWeights[vi * 4 + 3] = ty;
			}
		}
		const tris = [];
		for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
			const tl = r * cols + c;
			const tr = tl + 1;
			const bl = (r + 1) * cols + c;
			const br = bl + 1;
			tris.push(tl, bl, tr, tr, bl, br);
		}
		const makeLegacyMorph = (widthScale, openTop, openBottom, cornerLift) => {
			const delta = /* @__PURE__ */ new Float32Array(42);
			for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
				const signedX = (c / 6 - .5) * 2;
				const arch = Math.cos(signedX * Math.PI * .5);
				const cornerWeight = 1 - arch;
				const vi = r * cols + c;
				delta[vi * 2] = signedX * (widthScale - 1) * spanX * .42;
				let dy = cornerLift * cornerWeight * spanY;
				if (r === 0) dy += openTop * arch * spanY;
				else if (r === 1) dy += (openTop - openBottom) * .32 * arch * spanY;
				else dy -= openBottom * arch * spanY;
				delta[vi * 2 + 1] = dy;
			}
			return delta;
		};
		return {
			id: "mouth",
			zOrder,
			role: "mouth",
			depthOffset,
			vertexCount: vCount,
			restPositions,
			uvs,
			indices: new Uint16Array(tris),
			deformWeights,
			vowelMorphs: {
				A: makeLegacyMorph(.96, .22, .72, .02),
				I: makeLegacyMorph(1.24, .1, .22, .12),
				U: makeLegacyMorph(.64, .14, .3, -.04),
				E: makeLegacyMorph(1.14, .16, .48, .08),
				O: makeLegacyMorph(.78, .2, .62, -.02)
			},
			smileMorph: makeLegacyMorph(1.14, 0, 0, .16)
		};
	}
	const vCount = 49;
	const restPositions = /* @__PURE__ */ new Float32Array(98);
	const uvs = /* @__PURE__ */ new Float32Array(98);
	const deformWeights = /* @__PURE__ */ new Float32Array(196);
	const tris = [];
	const setVert = (vi, wx, wy, uLoc, vLoc, jawMul) => {
		restPositions[vi * 2] = wx;
		restPositions[vi * 2 + 1] = wy;
		uvs[vi * 2] = (atlasFrame.x + clamp01(uLoc) * atlasFrame.w) / atlasWidth;
		uvs[vi * 2 + 1] = (atlasFrame.y + clamp01(vLoc) * atlasFrame.h) / atlasHeight;
		deformWeights[vi * 4] = 1;
		deformWeights[vi * 4 + 1] = jawMul;
		deformWeights[vi * 4 + 2] = -1;
		deformWeights[vi * 4 + 3] = vLoc;
	};
	const restTopY = midY + spanY * .36;
	const restBotY = midY - spanY * .36;
	for (let c = 0; c < cols; c++) {
		const tx = c / 6;
		const wx = minX + tx * spanX;
		setVert(c, wx, restTopY, tx, 119 / 192, .14);
		setVert(cols + c, wx, restBotY, tx, 173 / 192, .28);
	}
	for (let c = 0; c < 6; c++) {
		const tl = c;
		const tr = tl + 1;
		const bl = cols + c;
		const br = bl + 1;
		tris.push(tl, bl, tr, tr, bl, br);
	}
	const cavRows = 5;
	const cavBase = 14;
	const cavRestHalfW = spanX * .42;
	for (let r = 0; r < cavRows; r++) {
		const vLoc = (4 + r / 4 * 88) / 192;
		for (let c = 0; c < cols; c++) {
			const tx = c / 6;
			const wx = midX + (tx - .5) * 2 * cavRestHalfW;
			setVert(cavBase + r * cols + c, wx, midY, .04 + tx * .92, vLoc, .22);
		}
	}
	for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
		const tl = cavBase + r * cols + c;
		const tr = tl + 1;
		const bl = cavBase + (r + 1) * cols + c;
		const br = bl + 1;
		tris.push(tl, bl, tr, tr, bl, br);
	}
	const makeAnatomicalMorph = (widthScale, openTop, openBottom, cornerLift, cavWidthMul) => {
		const delta = /* @__PURE__ */ new Float32Array(98);
		const isOpening = openTop + openBottom > 1e-4;
		for (let c = 0; c < cols; c++) {
			const tx = c / 6;
			const signedX = (tx - .5) * 2;
			const arch = Math.cos(signedX * Math.PI * .5);
			const cLift = cornerLift * (1 - arch * .65) * spanY;
			if (!isOpening) {
				const dxSmile = signedX * (widthScale - 1) * spanX * .44;
				delta[c * 2] = dxSmile;
				delta[c * 2 + 1] = cLift;
				delta[(cols + c) * 2] = dxSmile;
				delta[(cols + c) * 2 + 1] = cLift;
				for (let r = 0; r < cavRows; r++) {
					const vi = cavBase + r * cols + c;
					delta[vi * 2] = dxSmile * .84;
					delta[vi * 2 + 1] = cLift;
				}
				continue;
			}
			const restX0 = minX + tx * spanX;
			const tuckTargetX = midX + signedX * spanX * .24 * widthScale * cavWidthMul;
			const tuckHalfH = Math.min(spanY * .16, (openTop + openBottom) * spanY * .18);
			delta[c * 2] = tuckTargetX - restX0;
			delta[c * 2 + 1] = midY + tuckHalfH + cLift - restTopY;
			delta[(cols + c) * 2] = tuckTargetX - restX0;
			delta[(cols + c) * 2 + 1] = midY - tuckHalfH + cLift - restBotY;
			const dome = .82 + .18 * arch;
			const targetCavHalfW = spanX * .46 * widthScale * cavWidthMul;
			const cavRestX = midX + signedX * cavRestHalfW;
			const cavTargetX = midX + signedX * targetCavHalfW;
			const yTop = midY + openTop * dome * spanY + cLift;
			const yBot = midY - openBottom * dome * spanY + cLift;
			for (let r = 0; r < cavRows; r++) {
				const tr = r / 4;
				const vi = cavBase + r * cols + c;
				const yRow = yTop + (yBot - yTop) * tr;
				delta[vi * 2] = cavTargetX - cavRestX;
				delta[vi * 2 + 1] = yRow - midY;
			}
		}
		return delta;
	};
	const vowelMorphs = {
		A: makeAnatomicalMorph(.9, .46, .68, .02, .96),
		I: makeAnatomicalMorph(1.16, .22, .3, .09, 1),
		U: makeAnatomicalMorph(.56, .22, .32, -.02, .94),
		E: makeAnatomicalMorph(1.06, .34, .52, .06, .98),
		O: makeAnatomicalMorph(.7, .4, .6, -.02, .94)
	};
	const smileMorph = makeAnatomicalMorph(1.12, 0, 0, .15, 1);
	return {
		id: "mouth",
		zOrder,
		role: "mouth",
		depthOffset,
		vertexCount: vCount,
		restPositions,
		uvs,
		indices: new Uint16Array(tris),
		deformWeights,
		vowelMorphs,
		smileMorph
	};
}
function computeDefaultUpperLashContourCols25D(cy, eApRx, eApRy, eCurtainRx, tiltY) {
	const cols = 9;
	const out = new Array(cols);
	for (let c = 0; c < cols; c++) {
		const signedX = (c / 8 - .5) * 2;
		const canthusShift = signedX * tiltY * .35;
		const inAp = clamp01((1 - Math.abs(signedX) * (eCurtainRx / Math.max(1e-4, eApRx))) * 1.15);
		const scleraBow = Math.pow(inAp, .75) * Math.pow(Math.max(0, Math.cos(signedX * Math.PI * .5)), .76);
		const minOpenY = cy + canthusShift + eApRy * (.01 + .96 * scleraBow);
		const wideBow = Math.pow(Math.max(0, Math.cos(signedX * Math.PI * .45)), .86);
		out[c] = Math.max(minOpenY, cy + canthusShift + eApRy * (.04 + .96 * wideBow));
	}
	return out;
}
function synthesizeEyeApertureMesh25D(layout, atlasFrame, atlasWidth, atlasHeight, zOrder, depthOffset) {
	var _layout$leftApRx, _layout$leftApRy, _layout$leftApRx2, _layout$leftApRy2, _layout$leftTiltY, _layout$leftUpperCont, _layout$leftApRx3, _layout$leftApRy3, _layout$leftApRx4, _layout$leftTiltY2, _layout$rightApRx, _layout$rightApRy, _layout$rightApRx2, _layout$rightApRy2, _layout$rightTiltY, _layout$rightUpperCon, _layout$rightApRx3, _layout$rightApRy3, _layout$rightApRx4, _layout$rightTiltY2;
	const cols = 9;
	const vCount = 80;
	const restPositions = /* @__PURE__ */ new Float32Array(160);
	const uvs = /* @__PURE__ */ new Float32Array(160);
	const deformWeights = /* @__PURE__ */ new Float32Array(320);
	const blinkLeft = /* @__PURE__ */ new Float32Array(160);
	const blinkRight = /* @__PURE__ */ new Float32Array(160);
	const smile = /* @__PURE__ */ new Float32Array(160);
	const tris = [];
	const setVert = (vi, wx, wy, uLoc, vLoc, gazeWeight) => {
		restPositions[vi * 2] = wx;
		restPositions[vi * 2 + 1] = wy;
		uvs[vi * 2] = (atlasFrame.x + clamp01(uLoc) * atlasFrame.w) / atlasWidth;
		uvs[vi * 2 + 1] = atlasHeight === 0 ? 0 : (atlasFrame.y + clamp01(vLoc) * atlasFrame.h) / atlasHeight;
		deformWeights[vi * 4] = 1;
		deformWeights[vi * 4 + 1] = 0;
		deformWeights[vi * 4 + 2] = -1;
		deformWeights[vi * 4 + 3] = gazeWeight;
	};
	const { leftEyeCenter, rightEyeCenter, apRx, apRy, curtainRx, curtainRy } = layout;
	const eyes = [{
		cx: leftEyeCenter[0],
		cy: leftEyeCenter[1],
		u0: .04,
		u1: .46,
		isLeft: true,
		eApRx: (_layout$leftApRx = layout.leftApRx) !== null && _layout$leftApRx !== void 0 ? _layout$leftApRx : apRx,
		eApRy: (_layout$leftApRy = layout.leftApRy) !== null && _layout$leftApRy !== void 0 ? _layout$leftApRy : apRy,
		eCurtainRx: Math.min(curtainRx, ((_layout$leftApRx2 = layout.leftApRx) !== null && _layout$leftApRx2 !== void 0 ? _layout$leftApRx2 : apRx) * 1.52),
		eCurtainRy: Math.max(curtainRy * .82, ((_layout$leftApRy2 = layout.leftApRy) !== null && _layout$leftApRy2 !== void 0 ? _layout$leftApRy2 : apRy) * 1.68),
		tiltY: (_layout$leftTiltY = layout.leftTiltY) !== null && _layout$leftTiltY !== void 0 ? _layout$leftTiltY : 0,
		upperContour: (_layout$leftUpperCont = layout.leftUpperContour) !== null && _layout$leftUpperCont !== void 0 ? _layout$leftUpperCont : computeDefaultUpperLashContourCols25D(leftEyeCenter[1], (_layout$leftApRx3 = layout.leftApRx) !== null && _layout$leftApRx3 !== void 0 ? _layout$leftApRx3 : apRx, (_layout$leftApRy3 = layout.leftApRy) !== null && _layout$leftApRy3 !== void 0 ? _layout$leftApRy3 : apRy, Math.min(curtainRx, ((_layout$leftApRx4 = layout.leftApRx) !== null && _layout$leftApRx4 !== void 0 ? _layout$leftApRx4 : apRx) * 1.52), (_layout$leftTiltY2 = layout.leftTiltY) !== null && _layout$leftTiltY2 !== void 0 ? _layout$leftTiltY2 : 0)
	}, {
		cx: rightEyeCenter[0],
		cy: rightEyeCenter[1],
		u0: .54,
		u1: .96,
		isLeft: false,
		eApRx: (_layout$rightApRx = layout.rightApRx) !== null && _layout$rightApRx !== void 0 ? _layout$rightApRx : apRx,
		eApRy: (_layout$rightApRy = layout.rightApRy) !== null && _layout$rightApRy !== void 0 ? _layout$rightApRy : apRy,
		eCurtainRx: Math.min(curtainRx, ((_layout$rightApRx2 = layout.rightApRx) !== null && _layout$rightApRx2 !== void 0 ? _layout$rightApRx2 : apRx) * 1.52),
		eCurtainRy: Math.max(curtainRy * .82, ((_layout$rightApRy2 = layout.rightApRy) !== null && _layout$rightApRy2 !== void 0 ? _layout$rightApRy2 : apRy) * 1.68),
		tiltY: (_layout$rightTiltY = layout.rightTiltY) !== null && _layout$rightTiltY !== void 0 ? _layout$rightTiltY : 0,
		upperContour: (_layout$rightUpperCon = layout.rightUpperContour) !== null && _layout$rightUpperCon !== void 0 ? _layout$rightUpperCon : computeDefaultUpperLashContourCols25D(rightEyeCenter[1], (_layout$rightApRx3 = layout.rightApRx) !== null && _layout$rightApRx3 !== void 0 ? _layout$rightApRx3 : apRx, (_layout$rightApRy3 = layout.rightApRy) !== null && _layout$rightApRy3 !== void 0 ? _layout$rightApRy3 : apRy, Math.min(curtainRx, ((_layout$rightApRx4 = layout.rightApRx) !== null && _layout$rightApRx4 !== void 0 ? _layout$rightApRx4 : apRx) * 1.52), (_layout$rightTiltY2 = layout.rightTiltY) !== null && _layout$rightTiltY2 !== void 0 ? _layout$rightTiltY2 : 0)
	}];
	for (let ei = 0; ei < 2; ei++) {
		const e = eyes[ei];
		const spRx = e.eApRx * .62;
		const spRy = e.eApRy * .62;
		const base = ei * 4;
		setVert(base + 0, e.cx - spRx, e.cy + spRy, e.u0, .03, 1);
		setVert(base + 1, e.cx + spRx, e.cy + spRy, e.u1, .03, 1);
		setVert(base + 2, e.cx - spRx, e.cy - spRy, e.u0, .22, 1);
		setVert(base + 3, e.cx + spRx, e.cy - spRy, e.u1, .22, 1);
		tris.push(base + 0, base + 2, base + 1, base + 1, base + 2, base + 3);
	}
	let cursor = 8;
	for (let ei = 0; ei < 2; ei++) {
		const e = eyes[ei];
		const blinkArr = e.isLeft ? blinkLeft : blinkRight;
		const tileU0 = e.isLeft ? .02 : .52;
		const tileU1 = e.isLeft ? .48 : .98;
		const lowBase = cursor;
		cursor += 18;
		for (let c = 0; c < cols; c++) {
			const tx = c / 8;
			const signedX = (tx - .5) * 2;
			const arch = Math.cos(signedX * Math.PI * .5);
			const softArch = Math.pow(Math.max(0, arch), .82);
			const wx = e.cx + signedX * e.eCurtainRx;
			const canthusShift = signedX * e.tiltY * .35;
			const inAp = clamp01((1 - Math.abs(signedX) * (e.eCurtainRx / Math.max(1e-4, e.eApRx))) * 1.15);
			const openBow = Math.pow(inAp, .78) * softArch;
			const sleepBow = Math.cos(signedX * Math.PI * .44);
			const yLowerOpen = e.cy + canthusShift - e.eApRy * (.04 + .98 * openBow);
			e.cy + canthusShift - e.eApRy * (.18 + .64 * sleepBow);
			const yBotAnchor = e.cy - Math.max(e.eCurtainRy, e.eApRy * 1.85);
			const uLoc = tileU0 + tx * (tileU1 - tileU0);
			const vRim = lowBase + c;
			setVert(vRim, wx, yLowerOpen, uLoc, .65, 0);
			blinkArr[vRim * 2 + 1] = 0;
			smile[vRim * 2 + 1] = e.eApRy * .18 * openBow;
			setVert(lowBase + cols + c, wx, yBotAnchor, uLoc, .97, 0);
		}
		for (let c = 0; c < 8; c++) {
			const tl = lowBase + c;
			const tr = tl + 1;
			const bl = lowBase + cols + c;
			const br = bl + 1;
			tris.push(tl, bl, tr, tr, bl, br);
		}
		const upBase = cursor;
		cursor += 18;
		const lidRibbonH = Math.max(e.eCurtainRy, e.eApRy * 2.72);
		for (let c = 0; c < cols; c++) {
			const tx = c / 8;
			const signedX = (tx - .5) * 2;
			const wx = e.cx + signedX * e.eCurtainRx;
			const canthusShift = signedX * e.tiltY * .35;
			const sleepBow = Math.cos(signedX * Math.PI * .44);
			const yUpperOpen = e.upperContour[c];
			const yTopAnchor = yUpperOpen + lidRibbonH;
			const yClosed = e.cy + canthusShift - e.eApRy * (.24 + .72 * sleepBow);
			const yTopClosed = yClosed + lidRibbonH * 1.03;
			const uLoc = tileU0 + tx * (tileU1 - tileU0);
			const vTop = upBase + c;
			setVert(vTop, wx, yTopAnchor, uLoc, .28, 0);
			blinkArr[vTop * 2 + 1] = yTopClosed - yTopAnchor;
			const vLash = upBase + cols + c;
			setVert(vLash, wx, yUpperOpen, uLoc, .58, 0);
			blinkArr[vLash * 2 + 1] = yClosed - yUpperOpen;
		}
		for (let c = 0; c < 8; c++) {
			const tl = upBase + c;
			const tr = tl + 1;
			const bl = upBase + cols + c;
			const br = bl + 1;
			tris.push(tl, bl, tr, tr, bl, br);
		}
	}
	return {
		id: "eye_catchlight",
		zOrder,
		role: "catchlight",
		depthOffset,
		vertexCount: vCount,
		restPositions,
		uvs,
		indices: new Uint16Array(tris),
		deformWeights,
		eyeMorphs: {
			blinkLeft,
			blinkRight,
			smile
		}
	};
}
/**
* Generates a contour-adaptive 2D Delaunay triangle mesh for a cleaned portrait layer
* (or the specialized 21-vertex 5-vowel morph grid when `spec.id === 'mouth'`).
*/
function triangulatePortraitLayer25D(cleaned, spec, atlasFrame, atlasWidth, atlasHeight, options) {
	if (spec.id === "mouth") return synthesizeMouthVowelMorphs25D(cleaned.worldRect, atlasFrame, atlasWidth, atlasHeight, spec.zOrder, spec.depthOffset, Boolean(options === null || options === void 0 ? void 0 : options.dualZoneMouth));
	if (spec.id === "eye_catchlight" && (options === null || options === void 0 ? void 0 : options.eyeApertureLayout)) return synthesizeEyeApertureMesh25D(options.eyeApertureLayout, atlasFrame, atlasWidth, atlasHeight, spec.zOrder, spec.depthOffset);
	const [minX, minY, maxX, maxY] = cleaned.worldRect;
	const spanX = Math.max(1e-4, maxX - minX);
	const spanY = Math.max(1e-4, maxY - minY);
	const cols = Math.max(2, Math.min(14, Math.ceil(spanX / spec.gridStepNorm)));
	const rows = Math.max(2, Math.min(16, Math.ceil(spanY / spec.gridStepNorm)));
	const edtSq = compute2dEdtSq25D(cleaned.alphaMask, cleaned.cropWidth, cleaned.cropHeight);
	const dilateSq = Math.pow(Math.max(4, Math.min(cleaned.cropWidth, cleaned.cropHeight) * .16), 2);
	const sampleDilated = (tx, ty) => {
		const px = Math.max(0, Math.min(cleaned.cropWidth - 1, Math.round(tx * (cleaned.cropWidth - 1))));
		const py = Math.max(0, Math.min(cleaned.cropHeight - 1, Math.round(ty * (cleaned.cropHeight - 1))));
		return edtSq[py * cleaned.cropWidth + px] <= dilateSq;
	};
	const ptsNorm = [];
	for (let r = 0; r <= rows; r++) {
		const ty = r / rows;
		for (let c = 0; c <= cols; c++) {
			const tx = c / cols;
			if ((r === 0 || r === rows) && (c === 0 || c === cols) || sampleDilated(tx, ty)) {
				const jitterX = c > 0 && c < cols && r > 0 && r < rows && (r & 1) === 1 ? .18 / cols : 0;
				ptsNorm.push([clamp01(tx + jitterX), ty]);
			}
		}
	}
	const worldPts = ptsNorm.map(([tx, ty]) => [minX + tx * spanX, maxY - ty * spanY]);
	const rawIndices = bowyerWatsonDelaunay25D(worldPts);
	const wideDilateSq = dilateSq * 2.25;
	const keptTris = [];
	for (let i = 0; i < rawIndices.length; i += 3) {
		const ia = rawIndices[i];
		const ib = rawIndices[i + 1];
		const ic = rawIndices[i + 2];
		const cxNorm = (ptsNorm[ia][0] + ptsNorm[ib][0] + ptsNorm[ic][0]) / 3;
		const cyNorm = (ptsNorm[ia][1] + ptsNorm[ib][1] + ptsNorm[ic][1]) / 3;
		const px = Math.max(0, Math.min(cleaned.cropWidth - 1, Math.round(cxNorm * (cleaned.cropWidth - 1))));
		if (edtSq[Math.max(0, Math.min(cleaned.cropHeight - 1, Math.round(cyNorm * (cleaned.cropHeight - 1)))) * cleaned.cropWidth + px] <= wideDilateSq || rawIndices.length <= 12) keptTris.push(ia, ib, ic);
	}
	const finalIndices = keptTris.length >= 3 ? new Uint16Array(keptTris) : rawIndices;
	const vCount = worldPts.length;
	const restPositions = new Float32Array(vCount * 2);
	const uvs = new Float32Array(vCount * 2);
	const deformWeights = new Float32Array(vCount * 4);
	for (let i = 0; i < vCount; i++) {
		const [wx, wy] = worldPts[i];
		const [tx, ty] = ptsNorm[i];
		restPositions[i * 2] = wx;
		restPositions[i * 2 + 1] = wy;
		uvs[i * 2] = (atlasFrame.x + tx * atlasFrame.w) / atlasWidth;
		uvs[i * 2 + 1] = (atlasFrame.y + ty * atlasFrame.h) / atlasHeight;
		const w = computeVertexDeformWeights25D(spec.role, wx, wy, cleaned.worldRect, options === null || options === void 0 ? void 0 : options.faceWorldRect);
		deformWeights[i * 4] = w[0];
		deformWeights[i * 4 + 1] = w[1];
		deformWeights[i * 4 + 2] = w[2];
		deformWeights[i * 4 + 3] = w[3];
	}
	return {
		id: spec.id,
		zOrder: spec.zOrder,
		role: spec.role,
		depthOffset: spec.depthOffset,
		vertexCount: vCount,
		restPositions,
		uvs,
		indices: finalIndices,
		deformWeights
	};
}
function createPortraitRigState25D() {
	return {
		timeSec: 0,
		prevYawRad: 0,
		prevPitchRad: 0,
		prevRollRad: 0,
		strandAngle: /* @__PURE__ */ new Float32Array(6),
		strandVel: /* @__PURE__ */ new Float32Array(6)
	};
}
/**
* Deterministically resets all spring-pendulum hair/pendant velocities and phase state to exact `0`
* for bit-exact 60fps headless video capture and replay.
*/
function resetPortraitRigState25D(state) {
	state.timeSec = 0;
	state.prevYawRad = 0;
	state.prevPitchRad = 0;
	state.prevRollRad = 0;
	state.strandAngle.fill(0);
	state.strandVel.fill(0);
}
const STRAND_OMEGA = [
	11.5,
	11.5,
	13,
	8.4,
	8.4,
	6.8
];
const STRAND_ZETA = [
	.34,
	.34,
	.4,
	.38,
	.38,
	.45
];
function stepPortraitPhysics25D(state, pose, dtSec) {
	var _pose$yawDeg, _pose$pitchDeg, _pose$rollDeg, _pose$windX;
	const dt = Math.max(0, Math.min(.1, dtSec));
	if (dt <= 0) return;
	const subSteps = Math.max(1, Math.ceil(dt / (1 / 120)));
	const h = dt / subSteps;
	const yawRad = ((_pose$yawDeg = pose.yawDeg) !== null && _pose$yawDeg !== void 0 ? _pose$yawDeg : 0) * Math.PI / 180;
	const pitchRad = ((_pose$pitchDeg = pose.pitchDeg) !== null && _pose$pitchDeg !== void 0 ? _pose$pitchDeg : 0) * Math.PI / 180;
	const rollRad = ((_pose$rollDeg = pose.rollDeg) !== null && _pose$rollDeg !== void 0 ? _pose$rollDeg : 0) * Math.PI / 180;
	const yawVel = (yawRad - state.prevYawRad) / dt;
	const rollVel = (rollRad - state.prevRollRad) / dt;
	const wind = (_pose$windX = pose.windX) !== null && _pose$windX !== void 0 ? _pose$windX : 0;
	for (let s = 0; s < subSteps; s++) {
		state.timeSec += h;
		const ambientGust = Math.sin(state.timeSec * 2.1) * .12 * wind;
		for (let i = 0; i < 6; i++) {
			const omega = STRAND_OMEGA[i];
			const zeta = STRAND_ZETA[i];
			const target = -rollRad * .45 + wind * .32 + ambientGust - yawVel * .075 - rollVel * .06;
			const accel = -omega * omega * (state.strandAngle[i] - target) - 2 * zeta * omega * state.strandVel[i];
			state.strandVel[i] += accel * h;
			state.strandAngle[i] = Math.max(-.55, Math.min(.55, state.strandAngle[i] + state.strandVel[i] * h));
		}
	}
	state.prevYawRad = yawRad;
	state.prevPitchRad = pitchRad;
	state.prevRollRad = rollRad;
}
/**
* Converts speech audio amplitude + spectral centroid (or text phoneme character stream) into smooth
* 5-vowel (`A, I, U, E, O`) viseme weights in `[0, 1]` with zero allocations.
*/
function evaluateVisemeWeights25D(amplitude01, brightness01 = .5, timeSec = 0) {
	const amp = clamp01(amplitude01);
	if (amp <= .02) return {
		A: 0,
		I: 0,
		U: 0,
		E: 0,
		O: 0
	};
	const br = clamp01(brightness01);
	const syll = .5 + .5 * Math.sin(timeSec * 11.5);
	return {
		A: amp * smoothstep(.25, .7, br) * (.55 + .45 * syll),
		I: amp * smoothstep(.6, .98, br) * (1 - syll) * .8,
		U: amp * smoothstep(.45, .05, br) * (1 - syll) * .85,
		E: amp * (1 - Math.abs(br - .62) * 2.2 > 0 ? 1 - Math.abs(br - .62) * 2.2 : 0) * .7,
		O: amp * smoothstep(.55, .15, br) * syll * .85
	};
}
function softSqrt25D(s, rimSoft = .12) {
	const q = s / rimSoft;
	const logSum = Math.max(0, q) + Math.log1p(Math.exp(-Math.abs(q)));
	return Math.sqrt(Math.max(0, rimSoft * logSum));
}
function measureBundleAnatomicalFrame25D(bundle) {
	var _bundle$layers$find;
	const [pivX, pivY] = bundle.headPivot;
	const [eyeLx, eyeLy] = bundle.leftEyeCenter;
	const [eyeRx, eyeRy] = bundle.rightEyeCenter;
	const eyeCx = (eyeLx + eyeRx) * .5;
	const eyeCy = (eyeLy + eyeRy) * .5;
	const eyeSpan = Math.max(.06, Math.abs(eyeRx - eyeLx));
	let fMinX = 1e400;
	let fMinY = 1e400;
	let fMaxX = -1e400;
	let fMaxY = -1e400;
	const faceLayer = (_bundle$layers$find = bundle.layers.find((l) => l.id === "face_base")) !== null && _bundle$layers$find !== void 0 ? _bundle$layers$find : bundle.layers.find((l) => l.role === "skull" && l.id !== "ears" && l.id !== "nose");
	if (faceLayer && faceLayer.vertexCount > 0) for (let i = 0; i < faceLayer.vertexCount; i++) {
		const vx = faceLayer.restPositions[i * 2];
		const vy = faceLayer.restPositions[i * 2 + 1];
		if (vx < fMinX) fMinX = vx;
		if (vy < fMinY) fMinY = vy;
		if (vx > fMaxX) fMaxX = vx;
		if (vy > fMaxY) fMaxY = vy;
	}
	else {
		fMinX = (pivX + eyeCx) * .5 - eyeSpan * .95;
		fMaxX = (pivX + eyeCx) * .5 + eyeSpan * .95;
		fMinY = Math.min(pivY, eyeCy - eyeSpan * .85);
		fMaxY = eyeCy + eyeSpan * .85;
	}
	let mMinX = 1e400;
	let mMinY = 1e400;
	let mMaxX = -1e400;
	let mMaxY = -1e400;
	const mouthLayer = bundle.layers.find((l) => l.id === "mouth" || l.role === "mouth");
	if (mouthLayer && mouthLayer.vertexCount > 0) for (let i = 0; i < mouthLayer.vertexCount; i++) {
		const vx = mouthLayer.restPositions[i * 2];
		const vy = mouthLayer.restPositions[i * 2 + 1];
		if (vx < mMinX) mMinX = vx;
		if (vy < mMinY) mMinY = vy;
		if (vx > mMaxX) mMaxX = vx;
		if (vy > mMaxY) mMaxY = vy;
	}
	const hasMouth = Number.isFinite(mMinX) && mMaxX > mMinX;
	const mouthCx = hasMouth ? (mMinX + mMaxX) * .5 : eyeCx;
	const mouthCy = hasMouth ? (mMinY + mMaxY) * .5 : fMinY + (eyeCy - fMinY) * .36;
	const mouthSpanX = hasMouth ? Math.max(.02, mMaxX - mMinX) : eyeSpan * .42;
	const faceCx = (fMinX + fMaxX) * .5 * .35 + eyeCx * .65;
	const chinY = fMinY;
	const crownY = fMaxY;
	const faceCy = Math.max(fMinY + (fMaxY - fMinY) * .36, Math.min(fMinY + (fMaxY - fMinY) * .66, eyeCy - (eyeCy - mouthCy) * .38));
	return {
		faceCx,
		faceCy,
		faceRx: Math.max(.05, Math.max(faceCx - fMinX, fMaxX - faceCx)),
		faceRy: Math.max(.05, Math.max(faceCy - fMinY, fMaxY - faceCy)),
		eyeCx,
		eyeCy,
		mouthCx,
		mouthCy,
		mouthSpanX,
		chinY,
		crownY
	};
}
/**
* Evaluates orthographic face-centered 2.5D Live2D cranial-ellipsoid deformation (`0.0px` vertical eye shear on horizontal yaw,
* proportion-preserving chin foreshortening on pitch, subtle `faceRy`-scaled jaw follow), anti-convergence sclera-clamped
* binocular gaze, eyelid blink compression, 5-vowel lip-sync morphs, chest breathing & multi-strand hair inertia
* into `outLayerPositions[layerIdx]` (`0` heap allocations when `outLayerPositions` is reused!).
*/
function evaluatePortraitPoseDeform25D(bundle, pose, rigState, outLayerPositions) {
	var _pose$yawDeg2, _pose$pitchDeg2, _pose$rollDeg2, _pose$blink, _pose$blinkLeft, _pose$blinkRight, _pose$smile, _pose$gazeX, _pose$gazeY, _pose$browLift, _pose$breathPhase, _pose$vowels$A, _pose$vowels, _pose$vowels$I, _pose$vowels2, _pose$vowels$U, _pose$vowels3, _pose$vowels$E, _pose$vowels4, _pose$vowels$O, _pose$vowels5;
	const tune = resolvePortraitDeformTune25D(bundle.tune, pose.tune);
	const yawDeg = Math.max(-35, Math.min(35, (_pose$yawDeg2 = pose.yawDeg) !== null && _pose$yawDeg2 !== void 0 ? _pose$yawDeg2 : 0));
	const pitchDeg = Math.max(-25, Math.min(25, (_pose$pitchDeg2 = pose.pitchDeg) !== null && _pose$pitchDeg2 !== void 0 ? _pose$pitchDeg2 : 0));
	const rollDeg = Math.max(-18, Math.min(18, (_pose$rollDeg2 = pose.rollDeg) !== null && _pose$rollDeg2 !== void 0 ? _pose$rollDeg2 : 0));
	const yawNorm = yawDeg / 30;
	const pitchNorm = pitchDeg / 20;
	const turnRad = Math.max(-.6, Math.min(.6, yawNorm * (21.6 * Math.PI / 180) * tune.turnScale));
	const tiltRad = Math.max(-.34, Math.min(.34, pitchNorm * (8.5 * Math.PI / 180) * tune.nodScale));
	const rollRad = Math.max(-.45, Math.min(.45, rollDeg * Math.PI / 180 * tune.rollScale));
	const blinkBase = clamp01((_pose$blink = pose.blink) !== null && _pose$blink !== void 0 ? _pose$blink : 0);
	const blinkL = clamp01((_pose$blinkLeft = pose.blinkLeft) !== null && _pose$blinkLeft !== void 0 ? _pose$blinkLeft : blinkBase);
	const blinkR = clamp01((_pose$blinkRight = pose.blinkRight) !== null && _pose$blinkRight !== void 0 ? _pose$blinkRight : blinkBase);
	const smile = clamp01((_pose$smile = pose.smile) !== null && _pose$smile !== void 0 ? _pose$smile : 0);
	const gazeX = Math.max(-1, Math.min(1, (_pose$gazeX = pose.gazeX) !== null && _pose$gazeX !== void 0 ? _pose$gazeX : 0));
	const gazeY = Math.max(-1, Math.min(1, (_pose$gazeY = pose.gazeY) !== null && _pose$gazeY !== void 0 ? _pose$gazeY : 0));
	const browLift = Math.max(-1, Math.min(1, (_pose$browLift = pose.browLift) !== null && _pose$browLift !== void 0 ? _pose$browLift : 0));
	const breath = Math.sin((_pose$breathPhase = pose.breathPhase) !== null && _pose$breathPhase !== void 0 ? _pose$breathPhase : rigState ? rigState.timeSec * 2.2 : 0);
	const vA = clamp01((_pose$vowels$A = (_pose$vowels = pose.vowels) === null || _pose$vowels === void 0 ? void 0 : _pose$vowels.A) !== null && _pose$vowels$A !== void 0 ? _pose$vowels$A : 0);
	const vI = clamp01((_pose$vowels$I = (_pose$vowels2 = pose.vowels) === null || _pose$vowels2 === void 0 ? void 0 : _pose$vowels2.I) !== null && _pose$vowels$I !== void 0 ? _pose$vowels$I : 0);
	const vU = clamp01((_pose$vowels$U = (_pose$vowels3 = pose.vowels) === null || _pose$vowels3 === void 0 ? void 0 : _pose$vowels3.U) !== null && _pose$vowels$U !== void 0 ? _pose$vowels$U : 0);
	const vE = clamp01((_pose$vowels$E = (_pose$vowels4 = pose.vowels) === null || _pose$vowels4 === void 0 ? void 0 : _pose$vowels4.E) !== null && _pose$vowels$E !== void 0 ? _pose$vowels$E : 0);
	const vO = clamp01((_pose$vowels$O = (_pose$vowels5 = pose.vowels) === null || _pose$vowels5 === void 0 ? void 0 : _pose$vowels5.O) !== null && _pose$vowels$O !== void 0 ? _pose$vowels$O : 0);
	const totalOpen = clamp01(vA * .95 + vO * .8 + vE * .55 + vU * .35 + vI * .25);
	const turnCos = Math.cos(turnRad);
	const turnSin = Math.sin(turnRad);
	const tiltCos = Math.cos(tiltRad);
	const tiltSin = Math.sin(tiltRad);
	const rollCos = Math.cos(rollRad);
	const rollSin = Math.sin(rollRad);
	const { faceCx, faceCy, faceRx, faceRy, eyeCy, mouthCx, mouthCy, mouthSpanX, chinY, crownY } = measureBundleAnatomicalFrame25D(bundle);
	const nodCy = faceCy + .45 * faceRy;
	const nodRadius = 1.45 * faceRy;
	const [eyeLx, eyeLy] = bundle.leftEyeCenter;
	const [eyeRx, eyeRy] = bundle.rightEyeCenter;
	const [sclRx, sclRy] = bundle.scleraRadii;
	const maxGazeDx = sclRx * .34 * tune.eyeGazeScale;
	const maxGazeDyL = sclRy * .3 * (1 - blinkL * .88) * tune.eyeGazeScale;
	const maxGazeDyR = sclRy * .3 * (1 - blinkR * .88) * tune.eyeGazeScale;
	const antiConv = Math.abs(turnSin) * sclRx * .08 * tune.eyeGazeScale;
	const results = outLayerPositions !== null && outLayerPositions !== void 0 ? outLayerPositions : bundle.layers.map((l) => new Float32Array(l.vertexCount * 2));
	for (let li = 0; li < bundle.layers.length; li++) {
		const layer = bundle.layers[li];
		let out = results[li];
		if (!out || out.length !== layer.vertexCount * 2) {
			out = new Float32Array(layer.vertexCount * 2);
			results[li] = out;
		}
		const rest = layer.restPositions;
		const weights = layer.deformWeights;
		const morphs = layer.vowelMorphs;
		const eyeMorphs = layer.eyeMorphs;
		const smileMorph = layer.smileMorph;
		const isMouth = layer.role === "mouth";
		const isFaceSkin = layer.id === "face_base" || layer.role === "skull" && layer.id !== "ears" && layer.id !== "nose";
		for (let v = 0; v < layer.vertexCount; v++) {
			const rxRest = rest[v * 2];
			const ryRest = rest[v * 2 + 1];
			let x = rxRest;
			let y = ryRest;
			const skullW = weights[v * 4];
			const jawW = weights[v * 4 + 1];
			const strandId = Math.round(weights[v * 4 + 2]);
			const strandT = weights[v * 4 + 3];
			if (morphs) {
				const mdx = morphs.A[v * 2] * vA + morphs.I[v * 2] * vI + morphs.U[v * 2] * vU + morphs.E[v * 2] * vE + morphs.O[v * 2] * vO;
				const mdy = morphs.A[v * 2 + 1] * vA + morphs.I[v * 2 + 1] * vI + morphs.U[v * 2 + 1] * vU + morphs.E[v * 2 + 1] * vE + morphs.O[v * 2 + 1] * vO;
				if (isMouth) {
					x = mouthCx + (rxRest + mdx - mouthCx) * tune.mouthWidthScale;
					y = ryRest + mdy * tune.mouthOpenScale;
				} else {
					x += mdx;
					y += mdy;
				}
			}
			if (smileMorph && smile > 0) {
				x += smileMorph[v * 2] * smile * (isMouth ? tune.mouthWidthScale : 1);
				y += smileMorph[v * 2 + 1] * smile;
			}
			if (eyeMorphs) {
				x += eyeMorphs.blinkLeft[v * 2] * blinkL + eyeMorphs.blinkRight[v * 2] * blinkR;
				y += eyeMorphs.blinkLeft[v * 2 + 1] * blinkL + eyeMorphs.blinkRight[v * 2 + 1] * blinkR;
				if (eyeMorphs.smile && smile > 0) {
					x += eyeMorphs.smile[v * 2] * smile;
					y += eyeMorphs.smile[v * 2 + 1] * smile;
				}
			}
			const midEyeX = (eyeLx + eyeRx) * .5;
			if (layer.role === "sclera") {
				const isLeft = x < midEyeX;
				const ey = isLeft ? eyeLy : eyeRy;
				const bEye = isLeft ? blinkL : blinkR;
				y = ey + (y - ey) * (1 - bEye * .88);
			} else if (layer.role === "iris-l" || layer.role === "iris-r" || layer.role === "catchlight") {
				const gazeW = eyeMorphs ? strandT : 1;
				if (gazeW > .01) {
					const isLeft = layer.role === "iris-l" || layer.role === "catchlight" && x < midEyeX;
					const cy = isLeft ? eyeLy : eyeRy;
					const bEye = isLeft ? blinkL : blinkR;
					const maxDy = isLeft ? maxGazeDyL : maxGazeDyR;
					const parallaxMul = layer.role === "catchlight" ? 1.16 : 1;
					const gx = (gazeX * maxGazeDx * parallaxMul + (isLeft ? -antiConv : antiConv)) * gazeW;
					const gy = gazeY * maxDy * parallaxMul * gazeW;
					x += gx;
					y = cy + (y - cy + gy) * (1 - bEye * .9 * gazeW);
				}
			} else if (layer.role === "brows") {
				const bEye = x < midEyeX ? blinkL : blinkR;
				y += (browLift * .095 - bEye * .042) * faceRy * tune.browScale;
			}
			if (jawW > 0) {
				const jawAmp = isMouth ? .01 * faceRy : .024 * faceRy;
				y -= totalOpen * jawAmp * jawW * tune.jawDrop * tune.mouthOpenScale;
			}
			const bodyW = 1 - skullW;
			const bx = x + turnSin * .14 * faceRx * bodyW * tune.bodyFollow;
			const by = y + breath * .032 * faceRy * bodyW * (1 - strandT * .5) * tune.bodyFollow;
			let hx = x;
			let hy = y;
			if (skullW > 0) {
				const lx = x - faceCx;
				const u = lx / faceRx;
				const u2 = u * u;
				const lyNod = y - nodCy;
				const wNod = lyNod / nodRadius;
				const w2 = wNod * wNod;
				const rim = Math.max(0, Math.min(1, 1 - u2));
				let depth = .3;
				let relief = 0;
				let nodRelief = 0;
				let nodSide = .6;
				if (layer.id === "ears") {
					depth = .24;
					relief = -.06;
					nodRelief = 0;
					nodSide = .6;
				} else if (layer.id === "nose") {
					const downT = clamp01((eyeCy - y) / Math.max(1e-4, eyeCy - mouthCy));
					depth = .68;
					relief = .15 + .28 * downT;
					nodRelief = .34;
					nodSide = .6;
				} else if (layer.role === "sclera" || layer.role === "iris-l" || layer.role === "iris-r" || layer.role === "catchlight") {
					depth = .66;
					relief = .14;
					nodRelief = .32;
					nodSide = .22;
				} else if (layer.role === "brows") {
					depth = .68;
					relief = .19;
					nodRelief = .34;
					nodSide = .45;
				} else if (isMouth) {
					depth = .64;
					relief = -.04;
					nodRelief = .28;
					nodSide = .55;
				} else if (layer.role === "hair-front") {
					const crownT = smoothstep(0, .52, strandT);
					depth = .3 + .42 * crownT;
					relief = .04 + .12 * crownT;
					nodRelief = .26;
					nodSide = .5;
				} else if (layer.role === "hair-back") {
					const crownShare = 1 - smoothstep(crownY, eyeCy - .2 * faceRy, y);
					depth = -.46 * (1 - crownShare) + .3 * crownShare;
					relief = -.06 * (1 - crownShare);
					nodRelief = .26 * crownShare - .12 * (1 - crownShare);
					nodSide = .55;
				} else if (isFaceSkin) {
					const chinBump = smoothstep(mouthCy, chinY, y) * Math.exp(-((u / .48) ** 2));
					depth = .3;
					relief = .22 * chinBump;
					nodRelief = 0;
					nodSide = .6;
				}
				const zt = faceRx * (depth * softSqrt25D(1 - u2, .12) + relief * rim) * tune.depthParallax;
				const zn = (nodRadius * .46 * softSqrt25D(1 - w2, .1) * softSqrt25D(1 - nodSide * u2, .12) + faceRx * nodRelief) * tune.depthParallax;
				const shiftX = .16 * faceRx * yawNorm * tune.turnScale;
				let dx = lx * (turnCos - 1) + zt * turnSin + shiftX + lyNod * tiltSin * turnSin * .35;
				let dy = lyNod * (tiltCos - 1) + zn * tiltSin;
				if (isFaceSkin) {
					const vCheek = (eyeCy - y) / Math.max(1e-4, eyeCy - chinY);
					const yawSign = turnRad >= 0 ? 1 : -1;
					const farU = Math.max(0, Math.min(1.2, yawSign * u));
					dx += .15 * faceRx * turnSin * farU * farU * Math.exp(-(((vCheek - .55) / .28) ** 2)) * tune.cheekProfile;
					if (Math.abs(turnRad) > 1e-5) {
						const nearU = -yawSign * u;
						const widen = Math.hypot(turnCos, 1.22 * turnSin) - turnCos;
						const hold = 1 - smoothstep(mouthCy, chinY, y);
						dx += -yawSign * faceRx * widen * hold * smoothstep(.3, .85, nearU) * tune.cheekProfile;
					}
					const chinShare = smoothstep(mouthCy + .08 * faceRy, chinY, y);
					const hangShare = 1 - smoothstep(chinY, chinY - .5 * faceRy, y);
					const acrossChin = Math.exp(-((u / 1.1) ** 2));
					if (pitchNorm > 0) dy += pitchNorm * faceRy * .025 * chinShare * hangShare * acrossChin * tune.nodScale;
					const jawWiden = (pitchNorm >= 0 ? .12 : .05) * pitchNorm * smoothstep(.55, .98, vCheek) * tune.nodScale;
					dx += Math.max(-faceRx, Math.min(faceRx, lx)) * jawWiden * hangShare;
				} else if (layer.id === "ears" && Math.abs(turnRad) > 1e-5) {
					const yawSign = turnRad >= 0 ? 1 : -1;
					if (lx * turnRad > 0) dx += -yawSign * .2 * faceRx * Math.abs(turnSin) * tune.depthParallax;
					else {
						const widen = Math.hypot(turnCos, 1.22 * turnSin) - turnCos;
						dx += -yawSign * faceRx * widen * tune.cheekProfile;
					}
				} else if (isMouth) dx += .06 * mouthSpanX * turnSin * tune.depthParallax;
				const rx0 = x + dx - faceCx;
				const ry0 = y + dy - chinY;
				hx = faceCx + (rx0 * rollCos - ry0 * rollSin);
				hy = chinY + (rx0 * rollSin + ry0 * rollCos) + breath * .024 * faceRy * tune.bodyFollow;
			}
			let fx = bx * bodyW + hx * skullW;
			let fy = by * bodyW + hy * skullW;
			if (strandId >= 0 && strandId < 6 && strandT > 0) {
				var _pose$windX2;
				const theta = rigState ? rigState.strandAngle[strandId] : ((_pose$windX2 = pose.windX) !== null && _pose$windX2 !== void 0 ? _pose$windX2 : 0) * .28 - rollRad * .4;
				const bend = strandT * strandT;
				const swayUnit = Math.max(.1, Math.min(.2, faceRx * .72)) * tune.hairSway;
				fx += Math.sin(theta) * swayUnit * bend;
				fy -= (1 - Math.cos(theta)) * (swayUnit * .5) * bend;
			}
			out[v * 2] = fx;
			out[v * 2 + 1] = fy;
		}
	}
	return results;
}
function computeMeshBoundsAndFoldCount(positions, indices) {
	let minX = 1e400;
	let minY = 1e400;
	let maxX = -1e400;
	let maxY = -1e400;
	for (let i = 0; i < positions.length; i += 2) {
		const x = positions[i];
		const y = positions[i + 1];
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	let foldedTriangles = 0;
	let totalArea = 0;
	for (let i = 0; i < indices.length; i += 3) {
		const ia = indices[i] * 2;
		const ib = indices[i + 1] * 2;
		const ic = indices[i + 2] * 2;
		const ax = positions[ia];
		const ay = positions[ia + 1];
		const bx = positions[ib];
		const by = positions[ib + 1];
		const cx = positions[ic];
		const cy = positions[ic + 1];
		const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (cross <= -1e-7) foldedTriangles++;
		totalArea += cross * .5;
	}
	return {
		minX,
		minY,
		maxX,
		maxY,
		foldedTriangles,
		totalArea
	};
}
/**
* Runs 12 automated geometric, anatomical-containment, vowel-monotonicity, and extreme-pose
* (`yaw ±30°`, `pitch ±20°`, `mouth 'A' = 1.0`, `hairWhip + blink`) non-foldover QA gates,
* plus Gate 13 (`13-reference-rest-pose-alignment`) silhouette IoU & RGB consistency check when `referenceImage` is supplied.
*/
function verifyPortraitBundle25D(bundle, options = {}) {
	var _mouthEntry$mesh$vert;
	const gates = [];
	const byId = /* @__PURE__ */ new Map();
	bundle.layers.forEach((mesh, idx) => byId.set(mesh.id, {
		idx,
		mesh
	}));
	const corePresent = PORTRAIT_LAYERS_25D.every((spec) => byId.has(spec.id));
	const canonicalRank = /* @__PURE__ */ new Map();
	PORTRAIT_EXTENDED_LAYERS_25D.forEach((spec, idx) => canonicalRank.set(spec.id, idx));
	let prevRank = -1;
	let monotonicZ = bundle.layers.length >= PORTRAIT_LAYERS_25D.length;
	for (let i = 0; i < bundle.layers.length; i++) {
		const l = bundle.layers[i];
		const rank = canonicalRank.get(l.id);
		if (rank === void 0 || rank <= prevRank || l.zOrder !== i) {
			monotonicZ = false;
			break;
		}
		prevRank = rank;
	}
	const allPresent = corePresent && monotonicZ;
	const optionalExtras = bundle.layers.map((l) => l.id).filter((id) => id === "ears" || id === "nose");
	gates.push({
		id: "01-layer-completeness-and-zorder",
		passed: allPresent,
		detail: `layers=${bundle.layers.length}/${PORTRAIT_LAYERS_25D.length}${optionalExtras.length > 0 ? ` (+${optionalExtras.join(",")})` : ""}`
	});
	const atlasOk = bundle.atlasWidth > 0 && bundle.atlasHeight > 0 && bundle.atlasWidth <= 4096 && bundle.atlasHeight <= 4096 && bundle.atlasRgba.length === bundle.atlasWidth * bundle.atlasHeight * 4;
	gates.push({
		id: "02-atlas-gpu-bounds",
		passed: atlasOk,
		detail: `atlas=${bundle.atlasWidth}x${bundle.atlasHeight}`
	});
	let restFolded = 0;
	let totalTris = 0;
	for (const l of bundle.layers) {
		const st = computeMeshBoundsAndFoldCount(l.restPositions, l.indices);
		restFolded += st.foldedTriangles;
		totalTris += l.indices.length / 3;
	}
	gates.push({
		id: "03-rest-mesh-positive-jacobians",
		passed: restFolded === 0 && totalTris >= 34,
		detail: `triangles=${totalTris}, invertedAtRest=${restFolded}`
	});
	let uvOut = 0;
	for (const l of bundle.layers) for (let i = 0; i < l.uvs.length; i++) {
		const u = l.uvs[i];
		if (!(u >= 0 && u <= 1)) uvOut++;
	}
	gates.push({
		id: "04-atlas-uv-containment",
		passed: uvOut === 0,
		detail: `outOfBoundsUvs=${uvOut}`
	});
	const pitchUpPos = evaluatePortraitPoseDeform25D(bundle, {
		pitchDeg: 20,
		yawDeg: 30
	});
	const neckEntry = byId.get("neck");
	const faceEntry = byId.get("face_base");
	const torsoEntry = byId.get("torso");
	let neckSeamOk = false;
	if (neckEntry && faceEntry && torsoEntry) {
		const nb = computeMeshBoundsAndFoldCount(pitchUpPos[neckEntry.idx], neckEntry.mesh.indices);
		const fb = computeMeshBoundsAndFoldCount(pitchUpPos[faceEntry.idx], faceEntry.mesh.indices);
		const tb = computeMeshBoundsAndFoldCount(pitchUpPos[torsoEntry.idx], torsoEntry.mesh.indices);
		neckSeamOk = nb.maxY > fb.minY + .015 && nb.minY < tb.maxY - .015;
	}
	gates.push({
		id: "05-neck-chin-collar-seam-overlap",
		passed: neckSeamOk,
		detail: neckSeamOk ? "continuous overlap at pitch=+20deg, yaw=+30deg" : "neck detached gap detected"
	});
	const gazePos = evaluatePortraitPoseDeform25D(bundle, {
		yawDeg: 28,
		gazeX: 1,
		gazeY: 1
	});
	const sclEntry = byId.get("eye_sclera");
	const irLEntry = byId.get("iris_left");
	const irREntry = byId.get("iris_right");
	let irisContained = false;
	let binocularOk = false;
	if (sclEntry && irLEntry && irREntry) {
		const sb = computeMeshBoundsAndFoldCount(gazePos[sclEntry.idx], sclEntry.mesh.indices);
		const lb = computeMeshBoundsAndFoldCount(gazePos[irLEntry.idx], irLEntry.mesh.indices);
		const rb = computeMeshBoundsAndFoldCount(gazePos[irREntry.idx], irREntry.mesh.indices);
		const lCx = (lb.minX + lb.maxX) * .5;
		const rCx = (rb.minX + rb.maxX) * .5;
		const restEyeSep = Math.max(.06, bundle.rightEyeCenter[0] - bundle.leftEyeCenter[0]);
		const minYawEyeSep = Math.min(.12, Math.max(.04, restEyeSep * .68));
		irisContained = lb.minX >= sb.minX - .03 && rb.maxX <= sb.maxX + .03;
		binocularOk = rCx - lCx >= minYawEyeSep;
	}
	gates.push({
		id: "06-sclera-iris-gaze-containment",
		passed: irisContained,
		detail: `contained=${irisContained}`
	});
	gates.push({
		id: "07-binocular-anti-convergence",
		passed: binocularOk,
		detail: `nonCrossEyed=${binocularOk}`
	});
	const rigState = createPortraitRigState25D();
	stepPortraitPhysics25D(rigState, {
		yawDeg: 30,
		rollDeg: -14,
		windX: 1
	}, 1 / 30);
	const stressPoses = [
		{
			yawDeg: 30,
			pitchDeg: 12,
			vowels: { A: 1 }
		},
		{
			yawDeg: -30,
			pitchDeg: -12,
			vowels: { O: 1 }
		},
		{
			pitchDeg: 20,
			gazeY: 1
		},
		{
			pitchDeg: -20,
			gazeY: -1
		},
		{
			rollDeg: 15,
			blink: 1,
			vowels: { I: 1 }
		},
		{
			yawDeg: -24,
			rollDeg: -14,
			windX: 1,
			vowels: { E: 1 }
		}
	];
	let extremeFolded = 0;
	for (const sp of stressPoses) {
		const def = evaluatePortraitPoseDeform25D(bundle, sp, rigState);
		for (let li = 0; li < bundle.layers.length; li++) extremeFolded += computeMeshBoundsAndFoldCount(def[li], bundle.layers[li].indices).foldedTriangles;
	}
	gates.push({
		id: "08-extreme-pose-zero-triangle-foldover",
		passed: extremeFolded === 0,
		detail: `stressPoses=${stressPoses.length}, foldedTriangles=${extremeFolded}`
	});
	const mouthEntry = byId.get("mouth");
	let vowelOk = false;
	if (mouthEntry && mouthEntry.mesh.vowelMorphs && mouthEntry.mesh.vertexCount >= 21) {
		const restB = computeMeshBoundsAndFoldCount(mouthEntry.mesh.restPositions, mouthEntry.mesh.indices);
		const posA = evaluatePortraitPoseDeform25D(bundle, { vowels: { A: 1 } })[mouthEntry.idx];
		const posI = evaluatePortraitPoseDeform25D(bundle, { vowels: { I: 1 } })[mouthEntry.idx];
		const posU = evaluatePortraitPoseDeform25D(bundle, { vowels: { U: 1 } })[mouthEntry.idx];
		const bA = computeMeshBoundsAndFoldCount(posA, mouthEntry.mesh.indices);
		const bI = computeMeshBoundsAndFoldCount(posI, mouthEntry.mesh.indices);
		const bU = computeMeshBoundsAndFoldCount(posU, mouthEntry.mesh.indices);
		const hRest = restB.maxY - restB.minY;
		const hA = bA.maxY - bA.minY;
		const wI = bI.maxX - bI.minX;
		const wU = bU.maxX - bU.minX;
		vowelOk = hA > hRest * 1.45 && wI > wU * 1.35;
	}
	gates.push({
		id: "09-five-vowel-viseme-kinematics",
		passed: vowelOk,
		detail: `mouthVertices=${(_mouthEntry$mesh$vert = mouthEntry === null || mouthEntry === void 0 ? void 0 : mouthEntry.mesh.vertexCount) !== null && _mouthEntry$mesh$vert !== void 0 ? _mouthEntry$mesh$vert : 0}, distinctVowels=${vowelOk}`
	});
	let blinkOk = false;
	if (sclEntry) {
		const restScl = computeMeshBoundsAndFoldCount(sclEntry.mesh.restPositions, sclEntry.mesh.indices);
		const shutScl = computeMeshBoundsAndFoldCount(evaluatePortraitPoseDeform25D(bundle, { blink: 1 })[sclEntry.idx], sclEntry.mesh.indices);
		blinkOk = (shutScl.maxY - shutScl.minY) / Math.max(1e-5, restScl.maxY - restScl.minY) <= .2 && shutScl.foldedTriangles === 0;
	}
	gates.push({
		id: "10-blink-closure-cleanliness",
		passed: blinkOk,
		detail: `cleanClosure=${blinkOk}`
	});
	const sA = createPortraitRigState25D();
	const frame0 = evaluatePortraitPoseDeform25D(bundle, { yawDeg: 10 }, sA).map((a) => new Float32Array(a));
	for (let k = 0; k < 45; k++) stepPortraitPhysics25D(sA, {
		yawDeg: Math.sin(k * .3) * 28,
		windX: .8
	}, 1 / 60);
	resetPortraitRigState25D(sA);
	const frameReset = evaluatePortraitPoseDeform25D(bundle, { yawDeg: 10 }, sA);
	let maxResetErr = 0;
	for (let li = 0; li < frame0.length; li++) for (let j = 0; j < frame0[li].length; j++) {
		const err = Math.abs(frame0[li][j] - frameReset[li][j]);
		if (err > maxResetErr) maxResetErr = err;
	}
	gates.push({
		id: "11-deterministic-video-reset",
		passed: maxResetErr <= 1e-6,
		detail: `maxResetError=${maxResetErr.toExponential(2)}`
	});
	let bledNeighbors = 0;
	let checkedNeighbors = 0;
	const aw = bundle.atlasWidth;
	const ah = bundle.atlasHeight;
	const argba = bundle.atlasRgba;
	for (let y = 1; y < ah - 1; y += 2) for (let x = 1; x < aw - 1; x += 2) {
		const i4 = (y * aw + x) * 4;
		if (argba[i4 + 3] !== 0) continue;
		if (argba[i4 + 7] >= 128) {
			checkedNeighbors++;
			if (argba[i4] + argba[i4 + 1] + argba[i4 + 2] > 0) bledNeighbors++;
		}
	}
	const bleedRatio = checkedNeighbors === 0 ? 1 : bledNeighbors / checkedNeighbors;
	gates.push({
		id: "12-rgba-edge-bleed-hygiene",
		passed: bleedRatio >= .85,
		detail: `bledRatio=${(bleedRatio * 100).toFixed(1)}% (${bledNeighbors}/${checkedNeighbors})`
	});
	if (options.referenceImage && options.referenceImage.width > 0 && options.referenceImage.height > 0) {
		var _hairFY$, _hairBY$, _options$minReference;
		const evalSize = 128;
		const refGrid = buildReferenceRegistrationGrid25D(normalizeReferencePortrait25D(options.referenceImage, evalSize), evalSize);
		const restRender = renderPortraitPoseRgba25D(bundle, {}, {
			width: evalSize,
			height: evalSize
		});
		let inter = 0;
		let union = 0;
		let refFgTotal = 0;
		let rgbMatchSum = 0;
		let rgbCount = 0;
		for (let i = 0; i < 16384; i++) {
			const refOn = refGrid.fg[i] !== 0;
			const renOn = restRender.rgba[i * 4 + 3] >= 48;
			if (refOn) refFgTotal++;
			if (refOn && renOn) {
				inter++;
				const diff = (Math.abs(restRender.rgba[i * 4] - refGrid.r[i]) + Math.abs(restRender.rgba[i * 4 + 1] - refGrid.g[i]) + Math.abs(restRender.rgba[i * 4 + 2] - refGrid.b[i])) / 765;
				rgbMatchSum += 1 - diff;
				rgbCount++;
			}
			if (refOn || renOn) union++;
		}
		let refMinX = evalSize;
		let refMaxX = -1;
		let refMinY = evalSize;
		let refMaxY = -1;
		for (let y = 0; y < evalSize; y++) for (let x = 0; x < evalSize; x++) if (refGrid.fg[y * evalSize + x] !== 0) {
			if (x < refMinX) refMinX = x;
			if (x > refMaxX) refMaxX = x;
			if (y < refMinY) refMinY = y;
			if (y > refMaxY) refMaxY = y;
		}
		let headRefCnt = 0;
		let headHitCnt = 0;
		let headRgbSum = 0;
		if (refMaxY > refMinY + 16 && refMaxX > refMinX + 16) {
			const refW = refMaxX - refMinX + 1;
			const refH = refMaxY - refMinY + 1;
			const hx0 = Math.max(0, Math.floor((refMinX + refMaxX) * .5 - refW * .16));
			const hx1 = Math.min(127, Math.ceil((refMinX + refMaxX) * .5 + refW * .16));
			const hy0 = Math.max(0, Math.floor(refMinY + refH * .06));
			const hy1 = Math.min(127, Math.ceil(refMinY + refH * .36));
			for (let y = hy0; y <= hy1; y++) for (let x = hx0; x <= hx1; x++) {
				const i = y * evalSize + x;
				if (refGrid.fg[i] !== 0) {
					headRefCnt++;
					if (restRender.rgba[i * 4 + 3] >= 48) {
						headHitCnt++;
						const diff = (Math.abs(restRender.rgba[i * 4] - refGrid.r[i]) + Math.abs(restRender.rgba[i * 4 + 1] - refGrid.g[i]) + Math.abs(restRender.rgba[i * 4 + 2] - refGrid.b[i])) / 765;
						headRgbSum += 1 - diff;
					}
				}
			}
		}
		const iou = union > 0 ? inter / union : 0;
		const rgbSim = rgbCount > 0 ? rgbMatchSum / rgbCount : 0;
		const headRecall = headRefCnt > 16 ? headHitCnt / headRefCnt : 1;
		const headRgbSim = headHitCnt > 16 ? headRgbSum / headHitCnt : rgbSim;
		const layerBoundsY = (id) => {
			const l = bundle.layers.find((x) => x.id === id);
			if (!l || l.vertexCount < 3) return null;
			let minY = 1e400;
			let maxY = -1e400;
			for (let v = 0; v < l.vertexCount; v++) {
				const y = l.restPositions[v * 2 + 1];
				if (y < minY) minY = y;
				if (y > maxY) maxY = y;
			}
			return Number.isFinite(minY) ? [minY, maxY] : null;
		};
		const faceY = layerBoundsY("face_base");
		const hairFY = layerBoundsY("front_hair");
		const hairBY = layerBoundsY("back_hair");
		const torsoY = layerBoundsY("torso");
		const hairCrownMaxY = Math.max((_hairFY$ = hairFY === null || hairFY === void 0 ? void 0 : hairFY[1]) !== null && _hairFY$ !== void 0 ? _hairFY$ : -2, (_hairBY$ = hairBY === null || hairBY === void 0 ? void 0 : hairBY[1]) !== null && _hairBY$ !== void 0 ? _hairBY$ : -2);
		const faceAboveTorsoOk = !faceY || !torsoY || (faceY[0] + faceY[1]) * .5 > (torsoY[0] + torsoY[1]) * .5 + .22;
		const faceUnderHairOk = !faceY || hairCrownMaxY < -1 || faceY[1] <= hairCrownMaxY + .11;
		const hasDistinctBg = refFgTotal > 64 && refFgTotal < 15728.64;
		const minIou = (_options$minReference = options.minReferenceIoU) !== null && _options$minReference !== void 0 ? _options$minReference : .72;
		const alignOk = (hasDistinctBg ? iou >= minIou && rgbSim >= .75 : rgbSim >= .75) && headRecall >= .86 && headRgbSim >= .75 && faceAboveTorsoOk && faceUnderHairOk;
		gates.push({
			id: "13-reference-rest-pose-alignment",
			passed: alignOk,
			detail: `silhouetteIoU=${(iou * 100).toFixed(1)}% (min ${(minIou * 100).toFixed(0)}%), rgbSimilarity=${(rgbSim * 100).toFixed(1)}%, headRecall=${(headRecall * 100).toFixed(1)}%, crownOk=${faceUnderHairOk && faceAboveTorsoOk}`
		});
	}
	const passedCount = gates.filter((g) => g.passed).length;
	return {
		passed: passedCount === gates.length,
		passedCount,
		totalGates: gates.length,
		gates
	};
}
/**
* Software scanline barycentric bilinear rasterizer for `PortraitBundle25D` — renders any pose
* to RGBA8 in pure TypeScript (`0` GPU / browser required) for visual QA contact sheets & headless tests.
*/
function renderPortraitPoseRgba25D(bundle, pose = {}, options = {}) {
	var _options$width, _options$height;
	const outW = Math.max(64, Math.round((_options$width = options.width) !== null && _options$width !== void 0 ? _options$width : 256));
	const outH = Math.max(64, Math.round((_options$height = options.height) !== null && _options$height !== void 0 ? _options$height : 256));
	const out = new Uint8ClampedArray(outW * outH * 4);
	if (options.backgroundRgba) for (let i = 0; i < outW * outH; i++) {
		out[i * 4] = options.backgroundRgba[0];
		out[i * 4 + 1] = options.backgroundRgba[1];
		out[i * 4 + 2] = options.backgroundRgba[2];
		out[i * 4 + 3] = options.backgroundRgba[3];
	}
	const deformed = evaluatePortraitPoseDeform25D(bundle, pose, options.rigState);
	const aw = bundle.atlasWidth;
	const ah = bundle.atlasHeight;
	const tex = bundle.atlasRgba;
	for (let li = 0; li < bundle.layers.length; li++) {
		const layer = bundle.layers[li];
		const pos = deformed[li];
		const uvs = layer.uvs;
		const idx = layer.indices;
		for (let ti = 0; ti < idx.length; ti += 3) {
			const ia = idx[ti];
			const ib = idx[ti + 1];
			const ic = idx[ti + 2];
			const ax = (pos[ia * 2] * .5 + .5) * outW;
			const ay = (.5 - pos[ia * 2 + 1] * .5) * outH;
			const bx = (pos[ib * 2] * .5 + .5) * outW;
			const by = (.5 - pos[ib * 2 + 1] * .5) * outH;
			const cx = (pos[ic * 2] * .5 + .5) * outW;
			const cy = (.5 - pos[ic * 2 + 1] * .5) * outH;
			const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
			if (Math.abs(denom) < 1e-5) continue;
			const invDenom = 1 / denom;
			const minPx = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
			const maxPx = Math.min(outW - 1, Math.ceil(Math.max(ax, bx, cx)));
			const minPy = Math.max(0, Math.floor(Math.min(ay, by, cy)));
			const maxPy = Math.min(outH - 1, Math.ceil(Math.max(ay, by, cy)));
			const ua = uvs[ia * 2];
			const va = uvs[ia * 2 + 1];
			const ub = uvs[ib * 2];
			const vb = uvs[ib * 2 + 1];
			const uc = uvs[ic * 2];
			const vc = uvs[ic * 2 + 1];
			for (let py = minPy; py <= maxPy; py++) {
				const sy = py + .5;
				for (let px = minPx; px <= maxPx; px++) {
					const sx = px + .5;
					const w0 = ((by - cy) * (sx - cx) + (cx - bx) * (sy - cy)) * invDenom;
					const w1 = ((cy - ay) * (sx - cx) + (ax - cx) * (sy - cy)) * invDenom;
					const w2 = 1 - w0 - w1;
					if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
					const u = clamp01(w0 * ua + w1 * ub + w2 * uc) * (aw - 1);
					const v = clamp01(w0 * va + w1 * vb + w2 * vc) * (ah - 1);
					const x0 = Math.floor(u);
					const y0 = Math.floor(v);
					const x1 = Math.min(aw - 1, x0 + 1);
					const y1 = Math.min(ah - 1, y0 + 1);
					const fx = u - x0;
					const fy = v - y0;
					const i00 = (y0 * aw + x0) * 4;
					const i10 = (y0 * aw + x1) * 4;
					const i01 = (y1 * aw + x0) * 4;
					const i11 = (y1 * aw + x1) * 4;
					const sa = ((tex[i00 + 3] * (1 - fx) + tex[i10 + 3] * fx) * (1 - fy) + (tex[i01 + 3] * (1 - fx) + tex[i11 + 3] * fx) * fy) / 255;
					if (sa <= .004) continue;
					const sr = (tex[i00] * (1 - fx) + tex[i10] * fx) * (1 - fy) + (tex[i01] * (1 - fx) + tex[i11] * fx) * fy;
					const sg = (tex[i00 + 1] * (1 - fx) + tex[i10 + 1] * fx) * (1 - fy) + (tex[i01 + 1] * (1 - fx) + tex[i11 + 1] * fx) * fy;
					const sb = (tex[i00 + 2] * (1 - fx) + tex[i10 + 2] * fx) * (1 - fy) + (tex[i01 + 2] * (1 - fx) + tex[i11 + 2] * fx) * fy;
					const di = (py * outW + px) * 4;
					const da = out[di + 3] / 255;
					const outA = sa + da * (1 - sa);
					if (outA > 1e-5) {
						out[di] = Math.round((sr * sa + out[di] * da * (1 - sa)) / outA);
						out[di + 1] = Math.round((sg * sa + out[di + 1] * da * (1 - sa)) / outA);
						out[di + 2] = Math.round((sb * sa + out[di + 2] * da * (1 - sa)) / outA);
						out[di + 3] = Math.round(outA * 255);
					}
				}
			}
		}
	}
	return {
		width: outW,
		height: outH,
		rgba: out
	};
}
function downsampleRgba2xBoxFilter25D(src) {
	const dstW = Math.max(1, src.width >>> 1);
	const dstH = Math.max(1, src.height >>> 1);
	const out = new Uint8ClampedArray(dstW * dstH * 4);
	const sw = src.width;
	const s = src.rgba;
	for (let y = 0; y < dstH; y++) for (let x = 0; x < dstW; x++) {
		const i00 = (y * 2 * sw + x * 2) * 4;
		const i10 = i00 + 4;
		const i01 = i00 + sw * 4;
		const i11 = i01 + 4;
		const a00 = s[i00 + 3];
		const a10 = s[i10 + 3];
		const a01 = s[i01 + 3];
		const a11 = s[i11 + 3];
		const aSum = a00 + a10 + a01 + a11;
		const di = (y * dstW + x) * 4;
		if (aSum === 0) continue;
		out[di] = Math.round((s[i00] * a00 + s[i10] * a10 + s[i01] * a01 + s[i11] * a11) / aSum);
		out[di + 1] = Math.round((s[i00 + 1] * a00 + s[i10 + 1] * a10 + s[i01 + 1] * a01 + s[i11 + 1] * a11) / aSum);
		out[di + 2] = Math.round((s[i00 + 2] * a00 + s[i10 + 2] * a10 + s[i01 + 2] * a01 + s[i11 + 2] * a11) / aSum);
		out[di + 3] = Math.round(aSum * .25);
	}
	return {
		width: dstW,
		height: dstH,
		rgba: out
	};
}
/**
* Renders a crisp 2x-supersampled 6-pose extreme-angle & vowel QA contact sheet PNG
* (`REST`, `YAW+28 A`, `YAW-28 GAZE`, `BLINK VOWEL I`, `PITCH+18 O`, `HAIR WHIP`, default `384x384` per cell).
*/
function renderPortraitQaSheet25D(bundle, cellSize = 384) {
	const whipState = createPortraitRigState25D();
	stepPortraitPhysics25D(whipState, {
		yawDeg: -26,
		rollDeg: -14,
		windX: 1
	}, .05);
	const poses = [
		{
			label: "01 REST POSE",
			pose: {}
		},
		{
			label: "02 YAW+28 VOWEL A",
			pose: {
				yawDeg: 28,
				pitchDeg: 6,
				vowels: { A: .95 }
			}
		},
		{
			label: "03 YAW-28 GAZE",
			pose: {
				yawDeg: -28,
				gazeX: -.85,
				gazeY: .45,
				vowels: { E: .65 }
			}
		},
		{
			label: "04 BLINK VOWEL I",
			pose: {
				rollDeg: 10,
				blink: 1,
				browLift: .5,
				vowels: { I: .9 }
			}
		},
		{
			label: "05 PITCH+18 VOWEL O",
			pose: {
				pitchDeg: 18,
				gazeY: .6,
				vowels: { O: .95 }
			}
		},
		{
			label: "06 HAIR WHIP",
			pose: {
				yawDeg: -22,
				rollDeg: -12,
				windX: 1,
				vowels: { U: .8 }
			},
			state: whipState
		}
	];
	const ssSize = Math.min(1024, cellSize * 2);
	const cells = poses.map((p) => {
		const hi = renderPortraitPoseRgba25D(bundle, p.pose, {
			width: ssSize,
			height: ssSize,
			rigState: p.state
		});
		return {
			label: p.label,
			sprite: ssSize === cellSize * 2 ? downsampleRgba2xBoxFilter25D(hi) : hi
		};
	});
	return renderContactSheet(cells, {
		scale: 1,
		columns: 3,
		title: `2.5D AUTO-RIG QA - ${bundle.name.toUpperCase()}`
	});
}
function serializePortraitBundleJson25D(bundle, verification) {
	const round4 = (n) => Math.round(n * 1e4) / 1e4;
	return {
		format: "holt.portrait25d.v1",
		name: bundle.name,
		preset: bundle.preset,
		atlasWidth: bundle.atlasWidth,
		atlasHeight: bundle.atlasHeight,
		headPivot: bundle.headPivot,
		leftEyeCenter: bundle.leftEyeCenter,
		rightEyeCenter: bundle.rightEyeCenter,
		scleraRadii: bundle.scleraRadii,
		...bundle.tune && Object.keys(bundle.tune).length > 0 ? { tune: bundle.tune } : {},
		verification: verification !== null && verification !== void 0 ? verification : verifyPortraitBundle25D(bundle),
		layers: bundle.layers.map((l) => ({
			id: l.id,
			zOrder: l.zOrder,
			role: l.role,
			depthOffset: l.depthOffset,
			vertexCount: l.vertexCount,
			restPositions: Array.from(l.restPositions, round4),
			uvs: Array.from(l.uvs, round4),
			indices: Array.from(l.indices),
			deformWeights: Array.from(l.deformWeights, round4),
			...l.vowelMorphs ? { vowelMorphs: {
				A: Array.from(l.vowelMorphs.A, round4),
				I: Array.from(l.vowelMorphs.I, round4),
				U: Array.from(l.vowelMorphs.U, round4),
				E: Array.from(l.vowelMorphs.E, round4),
				O: Array.from(l.vowelMorphs.O, round4)
			} } : {},
			...l.smileMorph ? { smileMorph: Array.from(l.smileMorph, round4) } : {},
			...l.eyeMorphs ? { eyeMorphs: {
				blinkLeft: Array.from(l.eyeMorphs.blinkLeft, round4),
				blinkRight: Array.from(l.eyeMorphs.blinkRight, round4),
				...l.eyeMorphs.smile ? { smile: Array.from(l.eyeMorphs.smile, round4) } : {}
			} } : {}
		}))
	};
}
function deserializePortraitBundle25D(json, atlasRgba) {
	return {
		format: "holt.portrait25d.v1",
		name: json.name,
		preset: json.preset,
		atlasWidth: json.atlasWidth,
		atlasHeight: json.atlasHeight,
		atlasRgba,
		headPivot: json.headPivot,
		leftEyeCenter: json.leftEyeCenter,
		rightEyeCenter: json.rightEyeCenter,
		scleraRadii: json.scleraRadii,
		...json.tune ? { tune: json.tune } : {},
		layers: json.layers.map((l) => ({
			id: l.id,
			zOrder: l.zOrder,
			role: l.role,
			depthOffset: l.depthOffset,
			vertexCount: l.vertexCount,
			restPositions: new Float32Array(l.restPositions),
			uvs: new Float32Array(l.uvs),
			indices: new Uint16Array(l.indices),
			deformWeights: new Float32Array(l.deformWeights),
			...l.vowelMorphs ? { vowelMorphs: {
				A: new Float32Array(l.vowelMorphs.A),
				I: new Float32Array(l.vowelMorphs.I),
				U: new Float32Array(l.vowelMorphs.U),
				E: new Float32Array(l.vowelMorphs.E),
				O: new Float32Array(l.vowelMorphs.O)
			} } : {},
			...l.smileMorph ? { smileMorph: new Float32Array(l.smileMorph) } : {},
			...l.eyeMorphs ? { eyeMorphs: {
				blinkLeft: new Float32Array(l.eyeMorphs.blinkLeft),
				blinkRight: new Float32Array(l.eyeMorphs.blinkRight),
				...l.eyeMorphs.smile ? { smile: new Float32Array(l.eyeMorphs.smile) } : {}
			} } : {}
		}))
	};
}
function bleedTransparentTexelsInPlace25D(rgba, w, h, passes = 5) {
	const n = w * h;
	const seeded = new Uint8Array(n);
	for (let i = 0; i < n; i++) if (rgba[i * 4 + 3] >= 20) seeded[i] = 1;
	const next = new Uint8Array(seeded);
	for (let p = 0; p < passes; p++) {
		next.set(seeded);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const pi = y * w + x;
			if (seeded[pi]) continue;
			let rS = 0;
			let gS = 0;
			let bS = 0;
			let cnt = 0;
			for (let dy = -1; dy <= 1; dy++) {
				const ny = y + dy;
				if (ny < 0 || ny >= h) continue;
				for (let dx = -1; dx <= 1; dx++) {
					const nx = x + dx;
					if (nx < 0 || nx >= w) continue;
					const ni = ny * w + nx;
					if (!seeded[ni]) continue;
					const n4 = ni * 4;
					rS += rgba[n4];
					gS += rgba[n4 + 1];
					bS += rgba[n4 + 2];
					cnt++;
				}
			}
			if (cnt > 0) {
				const d4 = pi * 4;
				const br = Math.round(rS / cnt);
				const bg = Math.round(gS / cnt);
				const bb = Math.round(bS / cnt);
				const bump = br + bg + bb === 0 ? 1 : 0;
				rgba[d4] = br + bump;
				rgba[d4 + 1] = bg + bump;
				rgba[d4 + 2] = bb + bump;
				next[pi] = 1;
			}
		}
		seeded.set(next);
	}
	const mask = new Uint8Array(n);
	for (let i = 0; i < n; i++) mask[i] = rgba[i * 4 + 3] > 6 ? 1 : 0;
	return mask;
}
function sampleCleanedLayerBilinearAtWorld25D(layer, wx, wy, fallbackRgb) {
	const [x0, y0, x1, y1] = layer.worldRect;
	if (wx < x0 || wx > x1 || wy < y0 || wy > y1) return {
		rgb: fallbackRgb,
		alpha: 0
	};
	const spanX = Math.max(1e-5, x1 - x0);
	const spanY = Math.max(1e-5, y1 - y0);
	const u = clamp01((wx - x0) / spanX) * (layer.cropWidth - 1);
	const v = clamp01((y1 - wy) / spanY) * (layer.cropHeight - 1);
	const px0 = Math.floor(u);
	const py0 = Math.floor(v);
	const px1 = Math.min(layer.cropWidth - 1, px0 + 1);
	const py1 = Math.min(layer.cropHeight - 1, py0 + 1);
	const fx = u - px0;
	const fy = v - py0;
	const w = layer.cropWidth;
	const tex = layer.cropRgba;
	const i00 = (py0 * w + px0) * 4;
	const i10 = (py0 * w + px1) * 4;
	const i01 = (py1 * w + px0) * 4;
	const i11 = (py1 * w + px1) * 4;
	const a = (tex[i00 + 3] * (1 - fx) + tex[i10 + 3] * fx) * (1 - fy) + (tex[i01 + 3] * (1 - fx) + tex[i11 + 3] * fx) * fy;
	if (a < 24) return {
		rgb: fallbackRgb,
		alpha: a / 255
	};
	const r = (tex[i00] * (1 - fx) + tex[i10] * fx) * (1 - fy) + (tex[i01] * (1 - fx) + tex[i11] * fx) * fy;
	const g = (tex[i00 + 1] * (1 - fx) + tex[i10 + 1] * fx) * (1 - fy) + (tex[i01 + 1] * (1 - fx) + tex[i11 + 1] * fx) * fy;
	const b = (tex[i00 + 2] * (1 - fx) + tex[i10 + 2] * fx) * (1 - fy) + (tex[i01 + 2] * (1 - fx) + tex[i11 + 2] * fx) * fy;
	return {
		rgb: [
			Math.round(r),
			Math.round(g),
			Math.round(b)
		],
		alpha: a / 255
	};
}
function sampleAuxiliarySpriteBilinearAtWorld25D(aux, wx, wy) {
	const [u0, vTop, u1, vBot] = aux.placementBoxNorm;
	const x0 = u0 * 2 - 1;
	const x1 = u1 * 2 - 1;
	const y1 = 1 - vTop * 2;
	const y0 = 1 - vBot * 2;
	if (wx < x0 || wx > x1 || wy < y0 || wy > y1) return null;
	const u = clamp01((wx - x0) / Math.max(1e-5, x1 - x0)) * (aux.width - 1);
	const v = clamp01((y1 - wy) / Math.max(1e-5, y1 - y0)) * (aux.height - 1);
	const px0 = Math.floor(u);
	const py0 = Math.floor(v);
	const px1 = Math.min(aux.width - 1, px0 + 1);
	const py1 = Math.min(aux.height - 1, py0 + 1);
	const fx = u - px0;
	const fy = v - py0;
	const w = aux.width;
	const tex = aux.rgba;
	const w00 = (1 - fx) * (1 - fy) * (tex[(py0 * w + px0) * 4 + 3] / 255);
	const w10 = fx * (1 - fy) * (tex[(py0 * w + px1) * 4 + 3] / 255);
	const w01 = (1 - fx) * fy * (tex[(py1 * w + px0) * 4 + 3] / 255);
	const w11 = fx * fy * (tex[(py1 * w + px1) * 4 + 3] / 255);
	const aOut = w00 + w10 + w01 + w11;
	if (aOut <= .02) return null;
	const i00 = (py0 * w + px0) * 4;
	const i10 = (py0 * w + px1) * 4;
	const i01 = (py1 * w + px0) * 4;
	const i11 = (py1 * w + px1) * 4;
	return {
		rgb: [
			Math.round((tex[i00] * w00 + tex[i10] * w10 + tex[i01] * w01 + tex[i11] * w11) / aOut),
			Math.round((tex[i00 + 1] * w00 + tex[i10 + 1] * w10 + tex[i01 + 1] * w01 + tex[i11 + 1] * w11) / aOut),
			Math.round((tex[i00 + 2] * w00 + tex[i10 + 2] * w10 + tex[i01 + 2] * w01 + tex[i11 + 2] * w11) / aOut)
		],
		alpha: clamp01(aOut)
	};
}
function sampleInteriorFaceSkinAtWorld25D(faceCleaned, wx, wy, skinBase) {
	const s = sampleCleanedLayerBilinearAtWorld25D(faceCleaned, wx, wy, skinBase);
	if (s.alpha < .92) return skinBase;
	const skinLum = .299 * skinBase[0] + .587 * skinBase[1] + .114 * skinBase[2];
	const sampLum = .299 * s.rgb[0] + .587 * s.rgb[1] + .114 * s.rgb[2];
	if (sampLum < skinLum * .74) {
		const keepT = smoothstep(skinLum * .56, skinLum * .74, sampLum);
		return mixRgb(skinBase, s.rgb, keepT);
	}
	return s.rgb;
}
function sampleMedianLayerRgb25D(layer, darkestQuantile) {
	const pixels = [];
	const step = Math.max(1, Math.floor(Math.sqrt(layer.cropWidth * layer.cropHeight / 400)));
	for (let y = 0; y < layer.cropHeight; y += step) for (let x = 0; x < layer.cropWidth; x += step) {
		const i4 = (y * layer.cropWidth + x) * 4;
		if (layer.cropRgba[i4 + 3] >= 185) {
			const r = layer.cropRgba[i4];
			const g = layer.cropRgba[i4 + 1];
			const b = layer.cropRgba[i4 + 2];
			pixels.push({
				lum: .299 * r + .587 * g + .114 * b,
				rgb: [
					r,
					g,
					b
				]
			});
		}
	}
	if (pixels.length < 4) return null;
	pixels.sort((a, b) => a.lum - b.lum);
	const q = darkestQuantile !== null && darkestQuantile !== void 0 ? darkestQuantile : .5;
	return pixels[Math.min(pixels.length - 1, Math.max(0, Math.floor(pixels.length * q)))].rgb;
}
function measureEyeScleraAnatomy25D(scleraCleaned, irLCleaned, irRCleaned, faceCleaned) {
	const faceMidX = (faceCleaned.worldRect[0] + faceCleaned.worldRect[2]) * .5;
	const irLRect = irLCleaned.worldRect;
	const irRRect = irRCleaned.worldRect;
	const sclRect = scleraCleaned.worldRect;
	const sclSpanX = Math.max(1e-5, sclRect[2] - sclRect[0]);
	const sclSpanY = Math.max(1e-5, sclRect[3] - sclRect[1]);
	let lMinX = 1e400;
	let lMaxX = -1e400;
	let lMinY = 1e400;
	let lMaxY = -1e400;
	let lInnerYSum = 0;
	let lInnerCnt = 0;
	let lOuterYSum = 0;
	let lOuterCnt = 0;
	let lCnt = 0;
	let rMinX = 1e400;
	let rMaxX = -1e400;
	let rMinY = 1e400;
	let rMaxY = -1e400;
	let rInnerYSum = 0;
	let rInnerCnt = 0;
	let rOuterYSum = 0;
	let rOuterCnt = 0;
	let rCnt = 0;
	const sw = scleraCleaned.cropWidth;
	const sh = scleraCleaned.cropHeight;
	for (let y = 0; y < sh; y++) {
		const wy = sclRect[3] - (y + .5) / sh * sclSpanY;
		for (let x = 0; x < sw; x++) {
			if (scleraCleaned.cropRgba[(y * sw + x) * 4 + 3] < 42) continue;
			const wx = sclRect[0] + (x + .5) / sw * sclSpanX;
			if (wx < faceMidX) {
				lCnt++;
				if (wx < lMinX) lMinX = wx;
				if (wx > lMaxX) lMaxX = wx;
				if (wy < lMinY) lMinY = wy;
				if (wy > lMaxY) lMaxY = wy;
			} else {
				rCnt++;
				if (wx < rMinX) rMinX = wx;
				if (wx > rMaxX) rMaxX = wx;
				if (wy < rMinY) rMinY = wy;
				if (wy > rMaxY) rMaxY = wy;
			}
		}
	}
	if (lCnt >= 12 && rCnt >= 12) {
		const lMid = (lMinX + lMaxX) * .5;
		const rMid = (rMinX + rMaxX) * .5;
		for (let y = 0; y < sh; y += 2) {
			const wy = sclRect[3] - (y + .5) / sh * sclSpanY;
			for (let x = 0; x < sw; x += 2) {
				if (scleraCleaned.cropRgba[(y * sw + x) * 4 + 3] < 42) continue;
				const wx = sclRect[0] + (x + .5) / sw * sclSpanX;
				if (wx < faceMidX) {
					if (wx < lMid) {
						lOuterYSum += wy;
						lOuterCnt++;
					} else {
						lInnerYSum += wy;
						lInnerCnt++;
					}
				} else if (wx < rMid) {
					rInnerYSum += wy;
					rInnerCnt++;
				} else {
					rOuterYSum += wy;
					rOuterCnt++;
				}
			}
		}
	}
	const irLCenter = [(irLRect[0] + irLRect[2]) * .5, (irLRect[1] + irLRect[3]) * .5];
	const irRCenter = [(irRRect[0] + irRRect[2]) * .5, (irRRect[1] + irRRect[3]) * .5];
	const irLHalfW = Math.max(.015, (irLRect[2] - irLRect[0]) * .5);
	const irLHalfH = Math.max(.015, (irLRect[3] - irLRect[1]) * .5);
	const irRHalfW = Math.max(.015, (irRRect[2] - irRRect[0]) * .5);
	const irRHalfH = Math.max(.015, (irRRect[3] - irRRect[1]) * .5);
	const hasMeasuredL = lCnt >= 12 && lMaxX > lMinX + .01 && lMaxY > lMinY + .008;
	const hasMeasuredR = rCnt >= 12 && rMaxX > rMinX + .01 && rMaxY > rMinY + .008;
	const validIrL = irLRect[2] - irLRect[0] > .008 && irLRect[2] - irLRect[0] < .45 && irLRect[3] - irLRect[1] < .45;
	const validIrR = irRRect[2] - irRRect[0] > .008 && irRRect[2] - irRRect[0] < .45 && irRRect[3] - irRRect[1] < .45;
	if (hasMeasuredL && validIrL) {
		lMinY = Math.min(lMinY, irLRect[1]);
		lMaxY = Math.max(lMaxY, irLRect[3]);
	}
	if (hasMeasuredR && validIrR) {
		rMinY = Math.min(rMinY, irRRect[1]);
		rMaxY = Math.max(rMaxY, irRRect[3]);
	}
	const leftEyeCenter = hasMeasuredL ? [(lMinX + lMaxX) * .5, (lMinY + lMaxY) * .5] : irLCenter;
	const rightEyeCenter = hasMeasuredR ? [(rMinX + rMaxX) * .5, (rMinY + rMaxY) * .5] : irRCenter;
	const leftSclRx = hasMeasuredL ? (lMaxX - lMinX) * .5 : Math.max(irLHalfW * 1.32, .032);
	const leftSclRy = hasMeasuredL ? (lMaxY - lMinY) * .5 : Math.max(irLHalfH * 1.06, .024);
	const rightSclRx = hasMeasuredR ? (rMaxX - rMinX) * .5 : Math.max(irRHalfW * 1.32, .032);
	const rightSclRy = hasMeasuredR ? (rMaxY - rMinY) * .5 : Math.max(irRHalfH * 1.06, .024);
	const eyeSpanX = Math.max(.08, Math.abs(rightEyeCenter[0] - leftEyeCenter[0]));
	const leftApRx = Math.min(eyeSpanX * .38, Math.max(leftSclRx * .98, irLHalfW * 1.12));
	const leftApRy = Math.max(leftSclRy * .98, irLHalfH * .98);
	const rightApRx = Math.min(eyeSpanX * .38, Math.max(rightSclRx * .98, irRHalfW * 1.12));
	const rightApRy = Math.max(rightSclRy * .98, irRHalfH * .98);
	const leftTiltY = lOuterCnt > 4 && lInnerCnt > 4 ? Math.max(-leftApRy * .35, Math.min(leftApRy * .35, lInnerYSum / lInnerCnt - lOuterYSum / lOuterCnt)) : 0;
	const rightTiltY = rOuterCnt > 4 && rInnerCnt > 4 ? Math.max(-rightApRy * .35, Math.min(rightApRy * .35, rOuterYSum / rOuterCnt - rInnerYSum / rInnerCnt)) : 0;
	return {
		leftEyeCenter,
		rightEyeCenter,
		scleraRadii: [Math.max(.022, (leftSclRx + rightSclRx) * .5), Math.max(.018, (leftSclRy + rightSclRy) * .5)],
		leftApRx,
		leftApRy,
		rightApRx,
		rightApRy,
		leftTiltY,
		rightTiltY
	};
}
function buildAnatomicalMouthCleanedLayer25D(mouthOrig, faceCleaned, skinBase, lineDark, preserveNativeMouthPixels = false) {
	const [m0x, m0y, m1x, m1y] = mouthOrig.worldRect;
	const mCx = (m0x + m1x) * .5;
	const mCy = (m0y + m1y) * .5;
	const origSpanX = Math.max(1e-4, m1x - m0x);
	const origSpanY = Math.max(1e-4, m1y - m0y);
	const halfW = Math.max(origSpanX * .58, .036);
	const halfH = Math.max(origSpanY * .62, halfW * .52, .022);
	const worldRect = [
		mCx - halfW,
		mCy - halfH,
		mCx + halfW,
		mCy + halfH
	];
	const useArtistRestMouth = preserveNativeMouthPixels && origSpanY <= origSpanX * .72;
	const warmLine = mixRgb(lineDark, [
		92,
		42,
		46
	], .55);
	const lipBlush = mixRgb(skinBase, [
		226,
		118,
		128
	], .34);
	const W = 192;
	const H = 192;
	const rgba = /* @__PURE__ */ new Uint8ClampedArray(147456);
	for (let y = 4; y <= 92; y++) {
		const ty = (y - 4) / 88;
		for (let x = 6; x < 186; x++) {
			const dx = ((x - 6) / 180 - .5) * 2;
			const dy = (ty - .5) * 2;
			const rEll = Math.hypot(dx / .92, dy / .9);
			if (rEll > 1) continue;
			const alpha = clamp01((1 - rEll) / .08);
			let rgb = [
				86,
				36,
				46
			];
			const toothMaxTy = .25 * Math.max(0, 1 - dx / .52 * (dx / .52));
			if (ty > .06 && ty < .06 + toothMaxTy) {
				const toothBevel = smoothstep(.55, 1, (ty - .06) / Math.max(1e-4, toothMaxTy));
				rgb = mixRgb([
					251,
					247,
					243
				], [
					216,
					200,
					198
				], toothBevel);
			} else if (ty > .36) {
				if (Math.hypot(dx / .74, (ty - .76) / .44) < 1) {
					const tongueShade = smoothstep(.75, .36, ty) * .45;
					const tongueHi = Math.exp(-(dx * dx / .12 + (ty - .7) ** 2 / .04)) * .28;
					rgb = mixRgb([
						220,
						112,
						118
					], [
						156,
						64,
						74
					], tongueShade);
					rgb = mixRgb(rgb, [
						242,
						146,
						148
					], tongueHi);
				}
			}
			const rimStart = dy < 0 ? .78 : .82;
			if (rEll > rimStart) {
				const rimMix = smoothstep(rimStart, .91, rEll);
				rgb = mixRgb(rgb, warmLine, rimMix * (dy < 0 ? .95 : .86));
			}
			const i4 = (y * W + x) * 4;
			rgba[i4] = rgb[0];
			rgba[i4 + 1] = rgb[1];
			rgba[i4 + 2] = rgb[2];
			rgba[i4 + 3] = Math.round(alpha * 255);
		}
	}
	const seamY = 146;
	for (let y = 108; y <= 184; y++) {
		const vFlap = (y - 108) / 76;
		const wy = worldRect[3] - vFlap * (worldRect[3] - worldRect[1]);
		for (let x = 2; x < 190; x++) {
			const uFlap = x / 191;
			const wx = worldRect[0] + uFlap * (worldRect[2] - worldRect[0]);
			const dx = (uFlap - .5) * 2;
			let rgb = warmLine;
			let alpha = 0;
			if (useArtistRestMouth) {
				const artistSample = sampleCleanedLayerBilinearAtWorld25D(mouthOrig, wx, wy, skinBase);
				rgb = artistSample.rgb;
				alpha = clamp01(artistSample.alpha);
			} else {
				const lipSpan = .58;
				const inLipX = clamp01((lipSpan - Math.abs(dx)) / .13);
				if (inLipX > 0) {
					const dLine = Math.abs(y - seamY);
					const blushA = Math.exp(-(dLine * dLine) / 18) * inLipX * .34;
					const centerSoft = 1 - .18 * Math.exp(-(dx * dx) / .012);
					const halfThick = (.8 + .84 * (1 - Math.abs(dx / lipSpan) * .55)) * inLipX;
					const strokeA = dLine < halfThick + .9 ? (1 - smoothstep(Math.max(0, halfThick - .45), halfThick + .85, dLine)) * inLipX * centerSoft * .94 : 0;
					const dUnder = Math.hypot(dx / .18, (y - 152.5) / 2);
					const underA = dUnder < 1 ? (1 - dUnder) * .3 : 0;
					alpha = clamp01(Math.max(strokeA, blushA, underA));
					if (alpha > .005) {
						rgb = lipBlush;
						if (underA > 0) rgb = mixRgb(rgb, mixRgb(skinBase, warmLine, .34), clamp01(underA / alpha));
						if (strokeA > 0) rgb = mixRgb(rgb, warmLine, clamp01(strokeA / alpha));
					}
				}
			}
			if (alpha <= .005) continue;
			const i4 = (y * W + x) * 4;
			rgba[i4] = rgb[0];
			rgba[i4 + 1] = rgb[1];
			rgba[i4 + 2] = rgb[2];
			rgba[i4 + 3] = Math.round(alpha * 255);
		}
	}
	return {
		id: "mouth",
		cropWidth: W,
		cropHeight: H,
		cropRgba: rgba,
		alphaMask: bleedTransparentTexelsInPlace25D(rgba, W, H, 5),
		worldRect
	};
}
function buildAnatomicalEyeApertureCleanedLayer25D(layout, faceCleaned, skinBase, lashDark, nativeOptions) {
	var _layout$leftApRx5, _layout$leftApRy4, _layout$leftApRx6, _layout$leftApRy5, _layout$leftTiltY3, _layout$leftUpperCont2, _layout$leftApRx7, _layout$leftApRy6, _layout$leftApRx8, _layout$leftTiltY4, _layout$rightApRx5, _layout$rightApRy4, _layout$rightApRx6, _layout$rightApRy5, _layout$rightTiltY3, _layout$rightUpperCon2, _layout$rightApRx7, _layout$rightApRy6, _layout$rightApRx8, _layout$rightTiltY4;
	const W = 256;
	const H = 192;
	const rgba = new Uint8ClampedArray(W * H * 4);
	const isNative = Boolean(nativeOptions === null || nativeOptions === void 0 ? void 0 : nativeOptions.isNativeDecomposed);
	const nativeUpper = nativeOptions === null || nativeOptions === void 0 ? void 0 : nativeOptions.nativeUpperLashes;
	const nativeLower = nativeOptions === null || nativeOptions === void 0 ? void 0 : nativeOptions.nativeLowerLashes;
	const lashRgb = mixRgb(lashDark, [
		32,
		22,
		28
	], .55);
	const creaseRgb = mixRgb(skinBase, lashRgb, .42);
	const lidShadowRgb = mixRgb(skinBase, [
		182,
		122,
		118
	], .22);
	if (!isNative) for (let ei = 0; ei < 2; ei++) {
		const u0 = ei === 0 ? .04 : .54;
		const u1 = ei === 0 ? .46 : .96;
		const x0 = Math.floor(u0 * W);
		const x1 = Math.ceil(u1 * W);
		for (let y = 4; y <= 43; y++) {
			const ny = (y - 23.5) / 19.5;
			for (let x = x0; x <= x1; x++) {
				const nx = (x - (x0 + x1) * .5) / ((x1 - x0) * .5);
				const d1 = Math.hypot((nx + .28) / .24, (ny + .26) / .25);
				const d2 = Math.hypot((nx - .28) / .13, (ny - .26) / .13);
				const d = Math.min(d1, d2);
				if (d >= 1) continue;
				const a = 1 - smoothstep(.68, 1, d);
				const i4 = (y * W + x) * 4;
				rgba[i4] = 255;
				rgba[i4 + 1] = 255;
				rgba[i4 + 2] = 255;
				rgba[i4 + 3] = Math.round(a * 250);
			}
		}
	}
	const { leftEyeCenter, rightEyeCenter, apRx, apRy, curtainRx, curtainRy } = layout;
	const eyes = [{
		cx: leftEyeCenter[0],
		cy: leftEyeCenter[1],
		tileU0: .02,
		tileU1: .48,
		eApRx: (_layout$leftApRx5 = layout.leftApRx) !== null && _layout$leftApRx5 !== void 0 ? _layout$leftApRx5 : apRx,
		eApRy: (_layout$leftApRy4 = layout.leftApRy) !== null && _layout$leftApRy4 !== void 0 ? _layout$leftApRy4 : apRy,
		eCurtainRx: Math.min(curtainRx, ((_layout$leftApRx6 = layout.leftApRx) !== null && _layout$leftApRx6 !== void 0 ? _layout$leftApRx6 : apRx) * 1.52),
		eCurtainRy: Math.max(curtainRy * .82, ((_layout$leftApRy5 = layout.leftApRy) !== null && _layout$leftApRy5 !== void 0 ? _layout$leftApRy5 : apRy) * 1.68),
		tiltY: (_layout$leftTiltY3 = layout.leftTiltY) !== null && _layout$leftTiltY3 !== void 0 ? _layout$leftTiltY3 : 0,
		upperContour: (_layout$leftUpperCont2 = layout.leftUpperContour) !== null && _layout$leftUpperCont2 !== void 0 ? _layout$leftUpperCont2 : computeDefaultUpperLashContourCols25D(leftEyeCenter[1], (_layout$leftApRx7 = layout.leftApRx) !== null && _layout$leftApRx7 !== void 0 ? _layout$leftApRx7 : apRx, (_layout$leftApRy6 = layout.leftApRy) !== null && _layout$leftApRy6 !== void 0 ? _layout$leftApRy6 : apRy, Math.min(curtainRx, ((_layout$leftApRx8 = layout.leftApRx) !== null && _layout$leftApRx8 !== void 0 ? _layout$leftApRx8 : apRx) * 1.52), (_layout$leftTiltY4 = layout.leftTiltY) !== null && _layout$leftTiltY4 !== void 0 ? _layout$leftTiltY4 : 0)
	}, {
		cx: rightEyeCenter[0],
		cy: rightEyeCenter[1],
		tileU0: .52,
		tileU1: .98,
		eApRx: (_layout$rightApRx5 = layout.rightApRx) !== null && _layout$rightApRx5 !== void 0 ? _layout$rightApRx5 : apRx,
		eApRy: (_layout$rightApRy4 = layout.rightApRy) !== null && _layout$rightApRy4 !== void 0 ? _layout$rightApRy4 : apRy,
		eCurtainRx: Math.min(curtainRx, ((_layout$rightApRx6 = layout.rightApRx) !== null && _layout$rightApRx6 !== void 0 ? _layout$rightApRx6 : apRx) * 1.52),
		eCurtainRy: Math.max(curtainRy * .82, ((_layout$rightApRy5 = layout.rightApRy) !== null && _layout$rightApRy5 !== void 0 ? _layout$rightApRy5 : apRy) * 1.68),
		tiltY: (_layout$rightTiltY3 = layout.rightTiltY) !== null && _layout$rightTiltY3 !== void 0 ? _layout$rightTiltY3 : 0,
		upperContour: (_layout$rightUpperCon2 = layout.rightUpperContour) !== null && _layout$rightUpperCon2 !== void 0 ? _layout$rightUpperCon2 : computeDefaultUpperLashContourCols25D(rightEyeCenter[1], (_layout$rightApRx7 = layout.rightApRx) !== null && _layout$rightApRx7 !== void 0 ? _layout$rightApRx7 : apRx, (_layout$rightApRy6 = layout.rightApRy) !== null && _layout$rightApRy6 !== void 0 ? _layout$rightApRy6 : apRy, Math.min(curtainRx, ((_layout$rightApRx8 = layout.rightApRx) !== null && _layout$rightApRx8 !== void 0 ? _layout$rightApRx8 : apRx) * 1.52), (_layout$rightTiltY4 = layout.rightTiltY) !== null && _layout$rightTiltY4 !== void 0 ? _layout$rightTiltY4 : 0)
	}];
	for (const e of eyes) {
		const px0 = Math.max(1, Math.floor(e.tileU0 * W));
		const px1 = Math.min(254, Math.ceil(e.tileU1 * W));
		const lidRibbonH = Math.max(e.eCurtainRy, e.eApRy * 2.72);
		let eyeHasNativeUpper = false;
		if (isNative && nativeUpper) for (let probe = -2; probe <= 2 && !eyeHasNativeUpper; probe++) {
			const probeWx = e.cx + probe * e.eApRx * .35;
			for (let py = 0; py <= 16; py++) {
				const samp = sampleAuxiliarySpriteBilinearAtWorld25D(nativeUpper, probeWx, e.cy + (-.2 + py / 16 * 1.7) * e.eApRy);
				if (samp && samp.alpha >= .22) {
					eyeHasNativeUpper = true;
					break;
				}
			}
		}
		const upY0 = 52;
		const upY1 = 112;
		for (let x = px0; x <= px1; x++) {
			const tx = (x - px0) / Math.max(1, px1 - px0);
			const signedX = (tx - .5) * 2;
			const arch = Math.cos(signedX * Math.PI * .5);
			const softArch = Math.pow(Math.max(0, arch), .76);
			const wx = e.cx + signedX * e.eCurtainRx;
			const inAp = clamp01((1 - Math.abs(signedX) * (e.eCurtainRx / Math.max(1e-4, e.eApRx))) * 1.15);
			const openBow = Math.pow(inAp, .75) * softArch;
			const colF = tx * 8;
			const c0 = Math.min(7, Math.max(0, Math.floor(colF)));
			const cFrac = colF - c0;
			const yBotW = e.upperContour[c0] * (1 - cFrac) + e.upperContour[c0 + 1] * cFrac;
			const yTopW = yBotW + lidRibbonH;
			const sideFade = smoothstep(0, .2, Math.min(tx, 1 - tx));
			for (let y = upY0; y <= upY1; y++) {
				const tV = (y - upY0) / 60;
				const wy = yTopW - tV * (yTopW - yBotW);
				let alpha = sideFade * smoothstep(0, .22, tV);
				const faceSkinRgb = sampleInteriorFaceSkinAtWorld25D(faceCleaned, wx, wy, skinBase);
				let rgb = isNative ? faceSkinRgb : [
					Math.max(skinBase[0] - 18, Math.min(skinBase[0] + 14, Math.round(faceSkinRgb[0] * .72 + skinBase[0] * .28))),
					Math.max(skinBase[1] - 18, Math.min(skinBase[1] + 14, Math.round(faceSkinRgb[1] * .72 + skinBase[1] * .28))),
					Math.max(skinBase[2] - 18, Math.min(skinBase[2] + 14, Math.round(faceSkinRgb[2] * .72 + skinBase[2] * .28)))
				];
				if (isNative && nativeUpper) {
					const lashSample = sampleAuxiliarySpriteBilinearAtWorld25D(nativeUpper, wx, wy);
					if (lashSample) {
						rgb = mixRgb(rgb, lashSample.rgb, lashSample.alpha);
						alpha = Math.max(alpha, lashSample.alpha * smoothstep(0, .08, Math.min(tx, 1 - tx)));
					} else if (!eyeHasNativeUpper && tV >= .88 && inAp > .12) {
						const rimMix = smoothstep(.88, .98, tV) * smoothstep(.12, .3, inAp) * .45;
						rgb = mixRgb(rgb, lashRgb, rimMix);
					}
				} else {
					rgb = mixRgb(rgb, lidShadowRgb, smoothstep(.5, .92, tV) * openBow * .55);
					const dCrease = Math.abs(tV - .6);
					if (dCrease < .045 && inAp > .22) {
						const cMix = (1 - dCrease / .045) * smoothstep(.22, .45, inAp) * .45;
						rgb = mixRgb(rgb, creaseRgb, cMix);
					}
					const lashStart = .83 - openBow * .05;
					if (tV >= lashStart && inAp > .06) {
						const lashMix = smoothstep(lashStart, lashStart + .05, tV) * smoothstep(.06, .22, inAp);
						rgb = mixRgb(rgb, lashRgb, lashMix * .95);
						alpha = Math.max(alpha, lashMix * sideFade);
					}
				}
				if (alpha <= .005) continue;
				const i4 = (y * W + x) * 4;
				rgba[i4] = rgb[0];
				rgba[i4 + 1] = rgb[1];
				rgba[i4 + 2] = rgb[2];
				rgba[i4 + 3] = Math.round(clamp01(alpha) * 255);
			}
		}
		const lowY0 = 124;
		const lowY1 = 187;
		for (let x = px0; x <= px1; x++) {
			const tx = (x - px0) / Math.max(1, px1 - px0);
			const signedX = (tx - .5) * 2;
			const arch = Math.cos(signedX * Math.PI * .5);
			const softArch = Math.pow(Math.max(0, arch), .82);
			const wx = e.cx + signedX * e.eCurtainRx;
			const canthusShift = signedX * e.tiltY * .35;
			const inAp = clamp01((1 - Math.abs(signedX) * (e.eCurtainRx / Math.max(1e-4, e.eApRx))) * 1.15);
			const openBow = Math.pow(inAp, .78) * softArch;
			const yTopW = e.cy + canthusShift - e.eApRy * (.04 + .98 * openBow);
			const yBotW = e.cy - Math.max(e.eCurtainRy, e.eApRy * 1.85);
			const sideFade = smoothstep(0, .24, Math.min(tx, 1 - tx));
			for (let y = lowY0; y <= lowY1; y++) {
				const tV = (y - lowY0) / 63;
				const wy = yTopW - tV * (yTopW - yBotW);
				const botFade = 1 - smoothstep(.62, .96, tV);
				const topRimFade = smoothstep(0, .04, tV);
				let alpha = sideFade * botFade * topRimFade;
				const cheekSkinRgb = sampleInteriorFaceSkinAtWorld25D(faceCleaned, wx, wy, skinBase);
				let rgb = isNative ? cheekSkinRgb : [
					Math.max(skinBase[0] - 16, Math.min(skinBase[0] + 12, Math.round(cheekSkinRgb[0] * .76 + skinBase[0] * .24))),
					Math.max(skinBase[1] - 16, Math.min(skinBase[1] + 12, Math.round(cheekSkinRgb[1] * .76 + skinBase[1] * .24))),
					Math.max(skinBase[2] - 16, Math.min(skinBase[2] + 12, Math.round(cheekSkinRgb[2] * .76 + skinBase[2] * .24)))
				];
				if (isNative && nativeLower) {
					const lashSample = sampleAuxiliarySpriteBilinearAtWorld25D(nativeLower, wx, wy);
					if (lashSample) {
						rgb = mixRgb(rgb, lashSample.rgb, lashSample.alpha);
						alpha = Math.max(alpha, lashSample.alpha * smoothstep(0, .08, Math.min(tx, 1 - tx)));
					}
				}
				if (alpha <= .005) continue;
				const i4 = (y * W + x) * 4;
				rgba[i4] = rgb[0];
				rgba[i4 + 1] = rgb[1];
				rgba[i4 + 2] = rgb[2];
				rgba[i4 + 3] = Math.round(clamp01(alpha) * 255);
			}
		}
	}
	return {
		id: "eye_catchlight",
		cropWidth: W,
		cropHeight: H,
		cropRgba: rgba,
		alphaMask: bleedTransparentTexelsInPlace25D(rgba, W, H, 5),
		worldRect: [
			leftEyeCenter[0] - curtainRx,
			Math.min(leftEyeCenter[1], rightEyeCenter[1]) - curtainRy,
			rightEyeCenter[0] + curtainRx,
			Math.max(leftEyeCenter[1], rightEyeCenter[1]) + curtainRy
		]
	};
}
/**
* Cleans all 17..19 RGBA layers (supporting optional native-alpha `'ears'` & `'nose'`), measures exact
* per-eye sclera apertures & anchors from real alpha pixels, synthesizes Studio Painter's-Aperture Eyelid
* Curtains (compositing real artist `upper_lashes` / `lower_lashes` when present) & 2-Submesh Watercolor
* 5-Vowel Mouth Flaps harmonized seamlessly to `face_base`, and packs a single edge-extruded GPU sprite atlas.
*/
function packPortraitBundle25D(rawLayers, options = {}) {
	var _ref3, _sampleMedianLayerRgb, _options$maxAtlasWidt, _options$name, _options$preset2;
	const byId = /* @__PURE__ */ new Map();
	for (const l of rawLayers) byId.set(l.id, l);
	for (const core of PORTRAIT_LAYERS_25D) if (!byId.has(core.id)) throw new Error(`packPortraitBundle25D: missing required semantic layer '${core.id}'`);
	const activeSpecs = [];
	for (const spec of PORTRAIT_EXTENDED_LAYERS_25D) {
		const raw = byId.get(spec.id);
		if (!raw) continue;
		if (spec.id === "ears" || spec.id === "nose") {
			if (!raw.rgba.some((v, idx) => idx % 4 === 3 && v >= 20)) continue;
		}
		activeSpecs.push({
			...spec,
			zOrder: activeSpecs.length
		});
	}
	const cleanedList = activeSpecs.map((spec) => cleanPortraitLayerAlpha25D(byId.get(spec.id)));
	const cleanedById = /* @__PURE__ */ new Map();
	for (const c of cleanedList) cleanedById.set(c.id, c);
	const faceCleaned = cleanedById.get("face_base");
	const eyeMeasured = measureEyeScleraAnatomy25D(cleanedById.get("eye_sclera"), cleanedById.get("iris_left"), cleanedById.get("iris_right"), faceCleaned);
	const { leftEyeCenter, rightEyeCenter, scleraRadii } = eyeMeasured;
	const skinMedian = sampleMedianLayerRgb25D(faceCleaned, .52);
	const darkStroke = (_ref3 = (_sampleMedianLayerRgb = sampleMedianLayerRgb25D(cleanedById.get("eyebrows"), .15)) !== null && _sampleMedianLayerRgb !== void 0 ? _sampleMedianLayerRgb : sampleMedianLayerRgb25D(cleanedById.get("eye_sclera"), .1)) !== null && _ref3 !== void 0 ? _ref3 : [
		48,
		32,
		36
	];
	let dualZoneMouth = false;
	let eyeApertureLayout;
	if (skinMedian) {
		const mouthRaw = byId.get("mouth");
		if (mouthRaw.rgba.some((v, idx) => idx % 4 === 3 && v > 20)) {
			const mouthCleanedOrig = cleanedById.get("mouth");
			const [m0x, m0y, m1x, m1y] = mouthCleanedOrig.worldRect;
			const [f0x, f0y, f1x, f1y] = faceCleaned.worldRect;
			const fW = faceCleaned.cropWidth;
			const fH = faceCleaned.cropHeight;
			const padX = (m1x - m0x) * .12;
			const padY = (m1y - m0y) * .25 + .004;
			const fx0 = Math.max(2, Math.floor((m0x - padX - f0x) / Math.max(1e-5, f1x - f0x) * (fW - 1)));
			const fx1 = Math.min(fW - 3, Math.ceil((m1x + padX - f0x) / Math.max(1e-5, f1x - f0x) * (fW - 1)));
			const fy0 = Math.max(2, Math.floor((f1y - (m1y + padY)) / Math.max(1e-5, f1y - f0y) * (fH - 1)));
			const fy1 = Math.min(fH - 6, Math.ceil((f1y - (m0y - padY)) / Math.max(1e-5, f1y - f0y) * (fH - 1)));
			for (let fy = fy0; fy <= fy1; fy++) {
				const wy = f1y - fy / Math.max(1, fH - 1) * (f1y - f0y);
				if (wy <= f0y + (f1y - f0y) * .08) continue;
				for (let fx = fx0; fx <= fx1; fx++) {
					const fi4 = (fy * fW + fx) * 4;
					if (faceCleaned.cropRgba[fi4 + 3] < 200) continue;
					const wx = f0x + fx / Math.max(1, fW - 1) * (f1x - f0x);
					const mSamp = sampleCleanedLayerBilinearAtWorld25D(mouthCleanedOrig, wx, wy, skinMedian);
					const cleanSkin = sampleInteriorFaceSkinAtWorld25D(faceCleaned, wx, wy, skinMedian);
					const darkDiff = cleanSkin[0] - faceCleaned.cropRgba[fi4] + (cleanSkin[1] - faceCleaned.cropRgba[fi4 + 1]) + (cleanSkin[2] - faceCleaned.cropRgba[fi4 + 2]);
					const eraseW = Math.max(clamp01(mSamp.alpha * 1.25), smoothstep(22, 56, darkDiff));
					if (eraseW > .02) {
						const mixed = mixRgb([
							faceCleaned.cropRgba[fi4],
							faceCleaned.cropRgba[fi4 + 1],
							faceCleaned.cropRgba[fi4 + 2]
						], cleanSkin, eraseW);
						faceCleaned.cropRgba[fi4] = mixed[0];
						faceCleaned.cropRgba[fi4 + 1] = mixed[1];
						faceCleaned.cropRgba[fi4 + 2] = mixed[2];
					}
				}
			}
			const upgradedMouth = buildAnatomicalMouthCleanedLayer25D(mouthCleanedOrig, faceCleaned, skinMedian, darkStroke, Boolean(mouthRaw.isNativeDecomposed));
			cleanedById.set("mouth", upgradedMouth);
			const mIdx = cleanedList.findIndex((c) => c.id === "mouth");
			if (mIdx >= 0) cleanedList[mIdx] = upgradedMouth;
			dualZoneMouth = true;
		}
		const eyeSpanX = Math.max(.08, Math.abs(rightEyeCenter[0] - leftEyeCenter[0]));
		const apRx = Math.max(eyeMeasured.leftApRx, eyeMeasured.rightApRx);
		const apRy = Math.max(eyeMeasured.leftApRy, eyeMeasured.rightApRy);
		const curtainRx = Math.min(eyeSpanX * .48, apRx * 1.52);
		const curtainRy = apRy * 1.72;
		const sclRaw = byId.get("eye_sclera");
		const catchRaw = byId.get("eye_catchlight");
		if (sclRaw.rgba.some((v, idx) => idx % 4 === 3 && v > 20) && rightEyeCenter[0] > leftEyeCenter[0] + .04) {
			const measureNativeContour = (cx, cy, eApRx, eApRy, tiltY) => {
				const eCurtainRx = Math.min(curtainRx, eApRx * 1.52);
				const base = computeDefaultUpperLashContourCols25D(cy, eApRx, eApRy, eCurtainRx, tiltY);
				const natUp = catchRaw.nativeUpperLashes;
				if (!natUp) return base;
				const cols = 9;
				const measured = new Array(cols).fill(null);
				let hitCols = 0;
				for (let c = 0; c < cols; c++) {
					const wxCenter = cx + (c / 8 - .5) * 2 * eCurtainRx;
					let sumY = 0;
					let sumW = 0;
					for (let dxTap = -2; dxTap <= 2; dxTap++) {
						const wx = wxCenter + dxTap * eCurtainRx * .045;
						let lowestY = null;
						for (let sy = 0; sy <= 36; sy++) {
							const wy = cy + (-.42 + sy / 36 * 2.35) * eApRy;
							const samp = sampleAuxiliarySpriteBilinearAtWorld25D(natUp, wx, wy);
							if (samp && samp.alpha >= .25) {
								lowestY = wy;
								break;
							}
						}
						if (lowestY !== null) {
							const w = 1 - Math.abs(dxTap) * .2;
							sumY += lowestY * w;
							sumW += w;
						}
					}
					if (sumW > 0) {
						measured[c] = sumY / sumW;
						hitCols++;
					}
				}
				if (hitCols < 3) return base;
				let s00 = 0, s01 = 0, s02 = 0, s11 = 0, s12 = 0, s22 = 0;
				let rhs0 = 0, rhs1 = 0, rhs2 = 0;
				for (let c = 0; c < cols; c++) {
					const ym = measured[c];
					if (ym === null) continue;
					const s = (c / 8 - .5) * 2;
					const b = Math.pow(Math.max(0, Math.cos(s * Math.PI * .45)), .86);
					const w = 1 - .25 * Math.abs(s);
					s00 += w;
					s01 += w * s;
					s02 += w * b;
					s11 += w * s * s;
					s12 += w * s * b;
					s22 += w * b * b;
					rhs0 += w * ym;
					rhs1 += w * s * ym;
					rhs2 += w * b * ym;
				}
				s00 += .08;
				s11 += .08;
				s22 += .08;
				rhs0 += .08 * (cy + eApRy * .06);
				rhs1 += .08 * (tiltY * .35);
				rhs2 += .08 * (eApRy * .96);
				const det = s00 * (s11 * s22 - s12 * s12) - s01 * (s01 * s22 - s12 * s02) + s02 * (s01 * s12 - s11 * s02);
				if (Math.abs(det) < 1e-9) return base;
				const b0 = (rhs0 * (s11 * s22 - s12 * s12) - s01 * (rhs1 * s22 - s12 * rhs2) + s02 * (rhs1 * s12 - s11 * rhs2)) / det;
				const b1 = (s00 * (rhs1 * s22 - s12 * rhs2) - rhs0 * (s01 * s22 - s12 * s02) + s02 * (s01 * rhs2 - rhs1 * s02)) / det;
				const b2 = Math.max(0, (s00 * (s11 * rhs2 - rhs1 * s12) - s01 * (s01 * rhs2 - rhs1 * s02) + rhs0 * (s01 * s12 - s11 * s02)) / det);
				const fitted = new Array(cols);
				for (let c = 0; c < cols; c++) {
					const s = (c / 8 - .5) * 2;
					const bow = Math.pow(Math.max(0, Math.cos(s * Math.PI * .45)), .86);
					const canthusShift = s * tiltY * .35;
					const inAp = clamp01((1 - Math.abs(s) * (eCurtainRx / Math.max(1e-4, eApRx))) * 1.15);
					const scleraBow = Math.pow(inAp, .75) * Math.pow(Math.max(0, Math.cos(s * Math.PI * .5)), .76);
					const minOpenY = cy + canthusShift + eApRy * (.01 + .95 * scleraBow);
					const yFit = b0 + b1 * s + b2 * bow;
					fitted[c] = Math.max(minOpenY, Math.min(cy + eApRy * 1.65, yFit));
				}
				return fitted;
			};
			eyeApertureLayout = {
				leftEyeCenter,
				rightEyeCenter,
				apRx,
				apRy,
				curtainRx,
				curtainRy,
				leftApRx: eyeMeasured.leftApRx,
				leftApRy: eyeMeasured.leftApRy,
				rightApRx: eyeMeasured.rightApRx,
				rightApRy: eyeMeasured.rightApRy,
				leftTiltY: eyeMeasured.leftTiltY,
				rightTiltY: eyeMeasured.rightTiltY,
				leftUpperContour: measureNativeContour(leftEyeCenter[0], leftEyeCenter[1], eyeMeasured.leftApRx, eyeMeasured.leftApRy, eyeMeasured.leftTiltY),
				rightUpperContour: measureNativeContour(rightEyeCenter[0], rightEyeCenter[1], eyeMeasured.rightApRx, eyeMeasured.rightApRy, eyeMeasured.rightTiltY)
			};
			const upgradedEye = buildAnatomicalEyeApertureCleanedLayer25D(eyeApertureLayout, faceCleaned, skinMedian, darkStroke, {
				isNativeDecomposed: Boolean(catchRaw.isNativeDecomposed || sclRaw.isNativeDecomposed),
				nativeUpperLashes: catchRaw.nativeUpperLashes,
				nativeLowerLashes: catchRaw.nativeLowerLashes
			});
			cleanedById.set("eye_catchlight", upgradedEye);
			const eIdx = cleanedList.findIndex((c) => c.id === "eye_catchlight");
			if (eIdx >= 0) cleanedList[eIdx] = upgradedEye;
		}
	}
	let totalSpriteArea = 0;
	for (const c of cleanedList) totalSpriteArea += (c.cropWidth + 12) * (c.cropHeight + 12);
	const autoMaxAtlasWidth = totalSpriteArea > 24e5 ? 4096 : 2048;
	const packedAtlas = packSpriteAtlas(cleanedList.map((c) => ({
		id: c.id,
		width: c.cropWidth,
		height: c.cropHeight,
		rgba: c.cropRgba
	})), {
		maxWidth: (_options$maxAtlasWidt = options.maxAtlasWidth) !== null && _options$maxAtlasWidt !== void 0 ? _options$maxAtlasWidt : autoMaxAtlasWidth,
		padding: 4,
		extrude: 2,
		bakeNormals: false
	});
	const faceRect = faceCleaned.worldRect;
	const headPivot = [(faceRect[0] + faceRect[2]) * .5, faceRect[1] + (faceRect[3] - faceRect[1]) * .22];
	const meshes = activeSpecs.map((spec) => {
		return triangulatePortraitLayer25D(cleanedById.get(spec.id), spec, packedAtlas.frames[spec.id], packedAtlas.width, packedAtlas.height, {
			dualZoneMouth,
			eyeApertureLayout,
			faceWorldRect: faceRect
		});
	});
	return {
		format: "holt.portrait25d.v1",
		name: (_options$name = options.name) !== null && _options$name !== void 0 ? _options$name : "AstralScholar",
		preset: (_options$preset2 = options.preset) !== null && _options$preset2 !== void 0 ? _options$preset2 : "scholar-mage",
		atlasWidth: packedAtlas.width,
		atlasHeight: packedAtlas.height,
		atlasRgba: packedAtlas.rgba,
		headPivot,
		leftEyeCenter,
		rightEyeCenter,
		scleraRadii,
		...options.tune && Object.keys(options.tune).length > 0 ? { tune: options.tune } : {},
		layers: meshes
	};
}
/**
* End-to-end single-image 2.5D portrait auto-rig pipeline:
* 1) Runs 2-pass (`body-pass` + `2x head-pass`) multimodal decomposition (or instant procedural synthesis when `decomposer` is omitted),
* 2) Registers layers to `referenceImage`, applies any user `layerTweaks`, cleans & edge-bleeds all 17 RGBA layers, packs a single GPU texture atlas, and builds Delaunay meshes & 21-vertex 5-vowel mouth morphs,
* 3) Runs the 13-gate geometric, extreme-pose & reference-silhouette-IoU integrity verifier.
*/
async function runPortraitAutoRigPipeline25D(options = {}) {
	var _options$preset3, _options$headCropBoxN3, _options$characterHin, _options$maxRetries, _options$name3;
	const fallbackPreset = options.preset && options.preset !== "custom" ? options.preset : "scholar-mage";
	const presetLabel = (_options$preset3 = options.preset) !== null && _options$preset3 !== void 0 ? _options$preset3 : options.referenceImage ? "custom" : "scholar-mage";
	const normRefForCrop = options.referenceImage ? normalizeReferencePortrait25D(options.referenceImage, 768) : void 0;
	const optimalChroma = options.chromaKeyHex ? { hex: options.chromaKeyHex.toUpperCase() } : selectOptimalChromaKey25D(options.referenceImage);
	const autoHeadCrop = (_options$headCropBoxN3 = options.headCropBoxNorm) !== null && _options$headCropBoxN3 !== void 0 ? _options$headCropBoxN3 : normRefForCrop ? detectHeadCropBoxNorm25D(normRefForCrop) : void 0;
	const prompts = buildDualScaleDecompositionPrompts25D({
		characterHint: options.referenceImage ? options.characterHint : (_options$characterHin = options.characterHint) !== null && _options$characterHin !== void 0 ? _options$characterHin : PORTRAIT_PRESETS_25D[fallbackPreset].label,
		chromaKeyHex: optimalChroma.hex,
		...autoHeadCrop ? { headCropBoxNorm: autoHeadCrop } : {}
	});
	let rawLayers = null;
	let source = "procedural-fallback";
	const maxAttempts = Math.max(1, ((_options$maxRetries = options.maxRetries) !== null && _options$maxRetries !== void 0 ? _options$maxRetries : 1) + 1);
	if (options.decomposer) for (let attempt = 0; attempt < maxAttempts; attempt++) {
		var _options$name2;
		let candidateLayers = await options.decomposer.decomposeDualScale({
			referenceRgba: options.referenceImage,
			prompts
		});
		if (options.layerTweaks) candidateLayers = applyPortraitLayoutTweaks25D(candidateLayers, options.layerTweaks);
		const candidateBundle = packPortraitBundle25D(candidateLayers, {
			name: (_options$name2 = options.name) !== null && _options$name2 !== void 0 ? _options$name2 : "Portrait25D",
			preset: presetLabel,
			...options.tune ? { tune: options.tune } : {}
		});
		const candidateQa = verifyPortraitBundle25D(candidateBundle, { referenceImage: options.referenceImage });
		if (candidateQa.passed || attempt + 1 === maxAttempts) {
			const atlasPng = encodePngRgba(candidateBundle.atlasWidth, candidateBundle.atlasHeight, candidateBundle.atlasRgba);
			return {
				source: "multimodal-api",
				prompts,
				rawLayers: candidateLayers,
				bundle: candidateBundle,
				verification: candidateQa,
				atlasPng,
				metadataJson: serializePortraitBundleJson25D(candidateBundle, candidateQa)
			};
		}
	}
	let derivedHair = options.hairColor;
	let derivedOutfit = options.outfitColor;
	if (options.referenceImage && (!derivedHair || !derivedOutfit)) {
		var _derivedHair, _derivedOutfit;
		const { width, height, rgba } = options.referenceImage;
		const sampleRegion = (y0f, y1f) => {
			let r = 0;
			let g = 0;
			let b = 0;
			let n = 0;
			for (let y = Math.floor(height * y0f); y < Math.floor(height * y1f); y += 2) for (let x = Math.floor(width * .3); x < Math.floor(width * .7); x += 2) {
				const i = (y * width + x) * 4;
				if (rgba[i + 3] > 128) {
					r += rgba[i];
					g += rgba[i + 1];
					b += rgba[i + 2];
					n++;
				}
			}
			return n > 0 ? rgbToHex([
				Math.round(r / n),
				Math.round(g / n),
				Math.round(b / n)
			]) : void 0;
		};
		(_derivedHair = derivedHair) !== null && _derivedHair !== void 0 ? _derivedHair : derivedHair = sampleRegion(.05, .22);
		(_derivedOutfit = derivedOutfit) !== null && _derivedOutfit !== void 0 ? _derivedOutfit : derivedOutfit = sampleRegion(.62, .88);
	}
	rawLayers = createProceduralPortraitLayers25D({
		...options,
		preset: fallbackPreset,
		hairColor: derivedHair,
		outfitColor: derivedOutfit
	});
	if (options.layerTweaks) rawLayers = applyPortraitLayoutTweaks25D(rawLayers, options.layerTweaks);
	const bundle = packPortraitBundle25D(rawLayers, {
		name: (_options$name3 = options.name) !== null && _options$name3 !== void 0 ? _options$name3 : "AstralScholar",
		preset: presetLabel,
		...options.tune ? { tune: options.tune } : {}
	});
	const verification = verifyPortraitBundle25D(bundle);
	const atlasPng = encodePngRgba(bundle.atlasWidth, bundle.atlasHeight, bundle.atlasRgba);
	return {
		source,
		prompts,
		rawLayers,
		bundle,
		verification,
		atlasPng,
		metadataJson: serializePortraitBundleJson25D(bundle, verification)
	};
}
export { synthesizeMouthVowelMorphs25D as $, detectInteractionsHeadBoxPixels25D as A, packPortraitBundle25D as B, cropReturnedLayerFromPage25D as C, decomposeCompositeSheetsToLayers25D as D, decodePngRgbaAsync25D as E, evaluateVisemeWeights25D as F, renderPortraitPoseRgba25D as G, parsePortraitLayerTweaks25D as H, extractChromaKeyAlpha25D as I, resolvePortraitDeformTune25D as J, renderPortraitQaSheet25D as K, fillBackHairInteriorHollow25D as L, ensureNativeNeckSeamOverlap25D as M, ensureNeckChinPlug25D as N, deserializePortraitBundle25D as O, evaluatePortraitPoseDeform25D as P, stepPortraitPhysics25D as Q, frameImageOnWhitePage25D as R, createProceduralPortraitLayers25D as S, decodeJpegRgba25D as T, portrait25d_exports as U, parsePortraitDeformTune25D as V, registerExtractedLayersToReference25D as W, selectOptimalChromaKey25D as X, runPortraitAutoRigPipeline25D as Y, serializePortraitBundleJson25D as Z, cleanPortraitLayerAlpha25D as _, PORTRAIT_DEFORM_TUNE_KEYS_25D as a, createMultimodalPortraitDecomposer25D as b, PORTRAIT_PRESETS_25D as c, applyPortraitLayoutTweaks25D as d, triangulatePortraitLayer25D as et, assembleInteractionsLayers25D as f, chooseInteractionsFrame25D as g, buildInteractionsDecompositionPrompts25D as h, NATIVE_ALPHA_NOISE_FLOOR_25D as i, encodeJpegRgba25D as j, detectHeadCropBoxNorm25D as k, PORTRAIT_VOWELS_25D as l, buildDualScaleDecompositionPrompts25D as m, GEMINI_INTERACTIONS_API_REVISION_25D as n, verifyPortraitBundle25D as nt, PORTRAIT_EXTENDED_LAYERS_25D as o, bowyerWatsonDelaunay25D as p, resetPortraitRigState25D as q, INTERACTIONS_ASPECT_RATIOS_25D as r, zeroTransparentNoiseAlpha25D as rt, PORTRAIT_LAYERS_25D as s, DEFAULT_PORTRAIT_DEFORM_TUNE_25D as t, trimFaceBaseCrownUnderHair25D as tt, applyOpticalAnchorStack25D as u, compute2dEdtSq25D as v, decodeImageRgbaAsync25D as w, createPortraitRigState25D as x, computeReferenceSquareFrameNorm25D as y, normalizeReferencePortrait25D as z };
