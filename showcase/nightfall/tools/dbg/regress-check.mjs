// Regression probe for two bugs found while building 0.11: idle animals used to hunt the player from anywhere on the
// map, and creature names piled up "mob." after a language switch. Usage: bun tools/dbg/regress-check.mjs
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + '?autostart=1&lang=en');
await page.waitForFunction(() => window.__game);
await page.waitForTimeout(500);
const r = await page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  // 1. Animals that have not been provoked keep their distance: none comes within 250 px in three seconds.
  const near = () => Math.min(...g.debug.mobs().map((m) => Math.hypot(m.x - p.x, m.y - p.y)));
  const start = near();
  g.debug.ff(3);
  const after = near();
  // 2. Creature names follow the language, also after switching back and forth.
  g.setLanguage('zh');
  const zh = g.debug.mobs().map((m) => m.name);
  g.setLanguage('en');
  const en = g.debug.mobs().map((m) => m.name);
  return { start: Math.round(start), after: Math.round(after), zh, en };
});
await browser.close();
const keep = r.after >= 250;
const names = r.zh.every((n) => /^(野狼|野猪|鳄鱼|落难者|僵尸|疾行僵尸|巨尸)$/.test(n)) && r.en.every((n) => /^(Wild wolf|Boar|Crocodile|Castaway|Zombie|Runner|Brute)$/.test(n));
console.log(`${keep ? 'PASS' : 'FAIL'}  unprovoked animals keep their distance  — nearest ${r.start} px → ${r.after} px after 3 s`);
console.log(`${names ? 'PASS' : 'FAIL'}  creature names follow the language  — zh ${JSON.stringify(r.zh)} en ${JSON.stringify(r.en)}`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exitCode = keep && names && !problems.length ? 0 : 1;
