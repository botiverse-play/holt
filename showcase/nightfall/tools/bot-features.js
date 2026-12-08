// The showcase bot for the 0.11 features, recorded by tools/record.mjs (`--clips features:24`): the title screen and
// its language switch, a swim, a hunt (boar, wolf, crocodile) that shows the hit feel, and a corn plot from planting
// to harvest. Like bot.js it is a showcase, not a fair run: it uses the debug API to stock up and to place things,
// while moving, fighting, planting and harvesting go through the game's own code paths. `advance()` moves the game
// on by one frame; the caller decides how.
import { MOBS } from '../src/data.js';

export function installBot(g, fps, advance) {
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
  const give = (list) => { for (const [id, n] of list) g.debug.give(id, n); };
  // The nearest free land tile to a point: animals and buildings never start in the sea or inside a tree.
  const free = (x, y) => {
    const tx0 = Math.floor(x / 40);
    const ty0 = Math.floor(y / 40);
    let best = null;
    let bd = 1e9;
    for (let oy = -2; oy <= 2; oy++) {
      for (let ox = -2; ox <= 2; ox++) {
        const i = (ty0 + oy) * 96 + tx0 + ox;
        if (w.biome[i] === 0 || w.blocked[i]) continue;
        const d = Math.hypot((tx0 + ox + 0.5) * 40 - x, (ty0 + oy + 0.5) * 40 - y);
        if (d < bd) { bd = d; best = [(tx0 + ox + 0.5) * 40, (ty0 + oy + 0.5) * 40]; }
      }
    }
    return best;
  };
  // A stretch of coast near the spawn: a sea tile three or four tiles off a land tile.
  let coast = null;
  let coastD = 1e9;
  for (let ty = 5; ty < 91; ty++) {
    for (let tx = 5; tx < 91; tx++) {
      if (w.biome[ty * 96 + tx] !== 0) continue;
      let land = null;
      let ld = 1e9;
      for (let oy = -4; oy <= 4; oy++) {
        for (let ox = -4; ox <= 4; ox++) {
          const i = (ty + oy) * 96 + tx + ox;
          if (w.biome[i] === 0 || w.blocked[i]) continue;
          const d = Math.hypot(ox, oy);
          if (d < ld) { ld = d; land = [(tx + ox + 0.5) * 40, (ty + oy + 0.5) * 40]; }
        }
      }
      if (!land || ld < 2 || ld > 3) continue;
      const d = Math.hypot((tx + 0.5) * 40 - p.x, (ty + 0.5) * 40 - p.y);
      if (d < coastD) { coastD = d; coast = { sea: [(tx + 0.5) * 40, (ty + 0.5) * 40], land }; }
    }
  }
  // A swim along the shore, a spot a little inland to come ashore at, and the shallows on the far side for the crocodile.
  let along = [0, 0];
  let inland = null;
  let shallows = null;
  if (coast) {
    const off = [coast.sea[0] - coast.land[0], coast.sea[1] - coast.land[1]];
    const len = Math.hypot(off[0], off[1]) || 1;
    along = [(-off[1] / len) * 150, (off[0] / len) * 150];
    if (w.isLand(coast.sea[0] + along[0], coast.sea[1] + along[1])) along = [-along[0], -along[1]];
    inland = free(coast.land[0] - (off[0] / len) * 45, coast.land[1] - (off[1] / len) * 45) ?? coast.land;
    // A clearing around the spot where the hunt and the farm happen, so nothing hides them.
    for (const n of g.nodes) if (Math.hypot(n.x - inland[0], n.y - inland[1]) < 250) n.gone = true;
    const wx = coast.land[0] - along[0] * 0.9;
    const wy = coast.land[1] - along[1] * 0.9;
    const tx0 = Math.floor(wx / 40);
    const ty0 = Math.floor(wy / 40);
    let bd = 1e9;
    for (let oy = -3; oy <= 3; oy++) {
      for (let ox = -3; ox <= 3; ox++) {
        if (w.biome[(ty0 + oy) * 96 + tx0 + ox] !== 0) continue;
        const d = Math.hypot((tx0 + ox + 0.5) * 40 - wx, (ty0 + oy + 0.5) * 40 - wy);
        if (d < bd) { bd = d; shallows = [(tx0 + ox + 0.5) * 40, (ty0 + oy + 0.5) * 40]; }
      }
    }
  }
  let ghost = null; // a kit being positioned: the ghost is shown for half a second before it is placed

  return () => {
    const t = frame++ / fps;

    // The title screen: Chinese, back to English, start.
    if (once('title', t, 0.05)) g.debug.title();
    if (once('zh', t, 1.3)) g.modal.buttons.at(-1).onClick();
    if (once('en', t, 2.2)) g.modal.buttons.at(-1).onClick();
    if (once('start', t, 3.0)) g.modal.buttons[0].onClick();

    // A swim: out from the beach, along the shore, and back.
    if (once('stock', t, 3.5)) {
      give([['spear', 1], ['axe', 1]]);
      g.useSlot(slot('spear'));
    }
    if (once('sea', t, 3.8) && coast) {
      g.debug.teleport(coast.sea[0], coast.sea[1]);
      g.setOrder({ kind: 'move', x: coast.sea[0] + along[0], y: coast.sea[1] + along[1] });
    }
    if (once('ashore', t, 5.9) && coast) g.setOrder({ kind: 'move', x: inland[0], y: inland[1] });

    // The hunt: a boar close by, a wolf further off, a crocodile in the shallows.
    if (once('hunt', t, 8.4) && coast) {
      const boar = free(p.x - 90, p.y + 30);
      const wolf = free(p.x + 120, p.y - 110);
      if (boar) g.debug.spawnMob('boar', boar[0], boar[1]);
      if (wolf) g.debug.spawnMob('wolf', wolf[0], wolf[1]);
      // A crocodile in the nearest water: it comes ashore by itself.
      let sea = null;
      let sd = 1e9;
      const tx0 = Math.floor(p.x / 40);
      const ty0 = Math.floor(p.y / 40);
      for (let oy = -4; oy <= 4; oy++) {
        for (let ox = -4; ox <= 4; ox++) {
          if (w.biome[(ty0 + oy) * 96 + tx0 + ox] !== 0) continue;
          const d = Math.hypot((tx0 + ox + 0.5) * 40 - p.x, (ty0 + oy + 0.5) * 40 - p.y);
          if (d < sd) { sd = d; sea = [(tx0 + ox + 0.5) * 40, (ty0 + oy + 0.5) * 40]; }
        }
      }
      if (sea && sd < 150) g.debug.spawnMob('crocodile', sea[0], sea[1]);
    }
    if (t > 8.5 && t < 18.4) {
      if (p.hp < 45) p.hp = 100; // a showcase: the survivor is never in danger of falling
      // The nearest animal on dry land (or in the water within reach) is the target; the survivor stays ashore.
      let best = -1;
      let bestD = 230;
      for (let s = 0; s < g.zworld.count; s++) {
        if (MOBS[g.zstat.kind[s]].undead) continue;
        const d = Math.hypot(g.zpos.x[s] - p.x, g.zpos.y[s] - p.y);
        if (d >= bestD || (!w.isLand(g.zpos.x[s], g.zpos.y[s]) && d > 70)) continue;
        best = s;
        bestD = d;
      }
      if (p.swim) g.setOrder({ kind: 'move', x: inland[0], y: inland[1] });
      else if (best >= 0) g.setOrder({ kind: 'mob', entity: g.zworld.entityAt(best) });
      else if (p.order?.kind === 'mob') p.order = null;
    }

    // A corn plot: place it, plant a seed, let it grow, harvest.
    if (once('farm', t, 18.5)) {
      while (g.zworld.count) g.zworld.despawn(g.zworld.entityAt(0));
      p.hp = 100;
      give([['grass', 2], ['twigs', 2]]);
      g.debug.craft('farm_plot');
      ghost = { id: 'farm_plot', dir: 1 };
    }
    if (once('plant', t, 19.4)) { const s = struct('farm_plot'); if (s) g.setOrder({ kind: 'struct', s }); }
    if (once('grow', t, 20.7)) { const s = struct('farm_plot'); if (s?.crop) s.crop.t = 40; }
    if (once('ripe', t, 22.1)) { const s = struct('farm_plot'); if (s?.crop) s.crop.t = 75; }
    if (once('harvest', t, 23.3)) { const s = struct('farm_plot'); if (s) g.setOrder({ kind: 'struct', s }); }

    if (ghost) {
      const ptx = Math.floor(p.x / 40);
      const pty = Math.floor(p.y / 40);
      let pos = null;
      for (let r = 1; r <= 4 && !pos; r++) {
        for (const oy of [0, -r, r]) {
          for (let ox = -r; ox <= r && !pos; ox++) {
            if (Math.abs(ox) !== r || ox * ghost.dir < 0 || g.whyNot(ghost.id, ptx + ox, pty + oy)) continue;
            pos = [(ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40];
          }
        }
      }
      if (!pos) ghost = null;
      else {
        const s = g.debug.screenOf(pos[0], pos[1], 0);
        g.placing = ghost.id;
        g.mouse.x = s.x;
        g.mouse.y = s.y;
        if (ghost.t === undefined) ghost.t = t;
        if (t - ghost.t >= 0.5) { g.tryPlace(pos[0], pos[1]); ghost = null; }
      }
    }

    advance();
    return t;
  };
}
