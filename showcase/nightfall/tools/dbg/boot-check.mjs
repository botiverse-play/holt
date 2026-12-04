// The loading screen: it is on screen while the atlas is still being decoded, it goes once a frame is drawn, and it
// says what went wrong if the game cannot start. The atlas decode is slowed down (or made to fail) from here.
// Usage: node tools/dbg/boot-check.mjs
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const url = pathToFileURL(path.resolve('dist/nightfall.html')).href;
const out = [];
const check = (name, ok, detail = '') => out.push(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`);

// 1. slow decode: the screen shows, then goes
{
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await page.addInitScript(() => {
    const decode = Image.prototype.decode;
    Image.prototype.decode = function () {
      return new Promise((resolve, reject) => setTimeout(() => decode.call(this).then(resolve, reject), 2500));
    };
  });
  await page.goto(url);
  await page.waitForTimeout(700);
  const during = await page.evaluate(() => ({
    screen: !!document.getElementById('boot'), game: !!window.__game,
    text: document.querySelector('#boot span')?.textContent, spinning: getComputedStyle(document.querySelector('#boot i')).animationName,
  }));
  await page.screenshot({ path: path.resolve('shots/nightfall-boot.png') });
  await page.waitForFunction(() => window.__game && !document.getElementById('boot'), null, { timeout: 30000 });
  const after = await page.evaluate(() => ({ screen: !!document.getElementById('boot'), mode: window.__game.mode }));
  check('the loading screen shows while the atlas is decoded', during.screen && !during.game && /Loading/.test(during.text ?? '') && during.spinning === 'boot-spin', JSON.stringify(during));
  check('it is gone once the game has drawn', !after.screen, JSON.stringify(after));
  await page.close();
}

// 2. a failing decode: the screen says so
{
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { Image.prototype.decode = () => Promise.reject(new Error('decode failed (test)')); });
  await page.goto(url);
  await page.waitForTimeout(700);
  const failed = await page.evaluate(() => ({
    failed: document.getElementById('boot')?.classList.contains('failed'), text: document.querySelector('#boot span')?.textContent,
  }));
  check('a failure replaces the spinner with the reason', failed.failed && /decode failed \(test\)/.test(failed.text ?? '') && errors.length === 1, JSON.stringify(failed));
  await page.close();
}

// 3. Chinese: the label follows the language
{
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await page.addInitScript(() => {
    const decode = Image.prototype.decode;
    Image.prototype.decode = function () {
      return new Promise((resolve, reject) => setTimeout(() => decode.call(this).then(resolve, reject), 2500));
    };
  });
  await page.goto(`${url}?lang=zh`);
  await page.waitForTimeout(700);
  const zh = await page.evaluate(() => document.querySelector('#boot span')?.textContent);
  check('?lang=zh shows the Chinese label', zh === '加载中…', String(zh));
  await page.close();
}

await browser.close();
console.log(out.join('\n'));
process.exitCode = out.some((l) => l.startsWith('FAIL')) ? 1 : 0;
