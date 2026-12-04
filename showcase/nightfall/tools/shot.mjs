// Headless-Chromium harness: opens dist/nightfall.html, optionally runs a scenario, saves screenshots, reports errors.
// Usage: node tools/shot.mjs [--w 1280] [--h 720] [--dpr 1] [--query "seed=1"] [--scenario name] [--html path]
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const width = Number(opt('w', 1280));
const height = Number(opt('h', 720));
const dpr = Number(opt('dpr', 1));
const query = opt('query', 'autostart=1');
const pageUrl = pathToFileURL(path.resolve(opt('html', 'dist/nightfall.html'))).href; // --html: another build of the page
const scenarioName = opt('scenario', null);

const candidates = [
  process.env.CHROMIUM_PATH,
  path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'),
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chromium binary found');
await mkdir('shots', { recursive: true });

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--enable-webgl', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
const page = await context.newPage();

const problems = [];
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') problems.push(`[console.${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => problems.push(`[pageerror] ${err.message}\n${err.stack ?? ''}`));
page.on('requestfailed', (req) => problems.push(`[requestfailed] ${req.url()} ${req.failure()?.errorText}`));

const shot = async (label) => {
  const out = path.resolve('shots', `nightfall-${label}.png`);
  try {
    await page.screenshot({ path: out, timeout: Number(process.env.SHOT_TIMEOUT ?? 30000) });
  } catch (err) {
    // Is the page still answering, or is its main thread stuck?
    const state = await Promise.race([
      page.evaluate(() => ({ info: window.__demoInfo?.(), now: Math.round(performance.now()), frame: window.__game?.game?.loop?.frame })),
      new Promise((resolve) => setTimeout(() => resolve('page.evaluate timed out: main thread is stuck'), 5000)),
    ]).catch((e) => `evaluate failed: ${e.message}`);
    console.log(`shot ${label} failed: ${err.message.split('\n')[0]}\n  page says: ${JSON.stringify(state)}`);
    throw err;
  }
  console.log(`shot ${out}`);
};
const sleep = (ms) => page.waitForTimeout(ms);
const info = () => page.evaluate(() => window.__demoInfo?.() ?? null);

await page.goto(pageUrl + (query ? `?${query}` : ''));
await page.waitForFunction(() => window.__game, null, { timeout: 20000 }).catch(() => problems.push('[boot] window.__game never appeared'));

try {
  if (scenarioName) {
    const { scenarios } = await import('./scenarios.mjs');
    if (!scenarios[scenarioName]) throw new Error(`No scenario "${scenarioName}"`);
    const goto = async (q = '') => {
      await page.goto(pageUrl + (q ? `?${q}` : ''));
      await page.waitForFunction(() => window.__game, null, { timeout: 20000 });
    };
    await scenarios[scenarioName]({ page, shot, sleep, info, goto, width, height });
  } else {
    await sleep(Number(opt('wait', 1500)));
    // --steps '[{ "eval": "js", "wait": 300, "shot": "name" }, …]' drives the page between screenshots
    const steps = opt('steps', null) ? JSON.parse(opt('steps')) : [{ wait: Number(opt('wait', 1500)), shot: 'smoke' }];
    for (const step of steps) {
      if (step.eval) console.log('eval', JSON.stringify(await page.evaluate(step.eval)));
      if (step.wait) await sleep(step.wait);
      if (step.shot) await shot(step.shot);
    }
  }
} finally {
  const state = await info().catch(() => null);
  if (state) console.log('info', JSON.stringify(state));
  await browser.close();
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of [...new Set(problems)].slice(0, 30)) console.log(p);
  process.exitCode = 1;
} else {
  console.log('\nno console errors, page errors, or failed requests');
}
