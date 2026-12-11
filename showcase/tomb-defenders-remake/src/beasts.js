// The animals: for each kind a skeleton of its own, a mesh bound to it, and the same four clips the figures have
// (src/figure.js: idle, walk, attack, down — here `down` is how it lies dead). No engine in here: tools/beast-check.mjs
// runs it in Node, and src/render.js bakes every kind into a crowd, as it does the figures.
//
// The meshes are the remake's own low-poly art, with the outlines and colours of the original's sprites as the
// reference: the black puma, the white rabbit, the red, black and yellow snake, the green kreep on its spider's legs.
//
// A beast is about one cell long, stands on y = 0 and faces +z, its left is +x; src/props.js says how large each
// record's is (its sprite's own scale). `cycle` is how far one cycle of the walk carries it, in its own size.
import { CLIPS, ball, box, keys, local, mid, mul, slab, solid, sub } from './figure.js';

const TAU = Math.PI * 2;
const sin = (p) => Math.sin(TAU * p);
const cos = (p) => Math.cos(TAU * p);

// ---------------------------------------------------------------- the parts

/** A body of rings along z, `[z, y, half width, half height]` each, nose last. */
function loft(bone, rings, tone, cells, sides = 7) {
  const ring = ([z, y, rx, ry]) => Array.from({ length: sides }, (_, i) => {
    const a = ((i + 0.25) / sides) * TAU;
    return [Math.cos(a) * rx, y + Math.sin(a) * ry, z];
  });
  return rings.slice(0, -1).map((lo, k) => {
    const hi = rings[k + 1];
    const a = ring(lo);
    const b = ring(hi);
    const faces = a.map((_, i) => [a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i]]);
    if (k === 0) faces.push(a);
    if (k === rings.length - 2) faces.push(b);
    return [bone, solid(faces, [0, (lo[1] + hi[1]) / 2, (lo[0] + hi[0]) / 2], tone, cells)];
  });
}

/** A rod between two points, thick as `ra` at the first and `rb` at the second. */
function rod(bone, a, b, ra, rb, tone, cells) {
  const d = sub(b, a);
  const len = Math.hypot(...d) || 1;
  const z = d.map((v) => v / len);
  const side = Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let x = cross(side, z);
  const l = Math.hypot(...x);
  x = x.map((v) => v / l);
  const y = cross(z, x);
  const ring = (c, r) => Array.from({ length: 5 }, (_, i) => {
    const t = (i / 5) * TAU;
    return [0, 1, 2].map((k) => c[k] + (x[k] * Math.cos(t) + y[k] * Math.sin(t)) * r);
  });
  const p = ring(a, ra);
  const q = ring(b, rb);
  return [bone, solid([...p.map((_, i) => [p[i], p[(i + 1) % 5], q[(i + 1) % 5], q[i]]), p, q], mid(a, b), tone, cells)];
}

/** A thin sheet through these points (a wing, a fin): `thick` through. */
function sheet(bone, points, thick, axis, tone, cells) {
  const off = [0, 0, 0];
  off[axis] = thick / 2;
  const up = points.map((p) => p.map((v, k) => v + off[k]));
  const down = points.map((p) => p.map((v, k) => v - off[k]));
  const c = [0, 1, 2].map((k) => points.reduce((s, p) => s + p[k], 0) / points.length);
  return [bone, solid([up, down, ...up.map((_, i) => [up[i], up[(i + 1) % up.length], down[(i + 1) % up.length], down[i]])], c, tone, cells)];
}

const LEGS = ['FL', 'FR', 'BL', 'BR'];
const sideOf = (leg) => (leg[1] === 'L' ? 1 : -1);

// ---------------------------------------------------------------- four legs

/**
 * An animal on four legs: `hip` is how high its legs join the body, `front`/`back` where along it, `wide` how far
 * apart, `leg` how thick they are. `gait` is 'trot' or 'hop', `swing` how far its legs swing (radians).
 */
