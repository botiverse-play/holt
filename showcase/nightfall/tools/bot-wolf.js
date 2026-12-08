// The showcase for the wolf, recorded offline by tools/record.mjs (`--bot tools/bot-wolf.js --clips wolf:21`): a wild
// wolf is fed and tamed, follows three tiles behind, goes hungry and waits where it stands, is fed again, and steps
// aside when the survivor walks into it.
// Like the other bots it is a showcase, not a fair run: the food is given, the place is cleared, and no wave comes.
export function installWolf(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[wolf] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const mine = () => g.pals().find((c) => c.sprite === 'wolf');
  const walk = (dx, dy) => g.setOrder({ kind: 'move', x: p.x + dx, y: p.y + dy });

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.nightSpawned = 999; // daylight throughout: no wave
      g.ui.showCraft = false;
      for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 560) g.removeNode(n);
      for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
      g.debug.give('raw_meat', 3);
      const e = g.debug.spawnMob('wolf', p.x + 150, p.y + 20);
      g.zstat.stun[g.zworld.slotOf(e)] = 1e9; // it stands still to be looked at
      window.__wolf = e;
      mark('a wild wolf');
    }
    if (once('tame', t, 1.4)) {
      g.setOrder({ kind: 'tame', entity: window.__wolf });
      mark('fed with raw meat: tamed');
    }
    if (once('away', t, 4.4)) {
      walk(430, 0);
      mark('the survivor walks off: it follows, three tiles behind');
    }
    if (once('hungry', t, 8.4)) {
      const c = mine();
      g.zstat.fed[c.slot] = 0.4;
      mark('its meal is gone: it waits where it stands');
    }
    if (once('on', t, 9.6)) {
      walk(190, 0);
      mark('the survivor walks on: it does not follow');
    }
    if (once('feed', t, 12.4)) {
      g.setOrder({ kind: 'feed', entity: window.__wolf });
      mark('fed again: it falls in beside him');
    }
    if (once('through', t, 16.2)) {
      const c = mine();
      const d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
      walk(((c.x - p.x) / d) * 280, ((c.y - p.y) / d) * 280); // straight at it, and on past
      mark('the survivor walks into it: it steps aside');
    }
    if (once('back', t, 19.2)) {
      const c = mine();
      walk(c.x - p.x - 110, c.y - p.y); // and back to where it stands
      mark('and back');
    }
    advance();
  };
}
