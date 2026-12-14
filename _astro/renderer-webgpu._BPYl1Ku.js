import { a as e, c as t, d as n, i as r, l as i, n as a, o, r as s, s as c, t as l, u } from "./index.astro_astro_type_script_index_0_lang.f-sJYAIV.js";
var d = 1, f = 2, p = 1;
async function m(e, t = {}) {
	let n = typeof navigator < `u` ? navigator : null;
	if (!(n === null || n === void 0 ? void 0 : n.gpu) || typeof n.gpu.requestAdapter != `function`) return null;
	try {
		var _t$powerPreference;
		let r = await n.gpu.requestAdapter({ powerPreference: (_t$powerPreference = t.powerPreference) !== null && _t$powerPreference !== void 0 ? _t$powerPreference : `high-performance` });
		if (!r) return null;
		let i = await r.requestDevice(), a = e.getContext(`webgpu`);
		if (!a) return null;
		let o = typeof n.gpu.getPreferredCanvasFormat == `function` ? n.gpu.getPreferredCanvasFormat() : `bgra8unorm`;
		return a.configure({
			device: i,
			format: o,
			alphaMode: t.transparent ? `premultiplied` : `opaque`
		}), {
			device: i,
			context: a,
			format: o
		};
	} catch {
		return null;
	}
}
var h = (() => {
	let e = new Uint32Array(256);
	for (let t = 1; t < 256; t++) e[t] = Math.round(0xff0000 / t);
	return e;
})();
function g(e) {
	let t = e.length & -4;
	for (let n = 0; n < t; n += 4) {
		let t = e[n + 3];
		if (t === 255) continue;
		if (t === 0) {
			e[n] = 0, e[n + 1] = 0, e[n + 2] = 0;
			continue;
		}
		let r = h[t], i = e[n] * r + 32768 >>> 16, a = e[n + 1] * r + 32768 >>> 16, o = e[n + 2] * r + 32768 >>> 16;
		e[n] = i > 255 ? 255 : i, e[n + 1] = a > 255 ? 255 : a, e[n + 2] = o > 255 ? 255 : o;
	}
	return e;
}
var _ = 65536, v = 98304, y = 6, b = 24, x = 16384, S = 16, C = 64, w = `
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
`, T = `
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
function E(e, t) {
	return t === r.ADD ? {
		format: e,
		blend: {
			color: {
				srcFactor: `one`,
				dstFactor: `one`,
				operation: `add`
			},
			alpha: {
				srcFactor: `one`,
				dstFactor: `one`,
				operation: `add`
			}
		}
	} : t === r.MULTIPLY ? {
		format: e,
		blend: {
			color: {
				srcFactor: `dst`,
				dstFactor: `one-minus-src-alpha`,
				operation: `add`
			},
			alpha: {
				srcFactor: `one`,
				dstFactor: `one-minus-src-alpha`,
				operation: `add`
			}
		}
	} : t === r.SCREEN ? {
		format: e,
		blend: {
			color: {
				srcFactor: `one`,
				dstFactor: `one-minus-src`,
				operation: `add`
			},
			alpha: {
				srcFactor: `one`,
				dstFactor: `one-minus-src-alpha`,
				operation: `add`
			}
		}
	} : {
		format: e,
		blend: {
			color: {
				srcFactor: `one`,
				dstFactor: `one-minus-src-alpha`,
				operation: `add`
			},
			alpha: {
				srcFactor: `one`,
				dstFactor: `one-minus-src-alpha`,
				operation: `add`
			}
		}
	};
}
function D(e, t, n, r, i, a, o, s = 0, c = 0) {
	let l, u, d, f;
	if (s === 0 && c === 0) {
		if (a === 0) l = r, u = 0, d = 0, f = i;
		else {
			let e = Math.cos(a), t = Math.sin(a);
			l = e * r, u = t * r, d = -t * i, f = e * i;
		}
	} else l = Math.cos(a + c) * r, u = Math.sin(a + c) * r, d = -Math.sin(a - s) * i, f = Math.cos(a - s) * i;
	return o.a = e.a * l + e.c * u, o.b = e.b * l + e.d * u, o.c = e.a * d + e.c * f, o.d = e.b * d + e.d * f, o.tx = e.a * t + e.c * n + e.tx, o.ty = e.b * t + e.d * n + e.ty, o;
}
var O = class extends e {
	constructor(e, t, a, o) {
		var _ref, _o$format;
		var s;
		super(), n(this, `type`, 3), n(this, `isWebGL2`, !1), n(this, `isWebGPU`, !0), n(this, `gl`, null), n(this, `contextLost`, !1), n(this, `maxTextures`, 16), n(this, `canvas`, void 0), n(this, `device`, void 0), n(this, `gpuContext`, void 0), n(this, `format`, void 0), n(this, `transparent`, void 0), n(this, `width`, void 0), n(this, `height`, void 0), n(this, `lastPassTransparent`, !1), n(this, `offscreenTex`, null), n(this, `offscreenView`, null), n(this, `offscreenW`, 0), n(this, `offscreenH`, 0), n(this, `readbackBuf`, null), n(this, `readbackCap`, 0), n(this, `readbackBytesPerRow`, 0), n(this, `uploadStaging`, new Uint8Array()), n(this, `uploadScratchCanvas`, null), n(this, `uploadScratchCtx`, null), n(this, `globalsBuf`, void 0), n(this, `vbo`, void 0), n(this, `ibo`, void 0), n(this, `sdfCornerVbo`, void 0), n(this, `sdfInstVbo`, void 0), n(this, `sdfQuadIbo`, void 0), n(this, `samplerLinear`, void 0), n(this, `samplerNearest`, void 0), n(this, `samplerLinearRepeat`, void 0), n(this, `samplerNearestRepeat`, void 0), n(this, `batchBgl`, void 0), n(this, `sdfBgl`, void 0), n(this, `sdfBindGroup`, void 0), n(this, `batchMod`, void 0), n(this, `batchLayout`, void 0), n(this, `sdfMod`, void 0), n(this, `sdfLayout`, void 0), n(this, `batchPipelines`, new Map()), n(this, `sdfPipelines`, new Map()), n(this, `texCache`, new WeakMap()), n(this, `dummyEntry`, void 0), n(this, `vertCap`, _), n(this, `indexCap`, v), n(this, `vertRaw`, new ArrayBuffer(_ * b)), n(this, `f32`, new Float32Array(this.vertRaw)), n(this, `u32`, new Uint32Array(this.vertRaw)), n(this, `indices`, new Uint32Array(v)), n(this, `sdfCap`, x), n(this, `sdfRaw`, new ArrayBuffer(x * C)), n(this, `sdfF32`, new Float32Array(this.sdfRaw)), n(this, `sdfU32`, new Uint32Array(this.sdfRaw)), n(this, `vertCount`, 0), n(this, `indexCount`, 0), n(this, `cmdStartIndex`, 0), n(this, `sdfCount`, 0), n(this, `sdfCmdStart`, 0), n(this, `curTargetW`, 1), n(this, `curTargetH`, 1), n(this, `curBlend`, r.NORMAL), n(this, `curBindGroup`, null), n(this, `cmds`, []), n(this, `scissorStack`, []), n(this, `matPool`, []), n(this, `sfMat`, i()), n(this, `maskWorldMat`, i()), n(this, `lastStats`, {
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
		}), this.canvas = e, this.width = Math.max(1, Math.round(t)), this.height = Math.max(1, Math.round(a)), this.device = o.device;
		let c = o.context === void 0 ? (_ref = e == null || (s = e.getContext) == null ? void 0 : s.call(e, `webgpu`)) !== null && _ref !== void 0 ? _ref : null : o.context, l = (_o$format = o.format) !== null && _o$format !== void 0 ? _o$format : c ? `bgra8unorm` : `rgba8unorm`;
		this.format = l, this.transparent = !!o.transparent, this.lastPassTransparent = this.transparent, this.gpuContext = c, c && c.configure({
			device: this.device,
			format: l,
			alphaMode: o.transparent ? `premultiplied` : `opaque`
		});
		for (let e = 0; e < 32; e++) this.matPool.push(i());
		let u = this.device;
		this.globalsBuf = u.createBuffer({
			size: 16,
			usage: 72
		}), this.vbo = u.createBuffer({
			size: this.vertRaw.byteLength,
			usage: 40
		}), this.ibo = u.createBuffer({
			size: this.indices.byteLength,
			usage: 24
		}), this.sdfCornerVbo = u.createBuffer({
			size: 32,
			usage: 40
		}), u.queue.writeBuffer(this.sdfCornerVbo, 0, new Float32Array([
			0,
			0,
			1,
			0,
			1,
			1,
			0,
			1
		])), this.sdfQuadIbo = u.createBuffer({
			size: 16,
			usage: 24
		}), u.queue.writeBuffer(this.sdfQuadIbo, 0, new Uint16Array([
			0,
			1,
			2,
			0,
			2,
			3,
			0,
			0
		])), this.sdfInstVbo = u.createBuffer({
			size: this.sdfRaw.byteLength,
			usage: 40
		}), this.samplerLinear = u.createSampler({
			magFilter: `linear`,
			minFilter: `linear`
		}), this.samplerNearest = u.createSampler({
			magFilter: `nearest`,
			minFilter: `nearest`
		}), this.samplerLinearRepeat = u.createSampler({
			magFilter: `linear`,
			minFilter: `linear`,
			addressModeU: `repeat`,
			addressModeV: `repeat`
		}), this.samplerNearestRepeat = u.createSampler({
			magFilter: `nearest`,
			minFilter: `nearest`,
			addressModeU: `repeat`,
			addressModeV: `repeat`
		}), this.batchBgl = u.createBindGroupLayout({ entries: [
			{
				binding: 0,
				visibility: d,
				buffer: { type: `uniform` }
			},
			{
				binding: 1,
				visibility: f,
				sampler: { type: `filtering` }
			},
			{
				binding: 2,
				visibility: f,
				texture: { sampleType: `float` }
			}
		] }), this.sdfBgl = u.createBindGroupLayout({ entries: [{
			binding: 0,
			visibility: d,
			buffer: { type: `uniform` }
		}] }), this.sdfBindGroup = u.createBindGroup({
			layout: this.sdfBgl,
			entries: [{
				binding: 0,
				resource: { buffer: this.globalsBuf }
			}]
		}), this.batchMod = u.createShaderModule({ code: w }), this.batchLayout = u.createPipelineLayout({ bindGroupLayouts: [this.batchBgl] }), this.sdfMod = u.createShaderModule({ code: T }), this.sdfLayout = u.createPipelineLayout({ bindGroupLayouts: [this.sdfBgl] });
		for (let e of [
			r.NORMAL,
			r.ADD,
			r.MULTIPLY,
			r.SCREEN
		]) this.getBatchPipeline(l, e), this.getSdfPipeline(l, e);
		let p = u.createTexture({
			size: [
				1,
				1,
				1
			],
			format: `rgba8unorm`,
			usage: 6
		});
		typeof u.queue.writeTexture == `function` && u.queue.writeTexture({ texture: p }, new Uint8Array([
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
		let m = p.createView();
		this.dummyEntry = {
			tex: p,
			view: m,
			width: 1,
			height: 1,
			bindGroupLinear: this.makeBatchBindGroup(m, this.samplerLinear),
			bindGroupNearest: this.makeBatchBindGroup(m, this.samplerNearest)
		};
	}
	getBatchPipeline(e, t) {
		let n = `${e}:${t}`, r = this.batchPipelines.get(n);
		return r || (r = this.device.createRenderPipeline({
			layout: this.batchLayout,
			vertex: {
				module: this.batchMod,
				entryPoint: `vsMain`,
				buffers: [{
					arrayStride: b,
					attributes: [
						{
							shaderLocation: 0,
							offset: 0,
							format: `float32x2`
						},
						{
							shaderLocation: 1,
							offset: 8,
							format: `float32x2`
						},
						{
							shaderLocation: 2,
							offset: 16,
							format: `uint32`
						},
						{
							shaderLocation: 3,
							offset: 20,
							format: `float32`
						}
					]
				}]
			},
			fragment: {
				module: this.batchMod,
				entryPoint: `fsMain`,
				targets: [E(e, t)]
			},
			primitive: { topology: `triangle-list` }
		}), this.batchPipelines.set(n, r), r);
	}
	getSdfPipeline(e, t) {
		let n = `${e}:${t}`, r = this.sdfPipelines.get(n);
		return r || (r = this.device.createRenderPipeline({
			layout: this.sdfLayout,
			vertex: {
				module: this.sdfMod,
				entryPoint: `vsSdf`,
				buffers: [{
					arrayStride: 8,
					stepMode: `vertex`,
					attributes: [{
						shaderLocation: 0,
						offset: 0,
						format: `float32x2`
					}]
				}, {
					arrayStride: C,
					stepMode: `instance`,
					attributes: [
						{
							shaderLocation: 1,
							offset: 0,
							format: `float32x4`
						},
						{
							shaderLocation: 2,
							offset: 16,
							format: `float32x4`
						},
						{
							shaderLocation: 3,
							offset: 32,
							format: `float32x4`
						},
						{
							shaderLocation: 4,
							offset: 48,
							format: `float32x4`
						}
					]
				}]
			},
			fragment: {
				module: this.sdfMod,
				entryPoint: `fsSdf`,
				targets: [E(e, t)]
			},
			primitive: { topology: `triangle-list` }
		}), this.sdfPipelines.set(n, r), r);
	}
	ensureBatchCapacity(e, t) {
		if (this.vertCount + e > this.vertCap) {
			let t = this.vertCap;
			for (; t < this.vertCount + e;) t *= 2;
			let i = new ArrayBuffer(t * b), a = new Float32Array(i);
			a.set(this.f32.subarray(0, this.vertCount * y)), this.vertCap = t, this.vertRaw = i, this.f32 = a, this.u32 = new Uint32Array(i);
			try {
				var n, r;
				(n = this.vbo) == null || (r = n.destroy) == null || r.call(n);
			} catch {}
			this.vbo = this.device.createBuffer({
				size: i.byteLength,
				usage: 40
			});
		}
		if (this.indexCount + t > this.indexCap) {
			let e = this.indexCap;
			for (; e < this.indexCount + t;) e *= 2;
			let n = new Uint32Array(e);
			n.set(this.indices.subarray(0, this.indexCount)), this.indexCap = e, this.indices = n;
			try {
				var i, a;
				(i = this.ibo) == null || (a = i.destroy) == null || a.call(i);
			} catch {}
			this.ibo = this.device.createBuffer({
				size: n.byteLength,
				usage: 24
			});
		}
	}
	ensureSdfCapacity(e) {
		if (this.sdfCount + e <= this.sdfCap) return;
		let t = this.sdfCap;
		for (; t < this.sdfCount + e;) t *= 2;
		let n = new ArrayBuffer(t * C), r = new Float32Array(n);
		r.set(this.sdfF32.subarray(0, this.sdfCount * S)), this.sdfCap = t, this.sdfRaw = n, this.sdfF32 = r, this.sdfU32 = new Uint32Array(n);
		try {
			var i, a;
			(i = this.sdfInstVbo) == null || (a = i.destroy) == null || a.call(i);
		} catch {}
		this.sdfInstVbo = this.device.createBuffer({
			size: n.byteLength,
			usage: 40
		});
	}
	makeBatchBindGroup(e, t) {
		return this.device.createBindGroup({
			layout: this.batchBgl,
			entries: [
				{
					binding: 0,
					resource: { buffer: this.globalsBuf }
				},
				{
					binding: 1,
					resource: t
				},
				{
					binding: 2,
					resource: e
				}
			]
		});
	}
	stats() {
		return { ...this.lastStats };
	}
	resize(e, t) {
		let n = Math.max(1, Math.round(e)), r = Math.max(1, Math.round(t));
		this.width = n, this.height = r, this.canvas && (this.canvas.width = n, this.canvas.height = r);
	}
	ensureOffscreenTarget() {
		if (this.offscreenTex && this.offscreenW === this.width && this.offscreenH === this.height) return this.offscreenView;
		try {
			var e, t;
			(e = this.offscreenTex) == null || (t = e.destroy) == null || t.call(e);
		} catch {}
		return this.offscreenW = this.width, this.offscreenH = this.height, this.offscreenTex = this.device.createTexture({
			size: [
				this.width,
				this.height,
				1
			],
			format: this.format,
			usage: 21
		}), this.offscreenView = this.offscreenTex.createView(), this.offscreenView;
	}
	extractAndUploadTexture(e, t, n, r, i = !0) {
		if (this.gpuContext !== null && typeof this.device.queue.copyExternalImageToTexture == `function`) try {
			this.device.queue.copyExternalImageToTexture({ source: t }, {
				texture: e,
				premultipliedAlpha: i
			}, [n, r]);
			return;
		} catch {}
		if (typeof this.device.queue.writeTexture != `function`) {
			typeof this.device.queue.copyExternalImageToTexture == `function` && this.device.queue.copyExternalImageToTexture({ source: t }, {
				texture: e,
				premultipliedAlpha: i
			}, [n, r]);
			return;
		}
		let a = null;
		if (t.data && (t.data instanceof Uint8Array || t.data instanceof Uint8ClampedArray)) a = t.data;
		else if (typeof t.getContext == `function`) {
			let e = t.getContext(`2d`);
			e && typeof e.getImageData == `function` && (a = e.getImageData(0, 0, n, r).data);
		}
		if (!a) {
			var _this$canvas$ownerDoc, _this$canvas;
			let e = (_this$canvas$ownerDoc = (_this$canvas = this.canvas) === null || _this$canvas === void 0 ? void 0 : _this$canvas.ownerDocument) !== null && _this$canvas$ownerDoc !== void 0 ? _this$canvas$ownerDoc : typeof document < `u` ? document : null;
			e && (this.uploadScratchCanvas || (this.uploadScratchCanvas = e.createElement(`canvas`), this.uploadScratchCtx = this.uploadScratchCanvas.getContext(`2d`)), this.uploadScratchCanvas && this.uploadScratchCtx && ((this.uploadScratchCanvas.width < n || this.uploadScratchCanvas.height < r) && (this.uploadScratchCanvas.width = Math.max(this.uploadScratchCanvas.width, n), this.uploadScratchCanvas.height = Math.max(this.uploadScratchCanvas.height, r)), this.uploadScratchCtx.clearRect(0, 0, n, r), this.uploadScratchCtx.drawImage(t, 0, 0, n, r), a = this.uploadScratchCtx.getImageData(0, 0, n, r).data));
		}
		if (!a) return;
		let o = n * 4, s = o + 255 & -256, c = s * r;
		this.uploadStaging.byteLength < c && (this.uploadStaging = new Uint8Array(c));
		let l = this.uploadStaging;
		for (let e = 0; e < r; e++) {
			let t = e * o, n = e * s;
			if (i) for (let e = 0; e < o; e += 4) {
				let r = t + e, i = n + e, o = a[r + 3];
				o === 255 ? (l[i] = a[r], l[i + 1] = a[r + 1], l[i + 2] = a[r + 2], l[i + 3] = 255) : o === 0 ? (l[i] = 0, l[i + 1] = 0, l[i + 2] = 0, l[i + 3] = 0) : (l[i] = (a[r] * o + 127) / 255 | 0, l[i + 1] = (a[r + 1] * o + 127) / 255 | 0, l[i + 2] = (a[r + 2] * o + 127) / 255 | 0, l[i + 3] = o);
			}
			else l.set(a.subarray(t, t + o), n);
		}
		this.device.queue.writeTexture({ texture: e }, l.subarray(0, c), {
			offset: 0,
			bytesPerRow: s,
			rowsPerImage: r
		}, [
			n,
			r,
			1
		]);
	}
	ensureGpuTexture(e, t, n, r, i, a, o = !0, s = !1) {
		if (n <= 0 || r <= 0 || !t && !s) return null;
		let c = this.texCache.get(e);
		if (!c || c.width !== n || c.height !== r) {
			try {
				var l, u;
				c == null || (l = c.tex) == null || (u = l.destroy) == null || u.call(l);
			} catch {}
			let t = this.device.createTexture({
				size: [
					n,
					r,
					1
				],
				format: `rgba8unorm`,
				usage: 23
			}), i = t.createView();
			c = {
				tex: t,
				view: i,
				width: n,
				height: r,
				bindGroupLinear: this.makeBatchBindGroup(i, this.samplerLinear),
				bindGroupNearest: this.makeBatchBindGroup(i, this.samplerNearest)
			}, this.texCache.set(e, c), a = !s;
		}
		return a && c && !s && this.extractAndUploadTexture(c.tex, t, n, r, o), i ? c.bindGroupNearest : c.bindGroupLinear;
	}
	ensureSourceBindGroup(e, t = !1) {
		let n = e.filterMode === o.NEAREST, r = this.ensureGpuTexture(e, e.image, e.width, e.height, n, e.dirty, e.premultiplyAlpha, e.isRenderTarget);
		if (e.dirty = !1, !t || !r) return r;
		let i = this.texCache.get(e);
		return i ? n ? (i.bindGroupNearestRepeat || (i.bindGroupNearestRepeat = this.makeBatchBindGroup(i.view, this.samplerNearestRepeat)), i.bindGroupNearestRepeat) : (i.bindGroupLinearRepeat || (i.bindGroupLinearRepeat = this.makeBatchBindGroup(i.view, this.samplerLinearRepeat)), i.bindGroupLinearRepeat) : r;
	}
	currentScissor() {
		return this.scissorStack.length > 0 ? { ...this.scissorStack[this.scissorStack.length - 1] } : null;
	}
	flushPendingBatch() {
		var _this$curBindGroup;
		let e = this.indexCount - this.cmdStartIndex;
		e <= 0 || (this.cmds.push({
			kind: `batch`,
			blend: this.curBlend,
			bindGroup: (_this$curBindGroup = this.curBindGroup) !== null && _this$curBindGroup !== void 0 ? _this$curBindGroup : this.dummyEntry.bindGroupLinear,
			firstIndex: this.cmdStartIndex,
			indexCount: e,
			scissor: this.currentScissor()
		}), this.cmdStartIndex = this.indexCount);
	}
	flushPendingSdf() {
		let e = this.sdfCount - this.sdfCmdStart;
		e <= 0 || (this.cmds.push({
			kind: `sdf`,
			blend: this.curBlend,
			firstInstance: this.sdfCmdStart,
			instanceCount: e,
			scissor: this.currentScissor()
		}), this.sdfCmdStart = this.sdfCount);
	}
	flushAllPending() {
		this.flushPendingBatch(), this.flushPendingSdf();
	}
	bindBatch(e, t) {
		this.sdfCount > this.sdfCmdStart && this.flushPendingSdf(), (this.curBlend !== e || this.curBindGroup !== t && this.indexCount > this.cmdStartIndex) && this.flushPendingBatch(), this.curBlend = e, this.curBindGroup = t;
	}
	pushQuad(e, t, n, r, i, a, o, s, c, l, u, d, f) {
		let p = e.a, m = e.b, h = e.c, g = e.d, _ = e.tx, v = e.ty, b = p * t + h * n + _, x = m * t + g * n + v, S = p * r + h * n + _, C = m * r + g * n + v, w = p * r + h * i + _, T = m * r + g * i + v, E = p * t + h * i + _, D = m * t + g * i + v, O = this.curTargetW, k = this.curTargetH;
		if (b < 0 && S < 0 && w < 0 && E < 0 || b > O && S > O && w > O && E > O || x < 0 && C < 0 && T < 0 && D < 0 || x > k && C > k && T > k && D > k) {
			this.lastStats.culled++;
			return;
		}
		this.ensureBatchCapacity(4, 6), this.bindBatch(d, f);
		let A = this.vertCount, j = A * y, M = this.f32, N = this.u32;
		M[j] = b, M[j + 1] = x, M[j + 2] = a, M[j + 3] = o, N[j + 4] = l, M[j + 5] = u, j += y, M[j] = S, M[j + 1] = C, M[j + 2] = s, M[j + 3] = o, N[j + 4] = l, M[j + 5] = u, j += y, M[j] = w, M[j + 1] = T, M[j + 2] = s, M[j + 3] = c, N[j + 4] = l, M[j + 5] = u, j += y, M[j] = E, M[j + 1] = D, M[j + 2] = a, M[j + 3] = c, N[j + 4] = l, M[j + 5] = u;
		let P = this.indexCount, F = this.indices;
		F[P] = A, F[P + 1] = A + 1, F[P + 2] = A + 2, F[P + 3] = A, F[P + 4] = A + 2, F[P + 5] = A + 3, this.vertCount = A + 4, this.indexCount = P + 6;
	}
	pushTri(e, t, n, r, i, a, o, s, c) {
		let l = e.a, u = e.b, d = e.c, f = e.d, p = e.tx, m = e.ty, h = l * t + d * n + p, g = u * t + f * n + m, _ = l * r + d * i + p, v = u * r + f * i + m, b = l * a + d * o + p, x = u * a + f * o + m, S = this.curTargetW, C = this.curTargetH;
		if (h < 0 && _ < 0 && b < 0 || h > S && _ > S && b > S || g < 0 && v < 0 && x < 0 || g > C && v > C && x > C) {
			this.lastStats.culled++;
			return;
		}
		this.ensureBatchCapacity(3, 3), this.bindBatch(c, this.dummyEntry.bindGroupLinear);
		let w = this.vertCount, T = w * y, E = this.f32, D = this.u32;
		E[T] = h, E[T + 1] = g, E[T + 2] = 0, E[T + 3] = 0, D[T + 4] = s, E[T + 5] = 2, T += y, E[T] = _, E[T + 1] = v, E[T + 2] = 0, E[T + 3] = 0, D[T + 4] = s, E[T + 5] = 2, T += y, E[T] = b, E[T + 1] = x, E[T + 2] = 0, E[T + 3] = 0, D[T + 4] = s, E[T + 5] = 2;
		let O = this.indexCount;
		this.indices[O] = w, this.indices[O + 1] = w + 1, this.indices[O + 2] = w + 2, this.vertCount = w + 3, this.indexCount = O + 3;
	}
	pushSdfInstance(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		if (r <= 0 || i <= 0) return;
		let m = e.a * t + e.c * n + e.tx, h = e.b * t + e.d * n + e.ty, g = m + e.a * r, _ = h + e.b * r, v = g + e.c * i, y = _ + e.d * i, b = m + e.c * i, x = h + e.d * i, C = this.curTargetW, w = this.curTargetH;
		if (m < 0 && g < 0 && v < 0 && b < 0 || m > C && g > C && v > C && b > C || h < 0 && _ < 0 && y < 0 && x < 0 || h > w && _ > w && y > w && x > w) {
			this.lastStats.culled++;
			return;
		}
		this.ensureSdfCapacity(1), this.indexCount > this.cmdStartIndex && this.flushPendingBatch(), this.curBlend !== p && this.sdfCount > this.sdfCmdStart && this.flushPendingSdf(), this.curBlend = p;
		let T = Math.min(r, i) * .5, E = this.sdfCount * S, D = this.sdfF32, O = this.sdfU32;
		D[E] = e.a, D[E + 1] = e.b, D[E + 2] = e.c, D[E + 3] = e.d, D[E + 4] = m, D[E + 5] = h, D[E + 6] = r, D[E + 7] = i, D[E + 8] = Math.max(0, Math.min(T, a)), D[E + 9] = Math.max(0, Math.min(T, o)), D[E + 10] = Math.max(0, Math.min(T, s)), D[E + 11] = Math.max(0, Math.min(T, c)), D[E + 12] = Math.max(0, Math.min(T, l)), D[E + 13] = u, O[E + 14] = d, O[E + 15] = f, this.sdfCount++;
	}
	renderPanel(e, t, n) {
		let r = e.width, i = e.height;
		r <= 0 || i <= 0 || this.pushSdfInstance(t, -e.displayOriginX, -e.displayOriginY, r, i, e.radiusTL, e.radiusTR, e.radiusBR, e.radiusBL, e.borderWidth, e.pixelStep, u(e.fillColor, e.fillAlpha * n), u(e.borderColor, e.borderAlpha * n), e.blendMode);
	}
	renderGraphics(e, n, r) {
		let i = e.ops, a = e.nums, o = 0, s = t, c = 1, l = 1, d = t, f = 1, p = [], m = [], h = [], g = (t, r, i, a, o) => {
			let s = i - t, c = a - r, u = Math.hypot(s, c);
			if (u < 1e-5) return;
			let d = -c / u * l * .5, f = s / u * l * .5;
			this.pushTri(n, t + d, r + f, i + d, a + f, i - d, a - f, o, e.blendMode), this.pushTri(n, t + d, r + f, i - d, a - f, t - d, r - f, o, e.blendMode);
		};
		for (let t = 0; t < e.opLen; t++) {
			let _ = i[t];
			switch (_) {
				case 22:
					p.push(s, c, l, d, f);
					break;
				case 23:
					p.length >= 5 && (f = p.pop(), d = p.pop(), l = p.pop(), c = p.pop(), s = p.pop());
					break;
				case 1:
					s = a[o++], c = a[o++];
					break;
				case 2:
					l = a[o++], d = a[o++], f = a[o++];
					break;
				case 3: {
					let t = a[o++], i = a[o++], l = a[o++], d = a[o++];
					c * r > 0 && this.pushQuad(n, t, i, t + l, i + d, 0, 0, 1, 1, u(s, c * r), 2, e.blendMode, this.dummyEntry.bindGroupLinear);
					break;
				}
				case 5: {
					let t = a[o++], i = a[o++], l = a[o++], d = a[o++], f = a[o++];
					c * r > 0 && l > 0 && d > 0 && this.pushSdfInstance(n, t, i, l, d, f, f, f, f, 0, 0, u(s, c * r), 0, e.blendMode);
					break;
				}
				case 4: {
					let e = a[o++], t = a[o++], n = a[o++], i = a[o++];
					if (f * r > 0 && l > 0) {
						let a = u(d, f * r);
						g(e, t, e + n, t, a), g(e + n, t, e + n, t + i, a), g(e + n, t + i, e, t + i, a), g(e, t + i, e, t, a);
					}
					break;
				}
				case 6: {
					let t = a[o++], i = a[o++], s = a[o++], c = a[o++], p = a[o++];
					if (f * r > 0 && l > 0 && s > 0 && c > 0) {
						let a = l * .5, o = Math.max(0, p) + a;
						this.pushSdfInstance(n, t - a, i - a, s + l, c + l, o, o, o, o, l, 0, 0, u(d, f * r), e.blendMode);
					}
					break;
				}
				case 7: {
					let t = a[o++], i = a[o++], l = a[o++];
					c * r > 0 && l > 0 && this.pushSdfInstance(n, t - l, i - l, l * 2, l * 2, l, l, l, l, 0, 0, u(s, c * r), 0, e.blendMode);
					break;
				}
				case 9: {
					let t = a[o++], i = a[o++], l = a[o++], d = a[o++], f = l * .5, p = d * .5;
					if (c * r > 0 && f > 0 && p > 0) {
						if (Math.abs(l - d) <= 1e-4) this.pushSdfInstance(n, t - f, i - p, l, d, f, f, f, f, 0, 0, u(s, c * r), 0, e.blendMode);
						else {
							let a = Math.max(12, Math.min(48, Math.ceil(Math.max(f, p) * 1.4))), o = u(s, c * r);
							for (let r = 0; r < a; r++) {
								let s = r / a * Math.PI * 2, c = (r + 1) / a * Math.PI * 2;
								this.pushTri(n, t, i, t + Math.cos(s) * f, i + Math.sin(s) * p, t + Math.cos(c) * f, i + Math.sin(c) * p, o, e.blendMode);
							}
						}
					}
					break;
				}
				case 8: {
					let t = a[o++], i = a[o++], s = a[o++];
					if (f * r > 0 && l > 0 && s > 0) {
						let a = s + l * .5;
						this.pushSdfInstance(n, t - a, i - a, a * 2, a * 2, a, a, a, a, l, 0, 0, u(d, f * r), e.blendMode);
					}
					break;
				}
				case 10: {
					let t = a[o++], i = a[o++], s = a[o++], c = a[o++], p = s * .5, m = c * .5;
					if (f * r > 0 && l > 0 && p > 0 && m > 0) {
						if (Math.abs(s - c) <= 1e-4) {
							let a = p + l * .5;
							this.pushSdfInstance(n, t - a, i - a, a * 2, a * 2, a, a, a, a, l, 0, 0, u(d, f * r), e.blendMode);
						} else {
							let e = Math.max(12, Math.min(48, Math.ceil(Math.max(p, m) * 1.4))), n = u(d, f * r);
							for (let r = 0; r < e; r++) {
								let a = r / e * Math.PI * 2, o = (r + 1) / e * Math.PI * 2;
								g(t + Math.cos(a) * p, i + Math.sin(a) * m, t + Math.cos(o) * p, i + Math.sin(o) * m, n);
							}
						}
					}
					break;
				}
				case 11: {
					let t = a[o++], i = a[o++], l = a[o++], d = a[o++], f = a[o++], p = a[o++];
					c * r > 0 && this.pushTri(n, t, i, l, d, f, p, u(s, c * r), e.blendMode);
					break;
				}
				case 12: {
					let e = a[o++], t = a[o++], n = a[o++], i = a[o++], s = a[o++], c = a[o++];
					if (f * r > 0 && l > 0) {
						let a = u(d, f * r);
						g(e, t, n, i, a), g(n, i, s, c, a), g(s, c, e, t, a);
					}
					break;
				}
				case 13: {
					let e = a[o++], t = a[o++], n = a[o++], i = a[o++];
					f * r > 0 && l > 0 && g(e, t, n, i, u(d, f * r));
					break;
				}
				case 14:
					m = [], h = [];
					break;
				case 15:
				case 16:
					m.push(a[o++]), h.push(a[o++]);
					break;
				case 17:
				case 18: {
					let e = a[o++], t = a[o++], n = a[o++], r = a[o++], i = a[o++];
					o++, _ === 18 && (m.push(e), h.push(t));
					for (let a = 0; a <= 16; a++) {
						let o = r + (i - r) * a / 16;
						m.push(e + Math.cos(o) * n), h.push(t + Math.sin(o) * n);
					}
					break;
				}
				case 19:
					m.length > 1 && (m.push(m[0]), h.push(h[0]));
					break;
				case 20:
					if (c * r > 0 && m.length >= 3) {
						let t = u(s, c * r);
						for (let r = 1; r < m.length - 1; r++) this.pushTri(n, m[0], h[0], m[r], h[r], m[r + 1], h[r + 1], t, e.blendMode);
					}
					break;
				case 21: if (f * r > 0 && l > 0 && m.length >= 2) {
					let e = u(d, f * r);
					for (let t = 0; t < m.length - 1; t++) g(m[t], h[t], m[t + 1], h[t + 1], e);
				}
			}
		}
	}
	renderNode(e, n, r, a, o) {
		if (!e.visible || e.alpha <= 0) return;
		let s = a * e.alpha;
		if (s <= 0) return;
		let l = r;
		l || (l = e.scrollFactorX === 1 && e.scrollFactorY === 1 ? n.matrixCombined : n.matrixForScrollFactor(e.scrollFactorX, e.scrollFactorY, this.sfMat));
		let d;
		switch (e.x === 0 && e.y === 0 && e.scaleX === 1 && e.scaleY === 1 && e.rotation === 0 && e.skewX === 0 && e.skewY === 0 ? d = l : (o >= this.matPool.length && this.matPool.push(i()), d = D(l, e.x, e.y, e.scaleX, e.scaleY, e.rotation, this.matPool[o], e.skewX, e.skewY)), e.type) {
			case `Image`:
			case `Sprite`: {
				let n = e, r = n.frame;
				if (!r || r.empty || r.width <= 0 || r.height <= 0) break;
				let i = this.ensureSourceBindGroup(r.source);
				if (!i) break;
				let a = n.displayOriginX, o = n.displayOriginY, l = r.customPivot && !n.customOrigin && !n.isCropped, f = l && n.flipX ? a - n.width : -a, p = l && n.flipY ? o - n.height : -o, m = l && n.flipX ? a : n.width - a, h = l && n.flipY ? o : n.height - o, g = n.flipX ? r.u1 : r.u0, _ = n.flipX ? r.u0 : r.u1, v = n.flipY ? r.v1 : r.v0, y = n.flipY ? r.v0 : r.v1, b = n.isTinted ? n.tint : t, x = n.isTinted && n.tintMode === c.FILL ? 1 : 0;
				this.pushQuad(d, f, p, m, h, g, v, _, y, u(b, s), x, n.blendMode, i);
				break;
			}
			case `Rectangle`: {
				let t = e;
				if (t.width > 0 && t.height > 0 && t.fillAlpha * s > 0) {
					let e = t.displayOriginX, n = t.displayOriginY;
					this.pushQuad(d, -e, -n, t.width - e, t.height - n, 0, 0, 1, 1, u(t.fillColor, t.fillAlpha * s), 2, t.blendMode, this.dummyEntry.bindGroupLinear);
				}
				break;
			}
			case `Panel`:
				this.renderPanel(e, d, s);
				break;
			case `Text`: {
				let n = e, r = n.ensureCanvas();
				if (!r || r.width <= 0 || r.height <= 0) break;
				let i = !!n.glDirty, a = this.ensureGpuTexture(n, r, r.width, r.height, !1, i);
				if (n.glDirty = !1, !a) break;
				let o = n.displayOriginX, c = n.displayOriginY, l = n.isTinted ? n.tint : t;
				if (n.isCropped && n.width > 0 && n.height > 0) {
					let e = Math.max(0, Math.min(n.width, n.cropX)), t = Math.max(0, Math.min(n.height, n.cropY)), r = Math.max(e, Math.min(n.width, n.cropX + n.cropW)), i = Math.max(t, Math.min(n.height, n.cropY + n.cropH));
					r > e && i > t && this.pushQuad(d, e - o, t - c, r - o, i - c, e / n.width, t / n.height, r / n.width, i / n.height, u(l, s), 0, n.blendMode, a);
				} else this.pushQuad(d, -o, -c, n.width - o, n.height - c, 0, 0, 1, 1, u(l, s), 0, n.blendMode, a);
				break;
			}
			case `NineSlice`: {
				let n = e, r = n.frame;
				if (!r || n.width <= 0 || n.height <= 0) break;
				let i = this.ensureSourceBindGroup(r.source);
				if (!i) break;
				let a = n.displayOriginX, o = n.displayOriginY, c = u(n.isTinted ? n.tint : t, s), l = r.cutWidth, f = r.cutHeight, p = Math.min(n.leftWidth, n.width * .5, l), m = Math.min(n.rightWidth, n.width * .5, l - p), h = Math.min(n.topHeight, n.height * .5, f), g = Math.min(n.bottomHeight, n.height * .5, f - h), _ = [
					-a,
					p - a,
					n.width - m - a,
					n.width - a
				], v = [
					-o,
					h - o,
					n.height - g - o,
					n.height - o
				], y = r.u1 - r.u0, b = r.v1 - r.v0, x = [
					r.u0,
					r.u0 + p / l * y,
					r.u1 - m / l * y,
					r.u1
				], S = [
					r.v0,
					r.v0 + h / f * b,
					r.v1 - g / f * b,
					r.v1
				];
				for (let e = 0; e < 3; e++) if (!(v[e + 1] <= v[e])) for (let t = 0; t < 3; t++) _[t + 1] <= _[t] || this.pushQuad(d, _[t], v[e], _[t + 1], v[e + 1], x[t], S[e], x[t + 1], S[e + 1], c, 0, n.blendMode, i);
				break;
			}
			case `TileSprite`: {
				let n = e, r = n.frame;
				if (!r || n.width <= 0 || n.height <= 0) break;
				let i = r.cutX === 0 && r.cutY === 0 && r.cutWidth === r.source.width && r.cutHeight === r.source.height, a = this.ensureSourceBindGroup(r.source, i);
				if (!a) break;
				let o = n.displayOriginX, c = n.displayOriginY, l = u(n.isTinted ? n.tint : t, s);
				if (i) {
					let e = Math.max(1e-4, n.tileScaleX), t = Math.max(1e-4, n.tileScaleY), i = n.tilePositionX / r.width, s = n.tilePositionY / r.height, u = i + n.width / (r.width * e), f = s + n.height / (r.height * t);
					this.pushQuad(d, -o, -c, n.width - o, n.height - c, i, s, u, f, l, 0, n.blendMode, a);
				} else this.pushQuad(d, -o, -c, n.width - o, n.height - c, r.u0, r.v0, r.u1, r.v1, l, 0, n.blendMode, a);
				break;
			}
			case `Graphics`:
				this.renderGraphics(e, d, s);
				break;
			case `Blitter`: {
				let n = e, r = n.children.list;
				for (let e = 0; e < r.length; e++) {
					let i = r[e];
					if (!i.visible || i.alpha <= 0) continue;
					let a = i.frame, o = this.ensureSourceBindGroup(a.source);
					o && this.pushQuad(d, i.x, i.y, i.x + a.width, i.y + a.height, a.u0, a.v0, a.u1, a.v1, u(t, s * i.alpha), 0, n.blendMode, o);
				}
				break;
			}
			case `InstancedBatch`: {
				let n = e, r = n.columns;
				if (!r || r.count <= 0 || !n.texture) break;
				let a = Math.min(r.count, n.maxCount, r.x.length, r.y.length), c = null, l = null;
				for (let e = 0; e < a; e++) {
					let a = r.order ? r.order[e] : e, f = s * (r.alpha ? r.alpha[a] : 1);
					if (f <= 0) continue;
					let p = r.frameIndex ? n.texture.get(r.frameIndex[a]) : n.defaultFrame;
					if (!p || p.empty || p.width <= 0 || p.height <= 0 || (p.source !== c && (c = p.source, l = this.ensureSourceBindGroup(c)), !l)) continue;
					let m = r.scaleX ? r.scaleX[a] : 1, h = r.scaleY ? r.scaleY[a] : m, g = r.rotation ? r.rotation[a] : 0, _ = o + 1 >= this.matPool.length ? i() : this.matPool[o + 1];
					D(d, r.x[a], r.y[a], m, h, g, _);
					let v = p.width * n.originX, y = p.height * n.originY, b = r.tint ? r.tint[a] : t;
					this.pushQuad(_, -v, -y, p.width - v, p.height - y, p.u0, p.v0, p.u1, p.v1, u(b, f), 0, n.blendMode, l);
				}
				break;
			}
			case `ShapeBatch`: {
				var _n$rotation, _n$order;
				let t = e, n = t.columns;
				if (!n || n.count <= 0) break;
				let r = Math.min(n.count, t.maxCount, n.x.length, n.y.length), a = typeof n.width == `object` && n.width ? n.width : null, c = typeof n.width == `number` ? n.width : t.defaultWidth, l = typeof n.height == `object` && n.height ? n.height : null, f = typeof n.height == `number` ? n.height : typeof n.width == `number` ? n.width : t.defaultHeight, p = typeof n.radius == `object` && n.radius ? n.radius : null, m = typeof n.radius == `number` ? n.radius : t.defaultRadius, h = typeof n.fillColor == `object` && n.fillColor ? n.fillColor : null, g = typeof n.fillColor == `number` ? n.fillColor : t.defaultFillColor, _ = typeof n.fillAlpha == `object` && n.fillAlpha ? n.fillAlpha : null, v = typeof n.fillAlpha == `number` ? n.fillAlpha : t.defaultFillAlpha, y = typeof n.borderColor == `object` && n.borderColor ? n.borderColor : null, b = typeof n.borderColor == `number` ? n.borderColor : t.defaultBorderColor, x = typeof n.borderAlpha == `object` && n.borderAlpha ? n.borderAlpha : null, S = typeof n.borderAlpha == `number` ? n.borderAlpha : t.defaultBorderAlpha, C = typeof n.borderWidth == `object` && n.borderWidth ? n.borderWidth : null, w = typeof n.borderWidth == `number` ? n.borderWidth : t.defaultBorderWidth, T = (_n$rotation = n.rotation) !== null && _n$rotation !== void 0 ? _n$rotation : null, E = (_n$order = n.order) !== null && _n$order !== void 0 ? _n$order : null;
				for (let e = 0; e < r; e++) {
					let r = E ? E[e] : e, O = a ? a[r] : c, k = l ? l[r] : a ? O : f;
					if (O <= 0 || k <= 0) continue;
					let A = (_ ? _[r] : v) * s, j = C ? C[r] : w, M = j > 0 ? (x ? x[r] : S) * s : 0;
					if (A <= 0 && M <= 0) continue;
					let N = p ? p[r] : m, P = h ? h[r] : g, F = y ? y[r] : b, I = T ? T[r] : 0, L = o + 1 >= this.matPool.length ? i() : this.matPool[o + 1];
					D(d, n.x[r], n.y[r], 1, 1, I, L), this.pushSdfInstance(L, -O * t.originX, -k * t.originY, O, k, N, N, N, N, j, t.pixelStep, u(P, A), j > 0 ? u(F, M) : 0, t.blendMode);
				}
				break;
			}
			case `Container`: {
				var _r$graphics;
				let t = e, r = t.clipMask, i = !1;
				if (r && r.active && ((_r$graphics = r.graphics) === null || _r$graphics === void 0 ? void 0 : _r$graphics.maskRect)) {
					this.flushAllPending();
					let e = r.graphics.maskRect, t = r.graphics.getWorldTransformMatrix(this.maskWorldMat), a = n.matrixCombined, o = t.a * e.x + t.c * e.y + t.tx, s = t.b * e.x + t.d * e.y + t.ty, c = t.a * (e.x + e.w) + t.c * (e.y + e.h) + t.tx, l = t.b * (e.x + e.w) + t.d * (e.y + e.h) + t.ty, u = a.a * o + a.c * s + a.tx, d = a.b * o + a.d * s + a.ty, f = a.a * c + a.c * l + a.tx, p = a.b * c + a.d * l + a.ty, m = Math.max(0, Math.floor(Math.min(u, f))), h = Math.max(0, Math.floor(Math.min(d, p))), g = Math.min(this.curTargetW, Math.ceil(Math.max(u, f))), _ = Math.min(this.curTargetH, Math.ceil(Math.max(d, p)));
					this.scissorStack.push({
						x: m,
						y: h,
						w: Math.max(0, g - m),
						h: Math.max(0, _ - h)
					}), i = !0;
				}
				let a = t.sortedChildren();
				for (let e = 0; e < a.length; e++) this.renderNode(a[e], n, d, s, o + 1);
				i && (this.flushAllPending(), this.scissorStack.pop());
				break;
			}
			case `CustomPass`: {
				this.flushAllPending();
				let t = e;
				t.onRender(t, this, n);
				break;
			}
		}
	}
	executePass(e, t, n, i, a, o, s) {
		let c = this.cmds.length > 0 || this.vertCount > 0 || this.sdfCount > 0 ? {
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
			vertSnap: this.vertCount > 0 ? this.f32.slice(0, this.vertCount * y) : null,
			idxSnap: this.indexCount > 0 ? this.indices.slice(0, this.indexCount) : null,
			sdfSnap: this.sdfCount > 0 ? this.sdfF32.slice(0, this.sdfCount * S) : null
		} : null;
		c && (this.cmds = [], this.scissorStack = []), o.syncMetrics(), this.vertCount = 0, this.indexCount = 0, this.cmdStartIndex = 0, this.sdfCount = 0, this.sdfCmdStart = 0, this.curTargetW = n, this.curTargetH = i, this.cmds.length = 0, this.scissorStack.length = 0, this.curBlend = r.NORMAL, this.curBindGroup = null, s && (this.lastStats.culled = 0);
		let l = a.sorted(), u = o.alpha;
		for (let e = 0; e < l.length; e++) this.renderNode(l[e], o, null, u, 0);
		this.flushAllPending(), this.device.queue.writeBuffer(this.globalsBuf, 0, new Float32Array([
			n,
			i,
			0,
			0
		])), this.vertCount > 0 && (this.device.queue.writeBuffer(this.vbo, 0, this.f32.subarray(0, this.vertCount * y)), this.device.queue.writeBuffer(this.ibo, 0, this.indices.subarray(0, this.indexCount))), this.sdfCount > 0 && this.device.queue.writeBuffer(this.sdfInstVbo, 0, this.sdfF32.subarray(0, this.sdfCount * S));
		let d = o.backgroundColor, f = !!(this.transparent || o.transparent);
		s && (this.lastPassTransparent = f);
		let p = f ? {
			r: 0,
			g: 0,
			b: 0,
			a: 0
		} : {
			r: d.r * d.a,
			g: d.g * d.a,
			b: d.b * d.a,
			a: d.a
		}, m = this.device.createCommandEncoder(), h = m.beginRenderPass({ colorAttachments: [{
			view: e,
			clearValue: p,
			loadOp: `clear`,
			storeOp: `store`
		}] }), g = 0;
		for (let e = 0; e < this.cmds.length; e++) {
			let r = this.cmds[e];
			if (r.scissor) {
				if (r.scissor.w <= 0 || r.scissor.h <= 0) continue;
				h.setScissorRect(r.scissor.x, r.scissor.y, r.scissor.w, r.scissor.h);
			} else h.setScissorRect(0, 0, n, i);
			r.kind === `batch` ? (h.setPipeline(this.getBatchPipeline(t, r.blend)), h.setBindGroup(0, r.bindGroup), h.setVertexBuffer(0, this.vbo), h.setIndexBuffer(this.ibo, `uint32`), h.drawIndexed(r.indexCount, 1, r.firstIndex, 0, 0)) : (g++, h.setPipeline(this.getSdfPipeline(t, r.blend)), h.setBindGroup(0, this.sdfBindGroup), h.setVertexBuffer(0, this.sdfCornerVbo), h.setVertexBuffer(1, this.sdfInstVbo), h.setIndexBuffer(this.sdfQuadIbo, `uint16`), h.drawIndexed(6, r.instanceCount, 0, 0, r.firstInstance));
		}
		h.end(), this.device.queue.submit([m.finish()]), s && (this.lastStats.drawCalls = this.cmds.length, this.lastStats.flushes = this.cmds.length, this.lastStats.tris = (this.indexCount / 3 | 0) + this.sdfCount * 2, this.lastStats.quads = (this.vertCount >> 2) + this.sdfCount, this.lastStats.sdfPanels = this.sdfCount, this.lastStats.sdfDraws = g), c && (this.ensureBatchCapacity(c.vertCount, c.indexCount), this.ensureSdfCapacity(c.sdfCount), c.vertSnap && this.f32.set(c.vertSnap, 0), c.idxSnap && this.indices.set(c.idxSnap, 0), c.sdfSnap && this.sdfF32.set(c.sdfSnap, 0), this.vertCount = c.vertCount, this.indexCount = c.indexCount, this.cmdStartIndex = c.cmdStartIndex, this.sdfCount = c.sdfCount, this.sdfCmdStart = c.sdfCmdStart, this.curTargetW = c.curTargetW, this.curTargetH = c.curTargetH, this.curBlend = c.curBlend, this.curBindGroup = c.curBindGroup, this.cmds = c.cmds, this.scissorStack = c.scissorStack);
	}
	render(e, t) {
		let n = this.gpuContext ? this.gpuContext.getCurrentTexture().createView() : this.ensureOffscreenTarget();
		this.executePass(n, this.format, this.width, this.height, e, t, !0);
	}
	encodeCopyToStaging() {
		this.offscreenTex || this.ensureOffscreenTarget();
		let e = this.width, t = this.height, n = e * 4 + 255 & -256, r = n * t;
		if (!this.readbackBuf || this.readbackCap < r) {
			try {
				var i, a;
				(i = this.readbackBuf) == null || (a = i.destroy) == null || a.call(i);
			} catch {}
			this.readbackBuf = this.device.createBuffer({
				size: r,
				usage: 9
			}), this.readbackCap = r;
		}
		this.readbackBytesPerRow = n;
		let o = this.device.createCommandEncoder();
		return o.copyTextureToBuffer({ texture: this.offscreenTex }, {
			buffer: this.readbackBuf,
			offset: 0,
			bytesPerRow: n,
			rowsPerImage: t
		}, [
			e,
			t,
			1
		]), this.device.queue.submit([o.finish()]), {
			buf: this.readbackBuf,
			w: e,
			h: t,
			bytesPerRow: n,
			byteLen: r
		};
	}
	unpackStagingBytes(e, t, n, r, i) {
		let a = t * 4, o = a * n, s = i && i.byteLength >= o ? i : new Uint8Array(o);
		if (r === a && this.format !== `bgra8unorm`) return s.set(e.subarray(0, o)), s;
		let c = this.format === `bgra8unorm`;
		for (let t = 0; t < n; t++) {
			let n = t * r, i = t * a;
			if (!c) s.set(e.subarray(n, n + a), i);
			else for (let t = 0; t < a; t += 4) s[i + t] = e[n + t + 2], s[i + t + 1] = e[n + t + 1], s[i + t + 2] = e[n + t], s[i + t + 3] = e[n + t + 3];
		}
		return s;
	}
	readPixelsSync(e) {
		if (typeof this.device._readBufferSync != `function`) throw Error(`RendererWebGpu.readPixelsSync: current GPUDevice only supports async mapAsync(); use await stage.toRgbaAsync() or stage.recordFrames() / stage.encodeVideo()`);
		let { buf: t, w: n, h: r, bytesPerRow: i, byteLen: a } = this.encodeCopyToStaging(), o;
		if (i === n * 4 && this.format !== `bgra8unorm`) {
			let i = n * r * 4, a = e && e.byteLength >= i ? e : new Uint8Array(i);
			this.device._readBufferSync(t, a, i), o = a;
		} else {
			let s = new Uint8Array(a);
			this.device._readBufferSync(t, s, a), o = this.unpackStagingBytes(s, n, r, i, e);
		}
		return this.lastPassTransparent ? g(o) : o;
	}
	async readPixelsAsync(e) {
		if (typeof this.device._readBufferSync == `function`) return this.readPixelsSync(e);
		let { buf: t, w: n, h: r, bytesPerRow: i, byteLen: a } = this.encodeCopyToStaging();
		await t.mapAsync(p, 0, a);
		try {
			let o = new Uint8Array(t.getMappedRange(0, a)), s = this.unpackStagingBytes(o, n, r, i, e);
			return this.lastPassTransparent ? g(s) : s;
		} finally {
			t.unmap();
		}
	}
	createRenderTarget(e, t, n, r, i = o.LINEAR) {
		let s = Math.max(1, Math.round(t)), c = Math.max(1, Math.round(n)), u = r.addImage(e, {
			width: s,
			height: c
		}, {
			filterMode: i,
			isRenderTarget: !0
		});
		if (!u) throw Error(`Stage: failed to register WebGPU RenderTarget texture`);
		let d = u.source[0];
		this.ensureSourceBindGroup(d);
		let f = this.texCache.get(d), p = new l(s, c, !0), m = null, h = null, g = !1;
		return {
			key: e,
			width: s,
			height: c,
			texture: u,
			camera: p,
			_gpuEntry: f,
			_markGpuRendered: () => {
				g = !1;
			},
			_render2DCallback: (e, t) => {
				if (!m || !h) {
					var _this$canvas$ownerDoc2, _this$canvas2;
					let e = (_this$canvas$ownerDoc2 = (_this$canvas2 = this.canvas) === null || _this$canvas2 === void 0 ? void 0 : _this$canvas2.ownerDocument) !== null && _this$canvas$ownerDoc2 !== void 0 ? _this$canvas$ownerDoc2 : typeof document < `u` ? document : void 0;
					if (!e) throw Error(`Stage: ownerDocument unavailable for 2D callback RenderTarget`);
					h = e.createElement(`canvas`), h.width = s, h.height = c, m = new a(h, s, c);
				}
				t.syncMetrics(), e(m, t), this.extractAndUploadTexture(f.tex, h, s, c, !0), g = !0;
			},
			readPixels: (e) => {
				let t = s * c * 4, n = e && e.length >= t ? e : new Uint8Array(t);
				if (g && m) {
					let e = m.ctx.getImageData(0, 0, s, c);
					return n.set(e.data.subarray(0, t)), n;
				}
				if (typeof this.device._readBufferSync == `function`) {
					let e = s * 4 + 255 & -256, i = e * c, a = this.device.createBuffer({
						size: i,
						usage: 9
					}), o = this.device.createCommandEncoder();
					if (o.copyTextureToBuffer({ texture: f.tex }, {
						buffer: a,
						offset: 0,
						bytesPerRow: e,
						rowsPerImage: c
					}, [
						s,
						c,
						1
					]), this.device.queue.submit([o.finish()]), e === s * 4) this.device._readBufferSync(a, n, t);
					else {
						let t = new Uint8Array(i);
						this.device._readBufferSync(a, t, i);
						for (let r = 0; r < c; r++) n.set(t.subarray(r * e, r * e + s * 4), r * s * 4);
					}
					try {
						var r;
						(r = a.destroy) == null || r.call(a);
					} catch {}
					return n;
				}
				return n;
			},
			destroy: () => {
				m === null || m === void 0 ? void 0 : m.destroy();
				try {
					var t, n;
					(t = f.tex) == null || (n = t.destroy) == null || n.call(t);
				} catch {}
				r.remove(e);
			}
		};
	}
	renderToTarget(e, t, n = e.camera) {
		var _i$_gpuEntry;
		var r;
		let i = e;
		if (typeof t == `function`) {
			var a;
			(a = i._render2DCallback) == null || a.call(i, t, n);
			return;
		}
		let o = (_i$_gpuEntry = i._gpuEntry) !== null && _i$_gpuEntry !== void 0 ? _i$_gpuEntry : this.texCache.get(e.texture.source[0]);
		o && ((r = i._markGpuRendered) == null || r.call(i), this.executePass(o.view, `rgba8unorm`, e.width, e.height, t, n, !1));
	}
	destroy() {
		this.removeAllListeners();
		try {
			var e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h, g, _;
			(e = this.globalsBuf) == null || (t = e.destroy) == null || t.call(e), (n = this.vbo) == null || (r = n.destroy) == null || r.call(n), (i = this.ibo) == null || (a = i.destroy) == null || a.call(i), (o = this.sdfCornerVbo) == null || (s = o.destroy) == null || s.call(o), (c = this.sdfInstVbo) == null || (l = c.destroy) == null || l.call(c), (u = this.sdfQuadIbo) == null || (d = u.destroy) == null || d.call(u), (f = this.dummyEntry) == null || (f = f.tex) == null || (p = f.destroy) == null || p.call(f), (m = this.offscreenTex) == null || (h = m.destroy) == null || h.call(m), (g = this.readbackBuf) == null || (_ = g.destroy) == null || _.call(g);
		} catch {}
	}
};
s((e, t, n, r) => new O(e, t, n, r));
export { m as requestWebGpuDevice };
