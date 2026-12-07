// Probe for the phone (2026-12-07): a finger plays the game by tapping, as a mouse does by clicking — there is no
// movement stick; the page offers a phone the whole screen (the banner) and a place on the home screen (the manifest,
// the icons, the browser's install prompt, or the note that says how); and it opens with no network, from the copy
// the service worker keeps.
// Usage: bun tools/dbg/mobile-check.mjs [--dir <folder with index.html and the files next to it>]
//   The folder is served over http://localhost (a service worker needs that): the built showcase folder
//   (../../public/showcase/nightfall) unless --dir says otherwise.
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const dir = path.resolve(arg('--dir') ?? '../../public/showcase/nightfall');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const live = new Set(); // the pages a step opened: a step that fails has them closed for it
const close = async (ctx) => { live.delete(ctx); await ctx.close(); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
    for (const ctx of live) await ctx.close().catch(() => {});
    live.clear();
  }
};
const problems = [];
let quiet = false; // while the probe itself cuts the site off, a request that fails for that reason is not a fault of the page

// --- the site: the folder over http://localhost. `marker` is stamped into the page (to tell one version from the
// next), `down` cuts the network, `slow` holds the page back (a phone on a bad line).
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const site = { marker: '', down: false, slow: 0 };
const server = http.createServer(async (req, res) => {
  if (site.down) { req.socket.destroy(); return; }
  const url = new URL(req.url, 'http://localhost');
  const file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  if (file === 'favicon.ico') { res.writeHead(204); res.end(); return; }
  if (site.slow && file === 'index.html') await new Promise((resolve) => setTimeout(resolve, site.slow));
  let body;
  try { body = await fs.promises.readFile(path.join(dir, file)); } catch { res.writeHead(404); res.end('not found'); return; }
  if (file === 'index.html') {
    // Before the page's own closing tag: the bundle may contain the text "</body>" in its code, and the first one
    // would be inside the script.
    const stamp = `<script>window.__marker=${JSON.stringify(site.marker)};window.__markerAt=performance.now()</script>`;
    const html = body.toString('utf8');
    const at = html.lastIndexOf('</body>');
    body = Buffer.from(html.slice(0, at) + stamp + html.slice(at));
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
});
await new Promise((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${server.address().port}`;

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ANDROID };
const UPRIGHT = { ...PHONE, viewport: { width: 390, height: 844 } };
const DESKTOP = { viewport: { width: 1280, height: 720 } };

/** A page with the game's main menu up, and helpers for looking at the dialogs and tapping their buttons. */
const open = async (options, query = 'lang=zh', init = null, url = `${origin}/index.html?${query}`) => {
  const ctx = await browser.newContext(options);
  live.add(ctx);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !(quiet && /Failed to load resource/.test(m.text()))) problems.push(m.location().url ? `${m.text()} @ ${m.location().url}` : m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.modal, null, { timeout: 90000 });
  await page.evaluate(() => {
    const g = window.__game;
    const canvas = g.game.canvas;
    const box = () => g.modal.root.list[1];
    const texts = () => (g.modal ? box().list.filter((c) => typeof c.text === 'string').map((c) => ({ text: c.text, x: box().x + c.x, y: box().y + c.y })) : []);
    window.__probe = {
      onScreen: (lx, ly) => { const r = canvas.getBoundingClientRect(); return { x: r.left + (lx / 1280) * r.width, y: r.top + (ly / 720) * r.height }; },
      texts,
      /** A settings row by its label: where its button is in the view, and the value it shows. */
      row: (label) => {
        const all = texts();
        const lab = all.find((c) => c.text === label);
        const btn = lab && g.modal.buttons.find((b) => Math.abs(b.y + b.h / 2 - (lab.y + 10)) < 8);
        const value = btn && all.find((c) => c !== lab && Math.abs(c.y + 9 - (btn.y + btn.h / 2)) < 8);
        return btn ? { x: btn.x + btn.w / 2, y: btn.y + btn.h / 2, value: value?.text ?? null } : null;
      },
      /** Every text of the HUD, to see what the top line says. */
      hud: () => {
        const out = [];
        const walk = (n) => { for (const c of n.list ?? []) { if (typeof c.text === 'string' && c.text) out.push(c.text); walk(c); } };
        walk(g.hudRoot);
        return out;
      },
    };
  });
  const tapView = async (lx, ly) => { const at = await page.evaluate(([x, y]) => window.__probe.onScreen(x, y), [lx, ly]); await page.touchscreen.tap(at.x, at.y); };
  const tapRow = async (label) => { const r = await page.evaluate((l) => window.__probe.row(l), label); if (r) await tapView(r.x, r.y); return r; };
  return { ctx, page, tapView, tapRow };
};
const bar = (page) => page.evaluate(() => {
  const h = document.getElementById('hint');
  const r = h.getBoundingClientRect();
  const s = window.__game.game.canvas.getBoundingClientRect();
  return { hidden: h.hidden, text: h.innerText.replace(/\s+/g, ' ').trim(), rect: [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v)), inner: [innerWidth, innerHeight], stage: [s.left, s.top, s.right, s.bottom].map((v) => Math.round(v)) };
});
const inside = (r, w, h) => r[0] >= 0 && r[1] >= 0 && r[2] <= w && r[3] <= h;

await step('phone: the banner offers full screen and a place on the home screen', async () => {
  const { ctx, page } = await open(PHONE);
  const b = await bar(page);
  check(!b.hidden && b.text === '全屏玩更舒服 全屏 加到桌面 ×' && inside(b.rect, b.inner[0], b.inner[1]),
    'phone: the banner offers full screen and a place on the home screen',
    `banner "${b.text}" at ${b.rect.join(',')} in ${b.inner.join('×')}`);
  const title = await page.evaluate(() => window.__probe.texts().map((c) => c.text));
  check(title.includes('点地面走 · 点东西干活') && !title.some((x) => /WASD|左键/.test(x)),
    'phone: the main menu tells a finger how to play',
    `lines: ${title.slice(1, 5).join(' / ')}`);
  await close(ctx);
});

await step('phone: full screen', async () => {
  const { ctx, page } = await open(PHONE);
  await page.tap('#hint-full', { timeout: 8000 });
  await page.waitForTimeout(400);
  let s = await page.evaluate(() => ({ fs: window.__pwa.fullscreen(), hidden: document.getElementById('hint').hidden, stored: localStorage.getItem('nightfall-v4-screen-hint'), el: document.fullscreenElement?.tagName ?? null }));
  let how = `the browser's own Fullscreen API (document.fullscreenElement = ${s.el})`;
  if (!s.fs) {
    // Headless Chromium may refuse full screen. The code path is then taken with a stand-in for the API.
    how = 'a stand-in for the Fullscreen API (the headless browser refused the real one)';
    await page.evaluate(() => {
      const root = document.documentElement;
      Object.defineProperty(document, 'fullscreenElement', { get: () => window.__fs ?? null, configurable: true });
      Element.prototype.requestFullscreen = function () { window.__fs = this; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
      document.exitFullscreen = () => { window.__fs = null; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
      return root.requestFullscreen.call(root);
    });
    await page.waitForTimeout(200);
    s = await page.evaluate(() => ({ fs: window.__pwa.fullscreen(), hidden: document.getElementById('hint').hidden, stored: localStorage.getItem('nightfall-v4-screen-hint') }));
  }
  check(s.fs && s.hidden && s.stored === '1', 'phone: full screen', `tapped 全屏: full screen ${s.fs}, banner hidden ${s.hidden}, asked again no more (${s.stored}); by ${how}`);
  // Leaving full screen must not bring the banner back: it was answered.
  await page.evaluate(() => (document.exitFullscreen || document.webkitExitFullscreen).call(document));
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => ({ fs: window.__pwa.fullscreen(), hidden: document.getElementById('hint').hidden }));
  check(!out.fs && out.hidden, 'phone: leaving full screen does not bring the banner back', `full screen ${out.fs}, banner hidden ${out.hidden}`);
  await close(ctx);
});

await step('phone: closing the banner', async () => {
  const { ctx, page } = await open(PHONE);
  await page.tap('#hint-close', { timeout: 8000 });
  const a = await page.evaluate(() => document.getElementById('hint').hidden);
  await page.reload();
  await page.waitForFunction(() => window.__game && window.__game.modal, null, { timeout: 90000 });
  const b = await bar(page);
  check(a && b.hidden, 'phone: closing the banner keeps it closed', `hidden after the tap ${a}, after a reload ${b.hidden}`);
  await close(ctx);
});

await step("phone: the browser's install prompt", async () => {
  const { ctx, page, tapRow } = await open(PHONE);
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt');
    e.prompt = () => { window.__prompted = true; return Promise.resolve(); };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
  });
  const state = await page.evaluate(() => window.__pwa.installState());
  await page.evaluate(() => window.__game.modal.buttons[4].onClick()); // the main menu's 设置
  await page.waitForFunction(() => window.__game.modal.kind === 'settings');
  await page.waitForTimeout(700); // the dialog springs into place
  const row = await tapRow('添加到桌面');
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ prompted: window.__prompted === true, toast: window.__game.lastToast, state: window.__pwa.installState() }));
  check(state === 'ready' && row?.value === '添加' && after.prompted && after.toast === '已添加到桌面',
    "phone: the browser's install prompt",
    `the prompt was on offer (${state}), the row shows "${row?.value}"; tapped: prompt() called ${after.prompted}, toast "${after.toast}", now ${after.state}`);
  await close(ctx);
});

