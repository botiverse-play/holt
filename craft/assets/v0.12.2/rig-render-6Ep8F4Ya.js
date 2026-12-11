// src/rig3d/rig-bodies.ts
const RIG_BODY_KEYS = [
	"0",
	"A",
	"B",
	"C",
	"Y",
	"K",
	"M",
	"G"
];
const RIG_BODY_EYE_STYLES = [
	"otter",
	"big",
	"cat",
	"dot",
	"blue"
];
const RIG_BODY_TAIL_STYLES = [
	"otter",
	"cat",
	"fluffy",
	"curled",
	"stub"
];
const RIG_BODY_ATTACH_BONES = [
	"head",
	"chest",
	"hips",
	"tail0",
	"armL",
	"armR"
];
const MAT_FUR$1 = 1;
const MAT_CREAM$1 = 2;
const MAT_FEET = 11;
const MAT_YFUR = 14;
const MAT_CATNOSE = 15;
const MAT_CATEAR = 16;
const MAT_MWHITE = 18;
const MAT_MFUR$1 = 19;
/** Exact canonical proportions of all 8 archetype character bodies. */
const RIG_BODIES = {
	"0": {
		key: "0",
		head: {
			c: [
				0,
				5.8,
				.4
			],
			r: [
				10,
				7.7,
				8.6
			]
		},
		mask: {
			c: [
				0,
				-3,
				3.2
			],
			r: [
				6.6,
				3.9,
				5.8
			]
		},
		muzzle: {
			c: [
				0,
				-3.2,
				7.6
			],
			r: [
				2.7,
				1.9,
				1.8
			]
		},
		nose: [
			0,
			-2,
			9.4
		],
		eye: {
			x: 4.7,
			y: .6,
			r: [
				2.2,
				2.9,
				1.6
			]
		},
		blush: {
			x: 7,
			y: -2.6
		},
		ear: {
			p: [
				8.4,
				5.6,
				-1
			],
			r: [
				2,
				2.8,
				1.6
			],
			tilt: .5
		},
		torso: {
			c: [
				0,
				7.2,
				-.3
			],
			r: [
				8,
				5.6,
				6.4
			]
		},
		belly: {
			c: [
				0,
				6.8,
				2.6
			],
			r: [
				6.6,
				4.8,
				4.6
			]
		},
		chestY: 10,
		neckR: [6.6, 5.6],
		scarfDy: 1,
		arm: {
			s: [
				6.6,
				0,
				1.6
			],
			paw: [
				5.8,
				-3.4,
				5.6
			],
			len: 4,
			r: 1.6
		},
		hip: [
			3.6,
			3.6,
			.6
		],
		leg: 2.3,
		legR: 1.9,
		tail: {
			base: [
				2.2,
				2.4,
				-4.6
			],
			yaw: 1.3,
			pitch: .12,
			segs: [
				[
					1.7,
					1.5,
					2.8,
					MAT_FUR$1
				],
				[
					1.5,
					1.3,
					2.8,
					MAT_FUR$1
				],
				[
					1.3,
					1.1,
					2.6,
					MAT_FUR$1
				],
				[
					1,
					.9,
					2.2,
					MAT_FUR$1
				]
			]
		}
	},
	A: {
		key: "A",
		head: {
			c: [
				0,
				6.8,
				.2
			],
			r: [
				10.2,
				7.9,
				8.7
			]
		},
		muzzle: {
			c: [
				0,
				-3.2,
				7
			],
			r: [
				5,
				3.3,
				3
			]
		},
		nose: [
			0,
			-1.9,
			9.8
		],
		eye: {
			x: 4.6,
			y: .8,
			r: [
				1.9,
				2.6,
				1.5
			]
		},
		blush: {
			x: 7,
			y: -2.3
		},
		ear: {
			p: [
				8.4,
				6.2,
				-1.2
			],
			r: [
				2.6,
				2.6,
				2.1
			]
		},
		torso: {
			c: [
				0,
				7.4,
				-.2
			],
			r: [
				6.6,
				6,
				6
			]
		},
		belly: {
			c: [
				0,
				6.8,
				2.6
			],
			r: [
				4.6,
				4.6,
				4
			]
		},
		chestY: 10.5,
		neckR: [5.8, 5.2],
		arm: {
			s: [
				5.6,
				.2,
				.4
			],
			paw: [
				6.6,
				-4.6,
				1.6
			],
			len: 4.2,
			r: 1.5
		},
		hip: [
			3,
			3.6,
			.5
		],
		leg: 2.3,
		legR: 1.8,
		tail: {
			base: [
				1.6,
				3.6,
				-4.6
			],
			yaw: 1,
			pitch: .1,
			segs: [
				[
					2.4,
					2.4,
					2.8,
					MAT_FUR$1
				],
				[
					2.6,
					2.6,
					2.8,
					MAT_FUR$1
				],
				[
					2.2,
					2.2,
					2.4,
					MAT_FUR$1
				]
			]
		}
	},
	B: {
		key: "B",
		head: {
			c: [
				0,
				7.1,
				.4
			],
			r: [
				11,
				8,
				9
			]
		},
		mask: {
			c: [
				0,
				-1.5,
				2.6
			],
			r: [
				9.6,
				6.4,
				7
			]
		},
		muzzle: {
			c: [
				0,
				-3,
				8.6
			],
			r: [
				3.6,
				2.4,
				2.2
			]
		},
		nose: [
			0,
			-1.8,
			10.6
		],
		eye: {
			x: 4.9,
			y: .5,
			r: [
				2,
				2.25,
				1.5
			]
		},
		blush: {
			x: 7.6,
			y: -2.4
		},
		ear: {
			p: [
				10.2,
				4.6,
				-1.4
			],
			r: [
				2.7,
				2.7,
				2.2
			]
		},
		torso: {
			c: [
				0,
				7.2,
				-.3
			],
			r: [
				7.8,
				5.6,
				6.4
			]
		},
		belly: {
			c: [
				0,
				6.8,
				2.6
			],
			r: [
				6,
				4.4,
				4.4
			]
		},
		chestY: 10.5,
		neckR: [6.6, 5.6],
		scarfDy: .1,
		arm: {
			s: [
				5.6,
				0,
				2.6
			],
			paw: [
				2.6,
				-2.8,
				8.4
			],
			len: 4.4,
			r: 1.65
		},
		hip: [
			3.4,
			3.6,
			.6
		],
		leg: 2.3,
		legR: 1.9,
		tail: {
			base: [
				1.8,
				3,
				-5
			],
			yaw: 1.05,
			pitch: .1,
			segs: [
				[
					2.5,
					1.7,
					3,
					MAT_FUR$1
				],
				[
					3,
					1.1,
					3,
					MAT_FUR$1
				],
				[
					2.6,
					.9,
					2.2,
					MAT_FEET
				]
			]
		}
	},
	C: {
		key: "C",
		head: {
			c: [
				0,
				6.9,
				.2
			],
			r: [
				10.2,
				8.2,
				8.6
			],
			sq: 2.7
		},
		hatPad: .7,
		muzzle: {
			c: [
				0,
				-3.4,
				7
			],
			r: [
				4.4,
				2.9,
				2.8
			]
		},
		nose: [
			0,
			-2.4,
			9.6
		],
		eye: {
			x: 4.5,
			y: .9,
			r: [
				1.8,
				2.9,
				1.5
			],
			hi2: true
		},
		blush: {
			x: 6.9,
			y: -2
		},
		cheeks: {
			x: 7.2,
			y: -3.9,
			z: 4.4,
			r: [
				2.4,
				2,
				2.4
			]
		},
		cowlick: true,
		ear: {
			p: [
				8.6,
				6.6,
				-1.4
			],
			r: [
				2.5,
				2.5,
				2
			]
		},
		torso: {
			c: [
				0,
				7.2,
				-.2
			],
			r: [
				7,
				5.6,
				6
			],
			sq: 2.6
		},
		belly: {
			c: [
				0,
				6.6,
				2.5
			],
			r: [
				5,
				4.2,
				4.2
			]
		},
		chestY: 10.5,
		neckR: [6, 5.4],
		arm: {
			s: [
				6,
				0,
				.8
			],
			paw: [
				7.4,
				-4.4,
				2.4
			],
			len: 4.2,
			r: 1.6
		},
		hip: [
			3.2,
			3.6,
			.5
		],
		leg: 2.3,
		legR: 1.9,
		tail: {
			base: [
				2.6,
				4.2,
				-4.2
			],
			yaw: 1.05,
			pitch: .32,
			segs: [
				[
					2.9,
					2.9,
					3,
					MAT_FUR$1
				],
				[
					3.4,
					3.3,
					3.2,
					MAT_FUR$1,
					.28
				],
				[
					2.9,
					2.9,
					2.7,
					MAT_FUR$1,
					.25
				]
			]
		}
	},
	Y: {
		key: "Y",
		head: {
			c: [
				0,
				6.4,
				.6
			],
			r: [
				11.4,
				9.2,
				10
			]
		},
		mats: {
			head: MAT_YFUR,
			torso: MAT_YFUR
		},
		mask: {
			c: [
				0,
				-2.6,
				3
			],
			r: [
				8.8,
				5.6,
				7.2
			]
		},
		muzzle: {
			c: [
				0,
				-3.4,
				9
			],
			r: [
				3.4,
				2.3,
				2.2
			]
		},
		nose: [
			0,
			-2.2,
			11
		],
		eye: {
			x: 4.9,
			y: .6,
			r: [
				2,
				2.3,
				1.5
			]
		},
		blush: {
			x: 7.6,
			y: -2.6
		},
		ear: {
			p: [
				9.8,
				5.4,
				-1.2
			],
			r: [
				2.5,
				2.5,
				2
			]
		},
		torso: {
			c: [
				0,
				7,
				-.2
			],
			r: [
				9.4,
				6.6,
				8.2
			]
		},
		belly: {
			c: [
				0,
				6.6,
				3.6
			],
			r: [
				7,
				5,
				5
			]
		},
		chestY: 10.5,
		neckR: [7.4, 6.6],
		scarfDy: 1.2,
		arm: {
			s: [
				6,
				-.4,
				3.2
			],
			paw: [
				3.4,
				-3.4,
				8.2
			],
			len: 3.6,
			r: 1.6
		},
		hip: [
			4,
			3.6,
			1.2
		],
		leg: 2.1,
		legR: 2,
		tail: {
			base: [
				2.2,
				3,
				-6.6
			],
			yaw: 1.05,
			pitch: .1,
			segs: [
				[
					3,
					1.9,
					3.2,
					MAT_FUR$1
				],
				[
					3.3,
					1.3,
					3,
					MAT_FUR$1
				],
				[
					2.6,
					1,
					2.2,
					MAT_FEET
				]
			]
		}
	},
	K: {
		key: "K",
		cat: true,
		head: {
			c: [
				0,
				5.7,
				.4
			],
			r: [
				10.6,
				8.2,
				9.2
			]
		},
		mats: {
			head: MAT_CREAM$1,
			torso: MAT_CREAM$1,
			arm: MAT_CREAM$1,
			leg: MAT_CREAM$1,
			foot: MAT_CREAM$1,
			nose: MAT_CATNOSE,
			earIn: MAT_CATEAR,
			ears: [MAT_FUR$1, MAT_CREAM$1]
		},
		muzzle: {
			c: [
				0,
				-3,
				7.4
			],
			r: [
				3.4,
				2.3,
				2.1
			]
		},
		nose: [
			0,
			-1.9,
			9.3
		],
		eye: {
			x: 4.5,
			y: .1,
			r: [
				1.4,
				1.5,
				1.2
			],
			small: true
		},
		blush: {
			x: 7,
			y: -2.6
		},
		ear: {
			p: [
				6.1,
				8.7,
				-.6
			],
			r: [
				3.8,
				6.6,
				2.5
			],
			cone: true,
			tilt: .34
		},
		torso: {
			c: [
				0,
				7.3,
				-.6
			],
			r: [
				8.4,
				5.6,
				7.4
			]
		},
		belly: {
			c: [
				0,
				6.6,
				2.6
			],
			r: [
				6.4,
				4.4,
				4.6
			]
		},
		chestY: 10,
		neckR: [6.8, 6],
		phonesY: .6,
		arm: {
			s: [
				5.4,
				-.2,
				2.8
			],
			paw: [
				3,
				-3.2,
				7.8
			],
			len: 3.2,
			r: 1.5
		},
		hip: [
			3.6,
			3.6,
			1
		],
		leg: 2.2,
		legR: 1.9,
		tail: {
			base: [
				-2,
				4.4,
				-5.4
			],
			yaw: 1.3,
			pitch: .45,
			tube: [
				[
					1.7,
					3.2,
					MAT_CREAM$1
				],
				[
					1.65,
					2.4,
					MAT_CREAM$1,
					.1,
					-.1
				],
				[
					1.6,
					2.2,
					MAT_FUR$1,
					.15,
					-.1
				],
				[
					1.55,
					2.2,
					MAT_CREAM$1,
					.3,
					0
				],
				[
					1.55,
					2,
					MAT_FUR$1,
					.3,
					0
				],
				[
					1.5,
					1.6,
					MAT_FUR$1,
					.25,
					0
				]
			]
		}
	},
	M: {
		key: "M",
		cat: true,
		oneGroup: true,
		head: {
			c: [
				0,
				6.4,
				.2
			],
			r: [
				11,
				7,
				9
			]
		},
		mats: {
			head: MAT_MWHITE,
			torso: MAT_MWHITE,
			belly: MAT_MWHITE,
			arm: MAT_MWHITE,
			leg: MAT_MWHITE,
			foot: MAT_MWHITE,
			ears: [MAT_MFUR$1, MAT_MFUR$1],
			muzzle: MAT_MWHITE,
			mark: MAT_MFUR$1
		},
		muzzle: {
			c: [
				0,
				-1.4,
				7.8
			],
			r: [
				2,
				1.2,
				1.2
			]
		},
		nose: [
			0,
			.4,
			9.9
		],
		noNose: true,
		noBlush: true,
		noWhiskers: true,
		eye: {
			x: 5.3,
			y: .4,
			r: [
				.7,
				1.9,
				1
			],
			small: true,
			noHi: true
		},
		blush: {
			x: 7,
			y: -2.6
		},
		ear: {
			p: [
				6.8,
				7.4,
				-.8
			],
			r: [
				4.4,
				5.4,
				2.6
			],
			cone: true,
			tilt: .42
		},
		locks: [
			[
				10,
				-.6,
				1.5,
				[
					1,
					-.3,
					.1
				],
				5.6,
				1.7
			],
			[
				9,
				-3.6,
				1.8,
				[
					.75,
					-.9,
					.15
				],
				5,
				1.6
			],
			[
				10.2,
				2.8,
				.2,
				[
					1,
					.2,
					0
				],
				4.4,
				1.6
			],
			[
				9,
				-1.6,
				-3.5,
				[
					.9,
					-.5,
					-.5
				],
				4.6,
				1.6
			],
			[
				6.4,
				-4.4,
				4.6,
				[
					.45,
					-1,
					.3
				],
				3.6,
				1.4
			],
			[
				3,
				6.2,
				-1,
				[
					.2,
					1,
					.1
				],
				2.6,
				1.3
			]
		],
		torso: {
			c: [
				0,
				8.6,
				-.2
			],
			r: [
				9.2,
				8.6,
				7.6
			]
		},
		belly: {
			c: [
				0,
				7.6,
				2
			],
			r: [
				7.4,
				7,
				5.6
			]
		},
		chestY: 12,
		neckR: [9, 7.6],
		scarfY: -4.4,
		phonesY: .6,
		runLean: 0,
		arm: {
			s: [
				7,
				-1.2,
				3.4
			],
			paw: [
				7.2,
				-4.6,
				6.2
			],
			len: 2.4,
			r: 1.5
		},
		hip: [
			3.8,
			3.2,
			1.2
		],
		leg: 1.9,
		legR: 2,
		tail: {
			base: [
				2,
				4.8,
				-5.6
			],
			yaw: -1.25,
			pitch: .7,
			tube: [
				[
					1.5,
					3.4,
					MAT_MFUR$1
				],
				[
					1.45,
					2.6,
					MAT_MFUR$1,
					.05,
					.15
				],
				[
					1.45,
					2.4,
					MAT_MFUR$1,
					.05,
					.15
				],
				[
					1.4,
					2.2,
					MAT_MFUR$1,
					.2,
					0
				],
				[
					1.5,
					1.8,
					MAT_MFUR$1,
					.25,
					0
				]
			]
		}
	},
	G: {
		key: "G",
		cat: true,
		head: {
			c: [
				0,
				5.6,
				.4
			],
			r: [
				10.8,
				8,
				9
			]
		},
		mats: {
			head: MAT_FUR$1,
			torso: MAT_CREAM$1,
			arm: MAT_CREAM$1,
			leg: MAT_CREAM$1,
			foot: MAT_CREAM$1,
			ears: [MAT_FUR$1, MAT_FUR$1]
		},
		muzzle: {
			c: [
				0,
				-3.4,
				7.2
			],
			r: [
				2.6,
				1.8,
				1.8
			]
		},
		nose: [
			0,
			-2.4,
			8.8
		],
		noNose: true,
		noBlush: true,
		noWhiskers: true,
		eye: {
			x: 4.3,
			y: .3,
			r: [
				.8,
				1.7,
				1
			],
			small: true,
			noHi: true
		},
		blush: {
			x: 7,
			y: -2.6
		},
		ear: {
			p: [
				6.4,
				8.3,
				-.6
			],
			r: [
				4.3,
				6.4,
				2.6
			],
			cone: true,
			tilt: .4
		},
		tufts: {
			x: 9.6,
			y: -3.4,
			z: 1.2,
			r: [
				2.6,
				1.3,
				2.4
			],
			rot: .55
		},
		torso: {
			c: [
				0,
				7.6,
				-.4
			],
			r: [
				7.8,
				6.2,
				7
			]
		},
		belly: {
			c: [
				0,
				6.6,
				2.4
			],
			r: [
				6,
				4.6,
				4.6
			]
		},
		chestY: 10.6,
		neckR: [6.4, 5.8],
		phonesY: .6,
		arm: {
			s: [
				5.2,
				-.2,
				2.6
			],
			paw: [
				3.4,
				-3,
				7.4
			],
			len: 3,
			r: 1.4
		},
		hip: [
			3.4,
			3.6,
			1
		],
		leg: 2.2,
		legR: 1.8,
		tail: {
			base: [
				-1.9,
				4.2,
				-5
			],
			yaw: 1.3,
			pitch: .45,
			tube: [
				[
					1.6,
					3.2,
					MAT_FUR$1
				],
				[
					1.6,
					2.4,
					MAT_FUR$1,
					.1,
					-.1
				],
				[
					1.6,
					2.2,
					MAT_FUR$1,
					.15,
					-.1
				],
				[
					1.55,
					2.2,
					MAT_FUR$1,
					.3,
					0
				],
				[
					1.55,
					2,
					MAT_FUR$1,
					.3,
					0
				]
			]
		}
	}
};
function rigBodyKeyFromIndex(bodyIdx) {
	if (Number.isInteger(bodyIdx) && bodyIdx >= 0 && bodyIdx < RIG_BODY_KEYS.length) return RIG_BODY_KEYS[bodyIdx];
	return "0";
}
// src/rig3d/rig-core.ts
const RIG_BONE_NAMES = [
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
const RIG_SOCKET_NAMES = [
	"headTop",
	"face",
	"earL",
	"earR",
	"neck",
	"back",
	"waist",
	"handL",
	"handR"
];
const RIG_COSMETIC_SLOTS = [
	"hat",
	"face",
	"neck",
	"back",
	"hand",
	"other"
];
const RIG_EYE_MODES = [
	"open",
	"happy",
	"shut",
	"squeeze"
];
const RIG_EASE_MODES = [
	"linear",
	"easeInOut",
	"easeOut",
	"step"
];
/** Shared projection constants for the 32x32 orthographic sprite cell (`elev = 13°`, `ground = 29`). */
const RIG_MODEL_SCALE = .93;
const RIG_CELL_SIZE = 32;
const RIG_CAMERA_ELEV_DEG = 13;
const RIG_CAMERA_GROUND_Y = 29;
const RIG_DUO_VIEW = 2;
const ELEV_RAD = 13 * Math.PI / 180;
const RIG_COS_E = Math.cos(ELEV_RAD);
const RIG_SIN_E = Math.sin(ELEV_RAD);
const CAM_TARGET_Y = 13 / RIG_COS_E;
const RIG_LIMITS = {
	maxCosmeticPrimitives: 16,
	maxCosmeticPixelSize: 24,
	maxCustomBodyExtras: 12,
	maxCustomBodyPrimitives: 24,
	maxDecorPrimitives: 24,
	maxDecorPixelSize: 48,
	maxClipKeyframes: 16,
	maxClipProps: 4,
	maxClipDurationMs: 12e3,
	minClipDurationMs: 120,
	maxClipFps: 12,
	minClipFps: 2,
	maxClipNameLen: 48
};
function quatIdentity() {
	return [
		0,
		0,
		0,
		1
	];
}
function quatMul(a, b) {
	const ax = a[0], ay = a[1], az = a[2], aw = a[3];
	const bx = b[0], by = b[1], bz = b[2], bw = b[3];
	return [
		aw * bx + ax * bw + ay * bz - az * by,
		aw * by - ax * bz + ay * bw + az * bx,
		aw * bz + ax * by - ay * bx + az * bw,
		aw * bw - ax * bx - ay * by - az * bz
	];
}
function quatFromEuler(rx, ry, rz, order = "XYZ") {
	const c1 = Math.cos(rx * .5), s1 = Math.sin(rx * .5);
	const c2 = Math.cos(ry * .5), s2 = Math.sin(ry * .5);
	const c3 = Math.cos(rz * .5), s3 = Math.sin(rz * .5);
	if (order === "YXZ") return [
		s1 * c2 * c3 + c1 * s2 * s3,
		c1 * s2 * c3 - s1 * c2 * s3,
		c1 * c2 * s3 - s1 * s2 * c3,
		c1 * c2 * c3 + s1 * s2 * s3
	];
	return [
		s1 * c2 * c3 + c1 * s2 * s3,
		c1 * s2 * c3 - s1 * c2 * s3,
		c1 * c2 * s3 + s1 * s2 * c3,
		c1 * c2 * c3 - s1 * s2 * s3
	];
}
function quatFromAxisAngle(axis, angle) {
	const len = Math.hypot(axis[0], axis[1], axis[2]) || 1;
	const s = Math.sin(angle * .5) / len;
	return [
		axis[0] * s,
		axis[1] * s,
		axis[2] * s,
		Math.cos(angle * .5)
	];
}
function quatFromUnitVectors(from, to) {
	let r = from[0] * to[0] + from[1] * to[1] + from[2] * to[2] + 1;
	let x, y, z, w;
	if (r < 1e-6) {
		r = 0;
		if (Math.abs(from[0]) > Math.abs(from[2])) {
			x = -from[1];
			y = from[0];
			z = 0;
			w = r;
		} else {
			x = 0;
			y = -from[2];
			z = from[1];
			w = r;
		}
	} else {
		x = from[1] * to[2] - from[2] * to[1];
		y = from[2] * to[0] - from[0] * to[2];
		z = from[0] * to[1] - from[1] * to[0];
		w = r;
	}
	const len = Math.hypot(x, y, z, w) || 1;
	return [
		x / len,
		y / len,
		z / len,
		w / len
	];
}
function mat4Compose(pos, q, scale, out) {
	const m = out !== null && out !== void 0 ? out : /* @__PURE__ */ new Float64Array(16);
	const x = q[0], y = q[1], z = q[2], w = q[3];
	const x2 = x + x, y2 = y + y, z2 = z + z;
	const xx = x * x2, xy = x * y2, xz = x * z2;
	const yy = y * y2, yz = y * z2, zz = z * z2;
	const wx = w * x2, wy = w * y2, wz = w * z2;
	const sx = scale[0], sy = scale[1], sz = scale[2];
	m[0] = (1 - (yy + zz)) * sx;
	m[1] = (xy + wz) * sx;
	m[2] = (xz - wy) * sx;
	m[3] = 0;
	m[4] = (xy - wz) * sy;
	m[5] = (1 - (xx + zz)) * sy;
	m[6] = (yz + wx) * sy;
	m[7] = 0;
	m[8] = (xz + wy) * sz;
	m[9] = (yz - wx) * sz;
	m[10] = (1 - (xx + yy)) * sz;
	m[11] = 0;
	m[12] = pos[0];
	m[13] = pos[1];
	m[14] = pos[2];
	m[15] = 1;
	return m;
}
function mat4Mul(a, b, out) {
	const m = out !== null && out !== void 0 ? out : /* @__PURE__ */ new Float64Array(16);
	const a00 = a[0], a01 = a[4], a02 = a[8], a03 = a[12];
	const a10 = a[1], a11 = a[5], a12 = a[9], a13 = a[13];
	const a20 = a[2], a21 = a[6], a22 = a[10], a23 = a[14];
	const a30 = a[3], a31 = a[7], a32 = a[11], a33 = a[15];
	for (let c = 0; c < 4; c++) {
		const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
		m[c * 4] = a00 * b0 + a01 * b1 + a02 * b2 + a03 * b3;
		m[c * 4 + 1] = a10 * b0 + a11 * b1 + a12 * b2 + a13 * b3;
		m[c * 4 + 2] = a20 * b0 + a21 * b1 + a22 * b2 + a23 * b3;
		m[c * 4 + 3] = a30 * b0 + a31 * b1 + a32 * b2 + a33 * b3;
	}
	return m;
}
function mat4Invert(m, out) {
	const inv = out !== null && out !== void 0 ? out : /* @__PURE__ */ new Float64Array(16);
	const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
	const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
	const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
	const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
	const b00 = a00 * a11 - a01 * a10;
	const b01 = a00 * a12 - a02 * a10;
	const b02 = a00 * a13 - a03 * a10;
	const b03 = a01 * a12 - a02 * a11;
	const b04 = a01 * a13 - a03 * a11;
	const b05 = a02 * a13 - a03 * a12;
	const b06 = a20 * a31 - a21 * a30;
	const b07 = a20 * a32 - a22 * a30;
	const b08 = a20 * a33 - a23 * a30;
	const b09 = a21 * a32 - a22 * a31;
	const b10 = a21 * a33 - a23 * a31;
	const b11 = a22 * a33 - a23 * a32;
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
function mat4TransformPoint(m, p) {
	const x = p[0], y = p[1], z = p[2];
	return [
		m[0] * x + m[4] * y + m[8] * z + m[12],
		m[1] * x + m[5] * y + m[9] * z + m[13],
		m[2] * x + m[6] * y + m[10] * z + m[14]
	];
}
function mat4TransformDir(m, v) {
	const x = v[0], y = v[1], z = v[2];
	return [
		m[0] * x + m[4] * y + m[8] * z,
		m[1] * x + m[5] * y + m[9] * z,
		m[2] * x + m[6] * y + m[10] * z
	];
}
const BONE_PARENT = {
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
const BONE_ORDER = [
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
const DOWN = [
	0,
	-1,
	0
];
function aimLimbQuat(origin, target) {
	const dx = target[0] - origin[0];
	const dy = target[1] - origin[1];
	const dz = target[2] - origin[2];
	const len = Math.hypot(dx, dy, dz) || 1;
	return quatFromUnitVectors(DOWN, [
		dx / len,
		dy / len,
		dz / len
	]);
}
function tailSegmentOffset(B, segIndex) {
	var _B$tail$segs;
	if (B.tail.tube) {
		const prev = B.tail.tube[segIndex - 1];
		return [
			0,
			0,
			-(prev ? prev[1] : 2.5)
		];
	}
	const prev = (_B$tail$segs = B.tail.segs) === null || _B$tail$segs === void 0 ? void 0 : _B$tail$segs[segIndex - 1];
	return [
		0,
		0,
		-(prev ? prev[2] * 1.35 : 3.5)
	];
}
function tailSegmentBend(B, segIndex) {
	var _B$tail$segs$segIndex, _B$tail$segs2;
	if (B.tail.tube) {
		var _cur$, _cur$2;
		const cur = B.tail.tube[segIndex];
		return quatFromEuler((_cur$ = cur === null || cur === void 0 ? void 0 : cur[3]) !== null && _cur$ !== void 0 ? _cur$ : 0, (_cur$2 = cur === null || cur === void 0 ? void 0 : cur[4]) !== null && _cur$2 !== void 0 ? _cur$2 : 0, 0, "XYZ");
	}
	return quatFromEuler((_B$tail$segs$segIndex = (_B$tail$segs2 = B.tail.segs) === null || _B$tail$segs2 === void 0 || (_B$tail$segs2 = _B$tail$segs2[segIndex]) === null || _B$tail$segs2 === void 0 ? void 0 : _B$tail$segs2[4]) !== null && _B$tail$segs$segIndex !== void 0 ? _B$tail$segs$segIndex : 0, 0, 0, "XYZ");
}
function resolveBodySpec(bodyOrKey) {
	var _RIG_BODIES$bodyOrKey;
	return typeof bodyOrKey === "string" ? (_RIG_BODIES$bodyOrKey = RIG_BODIES[bodyOrKey]) !== null && _RIG_BODIES$bodyOrKey !== void 0 ? _RIG_BODIES$bodyOrKey : RIG_BODIES.B : bodyOrKey;
}
/** Build a fresh rest-pose skeleton state for any built-in or mod-contributed character body. */
function createRigState(bodyOrKey, yaw = 0) {
	const B = resolveBodySpec(bodyOrKey);
	const mk = (pos, quat = quatIdentity(), scale = [
		1,
		1,
		1
	]) => ({
		pos: [
			pos[0],
			pos[1],
			pos[2]
		],
		quat: [
			quat[0],
			quat[1],
			quat[2],
			quat[3]
		],
		scale: [
			scale[0],
			scale[1],
			scale[2]
		],
		world: /* @__PURE__ */ new Float64Array(16)
	});
	const armLS = [
		B.arm.s[0],
		B.arm.s[1],
		B.arm.s[2]
	];
	const armRS = [
		-B.arm.s[0],
		B.arm.s[1],
		B.arm.s[2]
	];
	const armLPaw = [
		B.arm.paw[0],
		B.arm.paw[1],
		B.arm.paw[2]
	];
	const armRPaw = [
		-B.arm.paw[0],
		B.arm.paw[1],
		B.arm.paw[2]
	];
	const state = {
		body: B,
		bones: {
			root: mk([
				0,
				0,
				0
			], quatFromEuler(0, yaw, 0, "XYZ"), [
				RIG_MODEL_SCALE,
				RIG_MODEL_SCALE,
				RIG_MODEL_SCALE
			]),
			hips: mk([
				0,
				0,
				0
			]),
			chest: mk([
				0,
				B.chestY,
				0
			]),
			neck: mk([
				0,
				.5,
				0
			]),
			head: mk(B.head.c),
			armL: mk(armLS, aimLimbQuat(armLS, armLPaw)),
			armR: mk(armRS, aimLimbQuat(armRS, armRPaw)),
			legL: mk([
				B.hip[0],
				B.hip[1],
				B.hip[2]
			]),
			legR: mk([
				-B.hip[0],
				B.hip[1],
				B.hip[2]
			]),
			tail0: mk(B.tail.base, quatFromEuler(B.tail.pitch, B.tail.yaw, 0, "YXZ")),
			tail1: mk(tailSegmentOffset(B, 1), tailSegmentBend(B, 1)),
			tail2: mk(tailSegmentOffset(B, 2), tailSegmentBend(B, 2))
		},
		torsoScale: [
			1,
			1,
			1
		],
		bellyScale: [
			1,
			1,
			1
		],
		eyeMode: "open",
		water: -1e4,
		shadow: true,
		yaw,
		props: []
	};
	updateRigMatrices(state);
	return state;
}
/** Recompute all 12 bone world matrices in parent-before-child topological order. */
function updateRigMatrices(state) {
	const local = /* @__PURE__ */ new Float64Array(16);
	for (let i = 0; i < BONE_ORDER.length; i++) {
		const name = BONE_ORDER[i];
		const bone = state.bones[name];
		mat4Compose(bone.pos, bone.quat, bone.scale, local);
		const parentName = BONE_PARENT[name];
		if (!parentName) bone.world.set(local);
		else mat4Mul(state.bones[parentName].world, local, bone.world);
	}
}
/** Aim an arm bone (`armL` or `armR`) toward a chest-space target point, via 2-bone analytical arm reach. */
function reachArm(state, side, target, stretch = true) {
	const bone = state.bones[side];
	bone.quat = aimLimbQuat(bone.pos, target);
	if (stretch) {
		const d = Math.hypot(target[0] - bone.pos[0], target[1] - bone.pos[1], target[2] - bone.pos[2]);
		bone.scale[1] = Math.min(2.6, Math.max(.7, d / (state.body.arm.len + state.body.arm.r)));
	} else bone.scale[1] = 1;
}
/** Compute the canonical socket definitions for a given body type (auto-fitted to head/torso/arm proportions). */
function getBodySockets(bodyOrKey) {
	var _B$scarfDy;
	const B = resolveBodySpec(bodyOrKey);
	const headBottom = .5 + B.head.c[1] - B.head.r[1];
	const topExtra = B.cowlick ? .6 : B.locks ? .2 : -.35;
	const pawY = -(B.arm.len + B.arm.r * .55);
	const pawZ = B.arm.r * .5;
	return {
		headTop: {
			name: "headTop",
			bone: "head",
			localPos: [
				0,
				B.head.r[1] + topExtra,
				-.35
			],
			refBone: "head",
			refLocalPos: [
				0,
				0,
				0
			]
		},
		face: {
			name: "face",
			bone: "head",
			localPos: [
				0,
				B.eye.y,
				B.head.r[2] + .6
			],
			refBone: "head",
			refLocalPos: [
				0,
				0,
				0
			]
		},
		earL: {
			name: "earL",
			bone: "head",
			localPos: [
				B.ear.p[0] - 1.2,
				B.ear.p[1] - .3,
				B.ear.p[2] + 2
			],
			refBone: "head",
			refLocalPos: [
				0,
				0,
				0
			]
		},
		earR: {
			name: "earR",
			bone: "head",
			localPos: [
				-(B.ear.p[0] - 1.2),
				B.ear.p[1] - .3,
				B.ear.p[2] + 2
			],
			refBone: "head",
			refLocalPos: [
				0,
				0,
				0
			]
		},
		neck: {
			name: "neck",
			bone: "chest",
			localPos: [
				0,
				headBottom + ((_B$scarfDy = B.scarfDy) !== null && _B$scarfDy !== void 0 ? _B$scarfDy : .6),
				B.neckR[1] + 1.4
			],
			refBone: "chest",
			refLocalPos: [
				0,
				0,
				0
			]
		},
		back: {
			name: "back",
			bone: "chest",
			localPos: [
				0,
				B.torso.c[1] - B.chestY + .8,
				-(B.torso.r[2] + 1.5)
			],
			refBone: "hips",
			refLocalPos: B.torso.c
		},
		waist: {
			name: "waist",
			bone: "hips",
			localPos: [
				0,
				B.torso.c[1] - B.torso.r[1] * .35,
				B.torso.c[2]
			],
			refBone: "hips",
			refLocalPos: B.torso.c
		},
		handL: {
			name: "handL",
			bone: "armL",
			localPos: [
				0,
				pawY,
				pawZ
			],
			refBone: "hips",
			refLocalPos: B.torso.c
		},
		handR: {
			name: "handR",
			bone: "armR",
			localPos: [
				0,
				pawY,
				pawZ
			],
			refBone: "hips",
			refLocalPos: B.torso.c
		}
	};
}
/** Project a 3D world-space point into a 32x32 orthographic sprite cell (`elev = 13°`, `ground = 29`). */
function projectWorldPoint2D(worldPt) {
	const wx = worldPt[0];
	const wy = worldPt[1];
	const wz = worldPt[2];
	const x = 16 + wx;
	const y = 29 - (wy * RIG_COS_E - wz * RIG_SIN_E);
	const frontness = wz * RIG_COS_E + wy * RIG_SIN_E;
	return {
		x,
		y,
		depth: 100 - (wy - CAM_TARGET_Y) * RIG_SIN_E - wz * RIG_COS_E,
		frontness,
		worldY: wy
	};
}
/** Project any canonical socket of a posed `RigPoseState` to 2D sprite coordinates, depth, tilt & facing. */
function projectSocket2D(state, socketName) {
	const def = getBodySockets(state.body)[socketName];
	const boneM = state.bones[def.bone].world;
	const refM = state.bones[def.refBone].world;
	const wPos = mat4TransformPoint(boneM, def.localPos);
	const rPos = mat4TransformPoint(refM, def.refLocalPos);
	const pt = projectWorldPoint2D(wPos);
	const refPt = projectWorldPoint2D(rPos);
	const upDir = mat4TransformDir(boneM, [
		0,
		1,
		0
	]);
	const screenUpX = upDir[0];
	const screenUpY = upDir[1] * RIG_COS_E - upDir[2] * RIG_SIN_E;
	const angle = Math.atan2(screenUpX, screenUpY);
	const fwd = mat4TransformDir(boneM, [
		0,
		0,
		1
	]);
	const fx = fwd[0];
	const fz = fwd[2] * RIG_COS_E + fwd[1] * RIG_SIN_E;
	let facing;
	if (Math.abs(fz) >= Math.abs(fx) * .72) facing = fz >= 0 ? "front" : "back";
	else facing = fx >= 0 ? "sideR" : "sideL";
	const behind = socketName === "headTop" || socketName === "waist" ? false : pt.frontness < refPt.frontness - 1;
	return {
		socket: socketName,
		x: +pt.x.toFixed(2),
		y: +pt.y.toFixed(2),
		depth: +pt.depth.toFixed(2),
		behind,
		angle: +angle.toFixed(3),
		facing,
		visible: wPos[1] >= state.water
	};
}
/** Project all 9 sockets at once for a given posed rig state. */
function projectAllSockets2D(state) {
	const out = {};
	for (const s of RIG_SOCKET_NAMES) out[s] = projectSocket2D(state, s);
	return out;
}
// src/rig3d/rig-assets.ts
const RIG_PRIMITIVE_SHAPES = [
	"ellipsoid",
	"box",
	"cone",
	"capsule",
	"cylinder",
	"torus"
];
const RIG_PRIMITIVE_SHAPE_SET = new Set(RIG_PRIMITIVE_SHAPES);
const RIG_ID_RE = /^[a-z0-9][a-z0-9:_-]{1,63}$/;
const RIG_HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const HEX_COLOR_RE = RIG_HEX_COLOR_RE;
const FORBIDDEN_KEYS = /* @__PURE__ */ new Set([
	"__proto__",
	"constructor",
	"prototype"
]);
const STRIP_CTRL_RE = /[\p{Cc}\p{Cf}\p{Cs}]/gu;
const SOCKET_SET = new Set(RIG_SOCKET_NAMES);
const BONE_SET = new Set(RIG_BONE_NAMES);
const SLOT_SET = new Set(RIG_COSMETIC_SLOTS);
const EYE_SET = new Set(RIG_EYE_MODES);
const EASE_SET = new Set(RIG_EASE_MODES);
function cleanRigText(v, max) {
	if (typeof v !== "string") return "";
	return [...v.replace(STRIP_CTRL_RE, "").trim()].slice(0, max).join("");
}
const cleanStr = cleanRigText;
function hasRigForbiddenKey(v, depth = 0) {
	if (depth > 10 || v === null || typeof v !== "object") return false;
	if (Array.isArray(v)) return v.some((x) => hasRigForbiddenKey(x, depth + 1));
	for (const k of Object.keys(v)) {
		if (FORBIDDEN_KEYS.has(k)) return true;
		if (hasRigForbiddenKey(v[k], depth + 1)) return true;
	}
	return false;
}
const hasForbidden = hasRigForbiddenKey;
function cleanRigVec3(v, min, max) {
	if (!Array.isArray(v) || v.length !== 3) return null;
	const out = [
		0,
		0,
		0
	];
	for (let i = 0; i < 3; i++) {
		const n = Number(v[i]);
		if (!Number.isFinite(n) || n < min || n > max) return null;
		out[i] = +n.toFixed(4);
	}
	return out;
}
const cleanVec3 = cleanRigVec3;
function validateRigPrimitiveList(raw, maxCount) {
	if (!Array.isArray(raw) || raw.length === 0 || raw.length > maxCount) return {
		ok: false,
		code: "E_RIG_PRIM",
		message: `primitives must have 1..${maxCount} entries`
	};
	const list = [];
	for (let i = 0; i < raw.length; i++) {
		const pr = raw[i];
		if (!pr || typeof pr !== "object" || Array.isArray(pr)) return {
			ok: false,
			code: "E_RIG_PRIM",
			message: `primitive[${i}] must be an object`
		};
		const r = pr;
		if (typeof r.shape !== "string" || !RIG_PRIMITIVE_SHAPE_SET.has(r.shape)) return {
			ok: false,
			code: "E_RIG_PRIM",
			message: `primitive[${i}].shape invalid`
		};
		const pos = cleanVec3(r.pos, -32, 32);
		const size = cleanVec3(r.size, .15, 24);
		if (!pos || !size) return {
			ok: false,
			code: "E_RIG_PRIM",
			message: `primitive[${i}].pos/size out of bounds`
		};
		const rot = r.rot !== void 0 ? cleanVec3(r.rot, -Math.PI * 2, Math.PI * 2) : void 0;
		if (r.rot !== void 0 && !rot) return {
			ok: false,
			code: "E_RIG_PRIM",
			message: `primitive[${i}].rot out of bounds`
		};
		if (typeof r.color !== "string" || !HEX_COLOR_RE.test(r.color.trim())) return {
			ok: false,
			code: "E_RIG_PRIM",
			message: `primitive[${i}].color must be #rrggbb`
		};
		const shade = r.shade === "flat" ? "flat" : "ramp";
		const outline = r.outline !== false;
		const group = Number.isInteger(r.group) && r.group >= 1 && r.group <= 250 ? r.group : void 0;
		list.push({
			shape: r.shape,
			pos,
			size,
			...rot ? { rot } : {},
			color: r.color.trim().toLowerCase(),
			shade,
			outline,
			...group !== void 0 ? { group } : {}
		});
	}
	return {
		ok: true,
		list
	};
}
const validatePrimitiveList = validateRigPrimitiveList;
function validatePixelGrid(rows, w, h, paletteKeys) {
	if (!Array.isArray(rows) || rows.length !== h) return null;
	const out = [];
	for (let y = 0; y < h; y++) {
		const row = rows[y];
		if (typeof row !== "string" || row.length !== w) return null;
		for (let x = 0; x < w; x++) {
			const ch = row[x];
			if (ch !== "." && ch !== " " && !paletteKeys.has(ch)) return null;
		}
		out.push(row);
	}
	return out;
}
function validateRigPixelSprite(raw, maxSize) {
	var _px$anchorX, _px$anchorY;
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: "pixels must be an object"
	};
	const px = raw;
	const width = Number(px.width), height = Number(px.height);
	if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > maxSize || height > maxSize) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: `pixels width/height must be 1..${maxSize}`
	};
	const anchorX = Number((_px$anchorX = px.anchorX) !== null && _px$anchorX !== void 0 ? _px$anchorX : width * .5);
	const anchorY = Number((_px$anchorY = px.anchorY) !== null && _px$anchorY !== void 0 ? _px$anchorY : height * .5);
	if (!Number.isFinite(anchorX) || !Number.isFinite(anchorY) || anchorX < -16 || anchorX > width + 16 || anchorY < -16 || anchorY > height + 16) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: "pixels anchor out of range"
	};
	if (!px.palette || typeof px.palette !== "object" || Array.isArray(px.palette)) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: "pixels.palette must be an object"
	};
	const palEntries = Object.entries(px.palette);
	if (palEntries.length === 0 || palEntries.length > 32) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: "pixels.palette must have 1..32 colors"
	};
	const palette = {};
	const pKeys = /* @__PURE__ */ new Set();
	for (const [k, v] of palEntries) {
		if (k.length !== 1 || k === "." || k === " " || typeof v !== "string" || !HEX_COLOR_RE.test(v.trim())) return {
			ok: false,
			code: "E_RIG_PIXELS",
			message: `invalid palette color entry: ${k}`
		};
		palette[k] = v.trim().toLowerCase();
		pKeys.add(k);
	}
	const front = validatePixelGrid(px.front, width, height, pKeys);
	if (!front) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: "invalid pixels.front grid"
	};
	const side = px.side !== void 0 ? validatePixelGrid(px.side, width, height, pKeys) : void 0;
	const back = px.back !== void 0 ? validatePixelGrid(px.back, width, height, pKeys) : void 0;
	if (px.side !== void 0 && !side || px.back !== void 0 && !back) return {
		ok: false,
		code: "E_RIG_PIXELS",
		message: "invalid pixels.side or pixels.back grid"
	};
	return {
		ok: true,
		pixels: {
			width,
			height,
			anchorX: +anchorX.toFixed(2),
			anchorY: +anchorY.toFixed(2),
			palette,
			front,
			...side ? { side } : {},
			...back ? { back } : {}
		}
	};
}
function validateRigCosmetic(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw) || hasForbidden(raw)) return {
		ok: false,
		code: "E_RIG_COSMETIC",
		message: "cosmetic must be a safe JSON object"
	};
	const r = raw;
	const id = cleanStr(r.id, 64);
	if (!RIG_ID_RE.test(id)) return {
		ok: false,
		code: "E_RIG_COSMETIC",
		message: "invalid cosmetic id"
	};
	const name = cleanStr(r.name, RIG_LIMITS.maxClipNameLen) || id;
	if (typeof r.socket !== "string" || !SOCKET_SET.has(r.socket)) return {
		ok: false,
		code: "E_RIG_COSMETIC",
		message: `invalid cosmetic socket: ${String(r.socket)}`
	};
	const slot = typeof r.slot === "string" && SLOT_SET.has(r.slot) ? r.slot : "other";
	const offset = r.offset !== void 0 ? cleanVec3(r.offset, -16, 16) : void 0;
	const rot = r.rot !== void 0 ? cleanVec3(r.rot, -Math.PI * 2, Math.PI * 2) : void 0;
	if (r.offset !== void 0 && !offset || r.rot !== void 0 && !rot) return {
		ok: false,
		code: "E_RIG_COSMETIC",
		message: "cosmetic offset/rot out of bounds"
	};
	const scaleRaw = r.scale === void 0 ? 1 : Number(r.scale);
	if (!Number.isFinite(scaleRaw) || scaleRaw < .25 || scaleRaw > 2.5) return {
		ok: false,
		code: "E_RIG_COSMETIC",
		message: "cosmetic scale must be 0.25..2.5"
	};
	let primitives;
	if (r.primitives !== void 0) {
		const pv = validatePrimitiveList(r.primitives, RIG_LIMITS.maxCosmeticPrimitives);
		if (!pv.ok) return pv;
		primitives = pv.list;
	}
	let pixels;
	if (r.pixels !== void 0) {
		const pv = validateRigPixelSprite(r.pixels, RIG_LIMITS.maxCosmeticPixelSize);
		if (!pv.ok) return pv;
		pixels = pv.pixels;
	}
	if (!primitives && !pixels) return {
		ok: false,
		code: "E_RIG_COSMETIC",
		message: "cosmetic must define primitives or pixels"
	};
	return {
		ok: true,
		cosmetic: {
			id,
			name,
			socket: r.socket,
			slot,
			...offset ? { offset } : {},
			...rot ? { rot } : {},
			...scaleRaw !== 1 ? { scale: +scaleRaw.toFixed(3) } : {},
			...primitives ? { primitives } : {},
			...pixels ? { pixels } : {}
		}
	};
}
function validateRigClip(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw) || hasForbidden(raw)) return {
		ok: false,
		code: "E_RIG_CLIP",
		message: "clip must be a safe JSON object"
	};
	const r = raw;
	const id = cleanStr(r.id, 64);
	if (!RIG_ID_RE.test(id)) return {
		ok: false,
		code: "E_RIG_CLIP",
		message: "invalid clip id"
	};
	const name = cleanStr(r.name, RIG_LIMITS.maxClipNameLen) || id;
	const durationMs = Math.round(Number(r.durationMs));
	if (!Number.isFinite(durationMs) || durationMs < RIG_LIMITS.minClipDurationMs || durationMs > RIG_LIMITS.maxClipDurationMs) return {
		ok: false,
		code: "E_RIG_CLIP",
		message: `durationMs must be ${RIG_LIMITS.minClipDurationMs}..${RIG_LIMITS.maxClipDurationMs}`
	};
	const fpsRaw = r.fps === void 0 ? 6 : Math.round(Number(r.fps));
	if (!Number.isFinite(fpsRaw) || fpsRaw < RIG_LIMITS.minClipFps || fpsRaw > RIG_LIMITS.maxClipFps) return {
		ok: false,
		code: "E_RIG_CLIP",
		message: `fps must be ${RIG_LIMITS.minClipFps}..${RIG_LIMITS.maxClipFps}`
	};
	const dirsRaw = r.dirs === void 0 ? 4 : Number(r.dirs);
	if (dirsRaw !== 1 && dirsRaw !== 4 && dirsRaw !== 8 && dirsRaw !== 16) return {
		ok: false,
		code: "E_RIG_CLIP",
		message: "dirs must be 1, 4, 8, or 16"
	};
	const loop = r.loop !== false;
	const icon = r.icon !== void 0 ? cleanStr(r.icon, 16) : void 0;
	if (!Array.isArray(r.keyframes) || r.keyframes.length === 0 || r.keyframes.length > RIG_LIMITS.maxClipKeyframes) return {
		ok: false,
		code: "E_RIG_CLIP",
		message: `keyframes must have 1..${RIG_LIMITS.maxClipKeyframes} entries`
	};
	const keyframes = [];
	for (let i = 0; i < r.keyframes.length; i++) {
		const kf = r.keyframes[i];
		if (!kf || typeof kf !== "object" || Array.isArray(kf)) return {
			ok: false,
			code: "E_RIG_CLIP",
			message: `keyframe[${i}] must be an object`
		};
		const kr = kf;
		const at = Number(kr.at);
		if (!Number.isFinite(at) || at < 0 || at > 1) return {
			ok: false,
			code: "E_RIG_CLIP",
			message: `keyframe[${i}].at must be in [0, 1]`
		};
		const ease = typeof kr.ease === "string" && EASE_SET.has(kr.ease) ? kr.ease : void 0;
		let bones;
		if (kr.bones !== void 0) {
			if (!kr.bones || typeof kr.bones !== "object" || Array.isArray(kr.bones)) return {
				ok: false,
				code: "E_RIG_CLIP",
				message: `keyframe[${i}].bones must be an object`
			};
			bones = {};
			for (const [bName, ov] of Object.entries(kr.bones)) {
				if (!BONE_SET.has(bName) || !ov || typeof ov !== "object" || Array.isArray(ov)) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `invalid bone override: ${bName}`
				};
				const or = ov;
				const pos = or.pos !== void 0 ? cleanVec3(or.pos, -16, 16) : void 0;
				const rot = or.rot !== void 0 ? cleanVec3(or.rot, -Math.PI * 2, Math.PI * 2) : void 0;
				const scale = or.scale !== void 0 ? cleanVec3(or.scale, .3, 2.5) : void 0;
				if (or.pos !== void 0 && !pos || or.rot !== void 0 && !rot || or.scale !== void 0 && !scale) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `bone ${bName} transform out of range`
				};
				bones[bName] = {
					...pos ? { pos } : {},
					...rot ? { rot } : {},
					...scale ? { scale } : {}
				};
			}
		}
		let reach;
		if (kr.reach !== void 0) {
			if (!kr.reach || typeof kr.reach !== "object" || Array.isArray(kr.reach)) return {
				ok: false,
				code: "E_RIG_CLIP",
				message: `keyframe[${i}].reach must be an object`
			};
			reach = {};
			for (const side of ["armL", "armR"]) {
				const rr = kr.reach[side];
				if (rr === void 0) continue;
				if (!rr || typeof rr !== "object" || Array.isArray(rr)) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `invalid reach.${side}`
				};
				const target = cleanVec3(rr.target, -24, 24);
				if (!target) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `reach.${side}.target out of range`
				};
				reach[side] = {
					target,
					...rr.stretch === false ? { stretch: false } : {}
				};
			}
		}
		const eyes = typeof kr.eyes === "string" && EYE_SET.has(kr.eyes) ? kr.eyes : void 0;
		const water = kr.water === null ? null : kr.water !== void 0 ? Number(kr.water) : void 0;
		if (typeof water === "number" && (!Number.isFinite(water) || water < -20 || water > 32)) return {
			ok: false,
			code: "E_RIG_CLIP",
			message: `keyframe[${i}].water out of range`
		};
		let props;
		if (kr.props !== void 0) {
			if (!Array.isArray(kr.props) || kr.props.length > RIG_LIMITS.maxClipProps) return {
				ok: false,
				code: "E_RIG_CLIP",
				message: `keyframe[${i}].props exceeds max ${RIG_LIMITS.maxClipProps}`
			};
			props = [];
			for (let j = 0; j < kr.props.length; j++) {
				const pObj = kr.props[j];
				if (!pObj || typeof pObj !== "object" || Array.isArray(pObj) || typeof pObj.socket !== "string" || !SOCKET_SET.has(pObj.socket)) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `keyframe[${i}].props[${j}] invalid socket`
				};
				const pv = validatePrimitiveList(pObj.primitives, RIG_LIMITS.maxCosmeticPrimitives);
				if (!pv.ok) return pv;
				const offset = pObj.offset !== void 0 ? cleanVec3(pObj.offset, -16, 16) : void 0;
				const rot = pObj.rot !== void 0 ? cleanVec3(pObj.rot, -Math.PI * 2, Math.PI * 2) : void 0;
				if (pObj.offset !== void 0 && !offset || pObj.rot !== void 0 && !rot) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `keyframe[${i}].props[${j}] offset/rot out of range`
				};
				const scale = pObj.scale === void 0 ? 1 : Number(pObj.scale);
				if (!Number.isFinite(scale) || scale < .25 || scale > 2.5) return {
					ok: false,
					code: "E_RIG_CLIP",
					message: `keyframe[${i}].props[${j}].scale out of range`
				};
				props.push({
					socket: pObj.socket,
					...offset ? { offset } : {},
					...rot ? { rot } : {},
					...scale !== 1 ? { scale: +scale.toFixed(3) } : {},
					primitives: pv.list
				});
			}
		}
		keyframes.push({
			at: +at.toFixed(4),
			...ease ? { ease } : {},
			...bones ? { bones } : {},
			...reach ? { reach } : {},
			...eyes ? { eyes } : {},
			...water !== void 0 ? { water } : {},
			...props ? { props } : {}
		});
	}
	keyframes.sort((a, b) => a.at - b.at);
	return {
		ok: true,
		clip: {
			id,
			name,
			durationMs,
			fps: fpsRaw,
			dirs: dirsRaw,
			loop,
			...icon ? { icon } : {},
			keyframes
		}
	};
}
function applyEase(u, ease) {
	const c = Math.max(0, Math.min(1, u));
	if (ease === "step") return 0;
	if (ease === "easeOut") return 1 - (1 - c) * (1 - c);
	if (ease === "easeInOut") return c < .5 ? 2 * c * c : 1 - 2 * (1 - c) * (1 - c);
	return c;
}
function lerpVec3(a, b, t) {
	return [
		a[0] + (b[0] - a[0]) * t,
		a[1] + (b[1] - a[1]) * t,
		a[2] + (b[2] - a[2]) * t
	];
}
/** Evaluate a declarative `RigClip` at normalized time `tNorm ∈ [0, 1]` and direction `dir16`. */
function evaluateRigClip(bodyOrKey, clip, tNorm, dir16 = 0) {
	var _k0$ease, _ref, _ref2;
	const state = createRigState(bodyOrKey, clip.dirs === 1 ? 0 : (dir16 & 15) / 16 * Math.PI * 2);
	const kfs = clip.keyframes;
	if (!kfs.length) return state;
	const t = clip.loop ? (tNorm % 1 + 1) % 1 : Math.max(0, Math.min(1, tNorm));
	let k0 = kfs[0];
	let k1 = kfs[kfs.length - 1];
	let span = 0;
	if (kfs.length === 1) k0 = k1 = kfs[0];
	else if (t < kfs[0].at) {
		if (clip.loop && (kfs[0].at > 0 || kfs[kfs.length - 1].at < 1)) {
			k0 = kfs[kfs.length - 1];
			k1 = kfs[0];
			const total = 1 - k0.at + k1.at;
			span = total > 1e-6 ? (1 - k0.at + t) / total : 0;
		} else k0 = k1 = kfs[0];
	} else if (t >= kfs[kfs.length - 1].at) {
		if (clip.loop && (kfs[0].at > 0 || kfs[kfs.length - 1].at < 1)) {
			k0 = kfs[kfs.length - 1];
			k1 = kfs[0];
			const total = 1 - k0.at + k1.at;
			span = total > 1e-6 ? (t - k0.at) / total : 0;
		} else k0 = k1 = kfs[kfs.length - 1];
	} else for (let i = 0; i < kfs.length - 1; i++) if (t >= kfs[i].at && t <= kfs[i + 1].at) {
		k0 = kfs[i];
		k1 = kfs[i + 1];
		const d = k1.at - k0.at;
		span = d > 1e-6 ? (t - k0.at) / d : 0;
		break;
	}
	const u = applyEase(span, (_k0$ease = k0.ease) !== null && _k0$ease !== void 0 ? _k0$ease : "easeInOut");
	for (let i = 0; i < RIG_BONE_NAMES.length; i++) {
		var _k0$bones, _k1$bones;
		const bName = RIG_BONE_NAMES[i];
		const o0 = (_k0$bones = k0.bones) === null || _k0$bones === void 0 ? void 0 : _k0$bones[bName];
		const o1 = (_k1$bones = k1.bones) === null || _k1$bones === void 0 ? void 0 : _k1$bones[bName];
		if (!o0 && !o1) continue;
		const bone = state.bones[bName];
		if ((o0 === null || o0 === void 0 ? void 0 : o0.pos) || (o1 === null || o1 === void 0 ? void 0 : o1.pos)) {
			var _o0$pos, _o1$pos;
			const dp = lerpVec3((_o0$pos = o0 === null || o0 === void 0 ? void 0 : o0.pos) !== null && _o0$pos !== void 0 ? _o0$pos : [
				0,
				0,
				0
			], (_o1$pos = o1 === null || o1 === void 0 ? void 0 : o1.pos) !== null && _o1$pos !== void 0 ? _o1$pos : [
				0,
				0,
				0
			], u);
			bone.pos[0] += dp[0];
			bone.pos[1] += dp[1];
			bone.pos[2] += dp[2];
		}
		if ((o0 === null || o0 === void 0 ? void 0 : o0.rot) || (o1 === null || o1 === void 0 ? void 0 : o1.rot)) {
			var _o0$rot, _o1$rot;
			const dr = lerpVec3((_o0$rot = o0 === null || o0 === void 0 ? void 0 : o0.rot) !== null && _o0$rot !== void 0 ? _o0$rot : [
				0,
				0,
				0
			], (_o1$rot = o1 === null || o1 === void 0 ? void 0 : o1.rot) !== null && _o1$rot !== void 0 ? _o1$rot : [
				0,
				0,
				0
			], u);
			bone.quat = quatMul(bone.quat, quatFromEuler(dr[0], dr[1], dr[2], "XYZ"));
		}
		if ((o0 === null || o0 === void 0 ? void 0 : o0.scale) || (o1 === null || o1 === void 0 ? void 0 : o1.scale)) {
			var _o0$scale, _o1$scale;
			const ds = lerpVec3((_o0$scale = o0 === null || o0 === void 0 ? void 0 : o0.scale) !== null && _o0$scale !== void 0 ? _o0$scale : [
				1,
				1,
				1
			], (_o1$scale = o1 === null || o1 === void 0 ? void 0 : o1.scale) !== null && _o1$scale !== void 0 ? _o1$scale : [
				1,
				1,
				1
			], u);
			bone.scale[0] *= ds[0];
			bone.scale[1] *= ds[1];
			bone.scale[2] *= ds[2];
		}
	}
	const B = state.body;
	for (const side of ["armL", "armR"]) {
		var _k0$reach, _k1$reach, _r0$target, _r1$target, _r0$stretch;
		const r0 = (_k0$reach = k0.reach) === null || _k0$reach === void 0 ? void 0 : _k0$reach[side];
		const r1 = (_k1$reach = k1.reach) === null || _k1$reach === void 0 ? void 0 : _k1$reach[side];
		if (!r0 && !r1) continue;
		const restPaw = [
			(side === "armL" ? 1 : -1) * B.arm.paw[0],
			B.arm.paw[1],
			B.arm.paw[2]
		];
		reachArm(state, side, lerpVec3((_r0$target = r0 === null || r0 === void 0 ? void 0 : r0.target) !== null && _r0$target !== void 0 ? _r0$target : restPaw, (_r1$target = r1 === null || r1 === void 0 ? void 0 : r1.target) !== null && _r1$target !== void 0 ? _r1$target : restPaw, u), ((_r0$stretch = r0 === null || r0 === void 0 ? void 0 : r0.stretch) !== null && _r0$stretch !== void 0 ? _r0$stretch : r1 === null || r1 === void 0 ? void 0 : r1.stretch) !== false);
	}
	state.eyeMode = (_ref = u >= .5 && k1.eyes ? k1.eyes : k0.eyes) !== null && _ref !== void 0 ? _ref : "open";
	const w = u >= .5 && k1.water !== void 0 ? k1.water : k0.water;
	if (typeof w === "number") {
		state.water = w;
		state.shadow = false;
	}
	state.props = (_ref2 = u >= .5 && k1.props ? k1.props : k0.props) !== null && _ref2 !== void 0 ? _ref2 : [];
	updateRigMatrices(state);
	return state;
}
/** Compute the discrete frame count for compiling a `RigClip` into a sprite strip. */
function rigClipFrameCount(clip) {
	return Math.max(2, Math.min(24, Math.round(clip.durationMs / 1e3 * clip.fps)));
}
// src/rig3d/rig-custom.ts
const RIG_DECOR_GROUPS = [
	"office",
	"pet",
	"nature",
	"decor",
	"game"
];
const RIG_BODY_CATEGORIES = ["animal", "character"];
const BODY_KEY_SET = new Set(RIG_BODY_KEYS);
const EYE_STYLE_SET = new Set(RIG_BODY_EYE_STYLES);
const TAIL_STYLE_SET = new Set(RIG_BODY_TAIL_STYLES);
const ATTACH_BONE_SET = new Set(RIG_BODY_ATTACH_BONES);
const DECOR_GROUP_SET = new Set(RIG_DECOR_GROUPS);
const LIGHT_TONES = /* @__PURE__ */ new Set([
	"warm",
	"cream",
	"aqua",
	"arcadeCyan",
	"arcadePink",
	"beacon",
	"ktv"
]);
const COLOR_KEYS = [
	"head",
	"torso",
	"belly",
	"muzzle",
	"mask",
	"nose",
	"blush",
	"ear",
	"earIn",
	"eye",
	"tail",
	"tailTip",
	"feet",
	"arm"
];
function cleanHex(v) {
	if (typeof v !== "string") return null;
	const s = v.trim();
	return RIG_HEX_COLOR_RE.test(s) ? s.toLowerCase() : null;
}
function cleanNum(v, min, max) {
	const n = Number(v);
	if (!Number.isFinite(n) || n < min || n > max) return null;
	return +n.toFixed(4);
}
/** Strictly validate a Data Pack or Mod playable character spec (`RigCustomBodySpec`). */
function validateRigCustomBody(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw) || hasRigForbiddenKey(raw)) return {
		ok: false,
		code: "E_RIG_BODY",
		message: "body must be a safe JSON object"
	};
	const r = raw;
	const id = cleanRigText(r.id, 64);
	if (!RIG_ID_RE.test(id)) return {
		ok: false,
		code: "E_RIG_BODY",
		message: "invalid custom body id"
	};
	const name = cleanRigText(r.name, RIG_LIMITS.maxClipNameLen) || id;
	const baseRaw = r.base === void 0 ? "K" : String(r.base);
	if (!BODY_KEY_SET.has(baseRaw)) return {
		ok: false,
		code: "E_RIG_BODY",
		message: `invalid base body key: ${baseRaw}`
	};
	const base = baseRaw;
	const category = r.category === "character" ? "character" : "animal";
	let head;
	if (r.head !== void 0) {
		if (!r.head || typeof r.head !== "object" || Array.isArray(r.head)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "head must be an object"
		};
		const hr = r.head;
		const c = hr.c !== void 0 ? cleanRigVec3(hr.c, -12, 16) : void 0;
		const rad = hr.r !== void 0 ? cleanRigVec3(hr.r, 3, 14) : void 0;
		const sq = hr.sq !== void 0 ? cleanNum(hr.sq, 2, 4.5) : void 0;
		if (hr.c !== void 0 && !c || hr.r !== void 0 && !rad || hr.sq !== void 0 && sq === null) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "head bounds out of range"
		};
		head = {
			...c ? { c } : {},
			...rad ? { r: rad } : {},
			...sq != null ? { sq } : {}
		};
	}
	let torso;
	if (r.torso !== void 0) {
		if (!r.torso || typeof r.torso !== "object" || Array.isArray(r.torso)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "torso must be an object"
		};
		const tr = r.torso;
		const c = tr.c !== void 0 ? cleanRigVec3(tr.c, -12, 16) : void 0;
		const rad = tr.r !== void 0 ? cleanRigVec3(tr.r, 3, 13) : void 0;
		const sq = tr.sq !== void 0 ? cleanNum(tr.sq, 2, 4.5) : void 0;
		if (tr.c !== void 0 && !c || tr.r !== void 0 && !rad || tr.sq !== void 0 && sq === null) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "torso bounds out of range"
		};
		torso = {
			...c ? { c } : {},
			...rad ? { r: rad } : {},
			...sq != null ? { sq } : {}
		};
	}
	let belly;
	if (r.belly !== void 0) {
		if (!r.belly || typeof r.belly !== "object" || Array.isArray(r.belly)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "belly must be an object"
		};
		const br = r.belly;
		const c = br.c !== void 0 ? cleanRigVec3(br.c, -12, 16) : void 0;
		const rad = br.r !== void 0 ? cleanRigVec3(br.r, 1.5, 11) : void 0;
		if (br.c !== void 0 && !c || br.r !== void 0 && !rad) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "belly bounds out of range"
		};
		belly = {
			...c ? { c } : {},
			...rad ? { r: rad } : {}
		};
	}
	let muzzle;
	if (r.muzzle !== void 0) {
		if (!r.muzzle || typeof r.muzzle !== "object" || Array.isArray(r.muzzle)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "muzzle must be an object"
		};
		const mr = r.muzzle;
		const c = mr.c !== void 0 ? cleanRigVec3(mr.c, -12, 14) : void 0;
		const rad = mr.r !== void 0 ? cleanRigVec3(mr.r, .5, 9) : void 0;
		if (mr.c !== void 0 && !c || mr.r !== void 0 && !rad) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "muzzle bounds out of range"
		};
		muzzle = {
			...c ? { c } : {},
			...rad ? { r: rad } : {}
		};
	}
	let mask;
	if (r.mask === null) mask = null;
	else if (r.mask !== void 0) {
		if (!r.mask || typeof r.mask !== "object" || Array.isArray(r.mask)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "mask must be an object or null"
		};
		const mr = r.mask;
		const c = cleanRigVec3(mr.c, -12, 14);
		const rad = cleanRigVec3(mr.r, 1, 13);
		if (!c || !rad) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "mask bounds out of range"
		};
		mask = {
			c,
			r: rad
		};
	}
	let nose;
	if (r.nose === null) nose = null;
	else if (r.nose !== void 0) {
		const n = cleanRigVec3(r.nose, -12, 14);
		if (!n) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "nose out of range"
		};
		nose = n;
	}
	let ear;
	if (r.ear !== void 0) {
		if (!r.ear || typeof r.ear !== "object" || Array.isArray(r.ear)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "ear must be an object"
		};
		const er = r.ear;
		const p = er.p !== void 0 ? cleanRigVec3(er.p, -14, 16) : void 0;
		const rad = er.r !== void 0 ? cleanRigVec3(er.r, .5, 10) : void 0;
		const tilt = er.tilt !== void 0 ? cleanNum(er.tilt, -1.6, 1.6) : void 0;
		if (er.p !== void 0 && !p || er.r !== void 0 && !rad || er.tilt !== void 0 && tilt === null) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "ear bounds out of range"
		};
		ear = {
			...p ? { p } : {},
			...rad ? { r: rad } : {},
			...typeof er.cone === "boolean" ? { cone: er.cone } : {},
			...tilt != null ? { tilt } : {},
			...er.hidden === true ? { hidden: true } : {}
		};
	}
	let eye;
	if (r.eye !== void 0) {
		if (!r.eye || typeof r.eye !== "object" || Array.isArray(r.eye)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "eye must be an object"
		};
		const er = r.eye;
		const x = er.x !== void 0 ? cleanNum(er.x, 1, 9) : void 0;
		const y = er.y !== void 0 ? cleanNum(er.y, -4, 6) : void 0;
		const rad = er.r !== void 0 ? cleanRigVec3(er.r, .4, 4.5) : void 0;
		if (er.x !== void 0 && x === null || er.y !== void 0 && y === null || er.r !== void 0 && !rad) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "eye bounds out of range"
		};
		let style;
		if (er.style !== void 0) {
			if (typeof er.style !== "string" || !EYE_STYLE_SET.has(er.style)) return {
				ok: false,
				code: "E_RIG_BODY",
				message: `invalid eye.style: ${String(er.style)}`
			};
			style = er.style;
		}
		eye = {
			...x != null ? { x } : {},
			...y != null ? { y } : {},
			...rad ? { r: rad } : {},
			...style ? { style } : {}
		};
	}
	let blush;
	if (r.blush !== void 0) {
		if (!r.blush || typeof r.blush !== "object" || Array.isArray(r.blush)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "blush must be an object"
		};
		const br = r.blush;
		const x = br.x !== void 0 ? cleanNum(br.x, 1, 10) : void 0;
		const y = br.y !== void 0 ? cleanNum(br.y, -6, 4) : void 0;
		if (br.x !== void 0 && x === null || br.y !== void 0 && y === null) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "blush bounds out of range"
		};
		blush = {
			...x != null ? { x } : {},
			...y != null ? { y } : {},
			...br.hidden === true ? { hidden: true } : {}
		};
	}
	let tail;
	if (r.tail !== void 0) {
		if (!r.tail || typeof r.tail !== "object" || Array.isArray(r.tail)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "tail must be an object"
		};
		const tr = r.tail;
		let style;
		if (tr.style !== void 0) {
			if (typeof tr.style !== "string" || !TAIL_STYLE_SET.has(tr.style)) return {
				ok: false,
				code: "E_RIG_BODY",
				message: `invalid tail.style: ${String(tr.style)}`
			};
			style = tr.style;
		}
		tail = {
			...tr.hidden === true ? { hidden: true } : {},
			...style ? { style } : {}
		};
	}
	let colors;
	if (r.colors !== void 0) {
		if (!r.colors || typeof r.colors !== "object" || Array.isArray(r.colors)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "colors must be an object"
		};
		const cr = r.colors;
		const out = {};
		for (const k of COLOR_KEYS) {
			if (cr[k] === void 0) continue;
			const hx = cleanHex(cr[k]);
			if (!hx) return {
				ok: false,
				code: "E_RIG_BODY",
				message: `colors.${k} must be #rrggbb`
			};
			out[k] = hx;
		}
		if (Object.keys(out).length) colors = out;
	}
	let defaultColors;
	if (r.defaultColors !== void 0) {
		if (!r.defaultColors || typeof r.defaultColors !== "object" || Array.isArray(r.defaultColors)) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "defaultColors must be an object"
		};
		const dc = r.defaultColors;
		const fur = dc.fur !== void 0 ? cleanHex(dc.fur) : void 0;
		const bellyC = dc.belly !== void 0 ? cleanHex(dc.belly) : void 0;
		let scarf;
		if (dc.scarf === null) scarf = null;
		else if (dc.scarf !== void 0) {
			const sh = cleanHex(dc.scarf);
			if (!sh) return {
				ok: false,
				code: "E_RIG_BODY",
				message: "defaultColors.scarf must be #rrggbb or null"
			};
			scarf = sh;
		}
		if (dc.fur !== void 0 && !fur || dc.belly !== void 0 && !bellyC) return {
			ok: false,
			code: "E_RIG_BODY",
			message: "defaultColors hex invalid"
		};
		defaultColors = {
			...fur ? { fur } : {},
			...bellyC ? { belly: bellyC } : {},
			...scarf !== void 0 ? { scarf } : {}
		};
	}
	let extras;
	if (r.extras !== void 0) {
		if (!Array.isArray(r.extras) || r.extras.length > RIG_LIMITS.maxCustomBodyExtras) return {
			ok: false,
			code: "E_RIG_BODY",
			message: `extras must have at most ${RIG_LIMITS.maxCustomBodyExtras} entries`
		};
		let totalPrims = 0;
		extras = [];
		for (let i = 0; i < r.extras.length; i++) {
			const item = r.extras[i];
			if (!item || typeof item !== "object" || Array.isArray(item)) return {
				ok: false,
				code: "E_RIG_BODY",
				message: `extras[${i}] must be an object`
			};
			const ir = item;
			if (typeof ir.bone !== "string" || !ATTACH_BONE_SET.has(ir.bone)) return {
				ok: false,
				code: "E_RIG_BODY",
				message: `extras[${i}].bone invalid`
			};
			const pv = validateRigPrimitiveList(ir.primitives, RIG_LIMITS.maxCustomBodyPrimitives);
			if (!pv.ok) return pv;
			totalPrims += pv.list.length;
			if (totalPrims > RIG_LIMITS.maxCustomBodyPrimitives) return {
				ok: false,
				code: "E_RIG_BODY",
				message: `total extra primitives exceeds ${RIG_LIMITS.maxCustomBodyPrimitives}`
			};
			extras.push({
				bone: ir.bone,
				primitives: pv.list
			});
		}
	}
	return {
		ok: true,
		body: {
			id,
			name,
			base,
			category,
			...head ? { head } : {},
			...torso ? { torso } : {},
			...belly ? { belly } : {},
			...muzzle ? { muzzle } : {},
			...mask !== void 0 ? { mask } : {},
			...nose !== void 0 ? { nose } : {},
			...ear ? { ear } : {},
			...eye ? { eye } : {},
			...blush ? { blush } : {},
			...tail ? { tail } : {},
			...colors ? { colors } : {},
			...defaultColors ? { defaultColors } : {},
			...(extras === null || extras === void 0 ? void 0 : extras.length) ? { extras } : {}
		}
	};
}
const M_FUR = 1;
const M_CREAM = 2;
function buildTailPreset(style, baseTail) {
	if (style === "otter") return {
		base: [
			1.8,
			3,
			-5
		],
		yaw: 1.05,
		pitch: .1,
		segs: [
			[
				2.5,
				1.7,
				3,
				M_FUR
			],
			[
				3,
				1.1,
				3,
				M_FUR
			],
			[
				2.6,
				.9,
				2.2,
				M_FUR
			]
		]
	};
	if (style === "cat") return {
		base: [
			-1.8,
			4.3,
			-5.2
		],
		yaw: 1.25,
		pitch: .45,
		tube: [
			[
				1.65,
				3,
				M_FUR
			],
			[
				1.6,
				2.4,
				M_FUR,
				.12,
				-.1
			],
			[
				1.55,
				2.2,
				M_FUR,
				.25,
				-.1
			]
		]
	};
	if (style === "fluffy") return {
		base: [
			0,
			4,
			-5.8
		],
		yaw: .55,
		pitch: .42,
		segs: [
			[
				3,
				2.8,
				3.3,
				M_FUR
			],
			[
				3.6,
				3.4,
				3.6,
				M_FUR,
				.22
			],
			[
				2.8,
				2.7,
				3,
				M_CREAM,
				.18
			]
		]
	};
	if (style === "curled") return {
		base: [
			0,
			4.6,
			-5.4
		],
		yaw: .25,
		pitch: .95,
		segs: [
			[
				2.4,
				2.3,
				2.6,
				M_FUR
			],
			[
				2.5,
				2.4,
				2.6,
				M_FUR,
				.72
			],
			[
				2.1,
				2,
				2.2,
				M_CREAM,
				.85
			]
		]
	};
	if (style === "stub") return {
		base: [
			0,
			3.8,
			-5.8
		],
		yaw: 0,
		pitch: .15,
		segs: [[
			2.1,
			1.8,
			2,
			M_FUR
		]]
	};
	return baseTail;
}
/** Compile a validated `RigCustomBodySpec` into a full `RigBodySpec` runnable by `createRigState` / `renderRigPose`. */
function compileCustomBodySpec(spec) {
	var _RIG_BODIES$spec$base, _spec$tail, _spec$mask, _spec$head$c, _spec$head, _spec$head$r, _spec$head2, _spec$head3, _spec$torso$c, _spec$torso, _spec$torso$r, _spec$torso2, _spec$torso3, _spec$belly$c, _spec$belly, _spec$belly$r, _spec$belly2, _spec$muzzle$c, _spec$muzzle, _spec$muzzle$r, _spec$muzzle2, _spec$nose, _spec$ear$p, _spec$ear, _spec$ear$r, _spec$ear2, _spec$ear3, _spec$ear4, _spec$ear5, _spec$eye$x, _spec$eye, _spec$eye$y, _spec$eye2, _spec$eye$r, _spec$eye3, _spec$blush$x, _spec$blush, _spec$blush$y, _spec$blush2, _spec$blush3, _spec$tail2, _spec$eye4, _spec$extras;
	const src = (_RIG_BODIES$spec$base = RIG_BODIES[spec.base]) !== null && _RIG_BODIES$spec$base !== void 0 ? _RIG_BODIES$spec$base : RIG_BODIES.K;
	const { mats: _m, locks: _l, oneGroup: _og, cowlick: _cw, tufts: _tf, mask: _mk, ...cleanSrc } = src;
	const tailBase = ((_spec$tail = spec.tail) === null || _spec$tail === void 0 ? void 0 : _spec$tail.style) ? buildTailPreset(spec.tail.style, src.tail) : src.tail;
	const nextMask = spec.mask === null ? void 0 : (_spec$mask = spec.mask) !== null && _spec$mask !== void 0 ? _spec$mask : src.mask;
	return {
		...cleanSrc,
		customId: spec.id,
		customName: spec.name,
		head: {
			c: (_spec$head$c = (_spec$head = spec.head) === null || _spec$head === void 0 ? void 0 : _spec$head.c) !== null && _spec$head$c !== void 0 ? _spec$head$c : src.head.c,
			r: (_spec$head$r = (_spec$head2 = spec.head) === null || _spec$head2 === void 0 ? void 0 : _spec$head2.r) !== null && _spec$head$r !== void 0 ? _spec$head$r : src.head.r,
			...((_spec$head3 = spec.head) === null || _spec$head3 === void 0 ? void 0 : _spec$head3.sq) !== void 0 ? { sq: spec.head.sq } : src.head.sq !== void 0 ? { sq: src.head.sq } : {}
		},
		torso: {
			c: (_spec$torso$c = (_spec$torso = spec.torso) === null || _spec$torso === void 0 ? void 0 : _spec$torso.c) !== null && _spec$torso$c !== void 0 ? _spec$torso$c : src.torso.c,
			r: (_spec$torso$r = (_spec$torso2 = spec.torso) === null || _spec$torso2 === void 0 ? void 0 : _spec$torso2.r) !== null && _spec$torso$r !== void 0 ? _spec$torso$r : src.torso.r,
			...((_spec$torso3 = spec.torso) === null || _spec$torso3 === void 0 ? void 0 : _spec$torso3.sq) !== void 0 ? { sq: spec.torso.sq } : src.torso.sq !== void 0 ? { sq: src.torso.sq } : {}
		},
		belly: {
			c: (_spec$belly$c = (_spec$belly = spec.belly) === null || _spec$belly === void 0 ? void 0 : _spec$belly.c) !== null && _spec$belly$c !== void 0 ? _spec$belly$c : src.belly.c,
			r: (_spec$belly$r = (_spec$belly2 = spec.belly) === null || _spec$belly2 === void 0 ? void 0 : _spec$belly2.r) !== null && _spec$belly$r !== void 0 ? _spec$belly$r : src.belly.r
		},
		muzzle: {
			c: (_spec$muzzle$c = (_spec$muzzle = spec.muzzle) === null || _spec$muzzle === void 0 ? void 0 : _spec$muzzle.c) !== null && _spec$muzzle$c !== void 0 ? _spec$muzzle$c : src.muzzle.c,
			r: (_spec$muzzle$r = (_spec$muzzle2 = spec.muzzle) === null || _spec$muzzle2 === void 0 ? void 0 : _spec$muzzle2.r) !== null && _spec$muzzle$r !== void 0 ? _spec$muzzle$r : src.muzzle.r
		},
		...nextMask ? { mask: nextMask } : {},
		nose: spec.nose === null ? src.nose : (_spec$nose = spec.nose) !== null && _spec$nose !== void 0 ? _spec$nose : src.nose,
		noNose: spec.nose === null ? true : false,
		ear: {
			p: (_spec$ear$p = (_spec$ear = spec.ear) === null || _spec$ear === void 0 ? void 0 : _spec$ear.p) !== null && _spec$ear$p !== void 0 ? _spec$ear$p : src.ear.p,
			r: (_spec$ear$r = (_spec$ear2 = spec.ear) === null || _spec$ear2 === void 0 ? void 0 : _spec$ear2.r) !== null && _spec$ear$r !== void 0 ? _spec$ear$r : src.ear.r,
			...((_spec$ear3 = spec.ear) === null || _spec$ear3 === void 0 ? void 0 : _spec$ear3.cone) !== void 0 ? { cone: spec.ear.cone } : src.ear.cone !== void 0 ? { cone: src.ear.cone } : {},
			...((_spec$ear4 = spec.ear) === null || _spec$ear4 === void 0 ? void 0 : _spec$ear4.tilt) !== void 0 ? { tilt: spec.ear.tilt } : src.ear.tilt !== void 0 ? { tilt: src.ear.tilt } : {},
			...((_spec$ear5 = spec.ear) === null || _spec$ear5 === void 0 ? void 0 : _spec$ear5.hidden) ? { hidden: true } : {}
		},
		eye: {
			...src.eye,
			x: (_spec$eye$x = (_spec$eye = spec.eye) === null || _spec$eye === void 0 ? void 0 : _spec$eye.x) !== null && _spec$eye$x !== void 0 ? _spec$eye$x : src.eye.x,
			y: (_spec$eye$y = (_spec$eye2 = spec.eye) === null || _spec$eye2 === void 0 ? void 0 : _spec$eye2.y) !== null && _spec$eye$y !== void 0 ? _spec$eye$y : src.eye.y,
			r: (_spec$eye$r = (_spec$eye3 = spec.eye) === null || _spec$eye3 === void 0 ? void 0 : _spec$eye3.r) !== null && _spec$eye$r !== void 0 ? _spec$eye$r : src.eye.r
		},
		blush: {
			x: (_spec$blush$x = (_spec$blush = spec.blush) === null || _spec$blush === void 0 ? void 0 : _spec$blush.x) !== null && _spec$blush$x !== void 0 ? _spec$blush$x : src.blush.x,
			y: (_spec$blush$y = (_spec$blush2 = spec.blush) === null || _spec$blush2 === void 0 ? void 0 : _spec$blush2.y) !== null && _spec$blush$y !== void 0 ? _spec$blush$y : src.blush.y
		},
		noBlush: ((_spec$blush3 = spec.blush) === null || _spec$blush3 === void 0 ? void 0 : _spec$blush3.hidden) === true ? true : false,
		tail: {
			...tailBase,
			...((_spec$tail2 = spec.tail) === null || _spec$tail2 === void 0 ? void 0 : _spec$tail2.hidden) ? { hidden: true } : {}
		},
		...spec.colors ? { customColors: spec.colors } : {},
		...((_spec$eye4 = spec.eye) === null || _spec$eye4 === void 0 ? void 0 : _spec$eye4.style) ? { customEyeStyle: spec.eye.style } : {},
		...((_spec$extras = spec.extras) === null || _spec$extras === void 0 ? void 0 : _spec$extras.length) ? { customExtras: spec.extras } : {}
	};
}
/** Strictly validate a declarative procedural decor prop (`RigDecorPropSpec`) for Data Packs or Sandboxed Mods. */
function validateRigDecorProp(raw) {
	var _r$tilesW, _r$tilesD, _r$frameW, _r$frameH, _r$baseY;
	if (!raw || typeof raw !== "object" || Array.isArray(raw) || hasRigForbiddenKey(raw)) return {
		ok: false,
		code: "E_RIG_DECOR",
		message: "decor prop must be a safe JSON object"
	};
	const r = raw;
	const id = cleanRigText(r.id, 64);
	if (!RIG_ID_RE.test(id)) return {
		ok: false,
		code: "E_RIG_DECOR",
		message: "invalid decor prop id"
	};
	const name = cleanRigText(r.name, 32) || id;
	const group = typeof r.group === "string" && DECOR_GROUP_SET.has(r.group) ? r.group : "decor";
	const tilesW = Math.max(1, Math.min(4, Math.round(Number((_r$tilesW = r.tilesW) !== null && _r$tilesW !== void 0 ? _r$tilesW : 1)) || 1));
	const tilesD = Math.max(1, Math.min(4, Math.round(Number((_r$tilesD = r.tilesD) !== null && _r$tilesD !== void 0 ? _r$tilesD : 1)) || 1));
	const defW = Math.min(96, Math.max(16, tilesW * 16));
	const defH = Math.min(96, Math.max(24, tilesD * 16 + 8));
	const frameW = Math.max(16, Math.min(96, Math.round(Number((_r$frameW = r.frameW) !== null && _r$frameW !== void 0 ? _r$frameW : defW)) || defW));
	const frameH = Math.max(16, Math.min(96, Math.round(Number((_r$frameH = r.frameH) !== null && _r$frameH !== void 0 ? _r$frameH : defH)) || defH));
	const dirs = r.dirs === 4 ? 4 : 1;
	const baseY = Math.max(0, Math.min(frameH, Math.round(Number((_r$baseY = r.baseY) !== null && _r$baseY !== void 0 ? _r$baseY : frameH))));
	const underlay = r.underlay === true;
	const fullMask = (1 << tilesW * tilesD) - 1 & 65535;
	const solidMask = underlay ? 0 : r.solidMask !== void 0 ? (Number(r.solidMask) | 0) & 65535 : fullMask;
	const scaleRaw = r.scale === void 0 ? 1 : Number(r.scale);
	if (!Number.isFinite(scaleRaw) || scaleRaw < .35 || scaleRaw > 2.5) return {
		ok: false,
		code: "E_RIG_DECOR",
		message: "decor scale must be 0.35..2.5"
	};
	const offset = r.offset !== void 0 ? cleanRigVec3(r.offset, -24, 24) : void 0;
	if (r.offset !== void 0 && !offset) return {
		ok: false,
		code: "E_RIG_DECOR",
		message: "decor offset out of range"
	};
	let primitives;
	if (r.primitives !== void 0) {
		const pv = validateRigPrimitiveList(r.primitives, RIG_LIMITS.maxDecorPrimitives);
		if (!pv.ok) return pv;
		primitives = pv.list;
	}
	let pixels;
	if (r.pixels !== void 0) {
		const pv = validateRigPixelSprite(r.pixels, RIG_LIMITS.maxDecorPixelSize);
		if (!pv.ok) return pv;
		pixels = pv.pixels;
	}
	if (!primitives && !pixels) return {
		ok: false,
		code: "E_RIG_DECOR",
		message: "decor prop must define primitives or pixels"
	};
	let light;
	if (r.light !== void 0) {
		var _lr$r;
		if (!r.light || typeof r.light !== "object" || Array.isArray(r.light)) return {
			ok: false,
			code: "E_RIG_DECOR",
			message: "decor light must be an object"
		};
		const lr = r.light;
		const rad = cleanNum((_lr$r = lr.r) !== null && _lr$r !== void 0 ? _lr$r : 2.2, .8, 6);
		if (typeof lr.tone !== "string" || !LIGHT_TONES.has(lr.tone) || rad === null) return {
			ok: false,
			code: "E_RIG_DECOR",
			message: "decor light tone/r invalid"
		};
		light = {
			tone: lr.tone,
			r: +rad.toFixed(2),
			...lr.flicker === true ? { flicker: true } : {}
		};
	}
	let place;
	if (r.place !== void 0) {
		if (!r.place || typeof r.place !== "object" || Array.isArray(r.place)) return {
			ok: false,
			code: "E_RIG_DECOR",
			message: "decor place must be an object"
		};
		const pr = r.place;
		const x = cleanNum(pr.x, -256, 512);
		const y = cleanNum(pr.y, -256, 512);
		const dir = pr.dir !== void 0 ? (Math.round(Number(pr.dir)) % 4 + 4) % 4 : 0;
		if (x === null || y === null) return {
			ok: false,
			code: "E_RIG_DECOR",
			message: "decor place x/y out of range"
		};
		place = {
			x: +x.toFixed(2),
			y: +y.toFixed(2),
			...dir ? { dir } : {}
		};
	}
	return {
		ok: true,
		prop: {
			id,
			name,
			group,
			tilesW,
			tilesD,
			frameW,
			frameH,
			dirs,
			baseY,
			solidMask,
			...underlay ? { underlay: true } : {},
			...scaleRaw !== 1 ? { scale: +scaleRaw.toFixed(3) } : {},
			...offset ? { offset } : {},
			...primitives ? { primitives } : {},
			...pixels ? { pixels } : {},
			...light ? { light } : {},
			...place ? { place } : {}
		}
	};
}
// src/rig3d/rig.ts
const BUILTIN_ANIM_FRAMES = {
	idle: {
		frames: 6,
		dirs: 16
	},
	walk: {
		frames: 4,
		dirs: 16
	},
	run: {
		frames: 4,
		dirs: 16
	},
	swim: {
		frames: 4,
		dirs: 16
	},
	dive: {
		frames: 3,
		dirs: 16
	},
	float: {
		frames: 2,
		dirs: 1
	},
	climb: {
		frames: 3,
		dirs: 16
	},
	sit: {
		frames: 2,
		dirs: 16
	},
	type: {
		frames: 4,
		dirs: 16
	},
	sleep: {
		frames: 4,
		dirs: 1
	},
	emWave: {
		frames: 3,
		dirs: 1
	},
	emFacepalm: {
		frames: 3,
		dirs: 1
	},
	emBroke: {
		frames: 4,
		dirs: 1
	},
	emHug: {
		frames: 3,
		dirs: 1
	},
	emRaise: {
		frames: 2,
		dirs: 1
	},
	emClap: {
		frames: 2,
		dirs: 1
	},
	emHeart: {
		frames: 2,
		dirs: 1
	},
	emGiggle: {
		frames: 4,
		dirs: 1
	},
	catType: {
		frames: 4,
		dirs: 16
	},
	catPhone: {
		frames: 3,
		dirs: 16
	},
	catStretch: {
		frames: 3,
		dirs: 16
	},
	catRub: {
		frames: 4,
		dirs: 16
	},
	catSpin: {
		frames: 4,
		dirs: 16
	},
	catAngry: {
		frames: 2,
		dirs: 16
	},
	catHeart: {
		frames: 3,
		dirs: 16
	},
	duoHug: {
		frames: 4,
		dirs: 2
	},
	duoFive: {
		frames: 4,
		dirs: 2
	},
	duoBoop: {
		frames: 3,
		dirs: 2
	},
	duoSpin: {
		frames: 2,
		dirs: 16
	},
	duoFloat: {
		frames: 2,
		dirs: 2
	}
};
/** Evaluate any built-in procedural animation at `(bodyOrKey, anim, frame, dir16)` to get exact 3D bone transforms & sockets. */
function evaluateBuiltinPose(bodyOrKey, anim, frame = 0, dir16 = 0) {
	var _BUILTIN_ANIM_FRAMES$;
	const meta = (_BUILTIN_ANIM_FRAMES$ = BUILTIN_ANIM_FRAMES[anim]) !== null && _BUILTIN_ANIM_FRAMES$ !== void 0 ? _BUILTIN_ANIM_FRAMES$ : BUILTIN_ANIM_FRAMES.idle;
	const F = (Math.floor(frame) % meta.frames + meta.frames) % meta.frames;
	const t = F / meta.frames;
	const Ph = Math.PI * 2 * t;
	const yaw = meta.dirs === 1 ? 0 : meta.dirs === 2 ? ((dir16 & 15) < 8 ? 1 : -1) * 2 * Math.PI / 8 : (dir16 & 15) / 16 * Math.PI * 2;
	const state = createRigState(bodyOrKey, yaw);
	const k = state.bones;
	const B = state.body;
	const H = B.head;
	const setEuler = (bone, rx, ry, rz, order = "XYZ") => {
		k[bone].quat = quatFromEuler(rx, ry, rz, order);
	};
	const armOff = (side, off) => {
		reachArm(state, side, [
			(side === "armL" ? 1 : -1) * B.arm.paw[0] + off[0],
			B.arm.paw[1] + off[1],
			B.arm.paw[2] + off[2]
		], false);
	};
	if (anim === "idle") {
		const br = Math.sin(Ph * 2);
		state.torsoScale = [
			1 + .025 * br,
			1 + .035 * br,
			1 + .025 * br
		];
		state.bellyScale = [
			1 + .03 * br,
			1 + .04 * br,
			1 + .04 * br
		];
		k.chest.pos[1] += .3 * br;
		setEuler("neck", 0, .5 * Math.sin(Ph), -.06 * Math.sin(Ph));
		k.tail1.quat = quatMul(k.tail1.quat, quatFromEuler(0, .15 * Math.sin(Ph), 0));
	} else if (anim === "walk" || anim === "run") {
		var _B$runLean;
		const run = anim === "run";
		const sw = run ? .95 : .55;
		const c = Math.cos(Ph), s = Math.sin(Ph);
		setEuler("legL", -sw * c, 0, 0);
		setEuler("legR", sw * c, 0, 0);
		const lift = run ? 1.5 : .9;
		k.legL.pos[1] += lift * Math.max(0, s);
		k.legR.pos[1] += lift * Math.max(0, -s);
		k.hips.pos[1] = (run ? 1.8 : .6) * Math.abs(s);
		setEuler("hips", run ? (_B$runLean = B.runLean) !== null && _B$runLean !== void 0 ? _B$runLean : .14 : 0, 0, (run ? .04 : .05) * c);
		if (run) setEuler("neck", -.08, 0, 0);
		const a = run ? 2.4 : 1.2;
		armOff("armL", [
			0,
			run ? 1.2 : 0,
			a * c
		]);
		armOff("armR", [
			0,
			run ? 1.2 : 0,
			-a * c
		]);
		setEuler("tail0", B.tail.pitch, B.tail.yaw + (run ? .18 : .12) * s, 0, "YXZ");
	} else if (anim === "swim") {
		const s = Math.sin(Ph), c = Math.cos(Ph);
		setEuler("hips", 1.45, 0, 0);
		k.hips.pos = [
			0,
			-1.6 + .3 * Math.sin(Ph * 2),
			-5.5
		];
		state.torsoScale[2] *= .7;
		state.bellyScale[2] *= .7;
		setEuler("neck", -1.32, 0, 0);
		setEuler("tail0", B.tail.pitch - 1.4 + .25 * s, B.tail.yaw, 0, "YXZ");
		reachArm(state, "armL", [
			B.arm.s[0] + 1,
			3 + 3 * c,
			4 + 1.5 * s
		], false);
		reachArm(state, "armR", [
			-B.arm.s[0] - 1,
			3 - 3 * c,
			4 - 1.5 * s
		], false);
		setEuler("legL", .5 * s, 0, 0);
		setEuler("legR", -.5 * s, 0, 0);
		state.water = 3.4;
		state.shadow = false;
	} else if (anim === "float") {
		setEuler("hips", -1.3, 0, 0);
		k.hips.pos = [
			0,
			1.2 - .5 * F,
			6.5
		];
		setEuler("neck", .95, 0, 0);
		reachArm(state, "armL", [
			2.4,
			-3.5,
			7
		], false);
		reachArm(state, "armR", [
			-2.4,
			-3.5,
			7
		], false);
		setEuler("legL", -1.5, 0, 0);
		setEuler("legR", -1.4, 0, 0);
		setEuler("tail0", B.tail.pitch + .6, B.tail.yaw, 0, "YXZ");
		if (F === 1) state.eyeMode = "shut";
		state.water = 4.2;
		state.shadow = false;
	} else if (anim === "dive") {
		if (F === 0) {
			setEuler("hips", .55, 0, 0);
			k.hips.pos = [
				0,
				1,
				-1.5
			];
			setEuler("legL", -.55, 0, 0);
			setEuler("legR", -.55, 0, 0);
			setEuler("neck", -.35, 0, 0);
			reachArm(state, "armL", [
				3,
				-4,
				6
			], false);
			reachArm(state, "armR", [
				-3,
				-4,
				6
			], false);
		} else if (F === 1) {
			setEuler("hips", 1.1, 0, 0);
			k.hips.pos = [
				0,
				7,
				-6.5
			];
			setEuler("neck", -.25, 0, 0);
			setEuler("legL", .7, 0, 0);
			setEuler("legR", .7, 0, 0);
			reachArm(state, "armL", [
				2.2,
				7,
				2.5
			]);
			reachArm(state, "armR", [
				-2.2,
				7,
				2.5
			]);
			setEuler("tail0", B.tail.pitch - 1, B.tail.yaw, 0, "YXZ");
		} else {
			setEuler("hips", 2.75, 0, 0);
			k.hips.pos = [
				0,
				9,
				-1.5
			];
			setEuler("legL", .3, 0, 0);
			setEuler("legR", -.2, 0, 0);
			setEuler("tail0", B.tail.pitch - 1.5, B.tail.yaw, 0, "YXZ");
			state.water = 4.2;
			state.shadow = false;
		}
	} else if (anim === "climb") {
		if (F === 0) {
			k.hips.pos[1] = -2.5;
			reachArm(state, "armL", [
				4.4,
				6.5,
				12
			]);
			reachArm(state, "armR", [
				-4.4,
				6.5,
				12
			]);
			setEuler("neck", -.15, 0, 0);
			state.water = 8.5;
			state.shadow = false;
		} else if (F === 1) {
			setEuler("hips", .75, 0, 0);
			k.hips.pos = [
				0,
				-1.6,
				1.5
			];
			setEuler("neck", -.55, 0, 0);
			reachArm(state, "armL", [
				3.4,
				-3.2,
				8.5
			]);
			reachArm(state, "armR", [
				-3.4,
				-1.6,
				9.5
			]);
			setEuler("legL", -1.25, 0, 0);
			k.legL.pos[1] += 1.2;
			setEuler("legR", .35, 0, 0);
			state.water = 2.4;
			state.shadow = false;
		} else {
			setEuler("neck", 0, 0, .28);
			setEuler("hips", 0, 0, -.08);
			state.eyeMode = "squeeze";
			armOff("armL", [
				1.5,
				0,
				0
			]);
			armOff("armR", [
				-1.5,
				0,
				0
			]);
		}
	} else if (anim === "sit" || anim === "type") {
		const br = Math.sin(Ph);
		k.hips.pos = [
			0,
			-1.7,
			-.6
		];
		setEuler("legL", -1.35, 0, .4);
		setEuler("legR", -1.35, 0, -.4);
		setEuler("tail0", B.tail.pitch + .25, B.tail.yaw, 0, "YXZ");
		if (anim === "sit") {
			state.torsoScale = [
				1 + .02 * br,
				1 + .03 * br,
				1 + .02 * br
			];
			k.chest.pos[1] += .25 * br;
			reachArm(state, "armL", [
				3,
				-5.6,
				6.6
			], false);
			reachArm(state, "armR", [
				-3,
				-5.6,
				6.6
			], false);
		} else {
			const up = [
				[1, 0],
				[0, 0],
				[0, 1],
				[0, 0]
			][F % 4];
			setEuler("neck", .16, 0, 0);
			reachArm(state, "armL", [
				2.6,
				-3.6 + 1.1 * up[0],
				10.5
			]);
			reachArm(state, "armR", [
				-2.6,
				-3.6 + 1.1 * up[1],
				10.5
			]);
		}
	} else if (anim === "sleep") {
		const br = Math.sin(Ph);
		setEuler("hips", 1.38, -1.15, 0, "YXZ");
		k.hips.pos = [
			9.5,
			7.8,
			-1.5
		];
		setEuler("neck", -1.05 + .03 * br, 0, 0);
		k.neck.pos[1] -= .5;
		state.torsoScale = [
			1 + .04 * br,
			1 + .02 * br,
			1 + .05 * br
		];
		reachArm(state, "armL", [
			3.2,
			6,
			5
		], false);
		reachArm(state, "armR", [
			-3.2,
			6,
			5
		], false);
		setEuler("legL", 1.2, 0, 0);
		setEuler("legR", 1.2, 0, 0);
		setEuler("tail0", B.tail.pitch - 1.35, B.tail.yaw + .6, 0, "YXZ");
		state.eyeMode = "shut";
	} else if (anim === "emWave") {
		var _F;
		const out = (_F = [
			0,
			1,
			.35
		][F]) !== null && _F !== void 0 ? _F : 0;
		const up = [
			-(H.r[0] + 2.2) - 1.6 * out,
			H.c[1] + 1.5 + 1.2 * out,
			3
		];
		k.armR.pos = [
			-(B.neckR[0] + 1.5),
			1.5,
			2.5
		];
		reachArm(state, "armR", up);
		setEuler("neck", 0, 0, .08 * (out - .5));
		if (F > 0) state.eyeMode = "happy";
	} else if (anim === "emFacepalm") {
		const e = [
			-B.eye.x + .5,
			H.c[1] + .5 + B.eye.y - (F ? 1 : 0),
			H.r[2] + H.c[2] + 3.2
		];
		if (F === 2) e[1] -= 2.4;
		k.armR.pos = [
			-B.eye.x,
			H.c[1] - 3.5,
			H.c[2] + H.r[2] * .6
		];
		reachArm(state, "armR", e);
		setEuler("neck", .12, 0, 0);
	} else if (anim === "emBroke") {
		const dy = F < 2 ? 0 : F === 2 ? 1.2 : -.6;
		reachArm(state, "armL", [
			4.2,
			-3.4 + dy,
			9.6
		]);
		reachArm(state, "armR", [
			-4.2,
			-3.4 + dy,
			9.6
		]);
		if (F < 2) setEuler("neck", .15, 0, 0);
	} else if (anim === "emHug") {
		var _F2;
		reachArm(state, "armL", [
			-2.6,
			-3.4,
			12.6
		]);
		reachArm(state, "armR", [
			2.6,
			-2.6,
			12.6
		]);
		const sw = (_F2 = [
			0,
			.13,
			-.13
		][F]) !== null && _F2 !== void 0 ? _F2 : 0;
		setEuler("hips", 0, 0, sw);
		setEuler("neck", 0, 0, sw * .6);
		if (F > 0) state.eyeMode = "happy";
	} else if (anim === "emRaise") {
		k.hips.pos[1] = 1;
		k.chest.pos[1] += 1;
		const up = [
			-(H.r[0] + 1.5),
			H.c[1] + H.r[1] + 1.5,
			2.5
		];
		k.armR.pos = [
			-(B.neckR[0] + 1.5),
			1.5,
			2.5
		];
		reachArm(state, "armR", up);
	} else if (anim === "emClap") {
		if (F === 0) {
			reachArm(state, "armL", [
				10,
				1.5,
				4
			]);
			reachArm(state, "armR", [
				-10,
				1.5,
				4
			]);
		} else {
			reachArm(state, "armL", [
				.6,
				-3,
				10
			]);
			reachArm(state, "armR", [
				-.6,
				-3,
				10
			]);
			state.eyeMode = "happy";
		}
	} else if (anim === "emHeart") {
		reachArm(state, "armL", [
			3.8,
			-3.6,
			9.4
		]);
		reachArm(state, "armR", [
			-3.8,
			-3.6,
			9.4
		]);
		if (F > 0) state.eyeMode = "happy";
	} else if (anim === "emGiggle") {
		var _F3;
		const mz = B.muzzle;
		const my = H.c[1] + mz.c[1] - .2;
		const mzz = H.c[2] + Math.max(H.r[2], mz.c[2]) + 2.4;
		const up = F % 2;
		const tip = (_F3 = [
			0,
			1,
			0,
			-1
		][F]) !== null && _F3 !== void 0 ? _F3 : 0;
		k.hips.pos[1] = up ? .9 : 0;
		setEuler("neck", .1, 0, .14 * tip);
		reachArm(state, "armL", [
			2,
			my + (up ? .6 : 0),
			mzz
		]);
		reachArm(state, "armR", [
			-2.2,
			my - .7 + (up ? .6 : 0),
			mzz - .3
		]);
		state.eyeMode = "happy";
	} else if (anim === "catType") {
		k.hips.pos = [
			0,
			-1.7,
			-1.2
		];
		setEuler("hips", .2, 0, 0);
		setEuler("legL", -1.35, 0, .4);
		setEuler("legR", -1.35, 0, -.4);
		setEuler("neck", .05, 0, 0);
		const up = [
			[1, 0],
			[0, 0],
			[0, 1],
			[0, 0]
		][F % 4];
		reachArm(state, "armL", [
			2.3,
			-4.5 + 1.2 * up[0],
			8.6
		]);
		reachArm(state, "armR", [
			-2.3,
			-4.5 + 1.2 * up[1],
			8.6
		]);
	} else if (anim === "catPhone") {
		setEuler("neck", .34, 0, 0);
		reachArm(state, "armL", [
			2.4,
			-3.4 + (F === 2 ? .8 : 0),
			7.6
		]);
		reachArm(state, "armR", [
			-2.4,
			-3.2 + (F === 1 ? .8 : 0),
			7.6
		]);
		if (F === 2) state.eyeMode = "happy";
	} else if (anim === "catStretch") {
		const tf = F === 0 ? 0 : 1;
		const lean = F === 2 ? 1 : 0;
		k.hips.pos[1] = .4 + .6 * tf;
		k.chest.pos[1] += .5 + .7 * tf;
		state.torsoScale[1] *= 1.05 + .06 * tf;
		setEuler("hips", 0, 0, -.14 * lean);
		setEuler("neck", -.2, 0, -.12 * lean);
		reachArm(state, "armL", [
			H.r[0] * .4 + 1,
			H.c[1] + H.r[1] + 2.5 + 1.5 * tf,
			2.5
		]);
		reachArm(state, "armR", [
			-(H.r[0] * .4 + 1),
			H.c[1] + H.r[1] + 2.5 + 1.5 * tf,
			2.5
		]);
		state.eyeMode = "shut";
	} else if (anim === "catRub") {
		var _F4;
		const lean = (_F4 = [
			-1,
			0,
			1,
			0
		][F]) !== null && _F4 !== void 0 ? _F4 : 0;
		setEuler("hips", 0, 0, .16 * lean);
		setEuler("neck", 0, 0, .38 * lean);
		setEuler("tail0", B.tail.pitch, B.tail.yaw + .3 * lean, 0, "YXZ");
		reachArm(state, "armL", [
			2.4,
			-2.6,
			7.2 + F % 2 * .8
		], false);
		reachArm(state, "armR", [
			-2.4,
			-2.6,
			7.2 + (F + 1) % 2 * .8
		], false);
		state.eyeMode = "happy";
	} else if (anim === "catSpin") {
		var _F5;
		setEuler("hips", 0, F * Math.PI / 2, 0);
		k.hips.pos[1] = (_F5 = [
			0,
			2.4,
			.8,
			2.4
		][F]) !== null && _F5 !== void 0 ? _F5 : 0;
		reachArm(state, "armL", [
			6.5,
			5.5,
			2.5
		]);
		reachArm(state, "armR", [
			-6.5,
			5.5,
			2.5
		]);
		if (F % 2) state.eyeMode = "happy";
	} else if (anim === "catAngry") {
		const f = F % 2;
		state.torsoScale = [
			1.1,
			1.1,
			1.1
		];
		state.bellyScale = [
			1.06,
			1.06,
			1.06
		];
		k.hips.pos = [
			.6 * (f ? 1 : -1),
			.8,
			0
		];
		setEuler("neck", .12, 0, .06 * (f ? -1 : 1));
		setEuler("tail0", 1.3, B.tail.yaw * .25, 0, "YXZ");
		reachArm(state, "armL", [
			7.4,
			2.8,
			4.6
		]);
		reachArm(state, "armR", [
			-7.4,
			2.8,
			4.6
		]);
	} else if (anim === "catHeart") {
		const z = Math.max(B.arm.paw[2], B.belly.c[2] + B.belly.r[2] - 1) + 2.2;
		setEuler("neck", -.08, 0, 0);
		k.hips.pos[1] = F === 2 ? .5 : 0;
		reachArm(state, "armL", [
			1.6,
			-.4,
			z
		]);
		reachArm(state, "armR", [
			-1.6,
			-.4,
			z
		]);
		if (F > 0) state.eyeMode = "happy";
	} else if (anim === "duoHug" || anim === "duoBoop") {
		const s = (dir16 & 15) < 8 ? 1 : -1;
		const ya = s * (Math.PI / 2 - Math.abs(yaw));
		const cosY = Math.cos(ya);
		const sinY = Math.sin(ya);
		const P = (x, y, z) => [
			x * cosY + z * sinY,
			y,
			-x * sinY + z * cosY
		];
		const side = s > 0 ? "armL" : "armR";
		const sx = s > 0 ? 1 : -1;
		if (B.cat) setEuler("tail0", 1.05, B.tail.yaw * .3, 0, "YXZ");
		if (anim === "duoBoop") {
			var _F6, _F7;
			setEuler("neck", 0, ya * ((_F6 = [
				.6,
				.8,
				.4
			][F]) !== null && _F6 !== void 0 ? _F6 : .4), 0);
			k.hips.quat = quatFromAxisAngle(P(1, 0, 0), (_F7 = [
				.12,
				.26,
				0
			][F]) !== null && _F7 !== void 0 ? _F7 : 0);
			if (B.cat) {
				var _F8;
				const off = P(0, 0, (_F8 = [
					.8,
					2,
					0
				][F]) !== null && _F8 !== void 0 ? _F8 : 0);
				k.neck.pos[0] += off[0];
				k.neck.pos[1] += off[1];
				k.neck.pos[2] += off[2];
			}
			if (F === 1) state.eyeMode = "shut";
			if (F === 2) {
				state.eyeMode = "happy";
				k.hips.pos[1] = .8;
				reachArm(state, side, P(sx * (B.neckR[0] + 2), 3, 3), false);
			} else if (!B.cat) {
				reachArm(state, "armL", P(2.4, -3.2, 6.2), false);
				reachArm(state, "armR", P(-2.4, -3.2, 6.2), false);
			}
		} else {
			const view = s * (Math.PI / 2 - Math.abs(ya));
			const leanAndTurn = (leanR, bodyF) => {
				k.hips.quat = quatMul(quatFromAxisAngle(P(1, 0, 0), leanR), quatFromAxisAngle([
					0,
					1,
					0
				], -view * bodyF));
			};
			if (B.cat) {
				var _F9, _F10;
				leanAndTurn(.06 + (F ? .04 : 0), .4);
				const shift = P(0, 0, F ? -1.4 : -.8);
				k.hips.pos[0] += shift[0];
				k.hips.pos[1] += shift[1];
				k.hips.pos[2] += shift[2];
				const faceF = (_F9 = [
					.6,
					1,
					.9,
					1
				][F]) !== null && _F9 !== void 0 ? _F9 : 1;
				setEuler("neck", 0, -view * (faceF - .4), ((_F10 = [
					0,
					.3,
					.1,
					.3
				][F]) !== null && _F10 !== void 0 ? _F10 : 0) * -sx);
				reachArm(state, "armL", P(2.4, -2.6, 7.4 + F % 2 * .8), false);
				reachArm(state, "armR", P(-2.4, -2.6, 7.4 + (F + 1) % 2 * .8), false);
				if (F) state.eyeMode = "happy";
			} else {
				var _F11, _F12, _F13, _F14;
				const back = (F ? 2.6 : 1.4) + Math.max(0, H.r[0] - 9.4) * .6;
				leanAndTurn((_F11 = [
					.1,
					.18,
					.14,
					.18
				][F]) !== null && _F11 !== void 0 ? _F11 : .14, .6);
				const shift = P(0, F === 2 ? .5 : 0, -back);
				k.hips.pos[0] += shift[0];
				k.hips.pos[1] += shift[1];
				k.hips.pos[2] += shift[2];
				const faceF = (_F12 = [
					.7,
					1,
					.9,
					1
				][F]) !== null && _F12 !== void 0 ? _F12 : 1;
				setEuler("neck", 0, -view * (faceF - .6), ((_F13 = [
					.06,
					.24,
					.12,
					.22
				][F]) !== null && _F13 !== void 0 ? _F13 : .12) * -sx);
				const tailYawAdd = ((_F14 = [
					0,
					.2,
					-.1,
					.25
				][F]) !== null && _F14 !== void 0 ? _F14 : 0) * sx;
				setEuler("tail0", B.tail.pitch, B.tail.yaw + tailYawAdd, 0, "YXZ");
				reachArm(state, "armL", P(2.4, -3, 6 + F % 2 * .6), false);
				reachArm(state, "armR", P(-2.4, -3, 6 + (F + 1) % 2 * .6), false);
				if (F) state.eyeMode = "happy";
			}
		}
	}
	updateRigMatrices(state);
	return state;
}
// src/rig3d/rig-render-math.ts
const mixRgb = (a, b, t) => [
	Math.round(a[0] + (b[0] - a[0]) * t),
	Math.round(a[1] + (b[1] - a[1]) * t),
	Math.round(a[2] + (b[2] - a[2]) * t)
];
function parseHexRgb(hex) {
	const s = hex.startsWith("#") ? hex.slice(1) : hex;
	return [
		parseInt(s.slice(0, 2), 16) || 0,
		parseInt(s.slice(2, 4), 16) || 0,
		parseInt(s.slice(4, 6), 16) || 0
	];
}
/** Auto-derive a 4-shade pixel ramp `[light, base, shade, outline]` from any base `#rrggbb` color. */
function derivePixelRamp(hex) {
	const base = parseHexRgb(hex);
	return [
		mixRgb(base, [
			255,
			250,
			232
		], .34),
		base,
		mixRgb(base, [
			56,
			30,
			52
		], .26),
		mixRgb(base, [
			32,
			18,
			28
		], .62)
	];
}
const GRP = {
	body: 1,
	head: 2,
	armL: 3,
	armR: 4,
	legL: 5,
	legR: 6,
	tail: 7,
	scarf: 8,
	footL: 14,
	footR: 15,
	prop: 16,
	fx: 17,
	cosmetic: 24
};
const BODY_EYES = {
	"0": {
		front: [
			"HEE",
			"EEE",
			"EES"
		],
		side: [
			"HE",
			"EE",
			"ES"
		]
	},
	A: {
		front: [
			"HEE",
			"EEE",
			"EEE",
			"EES"
		],
		side: [
			"HE",
			"EE",
			"EE",
			"ES"
		]
	},
	B: {
		front: [
			"HEE",
			"EEE",
			"EES"
		],
		side: [
			"HE",
			"EE",
			"ES"
		]
	},
	C: {
		front: [
			"HEE",
			"EEE",
			"EHE",
			"EEE",
			"EES"
		],
		side: [
			"HE",
			"EE",
			"HE",
			"EE",
			"ES"
		]
	},
	Y: {
		front: [
			"HEE",
			"EEE",
			"EEE",
			"EES"
		],
		side: [
			"HE",
			"EE",
			"EE",
			"ES"
		]
	},
	K: {
		front: ["EE", "EE"],
		side: ["E", "E"]
	},
	G: {
		front: [
			"E",
			"E",
			"E"
		],
		side: [
			"E",
			"E",
			"E"
		],
		stampEye: 17
	},
	M: {
		front: [
			"EE",
			"EE",
			"EE",
			"EE"
		],
		side: [
			"E",
			"E",
			"E",
			"E"
		],
		stampEye: 17,
		seams: true,
		rough: true
	}
};
function intersectPrimLocal(p, ox, oy, oz, dx, dy, dz) {
	switch (p.shape) {
		case "ellipsoid": {
			const A = dx * dx + dy * dy + dz * dz;
			const B = ox * dx + oy * dy + oz * dz;
			const C = ox * ox + oy * oy + oz * oz - 1;
			const disc = B * B - A * C;
			if (disc < 0) return -1e9;
			return (-B + Math.sqrt(disc)) / A;
		}
		case "super": {
			var _p$sq;
			const tSpan = intersectUnitBoxSpan(ox, oy, oz, dx, dy, dz);
			if (!tSpan) return -1e9;
			const [tNear, tFar] = tSpan;
			const pow = (_p$sq = p.sq) !== null && _p$sq !== void 0 ? _p$sq : 2.6;
			const evalF = (t) => {
				const x = ox + t * dx, y = oy + t * dy, z = oz + t * dz;
				return Math.abs(x) ** pow + Math.abs(y) ** pow + Math.abs(z) ** pow - 1;
			};
			const steps = 6;
			let hitLo = -1e9, hitHi = tFar;
			for (let i = 0; i <= steps; i++) {
				const ts = tFar - (tFar - tNear) * i / steps;
				if (evalF(ts) <= 0) {
					hitLo = ts;
					hitHi = i === 0 ? tFar : tFar - (tFar - tNear) * (i - 1) / steps;
					break;
				}
			}
			if (hitLo < -1e8) return -1e9;
			let lo = hitLo, hi = hitHi;
			for (let it = 0; it < 5; it++) {
				const mid = .5 * (lo + hi);
				if (evalF(mid) <= 0) lo = mid;
				else hi = mid;
			}
			return lo;
		}
		case "box": {
			const tSpan = intersectUnitBoxSpan(ox, oy, oz, dx, dy, dz);
			return tSpan ? tSpan[1] : -1e9;
		}
		case "capsule": {
			var _p$capLen;
			const L = ((_p$capLen = p.capLen) !== null && _p$capLen !== void 0 ? _p$capLen : 1) * 2;
			let best = -1e9;
			const A = dx * dx + dz * dz;
			if (A > 1e-10) {
				const B = ox * dx + oz * dz;
				const C = ox * ox + oz * oz - 1;
				const disc = B * B - A * C;
				if (disc >= 0) {
					const t = (-B + Math.sqrt(disc)) / A;
					const hy = oy + t * dy;
					if (hy >= -L && hy <= 0 && t > best) best = t;
				}
			}
			const As = dx * dx + dy * dy + dz * dz;
			for (const cy of [0, -L]) {
				const oy2 = oy - cy;
				const Bs = ox * dx + oy2 * dy + oz * dz;
				const Cs = ox * ox + oy2 * oy2 + oz * oz - 1;
				const disc = Bs * Bs - As * Cs;
				if (disc >= 0) {
					const t = (-Bs + Math.sqrt(disc)) / As;
					if (t > best) best = t;
				}
			}
			return best;
		}
		case "cone": {
			let best = -1e9;
			const k = .25;
			const A = dx * dx + dz * dz - k * dy * dy;
			const oy1 = 1 - oy;
			const B = ox * dx + oz * dz + k * oy1 * dy;
			const C = ox * ox + oz * oz - k * oy1 * oy1;
			if (Math.abs(A) > 1e-10) {
				const disc = B * B - A * C;
				if (disc >= 0) {
					const sd = Math.sqrt(disc);
					for (const t of [(-B + sd) / A, (-B - sd) / A]) {
						const hy = oy + t * dy;
						if (hy >= -1 && hy <= 1 && t > best) best = t;
					}
				}
			}
			if (Math.abs(dy) > 1e-8) {
				const tb = (-1 - oy) / dy;
				const hx = ox + tb * dx, hz = oz + tb * dz;
				if (hx * hx + hz * hz <= 1 && tb > best) best = tb;
			}
			return best;
		}
		case "cylinder": {
			let best = -1e9;
			const A = dx * dx + dz * dz;
			if (A > 1e-10) {
				const B = ox * dx + oz * dz;
				const C = ox * ox + oz * oz - 1;
				const disc = B * B - A * C;
				if (disc >= 0) {
					const t = (-B + Math.sqrt(disc)) / A;
					const hy = oy + t * dy;
					if (hy >= -1 && hy <= 1 && t > best) best = t;
				}
			}
			if (Math.abs(dy) > 1e-8) for (const capY of [1, -1]) {
				const tc = (capY - oy) / dy;
				const hx = ox + tc * dx, hz = oz + tc * dz;
				if (hx * hx + hz * hz <= 1 && tc > best) best = tc;
			}
			return best;
		}
		case "torus": {
			var _p$torusR;
			const R = (_p$torusR = p.torusR) !== null && _p$torusR !== void 0 ? _p$torusR : 2.5;
			const span = intersectBoxSpan(ox, oy, oz, dx, dy, dz, R + 1.05, 1.05, R + 1.05);
			if (!span) return -1e9;
			const [tNear, tFar] = span;
			const steps = 10;
			const evalT = (t) => {
				const x = ox + t * dx, y = oy + t * dy, z = oz + t * dz;
				const qx = Math.hypot(x, z) - R;
				return qx * qx + y * y - 1;
			};
			let hitLo = -1e9, hitHi = tFar;
			for (let i = 0; i <= steps; i++) {
				const ts = tFar - (tFar - tNear) * i / steps;
				if (evalT(ts) <= 0) {
					hitLo = ts;
					hitHi = i === 0 ? tFar : tFar - (tFar - tNear) * (i - 1) / steps;
					break;
				}
			}
			if (hitLo < -1e8) return -1e9;
			let lo = hitLo, hi = hitHi;
			for (let it = 0; it < 5; it++) {
				const mid = .5 * (lo + hi);
				if (evalT(mid) <= 0) lo = mid;
				else hi = mid;
			}
			return lo;
		}
	}
}
function intersectUnitBoxSpan(ox, oy, oz, dx, dy, dz) {
	return intersectBoxSpan(ox, oy, oz, dx, dy, dz, 1, 1, 1);
}
function intersectBoxSpan(ox, oy, oz, dx, dy, dz, ex, ey, ez) {
	let tNear = -1e9, tFar = 1e9;
	const o0 = [
		ox,
		oy,
		oz
	], d0 = [
		dx,
		dy,
		dz
	], e0 = [
		ex,
		ey,
		ez
	];
	for (let k = 0; k < 3; k++) {
		if (Math.abs(d0[k]) < 1e-8) {
			if (Math.abs(o0[k]) > e0[k]) return null;
			continue;
		}
		const inv = 1 / d0[k];
		let t1 = (-e0[k] - o0[k]) * inv;
		let t2 = (e0[k] - o0[k]) * inv;
		if (t1 > t2) {
			const tmp = t1;
			t1 = t2;
			t2 = tmp;
		}
		if (t1 > tNear) tNear = t1;
		if (t2 < tFar) tFar = t2;
		if (tNear > tFar) return null;
	}
	return [tNear, tFar];
}
function evalSurfaceMark(pr, lx, ly, lz) {
	if (!pr.headMark && !pr.torsoMark) return pr.mat;
	const len = Math.hypot(lx, ly, lz) || 1;
	const x = lx / len, y = ly / len, z = lz / len;
	if (pr.torsoMark === "K") return (x * .25 + y * .55 - z * .8) / Math.hypot(.25, .55, .8) > Math.cos(.62) ? 1 : pr.mat;
	if (pr.headMark === "K") {
		const c1 = (x * .62 + y * .62 + z * .2) / Math.hypot(.62, .62, .2) > Math.cos(.55);
		const c2 = (x * .5 + y * .42 + z * .75) / Math.hypot(.5, .42, .75) > Math.cos(.3);
		const c3 = (-x * .45 + y * .45 - z * .75) / Math.hypot(.45, .45, .75) > Math.cos(.3);
		return c1 || c2 || c3 ? 1 : pr.mat;
	}
	if (pr.headMark === "M") {
		if (z > 0 && (x / .5) ** 2 + (Math.max(0, y + .12) / .58) ** 2 < 1) return pr.mat;
		if (y > -.05 || Math.abs(x) > .55 && y > -.7 || z < -.2 && y > -.5) return 19;
		return pr.mat;
	}
	if (pr.headMark === "G") {
		if (z > .12 && y < .8 && (y < -.42 || Math.abs(x) < .06 + .85 * Math.max(0, .62 - y))) return 2;
		return pr.mat;
	}
	return pr.mat;
}
// src/rig3d/rig-render-geom.ts
const UP_Y = [
	0,
	1,
	0
];
function pushPrim(out, parentWorld, opts, cellSize, ss, proj) {
	var _opts$quat, _proj$width, _proj$height, _proj$groundY, _proj$cosE, _proj$sinE, _opts$torusR, _opts$capLen, _opts$torusR2, _opts$capLen2;
	const q = (_opts$quat = opts.quat) !== null && _opts$quat !== void 0 ? _opts$quat : opts.rot ? quatFromEuler(opts.rot[0], opts.rot[1], opts.rot[2], "XYZ") : [
		0,
		0,
		0,
		1
	];
	const world = mat4Mul(parentWorld, mat4Compose(opts.pos, q, opts.scale));
	const invWorld = mat4Invert(world);
	if (!invWorld) return;
	const frameW = (_proj$width = proj === null || proj === void 0 ? void 0 : proj.width) !== null && _proj$width !== void 0 ? _proj$width : cellSize;
	const frameH = (_proj$height = proj === null || proj === void 0 ? void 0 : proj.height) !== null && _proj$height !== void 0 ? _proj$height : cellSize;
	const groundY = (_proj$groundY = proj === null || proj === void 0 ? void 0 : proj.groundY) !== null && _proj$groundY !== void 0 ? _proj$groundY : cellSize > 64 ? cellSize * .78 : 29;
	const cosE = (_proj$cosE = proj === null || proj === void 0 ? void 0 : proj.cosE) !== null && _proj$cosE !== void 0 ? _proj$cosE : RIG_COS_E;
	const sinE = (_proj$sinE = proj === null || proj === void 0 ? void 0 : proj.sinE) !== null && _proj$sinE !== void 0 ? _proj$sinE : RIG_SIN_E;
	const bx = opts.shape === "torus" ? ((_opts$torusR = opts.torusR) !== null && _opts$torusR !== void 0 ? _opts$torusR : 2) + 1.15 : 1.05;
	const by = opts.shape === "capsule" ? ((_opts$capLen = opts.capLen) !== null && _opts$capLen !== void 0 ? _opts$capLen : 1) + 1.1 : opts.shape === "torus" ? 1.15 : 1.05;
	const bz = opts.shape === "torus" ? ((_opts$torusR2 = opts.torusR) !== null && _opts$torusR2 !== void 0 ? _opts$torusR2 : 2) + 1.15 : 1.05;
	const yMinL = opts.shape === "capsule" ? -(((_opts$capLen2 = opts.capLen) !== null && _opts$capLen2 !== void 0 ? _opts$capLen2 : 1) * 2 + 1.1) : -by;
	const yMaxL = opts.shape === "capsule" ? 1.1 : by;
	let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
	for (let ix = 0; ix < 2; ix++) {
		const lx = ix ? bx : -bx;
		for (let iy = 0; iy < 2; iy++) {
			const ly = iy ? yMaxL : yMinL;
			for (let iz = 0; iz < 2; iz++) {
				const wp = mat4TransformPoint(world, [
					lx,
					ly,
					iz ? bz : -bz
				]);
				const sx = (frameW * .5 + wp[0]) * ss;
				const sy = (groundY - (wp[1] * cosE - wp[2] * sinE)) * ss;
				if (sx < minX) minX = sx;
				if (sx > maxX) maxX = sx;
				if (sy < minY) minY = sy;
				if (sy > maxY) maxY = sy;
			}
		}
	}
	const W = frameW * ss;
	const H = frameH * ss;
	const x0 = Math.max(0, Math.floor(minX) - 1);
	const x1 = Math.min(W - 1, Math.ceil(maxX) + 1);
	const y0 = Math.max(0, Math.floor(minY) - 1);
	const y1 = Math.min(H - 1, Math.ceil(maxY) + 1);
	if (x0 > x1 || y0 > y1) return;
	out.push({
		shape: opts.shape,
		sq: opts.sq,
		capLen: opts.capLen,
		torusR: opts.torusR,
		headMark: opts.headMark,
		torsoMark: opts.torsoMark,
		mat: opts.mat,
		grp: opts.grp,
		flat: !!opts.flat,
		dry: !!opts.dry,
		invWorld,
		minX: x0,
		maxX: x1,
		minY: y0,
		maxY: y1
	});
}
function addDeclarativePrimitives(out, parentWorld, primitives, palette, nextMatRef, colorMatCache, defaultGroup, cellSize, ss, proj) {
	for (let i = 0; i < primitives.length; i++) {
		var _p$shade, _p$group;
		const p = primitives[i];
		const key = `${p.color}|${(_p$shade = p.shade) !== null && _p$shade !== void 0 ? _p$shade : "ramp"}|${p.outline !== false ? 1 : 0}`;
		let matId = colorMatCache.get(key);
		if (matId === void 0) {
			matId = nextMatRef.id++;
			if (matId >= 254) matId = 253;
			const isFlat = p.shade === "flat";
			palette[matId] = isFlat ? {
				fixed: parseHexRgb(p.color),
				w: 2.5,
				ol: p.outline !== false
			} : {
				ramp: derivePixelRamp(p.color),
				w: 2,
				ol: p.outline !== false
			};
			colorMatCache.set(key, matId);
		}
		const grp = (_p$group = p.group) !== null && _p$group !== void 0 ? _p$group : defaultGroup;
		if (p.shape === "capsule") {
			const r = Math.max(.25, p.size[0]);
			const len = Math.max(.1, p.size[1]);
			pushPrim(out, parentWorld, {
				shape: "capsule",
				pos: p.pos,
				scale: [
					r,
					r,
					r
				],
				rot: p.rot,
				capLen: len * .5 / r,
				mat: matId,
				grp,
				flat: p.shade === "flat"
			}, cellSize, ss, proj);
		} else if (p.shape === "torus") {
			const major = Math.max(.4, p.size[0]);
			const tube = Math.max(.2, p.size[1]);
			pushPrim(out, parentWorld, {
				shape: "torus",
				pos: p.pos,
				scale: [
					tube,
					tube,
					tube
				],
				rot: p.rot,
				torusR: major / tube,
				mat: matId,
				grp,
				flat: p.shade === "flat"
			}, cellSize, ss, proj);
		} else if (p.shape === "cone") pushPrim(out, parentWorld, {
			shape: "cone",
			pos: p.pos,
			scale: [
				p.size[0],
				p.size[1] * .5,
				p.size[2]
			],
			rot: p.rot,
			mat: matId,
			grp,
			flat: p.shade === "flat"
		}, cellSize, ss, proj);
		else if (p.shape === "cylinder") pushPrim(out, parentWorld, {
			shape: "cylinder",
			pos: p.pos,
			scale: [
				p.size[0],
				p.size[1] * .5,
				p.size[2]
			],
			rot: p.rot,
			mat: matId,
			grp,
			flat: p.shade === "flat"
		}, cellSize, ss, proj);
		else pushPrim(out, parentWorld, {
			shape: p.shape === "box" ? "box" : "ellipsoid",
			pos: p.pos,
			scale: p.size,
			rot: p.rot,
			mat: matId,
			grp,
			flat: p.shade === "flat"
		}, cellSize, ss, proj);
	}
}
/** Collect all analytical 3D primitives representing a posed character body + optional scarf, extras & cosmetics. */
function buildBodyPrimitives(state, colors, cosmetics, palette, cellSize, ss) {
	var _B$mats, _MT$torso, _MT$belly, _MT$arm, _MT$leg, _MT$foot, _MT$head, _MT$muzzle, _MT$nose, _MT$earIn, _B$customExtras;
	const out = [];
	const B = state.body;
	const k = state.bones;
	const MT = (_B$mats = B.mats) !== null && _B$mats !== void 0 ? _B$mats : {};
	const CC = B.customColors;
	const isCustom = Boolean(B.customId);
	const GB = B.oneGroup ? GRP.head : GRP.body;
	const nextMatRef = { id: 180 };
	const colorCache = /* @__PURE__ */ new Map();
	const allocColorMat = (hex, fallback, opts) => {
		var _opts$w;
		if (!hex) return fallback;
		const isFlat = (opts === null || opts === void 0 ? void 0 : opts.flat) === true;
		const w = (_opts$w = opts === null || opts === void 0 ? void 0 : opts.w) !== null && _opts$w !== void 0 ? _opts$w : isFlat ? 2.5 : 1;
		const key = `c:${hex}|${isFlat ? "f" : "r"}|${w}`;
		let id = colorCache.get(key);
		if (id === void 0) {
			id = nextMatRef.id++;
			if (id >= 254) id = 253;
			palette[id] = isFlat ? {
				fixed: parseHexRgb(hex),
				w,
				ol: true
			} : {
				ramp: derivePixelRamp(hex),
				w,
				ol: true
			};
			colorCache.set(key, id);
		}
		return id;
	};
	const torsoMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.torso, (_MT$torso = MT.torso) !== null && _MT$torso !== void 0 ? _MT$torso : 1);
	const bellyMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.belly, (_MT$belly = MT.belly) !== null && _MT$belly !== void 0 ? _MT$belly : 2);
	const armMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.arm, (_MT$arm = MT.arm) !== null && _MT$arm !== void 0 ? _MT$arm : 1);
	const legMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.torso, (_MT$leg = MT.leg) !== null && _MT$leg !== void 0 ? _MT$leg : 1);
	const footMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.feet, (_MT$foot = MT.foot) !== null && _MT$foot !== void 0 ? _MT$foot : 11);
	const headMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.head, (_MT$head = MT.head) !== null && _MT$head !== void 0 ? _MT$head : 1);
	const muzzleMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.muzzle, (_MT$muzzle = MT.muzzle) !== null && _MT$muzzle !== void 0 ? _MT$muzzle : 2);
	const maskMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.mask, 2);
	const noseMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.nose, (_MT$nose = MT.nose) !== null && _MT$nose !== void 0 ? _MT$nose : 8, {
		flat: true,
		w: 5.5
	});
	const blushMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.blush, 7, {
		flat: true,
		w: 2.2
	});
	const earOverrideMat = (CC === null || CC === void 0 ? void 0 : CC.ear) ? allocColorMat(CC.ear, 1) : null;
	const earInMat = allocColorMat(CC === null || CC === void 0 ? void 0 : CC.earIn, (_MT$earIn = MT.earIn) !== null && _MT$earIn !== void 0 ? _MT$earIn : 9, {
		flat: true,
		w: 2
	});
	const tailOverrideMat = (CC === null || CC === void 0 ? void 0 : CC.tail) ? allocColorMat(CC.tail, 1) : null;
	const tailTipMat = (CC === null || CC === void 0 ? void 0 : CC.tailTip) ? allocColorMat(CC.tailTip, 2) : null;
	pushPrim(out, k.hips.world, {
		shape: B.torso.sq ? "super" : "ellipsoid",
		sq: B.torso.sq,
		torsoMark: !isCustom && B.key === "K" ? "K" : void 0,
		pos: B.torso.c,
		scale: [
			B.torso.r[0] * state.torsoScale[0],
			B.torso.r[1] * state.torsoScale[1],
			B.torso.r[2] * state.torsoScale[2]
		],
		mat: torsoMat,
		grp: GB
	}, cellSize, ss);
	pushPrim(out, k.hips.world, {
		shape: "ellipsoid",
		pos: B.belly.c,
		scale: [
			B.belly.r[0] * state.bellyScale[0],
			B.belly.r[1] * state.bellyScale[1],
			B.belly.r[2] * state.bellyScale[2]
		],
		mat: bellyMat,
		grp: GB
	}, cellSize, ss);
	for (const s of [1, -1]) {
		const legName = s > 0 ? "legL" : "legR";
		const legGrp = s > 0 ? GRP.legL : GRP.legR;
		const footGrp = s > 0 ? GRP.footL : GRP.footR;
		pushPrim(out, k[legName].world, {
			shape: "capsule",
			pos: [
				0,
				0,
				0
			],
			scale: [
				B.legR,
				B.legR,
				B.legR
			],
			capLen: B.leg * .5 / B.legR,
			mat: legMat,
			grp: legGrp
		}, cellSize, ss);
		pushPrim(out, k[legName].world, {
			shape: "ellipsoid",
			pos: [
				0,
				-B.leg - .3,
				1.1
			],
			scale: [
				2.3,
				1.3,
				2.9
			],
			mat: footMat,
			grp: footGrp
		}, cellSize, ss);
	}
	const tailBones = [
		"tail0",
		"tail1",
		"tail2"
	];
	if (!B.tail.hidden) {
		if (B.tail.tube) {
			const cnt = Math.min(B.tail.tube.length, 3);
			for (let i = 0; i < cnt; i++) {
				const [r, len, mat] = B.tail.tube[i];
				const segMat = i === cnt - 1 && tailTipMat != null ? tailTipMat : tailOverrideMat !== null && tailOverrideMat !== void 0 ? tailOverrideMat : mat;
				pushPrim(out, k[tailBones[i]].world, {
					shape: "capsule",
					pos: [
						0,
						0,
						0
					],
					scale: [
						r,
						r,
						r
					],
					rot: [
						Math.PI * .5,
						0,
						0
					],
					capLen: len * .5 / r,
					mat: segMat,
					grp: i === 0 ? GB : GRP.tail
				}, cellSize, ss);
			}
		} else if (B.tail.segs) {
			const cnt = Math.min(B.tail.segs.length, 3);
			for (let i = 0; i < cnt; i++) {
				const [rx, ry, rz, mat] = B.tail.segs[i];
				const segMat = i === cnt - 1 && tailTipMat != null ? tailTipMat : tailOverrideMat !== null && tailOverrideMat !== void 0 ? tailOverrideMat : mat;
				pushPrim(out, k[tailBones[i]].world, {
					shape: "ellipsoid",
					pos: [
						0,
						0,
						-rz * .75
					],
					scale: [
						rx,
						ry,
						rz
					],
					mat: segMat,
					grp: GRP.tail
				}, cellSize, ss);
			}
		}
	}
	for (const s of [1, -1]) {
		const armName = s > 0 ? "armL" : "armR";
		const armGrp = s > 0 ? GRP.armL : GRP.armR;
		pushPrim(out, k[armName].world, {
			shape: "capsule",
			pos: [
				0,
				0,
				0
			],
			scale: [
				B.arm.r,
				B.arm.r,
				B.arm.r
			],
			capLen: B.arm.len * .5 / B.arm.r,
			mat: armMat,
			grp: armGrp
		}, cellSize, ss);
		pushPrim(out, k[armName].world, {
			shape: "ellipsoid",
			pos: [
				0,
				-B.arm.len - B.arm.r * .1,
				.2
			],
			scale: [
				B.arm.r * 1.25,
				B.arm.r * 1.1,
				B.arm.r * 1.15
			],
			mat: armMat,
			grp: armGrp
		}, cellSize, ss);
		pushPrim(out, k[armName].world, {
			shape: "ellipsoid",
			pos: [
				0,
				-B.arm.len - B.arm.r * .3,
				B.arm.r * 1
			],
			scale: [
				B.arm.r * .7,
				B.arm.r * .6,
				B.arm.r * .4
			],
			mat: 12,
			grp: armGrp,
			flat: true
		}, cellSize, ss);
	}
	if (colors.scarf) {
		var _B$scarfDy2;
		const sy = .5 + B.head.c[1] - B.head.r[1] + ((_B$scarfDy2 = B.scarfDy) !== null && _B$scarfDy2 !== void 0 ? _B$scarfDy2 : .6);
		const rx = B.neckR[0] + .5;
		const rz = B.neckR[1] + .5;
		pushPrim(out, k.chest.world, {
			shape: "torus",
			pos: [
				0,
				sy,
				.4
			],
			scale: [
				1.3,
				1.3,
				1.3 * (rz / rx)
			],
			torusR: rx / 1.3,
			mat: 3,
			grp: GRP.scarf
		}, cellSize, ss);
		pushPrim(out, k.chest.world, {
			shape: "ellipsoid",
			pos: [
				rx * .42,
				sy - .3,
				rz + .8
			],
			scale: [
				1.6,
				1.4,
				1.1
			],
			mat: 3,
			grp: GRP.scarf
		}, cellSize, ss);
		pushPrim(out, k.chest.world, {
			shape: "capsule",
			pos: [
				rx * .48,
				sy - .8,
				rz + .9
			],
			scale: [
				1.05,
				1.05,
				1.05
			],
			rot: [
				.08,
				0,
				.2
			],
			capLen: 1.8,
			mat: 3,
			grp: GRP.scarf
		}, cellSize, ss);
	}
	const H = B.head;
	pushPrim(out, k.head.world, {
		shape: H.sq ? "super" : "ellipsoid",
		sq: H.sq,
		headMark: !isCustom && (B.key === "K" || B.key === "M" || B.key === "G") ? B.key : void 0,
		pos: [
			0,
			0,
			0
		],
		scale: H.r,
		mat: headMat,
		grp: GRP.head
	}, cellSize, ss);
	if (B.mask) pushPrim(out, k.head.world, {
		shape: "ellipsoid",
		pos: B.mask.c,
		scale: B.mask.r,
		mat: maskMat,
		grp: GRP.head
	}, cellSize, ss);
	pushPrim(out, k.head.world, {
		shape: "ellipsoid",
		pos: B.muzzle.c,
		scale: B.muzzle.r,
		mat: muzzleMat,
		grp: GRP.head
	}, cellSize, ss);
	if (B.cheeks) for (const s of [1, -1]) pushPrim(out, k.head.world, {
		shape: "ellipsoid",
		pos: [
			s * B.cheeks.x,
			B.cheeks.y,
			B.cheeks.z
		],
		scale: B.cheeks.r,
		mat: bellyMat,
		grp: GRP.head
	}, cellSize, ss);
	if (B.cowlick) {
		pushPrim(out, k.head.world, {
			shape: "ellipsoid",
			pos: [
				.4,
				H.r[1] + .6,
				1
			],
			scale: [
				1.2,
				2.4,
				1.1
			],
			rot: [
				0,
				0,
				-.45
			],
			mat: headMat,
			grp: GRP.head
		}, cellSize, ss);
		pushPrim(out, k.head.world, {
			shape: "ellipsoid",
			pos: [
				2,
				H.r[1] + 1.2,
				.6
			],
			scale: [
				.9,
				1.9,
				.9
			],
			rot: [
				0,
				0,
				-1.05
			],
			mat: headMat,
			grp: GRP.head
		}, cellSize, ss);
	}
	if (B.tufts) for (const s of [1, -1]) pushPrim(out, k.head.world, {
		shape: "ellipsoid",
		pos: [
			s * B.tufts.x,
			B.tufts.y,
			B.tufts.z
		],
		scale: B.tufts.r,
		rot: [
			0,
			0,
			s * B.tufts.rot
		],
		mat: headMat,
		grp: GRP.head
	}, cellSize, ss);
	if (B.locks) for (const s of [1, -1]) for (const [x, y, z, d, len, r] of B.locks) {
		var _MT$ears$, _MT$ears;
		const dl = Math.hypot(s * d[0], d[1], d[2]) || 1;
		const dir = [
			s * d[0] / dl,
			d[1] / dl,
			d[2] / dl
		];
		pushPrim(out, k.head.world, {
			shape: "cone",
			pos: [
				s * x + dir[0] * len * .3,
				y + dir[1] * len * .3,
				z + dir[2] * len * .3
			],
			scale: [
				r,
				len * .5,
				r
			],
			quat: quatFromUnitVectors(UP_Y, dir),
			mat: (_MT$ears$ = (_MT$ears = MT.ears) === null || _MT$ears === void 0 ? void 0 : _MT$ears[0]) !== null && _MT$ears$ !== void 0 ? _MT$ears$ : headMat,
			grp: GRP.head
		}, cellSize, ss);
	}
	if (!B.noNose) pushPrim(out, k.head.world, {
		shape: "ellipsoid",
		pos: B.nose,
		scale: [
			1.4,
			.65,
			.75
		],
		mat: noseMat,
		grp: GRP.head
	}, cellSize, ss);
	for (const s of [1, -1]) {
		var _BODY_EYES$B$key$stam;
		const ex = s * B.eye.x;
		const ey = B.eye.y;
		const zz = Math.max(0, 1 - (ex / H.r[0]) ** 2 - (ey / H.r[1]) ** 2);
		const ez = H.r[2] * Math.sqrt(zz) + .25;
		pushPrim(out, k.head.world, {
			shape: "ellipsoid",
			pos: [
				ex,
				ey,
				ez
			],
			scale: B.eye.r,
			mat: B.customEyeStyle === "blue" ? BODY_EYES.G.stampEye : !isCustom ? (_BODY_EYES$B$key$stam = BODY_EYES[B.key].stampEye) !== null && _BODY_EYES$B$key$stam !== void 0 ? _BODY_EYES$B$key$stam : 4 : 4,
			grp: GRP.head,
			flat: true
		}, cellSize, ss);
		if (!B.noBlush) {
			const bx = s * B.blush.x;
			const by = B.blush.y;
			const bzz = Math.max(0, 1 - (bx / H.r[0]) ** 2 - (by / H.r[1]) ** 2);
			const bz = H.r[2] * Math.sqrt(bzz) - .1;
			pushPrim(out, k.head.world, {
				shape: "ellipsoid",
				pos: [
					bx,
					by,
					bz
				],
				scale: [
					1.6,
					.9,
					.6
				],
				mat: blushMat,
				grp: GRP.head,
				flat: true
			}, cellSize, ss);
		}
		if (!B.ear.hidden) {
			var _B$ear$tilt;
			const er = B.ear.r;
			const tilt = ((_B$ear$tilt = B.ear.tilt) !== null && _B$ear$tilt !== void 0 ? _B$ear$tilt : 0) * -s;
			const earMat = earOverrideMat !== null && earOverrideMat !== void 0 ? earOverrideMat : MT.ears ? MT.ears[s > 0 ? 0 : 1] : headMat;
			if (B.ear.cone) {
				pushPrim(out, k.head.world, {
					shape: "cone",
					pos: [
						s * B.ear.p[0],
						B.ear.p[1],
						B.ear.p[2]
					],
					scale: [
						er[0],
						er[1] * .5,
						er[2]
					],
					rot: [
						.12,
						0,
						tilt
					],
					mat: earMat,
					grp: GRP.head
				}, cellSize, ss);
				pushPrim(out, k.head.world, {
					shape: "cone",
					pos: [
						s * B.ear.p[0],
						B.ear.p[1] - er[1] * .12,
						B.ear.p[2] + er[2] * .42
					],
					scale: [
						er[0] * .55,
						er[1] * .31,
						.45
					],
					rot: [
						.12,
						0,
						tilt
					],
					mat: earInMat,
					grp: GRP.head,
					flat: true
				}, cellSize, ss);
			} else {
				pushPrim(out, k.head.world, {
					shape: "ellipsoid",
					pos: [
						s * B.ear.p[0],
						B.ear.p[1],
						B.ear.p[2]
					],
					scale: er,
					rot: [
						0,
						0,
						tilt
					],
					mat: earMat,
					grp: GRP.head
				}, cellSize, ss);
				pushPrim(out, k.head.world, {
					shape: "ellipsoid",
					pos: [
						s * (B.ear.p[0] + .1),
						B.ear.p[1] - .1,
						B.ear.p[2] + er[2] * .7
					],
					scale: [
						er[0] * .5,
						er[1] * .5,
						.5
					],
					rot: [
						0,
						0,
						tilt
					],
					mat: earInMat,
					grp: GRP.head,
					flat: true
				}, cellSize, ss);
			}
		}
	}
	if ((_B$customExtras = B.customExtras) === null || _B$customExtras === void 0 ? void 0 : _B$customExtras.length) for (let i = 0; i < B.customExtras.length; i++) {
		const att = B.customExtras[i];
		const boneGrp = att.bone === "head" ? GRP.head : att.bone === "tail0" ? GRP.tail : att.bone === "armL" ? GRP.armL : att.bone === "armR" ? GRP.armR : GB;
		addDeclarativePrimitives(out, k[att.bone].world, att.primitives, palette, nextMatRef, colorCache, boneGrp, cellSize, ss);
	}
	if (state.water > -1e3) pushPrim(out, k.root.world, {
		shape: "torus",
		pos: [
			0,
			state.water + .05,
			1
		],
		scale: [
			.65,
			.65,
			.75
		],
		torusR: 12.5,
		mat: 41,
		grp: GRP.fx,
		flat: true,
		dry: true
	}, cellSize, ss);
	const sockets = getBodySockets(B);
	for (let i = 0; i < state.props.length; i++) {
		var _pr$offset, _pr$scale;
		const pr = state.props[i];
		const sDef = sockets[pr.socket];
		const off = (_pr$offset = pr.offset) !== null && _pr$offset !== void 0 ? _pr$offset : [
			0,
			0,
			0
		];
		const q = pr.rot ? quatFromEuler(pr.rot[0], pr.rot[1], pr.rot[2], "XYZ") : [
			0,
			0,
			0,
			1
		];
		const sc = (_pr$scale = pr.scale) !== null && _pr$scale !== void 0 ? _pr$scale : 1;
		const sockLocal = mat4Compose([
			sDef.localPos[0] + off[0],
			sDef.localPos[1] + off[1],
			sDef.localPos[2] + off[2]
		], q, [
			sc,
			sc,
			sc
		]);
		addDeclarativePrimitives(out, mat4Mul(k[sDef.bone].world, sockLocal), pr.primitives, palette, nextMatRef, colorCache, GRP.prop, cellSize, ss);
	}
	for (let i = 0; i < cosmetics.length; i++) {
		var _cos$primitives, _cos$offset, _cos$scale;
		const cos = cosmetics[i];
		if (!((_cos$primitives = cos.primitives) === null || _cos$primitives === void 0 ? void 0 : _cos$primitives.length)) continue;
		const sDef = sockets[cos.socket];
		const off = (_cos$offset = cos.offset) !== null && _cos$offset !== void 0 ? _cos$offset : [
			0,
			0,
			0
		];
		const q = cos.rot ? quatFromEuler(cos.rot[0], cos.rot[1], cos.rot[2], "XYZ") : [
			0,
			0,
			0,
			1
		];
		const sc = (_cos$scale = cos.scale) !== null && _cos$scale !== void 0 ? _cos$scale : 1;
		const sockLocal = mat4Compose([
			sDef.localPos[0] + off[0],
			sDef.localPos[1] + off[1],
			sDef.localPos[2] + off[2]
		], q, [
			sc,
			sc,
			sc
		]);
		addDeclarativePrimitives(out, mat4Mul(k[sDef.bone].world, sockLocal), cos.primitives, palette, nextMatRef, colorCache, GRP.cosmetic + i, cellSize, ss);
	}
	return out;
}
// src/rig3d/rig-render.ts
const DEFAULT_RIG_COLORS = {
	fur: {
		fur: [
			138,
			90,
			59
		],
		shade: [
			107,
			67,
			41
		]
	},
	belly: [
		241,
		220,
		184
	],
	scarf: [
		255,
		107,
		74
	]
};
function makeFurRamp(fur) {
	return [
		mixRgb(fur.fur, [
			255,
			236,
			200
		], .26),
		fur.fur,
		fur.shade,
		mixRgb(fur.shade, [
			34,
			18,
			34
		], .6)
	];
}
function makeCreamRamp(c) {
	return [
		mixRgb(c, [
			255,
			250,
			235
		], .6),
		c,
		mixRgb(c, [
			150,
			100,
			60
		], .3),
		mixRgb(c, [
			80,
			40,
			10
		], .5)
	];
}
function makeScarfRamp(c) {
	return [
		mixRgb(c, [
			255,
			255,
			235
		], .35),
		c,
		mixRgb(c, [
			150,
			40,
			70
		], .28),
		mixRgb(c, [
			90,
			20,
			50
		], .55)
	];
}
function buildPaletteTable(colors) {
	const F = makeFurRamp(colors.fur);
	const C = makeCreamRamp(colors.belly);
	const S = colors.scarf ? makeScarfRamp(colors.scarf) : makeScarfRamp([
		255,
		107,
		74
	]);
	const table = new Array(256);
	table[1] = {
		ramp: F,
		w: 1,
		ol: true
	};
	table[2] = {
		ramp: C,
		w: 1,
		ol: true
	};
	table[3] = {
		ramp: S,
		w: 1.5,
		ol: true
	};
	table[4] = {
		fixed: [
			46,
			32,
			56
		],
		w: 4.5,
		ol: true
	};
	table[5] = {
		fixed: [
			255,
			255,
			255
		],
		w: 8,
		ol: true
	};
	table[6] = {
		fixed: [
			122,
			104,
			160
		],
		w: 3,
		ol: true
	};
	table[7] = {
		fixed: [
			247,
			148,
			158
		],
		w: 2.2,
		ol: true
	};
	table[8] = {
		fixed: F[3],
		w: 5.5,
		ol: true
	};
	table[9] = {
		ramp: F,
		shift: 1,
		w: 2,
		ol: true
	};
	table[11] = {
		ramp: F,
		shift: 1,
		w: 1,
		ol: true
	};
	table[12] = {
		ramp: C,
		w: 2,
		ol: true
	};
	table[13] = {
		fixed: F[3],
		w: 3,
		ol: true
	};
	table[14] = {
		ramp: [
			[
				255,
				236,
				150
			],
			[
				252,
				205,
				84
			],
			[
				232,
				163,
				48
			],
			[
				150,
				92,
				28
			]
		],
		w: 1,
		ol: true
	};
	table[15] = {
		fixed: [
			240,
			128,
			150
		],
		w: 5.5,
		ol: true
	};
	table[16] = {
		fixed: [
			247,
			172,
			182
		],
		w: 2,
		ol: true
	};
	table[17] = {
		fixed: [
			52,
			84,
			178
		],
		w: 4.5,
		ol: true
	};
	table[18] = {
		ramp: [
			C[1],
			C[1],
			C[1],
			C[3]
		],
		line: [
			84,
			52,
			36
		],
		w: 1,
		ol: true
	};
	table[19] = {
		ramp: [
			F[1],
			F[1],
			F[1],
			F[3]
		],
		w: 1,
		ol: true
	};
	table[41] = {
		fixed: [
			236,
			250,
			255
		],
		w: 3,
		ol: false
	};
	return table;
}
function rasterizePrimitives(prims, palette, opts) {
	var _opts$width, _opts$height, _opts$groundY, _opts$cosE, _opts$sinE, _opts$eyes, _opts$eyeMode, _opts$eyes2;
	const nw = (_opts$width = opts.width) !== null && _opts$width !== void 0 ? _opts$width : opts.cellSize;
	const nh = (_opts$height = opts.height) !== null && _opts$height !== void 0 ? _opts$height : opts.cellSize;
	const ss = opts.ss;
	const W = nw * ss;
	const totalSS = W * (nh * ss);
	const groundY = (_opts$groundY = opts.groundY) !== null && _opts$groundY !== void 0 ? _opts$groundY : 29;
	const cosE = (_opts$cosE = opts.cosE) !== null && _opts$cosE !== void 0 ? _opts$cosE : RIG_COS_E;
	const sinE = (_opts$sinE = opts.sinE) !== null && _opts$sinE !== void 0 ? _opts$sinE : RIG_SIN_E;
	const ssMat = new Uint8Array(totalSS);
	const ssGrp = new Uint8Array(totalSS);
	const ssTau = new Float32Array(totalSS).fill(-1e9);
	const wdy = sinE, wdz = cosE;
	for (let pi = 0; pi < prims.length; pi++) {
		const pr = prims[pi];
		const m = pr.invWorld;
		const ldx = m[4] * wdy + m[8] * wdz;
		const ldy = m[5] * wdy + m[9] * wdz;
		const ldz = m[6] * wdy + m[10] * wdz;
		for (let py = pr.minY; py <= pr.maxY; py++) {
			const sy = groundY - (py + .5) / ss;
			const woy = sy * cosE;
			const woz = -sy * sinE;
			const baseRow = py * W;
			const loyBase = m[4] * woy + m[8] * woz + m[12];
			const lmyBase = m[5] * woy + m[9] * woz + m[13];
			const lnzBase = m[6] * woy + m[10] * woz + m[14];
			for (let px = pr.minX; px <= pr.maxX; px++) {
				const wox = (px + .5) / ss - nw * .5;
				const lox = m[0] * wox + loyBase;
				const loy = m[1] * wox + lmyBase;
				const loz = m[2] * wox + lnzBase;
				const tau = intersectPrimLocal(pr, lox, loy, loz, ldx, ldy, ldz);
				if (tau <= -1e8) continue;
				const idx = baseRow + px;
				if (tau <= ssTau[idx]) continue;
				if (!pr.dry && opts.water > -1e3) {
					if (woy + tau * wdy < opts.water) continue;
				}
				ssTau[idx] = tau;
				ssMat[idx] = pr.headMark || pr.torsoMark ? evalSurfaceMark(pr, lox + tau * ldx, loy + tau * ldy, loz + tau * ldz) : pr.mat;
				ssGrp[idx] = pr.grp;
			}
		}
	}
	const pxCount = nw * nh;
	const mat = new Uint8Array(pxCount);
	const grp = new Uint8Array(pxCount);
	const band = new Uint8Array(pxCount).fill(1);
	const dep = new Float32Array(pxCount).fill(1e9);
	const wt = /* @__PURE__ */ new Float32Array(256);
	const gc = /* @__PURE__ */ new Uint16Array(256);
	for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
		let empty = 0, best = 0, bw = 0, tot = 0;
		const y0 = y * ss, x0 = x * ss;
		for (let sy = 0; sy < ss; sy++) {
			const row = (y0 + sy) * W + x0;
			for (let sx = 0; sx < ss; sx++) {
				var _palette$m$w, _palette$m;
				const m = ssMat[row + sx];
				if (m === 0) {
					empty++;
					continue;
				}
				const w = (_palette$m$w = (_palette$m = palette[m]) === null || _palette$m === void 0 ? void 0 : _palette$m.w) !== null && _palette$m$w !== void 0 ? _palette$m$w : 1;
				wt[m] += w;
				tot += w;
				if (wt[m] > bw) {
					bw = wt[m];
					best = m;
				}
			}
		}
		for (let sy = 0; sy < ss; sy++) {
			const row = (y0 + sy) * W + x0;
			for (let sx = 0; sx < ss; sx++) wt[ssMat[row + sx]] = 0;
		}
		if (best === 0 || tot < empty) continue;
		let bestTau = -1e9, gBest = 0, gg = 0;
		for (let sy = 0; sy < ss; sy++) {
			const row = (y0 + sy) * W + x0;
			for (let sx = 0; sx < ss; sx++) {
				const i = row + sx;
				if (ssMat[i] !== best) continue;
				const g = ssGrp[i];
				if (++gc[g] > gg) {
					gg = gc[g];
					gBest = g;
				}
				if (ssTau[i] > bestTau) bestTau = ssTau[i];
			}
		}
		for (let sy = 0; sy < ss; sy++) {
			const row = (y0 + sy) * W + x0;
			for (let sx = 0; sx < ss; sx++) gc[ssGrp[row + sx]] = 0;
		}
		const k = y * nw + x;
		mat[k] = best;
		grp[k] = gBest;
		dep[k] = (60 - bestTau) * 4;
	}
	if (!((_opts$eyes = opts.eyes) === null || _opts$eyes === void 0 ? void 0 : _opts$eyes.rough)) for (let pass = 0; pass < 2; pass++) {
		const m0 = mat.slice();
		for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
			const k = y * nw + x;
			const nbs = [];
			if (x + 1 < nw && m0[k + 1] && m0[k + 1] !== 41) nbs.push(k + 1);
			if (x > 0 && m0[k - 1] && m0[k - 1] !== 41) nbs.push(k - 1);
			if (y + 1 < nh && m0[k + nw] && m0[k + nw] !== 41) nbs.push(k + nw);
			if (y > 0 && m0[k - nw] && m0[k - nw] !== 41) nbs.push(k - nw);
			if (!m0[k] && nbs.length >= 3) {
				const pick = nbs[0];
				mat[k] = m0[pick];
				grp[k] = grp[pick];
				dep[k] = dep[pick];
			} else if (m0[k] && m0[k] !== 41 && nbs.length <= 1 && pass === 0) {
				mat[k] = 0;
				dep[k] = 1e9;
			}
		}
	}
	if (opts.eyes) stampRigEyes(nw, nh, mat, band, grp, dep, opts.eyes, (_opts$eyeMode = opts.eyeMode) !== null && _opts$eyeMode !== void 0 ? _opts$eyeMode : "open");
	shade2dRig(nw, nh, mat, band, grp, dep, palette, !!((_opts$eyes2 = opts.eyes) === null || _opts$eyes2 === void 0 ? void 0 : _opts$eyes2.seams));
	const rgba = new Uint8ClampedArray(pxCount * 4);
	const setPx = (k, c) => {
		const o = k * 4;
		rgba[o] = c[0];
		rgba[o + 1] = c[1];
		rgba[o + 2] = c[2];
		rgba[o + 3] = 255;
	};
	const lineOf = (m) => {
		var _m$line;
		return (_m$line = m.line) !== null && _m$line !== void 0 ? _m$line : m.ramp ? m.ramp[3] : palette[1].ramp[3];
	};
	const colorOf = (m, b) => {
		var _m$shift, _m$fixed;
		return m.ramp ? m.ramp[Math.min(3, b + ((_m$shift = m.shift) !== null && _m$shift !== void 0 ? _m$shift : 0))] : (_m$fixed = m.fixed) !== null && _m$fixed !== void 0 ? _m$fixed : [
			46,
			32,
			56
		];
	};
	for (let k = 0; k < pxCount; k++) if (mat[k] && palette[mat[k]]) setPx(k, colorOf(palette[mat[k]], band[k]));
	const gap = 6.4;
	for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
		var _palette$mk;
		const k = y * nw + x;
		const mk = mat[k];
		if (!mk || !((_palette$mk = palette[mk]) === null || _palette$mk === void 0 ? void 0 : _palette$mk.ol)) continue;
		let front = -1;
		const nbs = [
			x + 1 < nw ? k + 1 : -1,
			x > 0 ? k - 1 : -1,
			y + 1 < nh ? k + nw : -1,
			y > 0 ? k - nw : -1
		];
		for (let q = 0; q < 4; q++) {
			var _palette$mat$j;
			const j = nbs[q];
			if (j < 0 || !mat[j] || grp[j] === grp[k] || !((_palette$mat$j = palette[mat[j]]) === null || _palette$mat$j === void 0 ? void 0 : _palette$mat$j.ol)) continue;
			if (dep[j] + gap < dep[k] && (front < 0 || dep[j] < dep[front])) front = j;
		}
		if (front >= 0) setPx(k, lineOf(palette[mat[front]]));
	}
	const out = rgba.slice();
	for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
		const k = y * nw + x;
		if (mat[k]) continue;
		let near = -1;
		const nbs = [
			x + 1 < nw ? k + 1 : -1,
			x > 0 ? k - 1 : -1,
			y + 1 < nh ? k + nw : -1,
			y > 0 ? k - nw : -1
		];
		for (let q = 0; q < 4; q++) {
			var _palette$mat$j2;
			const j = nbs[q];
			if (j < 0 || !mat[j] || !((_palette$mat$j2 = palette[mat[j]]) === null || _palette$mat$j2 === void 0 ? void 0 : _palette$mat$j2.ol)) continue;
			if (near < 0 || dep[j] < dep[near]) near = j;
		}
		if (near >= 0) {
			const c = lineOf(palette[mat[near]]);
			const o = k * 4;
			out[o] = c[0];
			out[o + 1] = c[1];
			out[o + 2] = c[2];
			out[o + 3] = 255;
		}
	}
	return {
		width: nw,
		height: nh,
		rgba: out
	};
}
function shade2dRig(nw, nh, mat, band, grp, dep, palette, seams) {
	const pxCount = nw * nh;
	const comp = new Int32Array(pxCount).fill(-1);
	const boxes = [];
	for (let k0 = 0; k0 < pxCount; k0++) {
		if (!mat[k0] || comp[k0] >= 0) continue;
		const id = boxes.length;
		const st = [k0];
		comp[k0] = id;
		let x0 = nw, y0 = nh, x1 = -1, y1 = -1;
		while (st.length) {
			const k = st.pop();
			const x = k % nw, y = k / nw | 0;
			if (x < x0) x0 = x;
			if (x > x1) x1 = x;
			if (y < y0) y0 = y;
			if (y > y1) y1 = y;
			const nbs = [
				x + 1 < nw ? k + 1 : -1,
				x > 0 ? k - 1 : -1,
				y + 1 < nh ? k + nw : -1,
				y > 0 ? k - nw : -1
			];
			for (let q = 0; q < 4; q++) {
				const j = nbs[q];
				if (j >= 0 && comp[j] < 0 && mat[j] === mat[k0] && grp[j] === grp[k0]) {
					comp[j] = id;
					st.push(j);
				}
			}
		}
		boxes.push({
			cx: (x0 + x1 + 1) * .5,
			cy: (y0 + y1 + 1) * .5,
			h: y1 - y0 + 1
		});
	}
	const inside = (k, x, y) => {
		if (x < 0 || y < 0 || x >= nw || y >= nh) return false;
		const j = y * nw + x;
		if (!mat[j]) return false;
		return comp[j] === comp[k] || dep[j] + 4 < dep[k] || seams && grp[j] === grp[k] && Math.abs(dep[j] - dep[k]) <= 4;
	};
	for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
		var _palette$m2;
		const k = y * nw + x;
		const m = mat[k];
		if (!m || !((_palette$m2 = palette[m]) === null || _palette$m2 === void 0 ? void 0 : _palette$m2.ramp)) continue;
		const b = boxes[comp[k]];
		let i = 1;
		if (!inside(k, x, y + 2) || !inside(k, x + 1, y + 1) || !inside(k, x + 2, y + 1)) i = 2;
		else if (x + .5 < b.cx && y + .5 < b.cy - b.h * .15 && inside(k, x - 1, y - 1) && (!inside(k, x - 2, y - 1) || !inside(k, x - 1, y - 2) || !inside(k, x - 2, y - 2))) i = 0;
		band[k] = i;
	}
}
function stampRigEyes(nw, nh, mat, band, grp, dep, eyes, eyeMode) {
	var _eyes$stampEye;
	const pxCount = nw * nh;
	const isEye = (m) => m === 4 || m === 5 || m === 6 || m === 17 || eyes.stampEye !== void 0 && m === eyes.stampEye;
	const seen = new Uint8Array(pxCount);
	const found = [];
	for (let k0 = 0; k0 < pxCount; k0++) {
		if (!isEye(mat[k0]) || seen[k0]) continue;
		const st = [k0], px = [];
		seen[k0] = 1;
		let x0 = nw, x1 = -1, y0 = nh, y1 = -1, d = 1e9;
		while (st.length) {
			const k = st.pop();
			const x = k % nw, y = k / nw | 0;
			px.push(k);
			if (x < x0) x0 = x;
			if (x > x1) x1 = x;
			if (y < y0) y0 = y;
			if (y > y1) y1 = y;
			if (dep[k] < d) d = dep[k];
			for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
				const X = x + dx, Y = y + dy;
				if (X < 0 || Y < 0 || X >= nw || Y >= nh) continue;
				const j = Y * nw + X;
				if (!seen[j] && isEye(mat[j])) {
					seen[j] = 1;
					st.push(j);
				}
			}
		}
		found.push({
			px,
			x0,
			x1,
			y0,
			y1,
			d
		});
	}
	if (!found.length) return;
	let hx = 0, hn = 0;
	for (let k = 0; k < pxCount; k++) if (grp[k] === GRP.head) {
		hx += k % nw;
		hn++;
	}
	hx = hn ? hx / hn : nw * .5;
	const squint = eyeMode === "open" ? "" : eyeMode;
	const stampMat = {
		E: (_eyes$stampEye = eyes.stampEye) !== null && _eyes$stampEye !== void 0 ? _eyes$stampEye : 4,
		H: 5,
		S: 6
	};
	for (const e of found) {
		const w = e.x1 - e.x0 + 1;
		const cx = (e.x0 + e.x1 + 1) * .5;
		const cy = (e.y0 + e.y1 + 1) * .5;
		const isProfile = found.length === 1 && Math.abs(cx - hx) > 2;
		let st;
		if (squint === "happy") st = isProfile ? cx < hx ? [".E", "E."] : ["E.", ".E"] : [".E.", "E.E"];
		else if (squint === "shut") st = isProfile ? ["EE"] : ["EEE"];
		else if (squint === "squeeze") st = isProfile ? cx < hx ? [
			".E",
			"E.",
			".E"
		] : [
			"E.",
			".E",
			"E."
		] : cx < hx ? [
			"E.",
			".E",
			"E."
		] : [
			".E",
			"E.",
			".E"
		];
		else st = w >= eyes.front[0].length ? eyes.front : eyes.side;
		const counts = /* @__PURE__ */ new Map();
		for (let y = e.y0 - 1; y <= e.y1 + 1; y++) for (let x = e.x0 - 1; x <= e.x1 + 1; x++) {
			if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
			const j = y * nw + x;
			if (mat[j] && !isEye(mat[j])) {
				var _counts$get;
				const key = mat[j] * 256 + grp[j];
				counts.set(key, ((_counts$get = counts.get(key)) !== null && _counts$get !== void 0 ? _counts$get : 0) + 1);
			}
		}
		let bestKey = 512 + GRP.head, bestCnt = -1;
		for (const [k, cnt] of counts) if (cnt > bestCnt) {
			bestCnt = cnt;
			bestKey = k;
		}
		const fm = bestKey >> 8, fg = bestKey & 255;
		for (const k of e.px) {
			mat[k] = fm;
			grp[k] = fg;
			band[k] = 1;
		}
		const sw = st[0].length, sh = st.length;
		const X0 = Math.round(cx - sw * .5), Y0 = Math.round(cy - sh * .5);
		for (let r = 0; r < sh; r++) for (let c = 0; c < sw; c++) {
			var _stampMat$ch;
			const ch = st[r][c];
			if (ch === ".") continue;
			const X = X0 + c, Y = Y0 + r;
			if (X < 0 || Y < 0 || X >= nw || Y >= nh) continue;
			const j = Y * nw + X;
			mat[j] = (_stampMat$ch = stampMat[ch]) !== null && _stampMat$ch !== void 0 ? _stampMat$ch : 4;
			band[j] = 1;
			dep[j] = Math.min(dep[j], e.d);
		}
	}
}
function resolveEyeStamp(body, palette) {
	var _BODY_EYES$body$key, _body$customColors;
	let base;
	if (body.customEyeStyle === "otter") base = BODY_EYES.B;
	else if (body.customEyeStyle === "big") base = BODY_EYES.C;
	else if (body.customEyeStyle === "cat") base = BODY_EYES.K;
	else if (body.customEyeStyle === "dot") base = {
		front: ["HE", "EE"],
		side: ["HE", "EE"]
	};
	else if (body.customEyeStyle === "blue") base = BODY_EYES.G;
	else base = (_BODY_EYES$body$key = BODY_EYES[body.key]) !== null && _BODY_EYES$body$key !== void 0 ? _BODY_EYES$body$key : BODY_EYES.B;
	if ((_body$customColors = body.customColors) === null || _body$customColors === void 0 ? void 0 : _body$customColors.eye) {
		palette[252] = {
			fixed: parseHexRgb(body.customColors.eye),
			w: 4.5,
			ol: true
		};
		return {
			...base,
			stampEye: 252
		};
	}
	return base;
}
/** Render any posed `RigPoseState` (+ look colors & optional 3D cosmetics) to a crisp 32x32 RGBA pixel cell. */
function renderRigPose(state, opts) {
	var _opts$cellSize, _opts$ss, _opts$colors, _opts$cosmetics;
	const cellSize = (_opts$cellSize = opts === null || opts === void 0 ? void 0 : opts.cellSize) !== null && _opts$cellSize !== void 0 ? _opts$cellSize : 32;
	const ss = (_opts$ss = opts === null || opts === void 0 ? void 0 : opts.ss) !== null && _opts$ss !== void 0 ? _opts$ss : 2;
	const colors = (_opts$colors = opts === null || opts === void 0 ? void 0 : opts.colors) !== null && _opts$colors !== void 0 ? _opts$colors : DEFAULT_RIG_COLORS;
	const cosmetics = (_opts$cosmetics = opts === null || opts === void 0 ? void 0 : opts.cosmetics) !== null && _opts$cosmetics !== void 0 ? _opts$cosmetics : [];
	const palette = buildPaletteTable(colors);
	const prims = buildBodyPrimitives(state, colors, cosmetics, palette, cellSize, ss);
	const eyes = resolveEyeStamp(state.body, palette);
	const cell = rasterizePrimitives(prims, palette, {
		cellSize,
		ss,
		water: state.water,
		eyes,
		eyeMode: state.eyeMode
	});
	const pixelCosmetics = cosmetics.filter((c) => {
		var _c$primitives;
		return c.pixels && !((_c$primitives = c.primitives) === null || _c$primitives === void 0 ? void 0 : _c$primitives.length);
	});
	if (!pixelCosmetics.length) return cell;
	const dir16 = Math.round((state.yaw / (Math.PI * 2) % 1 + 1) % 1 * 16) & 15;
	const scale = cellSize / 32;
	const out = new Uint8ClampedArray(cell.rgba);
	for (const cos of pixelCosmetics) {
		const sock = projectSocket2D(state, cos.socket);
		if (!sock.visible) continue;
		compositeSpriteRgba(out, cellSize, cellSize, renderCosmeticSprite(cos, dir16, {
			size: 24,
			ss
		}), sock.x * scale, sock.y * scale, sock.behind);
	}
	return {
		width: cellSize,
		height: cellSize,
		rgba: out
	};
}
/** Lazily compile an entire declarative `RigClip` into a horizontal 32x32 RGBA sprite strip for `(body, look, dir16)`. */
function renderRigClipStrip(bodyOrKey, clip, dir16 = 0, opts) {
	var _opts$cellSize2;
	const cellSize = (_opts$cellSize2 = opts === null || opts === void 0 ? void 0 : opts.cellSize) !== null && _opts$cellSize2 !== void 0 ? _opts$cellSize2 : 32;
	const frames = rigClipFrameCount(clip);
	const width = frames * cellSize;
	const rgba = new Uint8ClampedArray(width * cellSize * 4);
	for (let f = 0; f < frames; f++) {
		const cell = renderRigPose(evaluateRigClip(bodyOrKey, clip, clip.loop ? f / frames : frames > 1 ? f / (frames - 1) : 0, dir16), opts);
		for (let y = 0; y < cellSize; y++) {
			const srcOff = y * cellSize * 4;
			const dstOff = (y * width + f * cellSize) * 4;
			rgba.set(cell.rgba.subarray(srcOff, srcOff + cellSize * 4), dstOff);
		}
	}
	return {
		width,
		height: cellSize,
		frames,
		cellSize,
		rgba
	};
}
/** Lazily compile all frames of a built-in animation (`idle`, `walk`, `run`, `swim`, `sit`, ...) for a custom body at `dir16`. */
function renderBodyAnimStrip(bodyOrKey, anim, dir16 = 0, opts) {
	var _opts$cellSize3, _BUILTIN_ANIM_FRAMES$2;
	const cellSize = (_opts$cellSize3 = opts === null || opts === void 0 ? void 0 : opts.cellSize) !== null && _opts$cellSize3 !== void 0 ? _opts$cellSize3 : 32;
	const frames = ((_BUILTIN_ANIM_FRAMES$2 = BUILTIN_ANIM_FRAMES[anim]) !== null && _BUILTIN_ANIM_FRAMES$2 !== void 0 ? _BUILTIN_ANIM_FRAMES$2 : BUILTIN_ANIM_FRAMES.idle).frames;
	const width = frames * cellSize;
	const rgba = new Uint8ClampedArray(width * cellSize * 4);
	for (let f = 0; f < frames; f++) {
		const cell = renderRigPose(evaluateBuiltinPose(bodyOrKey, anim, f, dir16), opts);
		for (let y = 0; y < cellSize; y++) {
			const srcOff = y * cellSize * 4;
			const dstOff = (y * width + f * cellSize) * 4;
			rgba.set(cell.rgba.subarray(srcOff, srcOff + cellSize * 4), dstOff);
		}
	}
	return {
		width,
		height: cellSize,
		frames,
		cellSize,
		rgba
	};
}
/** Render a standalone declarative cosmetic (either 3D primitives or 2D pixel grid) centered at `(size/2, size/2)`. */
function renderCosmeticSprite(cosmetic, dir16 = 0, opts) {
	var _opts$size, _cosmetic$primitives, _opts$ss2, _cosmetic$scale, _cosmetic$offset, _cosmetic$rot, _cosmetic$primitives2;
	const size = (_opts$size = opts === null || opts === void 0 ? void 0 : opts.size) !== null && _opts$size !== void 0 ? _opts$size : 24;
	if (cosmetic.pixels && !((_cosmetic$primitives = cosmetic.primitives) === null || _cosmetic$primitives === void 0 ? void 0 : _cosmetic$primitives.length)) {
		const px = cosmetic.pixels;
		const d = (dir16 % 16 + 16) % 16;
		const useBack = d >= 6 && d <= 10 && px.back;
		const useSide = (d >= 2 && d <= 5 || d >= 11 && d <= 14) && px.side;
		const flipX = d >= 11 && d <= 14;
		const grid = useBack ? px.back : useSide ? px.side : px.front;
		const rgba = new Uint8ClampedArray(size * size * 4);
		const anchorX = flipX ? px.width - px.anchorX : px.anchorX;
		const ox = Math.round(size * .5 - anchorX);
		const oy = Math.round(size * .5 - px.anchorY);
		const rgbCache = /* @__PURE__ */ new Map();
		for (const [k, hex] of Object.entries(px.palette)) rgbCache.set(k, parseHexRgb(hex));
		for (let y = 0; y < px.height; y++) {
			const row = grid[y];
			for (let x = 0; x < px.width; x++) {
				const ch = row[flipX ? px.width - 1 - x : x];
				if (ch === "." || ch === " ") continue;
				const c = rgbCache.get(ch);
				if (!c) continue;
				const dx = ox + x, dy = oy + y;
				if (dx < 0 || dy < 0 || dx >= size || dy >= size) continue;
				const o = (dy * size + dx) * 4;
				rgba[o] = c[0];
				rgba[o + 1] = c[1];
				rgba[o + 2] = c[2];
				rgba[o + 3] = 255;
			}
		}
		return {
			width: size,
			height: size,
			rgba
		};
	}
	const ss = (_opts$ss2 = opts === null || opts === void 0 ? void 0 : opts.ss) !== null && _opts$ss2 !== void 0 ? _opts$ss2 : 2;
	const palette = buildPaletteTable(DEFAULT_RIG_COLORS);
	const nextMatRef = { id: 180 };
	const colorCache = /* @__PURE__ */ new Map();
	const yaw = (dir16 & 15) / 16 * Math.PI * 2;
	const sc = (_cosmetic$scale = cosmetic.scale) !== null && _cosmetic$scale !== void 0 ? _cosmetic$scale : 1;
	const off = (_cosmetic$offset = cosmetic.offset) !== null && _cosmetic$offset !== void 0 ? _cosmetic$offset : [
		0,
		0,
		0
	];
	const r = (_cosmetic$rot = cosmetic.rot) !== null && _cosmetic$rot !== void 0 ? _cosmetic$rot : [
		0,
		0,
		0
	];
	const cosWorld = mat4Mul(mat4Compose([
		0,
		(29 - size * .5) / RIG_COS_E,
		0
	], quatFromEuler(0, yaw, 0, "XYZ"), [
		.93,
		.93,
		.93
	]), mat4Compose(off, quatFromEuler(r[0], r[1], r[2], "XYZ"), [
		sc,
		sc,
		sc
	]));
	const prims = [];
	if ((_cosmetic$primitives2 = cosmetic.primitives) === null || _cosmetic$primitives2 === void 0 ? void 0 : _cosmetic$primitives2.length) addDeclarativePrimitives(prims, cosWorld, cosmetic.primitives, palette, nextMatRef, colorCache, GRP.cosmetic, size, ss);
	return rasterizePrimitives(prims, palette, {
		cellSize: size,
		ss,
		water: -1e4
	});
}
/** Alpha-composite a cosmetic sprite onto a target RGBA buffer at socket pixel `(cx, cy)` (rounded, nearest-neighbor). */
function compositeSpriteRgba(dst, dstW, dstH, src, cx, cy, behind = false) {
	const ox = Math.round(cx - src.width * .5);
	const oy = Math.round(cy - src.height * .5);
	for (let y = 0; y < src.height; y++) {
		const ty = oy + y;
		if (ty < 0 || ty >= dstH) continue;
		for (let x = 0; x < src.width; x++) {
			const tx = ox + x;
			if (tx < 0 || tx >= dstW) continue;
			const so = (y * src.width + x) * 4;
			const sa = src.rgba[so + 3];
			if (sa === 0) continue;
			const doff = (ty * dstW + tx) * 4;
			if (behind && dst[doff + 3] > 0) continue;
			dst[doff] = src.rgba[so];
			dst[doff + 1] = src.rgba[so + 1];
			dst[doff + 2] = src.rgba[so + 2];
			dst[doff + 3] = sa;
		}
	}
}
const DECOR_ELEV_RAD = 26 * Math.PI / 180;
const DECOR_COS_E = Math.cos(DECOR_ELEV_RAD);
const DECOR_SIN_E = Math.sin(DECOR_ELEV_RAD);
/** Render one directional frame (`dir4 ∈ 0..3`) of a declarative `RigDecorPropSpec` (3D primitives or 2D pixel grid). */
function renderDecorPropSprite(spec, dir4 = 0, opts) {
	var _spec$primitives, _opts$ss3, _spec$scale, _spec$offset, _spec$primitives2;
	const w = spec.frameW;
	const h = spec.frameH;
	const d = (Math.floor(dir4) % 4 + 4) % 4;
	if (spec.pixels && !((_spec$primitives = spec.primitives) === null || _spec$primitives === void 0 ? void 0 : _spec$primitives.length)) {
		const px = spec.pixels;
		const grid = d === 2 && px.back ? px.back : (d === 1 || d === 3) && px.side ? px.side : px.front;
		const flipX = d === 3;
		const rgba = new Uint8ClampedArray(w * h * 4);
		const anchorX = flipX ? px.width - px.anchorX : px.anchorX;
		const ox = Math.round(w * .5 - anchorX);
		const oy = Math.round(h - px.height + (px.height - px.anchorY) * .5);
		const rgbCache = /* @__PURE__ */ new Map();
		for (const [k, hex] of Object.entries(px.palette)) rgbCache.set(k, parseHexRgb(hex));
		for (let y = 0; y < px.height; y++) {
			const row = grid[y];
			for (let x = 0; x < px.width; x++) {
				const ch = row[flipX ? px.width - 1 - x : x];
				if (ch === "." || ch === " ") continue;
				const c = rgbCache.get(ch);
				if (!c) continue;
				const dx = ox + x, dy = oy + y;
				if (dx < 0 || dy < 0 || dx >= w || dy >= h) continue;
				const o = (dy * w + dx) * 4;
				rgba[o] = c[0];
				rgba[o + 1] = c[1];
				rgba[o + 2] = c[2];
				rgba[o + 3] = 255;
			}
		}
		return {
			width: w,
			height: h,
			rgba
		};
	}
	const ss = (_opts$ss3 = opts === null || opts === void 0 ? void 0 : opts.ss) !== null && _opts$ss3 !== void 0 ? _opts$ss3 : 2;
	const palette = buildPaletteTable(DEFAULT_RIG_COLORS);
	const nextMatRef = { id: 180 };
	const colorCache = /* @__PURE__ */ new Map();
	const yaw = d * Math.PI * .5;
	const sc = (_spec$scale = spec.scale) !== null && _spec$scale !== void 0 ? _spec$scale : 1;
	const off = (_spec$offset = spec.offset) !== null && _spec$offset !== void 0 ? _spec$offset : [
		0,
		0,
		0
	];
	const groundY = Math.max(4, Math.min(h - 2, spec.baseY - 2));
	const proj = {
		width: w,
		height: h,
		groundY,
		cosE: DECOR_COS_E,
		sinE: DECOR_SIN_E
	};
	const worldM = mat4Mul(mat4Compose([
		0,
		0,
		0
	], quatFromEuler(0, yaw, 0, "XYZ"), [
		sc,
		sc,
		sc
	]), mat4Compose(off, [
		0,
		0,
		0,
		1
	], [
		1,
		1,
		1
	]));
	const prims = [];
	if ((_spec$primitives2 = spec.primitives) === null || _spec$primitives2 === void 0 ? void 0 : _spec$primitives2.length) addDeclarativePrimitives(prims, worldM, spec.primitives, palette, nextMatRef, colorCache, GRP.prop, Math.max(w, h), ss, proj);
	return rasterizePrimitives(prims, palette, {
		cellSize: Math.max(w, h),
		width: w,
		height: h,
		groundY,
		cosE: DECOR_COS_E,
		sinE: DECOR_SIN_E,
		ss,
		water: -1e4
	});
}
/** Compile a 1-dir or 4-dir declarative `RigDecorPropSpec` into a horizontal `(frameW * dirs) × frameH` RGBA spritesheet. */
function renderDecorPropSheet(spec, opts) {
	const dirs = spec.dirs;
	const fw = spec.frameW;
	const fh = spec.frameH;
	const width = fw * dirs;
	const rgba = new Uint8ClampedArray(width * fh * 4);
	for (let d = 0; d < dirs; d++) {
		const cell = renderDecorPropSprite(spec, d, opts);
		for (let y = 0; y < fh; y++) {
			const srcOff = y * fw * 4;
			const dstOff = (y * width + d * fw) * 4;
			rgba.set(cell.rgba.subarray(srcOff, srcOff + fw * 4), dstOff);
		}
	}
	return {
		width,
		height: fh,
		frameW: fw,
		frameH: fh,
		dirs,
		rgba
	};
}
/** Helper for debugging/verification: evaluate rest pose of a built-in or custom body at dir16. */
function renderBodyRestPreview(bodyOrKey, dir16 = 0, colors) {
	return renderRigPose(createRigState(bodyOrKey, (dir16 & 15) / 16 * Math.PI * 2), { colors });
}
export { projectSocket2D as $, validateRigPixelSprite as A, RIG_EYE_MODES as B, validateRigCustomBody as C, rigClipFrameCount as D, evaluateRigClip as E, RIG_CELL_SIZE as F, createRigState as G, RIG_MODEL_SCALE as H, RIG_COSMETIC_SLOTS as I, mat4Invert as J, getBodySockets as K, RIG_COS_E as L, RIG_BONE_NAMES as M, RIG_CAMERA_ELEV_DEG as N, validateRigClip as O, RIG_CAMERA_GROUND_Y as P, projectAllSockets2D as Q, RIG_DUO_VIEW as R, compileCustomBodySpec as S, RIG_PRIMITIVE_SHAPES as T, RIG_SIN_E as U, RIG_LIMITS as V, RIG_SOCKET_NAMES as W, mat4TransformDir as X, mat4Mul as Y, mat4TransformPoint as Z, parseHexRgb as _, renderCosmeticSprite as a, quatMul as at, RIG_BODY_CATEGORIES as b, renderRigClipStrip as c, RIG_BODIES as ct, buildBodyPrimitives as d, RIG_BODY_KEYS as dt, projectWorldPoint2D as et, GRP as f, RIG_BODY_TAIL_STYLES as ft, mixRgb as g, intersectPrimLocal as h, renderBodyRestPreview as i, quatIdentity as it, validateRigPrimitiveList as j, validateRigCosmetic as k, renderRigPose as l, RIG_BODY_ATTACH_BONES as lt, evalSurfaceMark as m, compositeSpriteRgba as n, quatFromEuler as nt, renderDecorPropSheet as o, reachArm as ot, derivePixelRamp as p, rigBodyKeyFromIndex as pt, mat4Compose as q, renderBodyAnimStrip as r, quatFromUnitVectors as rt, renderDecorPropSprite as s, updateRigMatrices as st, DEFAULT_RIG_COLORS as t, quatFromAxisAngle as tt, addDeclarativePrimitives as u, RIG_BODY_EYE_STYLES as ut, BUILTIN_ANIM_FRAMES as v, validateRigDecorProp as w, RIG_DECOR_GROUPS as x, evaluateBuiltinPose as y, RIG_EASE_MODES as z };
