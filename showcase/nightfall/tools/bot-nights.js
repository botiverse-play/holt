// The showcase for a level's step of nights, recorded offline by tools/headless.mjs
// (`--scenario nights --query '?level=coast&autostart=1&lang=en'`): the coast level, whose last step is to hold four
// nights. The first night is lived through before the rod, the fish and the wolf are done, so that the step of nights
// is reached on the second day: it then counts the night already survived (1/4) instead of being won on the spot, and
// the level is won at the fourth dawn. Like the other bots it is a showcase, not a fair run: it stocks up through the
// debug API and the nights are run at twenty times the speed with the survivor out of reach of harm, while the
// crafting, the casting, the striking, the taming and the passing of the nights go through the game's own code.
import { findShore } from './bot-fishing.js';

export function installNights(g, fps, advance) {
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
  const mark = (msg) => console.log(`[nights] ${(frame / fps).toFixed(1)}s ${msg}`);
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
  // The nearest wild wolf, and a free tile of land beside it to stand on.
  const wolves = new Set(g.debug.kinds().filter((k) => k.tame).map((k) => k.sprite));
  const nearestWolf = () => {
    let best = -1;
    let bd = Infinity;
    const mobs = g.debug.mobs();
    for (let s = 0; s < mobs.length; s++) {
      if (!wolves.has(mobs[s].sprite) || (mobs[s].mode !== 1 && mobs[s].mode !== 2)) continue;
      const d = Math.hypot(mobs[s].x - p.x, mobs[s].y - p.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  const standNear = (x, y, r) => {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const wx = x + Math.cos(a) * r;
      const wy = y + Math.sin(a) * r;
      if (w.isLand(wx, wy) && !w.blocked[Math.floor(wy / 40) * 96 + Math.floor(wx / 40)]) return [wx, wy];
    }
    return null;
  };

  const SHOW = 2.2; // seconds of each night that are shown at the clip's speed
  const GAP = 1.2; // seconds of each morning that are shown
  const FF = 20; // the nights are run on at this many times the speed of the clip
  let stage = 'start';
  let night = 0;
  let nightAt = 0;
  let nextAt = 0;
  let shore = null;
  let biteAt = -1;
  let castAt = Infinity;
  let askedAt = 0;
  let tryAt = 0;
  let nightsAt = 0;
  const startNight = (t) => {
    night++;
    nightAt = t;
    const spear = slot('spear');
    if (spear >= 0) g.useSlot(spear);
    g.debug.skipTo('night');
    mark(`night ${night} falls (wave ${g.wave + g.waveBase})`);
  };

  return () => {
    const t = frame++ / fps;
    simNow = Math.max(simNow, g.clock.simTimeMs);
    if (once('setup', t, 0)) {
      g.hurtPlayer = () => {}; // the nights are a show of the step, not a fight to the death
      g.damageStructure = () => {};
    }
    if (once('rod', t, 1.4)) {
      g.debug.give('twigs', 3);
      g.debug.give('rope', 1);
      g.debug.give('flint', 1);
      g.debug.craft('rod');
      mark(`rod crafted: step ${g.objectives[g.obj.i]?.id}`);
    }
    if (once('panel', t, 2.7)) g.ui.showCraft = false; // the recipe was on show long enough
    // The first night, before the step of nights is current: it is the night the step will count.
    if (once('night1', t, 3.2)) startNight(t);

    // The nights: each is shown for a moment as the dead come out of the rifts, then run on to its dawn.
    if (night >= 1 && g.mode === 'play' && g.phase === 'night' && t - nightAt > SHOW) {
      const foe = nearestDead();
      if (foe >= 0) g.setOrder(g.mobOrder(g.zworld.entityAt(foe)));
      run(FF);
      if (g.phase !== 'night') {
        nextAt = t + GAP;
        mark(`dawn of day ${g.day}: step ${g.objectives[g.obj.i]?.id} ${g.obj.n}`);
      }
    }

    // The second day: two fish from the shore, then a wolf.
    if (stage === 'start' && night === 1 && g.mode === 'play' && g.phase === 'day' && t >= nextAt) {
      stage = 'fish';
      shore = findShore(g);
      if (shore) {
        for (const n of g.nodes) if (Math.hypot(n.x - shore.stand[0], n.y - shore.stand[1]) < 170) n.gone = true;
        g.debug.teleport(shore.back[0], shore.back[1]);
      }
      g.useSlot(slot('rod'));
      castAt = t + 0.9;
      mark(`to the shore: step ${g.objectives[g.obj.i]?.id}`);
    }
    if (stage === 'fish') {
      const f = g.fishing;
      if (f?.state === 'bite') {
        if (biteAt < 0) biteAt = t;
        if (t - biteAt > 0.3) {
          g.strike();
          castAt = t + 1.1;
          mark(`fish caught: step ${g.objectives[g.obj.i]?.id} ${g.obj.n}`);
        }
      } else {
        biteAt = -1;
        if (f?.state === 'wait') run(3); // the wait for a bite is shortened
        if (!f && !p.order && t >= castAt) {
          if (shore) g.setOrder({ kind: 'fish', x: shore.water[0], y: shore.water[1] });
          castAt = Infinity;
          askedAt = t;
        } else if (!f && !p.order && t - askedAt > 2.5) castAt = t; // the cast did not come off: ask again
      }
      if (g.obj.i >= 2) {
        stage = 'tame';
        g.debug.give('raw_meat', 1);
        tryAt = t + 0.4;
        mark(`two fish: step ${g.objectives[g.obj.i]?.id}`);
      }
    }
    if (stage === 'tame') {
      if (g.obj.i >= 3) {
        stage = 'nights';
        nightsAt = t;
        mark(`wolf tamed: step ${g.objectives[g.obj.i]?.id} ${g.obj.n}`);
      } else if (!p.order && t >= tryAt) {
        const s = nearestWolf();
        if (s >= 0) {
          const spot = standNear(g.zpos.x[s], g.zpos.y[s], 130);
          if (spot) g.debug.teleport(spot[0], spot[1]);
          g.setOrder(g.mobOrder(g.zworld.entityAt(s)));
          mark('off to the wolf');
        }
        tryAt = t + 5;
      }
    }
    // The step of nights is current: the nights already survived count, and the fourth dawn wins the level.
    if (stage === 'nights' && g.mode === 'play' && g.phase === 'day' && t >= nextAt && t - nightsAt > 2.5 && night < 4) startNight(t);
    if (g.mode === 'won' && once('won', t, 0)) mark('level complete');

    advance();
    return t;
  };
}
