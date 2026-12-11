// The original's random helpers on a seeded generator, so that a run can be repeated exactly.
//
// MathUtils (Ll8/a;): f(n) = nextInt(n + 1) → 0..n; g(a, b) = a + nextInt(b - a + 1) → a..b;
// e(a, b) = a + nextFloat() * (b - a); d(x) = nextFloat() * x; i(v) = floor(v + 0.5); c() = nextFloat();
// h() = nextBoolean().
// Range (La9/d;): a(t) = a + (b - a) * t; b(t) = a + trunc((b - a) * t); c() = a + trunc((b - a) * rand());
// d() = a + (b - a) * rand(); e() = a + trunc((b - a) * rand()).
// docs/original-behaviour.md, "Reading notes".

/**
 * A generator with the helpers above. `float()` is nextFloat() in [0, 1), `int(n)` is nextInt(n) in 0..n-1
 * (libGDX Random: (int)(nextFloat() * n)); nextBoolean() is nextInt(2) == 0.
 */
export function makeRng(seed = 1) {
  let state = seed >>> 0;
  const float = () => {
    // mulberry32
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n) => Math.floor(float() * n);
  return {
    float,
    int,
    f: (n) => int(n + 1),
    g: (a, b) => a + int(b - a + 1),
    e: (a, b) => a + float() * (b - a),
    d: (x) => float() * x,
    i: (v) => Math.floor(v + 0.5),
    c: () => float(),
    h: () => int(2) === 0,
    state: () => state,
    setState: (s) => {
      state = s >>> 0;
    },
  };
}

/** A Range with the original's five readings. */
export function makeRange(a, b) {
  return {
    a,
    b,
    at: (t) => a + (b - a) * t,
    bt: (t) => a + Math.trunc((b - a) * t),
    c: (rng) => a + Math.trunc((b - a) * rng.float()),
    d: (rng) => a + (b - a) * rng.float(),
    e: (rng) => a + Math.trunc((b - a) * rng.float()),
  };
}
