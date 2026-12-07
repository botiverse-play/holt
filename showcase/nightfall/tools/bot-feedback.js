// The showcase for the feedback of 2026-12-07, recorded offline by tools/headless.mjs (`--scenario feedback`): a boar's
// drops set down side by side, each one ringed under the pointer and clicked for itself, and walked right up to; an axe
// in hand hitting a zombie and an armoured guard for double, through the plate; and the pack saying what can be done
// with a slot — half a stack put down, a stack dragged out onto the ground.
// Like the other bots it is a showcase, not a fair run: the place is cleared through the debug API and the dead are
// called at once, so that the clip shows each thing in turn. Nothing is turned off: the dead hit back if they reach him.
export function installFeedback(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[feedback] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const w = g.world;
  const T = 40;
  const N = Math.round(Math.sqrt(w.biome.length));
  // The middle of a block of open land (nine tiles across), nearest to where he starts.
  let spot = null;
  let best = Infinity;
  for (let ty = 5; ty < N - 5; ty++) {
    for (let tx = 5; tx < N - 5; tx++) {
      let ok = true;
      for (let oy = -4; oy <= 4 && ok; oy++) for (let ox = -4; ox <= 4 && ok; ox++) if (w.biome[(ty + oy) * N + tx + ox] === 0) ok = false;
      if (!ok) continue;
      const d = Math.hypot((tx + 0.5) * T - p.x, (ty + 0.5) * T - p.y);
      if (d < best) {
        best = d;
        spot = [(tx + 0.5) * T, (ty + 0.5) * T];
      }
    }
  }
  if (!spot) throw new Error('no open ground on this map');
  const hand = (id) => {
    const i = p.inv.findIndex((x) => x && x.itemId === id);
    if (i >= 0 && p.hand !== i) g.useSlot(i);
    return i >= 0;
  };
  const slotOf = (id) => p.inv.findIndex((x) => x && x.itemId === id);
  const pt = {};
  /** The pointer at a place on the screen, in game pixels: the game's own pointer handling, tooltip and all. */
  const point = (x, y) => g.onPointerMove({ x: x * g.dpr, y: y * g.dpr, event: { pointerType: 'mouse' } });
  const hoverSlot = (i) => { if (i < 0) point(640, 180); else { const s = g.ui.slots[i]; point(s.x + 25, s.y + 25); } };
  const pack = () => p.inv.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' ');
  const ground = () => g.ground.map((i) => `${i.id}x${i.n}`).join(' ');
  let boar = -1;
  let queue = [];
  let zombie = -1;
  let guard = -1;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.ui.showCraft = false;
      g.nightSpawned = 999; // daylight throughout: no wave
      for (const n of g.nodes) if (Math.hypot(n.x - spot[0], n.y - spot[1]) < 340) g.removeNode(n);
      for (let i = g.zworld.count - 1; i >= 0; i--) if (g.zstat.mode[i] < 4) g.killMob(i, true);
      p.x = spot[0];
      p.y = spot[1];
      g.movePlayer(0, 0);
      g.debug.give('axe', 1);
      g.debug.give('log', 4);
      g.debug.give('flint', 5);
      mark(`open ground at ${Math.round(spot[0])},${Math.round(spot[1])}`);
    }
    if (once('boar', t, 1.0)) {
      boar = g.zworld.slotOf(g.debug.spawnMob('boar', spot[0] + 70, spot[1] + 10));
      mark('a boar');
    }
    if (once('kill', t, 1.8)) {
      g.damageMob(boar, 9999, p.x, p.y, 0, true);
      queue = g.ground.slice();
      mark(`the boar falls: ${queue.length} things on the ground, side by side`);
    }
    // Each thing in turn: the ring under the pointer says which one a click would take, then the click.
    for (let k = 0; k < 4; k++) {
      const it = queue[k];
      if (!it || it.gone) continue;
      if (once(`ring${k}`, t, 3.0 + k * 1.5)) {
        g.cam25.worldToScreen(it.x, it.y, 5, pt);
        point(pt.x, pt.y);
        mark(`the pointer over ${it.id}: the ring is round that one`);
      }
      if (once(`click${k}`, t, 3.6 + k * 1.5)) {
        g.setOrder({ kind: 'item', item: it });
        mark(`click: he walks up to ${it.id}`);
      }
    }
    if (once('picked', t, 9.4)) {
      point(640, 180);
      mark(`all picked: pack ${pack()}; on the ground ${ground() || 'nothing'}`);
    }
    if (once('dead', t, 9.8)) {
      zombie = g.zworld.slotOf(g.debug.spawnMob('zombie', spot[0] + 120, spot[1] - 30));
      guard = g.zworld.slotOf(g.debug.spawnMob('zombie_guard', spot[0] - 130, spot[1] + 20));
      mark('a zombie and an armoured guard');
    }
    if (once('axe', t, 10.3)) {
      hand('axe');
      mark('the axe in hand');
    }
    if (once('hitZ', t, 10.8)) {
      g.setOrder({ kind: 'mob', entity: g.zworld.entityAt(zombie) });
      mark('he strikes the zombie with the axe');
    }
    if (once('hitG', t, 13.4)) {
      if (g.zworld.alive(g.zworld.entityAt(zombie))) g.killMob(zombie, true);
      g.setOrder({ kind: 'mob', entity: g.zworld.entityAt(guard) });
      mark(`the guard: plate 6, and the axe goes through it; in hand ${g.handTool()?.kind}`);
    }
    if (once('packTip', t, 17.6)) {
      g.packHint();
      hoverSlot(slotOf('log'));
      mark(`the pointer over the logs: the pack says what can be done with a slot`);
    }
    if (once('half', t, 19.0)) {
      g.dropSlot(slotOf('log'), 'half');
      hoverSlot(slotOf('flint'));
      mark(`Shift+right-click: half the logs are put down; pack ${pack()}; on the ground ${ground()}`);
    }
    if (once('drag', t, 20.6)) {
      hoverSlot(-1);
      g.dropSlot(slotOf('flint'), Infinity, [p.x + 110, p.y + 60]);
      mark(`dragged out of the pack: the flint lies where it was let go; pack ${pack()}; on the ground ${ground()}`);
    }
    if (once('end', t, 22.5)) mark(`hp ${Math.round(p.hp)}; pack ${pack()}`);
    advance();
  };
}