function fourLegged({ hip, front, back, wide, leg, neck, rump, gait = 'trot', swing = 0.5, palette, body, tones }) {
  const knee = hip * 0.5;
  const at = (l) => [sideOf(l) * wide, hip, l[0] === 'F' ? front : back];
  const bones = [
    { name: 'body', parent: -1, at: [0, hip, 0] },
    { name: 'head', parent: 0, at: neck },
    { name: 'tail', parent: 0, at: rump },
    ...LEGS.flatMap((l, i) => [
      { name: `leg${l}`, parent: 0, at: at(l) },
      { name: `shin${l}`, parent: 3 + i * 2, at: [at(l)[0], knee, at(l)[2]] },
    ]),
  ];
  const parts = (t, cells) => [
    ...body(t, cells),
    ...LEGS.flatMap((l) => {
      const [x, y, z] = at(l);
      return [
        rod(`leg${l}`, [x, y + 0.04, z], [x, knee - 0.01, z], leg * 1.25, leg * 0.85, t[tones.leg], cells),
        rod(`shin${l}`, [x, knee + 0.01, z], [x, 0.03, z], leg * 0.85, leg * 0.7, t[tones.foot], cells),
        slab(`shin${l}`, [x, 0.025, z + leg * 0.4], [leg * 1.7, 0.05, leg * 2.4], t[tones.foot], cells),
      ];
    }),
  ];
  /** One leg at `f` of its own cycle: the first half on the ground, carried evenly back; the second through the air. */
  const step = (f, reach) => {
    const u = ((f % 1) + 1) % 1;
    if (u < 0.5) return [Math.asin(Math.sin(reach) * (4 * u - 1)), 0];
    const v = (u - 0.5) * 2;
    return [reach * Math.cos(Math.PI * v), 1.3 * Math.sin(Math.PI * v)];
  };
  const pose = (clip, p) => {
    const rot = {};
    const out = { rot, ground: true, lift: 0 };
    if (clip === 'idle') {
      rot.head = [0.1 + 0.1 * sin(p), 0.3 * sin(p), 0];
      rot.tail = [0.08 * cos(p), 0.35 * sin(2 * p), 0];
      rot.body = [0.012 * sin(p), 0, 0];
    } else if (clip === 'walk') {
      const offset = gait === 'hop' ? { FL: 0, FR: 0, BL: 0.45, BR: 0.45 } : { FL: 0, BR: 0, FR: 0.5, BL: 0.5 };
      for (const l of LEGS) {
        const [a, b] = step(p + offset[l], swing);
        rot[`leg${l}`] = [a, 0, 0];
        rot[`shin${l}`] = [b, 0, 0];
      }
      if (gait === 'hop') {
        out.lift = 0.2 * Math.abs(sin(p / 2)) ** 2;
        rot.body = [0.2 * cos(p), 0, 0];
        rot.head = [-0.15 * cos(p), 0, 0];
      } else {
        rot.body = [0.03 * cos(2 * p), 0.05 * sin(p), 0];
        rot.head = [0.07 * cos(2 * p), -0.05 * sin(p), 0];
      }
      rot.tail = [0.1 * cos(2 * p), 0.3 * sin(p), 0];
    } else if (clip === 'attack') {
      const up = keys(p, [[0, 0], [0.18, -0.5], [0.32, 0.18], [0.6, 0], [1, 0]]);
      rot.body = [up, 0, 0];
      rot.head = [keys(p, [[0, 0], [0.18, -0.35], [0.32, 0.45], [0.6, 0], [1, 0]]), 0, 0];
      for (const l of ['FL', 'FR']) {
        rot[`leg${l}`] = [keys(p, [[0, 0], [0.18, -0.9], [0.32, -0.5], [0.6, 0], [1, 0]]), 0, 0];
        rot[`shin${l}`] = [keys(p, [[0, 0], [0.18, 0.8], [0.32, 0.1], [0.6, 0], [1, 0]]), 0, 0];
      }
      for (const l of ['BL', 'BR']) rot[`leg${l}`] = [-up, 0, 0]; // the hind legs stay upright under the body that rears
    } else {
      rot.body = [0, 0, 1.5];
      rot.head = [0.35, 0, 0.1];
      LEGS.forEach((l, i) => {
        rot[`leg${l}`] = [(l[0] === 'F' ? -0.5 : 0.5) + (i % 2) * 0.25, 0, 0];
        rot[`shin${l}`] = [0.3, 0, 0];
      });
    }
    return out;
  };
  return { palette, bones, parts, pose, cycle: 4 * hip * Math.sin(swing) };
}

const hog = fourLegged({
  hip: 0.26, front: 0.2, back: -0.24, wide: 0.12, leg: 0.05, neck: [0, 0.4, 0.26], rump: [0, 0.46, -0.4], swing: 0.5,
  palette: [['hide', 0xa9692b], ['mane', 0x4d3118], ['leg', 0x8a5422], ['hoof', 0x3a2413], ['tusk', 0xe6d6a2], ['snout', 0x6b3f1b]],
  tones: { leg: 'leg', foot: 'hoof' },
  body: (t, c) => [
    ...loft('body', [[-0.42, 0.4, 0.07, 0.09], [-0.32, 0.39, 0.16, 0.16], [-0.05, 0.38, 0.19, 0.19], [0.18, 0.41, 0.18, 0.2], [0.3, 0.41, 0.13, 0.16]], t.hide, c),
    slab('body', [0, 0.6, 0.06], [0.07, 0.05, 0.46], t.mane, c),
    ...loft('head', [[0.24, 0.41, 0.14, 0.16], [0.38, 0.37, 0.11, 0.12], [0.5, 0.32, 0.06, 0.07]], t.hide, c),
    ...loft('head', [[0.49, 0.32, 0.065, 0.065], [0.56, 0.31, 0.055, 0.055]], t.snout, c),
    rod('head', [0.06, 0.29, 0.47], [0.11, 0.37, 0.54], 0.018, 0.006, t.tusk, c),
    rod('head', [-0.06, 0.29, 0.47], [-0.11, 0.37, 0.54], 0.018, 0.006, t.tusk, c),
    sheet('head', [[0.08, 0.5, 0.3], [0.16, 0.56, 0.28], [0.14, 0.46, 0.33]], 0.025, 2, t.mane, c),
    sheet('head', [[-0.08, 0.5, 0.3], [-0.16, 0.56, 0.28], [-0.14, 0.46, 0.33]], 0.025, 2, t.mane, c),
    rod('tail', [0, 0.46, -0.41], [0, 0.34, -0.48], 0.018, 0.012, t.mane, c),
  ],
});

