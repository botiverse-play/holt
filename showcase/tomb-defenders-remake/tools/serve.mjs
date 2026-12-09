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
