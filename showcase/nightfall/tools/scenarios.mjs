// Scripted play-throughs for tools/shot.mjs: node tools/shot.mjs --query "" --scenario nightfall
// Coordinates are CSS pixels in the 1280x720 logical view. The game is played through real mouse and keyboard
// input; time is fast-forwarded with debug.ff so the whole run takes seconds. Every step logs what the game
// state says, so a regression shows up as a diff.

const info = (page) => page.evaluate(() => window.__demoInfo());
const ff = (page, seconds) => page.evaluate((s) => window.__game.debug.ff(s), seconds);
const snap = (page) => page.evaluate(() => window.__game.updateCamera(0, true));
const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];

/** Real click on the nearest node of a type; falls back to the same order through the debug hook if something covers it. */
async function gather(page, type, seconds) {
  const target = await page.evaluate((t) => {
    const g = window.__game;
    const n = g.debug.nearestNode(t);
    if (!n) return null;
    g.updateCamera(0, true);
    const f = g.spriteSize(g.nodeFrame(n));
    const s = g.debug.screenOf(n.x, n.y, f ? f.h * 0.45 : 6);
    const covered = s.x < 296 && s.y > 84 && s.y < 446; // under the crafting panel
    if (covered) g.ui.showCraft = false;
    return { x: s.x, y: s.y, covered };
  }, type);
  if (!target) return false;
  await page.mouse.click(target.x, target.y);
  const ok = await page.evaluate((t) => window.__game.player.order?.node?.type === t, type);
  if (!ok) {
    await page.evaluate((t) => {
      const g = window.__game;
      g.setOrder({ kind: 'node', node: g.debug.nearestNode(t) });
    }, type);
  }
  if (target.covered) await page.evaluate(() => { window.__game.ui.showCraft = true; });
  await ff(page, seconds);
  return ok;
}

/** Real clicks: the category tab, then the recipe row. */
async function craft(page, id) {
  const pos = await page.evaluate((recipeId) => {
    const g = window.__game;
    const row = g.ui.rows.find((r) => r.r.id === recipeId);
    if (!row) return null;
    const tab = g.ui.tabs[row.cat];
    const bg = row.parts[0];
    return { tab: [tab.x + tab.w / 2, tab.y + tab.h / 2], row: [bg.x + bg.width / 2, bg.y + bg.height / 2] };
  }, id);
  if (!pos) return false;
  await page.mouse.click(pos.tab[0], pos.tab[1]);
  await page.mouse.click(pos.row[0], pos.row[1]);
  return page.evaluate((recipeId) => window.__game.player.inv.some((s) => s && s.itemId === recipeId), id);
}

/** Press the number key that selects the hotbar slot holding an item. */
async function pressSlot(page, id) {
  const key = await page.evaluate((itemId) => {
    const i = window.__game.player.inv.findIndex((s) => s && s.itemId === itemId);
    return i < 0 ? null : ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'][i];
  }, id);
  if (!key) return false;
  await page.keyboard.press(key);
  return true;
}

async function clickSlot(page, i) {
  const pos = await page.evaluate((index) => {
    const s = window.__game.ui.slots[index];
    return [s.x + 25, s.y + 25];
  }, i);
  await page.mouse.click(pos[0], pos[1]);
}

/** Select a kit in the hotbar, then click a valid tile near the player to build it. */
async function place(page, id, side = 0) {
  const slot = await page.evaluate((itemId) => window.__game.player.inv.findIndex((s) => s && s.itemId === itemId), id);
  if (slot < 0) return false;
  await clickSlot(page, slot);
  const tiles = await page.evaluate(([itemId, dir]) => {
    const g = window.__game;
    g.updateCamera(0, true);
    const p = g.player;
    const ptx = Math.floor(p.x / 40);
    const pty = Math.floor(p.y / 40);
    const out = [];
    for (let r = 1; r <= 5; r++) {
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || ox * dir < 0) continue;
          if (g.whyNot(itemId, ptx + ox, pty + oy)) continue;
          const s = g.debug.screenOf((ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40, 0);
          out.push({ x: s.x, y: s.y, d: ox * ox + oy * oy });
        }
      }
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 6);
  }, [id, side]);
  for (const t of tiles) {
    await page.mouse.move(t.x, t.y);
    await page.mouse.click(t.x, t.y);
    if (await page.evaluate((itemId) => window.__game.structures.some((s) => s.id === itemId), id)) return true;
  }
  console.log(`  place ${id}: no tile worked`, JSON.stringify(await page.evaluate(() => {
    const g = window.__game;
    return { toast: g.lastToast, placing: g.placing, openChest: g.openChest?.id ?? null, mode: g.mode, inv: g.player.inv.map((s) => (s ? s.itemId : '-')).join(' ') };
  })));
  return false;
}