/** The cat and the dog: lean, long in the leg; `back` is a patch of another colour along the spine. */
const hunter = ({ palette, snout, ears, tail, patch, girth = 1 }) => fourLegged({
  hip: 0.34, front: 0.24, back: -0.26, wide: 0.09, leg: 0.042, neck: [0, 0.46, 0.28], rump: [0, 0.44, -0.36], swing: 0.75,
  palette,
  tones: { leg: 'hide', foot: 'foot' },
  body: (t, c) => [
    ...loft('body', [[-0.38, 0.42, 0.06 * girth, 0.07], [-0.28, 0.4, 0.12 * girth, 0.12], [-0.02, 0.39, 0.11 * girth, 0.11], [0.2, 0.41, 0.13 * girth, 0.15], [0.32, 0.46, 0.09 * girth, 0.11]], t.hide, c),
    ...(patch ? [slab('body', [0, 0.515, -0.06], [0.1, 0.04, 0.4], t.patch, c), slab('body', [0.1, 0.43, -0.02], [0.03, 0.06, 0.22], t.patch, c), slab('body', [-0.1, 0.43, -0.02], [0.03, 0.06, 0.22], t.patch, c)] : []),
    ...loft('head', [[0.28, 0.5, 0.08, 0.09], [0.38, 0.52, 0.095, 0.09], [0.45, 0.5, 0.07, 0.065], [0.45 + snout, 0.475, 0.04, 0.035]], t.hide, c),
    slab('head', [0.045, 0.545, 0.445], [0.028, 0.02, 0.02], t.eye, c),
    slab('head', [-0.045, 0.545, 0.445], [0.028, 0.02, 0.02], t.eye, c),
    sheet('head', [[0.03, 0.58, 0.37], [0.09, 0.57, 0.36], [0.075, 0.58 + ears, 0.35]], 0.025, 2, t.foot, c),
    sheet('head', [[-0.03, 0.58, 0.37], [-0.09, 0.57, 0.36], [-0.075, 0.58 + ears, 0.35]], 0.025, 2, t.foot, c),
    ...tail.slice(0, -1).map((a, i) => rod('tail', a, tail[i + 1], 0.028 - i * 0.004, 0.024 - i * 0.004, t.hide, c)),
  ],
});
const puma = hunter({
  palette: [['hide', 0x46362b], ['foot', 0x261c16], ['eye', 0xd8c24a]],
  snout: 0.06, ears: 0.06, girth: 1.05,
  tail: [[0, 0.44, -0.36], [0, 0.42, -0.52], [0, 0.5, -0.64], [0, 0.6, -0.66]],
});
const wolf = hunter({
  palette: [['hide', 0xa9a282], ['foot', 0x5b5646], ['patch', 0x24242a], ['eye', 0x1c1a18]],
  snout: 0.13, ears: 0.1, girth: 0.95, patch: true,
  tail: [[0, 0.44, -0.36], [0, 0.5, -0.46], [0, 0.66, -0.54]],
});
const rabbit = fourLegged({
  hip: 0.2, front: 0.2, back: -0.14, wide: 0.12, leg: 0.05, neck: [0, 0.4, 0.2], rump: [0, 0.32, -0.34], gait: 'hop', swing: 0.7,
  palette: [['fur', 0xe4e2dd], ['shade', 0xb9b5af], ['eye', 0x241c18], ['ear', 0xd2a9a0]],
  tones: { leg: 'fur', foot: 'shade' },
  body: (t, c) => [
    ...loft('body', [[-0.36, 0.28, 0.1, 0.1], [-0.2, 0.3, 0.22, 0.22], [0.06, 0.3, 0.18, 0.18], [0.22, 0.33, 0.1, 0.12]], t.fur, c),
    ...loft('head', [[0.16, 0.42, 0.11, 0.11], [0.3, 0.44, 0.14, 0.13], [0.44, 0.4, 0.06, 0.06]], t.fur, c),
    slab('head', [0.11, 0.47, 0.34], [0.03, 0.05, 0.05], t.eye, c),
    slab('head', [-0.11, 0.47, 0.34], [0.03, 0.05, 0.05], t.eye, c),
    sheet('head', [[0.02, 0.53, 0.26], [0.1, 0.53, 0.25], [0.15, 0.84, 0.12], [0.07, 0.86, 0.12]], 0.04, 2, t.ear, c),
    sheet('head', [[-0.02, 0.53, 0.26], [-0.1, 0.53, 0.25], [-0.15, 0.84, 0.12], [-0.07, 0.86, 0.12]], 0.04, 2, t.ear, c),
    ball('tail', [0, 0.34, -0.38], 0.08, t.shade, c),
    ball('legBL', [0.16, 0.22, -0.14], 0.12, t.fur, c),
    ball('legBR', [-0.16, 0.22, -0.14], 0.12, t.fur, c),
  ],
});

// ---------------------------------------------------------------- the alligator

