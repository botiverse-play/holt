// The game on a phone (src/phone.js), in a headless Chromium that says it is one.
//   1. what puts it on a home screen: the manifest (over the whole screen, across) and its icons are there and are what they say;
//   2. the words of the offer fit the browser: the browser's own dialog, an iPhone's share button, a browser inside an app;
//   3. held upright the page asks to be turned and the game waits; turned, it goes on;
//   4. the frame has the phone's shape and fills its screen; what is on it stays on it, and the buttons are big enough to press;
//   5. the whole screen is asked for, across; the page that opens next goes there again; the offer is put off;
//   6. a finger drags the look, walks with the stick; a computer is offered nothing.
//
//   node build.mjs --publish && node tools/phone-check.mjs [folder for screenshots]
import path from 'node:path';
import { chromium } from 'playwright-core';
import { deviceOf, frameOf, howTo } from '../src/phone.js';
import { CHROME_ARGS, chromePath, servePage } from './serve.mjs';

const shots = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? null;
const problems = [];
const expect = (ok, msg) => ok || problems.push(msg);
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

// ── in Node: what a device is, and what it is told ──
{
  const w = (o) => ({
    navigator: { userAgent: o.ua, standalone: o.standalone, maxTouchPoints: o.touch ? 5 : 0 },
    screen: { width: o.size[0], height: o.size[1] },
    innerWidth: o.size[0],
    innerHeight: o.size[1],
    matchMedia: (q) => ({ matches: q === '(pointer: coarse)' ? !!o.touch : q === `(display-mode: ${o.mode})` }),
    document: { fullscreenElement: null, fullscreenEnabled: !/iPhone/.test(o.ua) },
  });
  const d = (o) => deviceOf(w(o));
  const android = d({ ua: ANDROID, size: [412, 915], touch: true });
  expect(android.phone && !android.installed && !android.apple && android.full, `an Android phone: ${JSON.stringify(android)}`);
  const iphone = d({ ua: IPHONE, size: [390, 844], touch: true });
  expect(iphone.phone && iphone.apple && !iphone.full, `an iPhone: ${JSON.stringify(iphone)}`);
  expect(d({ ua: IPHONE, size: [390, 844], touch: true, standalone: true }).installed, 'an iPhone that opened it from the home screen');
  expect(d({ ua: ANDROID, size: [412, 915], touch: true, mode: 'fullscreen' }).installed, 'an Android phone that opened it from the home screen');
  const desk = d({ ua: 'X11; Linux', size: [1920, 1080] });
  expect(!desk.phone && !desk.touch, 'a computer is a phone');
  expect(frameOf(w({ ua: 'X11; Linux', size: [1920, 1080] })).join() === '1280,720', 'the frame on a computer');
  expect(frameOf(w({ ua: IPHONE, size: [844, 390], touch: true })).join() === '1168,540', `the frame on an iPhone across: ${frameOf(w({ ua: IPHONE, size: [844, 390], touch: true }))}`);
  expect(frameOf(w({ ua: IPHONE, size: [390, 844], touch: true })).join() === '1168,540', 'the frame on an iPhone upright');
  expect(/分享/.test(howTo(iphone, false)) && howTo(android, true) === null && /菜单/.test(howTo(android, false)), 'the words for the home screen');
  expect(/浏览器打开/.test(howTo(d({ ua: `${IPHONE} MicroMessenger/8.0`, size: [390, 844], touch: true }), false)), 'the words inside another app');
}

