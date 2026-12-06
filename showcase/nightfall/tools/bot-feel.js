// The showcase for how the game answers a click on a map that is not crowded, recorded offline by
// tools/headless.mjs (`--scenario feel`): two clicks on open ground (each is heard at once and leaves its ring where
// the order was given), a click on twigs (picked up), a click on a tree with no axe (refused on the spot, with the
// reason), and the same tree once an axe is in the pack (chopped).
// Like the other bots it is a showcase, not a fair run: the creatures near the start are cleared and the axe is given
// through the debug API, while every click goes through the game's own pointer handling.
export function installFeel(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const T = 40;
  const tmp = { x: 0, y: 0 };
  const click = (sx, sy) => g.onPointerDown({ x: sx * g.dpr, y: sy * g.dpr, button: 0, event: { pointerType: 'mouse' } });
  const clickGround = (x, y) => {
    g.cam25.worldToScreen(x, y, 0, tmp);
    click(tmp.x, tmp.y);
  };
  // Open ground `d` tiles from the survivor that a click reaches (nothing stands in front of it).
  const openSpot = (d) => {
    const w = g.world;
    const px = Math.floor(p.x / T);
    const py = Math.floor(p.y / T);
    for (const [dx, dy] of [[d, 0], [d, d], [0, d], [-d, d], [-d, 0], [-d, -d], [0, -d], [d, -d]]) {
      const tx = px + dx;
      const ty = py + dy;
      if (!w.tileOk(tx, ty, true) || w.nodes.some((n) => !n.gone && n.tx === tx && n.ty === ty)) continue;
      g.cam25.worldToScreen((tx + 0.5) * T, (ty + 0.5) * T, 0, tmp);
      if (g.pickAt(tmp.x, tmp.y)) continue;
      return [(tx + 0.5) * T, (ty + 0.5) * T];
    }
    return null;
  };
  // The nearest thing of a kind that a click on the middle of it picks.
  const nearest = (type) => {
    const list = g.nodes.filter((n) => n.type === type && !n.gone && !n.empty)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 40);
    for (const n of list) {
      const f = g.spriteSize(g.nodeFrame(n));
      g.cam25.worldToScreen(n.x, n.y, 0, tmp);
      const sx = tmp.x;
      const sy = tmp.y - f.h * 0.4;
      const hit = g.pickAt(sx, sy);
      if (hit && hit.kind === 'node' && hit.node === n) return { sx, sy };
    }
    return null;
  };

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.3)) {
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4 && Math.hypot(g.zpos.x[s] - p.x, g.zpos.y[s] - p.y) < 420) g.killMob(s, true);
    }
    if (once('walk1', t, 1.0)) { const s = openSpot(4); if (s) clickGround(s[0], s[1]); }
    if (once('walk2', t, 3.2)) { const s = openSpot(4); if (s) clickGround(s[0], s[1]); }
    if (once('twigs', t, 5.4)) { const h = nearest('twigs'); if (h) click(h.sx, h.sy); }
    if (once('tree', t, 8.0)) { const h = nearest('tree_a'); if (h) click(h.sx, h.sy); }
    if (once('axe', t, 9.8)) g.debug.give('axe', 1);
    if (once('chop', t, 10.4)) { const h = nearest('tree_a'); if (h) click(h.sx, h.sy); }
    advance();
    return t;
  };
}
