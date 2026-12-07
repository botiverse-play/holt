// The showcase for crossing the sea, recorded offline by tools/headless.mjs (`--scenario sea`): four bridge sections
// laid from the shore out over the sea, the survivor walking to the end while the dead tear at the first section and
// cannot follow, a raft carrying him out past the bridge, a shark coming for him when he swims and biting, and the
// spear that kills it from the bank.
// Like the other bots it is a showcase, not a fair run: the place is found and cleared through the debug API, the
// shark is called at once, and the dead are taken away when the survivor leaves, so that the clip shows each thing in turn.
export function installSea(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[sea] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const w = g.world;
  const T = 40;
  const N = Math.round(Math.sqrt(w.biome.length));
  const sea = (tx, ty) => tx < 0 || ty < 0 || tx >= N || ty >= N || w.biome[ty * N + tx] === 0;
  // A land tile with eight tiles of water straight out, the fifth of them deep: the shore the bridge starts from.
  let s = null;
  for (let ty = 8; ty < N - 8 && !s; ty++) {
    for (let tx = 8; tx < N - 8 && !s; tx++) {
      if (sea(tx, ty)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let ok = true;
        for (let k = 1; k <= 9 && ok; k++) if (!sea(tx + k * dx, ty + k * dy)) ok = false;
        if (ok && g.deepWater((tx + 5 * dx + 0.5) * T, (ty + 5 * dy + 0.5) * T)) { s = { tx, ty, dx, dy }; break; }
      }
    }
  }
  if (!s) throw new Error('no shore with deep water on this map');
  /** The middle of the k-th tile out from the shore tile (k < 0 is inland). */
  const tile = (k) => [(s.tx + k * s.dx + 0.5) * T, (s.ty + k * s.dy + 0.5) * T];
  const hand = (id) => {
    const i = p.inv.findIndex((x) => x && x.itemId === id);
    if (i >= 0 && p.hand !== i) g.useSlot(i);
    return i >= 0;
  };
  let zombie = -1;
  /** How many tiles out from the shore tile something at (x, y) is. */
  const out = (x, y) => ((x / T - s.tx - 0.5) * s.dx + (y / T - s.ty - 0.5) * s.dy).toFixed(1);
  const where = () => `he is ${out(p.x, p.y)} tiles out${p.swim ? (p.raft ? ', on the raft' : ', swimming') : ''}${zombie >= 0 && g.zworld.alive(g.zworld.entityAt(zombie)) ? `; the zombie is ${out(g.zpos.x[zombie], g.zpos.y[zombie])} out` : ''}`;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.ui.showCraft = false;
      g.nightSpawned = 999; // daylight throughout: no wave
      for (const n of g.nodes) if (Math.hypot(n.x - tile(0)[0], n.y - tile(0)[1]) < 320) g.removeNode(n);
      for (let i = g.zworld.count - 1; i >= 0; i--) if (g.zstat.mode[i] < 4) g.killMob(i, true);
      p.x = tile(0)[0];
      p.y = tile(0)[1];
      g.movePlayer(0, 0);
      g.debug.give('bridge', 4);
      g.debug.give('raft', 1);
      g.debug.give('spear', 1);
      mark(`the shore at ${s.tx},${s.ty}, the sea to ${s.dx},${s.dy}`);
    }
    for (let k = 1; k <= 4; k++) {
      if (once(`bridge${k}`, t, 0.6 + k * 0.8)) {
        g.debug.build('bridge', ...tile(k));
        g.placing = null;
        mark(`bridge section ${k} laid`);
      }
    }
    if (once('zombie', t, 4.2)) {
      zombie = g.zworld.slotOf(g.debug.spawnMob('zombie', ...tile(-1.6)));
      mark('a zombie comes to the shore');
    }
    if (once('walk', t, 4.6)) {
      g.setOrder({ kind: 'move', x: tile(4)[0], y: tile(4)[1] });
      mark(`he walks to the end of the bridge; ${where()}`);
    }
    if (once('at8', t, 8.0)) mark(where());
    if (once('raft', t, 9.6)) {
      hand('raft');
      g.setOrder({ kind: 'sail', x: tile(8)[0], y: tile(8)[1] });
      mark(`the raft in hand: a sail order out past the bridge; ${where()}`);
    }
    if (once('swim', t, 12.0)) {
      p.hand = -1; // the raft put away: he swims
      g.sharkCalm = 0;
      if (zombie >= 0 && g.zworld.alive(g.zworld.entityAt(zombie))) g.killMob(zombie, true);
      mark(`the raft put away: he swims, and a shark comes; ${where()}`);
    }
    if (once('bite1', t, 14.7)) mark(`first bite: hp ${Math.round(p.hp)}`);
    if (once('bite2', t, 16.7)) mark(`second bite: hp ${Math.round(p.hp)}`);
    if (once('back', t, 16.9)) {
      g.setOrder({ kind: 'move', x: tile(4)[0], y: tile(4)[1] }); // back to the end of the bridge: the dead cannot follow him there
      mark(`he swims back to the end of the bridge; ${where()}`);
    }
    if (once('spear', t, 19.3)) {
      const sh = g.sharks[0];
      hand('spear');
      if (sh) g.setOrder({ kind: 'shark', shark: sh });
      mark(`the spear in hand: the shark ${sh ? `${sh.state}, ${Math.round(Math.hypot(sh.x - p.x, sh.y - p.y))} px off` : 'is gone'}`);
    }
    if (once('end', t, 23.0)) mark(`the shark ${g.sharks[0]?.state ?? 'is gone'}; hp ${Math.round(p.hp)}; raw meat in the pack ${g.countItem('raw_meat')}`);
    advance();
  };
}
