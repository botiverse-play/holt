// The reference scenes of examples/device-check.html. Each one shows one part of the 3D pipeline, is static, runs on
// a fixed scene clock and is rendered a fixed number of frames at a fixed small size; its pixels are read back with
// `engine.renderFrameAsync()`, so the same numbers come out whatever the size of the screen.
import { Camera, DirectLight, MeshRenderer, PhysicalMaterial3D, WaterRenderer3D, createBoxGeometry, createEngine, createPostProcessPass3D, createSphereGeometry } from "@holtjs/stage/entity";
import { encodeGlb, loadGltfIntoScene } from "@holtjs/stage/gltf";
import { compileSharedPostShader3D } from "@holtjs/stage/shader3d";
export const SCENE_WIDTH = 320;
export const SCENE_HEIGHT = 180;
export const REGION_COLS = 8;
export const REGION_ROWS = 6;
const FRAME_COUNT = 3;
const FRAME_DT = 1 / 60;
const SCENE_TIME_SEC = 1;
// ---------------------------------------------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------------------------------------------
/** Everything optional is switched off, so a scene only shows what it then turns on. */
function resetScene(scene) {
	scene.background = 7045017;
	scene.horizonColor = 7045017;
	scene.fogDensity = 0;
	scene.fog = { enabled: false };
	scene.floor = {
		...scene.floor,
		enabled: false
	};
	scene.shadows = {
		...scene.shadows,
		enabled: false
	};
	scene.autoFillLight = null;
	scene.exposure = 1;
	scene.postProcessing = {};
	scene.timeSec = SCENE_TIME_SEC;
}
function addCamera(scene, position, target, fovDeg = 42) {
	const entity = scene.createRootEntity("Camera");
	entity.transform.setPosition(position[0], position[1], position[2]);
	const camera = entity.addComponent(Camera);
	camera.fovDeg = fovDeg;
	camera.lookAtTarget = target;
	return camera;
}
function addSun(scene, { position = [
	4.5,
	6.2,
	5.5
], target = [
	0,
	.5,
	0
], color = 0xffffff, intensity = 2.4, castShadow = false } = {}) {
	const entity = scene.createRootEntity("Sun");
	entity.transform.setPosition(position[0], position[1], position[2]).lookAt(target);
	const light = entity.addComponent(DirectLight);
	light.color = color;
	light.intensity = intensity;
	light.castShadow = castShadow;
	return light;
}
function addMesh(scene, name, geometry, materialOptions, position = [
	0,
	0,
	0
], rotationEuler = null) {
	const entity = scene.createRootEntity(name);
	entity.transform.setPosition(position[0], position[1], position[2]);
	if (rotationEuler) entity.transform.setRotationEuler(rotationEuler[0], rotationEuler[1], rotationEuler[2]);
	const renderer = entity.addComponent(MeshRenderer);
	renderer.geometry = geometry;
	renderer.material = new PhysicalMaterial3D(materialOptions);
	return entity;
}
const SIDE_SUN = [
	-6.5,
	4.6,
	1.5
];
/** A ground, a box, a sphere, a tall block and a small red ball under one white sun. */
function buildStillLife(scene, { shadows = true } = {}) {
	addCamera(scene, [
		4.2,
		2.6,
		6.4
	], [
		0,
		.7,
		0
	]);
	// The sun stands to the left of the camera, so that every shadow falls to the right of its object, in full view.
	addSun(scene, {
		position: SIDE_SUN,
		castShadow: shadows
	});
	if (shadows) {
		scene.shadows = {
			...scene.shadows,
			enabled: true,
			frustumSize: 9,
			near: .5,
			far: 30,
			darkness: .95,
			focusTarget: [
				0,
				.5,
				0
			]
		};
	}
	addMesh(scene, "Ground", createBoxGeometry(60, .2, 60), {
		color: 9080728,
		roughness: .9
	}, [
		0,
		-.1,
		0
	]);
	const crate = addMesh(scene, "Crate", createBoxGeometry(1.2, 1.2, 1.2), {
		color: 0xd9822b,
		roughness: .55
	}, [
		-1.1,
		.6,
		0
	], [
		0,
		.5,
		0
	]);
	addMesh(scene, "Ball", createSphereGeometry(.6, 48, 32), {
		color: 3900150,
		roughness: .3,
		metalness: .1
	}, [
		.9,
		.6,
		.5
	]);
	addMesh(scene, "Block", createBoxGeometry(.6, 2.2, .6), {
		color: 0xe5e7eb,
		roughness: .7
	}, [
		.2,
		1.1,
		-1.6
	]);
	addMesh(scene, "RedBall", createSphereGeometry(.35, 32, 24), {
		color: 0xdc2626,
		roughness: .45
	}, [
		-.2,
		.35,
		1.7
	]);
	return { crate };
}
/**
* A whole picture from one full-screen program written once for both GPU backends: two spheres and a checker ground
* from a distance function, marched along the ray of the scene's camera, one sun with a soft shadow, fog.
*/
const RAYMARCH_SOURCE = `
uniform vec3 sunDir;
uniform vec3 ballColor;
uniform float fogDensity;

const float FAR = 60.0;

float sdBalls(vec3 p) {
  float ball = length(p - vec3(0.0, 1.0 + 0.15 * sin(time * 2.0), 0.0)) - 1.0;
  float small = length(p - vec3(1.7, 0.45, 0.9)) - 0.45;
  return min(ball, small);
}

float sdScene(vec3 p) {
  return min(sdBalls(p), p.y);
}

vec3 sceneNormal(vec3 p) {
  vec2 e = vec2(0.002, 0.0);
  return normalize(vec3(
    sdScene(p + e.xyy) - sdScene(p - e.xyy),
    sdScene(p + e.yxy) - sdScene(p - e.yxy),
    sdScene(p + e.yyx) - sdScene(p - e.yyx)));
}

float softShadow(vec3 origin, vec3 dir) {
  float light = 1.0;
  float t = 0.05;
  for (int i = 0; i < 32; i++) {
    float d = sdScene(origin + dir * t);
    light = min(light, 10.0 * d / t);
    t += clamp(d, 0.03, 0.6);
    if (light < 0.002 || t > 20.0) break;
  }
  return clamp(light, 0.0, 1.0);
}

vec3 skyColor(vec3 dir) {
  vec3 sky = mix(vec3(0.74, 0.83, 0.94), vec3(0.22, 0.42, 0.78), clamp(dir.y * 1.4, 0.0, 1.0));
  return sky + vec3(1.0, 0.85, 0.6) * pow(max(dot(dir, sunDir), 0.0), 64.0);
}

vec3 effect(vec2 uv) {
  vec3 origin = cameraPosition;
  vec3 dir = cameraRay(uv);
  float t = 0.0;
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    float d = sdScene(origin + dir * t);
    if (d < 0.002 * t + 0.0005) {
      hit = true;
      break;
    }
    t += d;
    if (t > FAR) break;
  }
  vec3 color = skyColor(dir);
  if (hit) {
    vec3 p = origin + dir * t;
    vec3 n = sceneNormal(p);
    vec3 albedo = ballColor;
    if (p.y < sdBalls(p)) {
      vec2 cell = floor(p.xz);
      albedo = mod(cell.x + cell.y, 2.0) < 0.5 ? vec3(0.82) : vec3(0.36, 0.4, 0.46);
    }
    float sun = max(dot(n, sunDir), 0.0) * softShadow(p + n * 0.02, sunDir);
    float skyLight = 0.5 + 0.5 * n.y;
    vec3 lit = albedo * (sun * vec3(1.25, 1.1, 0.9) + skyLight * vec3(0.16, 0.2, 0.28));
    vec3 halfway = normalize(sunDir - dir);
    lit += vec3(0.5) * pow(max(dot(n, halfway), 0.0), 48.0) * sun;
    color = mix(lit, skyColor(dir), 1.0 - exp(-fogDensity * t * t));
  }
  return pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
}
`;
/**
* A skinned model made here, in code, and then loaded like any `.glb` file: a square post 3 m tall in 12 rings with
* three bones up its length. Its one animation bends the two upper bones 38 degrees each within the first 0.05 s and
* holds, so after the fixed frames the post is a hook. If skinning does not run, the post stands straight.
*/
export function buildBendingPostGlb() {
	const RINGS = 12;
	const HEIGHT = 3;
	const HALF = .28;
	const corners = [
		[-HALF, -HALF],
		[HALF, -HALF],
		[HALF, HALF],
		[-HALF, HALF]
	];
	const sideNormals = [
		[0, -1],
		[1, 0],
		[0, 1],
		[-1, 0]
	];
	const positions = [];
	const normals = [];
	const joints = [];
	const weights = [];
	const indices = [];
	for (let side = 0; side < 4; side++) {
		const a = corners[side];
		const b = corners[(side + 1) % 4];
		const base = positions.length / 3;
		for (let ring = 0; ring <= RINGS; ring++) {
			const y = ring / RINGS * HEIGHT;
			// Bones stand at y = 0, 1 and 2: a ring is carried by the bone below it and, over the next metre, the one above.
			const bone = Math.min(2, Math.floor(y));
			const blend = bone < 2 ? y - bone : 0;
			for (const corner of [a, b]) {
				positions.push(corner[0], y, corner[1]);
				normals.push(sideNormals[side][0], 0, sideNormals[side][1]);
				joints.push(bone, Math.min(2, bone + 1), 0, 0);
				weights.push(1 - blend, blend, 0, 0);
			}
			if (ring < RINGS) {
				const i = base + ring * 2;
				indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
			}
		}
	}
	const half = 38 * Math.PI / 180 / 2;
	const bent = [
		0,
		0,
		Math.sin(half),
		Math.cos(half)
	];
	const times = new Float32Array([
		0,
		.05,
		10
	]);
	const rotations = new Float32Array([
		0,
		0,
		0,
		1,
		...bent,
		...bent
	]);
	const inverseBind = new Float32Array(48);
	for (let j = 0; j < 3; j++) {
		inverseBind.set([
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			-j,
			0,
			1
		], j * 16);
	}
	const chunks = [];
	const views = [];
	let total = 0;
	const view = (typed) => {
		const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
		const pad = 4 - (total & 3) & 3;
		if (pad) {
			chunks.push(new Uint8Array(pad));
			total += pad;
		}
		views.push({
			buffer: 0,
			byteOffset: total,
			byteLength: bytes.byteLength
		});
		chunks.push(bytes);
		total += bytes.byteLength;
		return views.length - 1;
	};
	const vertexCount = positions.length / 3;
	const accessors = [
		{
			bufferView: view(new Float32Array(positions)),
			componentType: 5126,
			count: vertexCount,
			type: "VEC3",
			min: [
				-HALF,
				0,
				-HALF
			],
			max: [
				HALF,
				HEIGHT,
				HALF
			]
		},
		{
			bufferView: view(new Float32Array(normals)),
			componentType: 5126,
			count: vertexCount,
			type: "VEC3"
		},
		{
			bufferView: view(new Uint8Array(joints)),
			componentType: 5121,
			count: vertexCount,
			type: "VEC4"
		},
		{
			bufferView: view(new Float32Array(weights)),
			componentType: 5126,
			count: vertexCount,
			type: "VEC4"
		},
		{
			bufferView: view(new Uint16Array(indices)),
			componentType: 5123,
			count: indices.length,
			type: "SCALAR"
		},
		{
			bufferView: view(inverseBind),
			componentType: 5126,
			count: 3,
			type: "MAT4"
		},
		{
			bufferView: view(times),
			componentType: 5126,
			count: 3,
			type: "SCALAR",
			min: [0],
			max: [10]
		},
		{
			bufferView: view(rotations),
			componentType: 5126,
			count: 3,
			type: "VEC4"
		}
	];
	const bin = new Uint8Array(total);
	let cursor = 0;
	for (const chunk of chunks) {
		bin.set(chunk, cursor);
		cursor += chunk.byteLength;
	}
	return encodeGlb({
		asset: {
			version: "2.0",
			generator: "stage device check"
		},
		scene: 0,
		scenes: [{ nodes: [0, 3] }],
		nodes: [
			{
				name: "BoneBase",
				children: [1]
			},
			{
				name: "BoneMid",
				children: [2],
				translation: [
					0,
					1,
					0
				]
			},
			{
				name: "BoneTop",
				translation: [
					0,
					1,
					0
				]
			},
			{
				name: "Post",
				mesh: 0,
				skin: 0
			}
		],
		skins: [{
			joints: [
				0,
				1,
				2
			],
			skeleton: 0,
			inverseBindMatrices: 5
		}],
		materials: [{
			name: "PostPaint",
			pbrMetallicRoughness: {
				baseColorFactor: [
					.92,
					.36,
					.12,
					1
				],
				metallicFactor: 0,
				roughnessFactor: .6
			}
		}],
		meshes: [{ primitives: [{
			attributes: {
				POSITION: 0,
				NORMAL: 1,
				JOINTS_0: 2,
				WEIGHTS_0: 3
			},
			indices: 4,
			material: 0
		}] }],
		animations: [{
			name: "Bend",
			samplers: [{
				input: 6,
				output: 7,
				interpolation: "LINEAR"
			}],
			channels: [{
				sampler: 0,
				target: {
					node: 1,
					path: "rotation"
				}
			}, {
				sampler: 0,
				target: {
					node: 2,
					path: "rotation"
				}
			}]
		}],
		buffers: [{ byteLength: bin.byteLength }],
		bufferViews: views,
		accessors
	}, bin);
}
// ---------------------------------------------------------------------------------------------------------------
// Scene table. `zh` / `en` are what the page calls the scene (`short` in the summary table of a narrow screen, with
// the id beside it); `build(scene)` may be async.
// ---------------------------------------------------------------------------------------------------------------
export const SCENES = [
	{
		id: "pbr",
		zh: "光照、材质、阴影",
		short: "光照阴影",
		en: "lit objects with shadows",
		build: (scene) => void buildStillLife(scene)
	},
	{
		id: "sky",
		zh: "天空和云",
		short: "天空云",
		en: "physical sky with clouds",
		build: (scene) => {
			scene.sky = {
				mode: "physical",
				sunDirection: [
					.45,
					.62,
					.55
				],
				clouds: { enabled: true }
			};
			addCamera(scene, [
				0,
				1.5,
				6
			], [
				0,
				4.5,
				0
			], 70);
		}
	},
	{
		id: "cel",
		zh: "卡通描边",
		short: "卡通描边",
		en: "cel shading with outlines",
		build: (scene) => {
			buildStillLife(scene);
			scene.postProcessing = { celShade: { inkStrength: 1 } };
		}
	},
	{
		id: "ray",
		zh: "自定义像素程序",
		short: "像素程序",
		en: "custom ray-marched pass",
		build: (scene) => {
			addCamera(scene, [
				4.6,
				2.4,
				6.2
			], [
				0,
				.8,
				0
			], 42);
			const program = compileSharedPostShader3D(RAYMARCH_SOURCE);
			const len = Math.hypot(.48, .66, .58);
			scene.postProcessing = { passes: [createPostProcessPass3D(program.passOptions({
				name: "RayMarch",
				uniforms: {
					sunDir: [
						.48 / len,
						.66 / len,
						.58 / len
					],
					ballColor: [
						.85,
						.25,
						.15
					],
					fogDensity: .0012
				}
			}))] };
		}
	},
	{
		id: "water",
		zh: "水面",
		short: "水面",
		en: "water",
		build: (scene) => {
			addCamera(scene, [
				0,
				3,
				8
			], [
				0,
				.4,
				-20
			], 50);
			addSun(scene, {
				position: [
					6,
					9,
					8
				],
				target: [
					0,
					0,
					-20
				]
			});
			addMesh(scene, "Seabed", createBoxGeometry(120, .2, 160), {
				color: 0x9a8f6b,
				unlit: true
			}, [
				0,
				-2,
				-40
			]);
			addMesh(scene, "Buoy", createBoxGeometry(.8, 2.4, .8), {
				color: 0xc2410c,
				unlit: true
			}, [
				-2.5,
				.6,
				-6
			]);
			const entity = scene.createRootEntity("Water");
			entity.transform.setPosition(0, 0, -40);
			entity.addComponent(WaterRenderer3D).configure({
				width: 120,
				depth: 160,
				segmentsX: 48,
				segmentsZ: 48
			});
		}
	},
	{
		id: "glass",
		zh: "玻璃",
		short: "玻璃",
		en: "glass",
		build: (scene) => {
			buildStillLife(scene, { shadows: false });
			addMesh(scene, "Glass", createSphereGeometry(.8, 48, 32), {
				color: 0xffffff,
				roughness: .05,
				transmission: .9,
				ior: 1.45,
				thickness: .8
			}, [
				.6,
				.9,
				2.6
			]);
		}
	},
	{
		id: "skin",
		zh: "骨骼动画模型",
		short: "骨骼动画",
		en: "skinned animated model",
		build: async (scene, variant) => {
			addCamera(scene, [
				3.4,
				2.6,
				7.2
			], [
				-.6,
				1.5,
				0
			], 42);
			addSun(scene, {
				position: SIDE_SUN,
				castShadow: true
			});
			scene.shadows = {
				...scene.shadows,
				enabled: true,
				frustumSize: 10,
				near: .5,
				far: 30,
				darkness: .95,
				focusTarget: [
					0,
					1,
					0
				]
			};
			addMesh(scene, "Ground", createBoxGeometry(60, .2, 60), {
				color: 9080728,
				roughness: .9
			}, [
				0,
				-.1,
				0
			]);
			addMesh(scene, "Marker", createBoxGeometry(.5, .5, .5), {
				color: 2450411,
				roughness: .5
			}, [
				1.6,
				.25,
				.8
			]);
			await loadGltfIntoScene(scene, buildBendingPostGlb(), {
				rootName: "BendingPost",
				autoPlayAnimation: variant !== "off"
			});
		}
	}
];
// ---------------------------------------------------------------------------------------------------------------
// Rendering and measuring
// ---------------------------------------------------------------------------------------------------------------
/** The options that make `createEngine` start exactly the asked-for backend, or throw: nothing is swapped silently. */
export function engineOptionsFor(backend, extra = {}) {
	return {
		msaaSamples: 4,
		backendPreference: backend,
		allowWebGl2Fallback: false,
		allowSoftwareFallback: backend === "software",
		allowSoftwareWebGpuAdapter: true,
		...extra
	};
}
/** Free a WebGL2 context now: a page may only hold a handful of them, and this one creates one per scene. */
function releaseCanvas(canvas) {
	try {
		var _canvas$getContext;
		canvas === null || canvas === void 0 || (_canvas$getContext = canvas.getContext("webgl2")) === null || _canvas$getContext === void 0 || (_canvas$getContext = _canvas$getContext.getExtension("WEBGL_lose_context")) === null || _canvas$getContext === void 0 ? void 0 : _canvas$getContext.loseContext();
	} catch {}
}
/**
* Render one reference scene on one backend and return its pixels (`SCENE_WIDTH * SCENE_HEIGHT * 4` bytes, RGBA).
* `options.variant` is used by the reference tool only: `'msaa1'` renders without multisampling, `'double'` at twice
* the size (the caller scales it down), `'off'` with the part under test removed (see `SCENE_WITHOUT`).
*/
export async function renderReferenceScene(backend, sceneId, options = {}) {
	const entry = SCENES.find((s) => s.id === sceneId);
	if (!entry) throw new Error("Unknown scene: " + sceneId);
	const scale = options.variant === "double" ? 2 : 1;
	const width = SCENE_WIDTH * scale;
	const height = SCENE_HEIGHT * scale;
	const canvas = backend === "webgl2" ? document.createElement("canvas") : null;
	if (canvas) {
		canvas.width = width;
		canvas.height = height;
	}
	const engine = await createEngine(engineOptionsFor(backend, {
		width,
		height,
		msaaSamples: options.variant === "msaa1" ? 1 : 4,
		...canvas ? { canvas } : {}
	}));
	try {
		const scene = engine.activeScene;
		resetScene(scene);
		await entry.build(scene, options.variant);
		if (options.variant === "off") SCENE_WITHOUT[sceneId](scene);
		let rgba = null;
		for (let i = 0; i < FRAME_COUNT; i++) {
			engine.update(FRAME_DT);
			rgba = await engine.renderFrameAsync();
		}
		if (engine.backend !== backend) throw new Error(`asked for ${backend}, the engine is on ${engine.backend}` + (engine.fallbackReason ? ` (${engine.fallbackReason})` : ""));
		if (rgba.length !== width * height * 4) throw new Error(`read back ${rgba.length} bytes, expected ${width * height * 4}`);
		return {
			rgba: new Uint8Array(rgba),
			width,
			height
		};
	} finally {
		try {
			engine.destroy();
		} catch {}
		releaseCanvas(canvas);
	}
}
/**
* For the reference tool: each scene with the one part it is there to show taken away. The tolerance of the page must
* be smaller than what this changes, or a device that does not draw that part would still pass.
*/
export const SCENE_WITHOUT = {
	pbr: (scene) => {
		scene.shadows = {
			...scene.shadows,
			enabled: false
		};
	},
	sky: (scene) => {
		scene.sky = {
			mode: "physical",
			sunDirection: [
				.45,
				.62,
				.55
			],
			clouds: { enabled: false }
		};
	},
	cel: (scene) => {
		scene.postProcessing = {};
	},
	ray: (scene) => {
		scene.postProcessing = {};
	},
	water: (scene) => {
		for (const entity of scene.rootEntities) if (entity.name === "Water") entity.isActive = false;
	},
	glass: (scene) => {
		for (const entity of scene.rootEntities) if (entity.name === "Glass") entity.isActive = false;
	},
	// The model is loaded with its animation not started (see the scene): the post stands straight.
	skin: () => {}
};
/** Mean red, green and blue (0..255) of each cell of a `REGION_COLS` x `REGION_ROWS` grid, row by row. */
export function regionMeans(rgba, width, height) {
	const out = [];
	for (let row = 0; row < REGION_ROWS; row++) {
		const y0 = Math.floor(row * height / REGION_ROWS);
		const y1 = Math.floor((row + 1) * height / REGION_ROWS);
		for (let col = 0; col < REGION_COLS; col++) {
			const x0 = Math.floor(col * width / REGION_COLS);
			const x1 = Math.floor((col + 1) * width / REGION_COLS);
			let r = 0;
			let g = 0;
			let b = 0;
			for (let y = y0; y < y1; y++) {
				for (let x = x0; x < x1; x++) {
					const i = (y * width + x) * 4;
					r += rgba[i];
					g += rgba[i + 1];
					b += rgba[i + 2];
				}
			}
			const n = (x1 - x0) * (y1 - y0);
			out.push(Math.round(r / n * 10) / 10, Math.round(g / n * 10) / 10, Math.round(b / n * 10) / 10);
		}
	}
	return out;
}
/** The largest difference of any channel of any region, and the region it is in (0 = top left, row by row). */
export function worstRegion(means, reference) {
	let worst = 0;
	let region = 0;
	for (let i = 0; i < reference.length; i++) {
		const d = Math.abs(means[i] - reference[i]);
		if (d > worst) {
			worst = d;
			region = Math.floor(i / 3);
		}
	}
	return {
		worst: Math.round(worst * 10) / 10,
		region
	};
}
/** Darkest and brightest pixel: a picture that is one flat value is a failed render, whatever its mean. */
export function lumaRange(rgba) {
	let min = 255;
	let max = 0;
	for (let i = 0; i < rgba.length; i += 4) {
		const luma = .2126 * rgba[i] + .7152 * rgba[i + 1] + .0722 * rgba[i + 2];
		if (luma < min) min = luma;
		if (luma > max) max = luma;
	}
	return {
		min,
		max
	};
}
/** Mean absolute difference of two pictures of the same size over red, green and blue (0..255). */
export function meanDifference(a, b) {
	let sum = 0;
	for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
	return sum / (a.length / 4 * 3);
}
/** Box-filter a picture rendered at twice the size down to the reference size. */
export function halve(rgba, width, height) {
	const w = width >> 1;
	const h = height >> 1;
	const out = new Uint8Array(w * h * 4);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			for (let c = 0; c < 4; c++) {
				const i = (y * 2 * width + x * 2) * 4 + c;
				out[(y * w + x) * 4 + c] = rgba[i] + rgba[i + 4] + rgba[i + width * 4] + rgba[i + width * 4 + 4] + 2 >> 2;
			}
		}
	}
	return out;
}
/** The medium scene of the speed test: the still life with shadows under the physical sky, the crate turning. */
export function buildSpeedScene(scene) {
	scene.sky = {
		mode: "physical",
		sunDirection: [
			.45,
			.62,
			.55
		],
		turbidity: 2.4,
		rayleigh: 1.4
	};
	scene.floor = {
		...scene.floor,
		enabled: false
	};
	const { crate } = buildStillLife(scene);
	return (timeSec) => crate.transform.setRotationEuler(0, timeSec * .9, 0);
}
