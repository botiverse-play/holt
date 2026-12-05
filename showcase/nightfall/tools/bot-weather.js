// The showcase for the weather, recorded offline by tools/headless.mjs (`--scenario weather`): a clear sky, then rain
// that dims the day and puts out a campfire's strength, then a thunderstorm whose bolts strike the dead as they come.
// Like the other bots it is a showcase, not a fair run: it stocks up through the debug API, clears the ground round
// the spot, builds the little camp, turns the weather by hand and places the bolts, while the rain, the storm's own
// timing and everything the weather does to fires and crops go through the game's own code paths.
export function installWeather(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const home = { x: p.x, y: p.y };
  const at = (k, side = 0) => [home.x + 0.7071 * (k - side), home.y + 0.7071 * (k + side)]; // screen right / toward the camera
  const build = (id, k, side) => {
    const [x, y] = at(k, side);
    const tx = Math.floor(x / 40);
    const ty = Math.floor(y / 40);
    if (g.whyNot(id, tx, ty)) return null;
    g.debug.build(id, (tx + 0.5) * 40, (ty + 0.5) * 40);
    return g.structures[g.structures.length - 1];
  };
  const dead = []; // slots of the dead that walk in
  const bolts = [13.2, 15.6, 17.8]; // when a bolt is sent down onto the next of them

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0)) {
      g.ui.showCraft = false;
      g.nightSpawned = 5; // the day's wave is not wanted here
      for (const n of g.nodes) if (Math.hypot(n.x - home.x, n.y - home.y) < 400) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      build('campfire', 110, 40);
      const field = build('farm_plot', -110, 40);
      if (field) field.crop = { t: 40 };
      g.placing = null;
      g.debug.give('torch', 1);
      g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'torch'));
    }
    if (once('rain', t, 3)) g.debug.weather('rain');
    if (once('storm', t, 9)) g.debug.weather('storm');
    if (once('dead', t, 10)) {
      for (const side of [-50, 0, 50]) dead.push(g.zworld.slotOf(g.debug.spawnMob('zombie', ...at(330, side))));
    }
    // The dead are not here to hurt anyone, and each is struck down as it comes: a bolt lands where it stands.
    for (const s of dead) if (s < g.zworld.count) g.zstat.cd[s] = 1e9;
    for (const when of bolts) {
      if (!once(`bolt${when}`, t, when)) continue;
      const s = dead.find((i) => i < g.zworld.count && g.zstat.hp[i] > 0);
      if (s !== undefined) g.debug.strikeBolt(g.zpos.x[s], g.zpos.y[s]);
    }
    advance();
    return t;
  };
}