const alligator = {
  palette: [['hide', 0x4c4a38], ['ridge', 0x35342a], ['belly', 0xc9b36a], ['eye', 0x17150f]],
  cycle: 0.3,
  bones: [
    { name: 'body', parent: -1, at: [0, 0.12, 0] },
    { name: 'head', parent: 0, at: [0, 0.12, 0.2] },
    { name: 'jaw', parent: 1, at: [0, 0.11, 0.24] },
    { name: 'tail', parent: 0, at: [0, 0.12, -0.2] },
    { name: 'tip', parent: 3, at: [0, 0.11, -0.38] },
    ...LEGS.map((l) => ({ name: `leg${l}`, parent: 0, at: [sideOf(l) * 0.1, 0.11, l[0] === 'F' ? 0.14 : -0.14] })),
  ],
  parts: (t, c) => [
    ...loft('body', [[-0.24, 0.12, 0.09, 0.065], [-0.08, 0.12, 0.125, 0.08], [0.1, 0.12, 0.12, 0.08], [0.22, 0.12, 0.085, 0.065]], t.hide, c),
    slab('body', [0, 0.2, -0.02], [0.05, 0.025, 0.36], t.ridge, c),
    slab('body', [0.06, 0.19, -0.02], [0.025, 0.02, 0.3], t.ridge, c),
    slab('body', [-0.06, 0.19, -0.02], [0.025, 0.02, 0.3], t.ridge, c),
    ...loft('head', [[0.2, 0.13, 0.08, 0.055], [0.3, 0.14, 0.075, 0.045], [0.52, 0.125, 0.045, 0.022]], t.hide, c),
    ball('head', [0.045, 0.18, 0.29], 0.025, t.eye, c),
    ball('head', [-0.045, 0.18, 0.29], 0.025, t.eye, c),
    ...loft('jaw', [[0.22, 0.095, 0.07, 0.025], [0.5, 0.095, 0.042, 0.014]], t.belly, c),
    ...loft('tail', [[-0.4, 0.11, 0.05, 0.045], [-0.22, 0.12, 0.085, 0.06]], t.hide, c),
    ...loft('tip', [[-0.62, 0.1, 0.008, 0.012], [-0.38, 0.11, 0.05, 0.045]], t.hide, c),
    ...LEGS.flatMap((l) => {
      const s = sideOf(l);
      const z = l[0] === 'F' ? 0.14 : -0.14;
      return [rod(`leg${l}`, [s * 0.09, 0.11, z], [s * 0.2, 0.09, z - 0.02], 0.035, 0.028, t.hide, c), rod(`leg${l}`, [s * 0.2, 0.1, z - 0.02], [s * 0.22, 0.015, z + 0.03], 0.027, 0.02, t.ridge, c)];
    }),
  ],
  pose(clip, p) {
    const rot = {};
    if (clip === 'idle') {
      rot.tail = [0, 0.12 * sin(p), 0];
      rot.tip = [0, 0.2 * sin(p - 0.15), 0];
      rot.jaw = [0.06 + 0.06 * sin(p), 0, 0];
    } else if (clip === 'walk') {
      rot.body = [0, 0.14 * sin(p), 0];
      rot.head = [0, -0.16 * sin(p), 0];
      rot.tail = [0, -0.3 * sin(p - 0.12), 0];
      rot.tip = [0, -0.4 * sin(p - 0.28), 0];
      const off = { FL: 0, BR: 0, FR: 0.5, BL: 0.5 };
      for (const l of LEGS) rot[`leg${l}`] = [0, sideOf(l) * 0.55 * cos(p + off[l]), sideOf(l) * 0.4 * Math.max(0, -sin(p + off[l]))];
    } else if (clip === 'attack') {
      rot.head = [keys(p, [[0, 0], [0.18, -0.5], [0.3, 0.05], [1, 0]]), 0, 0];
      rot.jaw = [keys(p, [[0, 0], [0.18, 0.85], [0.3, 0], [1, 0]]), 0, 0];
      rot.tail = [0, keys(p, [[0, 0], [0.2, 0.4], [0.4, -0.3], [1, 0]]), 0];
    } else {
      rot.body = [0, 0, 3];
      rot.head = [0, 0.35, 0];
      rot.jaw = [0.5, 0, 0];
      rot.tail = [0, 0.7, 0];
      rot.tip = [0, 0.9, 0];
    }
    return { rot, ground: true, lift: 0 };
  },
};

// ---------------------------------------------------------------- the snake

const COILS = 9;
const snake = {
  palette: [['red', 0xb81c18], ['black', 0x241a18], ['yellow', 0xd9b657]],
  cycle: 0.5,
  bones: Array.from({ length: COILS }, (_, i) => ({ name: `s${i}`, parent: i - 1, at: [0, 0.06, 0.45 - i * 0.11] })),
  parts: (t, c) => [
    ...loft('s0', [[0.43, 0.06, 0.04, 0.035], [0.49, 0.07, 0.06, 0.045], [0.57, 0.06, 0.03, 0.025]], t.red, c),
    slab('s0', [0, 0.065, 0.46], [0.1, 0.07, 0.025], t.yellow, c),
    slab('s0', [0.03, 0.105, 0.51], [0.02, 0.02, 0.025], t.black, c),
    slab('s0', [-0.03, 0.105, 0.51], [0.02, 0.02, 0.025], t.black, c),
    ...Array.from({ length: COILS }, (_, i) => {
      const z = 0.45 - i * 0.11;
      const r = (k) => 0.048 * Math.min(1, 1.25 - k * 0.1);
      const thick = [r(i), r(i + 1)];
      return [
        ...loft(`s${i}`, [[z - 0.115, 0.055, thick[1], thick[1]], [z, 0.055, thick[0], thick[0]]], i % 2 ? t.black : t.red, c, 6),
        ...loft(`s${i}`, [[z - 0.035, 0.055, thick[0] * 1.06, thick[0] * 1.06], [z - 0.01, 0.055, thick[0] * 1.06, thick[0] * 1.06]], t.yellow, c, 6),
      ];
    }).flat(),
  ],
  pose(clip, p) {
    const rot = {};
    const wave = (i, size, speed) => size * sin(speed * p - i / 5);
    for (let i = 0; i < COILS; i++) {
      if (clip === 'walk') rot[`s${i}`] = [0, i === 0 ? wave(0, 0.35, 1) : wave(i, 0.62, 1), 0];
      else if (clip === 'down') rot[`s${i}`] = [0, i === 0 ? 0.4 : 0.62, 0];
      else rot[`s${i}`] = [0, i === 0 ? 0.15 * sin(p) : 0.5 * sin(i / 5) + 0.06 * sin(p - i / 5), 0];
    }
    if (clip === 'attack') {
      // the head end rises and strikes: the first joint is tipped up, the one behind it takes the tip back
      const up = keys(p, [[0, 0], [0.18, -0.7], [0.3, -0.05], [1, 0]]);
      rot.s0 = [up, 0, 0];
      rot.s1 = [-up * 0.5, rot.s1[1], 0];
      rot.s2 = [-up * 0.5, rot.s2[1], 0];
    }
    return { rot, ground: true, lift: 0 };
  },
};

