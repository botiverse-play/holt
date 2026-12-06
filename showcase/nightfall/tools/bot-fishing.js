// The showcase for fishing, recorded offline by tools/headless.mjs (`--scenario fishing`): crafting the rod, walking
// to the shore, casting, a bite answered, a fish that gets away, a second catch, and grilling on a fire. Like the
// other bots it is a showcase, not a fair run: it stocks up through the debug API, clears the ground round the
// spot and places the fire, while crafting, walking, casting, striking and cooking go through the game's own code
// paths. `advance()` moves the game on by one frame; the caller decides how (one headless tick).
/** A shore near the survivor: a free tile of land with open sea next to it and a walkable stretch of land behind it. */
export function findShore(g) {
  const p = g.player;
  const w = g.world;
  const ptx = Math.floor(p.x / 40);
  const pty = Math.floor(p.y / 40);
  const cands = [];
  for (let r = 1; r <= 40 && cands.length < 60; r++) {
    for (let oy = -r; oy <= r; oy++) {
      for (let ox = -r; ox <= r; ox++) {
        if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
        const tx = ptx + ox;
        const ty = pty + oy;
        if (tx < 0 || ty < 0 || tx >= 96 || ty >= 96) continue;
        const cx = (tx + 0.5) * 40;
        const cy = (ty + 0.5) * 40;
        if (!w.isLand(cx, cy) || w.blocked[ty * 96 + tx]) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!w.isLand(cx + dx * 40, cy + dy * 40)) cands.push({ cx, cy, dx, dy, d: Math.hypot(cx - p.x, cy - p.y) });
        }
      }
    }
  }
  cands.sort((a, b) => a.d - b.d);
  for (const c of cands) {
    if (w.isLand(c.cx + c.dx * 100, c.cy + c.dy * 100) || w.isLand(c.cx + c.dx * 140, c.cy + c.dy * 140)) continue;
    let back = 0;
    for (; back < 200; back += 10) {
      const x = c.cx - c.dx * (back + 10);
      const y = c.cy - c.dy * (back + 10);
      if (!w.isLand(x, y) || w.blocked[Math.floor(y / 40) * 96 + Math.floor(x / 40)]) break;
    }
    if (back < 150) continue;
    return { stand: [c.cx, c.cy], water: [c.cx + c.dx * 100, c.cy + c.dy * 100], dir: [c.dx, c.dy], back: [c.cx - c.dx * back, c.cy - c.dy * back] };
  }
  return null;
}

export function installFishing(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const w = g.world;
  const slot = (id) => p.inv.findIndex((s) => s && s.itemId === id);
  const struct = (id) => g.structures.find((s) => s.id === id && !s.dead);

  const shore = findShore(g);

  let casts = 0;
  const cast = g.cast.bind(g);
  g.cast = (x, y) => {
    const ok = cast(x, y);
    if (ok) casts++;
    return ok;
  };
  let biteAt = -1; // when the float went under
  let next = 2.6; // when the next cast is ordered
  let cookAt = Infinity; // when the fire is lit
  let last = null;
  const castNow = () => g.setOrder({ kind: 'fish', x: shore.water[0], y: shore.water[1] });

  return () => {
    const t = frame++ / fps;
    if (!shore) {
      advance();
      return t;
    }

    // The spot: open ground round the place the rod is cast from, so that nothing hides the float or the line.
    if (once('setup', t, 0)) {
      for (const n of g.nodes) if (Math.hypot(n.x - shore.stand[0], n.y - shore.stand[1]) < 170) n.gone = true;
      g.debug.teleport(shore.back[0], shore.back[1]);
    }
    if (once('stock', t, 0.4)) { g.debug.give('twigs', 3); g.debug.give('rope', 1); g.debug.give('flint', 1); }
    if (once('craft', t, 1.0)) g.debug.craft('rod');
    if (once('hold', t, 1.9)) g.useSlot(slot('rod'));
    if (once('panel', t, 2.4)) g.ui.showCraft = false; // the recipe was on show long enough

    // The first and the third bite are answered; the second is let go, and the fish gets away.
    const f = g.fishing;
    if (f?.state === 'bite') {
      if (biteAt < 0) biteAt = t;
      if (casts !== 2 && t - biteAt > 0.3) {
        g.strike();
        if (casts === 3) cookAt = t + 1.5;
        else next = t + 1.3;
      }
    } else biteAt = -1;
    if (last?.state === 'bite' && !f && casts === 2) next = t + 1.0;
    last = f;
    if (!f && t >= next && casts < 3) {
      castNow();
      next = Infinity;
    }

    // The catch is grilled on a fire by the shore (one click cooks the whole stack), and one fish is eaten.
    if (t >= cookAt) {
      if (once('fire', t, cookAt)) {
        const stx = Math.floor(shore.stand[0] / 40);
        const sty = Math.floor(shore.stand[1] / 40);
        let placed = false;
        for (let r = 1; r <= 3 && !placed; r++) {
          for (let oy = -r; oy <= r && !placed; oy++) {
            for (let ox = -r; ox <= r && !placed; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || g.whyNot('campfire', stx + ox, sty + oy)) continue;
              placed = g.debug.build('campfire', (stx + ox + 0.5) * 40, (sty + oy + 0.5) * 40);
            }
          }
        }
        g.placing = null;
        const s = struct('campfire');
        if (s) g.setOrder({ kind: 'struct', s });
        cookAt = t + 2.2;
      } else if (once('eat', t, cookAt)) {
        const i = slot('fish_cooked');
        if (i >= 0) g.useSlot(i);
        cookAt = Infinity;
      }
    }

    advance();
    return t;
  };
}
