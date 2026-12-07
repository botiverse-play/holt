// The showcase for per-blow damage, recorded offline by tools/headless.mjs (`--scenario tree`): a broadleaf tree is
// chopped in four blows and looks different after each one; the stump it leaves is chopped out with the axe; a
// conifer loses its top tier with every blow; and a boulder is mined in three, each blow cracking it further.
// Like the other bots it is a showcase, not a fair run: the tools are given, the place is cleared, and no wave comes.
export function installTree(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[tree] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const slot = (id) => p.inv.findIndex((s) => s && s.itemId === id);
  const hold = (id) => { const i = slot(id); if (i >= 0 && p.hand !== i) g.useSlot(i); }; // (a click on the slot in hand puts it away)

  let stage = -1; // 0 the broadleaf, 1 its stump, 2 the conifer, 3 the boulder
  let stageAt = 0;
  const node = [];
  const seen = {};
  const shown = []; // every frame the clip has shown, in order
  /** The standing thing of a kind nearest to (x, y). */
  const nearest = (type, x = p.x, y = p.y) => g.nodes
    .filter((n) => n.type === type && !n.gone && !n.empty)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const start = (s, type, tool, what) => {
    if (done[`start${s}`]) return; // one thing per stage
    done[`start${s}`] = true;
    stage = s;
    stageAt = frame / fps;
    node[s] = nearest(type);
    if (!node[s]) throw new Error(`no ${type} left to work on`);
    hold(tool);
    g.setOrder({ kind: 'node', node: node[s] });
    mark(what);
  };
  /** The frame of the thing being worked on, and of the ones already done. */
  const look = () => {
    for (let s = 0; s <= stage; s++) {
      const n = node[s];
      if (!n) continue;
      const f = n.gone ? 'gone' : g.nodeFrame(n);
      if (seen[s] !== f) {
        seen[s] = f;
        shown.push(f);
        mark(`${['broadleaf', 'stump', 'conifer', 'boulder'][s]}: ${f}`);
      }
    }
  };

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.nightSpawned = 999; // daylight throughout: no wave
      // The three things to work on stay: a broadleaf, and the conifer and the boulder nearest to it. The rest of
      // the glade goes, so that the clip is about them.
      const a = nearest('tree_a');
      const keep = new Set([a, nearest('tree_b', a.x, a.y), nearest('boulder', a.x, a.y)]);
      for (const n of g.nodes) if (!keep.has(n) && Math.hypot(n.x - p.x, n.y - p.y) < 300) g.removeNode(n);
      for (let i = g.zworld.count - 1; i >= 0; i--) if (g.zstat.mode[i] < 4) g.killMob(i, true);
      g.hurtPlayer = () => {};
      g.debug.give('axe', 1);
      g.debug.give('pick', 1);
      mark('an axe and a pick in the pack');
    }
    if (stage === -1 && t >= 1.0) start(0, 'tree_a', 'axe', 'the broadleaf tree: four blows');
    look();
    if (stage === 0 && node[0].empty) { stage = 1; stageAt = t; }
    if (stage === 1 && !done.stump && t >= stageAt + 0.9) { done.stump = true; g.setOrder({ kind: 'node', node: node[0] }); mark('the axe again, on the stump'); }
    if (stage === 1 && node[0].gone) { stage = 2; stageAt = t; }
    if (stage === 2 && t >= stageAt + 0.6) start(2, 'tree_b', 'axe', 'the conifer: four blows');
    if (stage === 2 && node[2]?.empty) { stage = 3; stageAt = t; }
    if (stage === 3 && t >= stageAt + 0.8) start(3, 'boulder', 'pick', 'the boulder: three blows');
    if (once('end', t, 15.8)) {
      mark('done');
      const all = shown.join(' ');
      for (const f of ['tree_a#', '.h1', '.h2', '.h3', 'stump#', 'tree_b#', 'boulder#']) {
        if (!all.includes(f)) throw new Error(`the clip never showed ${f} (saw ${all})`);
      }
      if (!node[0].gone || !node[3].gone) throw new Error('the stump or the boulder is still standing at the end');
    }
    advance();
  };
}
