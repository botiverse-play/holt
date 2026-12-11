// Serves the built page the way the site does, for the tools that open it in a browser (the checks, the
// recorder). The page loads the engine through its import map from /stage/assets/*.js — the ESM modules the
// site's build copies out of the installed engine (scripts/build-demos.mjs at the repository root) — so a page
// opened from a file:// address would find no engine at all. Here /stage/assets/ is the installed engine's
// own dist folder, and the page is served under the path the site gives it.
//
//   import { servePage } from './serve.mjs';
//   const site = await servePage();   // { url, requests, close }
//
// The engine is the one Node resolves from this folder: this project's own dependency when it has one
// installed, else the repository root's (when the showcases share the root's dependencies).
import { existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = '/showcase/tomb-defenders-remake/';

/** Where the installed engine's ESM modules are: the folder its entry point is in. */
export function engineDist() {
  const require = createRequire(path.join(root, 'package.json'));
  return path.dirname(require.resolve('@holtjs/stage'));
}

/**
 * The Chromium the tools open the page in: `CHROME_BIN`, else the newest one Playwright has installed
 * (a `chromium-<revision>` folder under ~/.cache/ms-playwright).
 */
export function chromePath() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const cache = path.join(process.env.HOME ?? '', '.cache/ms-playwright');
  const revisions = existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.slice(9)) - Number(a.slice(9))) : [];
  for (const rev of revisions) {
    for (const dir of readdirSync(path.join(cache, rev))) {
      const bin = path.join(cache, rev, dir, 'chrome');
      if (existsSync(bin)) return bin;
    }
  }
  throw new Error('no Chromium found: set CHROME_BIN, or install one with Playwright');
}

/** The flags the page needs from a headless Chromium: WebGPU on the software renderer. */
export const CHROME_ARGS = [
  '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
  '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer',
  '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
];

export async function servePage() {
  const dist = engineDist();
  const requests = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    requests.push(url.pathname);
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204); // the browser asks for it by itself; the site has its own
      res.end();
      return;
    }
    let file = null;
    let type = 'text/javascript; charset=utf-8';
    if (url.pathname === '/' || url.pathname === PAGE || url.pathname === `${PAGE}index.html`) {
      file = path.join(root, 'dist', 'index.html');
      type = 'text/html; charset=utf-8';
    } else if (url.pathname === '/favicon.svg') {
      file = path.join(root, '..', '..', 'public', 'favicon.svg'); // the site's own icon, which the page names
      type = 'image/svg+xml';
    } else if (/^\/showcase\/tomb-defenders-remake\/(manifest\.webmanifest|icon-\d+\.png)$/.test(url.pathname)) {
      file = path.join(root, '..', '..', 'public', url.pathname); // what puts the game on a home screen
      type = url.pathname.endsWith('.png') ? 'image/png' : 'application/manifest+json';
    } else if (url.pathname.startsWith('/stage/assets/')) {
      const name = path.basename(url.pathname);
      if (/^[\w.-]+\.js$/.test(name)) file = path.join(dist, name);
    }
    try {
      if (!file) throw new Error('not found');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}${PAGE}index.html`,
    requests,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
