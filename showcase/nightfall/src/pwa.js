// What a phone needs that a desktop does not: the whole screen, a place on the home screen, and a copy that opens
// with no network. The game is one self-contained page, so "the app" is that page plus a manifest, its icons and a
// service worker that keeps a copy of the page (src/sw.js; build.mjs writes all three next to the page).
//
// None of it is needed to play, and every step is guarded: a browser without one of these features goes without it,
// and a page opened from a file (the offline renders, the probes) does nothing here at all.
import { isTouch } from './util.js';

const HINT_KEY = 'nightfall-v4-screen-hint'; // the banner was closed: localStorage

const listeners = new Set();
const state = { deferred: null, dismissed: false, sw: 'none' };
let words = null; // t(key), set by initPwa

const el = (id) => (typeof document === 'undefined' ? null : document.getElementById(id));
const media = (query) => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null);

/** The page is served from a site (https, or localhost), where the manifest and the service worker can be fetched. */
const served = () => location.protocol === 'https:' || (location.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname));

const fullscreen = () => !!document.fullscreenElement || !!document.webkitFullscreenElement;

/** Opened from the home screen: there is no browser around the page. */
const installed = () => navigator.standalone === true || !!media('(display-mode: standalone)')?.matches
  || (!fullscreen() && !!media('(display-mode: fullscreen)')?.matches); // the Fullscreen API shows the same display mode

/** The banner is for a finger, on a page that is not already full screen or on the home screen, and was not closed. */
const hintWanted = () => isTouch() && !fullscreen() && !installed() && !state.dismissed;

function emit() {
  const hint = el('hint');
  if (hint) hint.hidden = !hintWanted();
  for (const fn of listeners) fn();
}

/** A note in the middle of the screen: how to add the game to the home screen, or why full screen is not possible. */
function note(key) {
  const box = el('howto');
  if (!box) return;
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  el('howto-text').textContent = words(key === 'howto' ? (ios ? 'pwa.howto.ios' : /Android/.test(ua) ? 'pwa.howto.android' : 'pwa.howto.other') : key);
  box.hidden = false;
}

export const pwa = {
  fullscreen,
  installed,
  hintWanted,
  sw: () => state.sw,

  /**
   * 'done' when the game is on the home screen, 'ready' when the browser has its install prompt on offer, 'howto'
   * when the player has to do it from the browser's menu, 'no' when it cannot be done here.
   */
  installState() {
    if (installed()) return 'done';
    if (!served()) return 'no';
    return state.deferred ? 'ready' : 'howto';
  },

  /** Go full screen, or leave it. Answers 'on', 'off', 'unsupported' (no Fullscreen API) or 'refused'. */
  async toggleFullscreen() {
    if (fullscreen()) {
      try { await (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); } catch { /* already out */ }
      return fullscreen() ? 'refused' : 'off';
    }
    const root = document.documentElement;
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!request) return 'unsupported';
    try {
      await request.call(root, { navigationUI: 'hide' }); // the browser's own bars go too, where it can
    } catch {
      return 'refused';
    }
    // The game is landscape: ask the system to turn the screen, where it may (Android, in full screen).
    try { await screen.orientation?.lock?.('landscape'); } catch { /* not allowed here: the phone is turned by hand */ }
    return 'on';
  },

  /** Add the game to the home screen. Answers 'done', 'accepted', 'dismissed', 'howto' (the note is on screen) or 'no'. */
  async install() {
    if (installed()) return 'done';
    if (!served()) return 'no';
    const offer = state.deferred;
    if (!offer) {
      note('howto');
      return 'howto';
    }
    state.deferred = null;
    emit();
    try {
      await offer.prompt();
      const choice = await offer.userChoice;
      if (choice?.outcome === 'accepted') {
        pwa.dismissHint(); // it is on the home screen now: nothing left for the banner to offer
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      note('howto');
      return 'howto';
    }
  },

  dismissHint() {
    state.dismissed = true;
    try { localStorage.setItem(HINT_KEY, '1'); } catch { /* storage unavailable */ }
    emit();
  },

  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

/** The screen does not dim while the game is in front of the player. */
let lock = null;
async function keepAwake() {
  if (!navigator.wakeLock || document.visibilityState !== 'visible' || lock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { /* not allowed: the screen dims as usual */ }
}

function register() {
  if (!navigator.serviceWorker) return;
  state.sw = 'registering';
  // Once the page is up: the copy it takes is the whole 16 MB page, and the first seconds have enough to do.
  const start = () => navigator.serviceWorker.register('./sw.js', { scope: './' }).then(() => { state.sw = 'ready'; emit(); }, () => { state.sw = 'failed'; });
  if (document.readyState === 'complete') setTimeout(start, 1200);
  else window.addEventListener('load', () => setTimeout(start, 1200), { once: true });
}

/** Wires the banner and the note to the browser. `t` is the dictionary lookup, for the texts. */
export function initPwa(t) {
  words = t;
  window.__pwa = pwa;
  try { state.dismissed = localStorage.getItem(HINT_KEY) === '1'; } catch { /* storage unavailable */ }
  if (!el('hint')) return;
  el('hint-text').textContent = t('pwa.hint');
  el('hint-full').textContent = t('pwa.full');
  el('hint-add').textContent = t('pwa.add');
  el('hint-close').setAttribute('aria-label', t('pwa.close'));
  el('howto-ok').textContent = t('pwa.ok');
  // A button keeps the focus it was tapped with: give it back, or the next Space (the attack key) would press it again.
  const onTap = (id, fn) => el(id).addEventListener('click', (e) => { e.currentTarget.blur(); fn(); });
  onTap('hint-full', () => {
    pwa.toggleFullscreen().then((r) => {
      if (r === 'on') pwa.dismissHint(); // answered: it does not come back when full screen is left
      else if (r === 'unsupported') note('pwa.noFullscreen');
      else if (r === 'refused') note('pwa.refused');
    });
  });
  onTap('hint-add', () => { pwa.install(); });
  onTap('hint-close', () => pwa.dismissHint());
  onTap('howto-ok', () => { el('howto').hidden = true; });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.deferred = e; emit(); });
  window.addEventListener('appinstalled', () => { state.deferred = null; emit(); });
  for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, emit);
  media('(display-mode: standalone)')?.addEventListener?.('change', emit);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
  keepAwake();

  if (served()) {
    // The manifest and the icon are linked from a served page only: opened from a file, there is nothing to fetch.
    for (const [rel, href] of [['manifest', './manifest.webmanifest'], ['apple-touch-icon', './apple-touch-icon.png']]) {
      const link = document.createElement('link');
      link.rel = rel;
      link.href = href;
      document.head.appendChild(link);
    }
    register();
  }
  emit();
}