await step('phone: the note that says how to add it, when the browser has no prompt', async () => {
  const { ctx, page } = await open(PHONE);
  await page.tap('#hint-add', { timeout: 8000 });
  const note = await page.evaluate(() => ({ hidden: document.getElementById('howto').hidden, text: document.getElementById('howto-text').textContent }));
  await page.tap('#howto-ok', { timeout: 8000 });
  const closed = await page.evaluate(() => document.getElementById('howto').hidden);
  check(!note.hidden && /添加到主屏幕/.test(note.text) && /三星浏览器/.test(note.text) && closed,
    'phone: the note that says how to add it, when the browser has no prompt',
    `note: "${note.text}" → 知道了 closes it: ${closed}`);
  await close(ctx);
});

await step('iPhone: no Fullscreen API, and the note for Safari', async () => {
  const { ctx, page } = await open({ ...PHONE, userAgent: IPHONE }, 'lang=zh', () => { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; });
  await page.tap('#hint-full', { timeout: 8000 });
  const full = await page.evaluate(() => ({ hidden: document.getElementById('howto').hidden, text: document.getElementById('howto-text').textContent }));
  await page.tap('#howto-ok', { timeout: 8000 });
  await page.tap('#hint-add', { timeout: 8000 });
  const add = await page.evaluate(() => ({ hidden: document.getElementById('howto').hidden, text: document.getElementById('howto-text').textContent }));
  check(!full.hidden && /没有全屏/.test(full.text) && !add.hidden && /分享按钮/.test(add.text),
    'iPhone: no Fullscreen API, and the note for Safari',
    `全屏 → "${full.text}"; 加到桌面 → "${add.text}"`);
  await close(ctx);
});