// ── in the page ──
if (process.argv.includes('--node')) {
  for (const x of problems) console.error(`  - ${x}`);
  process.exit(problems.length ? 1 : 0);
}
const site = await servePage();
const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS });
const errors = [];
const phone = async (userAgent, w, h, setup) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, userAgent });
  await context.addInitScript(() => {
    // what a page with no window manager under it cannot do: the calls are written down
    const asked = (window.__asked = JSON.parse(sessionStorage.getItem('asked') ?? '[]'));
    const put = (x) => {
      asked.push(x);
      sessionStorage.setItem('asked', JSON.stringify(asked));
    };
    Element.prototype.requestFullscreen = async function () {
      put('full');
      if (window.__refuse) throw new Error('refused');
    };
    ScreenOrientation.prototype.lock = async (how) => put(how);
    Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => !/iPhone/.test(navigator.userAgent) });
  });
  if (setup) await context.addInitScript(setup);
  const page = await context.newPage();
  page.setDefaultTimeout(240000);
  page.on('pageerror', (e) => errors.push(e.message));
  return page;
};
const text = (page) => page.evaluate(() => document.getElementById('phone').innerText);
const started = (page, what) => page.waitForFunction((k) => window.__RENDER_ERROR__ || (window[k] && window.__phone), what);
try {
  // 1. the manifest and the icons
  const page = await phone(ANDROID, 844, 390);
  await page.goto(site.url);
  await started(page, '__menu');
  const home = await page.evaluate(async () => {
    const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const sizes = [];
    for (const icon of [...m.icons, { src: document.querySelector('link[rel=apple-touch-icon]').getAttribute('href'), sizes: '192x192' }]) {
      const img = new Image();
      img.src = icon.src;
      await img.decode();
      sizes.push(`${img.naturalWidth}x${img.naturalHeight}` === icon.sizes);
    }
    return { m, sizes };
  });
  expect(home.m.display === 'fullscreen' && home.m.orientation === 'landscape' && home.m.start_url === '/showcase/tomb-defenders-remake/', `the manifest: ${JSON.stringify(home.m)}`);
  expect(home.sizes.length === 4 && home.sizes.every(Boolean), `the icons are not their sizes: ${home.sizes}`);

  // 2. the menu's offer
  expect(/添加到桌面/.test(await text(page)) && /菜单/.test(await text(page)) && /全屏横屏玩/.test(await text(page)), `the menu offers: ${await text(page)}`);
  await page.evaluate(() => {
    const ev = new Event('beforeinstallprompt', { cancelable: true });
    ev.prompt = async () => (window.__prompted = true);
    ev.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(ev);
  });
  expect(await page.locator('#phone [data-do=home]').count() === 1, 'no button for the browser\'s own dialog');
  if (shots) await page.screenshot({ path: path.join(shots, 'phone-offer.png'), timeout: 120000 });
  await page.evaluate(() => document.querySelector('#phone [data-do=home]').click());
  expect(await page.evaluate(() => window.__prompted === true), 'the browser\'s dialog is not shown');

  // 5. the whole screen
  await page.evaluate(() => document.querySelector('#phone [data-do=whole]').click());
  await page.waitForFunction(() => window.__asked.length >= 2);
  expect((await page.evaluate(() => window.__asked.join())) === 'full,landscape', `the whole screen: ${await page.evaluate(() => window.__asked.join())}`);
  expect((await text(page)).trim() === '添加到桌面', `after that the menu shows: ${await text(page)}`);
  if (shots) await page.screenshot({ path: path.join(shots, 'phone-menu.png'), timeout: 120000 });
  await page.goto(`${site.url}?map=battle_island`);
  await started(page, '__game');
  expect((await text(page)).trim() === '', `in the game: ${await text(page)}`);
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup')));
  await page.waitForFunction(() => window.__asked.length >= 4).catch(() => problems.push('the page that opens next does not go back to the whole screen'));

  // 4. the frame, and what is on it
  await page.waitForFunction(() => window.__play.state().time > 0.5);
  const on = await page.evaluate(() => {
    const c = document.getElementById('view').getBoundingClientRect();
    const out = [];
    const small = [];
    for (const el of document.querySelectorAll('#ui .bars, #ui .wave, #ui .sound, #ui .hotbar, #ui .stick, #ui .objective')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1)) out.push(`${el.className} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    }
    for (const el of document.querySelectorAll('#ui .hotbar button')) if (Math.min(el.getBoundingClientRect().width, el.getBoundingClientRect().height) < 28) small.push(el.title || el.textContent);
    const box = (s) => document.querySelector(`#ui ${s}`).getBoundingClientRect();
    const over = (a, b) => a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const clash = [['.stick', '.hotbar'], ['.bars', '.wave'], ['.wave', '.sound'], ['.objective', '.wave']].filter(([a, b]) => over(box(a), box(b))).map((x) => x.join('+'));
    return { w: c.width / innerWidth, h: c.height / innerHeight, out, small, clash, stick: getComputedStyle(document.querySelector('#ui .stick')).display };
  });
  expect(on.w > 0.98 && on.h > 0.98, `the frame fills ${on.w.toFixed(2)} x ${on.h.toFixed(2)} of the screen`);
  expect(on.out.length === 0, `off the frame: ${on.out.join('; ')}`);
  expect(on.small.length === 0, `too small to press: ${on.small.join(', ')}`);
  expect(on.clash.length === 0, `one over the other: ${on.clash.join(', ')}`);
  expect(on.stick === 'block', 'there is no stick');
  if (shots) await page.screenshot({ path: path.join(shots, 'phone-game.png'), timeout: 120000 });

  // 6. a finger on the stick
  const before = await page.evaluate(() => [window.__game.player.x, window.__game.player.y]);
  await page.evaluate(() => {
    const s = document.querySelector('#ui .stick');
    const r = s.getBoundingClientRect();
    const at = (type, x, y) => s.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    s.setPointerCapture = () => {};
    at('pointerdown', r.left + r.width / 2, r.top + r.height / 2);
    at('pointermove', r.left + 2, r.top + r.height / 2);
  });
  await page.waitForFunction(([x, y]) => Math.hypot(window.__game.player.x - x, window.__game.player.y - y) > 0.3, before).catch(() => problems.push('the stick does not walk the player'));
  expect((await page.evaluate(() => getComputedStyle(document.getElementById('view')).touchAction)) === 'none', 'the browser scrolls where a finger drags the look');

  // 3. upright
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => /横过来/.test(document.getElementById('phone').innerText)).catch(() => problems.push('upright, the page does not ask to be turned'));
  const t0 = await page.evaluate(() => window.__play.state().time);
  await page.waitForTimeout(6000);
  expect((await page.evaluate(() => window.__play.state().time)) - t0 < 0.2, 'upright, the game goes on');
  if (shots) await page.screenshot({ path: path.join(shots, 'phone-upright.png'), timeout: 120000 });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction((t) => window.__play.state().time > t + 0.3 && document.getElementById('phone').innerText.trim() === '', t0).catch(() => problems.push('turned, the game does not go on'));
  await page.context().close();

  // an iPhone, and the offer put off
  const apple = await phone(IPHONE, 844, 390);
  await apple.goto(site.url);
  await started(apple, '__menu');
  expect(/分享/.test(await text(apple)) && !/全屏横屏玩/.test(await text(apple)), `an iPhone is offered: ${await text(apple)}`);
  await apple.evaluate(() => document.querySelector('#phone [data-do=later]').click());
  await apple.reload();
  await started(apple, '__menu');
  expect((await text(apple)).trim() === '添加到桌面', `put off, the menu still shows: ${await text(apple)}`);
  await apple.evaluate(() => document.querySelector('#phone [data-do=show]').click());
  expect(/分享/.test(await text(apple)), 'the corner button does not bring the offer back');
  await apple.context().close();

  // a computer
  const desk = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  desk.setDefaultTimeout(240000);
  await desk.goto(site.url);
  await started(desk, '__menu');
  expect((await text(desk)).trim() === '' && (await desk.evaluate(() => document.getElementById('view').width)) === 1280, 'a computer is treated as a phone');
} catch (err) {
  problems.push(`the check stopped: ${String(err?.message ?? err).split('\n')[0]}`);
} finally {
  await browser.close();
  await site.close();
}
if (errors.length) problems.push(`the page: ${errors[0]}`);
if (problems.length) {
  console.error(`${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('on a phone: the home screen, the whole screen, held across, big enough to press');
