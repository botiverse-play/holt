// 孤岛守夜's offline copy. build.mjs writes this file next to the page, with the page's own hash as the version.
//
// The game is one self-contained page, so keeping a copy of that page is all that "opens offline" takes. The copy is
// brought up to date from the network whenever the page is opened with one, so a new version is there at the next
// opening; it is what opens when there is no network, or when the network is too slow to answer in time.
const VERSION = '2cac97105c57';
const CACHE = `nightfall-${VERSION}`;
const HERE = new URL('./', self.location.href); // this folder: nothing outside it is touched
const PAGE = new URL('index.html', HERE).href;
const FILES = ['', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const WAIT_MS = 3500; // how long an opening waits for the network before it is given the saved copy

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // The page was loaded a moment ago, so this comes out of the browser's own cache as a rule: no second download.
    await cache.addAll(FILES.map((file) => new URL(file, HERE).href));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('nightfall-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(HERE.href)) return;
  const file = request.url.slice(HERE.href.length);
  if (request.mode === 'navigate' || file === '' || file === 'index.html') event.respondWith(page(request));
  else if (FILES.includes(file)) event.respondWith(asset(request));
});

async function saved(cache) {
  return (await cache.match(PAGE)) || (await cache.match(HERE.href))
    || new Response('Nightfall is offline and has no saved copy yet. · 孤岛守夜当前离线，还没有存过副本。', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

/** The page itself: the newest one from the network, or the saved copy. */
async function page(request) {
  const cache = await caches.open(CACHE);
  if (!self.navigator.onLine) return saved(cache); // no network at all (airplane mode, data off): do not ask
  // Asked from the network with the browser's own cached answer revalidated, not taken as the answer.
  const fresh = fetch(request, { cache: 'no-cache' }).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    cache.put(PAGE, response.clone()); // for the next opening, with or without a network
    return response;
  });
  let timer;
  const slow = new Promise((resolve) => { timer = setTimeout(() => resolve(null), WAIT_MS); });
  try {
    return (await Promise.race([fresh, slow])) || (await saved(cache));
  } catch {
    return saved(cache); // the network is there but the site is not, or answered with an error
  } finally {
    clearTimeout(timer);
  }
}

/** The manifest and the icons: the saved one now, the network's answer for next time. */
async function asset(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (!hit && !self.navigator.onLine) return new Response('Offline, and nothing saved for this file.', { status: 503 });
  const refresh = self.navigator.onLine ? fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => hit) : hit;
  return hit || refresh;
}
