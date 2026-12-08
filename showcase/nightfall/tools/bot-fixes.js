// The showcase for the three faults artin reported on 2026-12-05, recorded offline by tools/headless.mjs
// (`--scenario fixes`): the survivor pushes at a palisade and a fence and gets nowhere (he walks out by the gate
// instead), the dead come to break the camp and the companions run out by the gate to fight them, and the meat of a
// boar killed at arm's length is taken with a click.
// Like the other bots it is a showcase, not a fair run: it stocks up through the debug API, clears the ground round
// the spot, builds the camp by hand and brings the dead and the boar in on cue, while the walking (through the
// game's own keys), the fighting and the picking up go through the game's own code paths.
export function installFixes(g, fps, advance) {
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
  // The survivor is walked with the game's own keys: each key's ground direction is read from the camera, and the
  // pair of keys whose directions add up nearest to the wanted one is held down.
  const keys = new Set();
  const kb = g.input.keyboard;
  if (kb) kb.isDown = (code) => keys.has(code);
  const tmp = { x: 0, y: 0 };
  const dirOf = (ix, iy) => {
    const v = g.cam25.cameraInputToWorld(ix, iy, tmp);
    const l = Math.hypot(v.x, v.y) || 1;
    return [v.x / l, v.y / l];
  };
  const combos = [[], ['KeyW'], ['KeyS'], ['KeyA'], ['KeyD'], ['KeyW', 'KeyA'], ['KeyW', 'KeyD'], ['KeyS', 'KeyA'], ['KeyS', 'KeyD']].map((c) => {
    const d = [0, 0];
    for (const k of c) {
      const v = dirOf(k === 'KeyW' ? 0 : k === 'KeyS' ? 0 : k === 'KeyA' ? -1 : 1, k === 'KeyW' ? -1 : k === 'KeyS' ? 1 : 0);
      d[0] += v[0];
      d[1] += v[1];
    }
    return { c, d };
  });
  const stick = (wx, wy) => {
    keys.clear();
    const l = Math.hypot(wx, wy);
    if (!l || !kb) return;
    let best = combos[0];
    let bd = -Infinity;
    for (const k of combos) {
      const dot = (k.d[0] * wx + k.d[1] * wy) / (l * (Math.hypot(k.d[0], k.d[1]) || 1));
      if (dot > bd) {
        bd = dot;
        best = k;
      }
    }
    for (const k of best.c) keys.add(k);
    p.order = null;
  };
  const dead = [];
  const pals = [];
  let boar = -1;
  let clicks = 0;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0)) {
      g.ui.showCraft = false;
      g.nightSpawned = 5; // the day's wave is not wanted here
      for (const n of g.nodes) if (Math.hypot(n.x - home.x, n.y - home.y) < 440) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      // A palisade along the back with a gate at its left end, a palisade down the right side, and a fence down the
      // left side and across the front, with a gap where the path goes through.
      for (let dx = -3; dx <= 3; dx++) build(dx === -2 ? 'door' : 'wall', dx, -3);
      for (let dy = -2; dy <= 3; dy++) build('wall', 3, dy);
      for (let dy = -1; dy <= 3; dy++) build('fence', -2, dy);
      for (const dx of [-1, 1, 2]) build('fence', dx, 3);
      for (let dy = -2; dy <= 5; dy++) build('path', 0, dy);
      build('campfire', 2, 0);
      g.placing = null;
      g.debug.give('spear', 1);
      g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'spear'));
      // A wolf and a villager, both following.
      g.debug.give('raw_meat', 1);
      const wolf = g.zworld.slotOf(g.debug.spawnMob('wolf', ...centre(-1, 0)));
      g.debug.tame(g.zworld.entityAt(wolf));
      pals.push(wolf);
      pals.push(g.zworld.slotOf(g.debug.spawnMob('villager', ...centre(1, 1))));
      g.debug.give('meat_cooked', 1); // a castaway does not come along on an empty stomach
      g.debug.recruit(g.zworld.entityAt(pals[1]));
      // He stands in front of the joint between two walls of the back palisade.
      p.x = (hx + 2) * 40;
      p.y = (hy - 1.5) * 40;
      g.movePlayer(0, 0);
    }
    // 1. The walls: straight at a joint, along the wall into the corner, back along it, then at the fence. The keys
    // are let go between the pushes, or he would walk on for ever.
    let push = null;
    if (t > 0.6 && t < 2.4) push = [0, -1];
    else if (t >= 2.4 && t < 4.2) push = [1, -1];
    else if (t >= 4.2 && t < 5.2) push = [-1, -1];
    else if (t >= 6.5 && t < 8.2) push = [-1, 0];
    if (push) stick(push[0], push[1]);
    else {
      keys.clear();
      if (once('toFence', t, 5.2)) go(-0.4, 1.4);
      if (once('stand', t, 8.2)) go(0, -1);
    }
    // 2. The dead come to break the back palisade; the companions go out by the gate to meet them.
    if (once('dead', t, 8.6)) {
      for (const [kind, dx, dy] of [['zombie', -1, -5], ['zombie', 0, -5], ['zombie', 1, -5], ['zombie_runner', 0.5, -6]]) {
        dead.push(g.zworld.slotOf(g.debug.spawnMob(kind, ...centre(dx, dy))));
      }
      for (const s of dead) g.zstat.mode[s] = 3;
    }
    // 3. A boar at the front, killed at arm's length: the meat is clicked where it lies.
    if (once('front', t, 16.2) && !push) go(0, 4.2);
    if (once('boar', t, 17.4)) {
      boar = g.zworld.slotOf(g.debug.spawnMob('boar', ...centre(1.5, 4.4)));
      g.zstat.hp[boar] = 1;
      g.zstat.mode[boar] = 1;
    }
    if (boar >= 0 && g.zworld.alive(g.zworld.entityAt(boar)) && t > 17.6) g.setOrder(g.mobOrder(g.zworld.entityAt(boar)));
    if (t > 19.4 && t < 23 && frame % 30 === 0 && clicks < 4) {
      const it = g.ground.find((x) => x.id === 'raw_meat' || x.id === 'hide');
      if (it) {
        const pt = g.cam25.worldToScreen(it.x, it.y, 5, g.tmp2);
        g.onPointerDown({ x: pt.x * g.dpr, y: pt.y * g.dpr, button: 0, event: { pointerType: 'mouse' } });
        clicks++;
      }
    }
    advance();
    return t;
  };
}