await step('phone: the manifest and the icons', async () => {
  const { ctx, page } = await open(PHONE);
  const m = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    const url = new URL(link?.href ?? 'about:blank', location.href).href;
    const man = link ? await (await fetch(url)).json() : null;
    const icons = await Promise.all((man?.icons ?? []).map((i) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ src: i.src, sizes: i.sizes, purpose: i.purpose, w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve({ src: i.src, sizes: i.sizes, purpose: i.purpose, w: 0, h: 0 });
      img.src = new URL(i.src, url).href;
    })));
    const apple = document.querySelector('link[rel="apple-touch-icon"]');
    return { href: link?.getAttribute('href') ?? null, url, man, icons, apple: apple?.getAttribute('href') ?? null, type: (await fetch(url)).headers.get('content-type') };
  });
  const ok = m.href === './manifest.webmanifest' && m.man?.name === '孤岛守夜 · Nightfall' && m.man.short_name === '孤岛守夜' && m.man.start_url === './' && m.man.scope === './'
    && m.man.display === 'fullscreen' && m.man.orientation === 'landscape'
    && m.icons.length === 3 && m.icons.every((i) => `${i.w}x${i.h}` === i.sizes) && m.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')
    && m.apple === './apple-touch-icon.png' && /manifest\+json/.test(m.type ?? '');
  check(ok, 'phone: the manifest and the icons',
    `${m.href} (${m.type}): "${m.man?.name}", display ${m.man?.display}, ${m.man?.orientation}, start ${m.man?.start_url}; icons ${m.icons.map((i) => `${i.src} ${i.w}×${i.h} ${i.purpose}`).join(', ')}; apple-touch-icon ${m.apple}`);
  await close(ctx);
});

