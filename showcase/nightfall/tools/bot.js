// The showcase bot, shared by the browser recorder (tools/record.mjs) and the Node headless runner
// (tools/headless.mjs). It plays a showcase, not a fair run: it uses the debug API to stock up and to bring the
// night forward, while gathering, crafting, placing, the chest, the fire and the fighting go through the game's
// own code paths. `advance()` moves the game on by one frame; the caller decides how (fast-forward and render,
// or one headless tick).
export function installBot(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const slot = (id) => g.player.inv.findIndex((s) => s && s.itemId === id);
  const struct = (id) => g.structures.find((s) => s.id === id && !s.dead);
  const goNode = (type) => {
    const n = g.debug.nearestNode(type);
    if (n) g.setOrder({ kind: 'node', node: n });
  };
  const craft = (id) => {
    const row = g.ui.rows.find((x) => x.r.id === id);
    if (row) g.craftCat = row.cat;
    return g.debug.craft(id);
  };
  const give = (list) => { for (const [id, n] of list) g.debug.give(id, n); };
  // A tile near the player on the given side (-1 left, 1 right), as a world position.
  const tileNear = (id, dir) => {
    const p = g.player;
    const ptx = Math.floor(p.x / 40);
    const pty = Math.floor(p.y / 40);
    for (let r = 1; r <= 4; r++) {
      for (const oy of [0, -r, r]) { // the player's own row first, so nothing is built on top of them
        for (let ox = -r; ox <= r; ox++) {
          if (Math.abs(ox) !== r || ox * dir < 0) continue;
          if (g.whyNot(id, ptx + ox, pty + oy)) continue;
          return [(ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40];
        }
      }
    }
    return null;
  };
  // Farthest walkable point in any direction, up to `max` px away.
  const farPoint = (max) => {
    const p = g.player;
    let best = null;
    let bestD = 0;
    for (let a = 0; a < 6.28; a += 0.39) {
      let d = 20;
      for (; d < max; d += 20) {
        const x = p.x + Math.cos(a) * d;
        const y = p.y + Math.sin(a) * d;
        if (!g.world.isLand(x, y) || !g.world.tileOk(Math.floor(x / 40), Math.floor(y / 40))) break;
      }
      if (d > bestD) { bestD = d; best = [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d]; }
    }
    return best;
  };
  let ghost = null; // a kit being positioned: the ghost is shown for half a second before it is placed

  return () => {
    const t = frame++ / fps;
    const p = g.player;
    const fire = struct('campfire');

    if (once('twigs', t, 0.3)) goNode('twigs');
    if (once('flint', t, 1.7)) goNode('flint');
    if (once('grass', t, 3.0)) goNode('grass');
    if (once('axe', t, 4.3)) {
      give([['twigs', 6], ['flint', 4], ['grass', 8], ['log', 8], ['rock', 6]]);
      craft('axe');
    }
    if (once('tree', t, 4.8)) goNode('tree_a');
    if (once('campfire', t, 7.6)) { craft('campfire'); ghost = { id: 'campfire', dir: -1 }; }
    if (once('chest', t, 8.3)) { craft('chest'); ghost = { id: 'chest', dir: 1 }; }
    if (once('open', t, 9.4)) { const c = struct('chest'); if (c) g.setOrder({ kind: 'struct', s: c }); }
    if (once('store', t, 10.6)) {
      for (const id of ['log', 'rock']) {
        const i = slot(id);
        if (i >= 0) g.chestPut(i, id === 'log' ? p.inv[i].count - 2 : p.inv[i].count); // keep two logs to feed the fire
      }
    }
    if (once('close', t, 11.6)) g.closeChest();
    if (once('dusk', t, 11.9)) {
      // Let the clock run into dusk, night and dawn on its own, so the light fades and the banners fire as in a game.
      g.dayT = 159;
      const far = farPoint(420);
      if (far) g.setOrder({ kind: 'move', x: far[0], y: far[1] });
    }
    if (once('midDusk', t, 13.6)) g.dayT = 200;
    if (once('lateDusk', t, 15.2)) {
      g.dayT = 228; // night falls at 230, two seconds on
      give([['torch', 1]]);
      g.useSlot(slot('torch'));
      if (fire) g.setOrder({ kind: 'move', x: fire.x + 46, y: fire.y + 34 });
    }
    if (once('fuel', t, 17.9) && fire) {
      p.hand = slot('log');
      g.useStructure(fire);
      g.useSlot(slot('torch'));
    }
    if (once('science', t, 18.2)) { give([['science', 1], ['planks', 6], ['flint', 4], ['arrows', 4]]); ghost = { id: 'science', dir: -1 }; }
    if (once('tower', t, 19.0)) { craft('tower_arrow'); ghost = { id: 'tower_arrow', dir: 1 }; }
    if (once('ammo', t, 19.8)) {
      const tower = struct('tower_arrow');
      give([['arrows', 20], ['spear', 1]]);
      g.useSlot(slot('spear'));
      if (tower) g.useStructure(tower);
    }
    if (once('horde', t, 20.2) && fire) {
      // The night's own spawns walk in from the shore, which takes longer than the clip has: bring a few close.
      const spots = [[-300, -60], [310, -40], [-40, -310], [250, 120], [-220, 200]];
      spots.forEach(([dx, dy], i) => {
        for (let k = 0; k < 8; k++) {
          const x = fire.x + dx + (k % 2 ? 18 : -18) * k;
          const y = fire.y + dy + (k % 3 ? 14 : -14) * k;
          if (!g.world.isLand(x, y) || !g.world.tileOk(Math.floor(x / 40), Math.floor(y / 40))) continue;
          g.debug.spawnZombie(i === 1 ? 1 : i === 4 ? 2 : 0, x, y);
          break;
        }
      });
    }
    if (t > 20.2 && t < 27.6) {
      // Fight from inside the fire's light: only chase what is already close.
      const z = g.nearestZombie(p.x, p.y, 170);
      if (z >= 0) g.setOrder({ kind: 'zombie', entity: g.zworld.entityAt(z) });
    }
    if (once('preDawn', t, 25.2)) g.dayT = 297.5; // dawn at 300: the zombies burn, the second day begins

    if (ghost) {
      const pos = tileNear(ghost.id, ghost.dir);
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
