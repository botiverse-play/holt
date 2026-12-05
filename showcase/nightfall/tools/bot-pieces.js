// The showcase for the building pieces, recorded offline by tools/headless.mjs (`--scenario pieces`): a camp put
// together from a palisade with a gate, a plank floor, a stone path and a run of fence. The survivor walks out
// through the gate and back with two companions behind, then the dead come at the fence and break it.
// Like the other bots it is a showcase, not a fair run: it stocks up through the debug API, clears the ground round
// the spot, builds the camp by hand and brings the dead in on cue, while the gate, the companions' own way through
// it, the pace of the walk on the path and the breaking of the fence go through the game's own code paths.
export function installPieces(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const home = { x: p.x, y: p.y };
  const hx = Math.floor(home.x / 40);
  const hy = Math.floor(home.y / 40);
  // Tiles are addressed by their offset from the survivor's own tile: +x is up the screen to the right, +y down it.
  const centre = (dx, dy) => [(hx + dx + 0.5) * 40, (hy + dy + 0.5) * 40];
  const build = (id, dx, dy) => {
    if (g.whyNot(id, hx + dx, hy + dy)) return null;
    g.debug.build(id, (hx + dx + 0.5) * 40, (hy + dy + 0.5) * 40);
    return g.structures[g.structures.length - 1];
  };
  const go = (dx, dy) => {
    const [x, y] = centre(dx, dy);
    g.setOrder({ kind: 'move', x, y });
  };
  const dead = [];

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0)) {
      g.ui.showCraft = false;
      g.nightSpawned = 5; // the day's wave is not wanted here
      for (const n of g.nodes) if (Math.hypot(n.x - home.x, n.y - home.y) < 440) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      // Two runs of palisade meeting at the back, with a gate in the one on the left.
      for (let dx = -3; dx <= 3; dx++) build(dx === 0 ? 'door' : 'wall', dx, -3);
      for (let dy = -2; dy <= 3; dy++) build('wall', 3, dy);
      // A plank floor by the fire.
      for (const [dx, dy] of [[1, -2], [2, -2], [1, -1], [2, -1]]) build('floor', dx, dy);
      build('campfire', 2, 0);
      // A stone path from the gate to the front.
      for (let dy = -2; dy <= 4; dy++) build('path', 0, dy);
      // The fence: down the left side, then across the front with a gap where the path goes through.
      for (let dy = -1; dy <= 3; dy++) build('fence', -2, dy);
      for (const dx of [-1, 1, 2]) build('fence', dx, 3);
      g.placing = null;
      g.debug.give('spear', 1);
      g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'spear'));
      for (const [dx, dy] of [[-1, 0], [1, 1]]) {
        const [x, y] = centre(dx, dy);
        g.debug.recruit(g.zworld.entityAt(g.zworld.slotOf(g.debug.spawnMob('villager', x, y))));
      }
      [p.x, p.y] = centre(0, 0);
      g.movePlayer(0, 0);
    }
    if (once('out', t, 1)) go(0, -5);
    if (once('back', t, 5)) go(0, 0);
    if (once('front', t, 7.5)) go(0, 4);
    if (once('night', t, 10)) {
      g.debug.skipTo('night');
      g.nightSpawned = 999; // the night brings its own wave: this one is placed by hand
      go(0, 1);
    }
    if (once('dead', t, 11)) {
      // Two brutes and three of the dead come at the fence on the left, two more at the palisade on the right.
      for (const [kind, dx, dy] of [['zombie_brute', -4, 0], ['zombie_brute', -4, 2], ['zombie', -4, 1], ['zombie', -5, 0], ['zombie', -5, 2], ['zombie', 5, -1], ['zombie', 5, 1]]) {
        dead.push(g.zworld.slotOf(g.debug.spawnMob(kind, ...centre(dx, dy))));
      }
    }
    // The dead are many and the showcase is short: they are not here to bite, only to break what they touch.
    for (const s of dead) if (s < g.zworld.count) g.zstat.cd[s] = 1e9;
    // With the dead at hand the survivor fights, as they would.
    if (t > 13) {
      let best = -1;
      let bd = 90;
      for (const s of dead) {
        if (s >= g.zworld.count || g.zstat.hp[s] <= 0) continue;
        const d = Math.hypot(g.zpos.x[s] - p.x, g.zpos.y[s] - p.y);
        if (d < bd) { bd = d; best = s; }
      }
      if (best >= 0 && g.zworld.alive(g.zworld.entityAt(best))) g.setOrder(g.mobOrder(g.zworld.entityAt(best)));
    }
    advance();
    return t;
  };
}
