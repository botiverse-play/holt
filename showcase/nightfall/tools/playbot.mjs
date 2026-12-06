// Plays the real game headless, with no rendering, through the engine's rollout runner: a bot that only does what a
// player can do plays each run from a fresh start, on a different map seed, and the outcomes are summarised.
// Usage: node tools/playbot.mjs [--runs 8] [--seed 1] [--level isle] [--seconds 1500] [--quiet]
//   --level <id>  a campaign level (its map, steps, starting wave and kit); without it, free play on the island
import { build } from 'esbuild';
import { createCanvas } from '@napi-rs/canvas';
import { runHeadlessRollouts } from '@holtjs/stage/headless';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const runs = Number(opt('runs', 8));
const baseSeed = Number(opt('seed', 1));
const level = opt('level', null);
const seconds = Number(opt('seconds', 1500));
const quiet = args.includes('--quiet');
const trace = args.includes('--trace');
const tail = Number(opt('tail', 0)); // print the last N lines of each run's trace

fs.mkdirSync(path.join(root, 'out'), { recursive: true });
const bundle = await build({
  entryPoints: [path.join(here, 'playbot-entry.js')], bundle: true, platform: 'node', format: 'esm', write: false,
  external: ['@napi-rs/canvas'], loader: { '.png': 'empty', '.webp': 'empty', '.json': 'json' }, logLevel: 'warning',
});
// The bundle is named for this process, so that several runs (one per level, say) can go on side by side.
const bundleFile = path.join(root, `out/playbot-bundle-${process.pid}.mjs`);
fs.writeFileSync(bundleFile, bundle.outputFiles[0].text);
const mod = await import(pathToFileURL(bundleFile).href);
fs.rmSync(bundleFile, { force: true });
await mod.loadAtlas(root);
globalThis.window = { devicePixelRatio: 1, innerWidth: mod.VIEW_W, innerHeight: mod.VIEW_H, location: { search: '', href: '' }, addEventListener() {} };
globalThis.document = { createElement: () => createCanvas(8, 8), getElementById: () => null };

const query = (seed) => `?autostart=1&lang=en&seed=${seed}${level ? `&level=${level}` : ''}`;
const logs = []; // each run's bot: the steps it reached and when
const last = []; // each run's scene, to look at how it ended
const botOf = (scene) => (scene.__bot ??= mod.playBot(scene));
const report = runHeadlessRollouts({
  runs, baseSeed, ticksPerRun: Math.round(seconds * 60), fps: 60,
  createScene: (_run, seed) => mod.makeScene(query(seed)),
  onTick: (stage, _tick, run) => { logs[run] = botOf(stage.scene); last[run] = stage.scene; return logs[run].tick(); },
  extractMetrics: (scene, _clock, run) => { logs[run] = botOf(scene); return logs[run].metrics(); },
});
for (const r of report.results) {
  const m = r.metrics;
  const bot = logs[r.runIndex];
  const end = m.won ? 'WON' : m.died ? 'DIED' : bot?.state.stuck ? 'stuck' : 'timeout'; // a timeout is a run that was still going
  console.log(`seed ${String(r.seed).padStart(3)}  ${end.padEnd(5)}  step ${m.reached}  ${m.seconds}s  day ${m.day}  kills ${m.kills}  falls ${m.deaths}${bot?.state.fallsAt.length ? ` (night ${bot.state.fallsAt.join(', ')})` : ''}  dropped ${m.dropped}${!m.won && !m.died && bot?.state.notes.stuck ? `  (${bot.state.notes.stuck})` : ''}  mode ${last[r.runIndex]?.mode}  modal ${last[r.runIndex]?.modal?.kind ?? '-'}`);
  if (!quiet && bot) console.log(`         ${bot.log.map((s) => `${s.id}@${s.t}s`).join(' ')}`);
  if (trace && bot) console.log(bot.trace.slice(0, 60).map((l) => `         · ${l}`).join('\n'));
  if (trace && bot) console.log(`         state ${JSON.stringify({ ...bot.state, lastOrder: undefined })}`);
  if (tail && bot && !m.won) {
    console.log(bot.trace.slice(-tail).map((l) => `         t ${l}`).join('\n'));
    console.log(bot.timeline.slice(-tail).map((l) => `         · ${l}`).join('\n'));
    console.log(`         ${JSON.stringify(snapshot(last[r.runIndex], bot))}`);
  }
}

