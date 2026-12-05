// The showcase for what the dead break, recorded offline by tools/headless.mjs (`--scenario siege`): the survivor
// stands inside a ring of walls, and the dead come from three sides. Those out for the survivor walk over a trap,
// the campfire and the field on their way and break what they touch before they set about the walls; those sent to
// besiege the camp go straight for the nearest wall. Like the other bots it is a showcase, not a fair run: it
// stocks up through the debug API, clears the ground round the spot, builds the camp, places the dead and zooms the
// camera in, while walking, hunting and besieging go through the game's own code paths.
import { ISO } from '../src/config.js';

export function installSiege(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const p = g.player;
  const w = g.world;
  const home = { x: p.x, y: p.y }; // where the survivor stands when the showcase begins
  const [sx, sy] = [0.7071, 0.7071]; // along the screen's horizontal, to the right
  // `k` runs along the screen's horizontal, `side` across it (positive is toward the camera).
  const at = (k, side = 0) => [home.x + sx * k - sy * side, home.y + sy * k + sx * side];
  const build = (id, x, y) => {
    const tx = Math.floor(x / 40);
    const ty = Math.floor(y / 40);
    if (g.whyNot(id, tx, ty)) return false;
    return g.debug.build(id, (tx + 0.5) * 40, (ty + 0.5) * 40);
  };
  const ZOOM = 1.6;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0)) {
      g.ui.showCraft = false;
      g.nightSpawned = 5; // the day's wave is not wanted here
      for (const n of g.nodes) if (Math.hypot(n.x - home.x, n.y - home.y) < 400) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      // The camp: a ring of walls round the survivor, a campfire on the way in from the right, a field on the way in
      // from the left, and a trap on the way in from the front.
      const tx = Math.floor(home.x / 40);
      const ty = Math.floor(home.y / 40);
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (ox || oy) build('wall', (tx + ox + 0.5) * 40, (ty + oy + 0.5) * 40);
      build('campfire', ...at(140, 0));
      build('farm_plot', ...at(-140, 0));
      build('trap', ...at(0, 210));
      g.placing = null;
      g.cam25.zoom = ZOOM;
      ISO.zoom = ZOOM;
    }
    // The dead: six out for the survivor from the right, five from the left, two sent to besiege the camp from the
    // front. Only those that would come up out of the sea are left out.
    if (once('dead', t, 0.6)) {
      const land = ([x, y]) => w.isLand(x, y);
      const send = (name, at1, mode) => {
        if (!land(at1)) return;
        const s = g.zworld.slotOf(g.debug.spawnMob(name, ...at1));
        if (mode !== undefined) g.zstat.mode[s] = mode;
      };
      for (const side of [-50, -30, -10, 10, 30, 50]) send('zombie', at(340, side), 0);
      for (const side of [-40, -20, 0, 20, 40]) send('zombie', at(-340, side), 0);
      for (const k of [-40, 40]) send('zombie', at(k, 330), 3);
    }
    advance();
    return t;
  };
}