// ---------------------------------------------------------------- many legs

/** A body carried by legs all round it: `legs` are `[side, angle from the front, reach, knee height]`. */
function manyLegged({ palette, hip, legs, thick, body, extra = [], tone = 'leg', attack, dead, ring = 0.1 }) {
  const bones = [
    { name: 'body', parent: -1, at: [0, hip, 0] },
    ...legs.map(([s, a], i) => ({ name: `leg${i}`, parent: 0, at: [s * Math.sin(a) * ring, hip, Math.cos(a) * ring] })),
    ...extra,
  ];
  return {
    palette, bones, cycle: 0.45,
    parts: (t, c) => [
      ...body(t, c),
      ...legs.flatMap(([s, a, reach, knee], i) => {
        const to = (r, y) => [s * Math.sin(a) * r, y, Math.cos(a) * r];
        return [rod(`leg${i}`, to(ring * 0.7, hip), to(ring + (reach - ring) * 0.45, knee), thick, thick * 0.8, t[tone], c), rod(`leg${i}`, to(ring + (reach - ring) * 0.45, knee), to(reach, 0.01), thick * 0.8, thick * 0.35, t[tone], c)];
      }),
    ],
    pose(clip, p) {
      const rot = {};
      legs.forEach(([s], i) => {
        const f = p + (i % 2) * 0.5;
        if (clip === 'walk') rot[`leg${i}`] = [0, s * 0.38 * cos(f), s * 0.35 * Math.max(0, sin(f))];
        else if (clip === 'idle') rot[`leg${i}`] = [0, 0, s * 0.05 * Math.max(0, sin(p + i / legs.length))];
        else if (clip === 'down') rot[`leg${i}`] = [0, 0, s * -0.5];
      });
      if (clip === 'idle') rot.body = [0.02 * sin(p), 0, 0];
      if (clip === 'walk') rot.body = [0, 0.06 * sin(p), 0.03 * sin(p)];
      if (clip === 'attack') attack(rot, p, legs);
      if (clip === 'down') dead(rot);
      return { rot, ground: true, lift: 0 };
    },
  };
}

const around = (angles, reach, knee) => [1, -1].flatMap((s) => angles.map((a) => [s, a, reach, knee]));
const spider = manyLegged({
  palette: [['leg', 0x2c1a2a], ['body', 0x4a2440], ['mark', 0x7a3f66], ['eye', 0xb33a3a]],
  hip: 0.2, thick: 0.03, legs: around([0.5, 1.15, 1.85, 2.5], 0.52, 0.42),
  body: (t, c) => [
    ...loft('body', [[-0.42, 0.24, 0.05, 0.05], [-0.28, 0.25, 0.15, 0.13], [-0.1, 0.22, 0.12, 0.1], [0.0, 0.2, 0.06, 0.05]], t.body, c),
    slab('body', [0, 0.365, -0.24], [0.06, 0.03, 0.16], t.mark, c),
    ...loft('body', [[-0.02, 0.2, 0.09, 0.08], [0.14, 0.2, 0.08, 0.07], [0.2, 0.19, 0.03, 0.03]], t.body, c),
    slab('body', [0.035, 0.25, 0.17], [0.03, 0.025, 0.02], t.eye, c),
    slab('body', [-0.035, 0.25, 0.17], [0.03, 0.025, 0.02], t.eye, c),
  ],
  attack(rot, p) {
    const up = keys(p, [[0, 0], [0.18, 0.9], [0.32, 0.1], [1, 0]]);
    rot.body = [-up * 0.35, 0, 0];
    rot.leg0 = [-up * 0.5, 0, up];
    rot.leg4 = [-up * 0.5, 0, -up];
  },
  dead(rot) {
    rot.body = [0, 0, 3];
  },
});

const CLAWS = [['clawL', 1], ['clawR', -1]];
const crab = manyLegged({
  palette: [['leg', 0x8f4315], ['shell', 0xb5591c], ['eye', 0x1c120c], ['claw', 0xc96a26]],
  hip: 0.16, thick: 0.035, legs: around([1.1, 1.6, 2.1], 0.46, 0.24), ring: 0.18,
  extra: CLAWS.map(([name, s]) => ({ name, parent: 0, at: [s * 0.2, 0.18, 0.14] })),
  body: (t, c) => [
    ['body', solid(box([0, 0.2, 0], [0.5, 0.1, 0.34]), [0, 0.2, 0], t.shell, c)],
    ['body', solid(box([0, 0.26, -0.01], [0.36, 0.08, 0.24]), [0, 0.26, -0.01], t.claw, c)],
    ball('body', [0.08, 0.3, 0.14], 0.04, t.eye, c),
    ball('body', [-0.08, 0.3, 0.14], 0.04, t.eye, c),
    ...CLAWS.flatMap(([name, s]) => [
      rod(name, [s * 0.2, 0.18, 0.14], [s * 0.36, 0.2, 0.28], 0.04, 0.045, t.leg, c),
      sheet(name, [[s * 0.28, 0.2, 0.26], [s * 0.44, 0.2, 0.28], [s * 0.42, 0.2, 0.48], [s * 0.36, 0.2, 0.38], [s * 0.24, 0.2, 0.46]], 0.1, 1, t.claw, c),
    ]),
  ],
  attack(rot, p) {
    const up = keys(p, [[0, 0], [0.18, 0.8], [0.32, -0.1], [1, 0]]);
    rot.clawL = [-up, 0, 0];
    rot.clawR = [-up, 0, 0];
  },
  dead(rot) {
    rot.body = [0, 0, 3];
  },
});

