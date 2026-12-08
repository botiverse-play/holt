// The showcase for how the people and the animals look on their feet, recorded offline by tools/headless.mjs
// (`--scenario look`): the survivor paces to and fro across open ground with the camera close in, a villager and a
// tamed wolf keep up, a wild wolf and a crocodile run in, a boar grazes, two of the dead shamble to a wall and a
// chest and stand at them, and the last seconds are the same walk by torchlight. Like the other bots it is a showcase,
// not a fair run: it stocks up through the debug API, clears the ground round the spot, builds the little camp, keeps
// every creature from landing a blow and zooms the camera in, while walking, following, wandering, chasing and
// besieging go through the game's own code paths.
import { ISO } from '../src/config.js';

export function installLook(g, fps, advance) {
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
  const home = { x: p.x, y: p.y }; // where the survivor stands when the showcase begins
  const spawned = []; // slots of the creatures placed for the showcase

  // The stretch: 170 px each way from the survivor along whichever screen axis is all land, so that every creature
  // has open ground to walk on.
  const stretch = (() => {
    for (const [dx, dy] of [[0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]]) {
      let ok = true;
      for (let d = -260; d <= 260 && ok; d += 20) if (!w.isLand(p.x + dx * d, p.y + dy * d)) ok = false;
      if (ok) return [dx, dy];
    }
    return [0.7071, 0.7071];
  })();
  // `k` runs along the stretch (screen left to right), `side` across it (positive is toward the camera).
  const at = (k, side = 0) => [home.x + stretch[0] * k - stretch[1] * side, home.y + stretch[1] * k + stretch[0] * side];
  const spawn = (name, k, side) => {
    const s = g.zworld.slotOf(g.debug.spawnMob(name, ...at(k, side)));
    spawned.push(s);
    return s;
  };
  const ZOOM = 2;
  const LEG = 2.2; // seconds per leg of the survivor's pacing
  let leg = 0;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0)) {
      g.ui.showCraft = false;
      g.nightSpawned = 5; // the day's wave is not wanted here
      for (const n of g.nodes) if (Math.hypot(n.x - home.x, n.y - home.y) < 380) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      g.debug.give('raw_meat', 1);
      g.debug.give('meat_cooked', 1);
      g.debug.give('wall', 2);
      g.debug.give('chest', 1);
      // Taming and recruiting answer with whether they worked, not with the creature, so the slot is taken first.
      const wolf = g.debug.spawnMob('wolf', ...at(-90, 40));
      spawned.push(g.zworld.slotOf(wolf));
      g.debug.tame(wolf); // eats the raw meat: a wolf that smells raw meat in the pack keeps its distance
      const castaway = g.debug.spawnMob('villager', ...at(-70, -50));
      spawned.push(g.zworld.slotOf(castaway));
      g.debug.recruit(castaway);
      // The little camp behind the middle of the stretch: two walls and a chest for the dead to go for.
      for (const [id, k] of [['wall', -60], ['chest', 0], ['wall', 60]]) {
        const [x, y] = at(k, -95);
        const tx = Math.floor(x / 40);
        const ty = Math.floor(y / 40);
        if (!g.whyNot(id, tx, ty)) g.debug.build(id, (tx + 0.5) * 40, (ty + 0.5) * 40);
      }
      g.placing = null;
      for (const [name, k, side] of [['wolf', 250, 30], ['crocodile', 230, -40], ['boar', 150, -150]]) spawn(name, k, side);
      for (const [name, k, side] of [['zombie', 210, -70], ['zombie_brute', 250, -100]]) {
        g.zstat.mode[spawn(name, k, side)] = 3; // sent to break the camp
      }
      g.cam25.zoom = ZOOM;
      ISO.zoom = ZOOM;
    }
    if (once('walk', t, 0.6)) g.setOrder({ kind: 'move', x: at(170)[0], y: at(170)[1] });
    const legNow = Math.floor((t - 0.6) / LEG);
    if (t >= 0.6 && legNow !== leg) {
      leg = legNow;
      const end = at(legNow % 2 ? -170 : 170);
      g.setOrder({ kind: 'move', x: end[0], y: end[1] });
    }

    // Nobody is hurt in this one: nothing gets to strike, and the hostile creatures cannot be killed.
    for (const s of spawned) {
      if (s >= g.zworld.count || g.zstat.mode[s] === 6) continue;
      g.zstat.cd[s] = 1e9;
      if (g.zstat.mode[s] < 4) g.zstat.hp[s] = 60000;
    }

    // The last seconds: nightfall, and a torch in the survivor's hand.
    if (once('night', t, 12.5)) {
      g.debug.skipTo('night');
      g.nightSpawned = 5;
      g.rifts = [];
      g.debug.give('torch', 1);
      g.useSlot(slot('torch'));
    }

    advance();
    return t;
  };
}
