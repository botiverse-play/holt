// The game on a phone: held across, over the whole screen, and kept on the home screen.
//
//   - held upright, the page asks to be turned, and the game waits;
//   - the menu offers to put the game on the home screen (there it opens over the whole screen and across:
//     manifest.webmanifest) — with the browser's own dialog where there is one, else with words for that browser —
//     and to play over the whole screen here;
//   - the frame has the screen's own shape, and fewer pixels, so that the interface on it is larger.

/** What this device is: what decides what is offered. `w` is the window (a tool gives its own). */
export function deviceOf(w) {
  const ua = w.navigator.userAgent;
  const short = Math.min(w.screen.width, w.screen.height);
  const touch = w.matchMedia('(pointer: coarse)').matches;
  return {
    phone: touch && short < 600,
    touch,
    installed: w.navigator.standalone === true || ['fullscreen', 'standalone'].some((m) => w.matchMedia(`(display-mode: ${m})`).matches && !w.document.fullscreenElement),
    inApp: /MicroMessenger|QQ\/|Weibo|AlipayClient|DingTalk|Lark\/|Feishu/i.test(ua), // a browser inside another app puts nothing on the home screen
    apple: /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && w.navigator.maxTouchPoints > 1),
    full: w.document.fullscreenEnabled === true,
  };
}

/** The size of the frame: on a phone 540 high and as wide as the screen is long, else 1280 x 720. */
export function frameOf(w) {
  if (!deviceOf(w).phone) return [1280, 720];
  const across = w.innerWidth > w.innerHeight ? [w.innerWidth, w.innerHeight] : [Math.max(w.screen.width, w.screen.height), Math.min(w.screen.width, w.screen.height)];
  const shape = Math.min(2.2, Math.max(16 / 9, across[0] / across[1]));
  return [Math.round((540 * shape) / 2) * 2, 540];
}

/** How the game comes to the home screen on this device, in words; null when the browser has a dialog of its own. */
export function howTo(device, asks) {
  if (device.inApp) return '先点右上角的 ⋯，选「在浏览器打开」';
  if (device.apple) return '点浏览器的分享按钮，选「添加到主屏幕」';
  return asks ? null : '打开浏览器菜单，选「添加到主屏幕」或「安装应用」';
}

const LATER = 'tomb:home-later'; // when the offer was put off
const WHOLE = 'tomb:whole'; // this visit is played over the whole screen: a page that opens goes there again
const DAYS = 7 * 24 * 3600 * 1000;

export class Phone {
  /** `offer`: this page is the menu, which offers the home screen. */
  constructor(w, { offer }) {
    this.w = w;
    this.device = deviceOf(w);
    this.ask = null; // the browser's install dialog, when it has one (beforeinstallprompt)
    this.open = false;
    this.offer = offer && this.device.touch && !this.device.installed;
    this.root = w.document.createElement('div');
    this.root.id = 'phone';
    w.document.body.append(this.root);
    w.document.documentElement.classList.toggle('phone', this.device.phone);
    this.root.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-do]');
      if (el) this.press(el.dataset.do);
    });
    w.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      this.ask = ev;
      this.render();
    });
    w.addEventListener('appinstalled', () => {
      this.offer = false;
      this.open = false;
      this.render();
    });
    for (const type of ['resize', 'orientationchange']) w.addEventListener(type, () => this.render());
    w.document.addEventListener('fullscreenchange', () => this.render());
    // a page that opens leaves the whole screen; the first touch on it goes back
    if (this.device.touch && this.kept(w.sessionStorage, WHOLE)) w.addEventListener('pointerup', () => this.kept(w.sessionStorage, WHOLE) && !w.document.fullscreenElement && this.whole(), { once: true });
    this.open = this.offer && Date.now() - Number(this.kept(w.localStorage, LATER) ?? 0) > DAYS;
    this.render();
  }

  kept(store, key) {
    try {
      return store.getItem(key);
    } catch {
      return null;
    }
  }

  keep(store, key, value) {
    try {
      store.setItem(key, value);
    } catch {
      // a browser that keeps nothing asks again
    }
  }

  /** The phone is held upright: the game waits. */
  get upright() {
    return this.device.phone && this.w.innerHeight > this.w.innerWidth;
  }

  /** Over the whole screen, and across where the browser can turn it. */
  async whole() {
    const { document, screen, sessionStorage } = this.w;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      this.keep(sessionStorage, WHOLE, '1');
      await screen.orientation?.lock?.('landscape');
    } catch {
      // a browser that will not: the words on the screen say to turn the phone
    }
  }

  async press(what) {
    if (what === 'show') this.open = true;
    if (what === 'later' || what === 'whole') {
      this.open = false;
      this.keep(this.w.localStorage, LATER, String(Date.now()));
    }
    this.render();
    if (what === 'whole') await this.whole();
    if (what === 'home' && this.ask) {
      const ask = this.ask;
      this.ask = null; // it can be shown once
      await ask.prompt();
      if ((await ask.userChoice)?.outcome === 'accepted') {
        this.open = false;
        this.offer = false;
      }
      this.render();
    }
  }

  render() {
    const { device } = this;
    const full = device.full && !this.w.document.fullscreenElement && !device.installed;
    const button = full ? '<button data-do="whole">全屏横屏玩</button>' : '';
    let html = '';
    if (this.open) {
      const words = howTo(device, this.ask !== null);
      html = `<div class="shade"><div class="card"><h2>添加到桌面</h2><p>从桌面打开，就是全屏横屏。</p>${words ? `<p class="how">${words}</p>` : '<button data-do="home" class="main">添加到桌面</button>'}${button}<button data-do="later" class="quiet">以后再说</button></div></div>`;
    } else if (this.upright) {
      html = `<div class="shade turn"><div class="card"><i>📱</i><h2>请把手机横过来</h2>${device.apple ? '<p>转不过来的话，先关掉手机的竖屏锁定。</p>' : ''}${button}</div></div>`;
    } else if (this.offer) html = '<button data-do="show" class="corner">添加到桌面</button>';
    if (html === this.html) return;
    this.html = html;
    this.root.innerHTML = html;
  }
}
