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

fs.mkdirSync(path.join(root, 'out'), { recursive: true });
const bundle = await build({
  entryPoints: [path.join(here, 'playbot-entry.js')], bundle: true, platform: 'node', format: 'esm', write: false,
  external: ['@napi-rs/canvas'], loader: { '.png': 'empty', '.webp': 'empty', '.json': 'json' }, logLevel: 'warning',
});
const bundleFile = path.join(root, 'out/playbot-bundle.mjs');
fs.writeFileSync(bundleFile, bundle.outputFiles[0].text);
const mod = await import(pathToFileURL(bundleFile).href);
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
  const end = m.won ? 'WON' : m.died ? 'DIED' : 'stuck';
  console.log(`seed ${String(r.seed).padStart(3)}  ${end.padEnd(5)}  step ${m.reached}  ${m.seconds}s  day ${m.day}  kills ${m.kills}  falls ${m.deaths}  dropped ${m.dropped}${bot?.state.stuck ? `  (${bot.state.stuck})` : ''}  mode ${last[r.runIndex]?.mode}  modal ${last[r.runIndex]?.modal?.kind ?? '-'}`);
  if (!quiet && bot) console.log(`         ${bot.log.map((s) => `${s.id}@${s.t}s`).join(' ')}`);
  if (trace && bot) console.log(bot.trace.slice(0, 60).map((l) => `         · ${l}`).join('\n'));
  if (trace && bot) console.log(`         state ${JSON.stringify({ ...bot.state, lastOrder: undefined })}`);
}
const keys = ['won', 'died', 'stuck', 'reached', 'seconds', 'day', 'kills', 'deaths'];
console.log(`\n${report.runsCompleted} runs, ${report.totalTicks} ticks in ${(report.elapsedMs / 1000).toFixed(1)} s (${report.ticksPerSecond} ticks/s)`);
console.log('metric     min   mean    p50    p95   max');
for (const k of keys) {
  const s = report.summary[k];
  console.log(`${k.padEnd(8)} ${String(s.min).padStart(5)} ${s.mean.toFixed(1).padStart(6)} ${String(s.p50).padStart(6)} ${String(s.p95).padStart(6)} ${String(s.max).padStart(5)}`);
}