const kreep = manyLegged({
  palette: [['leg', 0x2b4a17], ['skin', 0x37591f], ['dark', 0x131d0b], ['chest', 0x466b28]],
  hip: 0.2, thick: 0.05, legs: around([0.35, 1.4, 2.4], 0.4, 0.26), ring: 0.1,
  extra: [{ name: 'head', parent: 0, at: [0, 0.68, 0] }],
  body: (t, c) => [
    ...[[0.14, 0.2, 0.13, 0.34], [0.34, 0.11, 0.1, 0.46], [0.44, 0.15, 0.13, 0.6], [0.58, 0.12, 0.1, 0.7]].map(([y, w, d, top], i) => ['body', solid(box([0, (y + top) / 2, 0], [w * 2, top - y, d * 2]), [0, (y + top) / 2, 0], i === 2 ? t.chest : t.skin, c)]),
    ball('head', [0, 0.82, 0.01], 0.16, t.skin, c),
    slab('head', [0.06, 0.85, 0.14], [0.06, 0.06, 0.04], t.dark, c),
    slab('head', [-0.06, 0.85, 0.14], [0.06, 0.06, 0.04], t.dark, c),
    slab('head', [0, 0.74, 0.12], [0.07, 0.035, 0.04], t.dark, c),
  ],
  attack(rot, p) {
    const up = keys(p, [[0, 0], [0.18, 1], [0.32, -0.4], [1, 0]]);
    rot.body = [-up * 0.3, 0, 0];
    rot.head = [-up * 0.4, 0, 0];
    rot.leg0 = [-up * 0.6, 0, Math.max(0, up)];
    rot.leg3 = [-up * 0.6, 0, -Math.max(0, up)];
  },
  dead(rot) {
    rot.body = [-1.4, 0, 0];
    rot.head = [-0.2, 0.4, 0];
  },
});

// ---------------------------------------------------------------- what flies and what swims

const HIGH = 1.5; // how high a bird flies, in its own size
const bird = {
  palette: [['plume', 0x57491a], ['wing', 0x46390f], ['beak', 0xe3a41f], ['eye', 0x15110a]],
  cycle: 1.6,
  bones: [
    { name: 'body', parent: -1, at: [0, HIGH, 0] },
    { name: 'wingL', parent: 0, at: [0.06, HIGH + 0.03, 0.05] },
    { name: 'endL', parent: 1, at: [0.28, HIGH + 0.03, 0.05] },
    { name: 'wingR', parent: 0, at: [-0.06, HIGH + 0.03, 0.05] },
    { name: 'endR', parent: 3, at: [-0.28, HIGH + 0.03, 0.05] },
  ],
  parts: (t, c) => [
    ...loft('body', [[-0.26, HIGH, 0.03, 0.02], [-0.1, HIGH, 0.08, 0.07], [0.1, HIGH, 0.09, 0.08], [0.22, HIGH + 0.04, 0.06, 0.06], [0.3, HIGH + 0.04, 0.05, 0.05]], t.plume, c),
    ...loft('body', [[0.29, HIGH + 0.04, 0.035, 0.035], [0.4, HIGH + 0.02, 0.005, 0.005]], t.beak, c, 5),
    slab('body', [0.045, HIGH + 0.065, 0.27], [0.02, 0.025, 0.025], t.eye, c),
    slab('body', [-0.045, HIGH + 0.065, 0.27], [0.02, 0.025, 0.025], t.eye, c),
    sheet('body', [[-0.04, HIGH, -0.22], [0.04, HIGH, -0.22], [0.13, HIGH, -0.44], [-0.13, HIGH, -0.44]], 0.02, 1, t.wing, c),
    ...[['L', 1], ['R', -1]].flatMap(([n, s]) => [
      sheet(`wing${n}`, [[s * 0.05, HIGH + 0.03, 0.14], [s * 0.28, HIGH + 0.03, 0.18], [s * 0.28, HIGH + 0.03, -0.1], [s * 0.05, HIGH + 0.03, -0.1]], 0.025, 1, t.plume, c),
      sheet(`end${n}`, [[s * 0.28, HIGH + 0.03, 0.18], [s * 0.56, HIGH + 0.03, 0.04], [s * 0.6, HIGH + 0.03, -0.14], [s * 0.28, HIGH + 0.03, -0.1]], 0.02, 1, t.wing, c),
    ]),
  ],
  pose(clip, p) {
    if (clip === 'down') return { rot: { body: [0, 0, 3.0], wingL: [0, 0.3, 0.25], wingR: [0, -0.5, -0.2], endL: [0, 0.4, 0], endR: [0, -0.3, 0] }, ground: true, lift: 0 };
    const beats = { idle: 4, walk: 2, attack: 4 }[clip];
    const f = 0.55 * sin(beats * p);
    const g = 0.4 * sin(beats * p - 0.2);
    const rot = { wingL: [0, 0, f], endL: [0, 0, g], wingR: [0, 0, -f], endR: [0, 0, -g], body: [0, 0, 0.08 * sin(p)] };
    let y = -0.06 * sin(beats * p);
    if (clip === 'attack') {
      const down = keys(p, [[0, 0], [0.25, 1], [0.6, 0], [1, 0]]);
      rot.body = [0.6 * down, 0, 0];
      y -= 0.7 * down;
    }
    return { rot, at: { body: [0, y, 0] } };
  },
};