await step('phone: opens with no network, and gets the new version when there is one', async () => {
  const { ctx, page } = await open(PHONE);
  await page.waitForFunction(() => window.__pwa.sw() === 'ready' && navigator.serviceWorker.controller, null, { timeout: 60000 });
  const sw = await page.evaluate(async () => {
    const names = await caches.keys();
    const cache = await caches.open(names[0]);
    return { names, files: (await cache.keys()).map((r) => new URL(r.url).pathname.split('/').pop() || '(the folder)').sort(), scope: (await navigator.serviceWorker.getRegistration()).scope };
  });
  check(sw.names.length === 1 && /^nightfall-[0-9a-f]{12}$/.test(sw.names[0]) && sw.files.join(',') === '(the folder),apple-touch-icon.png,icon-192.png,icon-512.png,icon-maskable-512.png,index.html,manifest.webmanifest',
    'phone: the service worker keeps a copy of the page and its files',
    `${sw.names[0]} holds ${sw.files.join(', ')}; scope ${sw.scope}`);
  const load = async () => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game && window.__game.modal, null, { timeout: 90000 });
    return page.evaluate(() => ({ marker: window.__marker, at: Math.round(window.__markerAt), source: navigator.serviceWorker.controller ? 'service worker' : 'network' }));
  };
  // While the probe itself cuts the network, a request that fails for that reason is reported in the console by the
  // browser: that is what the probe did, not what the page did.
  const cut = async (down) => { quiet = down; site.down = down; await ctx.setOffline(down); };
  await cut(true);
  const off1 = await load();
  await page.evaluate(() => window.__game.modal.buttons[1].onClick()); // 新游戏: the run starts from the saved copy
  await page.waitForFunction(() => window.__game.mode === 'play');
  const said = await page.waitForFunction(() => window.__game.lastToast === '当前离线：正在玩这台设备上存好的副本', null, { timeout: 6000 }).then(() => true, () => false);
  check(off1.marker === '' && off1.source === 'service worker' && said, 'phone: opens with no network',
    `offline reload: the menu is up, served by the ${off1.source}; a new run says it is playing the saved copy: ${said}`);
  // The network is there but the site is not: the saved copy again.
  await cut(false);
  quiet = true;
  site.down = true;
  const off2 = await load();
  site.down = false;
  quiet = false;
  check(off2.marker === '' && off2.source === 'service worker', 'phone: opens when the site cannot be reached', `the site refused the connection: got "${off2.marker}" from the ${off2.source}`);
  site.marker = 'v2';
  const on2 = await load();
  check(on2.marker === 'v2', 'phone: a new version is there at the next opening', `online reload with a new page on the site: got "${on2.marker}"`);
  await cut(true);
  const off3 = await load();
  check(off3.marker === 'v2', 'phone: the copy is kept up to date', `offline reload after that: got "${off3.marker}"`);
  // A slow line: the saved copy opens at once, and the new page replaces it for the next opening.
  await cut(false);
  site.marker = 'v3';
  site.slow = 7000;
  const slow = await load();
  site.slow = 0;
  check(slow.marker === 'v2' && slow.at < 5500, 'phone: a slow line opens the saved copy at once', `the site held the page back 7 s: got "${slow.marker}" ${slow.at} ms after the opening began`);
  await page.waitForTimeout(9000); // the answer that was waited for arrives and is kept
  await cut(true);
  const off4 = await load();
  check(off4.marker === 'v3', 'phone: and the slow answer is the copy for the next opening', `offline reload after that: got "${off4.marker}"`);
  await cut(false);
  site.marker = '';
  await close(ctx);
});

