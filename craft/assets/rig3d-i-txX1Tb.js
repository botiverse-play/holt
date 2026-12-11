import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.js";
import { $ as projectSocket2D, A as validateRigPixelSprite, B as RIG_EYE_MODES, C as validateRigCustomBody, D as rigClipFrameCount, E as evaluateRigClip, G as createRigState, H as RIG_MODEL_SCALE, I as RIG_COSMETIC_SLOTS, J as mat4Invert, K as getBodySockets, L as RIG_COS_E, M as RIG_BONE_NAMES, O as validateRigClip, Q as projectAllSockets2D, S as compileCustomBodySpec, T as RIG_PRIMITIVE_SHAPES, U as RIG_SIN_E, V as RIG_LIMITS, W as RIG_SOCKET_NAMES, X as mat4TransformDir, Y as mat4Mul, Z as mat4TransformPoint, _ as parseHexRgb, a as renderCosmeticSprite, at as quatMul, b as RIG_BODY_CATEGORIES, c as renderRigClipStrip, ct as RIG_BODIES, dt as RIG_BODY_KEYS, et as projectWorldPoint2D, ft as RIG_BODY_TAIL_STYLES, i as renderBodyRestPreview, it as quatIdentity, j as validateRigPrimitiveList, k as validateRigCosmetic, l as renderRigPose, lt as RIG_BODY_ATTACH_BONES, n as compositeSpriteRgba, nt as quatFromEuler, o as renderDecorPropSheet, ot as reachArm, p as derivePixelRamp, pt as rigBodyKeyFromIndex, q as mat4Compose, r as renderBodyAnimStrip, rt as quatFromUnitVectors, s as renderDecorPropSprite, st as updateRigMatrices, t as DEFAULT_RIG_COLORS, tt as quatFromAxisAngle, ut as RIG_BODY_EYE_STYLES, v as BUILTIN_ANIM_FRAMES, w as validateRigDecorProp, x as RIG_DECOR_GROUPS, y as evaluateBuiltinPose, z as RIG_EASE_MODES } from "./rig-render-6Ep8F4Ya.js";
import { n as bakeNormalMapRgba } from "./tilemap-p3hIBkWh.js";
// src/rig3d.ts
var rig3d_exports = /* @__PURE__ */ __exportAll({
	BUILTIN_ANIM_FRAMES: () => BUILTIN_ANIM_FRAMES,
	DEFAULT_RIG_COLORS: () => DEFAULT_RIG_COLORS,
	PIXEL_FANTASY_PRESETS: () => PIXEL_FANTASY_PRESETS,
	RIG_BODIES: () => RIG_BODIES,
	RIG_BODY_ATTACH_BONES: () => RIG_BODY_ATTACH_BONES,
	RIG_BODY_CATEGORIES: () => RIG_BODY_CATEGORIES,
	RIG_BODY_EYE_STYLES: () => RIG_BODY_EYE_STYLES,
	RIG_BODY_KEYS: () => RIG_BODY_KEYS,
	RIG_BODY_TAIL_STYLES: () => RIG_BODY_TAIL_STYLES,
	RIG_BONE_NAMES: () => RIG_BONE_NAMES,
	RIG_CAMERA_ELEV_DEG: () => 13,
	RIG_CAMERA_GROUND_Y: () => 29,
	RIG_CELL_SIZE: () => 32,
	RIG_COSMETIC_SLOTS: () => RIG_COSMETIC_SLOTS,
	RIG_COS_E: () => RIG_COS_E,
	RIG_DECOR_GROUPS: () => RIG_DECOR_GROUPS,
	RIG_DUO_VIEW: () => 2,
	RIG_EASE_MODES: () => RIG_EASE_MODES,
	RIG_EYE_MODES: () => RIG_EYE_MODES,
	RIG_LIMITS: () => RIG_LIMITS,
	RIG_MODEL_SCALE: () => RIG_MODEL_SCALE,
	RIG_PRIMITIVE_SHAPES: () => RIG_PRIMITIVE_SHAPES,
	RIG_SIN_E: () => RIG_SIN_E,
	RIG_SOCKET_NAMES: () => RIG_SOCKET_NAMES,
	bakeDirectionalCharacterSheet: () => bakeDirectionalCharacterSheet,
	compileCustomBodySpec: () => compileCustomBodySpec,
	compositeSpriteRgba: () => compositeSpriteRgba,
	createRigState: () => createRigState,
	derivePixelRamp: () => derivePixelRamp,
	evaluateBuiltinPose: () => evaluateBuiltinPose,
	evaluateRigClip: () => evaluateRigClip,
	getBodySockets: () => getBodySockets,
	mat4Compose: () => mat4Compose,
	mat4Invert: () => mat4Invert,
	mat4Mul: () => mat4Mul,
	mat4TransformDir: () => mat4TransformDir,
	mat4TransformPoint: () => mat4TransformPoint,
	parseHexRgb: () => parseHexRgb,
	projectAllSockets2D: () => projectAllSockets2D,
	projectSocket2D: () => projectSocket2D,
	projectWorldPoint2D: () => projectWorldPoint2D,
	quatFromAxisAngle: () => quatFromAxisAngle,
	quatFromEuler: () => quatFromEuler,
	quatFromUnitVectors: () => quatFromUnitVectors,
	quatIdentity: () => quatIdentity,
	quatMul: () => quatMul,
	reachArm: () => reachArm,
	renderBodyAnimStrip: () => renderBodyAnimStrip,
	renderBodyRestPreview: () => renderBodyRestPreview,
	renderCosmeticSprite: () => renderCosmeticSprite,
	renderDecorPropSheet: () => renderDecorPropSheet,
	renderDecorPropSprite: () => renderDecorPropSprite,
	renderRigClipStrip: () => renderRigClipStrip,
	renderRigPose: () => renderRigPose,
	rigBodyKeyFromIndex: () => rigBodyKeyFromIndex,
	rigClipFrameCount: () => rigClipFrameCount,
	updateRigMatrices: () => updateRigMatrices,
	validateRigClip: () => validateRigClip,
	validateRigCosmetic: () => validateRigCosmetic,
	validateRigCustomBody: () => validateRigCustomBody,
	validateRigDecorProp: () => validateRigDecorProp,
	validateRigPixelSprite: () => validateRigPixelSprite,
	validateRigPrimitiveList: () => validateRigPrimitiveList
});
/**
* Bake a complete multi-direction (`4-dir` S/E/N/W or `8-dir`) × multi-animation pixel-art character spritesheet
* with per-frame projected 2D socket coordinates (`handR`, `handL`, `headTop`, `back`, ...) and optional Sobel normal map.
*/
function bakeDirectionalCharacterSheet(bodyOrCustom, opts = {}) {
	var _opts$colors, _opts$cellSize, _opts$ss, _opts$dirs, _opts$rows;
	const isCustomSpec = typeof bodyOrCustom === "object" && "base" in bodyOrCustom;
	const body = isCustomSpec ? compileCustomBodySpec(bodyOrCustom) : bodyOrCustom;
	const resolvedColors = (_opts$colors = opts.colors) !== null && _opts$colors !== void 0 ? _opts$colors : isCustomSpec && bodyOrCustom.defaultColors ? {
		fur: bodyOrCustom.defaultColors.fur ? {
			fur: parseHexRgb(bodyOrCustom.defaultColors.fur),
			shade: DEFAULT_RIG_COLORS.fur.shade
		} : DEFAULT_RIG_COLORS.fur,
		belly: bodyOrCustom.defaultColors.belly ? parseHexRgb(bodyOrCustom.defaultColors.belly) : DEFAULT_RIG_COLORS.belly,
		scarf: bodyOrCustom.defaultColors.scarf === null ? null : bodyOrCustom.defaultColors.scarf ? parseHexRgb(bodyOrCustom.defaultColors.scarf) : DEFAULT_RIG_COLORS.scarf
	} : DEFAULT_RIG_COLORS;
	const cellSize = (_opts$cellSize = opts.cellSize) !== null && _opts$cellSize !== void 0 ? _opts$cellSize : 32;
	const ss = (_opts$ss = opts.ss) !== null && _opts$ss !== void 0 ? _opts$ss : 2;
	const dir16List = ((_opts$dirs = opts.dirs) !== null && _opts$dirs !== void 0 ? _opts$dirs : 4) === 8 ? [
		0,
		2,
		4,
		6,
		8,
		10,
		12,
		14
	] : [
		0,
		4,
		8,
		12
	];
	const rowSpecs = (_opts$rows = opts.rows) !== null && _opts$rows !== void 0 ? _opts$rows : [{
		clip: "idle",
		name: "idle"
	}, {
		clip: "walk",
		name: "walk"
	}];
	let maxFrames = 1;
	const resolvedRows = rowSpecs.map((r) => {
		var _BUILTIN_ANIM_FRAMES$, _BUILTIN_ANIM_FRAMES$2, _r$name;
		const frameCount = typeof r.clip === "string" ? (_BUILTIN_ANIM_FRAMES$ = (_BUILTIN_ANIM_FRAMES$2 = BUILTIN_ANIM_FRAMES[r.clip]) === null || _BUILTIN_ANIM_FRAMES$2 === void 0 ? void 0 : _BUILTIN_ANIM_FRAMES$2.frames) !== null && _BUILTIN_ANIM_FRAMES$ !== void 0 ? _BUILTIN_ANIM_FRAMES$ : 4 : rigClipFrameCount(r.clip);
		if (frameCount > maxFrames) maxFrames = frameCount;
		const name = (_r$name = r.name) !== null && _r$name !== void 0 ? _r$name : typeof r.clip === "string" ? r.clip : r.clip.id;
		return {
			clip: r.clip,
			name,
			frameCount
		};
	});
	const totalRows = resolvedRows.length * dir16List.length;
	const width = maxFrames * cellSize;
	const height = totalRows * cellSize;
	const rgba = new Uint8ClampedArray(width * height * 4);
	const frames = [];
	let rowCursor = 0;
	for (const row of resolvedRows) for (let dIdx = 0; dIdx < dir16List.length; dIdx++) {
		const dir16 = dir16List[dIdx];
		for (let f = 0; f < row.frameCount; f++) {
			const pose = typeof row.clip === "string" ? evaluateBuiltinPose(body, row.clip, f, dir16) : evaluateRigClip(body, row.clip, row.clip.loop ? f / row.frameCount : row.frameCount > 1 ? f / (row.frameCount - 1) : 0, dir16);
			const cell = renderRigPose(pose, {
				cellSize,
				ss,
				colors: resolvedColors,
				cosmetics: opts.cosmetics
			});
			const ox = f * cellSize;
			const oy = rowCursor * cellSize;
			for (let y = 0; y < cellSize; y++) {
				const srcOff = y * cellSize * 4;
				const dstOff = ((oy + y) * width + ox) * 4;
				rgba.set(cell.rgba.subarray(srcOff, srcOff + cellSize * 4), dstOff);
			}
			frames.push({
				key: `${row.name}_d${dIdx}_f${f}`,
				clip: row.name,
				dirIndex: dIdx,
				dir16,
				frame: f,
				x: ox,
				y: oy,
				w: cellSize,
				h: cellSize,
				sockets: projectAllSockets2D(pose)
			});
		}
		rowCursor++;
	}
	const normalRgba = opts.bakeNormals !== false ? bakeNormalMapRgba(rgba, width, height, { strength: 2.5 }) : void 0;
	return {
		width,
		height,
		cellSize,
		columns: maxFrames,
		rowCount: totalRows,
		rgba,
		...normalRgba ? { normalRgba } : {},
		frames
	};
}
const PIXEL_FANTASY_PRESETS = {
	keeperBody: {
		id: "craft:fantasy:warden",
		name: "Lantern Warden",
		base: "A",
		category: "character",
		head: {
			c: [
				0,
				6.9,
				.3
			],
			r: [
				8.8,
				7.6,
				8
			],
			sq: 2.5
		},
		torso: {
			c: [
				0,
				7.4,
				-.1
			],
			r: [
				6.8,
				6.2,
				5.8
			],
			sq: 2.6
		},
		belly: {
			c: [
				0,
				6.5,
				2.5
			],
			r: [
				4.8,
				4.6,
				3.8
			]
		},
		muzzle: {
			c: [
				0,
				-2.6,
				6.8
			],
			r: [
				4.2,
				2.5,
				2.2
			]
		},
		nose: [
			0,
			-.9,
			8.6
		],
		ear: { hidden: true },
		blush: { hidden: true },
		tail: { hidden: true },
		eye: {
			x: 3.4,
			y: 1.2,
			style: "dot"
		},
		colors: {
			head: "#f1c69e",
			muzzle: "#5c3a24",
			nose: "#d99b72",
			torso: "#2f4562",
			belly: "#7c5333",
			arm: "#3a5475",
			feet: "#2b211b"
		},
		defaultColors: { scarf: "#7c2d12" },
		extras: [{
			bone: "head",
			primitives: [{
				shape: "ellipsoid",
				pos: [
					0,
					2.2,
					-1.2
				],
				size: [
					9.4,
					7.2,
					8.6
				],
				color: "#24354d"
			}, {
				shape: "cone",
				pos: [
					0,
					6.8,
					-3.2
				],
				size: [
					5.2,
					6.5,
					5.2
				],
				rot: [
					-.55,
					0,
					0
				],
				color: "#24354d"
			}]
		}, {
			bone: "hips",
			primitives: [{
				shape: "cylinder",
				pos: [
					0,
					4.8,
					.2
				],
				size: [
					6.9,
					1.8,
					6
				],
				color: "#3b2618"
			}, {
				shape: "box",
				pos: [
					0,
					4.8,
					5.9
				],
				size: [
					1.5,
					1.2,
					.7
				],
				color: "#eab308"
			}]
		}]
	},
	zombieBody: {
		id: "craft:fantasy:zombie",
		name: "Risen Zombie",
		base: "A",
		category: "character",
		head: {
			c: [
				0,
				6.4,
				1.1
			],
			r: [
				8.6,
				7.4,
				7.8
			],
			sq: 2.6
		},
		torso: {
			c: [
				0,
				7,
				.2
			],
			r: [
				6.5,
				5.9,
				5.5
			],
			sq: 2.5
		},
		belly: {
			c: [
				0,
				6.4,
				2.3
			],
			r: [
				4.5,
				4.2,
				3.6
			]
		},
		muzzle: {
			c: [
				0,
				-2.8,
				6.5
			],
			r: [
				3.2,
				1.8,
				1.8
			]
		},
		nose: null,
		ear: { hidden: true },
		blush: { hidden: true },
		tail: { hidden: true },
		eye: {
			x: 3.5,
			y: .9,
			style: "dot"
		},
		colors: {
			head: "#6b8e67",
			muzzle: "#476146",
			eye: "#f59e0b",
			torso: "#3f3b4d",
			belly: "#565264",
			arm: "#6b8e67",
			feet: "#292524"
		},
		defaultColors: { scarf: null }
	},
	cosmetics: {
		ironAxe: {
			id: "craft:tool:iron-axe",
			name: "Iron Woodcutter Axe",
			socket: "handR",
			slot: "hand",
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						3.2,
						0
					],
					size: [
						.85,
						11.5,
						.85
					],
					color: "#854d0e"
				},
				{
					shape: "box",
					pos: [
						0,
						7.2,
						2
					],
					size: [
						1.1,
						2.6,
						2.8
					],
					color: "#94a3b8"
				},
				{
					shape: "box",
					pos: [
						0,
						7.2,
						4.1
					],
					size: [
						.7,
						3.2,
						.9
					],
					color: "#e2e8f0"
				}
			]
		},
		blazingTorch: {
			id: "craft:tool:torch",
			name: "Watchman Torch",
			socket: "handL",
			slot: "hand",
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						3,
						0
					],
					size: [
						.9,
						9.5,
						.9
					],
					color: "#78350f"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						7.2,
						0
					],
					size: [
						1.5,
						2.2,
						1.5
					],
					color: "#451a03"
				},
				{
					shape: "cone",
					pos: [
						0,
						10.2,
						0
					],
					size: [
						2.3,
						5.2,
						2.3
					],
					color: "#f97316"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						9.2,
						0
					],
					size: [
						1.5,
						2,
						1.5
					],
					color: "#fde047",
					shade: "flat",
					outline: false
				}
			]
		}
	},
	clips: {
		chop: {
			id: "craft:anim:chop",
			name: "Overhead Chop",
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
			id: "craft:anim:shamble",
			name: "Zombie Shamble",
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
		tombstone: {
			id: "craft:prop:tombstone",
			name: "Carved Stone Tombstone",
			group: "decor",
			tilesW: 1,
			tilesD: 1,
			frameW: 32,
			frameH: 40,
			dirs: 4,
			baseY: 36,
			solidMask: 1,
			primitives: [
				{
					shape: "box",
					pos: [
						0,
						2,
						0
					],
					size: [
						9.2,
						2,
						5.6
					],
					color: "#64748b"
				},
				{
					shape: "box",
					pos: [
						0,
						9.5,
						0
					],
					size: [
						7.2,
						7.5,
						3.2
					],
					color: "#94a3b8"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						16.5,
						0
					],
					size: [
						7.2,
						6.4,
						3.2
					],
					rot: [
						Math.PI * .5,
						0,
						0
					],
					color: "#94a3b8"
				},
				{
					shape: "box",
					pos: [
						0,
						12.5,
						3.3
					],
					size: [
						1.1,
						4.8,
						.7
					],
					color: "#cbd5e1"
				},
				{
					shape: "box",
					pos: [
						0,
						14,
						3.3
					],
					size: [
						3.2,
						1.1,
						.7
					],
					color: "#cbd5e1"
				},
				{
					shape: "ellipsoid",
					pos: [
						-5.6,
						2.2,
						3.6
					],
					size: [
						3.2,
						1.8,
						2.2
					],
					color: "#4d7c0f"
				}
			]
		},
		woodenChest: {
			id: "craft:prop:wooden-chest",
			name: "Iron-Banded Storage Chest",
			group: "decor",
			tilesW: 1,
			tilesD: 1,
			frameW: 32,
			frameH: 36,
			dirs: 4,
			baseY: 32,
			solidMask: 1,
			primitives: [
				{
					shape: "box",
					pos: [
						0,
						5.2,
						0
					],
					size: [
						9.5,
						5.2,
						6.8
					],
					color: "#92400e"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						10.4,
						0
					],
					size: [
						6.8,
						19,
						4.2
					],
					rot: [
						0,
						0,
						Math.PI * .5
					],
					color: "#b45309"
				},
				{
					shape: "box",
					pos: [
						-5.8,
						6.4,
						0
					],
					size: [
						1.1,
						6.4,
						7.2
					],
					color: "#475569"
				},
				{
					shape: "box",
					pos: [
						5.8,
						6.4,
						0
					],
					size: [
						1.1,
						6.4,
						7.2
					],
					color: "#475569"
				},
				{
					shape: "box",
					pos: [
						0,
						6.6,
						7
					],
					size: [
						1.8,
						2.2,
						.9
					],
					color: "#eab308"
				}
			]
		},
		stoneFurnace: {
			id: "craft:prop:stone-furnace",
			name: "Stone Smelting Furnace",
			group: "decor",
			tilesW: 2,
			tilesD: 2,
			frameW: 44,
			frameH: 52,
			dirs: 4,
			baseY: 46,
			solidMask: 15,
			light: {
				tone: "warm",
				r: 3.5,
				flicker: true
			},
			primitives: [
				{
					shape: "box",
					pos: [
						0,
						2.4,
						0
					],
					size: [
						13.5,
						2.4,
						11.5
					],
					color: "#475569"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						12,
						-1
					],
					size: [
						11.5,
						16,
						10.5
					],
					color: "#64748b"
				},
				{
					shape: "cylinder",
					pos: [
						0,
						25,
						-2.5
					],
					size: [
						5.8,
						14,
						5.8
					],
					color: "#475569"
				},
				{
					shape: "box",
					pos: [
						0,
						7.5,
						8.8
					],
					size: [
						5.2,
						4.4,
						2.2
					],
					color: "#ea580c"
				},
				{
					shape: "ellipsoid",
					pos: [
						0,
						6.8,
						9.8
					],
					size: [
						3.6,
						2.5,
						1.4
					],
					color: "#fde047",
					shade: "flat",
					outline: false
				}
			]
		},
		arrowTower: {
			id: "craft:prop:arrow-tower",
			name: "Watchtower Arrow Turret",
			group: "game",
			tilesW: 2,
			tilesD: 2,
			frameW: 44,
			frameH: 60,
			dirs: 1,
			baseY: 54,
			solidMask: 15,
			primitives: [
				{
					shape: "box",
					pos: [
						0,
						6,
						0
					],
					size: [
						12.5,
						6,
						11.5
					],
					color: "#64748b"
				},
				{
					shape: "box",
					pos: [
						0,
						19.5,
						0
					],
					size: [
						9.5,
						10.5,
						9
					],
					color: "#78350f"
				},
				{
					shape: "box",
					pos: [
						0,
						31,
						0
					],
					size: [
						12,
						2.4,
						11.2
					],
					color: "#92400e"
				},
				{
					shape: "box",
					pos: [
						-8.5,
						35,
						7.8
					],
					size: [
						3.2,
						2.6,
						3
					],
					color: "#475569"
				},
				{
					shape: "box",
					pos: [
						8.5,
						35,
						7.8
					],
					size: [
						3.2,
						2.6,
						3
					],
					color: "#475569"
				},
				{
					shape: "cone",
					pos: [
						0,
						42.5,
						0
					],
					size: [
						12.8,
						12,
						12
					],
					color: "#1e3a8a"
				}
			]
		},
		ancientPine: {
			id: "craft:prop:ancient-pine",
			name: "Darkwood Pine Tree",
			group: "nature",
			tilesW: 1,
			tilesD: 1,
			frameW: 44,
			frameH: 58,
			dirs: 1,
			baseY: 52,
			solidMask: 1,
			primitives: [
				{
					shape: "cylinder",
					pos: [
						0,
						7,
						0
					],
					size: [
						3.4,
						14,
						3.4
					],
					color: "#78350f"
				},
				{
					shape: "cone",
					pos: [
						0,
						19,
						0
					],
					size: [
						14,
						16,
						13
					],
					color: "#166534"
				},
				{
					shape: "cone",
					pos: [
						0,
						29.5,
						0
					],
					size: [
						11.2,
						15,
						10.5
					],
					color: "#15803d"
				},
				{
					shape: "cone",
					pos: [
						0,
						39,
						0
					],
					size: [
						7.8,
						13,
						7.5
					],
					color: "#22c55e"
				}
			]
		}
	}
};
export { bakeDirectionalCharacterSheet as n, rig3d_exports as r, PIXEL_FANTASY_PRESETS as t };