/** Something that swims: the rings of its body, its fins, and how far its tail swings. */
const swimmer = ({ palette, rings, tail, fins, bones, swing, cycle }) => ({
  palette, cycle,
  bones: [{ name: 'body', parent: -1, at: [0, bones.y, 0] }, { name: 'tail', parent: 0, at: [0, bones.y, bones.tail] }, { name: 'fin', parent: 1, at: [0, bones.y, bones.fin] }],
  parts: (t, c) => [...loft('body', rings, t.back, c), ...loft('tail', tail, t.back, c), ...fins(t, c)],
  pose(clip, p) {
    if (clip === 'down') return { rot: { body: [0, 0, 1.45], tail: [0, 0.25, 0], fin: [0, 0.3, 0] }, ground: true, lift: 0 };
    const k = { idle: [1, 0.5], walk: [1, 1], attack: [2, 1.2] }[clip];
    return {
      rot: {
        body: [clip === 'attack' ? keys(p, [[0, 0], [0.2, -0.4], [0.4, 0.1], [1, 0]]) : 0, swing * 0.3 * k[1] * sin(k[0] * p), 0],
        tail: [0, -swing * k[1] * sin(k[0] * p - 0.15), 0],
        fin: [0, -swing * 1.2 * k[1] * sin(k[0] * p - 0.3), 0],
      },
      at: { body: [0, 0.015 * sin(p), 0] },
    };
  },
});
// The back of both is above the water: the page stands what swims on the water's surface.
const fish = swimmer({
  palette: [['back', 0xb49a68], ['pale', 0xd8cfb4], ['fin', 0x8a6a3c], ['eye', 0x1c1812]],
  bones: { y: 0.06, tail: -0.16, fin: -0.34 }, swing: 0.45, cycle: 0.8,
  rings: [[-0.18, 0.06, 0.07, 0.11], [0.06, 0.07, 0.12, 0.18], [0.28, 0.06, 0.09, 0.13], [0.42, 0.05, 0.03, 0.04]],
  tail: [[-0.38, 0.06, 0.02, 0.04], [-0.17, 0.06, 0.07, 0.11]],
  fins: (t, c) => [
    sheet('fin', [[0, 0.06, -0.32], [0, 0.24, -0.54], [0, 0.08, -0.46], [0, -0.1, -0.54]], 0.025, 0, t.fin, c),
    sheet('body', [[0, 0.22, 0.16], [0, 0.36, -0.06], [0, 0.18, -0.14]], 0.025, 0, t.fin, c),
    sheet('body', [[0.1, 0.02, 0.16], [0.26, 0, 0.02], [0.1, 0, 0.04]], 0.025, 1, t.pale, c),
    sheet('body', [[-0.1, 0.02, 0.16], [-0.26, 0, 0.02], [-0.1, 0, 0.04]], 0.025, 1, t.pale, c),
    ball('body', [0.085, 0.1, 0.3], 0.025, t.eye, c),
    ball('body', [-0.085, 0.1, 0.3], 0.025, t.eye, c),
  ],
});
const shark = swimmer({
  palette: [['back', 0x2f5f9c], ['belly', 0xc2cfda], ['fin', 0x264f85], ['eye', 0x10141a]],
  bones: { y: 0.04, tail: -0.14, fin: -0.42 }, swing: 0.3, cycle: 1.4,
  rings: [[-0.16, 0.04, 0.09, 0.09], [0.1, 0.05, 0.14, 0.13], [0.34, 0.04, 0.11, 0.1], [0.52, 0.04, 0.03, 0.03]],
  tail: [[-0.46, 0.04, 0.02, 0.03], [-0.15, 0.04, 0.09, 0.09]],
  fins: (t, c) => [
    sheet('fin', [[0, 0.04, -0.4], [0, 0.28, -0.62], [0, 0.06, -0.5], [0, -0.08, -0.58]], 0.025, 0, t.fin, c),
    sheet('body', [[0, 0.15, 0.14], [0, 0.36, -0.06], [0, 0.14, -0.08]], 0.03, 0, t.fin, c),
    sheet('body', [[0.11, 0.03, 0.22], [0.4, -0.01, 0.0], [0.11, 0.02, 0.06]], 0.03, 1, t.fin, c),
    sheet('body', [[-0.11, 0.03, 0.22], [-0.4, -0.01, 0.0], [-0.11, 0.02, 0.06]], 0.03, 1, t.fin, c),
    ...loft('body', [[-0.1, -0.04, 0.06, 0.04], [0.3, -0.03, 0.09, 0.05]], t.belly, c),
    ball('body', [0.1, 0.08, 0.38], 0.02, t.eye, c),
    ball('body', [-0.1, 0.08, 0.38], 0.02, t.eye, c),
  ],
});

