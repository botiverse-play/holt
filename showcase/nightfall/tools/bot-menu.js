// The showcase for the main menu, recorded offline by tools/headless.mjs (`--scenario menu --query '?lang=en'`):
// the menu with nothing to go on with, its pages (the levels, with one that is not open yet, the islands, the
// settings with the volume stepped down, How to play), a new game, the menu as the next visit sees it (the saved run
// on Continue), what New game asks before it replaces that save, and Continue going on with it.
// Like the other bots it is a showcase, not a fair run: the saved run is made through the debug API, and the next
// visit is acted out (a page cannot load itself again here) by putting the game back in its first state.
// The clicks go through the game's own pointer handling, on the buttons where openModal put them.
import { openModal } from '../src/ui.js';

export function installMenu(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[menu] ${(frame / fps).toFixed(1)}s ${msg}`);
  const press = (k) => {
    const b = g.modal?.buttons[k];
    if (b) g.onPointerDown({ x: (b.x + b.w / 2) * g.dpr, y: (b.y + b.h / 2) * g.dpr, button: 0, event: { pointerType: 'mouse' } });
    else mark(`no button ${k} on ${g.modal?.kind}`);
  };
  // What the next visit to the page shows: the game as it is before its first start, with the saved run in storage.
  const nextVisit = () => {
    g.started = false;
    g.mode = 'title';
    openModal(g, 'title');
  };

  return () => {
    const t = frame++ / fps;
    if (once('levels', t, 2.0)) press(2);
    if (once('locked', t, 3.6)) press(2);
    if (once('levelsBack', t, 5.4)) press(0);
    if (once('maps', t, 6.0)) press(3);
    if (once('mapsBack', t, 7.6)) press(0);
    if (once('settings', t, 8.2)) press(4);
    if (once('volume', t, 9.6)) press(2);
    if (once('settingsBack', t, 11.0)) press(0);
    if (once('help', t, 11.6)) press(5);
    if (once('helpBack', t, 14.0)) press(0);
    if (once('new', t, 14.6)) press(1);
    if (once('save', t, 16.0)) {
      g.debug.give('log', 3);
      g.debug.give('axe', 1);
      mark(`saved: ${g.saveRun()}`);
    }
    if (once('visit', t, 17.0)) nextVisit();
    if (once('new2', t, 19.0)) press(1);
    if (once('keep', t, 21.4)) press(1); // the way back from the question
    if (once('continue', t, 22.2)) press(0);
    if (once('end', t, 25.5)) mark(`mode ${g.mode}, pack ${g.player.inv.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' ')}`);
    advance();
    return t;
  };
}