/** How a run that did not end in a win stood when it was stopped: what the survivor had, where, and what was near. */
function snapshot(g, bot) {
  const p = g.player;
  const o = g.objectives[g.obj.i];
  const r = o?.item ? mod.RECIPES.find((x) => x.id === o.item) : null;
  const t = g.clock.simTimeMs / 1000;
  const near = (types) => g.nodes
    .filter((n) => !n.gone && !n.def.decor && types.includes(n.type))
    .map((n) => `${n.type}@${Math.round(Math.hypot(n.x - p.x, n.y - p.y))}${n.empty ? `(picked, back day ${n.regrowDay})` : ''}${bot.avoid(n) > t ? `(left alone ${Math.round(bot.avoid(n) - t)}s)` : ''}`)
    .sort((a, b) => Number(a.split('@')[1]) - Number(b.split('@')[1]))
    .slice(0, 6).join(' ');
  return {
    step: o?.id, need: o?.kind === 'have' || o?.kind === 'craft' ? `${o.item}×${o.n ?? 1} (have ${g.countItem(o.item)})` : o?.kind,
    phase: g.phase, day: g.day, hp: Math.round(p.hp), hunger: Math.round(p.hunger),
    pos: [Math.round(p.x), Math.round(p.y)], hand: p.hand >= 0 ? p.inv[p.hand]?.itemId : null,
    order: p.order ? p.order.kind : null, placing: g.placing,
    pack: p.inv.map((s) => (s ? `${s.itemId}×${s.count}` : '-')).join(' '),
    whyNotCraft: r ? g.whyNotCraft(r) : null,
    buildings: g.structures.filter((s) => !s.dead).map((s) => `${s.id}@${Math.round(Math.hypot(s.x - p.x, s.y - p.y))}`).join(' '),
    onGround: g.ground.filter((it) => !it.gone).slice(0, 12).map((it) => `${it.id}@${Math.round(Math.hypot(it.x - p.x, it.y - p.y))}${g.world.isLand(it.x, it.y) ? '' : '(sea)'}${g.world.tileOk(Math.floor(it.x / 40), Math.floor(it.y / 40), true) ? '' : '(blocked)'}`).join(' '),
    near: { twigs: near(['twigs']), flint: near(['flint']), log: near(['tree_a', 'tree_b', 'palm', 'tree_dead']), rock: near(['boulder']), clay: near(['clay']) },
    // what does not grow back: what is left on the land he is on, and what lies across the water
    finite: Object.fromEntries(['flint', 'clay', 'boulder', 'ore'].map((type) => {
      const all = g.nodes.filter((n) => n.type === type);
      return [type, { left: all.filter((n) => !n.gone).length, of: all.length, walkable: all.filter((n) => !n.gone && bot.canReach(n.x, n.y)).length }];
    })),
  };
}
const keys = ['won', 'died', 'stuck', 'reached', 'seconds', 'day', 'kills', 'deaths'];
console.log(`\n${report.runsCompleted} runs, ${report.totalTicks} ticks in ${(report.elapsedMs / 1000).toFixed(1)} s (${report.ticksPerSecond} ticks/s)`);
console.log('metric     min   mean    p50    p95   max');
for (const k of keys) {
  const s = report.summary[k];
  console.log(`${k.padEnd(8)} ${String(s.min).padStart(5)} ${s.mean.toFixed(1).padStart(6)} ${String(s.p50).padStart(6)} ${String(s.p95).padStart(6)} ${String(s.max).padStart(5)}`);
}
