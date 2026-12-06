// The showcase for the pack and the armor slot, recorded offline by tools/headless.mjs (`--scenario bag`): three hide
// bags are made and used (the pack grows from twelve slots to twenty-four, in two rows), a hide armor is made and worn
// (it leaves the pack for the armor slot beside it), the pack is filled, and the dead come at night while the armor
// soaks up their blows.
// Like the other bots it is a showcase, not a fair run: it stocks up through the debug API and clears the ground round
// the spot, while the clicks on the pack slots, the crafting, the wearing and the fighting go through the game's own code.
export function installBag(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const slotOf = (id) => p.inv.findIndex((s) => s && s.itemId === id);
  const clickSlot = (i) => {
    if (i < 0) return;
    const s = g.ui.slots[i];
    g.onPointerDown({ x: (s.x + 25) * g.dpr, y: (s.y + 25) * g.dpr, button: 0, event: { pointerType: 'mouse' } });
  };
  const makeBag = () => {
    g.debug.give('hide', 2);
    g.debug.give('rope', 1);
    g.debug.craft('bag');
  };
  const fill = [['log', 6], ['rock', 5], ['grass', 7], ['flint', 3], ['twigs', 4], ['berries', 5], ['clay', 2], ['ore', 3], ['planks', 4], ['rope', 2], ['arrows', 8], ['torch', 1], ['spear', 1], ['pick', 1], ['axe', 1], ['rod', 1], ['bow', 1], ['raw_meat', 2]];

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.3)) {
      for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 300) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    }
    // 1. Three bags, one after the other: twelve slots, sixteen, twenty, twenty-four.
    if (once('bag1', t, 1.2)) makeBag();
    if (once('use1', t, 2.2)) clickSlot(slotOf('bag'));
    if (once('bag2', t, 3.2)) makeBag();
    if (once('use2', t, 4.2)) clickSlot(slotOf('bag'));
    // 2. A hide armor, worn: it leaves the pack for the slot beside it.
    if (once('armor', t, 5.2)) {
      g.debug.give('hide', 3);
      g.debug.give('rope', 1);
      g.debug.craft('hide_armor');
    }
    if (once('wear', t, 6.2)) clickSlot(slotOf('hide_armor'));
    if (once('bag3', t, 7.2)) makeBag();
    if (once('use3', t, 8.2)) clickSlot(slotOf('bag'));
    // 3. A packful: what twelve slots could not hold.
    if (once('fill', t, 9.2)) {
      for (const [id, n] of fill) g.debug.give(id, n);
      g.useSlot(slotOf('spear'));
    }
    // 4. Night: the dead come, and the armor takes part of every blow.
    if (once('night', t, 11.0)) g.debug.skipTo('night');
    advance();
    return t;
  };
}
