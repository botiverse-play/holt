// The main menu on the page: a label over each of the scene's four entries, the dialog a tap opens, and the
// way from a dialog into a game. What the entries are and what they start is src/menu.js.
import { soundButtons } from './audio.js';
import { MENU_ZOOM, TEXT, actionsOf, menuTarget } from './menu.js';
import { canvasPoint, fitOver, groundUnder, projectTo } from './pointer.js';
import { groundAt } from './show.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** How near a thing's cell a tap on the ground has to land to count as a tap on it, in tiles. */
const REACH = 1.1;

export class MenuScreen {
  /** @param go  opens the page with a query ("?map=battle_island") */
  constructor({ canvas, ui, view, world, sheets, menu, go, speaker = null, saves = null }) {
    this.speaker = speaker;
    this.saves = saves;
    this.asking = null; // the map whose saved game 「重新开始」 is about to throw away
    this.canvas = canvas;
    this.ui = ui;
    this.view = view;
    this.world = world;
    this.sheets = sheets;
    this.menu = menu;
    this.go = go;
    this.open = null; // the tag of the entry whose dialog shows
    this.key = '';
    ui.classList.add('mainmenu');
    ui.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-kind]');
      if (!el || el.disabled) return;
      this.onUi({ ...el.dataset });
    });
    canvas.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      this.tap(...canvasPoint(canvas, ev.clientX, ev.clientY));
    });
    window.addEventListener('resize', () => fitOver(canvas, ui));
    fitOver(canvas, ui);
  }

  entry(tag) {
    return this.menu.entries.find((e) => e.tag === tag) ?? null;
  }

  /** Where an entry's label stands on the canvas: over the thing, as high as the sheet says. */
  labelAt(entry) {
    const x = entry.x + 0.5;
    const z = entry.y + 0.5;
    return projectTo(this.view, this.canvas, [x, Math.max(0, groundAt(this.world, x, z)) + entry.h, z]);
  }

  /** A tap at a pixel of the canvas: on an entry's thing it opens the entry, anywhere else it closes the dialog. */
  tap(cx, cy) {
    const ground = groundUnder(this.view, this.canvas, this.world, cx, cy);
    let best = null;
    let bestD = REACH;
    if (ground) {
      for (const e of this.menu.entries) {
        const d = Math.hypot(e.x + 0.5 - ground[0], e.y + 0.5 - ground[2]);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
    }
    this.open = best ? best.tag : null;
    this.asking = null;
    this.render();
    return this.open;
  }

  /** A tap on the thing of an entry (what the tools script). */
  tapEntry(tag) {
    const e = this.entry(tag);
    const x = e.x + 0.5;
    const z = e.y + 0.5;
    const [cx, cy] = projectTo(this.view, this.canvas, [x, Math.max(0, groundAt(this.world, x, z)), z]);
    return this.tap(cx, cy);
  }

  onUi(d) {
    const asked = this.asking;
    this.asking = null;
    if (d.kind === 'sound') this.speaker?.toggle(d.what);
    else if (d.kind === 'entry') this.open = d.tag;
    else if (d.kind === 'close') this.open = null;
    else if (d.kind === 'reset') this.asking = d.map;
    else if (d.kind === 'reset-yes' && asked) this.saves?.clear(asked); // the dialog then offers 「开始游戏」
    else if (d.kind === 'go') {
      if (d.fresh) this.saves?.clear(d.fresh);
      this.go(d.query);
    }
    this.render();
  }

  /** The buttons of the open dialog. */
  actions() {
    const e = this.entry(this.open);
    return e ? actionsOf(e, this.sheets, this.menu, undefined, this.saves) : [];
  }

  /** Aims the camera where the sheet says and brings the labels up to date. */
  frame() {
    const [x, z] = menuTarget(this.menu);
    this.view.setView([x, Math.max(0, groundAt(this.world, x, z)), z], MENU_ZOOM);
    this.render();
  }

  render() {
    let html = '<h1 class="title">卡塔尔坟墓守卫者<small>重制版</small></h1>';
    for (const e of this.menu.entries) {
      const [x, y] = this.labelAt(e);
      html += `<button class="mlabel${this.open === e.tag ? ' on' : ''}" data-kind="entry" data-tag="${e.tag}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${esc(e.label)}</button>`;
    }
    const e = this.entry(this.open);
    if (e) {
      const button = (a) => {
        if (a.disabled) return `<button disabled>${esc(a.label)}</button>`;
        if (a.reset) return `<button class="quiet" data-kind="reset" data-map="${esc(a.reset)}">${esc(a.label)}</button>`;
        return `<button data-kind="go" data-query="${esc(a.go)}"${a.fresh ? ` data-fresh="${esc(a.fresh)}"` : ''}>${esc(a.label)}</button>`;
      };
      const buttons = this.asking
        ? `<button data-kind="reset-yes">${TEXT.reset.zh}</button><button class="quiet" data-kind="reset-no">取消</button>`
        : `${this.actions().map(button).join('')}<button class="quiet" data-kind="close">关闭</button>`;
      const about = this.asking ? TEXT.resetConfirm.zh : e.about;
      html += `<div class="mdialog" data-tag="${e.tag}"><div class="card"><h2>${esc(e.title)}</h2><p>${esc(about)}</p>${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}${e.missing ? `<p class="note">${esc(e.missing)}</p>` : ''}<div class="buttons">${buttons}</div></div></div>`;
    } else html += '<div class="hint"><span>点场景里带名字的东西</span></div>';
    if (this.speaker) html += `<div class="sound">${soundButtons(this.speaker)}</div>`;
    if (html === this.key) return;
    this.key = html;
    this.ui.innerHTML = html;
  }

  /** What the menu shows, for the tools. */
  state() {
    return {
      open: this.open,
      labels: this.menu.entries.map((e) => ({ tag: e.tag, label: e.label, at: this.labelAt(e) })),
      dialog: this.ui.querySelector('.mdialog h2')?.textContent ?? null,
      buttons: [...this.ui.querySelectorAll('.mdialog button')].map((b) => ({ text: b.textContent, disabled: b.disabled, query: b.dataset.query ?? null })),
    };
  }

  /** Clicks the button of the interface whose data-* are `data`. False when there is no such button. */
  press(data) {
    this.render();
    const el = [...this.ui.querySelectorAll('[data-kind]')].find((n) => Object.entries(data).every(([k, v]) => n.dataset[k] === String(v)));
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }
}