await step('desktop: no banner, and the texts are for keys and a mouse', async () => {
  const { ctx, page } = await open(DESKTOP);
  const b = await bar(page);
  const texts = await page.evaluate(() => ({ title: window.__probe.texts().map((c) => c.text), hud: window.__probe.hud() }));
  await page.evaluate(() => window.__game.modal.buttons[4].onClick());
  await page.waitForFunction(() => window.__game.modal.kind === 'settings');
  await page.waitForTimeout(700); // the dialog springs into place
  const rows = await page.evaluate(() => ['全屏', '添加到桌面', '声音', '音量', '振动', '目标标记', '语言', '导出存档', '导入存档'].map((l) => [l, window.__probe.row(l)?.value]));
  check(b.hidden && texts.title.includes('WASD 移动 · 左键点东西干活 · 空格对最近的目标动手') && texts.hud.includes('WASD 移动 · 左键交互 · 空格动作 · 右键物品栏丢弃 · Esc 暂停') && !texts.hud.some((x) => /点地面走/.test(x)),
    'desktop: no banner, and the texts are for keys and a mouse',
    `banner hidden ${b.hidden}; menu line "${texts.title[2]}"; top line "${texts.hud.find((x) => /WASD/.test(x))}"`);
  check(rows.every(([l, v]) => v) && rows[0][1] === '关' && rows[1][1] === '怎么加' && rows.length === 9,
    'desktop: settings has the two rows, and no stick row',
    rows.map(([l, v]) => `${l} ${v}`).join(' · '));
  await close(ctx);
});

await step('phone held upright: the banner sits above the turned stage', async () => {
  const { ctx, page } = await open(UPRIGHT);
  const b = await bar(page);
  check(!b.hidden && b.rect[3] <= b.stage[1] && b.text === '全屏 加到桌面 ×', 'phone held upright: the banner sits above the turned stage',
    `banner "${b.text}" ends at y ${b.rect[3]}, the stage begins at y ${b.stage[1]}`);
  await close(ctx);
});

await step('opened from the home screen: no banner, and settings says it is added', async () => {
  const { ctx, page, tapRow } = await open(PHONE, 'lang=zh', () => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q) => (q === '(display-mode: standalone)' ? { matches: true, addEventListener() {}, removeEventListener() {} } : real(q));
  });
  const b = await bar(page);
  await page.evaluate(() => window.__game.modal.buttons[4].onClick());
  await page.waitForFunction(() => window.__game.modal.kind === 'settings');
  await page.waitForTimeout(700); // the dialog springs into place
  const row = await tapRow('添加到桌面');
  check(b.hidden && row?.value === '已添加' && (await page.evaluate(() => document.getElementById('howto').hidden)),
    'opened from the home screen: no banner, and settings says it is added', `banner hidden ${b.hidden}; row shows "${row?.value}"; tapping it opens nothing`);
  await close(ctx);
});

await step('opened from a file: nothing is fetched, and settings says so', async () => {
  const { ctx, page } = await open(PHONE, 'lang=zh', null, pathToFileURL(path.join(dir, 'index.html')).href + '?lang=zh');
  const s = await page.evaluate(async () => ({
    manifest: !!document.querySelector('link[rel="manifest"]'), state: window.__pwa.installState(), sw: window.__pwa.sw(),
    registered: await navigator.serviceWorker.getRegistrations().then((r) => r.length, () => 0), // a file has no service workers: the browser refuses the question
  }));
  await page.evaluate(() => window.__game.modal.buttons[4].onClick());
  await page.waitForFunction(() => window.__game.modal.kind === 'settings');
  await page.waitForTimeout(700); // the dialog springs into place
  const row = await page.evaluate(() => window.__probe.row('添加到桌面'));
  check(!s.manifest && s.state === 'no' && s.sw === 'none' && s.registered === 0 && row?.value === '不可用',
    'opened from a file: nothing is fetched, and settings says so', `manifest link ${s.manifest}, install state ${s.state}, service worker ${s.sw} (${s.registered} registered), row shows "${row?.value}"`);
  await close(ctx);
});

await browser.close();
server.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
