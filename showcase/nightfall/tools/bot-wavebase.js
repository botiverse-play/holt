// The showcase for the wave bases of the levels, recorded offline by tools/headless.mjs
// (`--scenario wavebase --query '?level=wood&autostart=1&lang=en'`): the last level's first night is the fourth wave
// and brings no leader; its second night is the fifth wave and brings the leader, which is that level's first step.
// Like the other bots it is a showcase, not a fair run: the survivor is out of reach of harm, the nights are run at
// sixteen times the speed until the dead have come out, and the passing of the nights goes through the game's own code.
export function installWavebase(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[wavebase] ${(frame / fps).toFixed(1)}s ${msg}`);
  let simNow = 0;
  // Run the game on at `n` times the speed of the clip: one frame of the clip is `n` steps of the game.
  const run = (n) => {
    for (let i = 0; i < n; i++) {
      simNow += 1000 / fps;
      g.step(1 / fps, simNow);
    }
  };
  const state = () => `night ${g.wave} = wave ${g.wave + g.waveBase}, ${g.debug.wave().size} of the dead, leader due ${g.leaderDue}`;
  const FF = 16;

  return () => {
    const t = frame++ / fps;
    simNow = Math.max(simNow, g.clock.simTimeMs);
    if (once('safe', t, 0.3)) {
      g.hurtPlayer = () => {};
      g.damageStructure = () => {};
      mark(`day 1: ${state()}`);
    }
    if (once('night1', t, 2.0)) {
      g.debug.skipTo('night');
      mark(`nightfall: ${state()}`);
    }
    if (t >= 2.0 && t < 6.3) run(FF); // the first night, seventy seconds of it in four and a bit
    if (once('dawn', t, 6.4)) mark(`dawn: day ${g.day}, ${state()}`);
    if (once('night2', t, 8.0)) {
      g.debug.skipTo('night');
      mark(`nightfall: ${state()}`);
    }
    if (t >= 8.0 && t < 9.6) run(FF); // the dead come out; the leader follows the third of them
    if (once('leader', t, 9.8)) {
      const l = g.debug.leader();
      mark(`leader out: ${!!l}${l ? ` at ${Math.round(Math.hypot(l.x - g.player.x, l.y - g.player.y))} px from the survivor` : ''}`);
    }
    advance();
  };
}
