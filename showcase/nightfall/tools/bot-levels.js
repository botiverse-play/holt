// The showcase for the levels (the campaign), recorded offline by tools/headless.mjs (`--scenario levels --query '?level=isle&lang=en'`):
// the main menu and its page of levels (a click on a level that is not open says so), the first level from its banner
// through its four steps and three nights to the win dialog, and the menu after the win with the next level open.
// Like the other bots it is a showcase, not a fair run: it stocks up through the debug API, clears the ground round
// the spot, builds the camp by hand and runs the nights at twelve times the speed with the survivor out of reach of
// harm, while the clicks, the crafting, the placing and the passing of the nights go through the game's own code.
export function installLevels(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const hx = Math.floor(p.x / 40);
  const hy = Math.floor(p.y / 40);
  const centre = (dx, dy) => [(hx + dx + 0.5) * 40, (hy + dy + 0.5) * 40];
  const click = (x, y) => g.onPointerDown({ x: x * g.dpr, y: y * g.dpr, button: 0, event: { pointerType: 'mouse' } });
  // A click on the k-th button of the dialog that is up, where openModal put it.
  const press = (k) => {
    const b = g.modal?.buttons[k];
    if (b) click(b.x + b.w / 2, b.y + b.h / 2);
  };
  const build = (id, dx, dy) => {
    if (g.whyNot(id, hx + dx, hy + dy)) return null;
    g.debug.build(id, ...centre(dx, dy));
    g.placing = null;
    return g.structures[g.structures.length - 1];
  };
  // Run the game on at `n` times the speed of the clip: one frame of the clip is `n` steps of the game.
  let simNow = 0;
  const run = (n) => {
    for (let i = 0; i < n; i++) {
      simNow += 1000 / fps;
      g.step(1 / fps, simNow);
    }
  };
  // The nearest of the dead, to fight it.
  const undead = new Set(g.debug.kinds().filter((k) => k.undead).map((k) => k.sprite));
  const nearestDead = () => {
    let best = -1;
    let bd = Infinity;
    const mobs = g.debug.mobs();
    for (let s = 0; s < mobs.length; s++) {
      const d = Math.hypot(mobs[s].x - p.x, mobs[s].y - p.y);
      if (undead.has(mobs[s].sprite) && d < bd) { bd = d; best = s; }
    }
    return best;
  };
  let nights = 0;
  let nightAt = 0;
  let nextNightAt = 0;
  const FF = 16;

  return () => {
    const t = frame++ / fps;
    simNow = Math.max(simNow, g.clock.simTimeMs);
    // 1. The menu: Levels opens the list, a click on the second level (not open yet) says so, and a click on the
    //    first one starts it. Starting a level loads the page onto it; here, where the page cannot load another
    //    page, the click is followed by what the loaded page does at once (the query has autostart).
    if (once('openLevels', t, 0.8)) press(2);
    if (once('locked', t, 1.9)) press(2);
    if (once('start', t, 3.2)) {
      press(1);
      g.start();
      g.hurtPlayer = () => {}; // the nights are a show of the campaign, not a fight to the death
      g.damageStructure = () => {}; // …and the camp stands through them
      for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 300) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      g.debug.give('spear', 1);
      g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'spear'));
    }
    // 2. The steps of the first level: a campfire, a shelter, and the shelter standing.
    if (once('campfire', t, 4.6)) {
      g.debug.give('log', 2);
      g.debug.give('grass', 3);
      g.debug.craft('campfire');
    }
    if (once('shelter', t, 6.0)) {
      g.debug.give('grass', 6);
      g.debug.give('twigs', 4);
      g.debug.give('log', 2);
      g.debug.craft('shelter');
    }
    if (once('build', t, 7.4)) {
      build('campfire', 1, 0);
      build('shelter', -2, -1);
    }
    // 3. Three nights: each is shown for a few seconds as the dead come out of the rifts, then run on to its dawn;
    //    the third dawn wins the level.
    if (once('night1', t, 9.0)) {
      nights = 1;
      nightAt = t;
      g.debug.skipTo('night');
    }
    if (nights >= 1 && nights <= 3 && g.mode === 'play' && g.phase === 'night' && t - nightAt > 2.5) {
      const foe = nearestDead();
      if (foe >= 0) g.setOrder(g.mobOrder(g.zworld.entityAt(foe)));
      run(FF);
      if (g.phase !== 'night') nextNightAt = t + 1.5;
    }
    if (nights >= 1 && nights < 3 && g.mode === 'play' && g.phase !== 'night' && t >= nextNightAt) {
      nights++;
      nightAt = t;
      g.debug.skipTo('night');
    }
    // 4. The win dialog, then the level list with the next level open.
    if (once('levels', t, 36.5)) {
      g.levelsDone = () => ['isle']; // the headless page has no storage to remember the win in
      g.toLevels();
    }
    advance();
    return t;
  };
}
