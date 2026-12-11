import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { D as rigClipFrameCount, E as evaluateRigClip, G as createRigState, S as compileCustomBodySpec, Y as mat4Mul, _ as parseHexRgb, d as buildBodyPrimitives, f as GRP, g as mixRgb, h as intersectPrimLocal, m as evalSurfaceMark, nt as quatFromEuler, q as mat4Compose, t as DEFAULT_RIG_COLORS, u as addDeclarativePrimitives, v as BUILTIN_ANIM_FRAMES, y as evaluateBuiltinPose } from "./rig-render-6Ep8F4Ya.js";
import { n as bakeNormalMapRgba } from "./tilemap-p3hIBkWh.js";
// src/hd3d.ts
var hd3d_exports = /* @__PURE__ */ __exportAll({
	HD_ISO_PRESETS: () => HD_ISO_PRESETS,
	bakeHdCharacterSheet: () => bakeHdCharacterSheet,
	bakeHdDualGridSheet: () => bakeHdDualGridSheet,
	renderHdCharacterCell: () => renderHdCharacterCell,
	renderHdPropSheet: () => renderHdPropSheet,
	renderHdPropSprite: () => renderHdPropSprite
});
function evalPrimLocalGradient(pr, lx, ly, lz, out) {
	switch (pr.shape) {
		case "ellipsoid":
			out[0] = lx;
			out[1] = ly;
			out[2] = lz;
			return;
		case "super": {
			var _pr$sq;
			const p = Math.max(2, (_pr$sq = pr.sq) !== null && _pr$sq !== void 0 ? _pr$sq : 2.6) - 1;
			out[0] = Math.sign(lx) * Math.abs(lx) ** p;
			out[1] = Math.sign(ly) * Math.abs(ly) ** p;
			out[2] = Math.sign(lz) * Math.abs(lz) ** p;
			return;
		}
		case "box":
			out[0] = Math.sign(lx) * Math.abs(lx) ** 7;
			out[1] = Math.sign(ly) * Math.abs(ly) ** 7;
			out[2] = Math.sign(lz) * Math.abs(lz) ** 7;
			return;
		case "capsule": {
			var _pr$capLen;
			const L = ((_pr$capLen = pr.capLen) !== null && _pr$capLen !== void 0 ? _pr$capLen : 1) * 2;
			const cy = Math.max(-L, Math.min(0, ly));
			out[0] = lx;
			out[1] = ly - cy;
			out[2] = lz;
			return;
		}
		case "cylinder":
			if (Math.abs(ly) > .96) {
				out[0] = lx * .18;
				out[1] = Math.sign(ly);
				out[2] = lz * .18;
			} else {
				const rim = Math.max(0, (Math.abs(ly) - .84) / .12);
				out[0] = lx;
				out[1] = Math.sign(ly) * rim * .65;
				out[2] = lz;
			}
			return;
		case "cone":
			if (ly < -.97) {
				out[0] = 0;
				out[1] = -1;
				out[2] = 0;
			} else {
				out[0] = lx;
				out[1] = .25 * Math.max(.05, 1 - ly);
				out[2] = lz;
			}
			return;
		case "torus": {
			var _pr$torusR;
			const f = 1 - ((_pr$torusR = pr.torusR) !== null && _pr$torusR !== void 0 ? _pr$torusR : 2.5) / (Math.hypot(lx, lz) || 1e-6);
			out[0] = lx * f;
			out[1] = ly;
			out[2] = lz * f;
			return;
		}
	}
}
function buildHdBaseColorTable(colors) {
	var _colors$scarf;
	const t = new Array(256);
	t[1] = { rgb: colors.fur.fur };
	t[2] = { rgb: colors.belly };
	t[3] = { rgb: (_colors$scarf = colors.scarf) !== null && _colors$scarf !== void 0 ? _colors$scarf : [
		214,
		69,
		53
	] };
	t[4] = { rgb: [
		34,
		26,
		44
	] };
	t[5] = {
		rgb: [
			255,
			255,
			255
		],
		emissive: true
	};
	t[6] = { rgb: [
		148,
		130,
		190
	] };
	t[7] = { rgb: [
		247,
		138,
		152
	] };
	t[8] = { rgb: mixRgb(colors.fur.shade, [
		28,
		18,
		28
	], .5) };
	t[9] = { rgb: mixRgb(colors.fur.fur, [
		235,
		145,
		155
	], .4) };
	t[11] = { rgb: colors.fur.shade };
	t[12] = { rgb: colors.belly };
	t[13] = { rgb: [
		52,
		28,
		36
	] };
	t[14] = { rgb: [
		252,
		205,
		84
	] };
	t[15] = { rgb: [
		240,
		128,
		150
	] };
	t[16] = { rgb: [
		247,
		172,
		182
	] };
	t[17] = {
		rgb: [
			56,
			189,
			248
		],
		emissive: true
	};
	t[18] = { rgb: colors.belly };
	t[19] = { rgb: colors.fur.fur };
	t[41] = {
		rgb: [
			224,
			247,
			255
		],
		emissive: true
	};
	return t;
}
function resolveMaterialRgb(matId, palette, baseTable) {
	const entry = baseTable[matId];
	if (entry) return {
		rgb: entry.rgb,
		emissive: Boolean(entry.emissive)
	};
	const p = palette[matId];
	if (!p) return {
		rgb: [
			148,
			163,
			184
		],
		emissive: false
	};
	if (p.fixed) return {
		rgb: p.fixed,
		emissive: !p.ol
	};
	if (p.ramp) return {
		rgb: p.ramp[1],
		emissive: false
	};
	return {
		rgb: [
			148,
			163,
			184
		],
		emissive: false
	};
}
const SUN_DIR = (() => {
	const x = -.46, y = .75, z = .48;
	const l = Math.hypot(x, y, z);
	return [
		x / l,
		y / l,
		z / l
	];
})();
function rasterizeSmoothHd(prims, palette, baseTable, opts) {
	const nw = opts.width;
	const nh = opts.height;
	const ss = Math.max(1, Math.min(4, Math.floor(opts.ss)));
	const W = nw * ss;
	const totalSS = W * (nh * ss);
	const scalePx = opts.worldScalePx;
	const cosE = opts.cosE;
	const sinE = opts.sinE;
	const ssR = new Float32Array(totalSS);
	const ssG = new Float32Array(totalSS);
	const ssB = new Float32Array(totalSS);
	const ssA = new Float32Array(totalSS);
	const ssNx = new Float32Array(totalSS);
	const ssNy = new Float32Array(totalSS);
	const ssNz = new Float32Array(totalSS);
	const ssGrp = new Uint8Array(totalSS);
	const ssTau = new Float32Array(totalSS).fill(-1e9);
	const vx = 0, vy = sinE, vz = cosE;
	const hx0 = SUN_DIR[0] + vx, hy0 = SUN_DIR[1] + vy, hz0 = SUN_DIR[2] + vz;
	const hLen = Math.hypot(hx0, hy0, hz0) || 1;
	const hx = hx0 / hLen, hy = hy0 / hLen, hz = hz0 / hLen;
	const gradLocal = [
		0,
		1,
		0
	];
	for (let pi = 0; pi < prims.length; pi++) {
		const pr = prims[pi];
		const m = pr.invWorld;
		const ldx = m[4] * vy + m[8] * vz;
		const ldy = m[5] * vy + m[9] * vz;
		const ldz = m[6] * vy + m[10] * vz;
		for (let py = pr.minY; py <= pr.maxY; py++) {
			const sy = (opts.groundY - (py + .5) / ss) / scalePx;
			const woy = sy * cosE;
			const woz = -sy * sinE;
			const baseRow = py * W;
			const loyBase = m[4] * woy + m[8] * woz + m[12];
			const lmyBase = m[5] * woy + m[9] * woz + m[13];
			const lnzBase = m[6] * woy + m[10] * woz + m[14];
			for (let px = pr.minX; px <= pr.maxX; px++) {
				const wox = ((px + .5) / ss - nw * .5) / scalePx;
				const lox = m[0] * wox + loyBase;
				const loy = m[1] * wox + lmyBase;
				const loz = m[2] * wox + lnzBase;
				const tau = intersectPrimLocal(pr, lox, loy, loz, ldx, ldy, ldz);
				if (tau <= -1e8) continue;
				const idx = baseRow + px;
				if (tau <= ssTau[idx]) continue;
				const hitLx = lox + tau * ldx;
				const hitLy = loy + tau * ldy;
				const hitLz = loz + tau * ldz;
				const { rgb: albedo, emissive } = resolveMaterialRgb(pr.headMark || pr.torsoMark ? evalSurfaceMark(pr, hitLx, hitLy, hitLz) : pr.mat, palette, baseTable);
				ssTau[idx] = tau;
				ssGrp[idx] = pr.grp;
				ssA[idx] = 1;
				evalPrimLocalGradient(pr, hitLx, hitLy, hitLz, gradLocal);
				let nx = m[0] * gradLocal[0] + m[1] * gradLocal[1] + m[2] * gradLocal[2];
				let ny = m[4] * gradLocal[0] + m[5] * gradLocal[1] + m[6] * gradLocal[2];
				let nz = m[8] * gradLocal[0] + m[9] * gradLocal[1] + m[10] * gradLocal[2];
				const nLen = Math.hypot(nx, ny, nz) || 1;
				nx /= nLen;
				ny /= nLen;
				nz /= nLen;
				const cnx = nx;
				const cny = ny * cosE - nz * sinE;
				const cnz = Math.max(.08, ny * sinE + nz * cosE);
				const cnLen = Math.hypot(cnx, cny, cnz) || 1;
				ssNx[idx] = cnx / cnLen;
				ssNy[idx] = cny / cnLen;
				ssNz[idx] = cnz / cnLen;
				if (emissive || pr.flat) {
					ssR[idx] = Math.min(255, albedo[0] * 1.06);
					ssG[idx] = Math.min(255, albedo[1] * 1.06);
					ssB[idx] = Math.min(255, albedo[2] * 1.06);
					continue;
				}
				const ndotl = nx * SUN_DIR[0] + ny * SUN_DIR[1] + nz * SUN_DIR[2];
				const wrap = Math.max(0, Math.min(1, (ndotl + .38) / 1.38));
				const smoothDiff = wrap * wrap * (3 - 2 * wrap);
				const hemi = .5 + .5 * ny;
				const spec = Math.max(0, nx * hx + ny * hy + nz * hz) ** 20 * .24;
				const rim = (1 - Math.max(0, nx * vx + ny * vy + nz * vz)) ** 3 * .14 * Math.max(0, ny + .3);
				const shadowR = albedo[0] * .46 + 10;
				const shadowG = albedo[1] * .44 + 8;
				const shadowB = Math.min(255, albedo[2] * .54 + 22);
				const litR = Math.min(255, albedo[0] * 1.14 + 14 * hemi);
				const litG = Math.min(255, albedo[1] * 1.11 + 10 * hemi);
				const litB = Math.min(255, albedo[2] * 1.05 + 6 * hemi);
				const r = shadowR + (litR - shadowR) * smoothDiff + (spec + rim) * 255;
				const g = shadowG + (litG - shadowG) * smoothDiff + (spec * .96 + rim * .9) * 255;
				const b = shadowB + (litB - shadowB) * smoothDiff + (spec * .88 + rim * 1.05) * 255;
				ssR[idx] = Math.max(0, Math.min(255, r));
				ssG[idx] = Math.max(0, Math.min(255, g));
				ssB[idx] = Math.max(0, Math.min(255, b));
			}
		}
	}
	const pxCount = nw * nh;
	const baseR = new Float32Array(pxCount);
	const baseG = new Float32Array(pxCount);
	const baseB = new Float32Array(pxCount);
	const baseA = new Float32Array(pxCount);
	const baseNx = new Float32Array(pxCount);
	const baseNy = new Float32Array(pxCount);
	const baseNz = new Float32Array(pxCount).fill(1);
	const topTau = new Float32Array(pxCount).fill(-1e9);
	const topGrp = new Uint8Array(pxCount);
	const invSamples = 1 / (ss * ss);
	for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
		let sr = 0, sg = 0, sb = 0, sa = 0;
		let snx = 0, sny = 0, snz = 0;
		let maxTau = -1e9, grp = 0;
		const y0 = y * ss, x0 = x * ss;
		for (let sy = 0; sy < ss; sy++) {
			const row = (y0 + sy) * W + x0;
			for (let sx = 0; sx < ss; sx++) {
				const i = row + sx;
				if (ssA[i] > 0) {
					sr += ssR[i];
					sg += ssG[i];
					sb += ssB[i];
					sa += ssA[i];
					snx += ssNx[i];
					sny += ssNy[i];
					snz += ssNz[i];
					if (ssTau[i] > maxTau) {
						maxTau = ssTau[i];
						grp = ssGrp[i];
					}
				}
			}
		}
		const k = y * nw + x;
		if (sa > 0) {
			baseR[k] = sr / sa;
			baseG[k] = sg / sa;
			baseB[k] = sb / sa;
			baseA[k] = sa * invSamples;
			const nl = Math.hypot(snx, sny, snz) || 1;
			baseNx[k] = snx / nl;
			baseNy[k] = sny / nl;
			baseNz[k] = snz / nl;
			topTau[k] = maxTau;
			topGrp[k] = grp;
		}
	}
	const out = new Uint8ClampedArray(pxCount * 4);
	const normOut = new Uint8ClampedArray(pxCount * 4);
	const ow = Math.max(0, opts.outlineWidthPx);
	const searchR = Math.ceil(ow + 1);
	const olR = opts.outlineRgb[0], olG = opts.outlineRgb[1], olB = opts.outlineRgb[2];
	const shadowRx = opts.shadowRadiusWorld * scalePx;
	const shadowRy = shadowRx * sinE;
	for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
		const k = y * nw + x;
		let cov = baseA[k];
		let r = baseR[k];
		let g = baseG[k];
		let b = baseB[k];
		if (cov > .6 && ow > 0) {
			let crease = 0;
			const myTau = topTau[k];
			const myGrp = topGrp[k];
			for (const [dx, dy] of [
				[1, 0],
				[-1, 0],
				[0, 1],
				[0, -1]
			]) {
				const nx = x + dx, ny = y + dy;
				if (nx < 0 || ny < 0 || nx >= nw || ny >= nh) continue;
				const nk = ny * nw + nx;
				if (baseA[nk] > .5 && topGrp[nk] !== myGrp && topTau[nk] > myTau + 2.2) crease = Math.max(crease, .52);
			}
			if (crease > 0) {
				r = r * (1 - crease) + olR * crease;
				g = g * (1 - crease) + olG * crease;
				b = b * (1 - crease) + olB * crease;
			}
		}
		let strokeAlpha = 0;
		if (ow > 0 && cov < .999) {
			let minDist = 1e9;
			for (let dy = -searchR; dy <= searchR; dy++) {
				const ny = y + dy;
				if (ny < 0 || ny >= nh) continue;
				for (let dx = -searchR; dx <= searchR; dx++) {
					const nx = x + dx;
					if (nx < 0 || nx >= nw) continue;
					const na = baseA[ny * nw + nx];
					if (na <= .15) continue;
					const d = Math.hypot(dx, dy) - (na - .5) * .85;
					if (d < minDist) minDist = d;
				}
			}
			if (minDist < ow + .65) strokeAlpha = Math.max(0, Math.min(1, ow + .5 - minDist));
		}
		let shadowAlpha = 0;
		if (opts.groundShadow && shadowRx > 1 && shadowRy > 1) {
			const sx = (x + .5 - nw * .5) / shadowRx;
			const sy = (y + .5 - opts.groundY) / shadowRy;
			const d2 = sx * sx + sy * sy;
			if (d2 < 1) shadowAlpha = (1 - d2) ** 1.8 * .42;
		}
		let pr = r * cov;
		let pg = g * cov;
		let pb = b * cov;
		let pa = cov;
		if (strokeAlpha > 0) {
			const rem = 1 - pa;
			pr += olR * strokeAlpha * rem;
			pg += olG * strokeAlpha * rem;
			pb += olB * strokeAlpha * rem;
			pa += strokeAlpha * rem;
		}
		if (shadowAlpha > 0) {
			const rem = 1 - pa;
			pr += 12 * shadowAlpha * rem;
			pg += 15 * shadowAlpha * rem;
			pb += 24 * shadowAlpha * rem;
			pa += shadowAlpha * rem;
		}
		const o = k * 4;
		if (pa > 1e-4) {
			out[o] = Math.round(Math.min(255, pr / pa));
			out[o + 1] = Math.round(Math.min(255, pg / pa));
			out[o + 2] = Math.round(Math.min(255, pb / pa));
			out[o + 3] = Math.round(Math.min(255, pa * 255));
		}
		if (cov > .001) {
			normOut[o] = Math.round((baseNx[k] * .5 + .5) * 255);
			normOut[o + 1] = Math.round((baseNy[k] * .5 + .5) * 255);
			normOut[o + 2] = Math.round((baseNz[k] * .5 + .5) * 255);
			normOut[o + 3] = Math.round(Math.min(255, Math.max(cov, strokeAlpha) * 255));
		} else {
			normOut[o] = 128;
			normOut[o + 1] = 128;
			normOut[o + 2] = 255;
			normOut[o + 3] = 0;
		}
	}
	return {
		width: nw,
		height: nh,
		rgba: out,
		normalRgba: normOut
	};
}
function reprojectPrimsForHd(prims, width, height, groundY, scalePx, cosE, sinE, ss) {
	const W = width * ss;
	const H = height * ss;
	const out = [];
	for (const p of prims) {
		var _p$torusR, _p$capLen, _p$torusR2, _p$capLen2;
		const world = invert4x4(p.invWorld);
		if (!world) continue;
		const bx = p.shape === "torus" ? ((_p$torusR = p.torusR) !== null && _p$torusR !== void 0 ? _p$torusR : 2) + 1.2 : 1.1;
		const by = p.shape === "capsule" ? ((_p$capLen = p.capLen) !== null && _p$capLen !== void 0 ? _p$capLen : 1) + 1.15 : p.shape === "torus" ? 1.2 : 1.1;
		const bz = p.shape === "torus" ? ((_p$torusR2 = p.torusR) !== null && _p$torusR2 !== void 0 ? _p$torusR2 : 2) + 1.2 : 1.1;
		const yMinL = p.shape === "capsule" ? -(((_p$capLen2 = p.capLen) !== null && _p$capLen2 !== void 0 ? _p$capLen2 : 1) * 2 + 1.15) : -by;
		const yMaxL = p.shape === "capsule" ? 1.15 : by;
		let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
		for (let ix = 0; ix < 2; ix++) {
			const lx = ix ? bx : -bx;
			for (let iy = 0; iy < 2; iy++) {
				const ly = iy ? yMaxL : yMinL;
				for (let iz = 0; iz < 2; iz++) {
					const lz = iz ? bz : -bz;
					const wx = world[0] * lx + world[4] * ly + world[8] * lz + world[12];
					const wy = world[1] * lx + world[5] * ly + world[9] * lz + world[13];
					const wz = world[2] * lx + world[6] * ly + world[10] * lz + world[14];
					const sx = (width * .5 + wx * scalePx) * ss;
					const sy = (groundY - (wy * cosE - wz * sinE) * scalePx) * ss;
					if (sx < minX) minX = sx;
					if (sx > maxX) maxX = sx;
					if (sy < minY) minY = sy;
					if (sy > maxY) maxY = sy;
				}
			}
		}
		const x0 = Math.max(0, Math.floor(minX) - 2);
		const x1 = Math.min(W - 1, Math.ceil(maxX) + 2);
		const y0 = Math.max(0, Math.floor(minY) - 2);
		const y1 = Math.min(H - 1, Math.ceil(maxY) + 2);
		if (x0 <= x1 && y0 <= y1) out.push({
			...p,
			minX: x0,
			maxX: x1,
			minY: y0,
			maxY: y1
		});
	}
	return out;
}
function invert4x4(m) {
	const inv = /* @__PURE__ */ new Float64Array(16);
	const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
	const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
	const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
	const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
	const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
	const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
	const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
	const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
	let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
	if (Math.abs(det) < 1e-12) return null;
	det = 1 / det;
	inv[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
	inv[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
	inv[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
	inv[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
	inv[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
	inv[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
	inv[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
	inv[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
	inv[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
	inv[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
	inv[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
	inv[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
	inv[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
	inv[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
	inv[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
	inv[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
	return inv;
}
/**
* Render a single smooth high-resolution (`cellSize x cellSize`, default `96x96`) 2:1 isometric 3D character cell
* with 3x3 SSAA anti-aliasing, analytical surface normals, and smooth dark ink outlines.
*/
function renderHdCharacterCell(bodyOrCustom, animOrClip, frame = 0, yawRad = Math.PI * .25, opts = {}) {
	var _opts$cellSize, _opts$ss, _opts$elevDeg, _opts$colors, _state$body$customCol, _opts$cosmetics, _opts$outlineWidthPx;
	const isCustomSpec = typeof bodyOrCustom === "object" && "base" in bodyOrCustom;
	const body = isCustomSpec ? compileCustomBodySpec(bodyOrCustom) : bodyOrCustom;
	const cellSize = Math.max(32, Math.floor((_opts$cellSize = opts.cellSize) !== null && _opts$cellSize !== void 0 ? _opts$cellSize : 96));
	const ss = (_opts$ss = opts.ss) !== null && _opts$ss !== void 0 ? _opts$ss : 3;
	const elevRad = ((_opts$elevDeg = opts.elevDeg) !== null && _opts$elevDeg !== void 0 ? _opts$elevDeg : 30) * Math.PI / 180;
	const cosE = Math.cos(elevRad);
	const sinE = Math.sin(elevRad);
	const scalePx = cellSize / 32 * .86;
	const groundY = cellSize * .84;
	const colors = (_opts$colors = opts.colors) !== null && _opts$colors !== void 0 ? _opts$colors : isCustomSpec && bodyOrCustom.defaultColors ? {
		fur: bodyOrCustom.defaultColors.fur ? {
			fur: parseHexRgb(bodyOrCustom.defaultColors.fur),
			shade: DEFAULT_RIG_COLORS.fur.shade
		} : DEFAULT_RIG_COLORS.fur,
		belly: bodyOrCustom.defaultColors.belly ? parseHexRgb(bodyOrCustom.defaultColors.belly) : DEFAULT_RIG_COLORS.belly,
		scarf: bodyOrCustom.defaultColors.scarf === null ? null : bodyOrCustom.defaultColors.scarf ? parseHexRgb(bodyOrCustom.defaultColors.scarf) : DEFAULT_RIG_COLORS.scarf
	} : DEFAULT_RIG_COLORS;
	let state = typeof animOrClip === "string" ? evaluateBuiltinPose(body, animOrClip, frame, 0) : evaluateRigClip(body, animOrClip, frame, 0);
	const rootState = createRigState(body, yawRad);
	state.bones.root.quat = rootState.bones.root.quat;
	const localTmp = /* @__PURE__ */ new Float64Array(16);
	const order = [
		"root",
		"hips",
		"chest",
		"neck",
		"head",
		"armL",
		"armR",
		"legL",
		"legR",
		"tail0",
		"tail1",
		"tail2"
	];
	const parents = {
		root: null,
		hips: "root",
		chest: "hips",
		neck: "chest",
		head: "neck",
		armL: "chest",
		armR: "chest",
		legL: "hips",
		legR: "hips",
		tail0: "hips",
		tail1: "tail0",
		tail2: "tail1"
	};
	for (const bName of order) {
		const b = state.bones[bName];
		mat4Compose(b.pos, b.quat, b.scale, localTmp);
		const pName = parents[bName];
		if (!pName) b.world.set(localTmp);
		else mat4Mul(state.bones[pName].world, localTmp, b.world);
	}
	const palette = new Array(256);
	const baseTable = buildHdBaseColorTable(colors);
	if ((_state$body$customCol = state.body.customColors) === null || _state$body$customCol === void 0 ? void 0 : _state$body$customCol.eye) {
		const eyeEntry = {
			rgb: parseHexRgb(state.body.customColors.eye),
			emissive: true
		};
		baseTable[4] = eyeEntry;
		baseTable[17] = eyeEntry;
	}
	const hdPrims = reprojectPrimsForHd(buildBodyPrimitives(state, colors, (_opts$cosmetics = opts.cosmetics) !== null && _opts$cosmetics !== void 0 ? _opts$cosmetics : [], palette, 256, 1), cellSize, cellSize, groundY, scalePx, cosE, sinE, ss);
	const outlineRgb = opts.outlineColor ? typeof opts.outlineColor === "string" ? parseHexRgb(opts.outlineColor) : opts.outlineColor : [
		26,
		22,
		34
	];
	return rasterizeSmoothHd(hdPrims, palette, baseTable, {
		width: cellSize,
		height: cellSize,
		groundY,
		worldScalePx: scalePx,
		cosE,
		sinE,
		ss,
		outlineWidthPx: (_opts$outlineWidthPx = opts.outlineWidthPx) !== null && _opts$outlineWidthPx !== void 0 ? _opts$outlineWidthPx : Math.max(1.85, cellSize / 46),
		outlineRgb: opts.outlineColor ? outlineRgb : [
			20,
			16,
			28
		],
		groundShadow: opts.groundShadow !== false,
		shadowRadiusWorld: 9.2
	});
}
/**
* Bake a multi-direction 2:1 isometric (`45°, 135°, 225°, 315°` or 8-dir) smooth pre-rendered 3D character spritesheet!
*/
function bakeHdCharacterSheet(bodyOrCustom, opts = {}) {
	var _opts$cellSize2, _opts$dirs, _opts$baseYawDeg, _opts$rows;
	const cellSize = Math.max(32, Math.floor((_opts$cellSize2 = opts.cellSize) !== null && _opts$cellSize2 !== void 0 ? _opts$cellSize2 : 96));
	const dirs = (_opts$dirs = opts.dirs) !== null && _opts$dirs !== void 0 ? _opts$dirs : 4;
	const baseYawRad = ((_opts$baseYawDeg = opts.baseYawDeg) !== null && _opts$baseYawDeg !== void 0 ? _opts$baseYawDeg : 45) * Math.PI / 180;
	const rowsSpec = (_opts$rows = opts.rows) !== null && _opts$rows !== void 0 ? _opts$rows : [{
		clip: "walk",
		name: "walk"
	}];
	let maxFrames = 1;
	const resolved = rowsSpec.map((r) => {
		var _BUILTIN_ANIM_FRAMES$, _BUILTIN_ANIM_FRAMES$2;
		const fc = typeof r.clip === "string" ? (_BUILTIN_ANIM_FRAMES$ = (_BUILTIN_ANIM_FRAMES$2 = BUILTIN_ANIM_FRAMES[r.clip]) === null || _BUILTIN_ANIM_FRAMES$2 === void 0 ? void 0 : _BUILTIN_ANIM_FRAMES$2.frames) !== null && _BUILTIN_ANIM_FRAMES$ !== void 0 ? _BUILTIN_ANIM_FRAMES$ : 4 : rigClipFrameCount(r.clip);
		if (fc > maxFrames) maxFrames = fc;
		return {
			clip: r.clip,
			frameCount: fc
		};
	});
	const rowCount = resolved.length * dirs;
	const width = maxFrames * cellSize;
	const height = rowCount * cellSize;
	const rgba = new Uint8ClampedArray(width * height * 4);
	const normalRgba = opts.bakeNormals ? new Uint8ClampedArray(width * height * 4) : void 0;
	if (normalRgba) for (let i = 0; i < normalRgba.length; i += 4) {
		normalRgba[i] = 128;
		normalRgba[i + 1] = 128;
		normalRgba[i + 2] = 255;
		normalRgba[i + 3] = 0;
	}
	let rowIdx = 0;
	for (const row of resolved) for (let d = 0; d < dirs; d++) {
		const yaw = baseYawRad + d / dirs * Math.PI * 2;
		for (let f = 0; f < row.frameCount; f++) {
			const arg = typeof row.clip === "string" ? f : row.clip.loop ? f / row.frameCount : row.frameCount > 1 ? f / (row.frameCount - 1) : 0;
			const cell = renderHdCharacterCell(bodyOrCustom, row.clip, arg, yaw, opts);
			const ox = f * cellSize;
			const oy = rowIdx * cellSize;
			for (let y = 0; y < cellSize; y++) {
				const srcOff = y * cellSize * 4;
				const dstOff = ((oy + y) * width + ox) * 4;
				rgba.set(cell.rgba.subarray(srcOff, srcOff + cellSize * 4), dstOff);
				if (normalRgba) normalRgba.set(cell.normalRgba.subarray(srcOff, srcOff + cellSize * 4), dstOff);
			}
		}
		rowIdx++;
	}
	return {
		width,
		height,
		cellSize,
		columns: maxFrames,
		rowCount,
		rgba,
		...normalRgba ? { normalRgba } : {}
	};
}
/**
* Render a smooth high-resolution 2:1 isometric (`elev = 30°`, `yaw = 45° + dir4 * 90°`) pre-rendered 3D world prop
* (turrets, tombs, walls, chests, trees, rocks) with anti-aliased dark ink outlines and ground AO shadow.
*/
function renderHdPropSprite(spec, dir4 = 0, opts = {}) {
	var _opts$resolutionScale, _opts$ss2, _opts$elevDeg2, _opts$baseYawDeg2, _spec$scale, _spec$offset, _spec$primitives, _opts$outlineWidthPx2;
	const resScale = Math.max(1, (_opts$resolutionScale = opts.resolutionScale) !== null && _opts$resolutionScale !== void 0 ? _opts$resolutionScale : 2.25);
	const w = Math.max(32, Math.round(spec.frameW * resScale));
	const h = Math.max(32, Math.round(spec.frameH * resScale));
	const ss = (_opts$ss2 = opts.ss) !== null && _opts$ss2 !== void 0 ? _opts$ss2 : 3;
	const elevRad = ((_opts$elevDeg2 = opts.elevDeg) !== null && _opts$elevDeg2 !== void 0 ? _opts$elevDeg2 : 30) * Math.PI / 180;
	const cosE = Math.cos(elevRad);
	const sinE = Math.sin(elevRad);
	const yaw = ((_opts$baseYawDeg2 = opts.baseYawDeg) !== null && _opts$baseYawDeg2 !== void 0 ? _opts$baseYawDeg2 : 45) * Math.PI / 180 + (Math.floor(dir4) % 4 + 4) % 4 * Math.PI * .5;
	const sc = ((_spec$scale = spec.scale) !== null && _spec$scale !== void 0 ? _spec$scale : 1) * resScale * .88;
	const off = (_spec$offset = spec.offset) !== null && _spec$offset !== void 0 ? _spec$offset : [
		0,
		0,
		0
	];
	const groundY = Math.max(8, Math.min(h - 6, Math.round(spec.baseY * resScale * .94)));
	const palette = new Array(256);
	const baseTable = buildHdBaseColorTable(DEFAULT_RIG_COLORS);
	const nextMatRef = { id: 180 };
	const colorCache = /* @__PURE__ */ new Map();
	const proj = {
		width: w,
		height: h,
		groundY,
		cosE,
		sinE
	};
	const rootM = mat4Compose([
		0,
		0,
		0
	], quatFromEuler(0, yaw, 0, "XYZ"), [
		sc,
		sc,
		sc
	]);
	const offM = mat4Compose(off, [
		0,
		0,
		0,
		1
	], [
		1,
		1,
		1
	]);
	const worldM = mat4Mul(rootM, offM);
	const prims = [];
	if ((_spec$primitives = spec.primitives) === null || _spec$primitives === void 0 ? void 0 : _spec$primitives.length) addDeclarativePrimitives(prims, worldM, spec.primitives, palette, nextMatRef, colorCache, GRP.prop, Math.max(w, h), ss, proj);
	const outlineRgb = opts.outlineColor ? typeof opts.outlineColor === "string" ? parseHexRgb(opts.outlineColor) : opts.outlineColor : [
		26,
		22,
		34
	];
	return rasterizeSmoothHd(prims, palette, baseTable, {
		width: w,
		height: h,
		groundY,
		worldScalePx: 1,
		cosE,
		sinE,
		ss,
		outlineWidthPx: (_opts$outlineWidthPx2 = opts.outlineWidthPx) !== null && _opts$outlineWidthPx2 !== void 0 ? _opts$outlineWidthPx2 : Math.max(1.85, Math.min(w, h) / 46),
		outlineRgb: opts.outlineColor ? outlineRgb : [
			20,
			16,
			28
		],
		groundShadow: opts.groundShadow !== false,
		shadowRadiusWorld: Math.max(spec.tilesW, spec.tilesD) * 9.5 * resScale
	});
}
/** Compile all `1` or `4` isometric directions of a prop into a horizontal smooth HD spritesheet. */
function renderHdPropSheet(spec, opts = {}) {
	const dirs = spec.dirs;
	const first = renderHdPropSprite(spec, 0, opts);
	const fw = first.width;
	const fh = first.height;
	const width = fw * dirs;
	const rgba = new Uint8ClampedArray(width * fh * 4);
	const normalRgba = new Uint8ClampedArray(width * fh * 4);
	for (let d = 0; d < dirs; d++) {
		const cell = d === 0 ? first : renderHdPropSprite(spec, d, opts);
		for (let y = 0; y < fh; y++) {
			const srcOff = y * fw * 4;
			const dstOff = (y * width + d * fw) * 4;
			rgba.set(cell.rgba.subarray(srcOff, srcOff + fw * 4), dstOff);
			normalRgba.set(cell.normalRgba.subarray(srcOff, srcOff + fw * 4), dstOff);
		}
	}
	return {
		width,
		height: fh,
		frameW: fw,
		frameH: fh,
		dirs,
		rgba,
		normalRgba
	};
}
function hashFloat(ix, iy, seed) {
	let h = ix * 374761393 + iy * 668265263 + seed * 0x55fdc781 | 0;
	h = Math.imul(h ^ h >>> 13, 0x4bf19f61);
	return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function smoothNoise(x, y, period, seed) {
	const px = (x % period + period) % period;
	const py = (y % period + period) % period;
	const x0 = Math.floor(px), y0 = Math.floor(py);
	const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
	const fx = px - x0, fy = py - y0;
	const ux = fx * fx * (3 - 2 * fx);
	const uy = fy * fy * (3 - 2 * fy);
	const a = hashFloat(x0, y0, seed), b = hashFloat(x1, y0, seed);
	const c = hashFloat(x0, y1, seed), d = hashFloat(x1, y1, seed);
	return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
}
function evalSmoothDualGridSdf(mask, u, v) {
	const tl = mask & 1 ? 1 : 0;
	const tr = mask & 2 ? 1 : 0;
	const bl = mask & 4 ? 1 : 0;
	const br = mask & 8 ? 1 : 0;
	const top = tl * (1 - u) + tr * u;
	const bot = bl * (1 - u) + br * u;
	return top * (1 - v) + bot * v - .5;
}
/**
* Bake a smooth, anti-aliased high-resolution (`64x64` default) 16-tile Dual-Grid terrain spritesheet
* with seamless procedural hand-painted gradients, soft sunlit lip bevels, and dark ink borders.
*/
function bakeHdDualGridSheet(spec) {
	var _spec$tileSize, _spec$seed, _spec$outlineWidthPx;
	const ts = Math.max(32, Math.floor((_spec$tileSize = spec.tileSize) !== null && _spec$tileSize !== void 0 ? _spec$tileSize : 64));
	const cols = 4, rows = 4;
	const width = ts * cols, height = ts * rows;
	const rgba = new Uint8ClampedArray(width * height * 4);
	const base = parseHexRgb(spec.baseColor);
	const accent = spec.accentColor ? parseHexRgb(spec.accentColor) : mixRgb(base, [
		255,
		248,
		210
	], .24);
	const shadow = mixRgb(base, [
		32,
		24,
		48
	], .34);
	const ink = [
		28,
		24,
		36
	];
	const seed = (_spec$seed = spec.seed) !== null && _spec$seed !== void 0 ? _spec$seed : 777;
	const ow = ((_spec$outlineWidthPx = spec.outlineWidthPx) !== null && _spec$outlineWidthPx !== void 0 ? _spec$outlineWidthPx : 2) / ts;
	for (let mask = 0; mask < 16; mask++) {
		const ox = mask % cols * ts;
		const oy = Math.floor(mask / cols) * ts;
		for (let ly = 0; ly < ts; ly++) {
			const v = (ly + .5) / ts;
			for (let lx = 0; lx < ts; lx++) {
				const u = (lx + .5) / ts;
				const n1 = smoothNoise(u * 8, v * 8, 8, seed);
				const n2 = smoothNoise(u * 16, v * 16, 16, seed + 41);
				const fbm = n1 * .65 + n2 * .35;
				const sdf = evalSmoothDualGridSdf(mask, u, v) + (mask === 0 || mask === 15 ? 0 : (fbm - .5) * .08);
				const aaWidth = 1.15 / ts;
				const fillCov = Math.max(0, Math.min(1, (sdf + aaWidth) / (2 * aaWidth)));
				const strokeCov = mask === 0 ? 0 : Math.max(0, Math.min(1, (sdf + ow + aaWidth) / (2 * aaWidth)));
				if (strokeCov <= 0 && fillCov <= 0) continue;
				let surf = mixRgb(shadow, accent, Math.max(0, Math.min(1, fbm * 1.15)));
				if (spec.style === "cobble" || spec.style === "stone_brick") {
					const gx = (u * 4 + (Math.floor(v * 4) & 1) * .5) % 1;
					const gy = v * 4 % 1;
					const edgeDist = Math.min(gx, 1 - gx, gy, 1 - gy);
					const groove = Math.max(0, Math.min(1, (edgeDist - .05) / .09));
					surf = mixRgb(shadow, surf, groove);
				}
				const sdfUpLeft = evalSmoothDualGridSdf(mask, Math.max(0, u - .06), Math.max(0, v - .06));
				if (sdf > 0 && sdfUpLeft < .04) surf = mixRgb(surf, [
					255,
					252,
					232
				], .32);
				const pa = Math.max(fillCov, strokeCov);
				const r = surf[0] * fillCov + ink[0] * (pa - fillCov);
				const g = surf[1] * fillCov + ink[1] * (pa - fillCov);
				const b = surf[2] * fillCov + ink[2] * (pa - fillCov);
				const o = ((oy + ly) * width + (ox + lx)) * 4;
				rgba[o] = Math.round(r / pa);
				rgba[o + 1] = Math.round(g / pa);
				rgba[o + 2] = Math.round(b / pa);
				rgba[o + 3] = Math.round(pa * 255);
			}
		}
	}
	const normalRgba = spec.bakeNormals !== false ? bakeNormalMapRgba(rgba, width, height, { strength: 2 }) : void 0;
	return {
		id: spec.id,
		width,
		height,
		tileSize: ts,
		columns: cols,
		rows,
		tileCount: 16,
		rgba,
		...normalRgba ? { normalRgba } : {}
	};
}
const HD_ISO_PRESETS = {
	explorerBody: {
		id: "craft:hd-iso:explorer",
		name: "Tomb Explorer",
		base: "A",
		category: "character",
		head: {
			c: [
				0,
				7,
				.3
			],
			r: [
				8.8,
				7.8,
				8.2
			],
			sq: 2.3
		},
		torso: {
			c: [
				0,
				7.3,
				-.1
			],
			r: [
				6.8,
				6.2,
				6
			],
			sq: 2.4
		},
		belly: {
			c: [
				0,
				6.6,
				2.5
			],
			r: [
				4.8,
				4.5,
				3.8
			]
		},
		muzzle: {
			c: [
				0,
				-2.8,
				6.8
			],
			r: [
				3.2,
				1.8,
				1.8
			]
		},
		nose: [
			0,
			-1.2,
			8.5
		],
		ear: { hidden: true },
		blush: {
			x: 5.8,
			y: -1.8
		},
		tail: { hidden: true },
		eye: {
			x: 3.5,
			y: 1,
			style: "dot"
		},
		colors: {
			head: "#f8cba6",
			muzzle: "#f8cba6",
			nose: "#e6a87c",
			torso: "#0ea5e9",
			belly: "#eab308",
			arm: "#0284c7",
			feet: "#78350f"
		},
		defaultColors: { scarf: "#ef4444" },
		extras: [{
			bone: "head",
			primitives: [
				{
					shape: "ellipsoid",
					pos: [
						0,
						4.6,
						-.2
					],
					size: [
						10.4,
						3.2,
						9.8
					],
					color: "#f59e0b"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						6.8,
						-.2
					],
					size: [
						8.2,
						4.8,
						7.8
					],
					color: "#fbbf24"
				},
				{
					shape: "cylinder",
					pos: [
						-3.2,
						5.4,
						7.6
					],
					size: [
						2.2,
						1.8,
						2.2
					],
					rot: [
						Math.PI * .5,
						0,
						0
					],
					color: "#38bdf8",
					shade: "flat"
				},
				{
					shape: "cylinder",
					pos: [
						3.2,
						5.4,
						7.6
					],
					size: [
						2.2,
						1.8,
						2.2
					],
					rot: [
						Math.PI * .5,
						0,
						0
					],
					color: "#38bdf8",
					shade: "flat"
				}
			]
		}, {
			bone: "chest",
			primitives: [{
				shape: "box",
				pos: [
					0,
					-2.5,
					-6.5
				],
				size: [
					5.2,
					4.8,
					2.8
				],
				color: "#b45309"
			}, {
				shape: "cylinder",
				pos: [
					0,
					2.6,
					-6.5
				],
				size: [
					2,
					10.6,
					2
				],
				rot: [
					0,
					0,
					Math.PI * .5
				],
				color: "#16a34a"
			}]
		}]
	},
	tombMummyBody: {
		id: "craft:hd-iso:tomb-mummy",
		name: "Cursed Tomb Guardian",
		base: "A",
		category: "character",
		head: {
			c: [
				0,
				6.8,
				.6
			],
			r: [
				8.8,
				7.6,
				8
			],
			sq: 2.4
		},
		torso: {
			c: [
				0,
				7.2,
				.1
			],
			r: [
				7.2,
				6.2,
				5.8
			],
			sq: 2.4
		},
		belly: {
			c: [
				0,
				6.5,
				2.4
			],
			r: [
				5,
				4.5,
				3.8
			]
		},
		muzzle: {
			c: [
				0,
				-2.6,
				6.5
			],
			r: [
				3.4,
				1.8,
				1.8
			]
		},
		nose: null,
		ear: { hidden: true },
		blush: { hidden: true },
		tail: { hidden: true },
		eye: {
			x: 3.4,
			y: .8,
			style: "dot"
		},
		colors: {
			head: "#d6c9ab",
			muzzle: "#bfb192",
			eye: "#22d3ee",
			torso: "#c7b99b",
			belly: "#7c3aed",
			arm: "#d6c9ab",
			feet: "#78350f"
		},
		defaultColors: { scarf: "#eab308" },
		extras: [{
			bone: "head",
			primitives: [
				{
					shape: "torus",
					pos: [
						0,
						2.8,
						.4
					],
					size: [
						7.9,
						1.35,
						7.9
					],
					rot: [
						.12,
						0,
						.08
					],
					color: "#ede4cf"
				},
				{
					shape: "torus",
					pos: [
						0,
						-1.6,
						.6
					],
					size: [
						7.5,
						1.25,
						7.5
					],
					rot: [
						-.08,
						0,
						-.08
					],
					color: "#e2d7be"
				},
				{
					shape: "box",
					pos: [
						0,
						6.2,
						5.8
					],
					size: [
						2.2,
						3,
						1.8
					],
					color: "#eab308"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						6.8,
						7.3
					],
					size: [
						1.3,
						1.5,
						1.1
					],
					color: "#22d3ee",
					shade: "flat"
				}
			]
		}, {
			bone: "chest",
			primitives: [{
				shape: "torus",
				pos: [
					0,
					-.8,
					.2
				],
				size: [
					6.2,
					1.25,
					6.2
				],
				rot: [
					.1,
					0,
					-.12
				],
				color: "#ede4cf"
			}]
		}]
	},
	cosmetics: {
		goldenPickaxe: {
			id: "craft:hd-iso:pickaxe",
			name: "Golden Steel Pickaxe",
			slot: "hand",
			socket: "handR",
			rot: [
				1.15,
				0,
				0
			],
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						4.8,
						0
					],
					size: [
						1.05,
						13,
						1.05
					],
					color: "#92400e"
				},
				{
					shape: "box",
					pos: [
						0,
						10.2,
						0
					],
					size: [
						2.2,
						1.8,
						2.2
					],
					color: "#eab308"
				},
				{
					shape: "cone",
					pos: [
						0,
						10,
						5
					],
					size: [
						1.5,
						4.6,
						1.5
					],
					rot: [
						Math.PI * .52,
						0,
						0
					],
					color: "#38bdf8"
				},
				{
					shape: "cone",
					pos: [
						0,
						10,
						-5
					],
					size: [
						1.5,
						4.6,
						1.5
					],
					rot: [
						-Math.PI * .52,
						0,
						0
					],
					color: "#38bdf8"
				}
			]
		},
		expeditionTorch: {
			id: "craft:hd-iso:torch",
			name: "Expedition Brazier Torch",
			slot: "hand",
			socket: "handL",
			rot: [
				1.65,
				0,
				-.25
			],
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						4.2,
						0
					],
					size: [
						1.05,
						10.5,
						1.05
					],
					color: "#78350f"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						9,
						0
					],
					size: [
						2.1,
						2.6,
						2.1
					],
					color: "#475569"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						12,
						0
					],
					size: [
						3,
						4.2,
						3
					],
					color: "#f97316",
					shade: "flat",
					outline: false
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						12.8,
						0
					],
					size: [
						1.8,
						2.6,
						1.8
					],
					color: "#fde047",
					shade: "flat",
					outline: false
				}
			]
		}
	},
	clips: {
		swing: {
			id: "craft:hd-iso:swing",
			name: "Mine / Chop Swing",
			durationMs: 480,
			fps: 8,
			dirs: 16,
			loop: true,
			keyframes: [
				{
					at: 0,
					ease: "easeOut",
					bones: { chest: { rot: [
						-.18,
						0,
						0
					] } },
					reach: { armR: { target: [
						-4.5,
						8.5,
						2
					] } }
				},
				{
					at: .45,
					ease: "easeInOut",
					bones: { chest: { rot: [
						.28,
						0,
						0
					] } },
					reach: { armR: { target: [
						-2,
						-4.5,
						10.5
					] } }
				},
				{
					at: 1,
					ease: "easeOut",
					bones: { chest: { rot: [
						-.18,
						0,
						0
					] } },
					reach: { armR: { target: [
						-4.5,
						8.5,
						2
					] } }
				}
			]
		},
		shamble: {
			id: "craft:hd-iso:shamble",
			name: "Mummy Raid Shamble",
			durationMs: 800,
			fps: 6,
			dirs: 16,
			loop: true,
			keyframes: [{
				at: 0,
				bones: {
					chest: { rot: [
						.26,
						0,
						-.1
					] },
					head: { rot: [
						.12,
						0,
						.14
					] },
					legL: { rot: [
						-.45,
						0,
						0
					] },
					legR: { rot: [
						.45,
						0,
						0
					] }
				},
				reach: {
					armL: { target: [
						4.2,
						-.5,
						10.5
					] },
					armR: { target: [
						-4.2,
						-1.2,
						9.8
					] }
				}
			}, {
				at: .5,
				bones: {
					chest: { rot: [
						.3,
						0,
						.1
					] },
					head: { rot: [
						.15,
						0,
						-.14
					] },
					legL: { rot: [
						.45,
						0,
						0
					] },
					legR: { rot: [
						-.45,
						0,
						0
					] }
				},
				reach: {
					armL: { target: [
						4.2,
						-1.2,
						9.8
					] },
					armR: { target: [
						-4.2,
						-.5,
						10.5
					] }
				}
			}]
		}
	},
	props: {
		pharaohObelisk: {
			id: "craft:hd-iso:obelisk",
			name: "Ancient Tomb Obelisk",
			group: "game",
			tilesW: 2,
			tilesD: 2,
			frameW: 44,
			frameH: 58,
			dirs: 4,
			baseY: 50,
			solidMask: 15,
			primitives: [
				{
					shape: "box",
					pos: [
						0,
						3,
						0
					],
					size: [
						13.5,
						3,
						13.5
					],
					color: "#d97706"
				},
				{
					shape: "box",
					pos: [
						0,
						8,
						0
					],
					size: [
						10.5,
						2.5,
						10.5
					],
					color: "#f59e0b"
				},
				{
					shape: "box",
					pos: [
						0,
						22.5,
						0
					],
					size: [
						6.8,
						12.5,
						6.8
					],
					color: "#fbbf24"
				},
				{
					shape: "cone",
					pos: [
						0,
						39.5,
						0
					],
					size: [
						7.6,
						9.5,
						7.6
					],
					color: "#eab308"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						22,
						6.9
					],
					size: [
						2.6,
						5.2,
						1.2
					],
					color: "#06b6d4",
					shade: "flat",
					outline: false
				}
			]
		},
		ballistaTurret: {
			id: "craft:hd-iso:ballista",
			name: " Twin-Arm Defense Ballista",
			group: "game",
			tilesW: 2,
			tilesD: 2,
			frameW: 46,
			frameH: 52,
			dirs: 4,
			baseY: 44,
			solidMask: 15,
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						5,
						0
					],
					size: [
						13,
						10,
						13
					],
					color: "#64748b"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						12,
						0
					],
					size: [
						9.5,
						6,
						9.5
					],
					color: "#b45309"
				},
				{
					shape: "box",
					pos: [
						0,
						18.5,
						2
					],
					size: [
						3.2,
						2.6,
						11.5
					],
					color: "#d97706"
				},
				{
					shape: "box",
					pos: [
						0,
						19.2,
						8.5
					],
					size: [
						13.5,
						1.8,
						2.2
					],
					color: "#475569"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						20.8,
						5.5
					],
					size: [
						1.1,
						14,
						1.1
					],
					rot: [
						Math.PI * .5,
						0,
						0
					],
					color: "#e2e8f0"
				},
				{
					shape: "cone",
					pos: [
						0,
						20.8,
						13.5
					],
					size: [
						2.2,
						4.5,
						2.2
					],
					rot: [
						Math.PI * .5,
						0,
						0
					],
					color: "#ef4444"
				}
			]
		},
		fortressWall: {
			id: "craft:hd-iso:wall",
			name: "Reinforced Bastion Wall",
			group: "game",
			tilesW: 1,
			tilesD: 1,
			frameW: 40,
			frameH: 46,
			dirs: 4,
			baseY: 39,
			solidMask: 1,
			primitives: [
				{
					shape: "box",
					pos: [
						0,
						10.5,
						0
					],
					size: [
						11.5,
						10.5,
						9.5
					],
					color: "#94a3b8"
				},
				{
					shape: "box",
					pos: [
						0,
						21.5,
						0
					],
					size: [
						12.5,
						2.4,
						10.5
					],
					color: "#cbd5e1"
				},
				{
					shape: "cylinder",
					pos: [
						-9.2,
						13,
						7.5
					],
					size: [
						3.2,
						26,
						3.2
					],
					color: "#b45309"
				},
				{
					shape: "cylinder",
					pos: [
						9.2,
						13,
						7.5
					],
					size: [
						3.2,
						26,
						3.2
					],
					color: "#b45309"
				}
			]
		},
		stylizedTree: {
			id: "craft:hd-iso:tree",
			name: "Lush Island Canopy Tree",
			group: "nature",
			tilesW: 1,
			tilesD: 1,
			frameW: 46,
			frameH: 58,
			dirs: 1,
			baseY: 50,
			solidMask: 1,
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						9,
						0
					],
					size: [
						3.8,
						18,
						3.8
					],
					color: "#92400e"
				},
				{
					shape: "ellipsoid",
					pos: [
						-6.5,
						23,
						2
					],
					size: [
						9.5,
						8.2,
						9
					],
					color: "#16a34a"
				},
				{
					shape: "ellipsoid",
					pos: [
						6.8,
						24,
						1.5
					],
					size: [
						9.2,
						8,
						8.8
					],
					color: "#22c55e"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						31,
						0
					],
					size: [
						11.2,
						10.2,
						10.8
					],
					color: "#4ade80"
				}
			]
		}
	}
};
export { renderHdCharacterCell as a, hd3d_exports as i, bakeHdCharacterSheet as n, renderHdPropSheet as o, bakeHdDualGridSheet as r, renderHdPropSprite as s, HD_ISO_PRESETS as t };