const BEES = 7;
const bees = {
  palette: [['bee', 0xc9b52e], ['band', 0x2a2410], ['wing', 0x86c6d8]],
  cycle: 1.2,
  bones: [{ name: 'body', parent: -1, at: [0, 0.7, 0] }, ...Array.from({ length: BEES }, (_, i) => ({ name: `bee${i}`, parent: 0, at: [0, 0.7, 0] }))],
  parts: (t, c) => Array.from({ length: BEES }, (_, i) => [
    ...loft(`bee${i}`, [[-0.06, 0.7, 0.015, 0.015], [-0.02, 0.7, 0.035, 0.035], [0.05, 0.7, 0.025, 0.025]], t.bee, c, 5),
    slab(`bee${i}`, [0, 0.7, -0.015], [0.075, 0.075, 0.02], t.band, c),
    sheet(`bee${i}`, [[0, 0.735, 0.01], [0.09, 0.76, 0], [0.07, 0.755, -0.06]], 0.01, 1, t.wing, c),
    sheet(`bee${i}`, [[0, 0.735, 0.01], [-0.09, 0.76, 0], [-0.07, 0.755, -0.06]], 0.01, 1, t.wing, c),
  ]).flat(),
  pose(clip, p) {
    const rot = {};
    const at = {};
    const tight = clip === 'attack' ? 0.6 : 1;
    for (let i = 0; i < BEES; i++) {
      const turns = i % 2 ? 1 : -2; // whole turns, so that the clip comes round
      const a = TAU * (turns * p + i / BEES);
      const r = (0.18 + 0.05 * (i % 3)) * tight;
      at[`bee${i}`] = [Math.sin(a) * r, 0.16 * Math.sin(TAU * (p + i * 0.37)) + (i - 3) * 0.04, Math.cos(a) * r];
      rot[`bee${i}`] = [0, a + (turns > 0 ? Math.PI / 2 : -Math.PI / 2), 0];
    }
    return { rot, at };
  },
};

// ---------------------------------------------------------------- built

export const BEASTS = { hog, puma, wolf, rabbit, alligator, snake, spider, crab, kreep, bird, fish, shark, bees };
// how high the middle of each one's body is, in its own size: where an effect on it starts and a tap finds it
const MIDDLE = { hog: 0.35, puma: 0.38, wolf: 0.38, rabbit: 0.35, alligator: 0.15, snake: 0.1, spider: 0.22, crab: 0.2, kreep: 0.5, bird: HIGH, fish: 0.1, shark: 0.12, bees: 0.7 };
for (const kind of Object.keys(BEASTS)) BEASTS[kind].middle = MIDDLE[kind];
export const BEAST_KINDS = Object.keys(BEASTS);

/**
 * One kind's mesh in its bind pose, as src/figure.js's buildFigure gives a figure's, with the number of its bones,
 * the matrices of its clips (`evaluate`, as bakeSkinnedCrowd3D asks for them) and its walk's `cycle`.
 */
export function buildBeast(kind) {
  const beast = BEASTS[kind];
  if (!beast) throw new Error(`there is no beast "${kind}"`);
  const index = Object.fromEntries(beast.bones.map((b, i) => [b.name, i]));
  const tones = Object.fromEntries(beast.palette.map(([name], i) => [name, i]));
  const vertices = [];
  const indices = [];
  const jointIndices = [];
  const jointWeights = [];
  for (const [name, part] of beast.parts(tones, beast.palette.length)) {
    if (index[name] === undefined) throw new Error(`${kind}: a part hangs on "${name}", which is no bone`);
    const base = vertices.length / 8;
    for (const v of part.vertices) vertices.push(v);
    for (const i of part.indices) indices.push(base + i);
    for (let v = 0; v < part.vertices.length / 8; v++) {
      jointIndices.push(index[name], 0, 0, 0);
      jointWeights.push(1, 0, 0, 0);
    }
  }
  const { bones } = beast;

  /** The skinning matrices (world · inverse bind) of every bone at `phase` of a clip. */
  const matrices = (clip, phase) => {
    const pose = beast.pose(CLIPS[clip].name, phase);
    const world = [];
    bones.forEach((b, j) => {
      const p = b.parent < 0 ? [0, 0, 0] : bones[b.parent].at;
      const off = pose.at?.[b.name] ?? [0, 0, 0];
      const r = pose.rot[b.name] ?? [0, 0, 0];
      const l = local(b.at[0] - p[0] + off[0], b.at[1] - p[1] + off[1], b.at[2] - p[2] + off[2], r[0], r[1], r[2]);
      world[j] = b.parent < 0 ? l : mul(world[b.parent], l);
    });
    const skins = world.map((m, j) => {
      const at = bones[j].at;
      const s = Float32Array.from(m);
      for (let k = 0; k < 3; k++) s[12 + k] = m[12 + k] - (m[k] * at[0] + m[4 + k] * at[1] + m[8 + k] * at[2]);
      return s;
    });
    if (pose.ground) {
      // what walks or lies touches the ground with whatever of it is lowest
      let low = Infinity;
      for (let v = 0; v < vertices.length / 8; v++) {
        const s = skins[jointIndices[v * 4]];
        low = Math.min(low, s[1] * vertices[v * 8] + s[5] * vertices[v * 8 + 1] + s[9] * vertices[v * 8 + 2] + s[13]);
      }
      for (const s of skins) s[13] += pose.lift - low;
    }
    return skins;
  };
  let held = { key: '', skins: null }; // the bake asks bone by bone: a pose is worked out once
  const evaluate = (clip, _timeSec, phase, joint, out) => {
    const key = `${clip}@${phase}`;
    if (held.key !== key) held = { key, skins: matrices(clip, phase) };
    out.set(held.skins[joint]);
  };
  return {
    geometry: { vertices: new Float32Array(vertices), indices: new Uint32Array(indices), version: 1 },
    jointIndices: new Uint16Array(jointIndices),
    jointWeights: new Float32Array(jointWeights),
    palette: beast.palette.map(([, hex]) => hex),
    scale: 1,
    bones: bones.length,
    cycle: beast.cycle,
    evaluate,
  };
}