async function clickStructure(page, id) {
  const pos = await page.evaluate((sid) => {
    const g = window.__game;
    const s = g.structures.find((b) => b.id === sid);
    if (!s) return null;
    g.updateCamera(0, true);
    return g.debug.screenOf(s.x, s.y, 8);
  }, id);
  if (!pos) return false;
  await page.mouse.click(pos.x, pos.y);
  const hit = await page.evaluate((sid) => window.__game.player.order?.s?.id === sid, id);
  if (!hit) {
    // The click landed on something else (or the sprite is not in the atlas yet): issue the same order directly.
    await page.evaluate((sid) => {
      const g = window.__game;
      g.setOrder({ kind: 'struct', s: g.structures.find((b) => b.id === sid) });
    }, id);
  }
  // Walk there in fast-forward, until the player stands next to it and has nothing left to do.
  for (let i = 0; i < 30; i++) {
    const busy = await page.evaluate((sid) => {
      const g = window.__game;
      const s = g.structures.find((b) => b.id === sid);
      return !!g.player.order || Math.hypot(g.player.x - s.x, g.player.y - s.y) > s.r + 44;
    }, id);
    if (!busy) break;
    await ff(page, 0.5);
  }
  return hit;
}

export const scenarios = {
  // Save and continue: build a camp, stock the chest, pick something, save, reload the page, compare.
  save: async ({ page, shot, sleep, goto }) => {
    await goto('autostart=1');
    await sleep(800);
    const before = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      for (const [id, n] of [['log', 12], ['rock', 6], ['twigs', 5], ['flint', 3], ['axe', 1]]) g.debug.give(id, n);
      g.debug.build('campfire', p.x + 80, p.y + 30);
      g.debug.build('chest', p.x - 80, p.y + 40);
      const chest = g.structures.find((s) => s.id === 'chest');
      g.setOrder({ kind: 'struct', s: chest });
      for (let i = 0; i < 60 && (g.player.order || Math.hypot(p.x - chest.x, p.y - chest.y) > chest.r + 44); i++) g.debug.ff(0.5);
      const logSlot = p.inv.findIndex((s) => s && s.itemId === 'log');
      g.chestPut(logSlot, 5);
      g.closeChest();
      const node = g.debug.nearestNode('twigs');
      g.setOrder({ kind: 'node', node });
      g.debug.ff(6);
      g.debug.skipTo('dusk');
      g.debug.ff(3);
      const ok = g.debug.save();
      return {
        saved: ok, ...window.__demoInfo(), pos: [Math.round(p.x), Math.round(p.y)], hand: p.hand,
        chest: chest.slots.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' '),
        node: { tx: node.tx, ty: node.ty, gone: node.gone, empty: node.empty },
        stored: (localStorage.getItem('nightfall-v4-save') || '').length,
      };
    });
    console.log('before reload', JSON.stringify(before));
    await goto('autostart=1');
    await sleep(800);
    const after = await page.evaluate(([tx, ty]) => {
      const g = window.__game;
      const p = g.player;
      const chest = g.structures.find((s) => s.id === 'chest');
      const node = g.nodes.find((n) => n.tx === tx && n.ty === ty);
      return {
        ...window.__demoInfo(), pos: [Math.round(p.x), Math.round(p.y)],
        chest: chest ? chest.slots.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' ') : null,
        node: node ? { gone: node.gone, empty: node.empty } : null,
        stored: (localStorage.getItem('nightfall-v4-save') || '').length,
      };
    }, [before.node.tx, before.node.ty]);
    console.log('after reload ', JSON.stringify(after));
    const same = after.mode === 'play' && after.day === before.day && after.phase === before.phase && after.inv === before.inv
      && after.structures === before.structures && after.chest === before.chest && after.kills === before.kills
      && Math.abs(after.hp - before.hp) <= 1 && Math.abs(after.hunger - before.hunger) <= 1
      && after.node && after.node.gone === before.node.gone && after.node.empty === before.node.empty
      && Math.hypot(after.pos[0] - before.pos[0], after.pos[1] - before.pos[1]) < 30;
    console.log(same ? 'PASS: the run continued where it was saved' : 'FAIL: the reloaded run differs from the saved one');
    await shot('save');
    // Dying wipes the save, so the next run starts from scratch.
    const wiped = await page.evaluate(() => {
      const g = window.__game;
      g.debug.hurt(0);
      return localStorage.getItem('nightfall-v4-save') === null;
    });
    console.log(wiped ? 'PASS: death cleared the save' : 'FAIL: the save survived death');
    if (!same || !wiped) throw new Error('save scenario failed');
  },
  nightfall: async ({ page, shot, sleep, goto }) => {
    await goto('');
    await sleep(1200);
    await shot('01-title');
    await page.keyboard.press('Enter');
    await sleep(500);

    // Day 1: twigs, flint and grass by hand, then the axe and the pick through the crafting list.
    const clicks = [];
    const plan = [['twigs', 5], ['flint', 5], ['twigs', 5], ['flint', 5], ['twigs', 5], ['flint', 5], ['twigs', 5], ['flint', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['flint', 5], ['flint', 5]];
    for (let i = 0; i < 11; i++) plan.push(['grass', 5]);
    for (const [type, seconds] of plan) clicks.push(await gather(page, type, seconds));
    console.log('gathered (real clicks hit the target):', clicks.join(' '), JSON.stringify(await info(page)));
    console.log('craft axe', await craft(page, 'axe'), 'craft pick', await craft(page, 'pick'), 'craft spear', await craft(page, 'spear'));
    await ff(page, 1);
    console.log('tools', JSON.stringify(await info(page)));

    // Berries: pick a bush, eat from the hotbar.
    await gather(page, 'berry_bush', 5);
    const before = await page.evaluate(() => Math.round(window.__game.player.hunger));
    const berrySlot = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'berries'));
    await clickSlot(page, berrySlot);
    console.log('ate berries: hunger', before, '->', await page.evaluate(() => Math.round(window.__game.player.hunger)));

    // Chop two trees, mine a boulder.
    await gather(page, 'tree_a', 9);
    await gather(page, 'tree_a', 9);
    await gather(page, 'boulder', 8);
    for (let i = 0; i < 3; i++) await gather(page, 'grass', 5);
    await snap(page);
    await sleep(300);
    console.log('stock', JSON.stringify(await info(page)));
    await shot('02-day-gather');

    // Campfire and chest: craft, place, open the chest, move logs in, close.
    console.log('craft campfire', await craft(page, 'campfire'), 'placed', await place(page, 'campfire', -1));
    console.log('craft chest', await craft(page, 'chest'), 'placed', await place(page, 'chest', 1));
    await clickStructure(page, 'chest');
    const logSlot = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'log'));
    await clickSlot(page, logSlot);
    await sleep(300);
    console.log('chest open', await page.evaluate(() => !!window.__game.openChest), 'chest holds', await page.evaluate(() => JSON.stringify(window.__game.openChest?.slots.filter(Boolean).map((s) => `${s.itemId}x${s.count}`))));
    await shot('03-chest');
    await page.mouse.click(640, 300, { button: 'right' });
    console.log('chest closed', await page.evaluate(() => !window.__game.openChest));

    // Torch in hand, then the sky turns.
    console.log('craft torch', await craft(page, 'torch'), 'equipped', await pressSlot(page, 'torch'));
    // A fire needs feeding: three logs in hand, three clicks on the fire.
    await pressSlot(page, 'log');
    for (let i = 0; i < 3; i++) await clickStructure(page, 'campfire');
    console.log('campfire fuel', await page.evaluate(() => Math.round(window.__game.structures.find((s) => s.id === 'campfire')?.fuel ?? -1)));
    await page.evaluate(() => window.__game.debug.skipTo('dusk'));
    await ff(page, 20);
    await snap(page);
    await sleep(400);
    await shot('04-dusk');

    // Night: zombies climb out; the player stands by the fire and fights.
    console.log('equipped spear', await pressSlot(page, 'spear'));
    await page.evaluate(() => window.__game.debug.skipTo('night'));
    await ff(page, 9);
    await snap(page);
    await sleep(400);
    console.log('night falls', JSON.stringify(await info(page)));
    await shot('05-night');
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Space');
      await ff(page, 0.6);
    }
    await snap(page);
    await sleep(300);
    await shot('05b-fight');
    const berrySlot2 = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'berries'));
    if (berrySlot2 >= 0) await clickSlot(page, berrySlot2);
    console.log('after fighting', JSON.stringify(await info(page)));

    // A base: workbench, arrow tower loaded with arrows.
    await page.evaluate(() => {
      const g = window.__game;
      for (const [id, n] of [['log', 6], ['rock', 8], ['flint', 4], ['planks', 8], ['arrows', 12]]) g.debug.give(id, n);
      g.debug.skipTo('day');
      g.dayT = 5;
      g.phase = 'day';
      g.debug.ff(3);
    });
    // The inventory is full: store the grass and the food in the chest (that is what it is for), which frees slots.
    await clickStructure(page, 'chest');
    for (const item of ['grass', 'berries_cooked', 'berries']) {
      const i = await page.evaluate((id) => window.__game.player.inv.findIndex((s) => s && s.itemId === id), item);
      if (i >= 0) await clickSlot(page, i);
    }
    await page.mouse.click(640, 300, { button: 'right' });
    console.log('after storing', JSON.stringify(await info(page)), 'chest closed', await page.evaluate(() => !window.__game.openChest));
    // Refuel the campfire with a log (click the fire with logs in the bag), then build the workbench and an arrow tower.
    await clickStructure(page, 'campfire');
    console.log('campfire fuel', await page.evaluate(() => Math.round(window.__game.structures.find((s) => s.id === 'campfire')?.fuel ?? -1)));
    console.log('craft science', await craft(page, 'science'), 'placed', await place(page, 'science', -1));
    await ff(page, 0.5);
    console.log('craft tower', await craft(page, 'tower_arrow'), 'placed', await place(page, 'tower_arrow', 1));
    await clickStructure(page, 'tower_arrow');
    console.log('tower ammo', await page.evaluate(() => window.__game.structures.find((s) => s.id === 'tower_arrow')?.ammo));
    await ff(page, 2);
    await snap(page);
    await sleep(300);
    await shot('06-base');

    // Second night: the tower shoots, the player stays by the fire.
    await page.evaluate(() => window.__game.debug.skipTo('night'));
    await ff(page, 34);
    await snap(page);
    await sleep(400);
    console.log('night 2', JSON.stringify(await info(page)));
    await shot('07-siege');

    // Dawn.
    await page.evaluate(() => window.__game.debug.skipTo('day'));
    await ff(page, 8);
    await snap(page);
    await sleep(300);
    console.log('dawn', JSON.stringify(await info(page)));
    await shot('08-dawn');

    // Death and restart.
    await page.evaluate(() => {
      const g = window.__game;
      g.debug.hurt(0);
      g.debug.ff(2);
    });
    await sleep(900);
    console.log('dead', JSON.stringify(await info(page)));
    await shot('09-gameover');
    await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
    await page.waitForTimeout(2500);
    console.log('restarted', JSON.stringify(await info(page)));
  },
};
