# 孤岛守夜 v4 (Nightfall)

A 2.5D isometric survival sandbox built on `@holtjs/stage`: gather by day, hold the camp at night.
It is the showcase game on [holt.js.org](https://holt.js.org) and ships as one self-contained page,
`public/showcase/nightfall/index.html` (no network requests: the engine and the sprite atlas are embedded).
Served from the site, the manifest, the icons and the service worker written next to it make it an app on a phone:
the whole screen, an icon on the home screen, and a copy that opens with no network.

English by default, with a 中文 / EN switch on the title screen. Five maps, swimming, wild animals (dogs, boars,
crocodiles), corn farming, and a hit that lands: hitstop, shake, flash, impact burst and damage numbers.
A guided chain of objectives, a shelter to wake in, waves from rifts with experience and levels, and a bow against
the archers and the leader that come with the later waves. Towers have a second level, and fire and ice towers join
the arrow and poison ones. The dead come in eight kinds (guards in plate, menders, wraiths that pass through walls).
Companions: wild dogs tamed with raw meat and castaways who join for cooked food fight beside you, follow you or
hold a spot, and are lost or knocked out when they fall.
Fishing: craft a rod, click the water to cast, and click again the moment the float dips to hook a fish; grill it
on a fire.

## Build

```bash
bun install
bun build.mjs         # → dist/nightfall.html (what the tools open) and ../../public/showcase/nightfall/index.html,
                      #   each with manifest.webmanifest, sw.js and the icons of assets/pwa next to it
```

Every tool here runs under Bun (`bun tools/…`) and under Node (`node tools/…`, `npm install`); the built page is the
same bytes either way.

`public/showcase/nightfall/` is generated and committed (the page and its six companion files): rebuild it whenever
`src/` or `assets/` changes. `bun tools/icons.mjs` redraws `assets/pwa/` from the atlas.

## Layout

| Path | What it is |
|---|---|
| `src/` | The game: `game.js` (rules and simulation), `render.js` (drawing), `ui.js` (HUD), `world.js` (world generation), `data.js` (items, recipes, structures, creatures), `objectives.js` (the guided chain of objectives), `i18n.js` (all text, English and Chinese), `pwa.js` (full screen, add to the home screen, the offline copy), `sw.js` (the service worker, written next to the page with the page's hash as its version), `atlas.js`, `sfx.js`, `config.js`, `util.js`, `main.js`, `nightfall.html` (page template) |
| `assets/atlas.webp`, `assets/atlas-1.webp`, `assets/atlas.json` | The sprite atlas the game embeds: two pages (the second holds the companions, so no texture grows past 4096 px) and the frame table. It is produced by the baker, not edited by hand |
| `assets/pwa/` | The home-screen icons (192, 512, a maskable 512 and Apple's 180), drawn from the atlas by `tools/icons.mjs` |
| `tools/bake/` | Offline 3D → 2D sprite baker (three.js models rendered in headless Chromium at the game's camera angle). `bun tools/bake/run.mjs` bakes every group but the style samples into `assets/`; `--only`, `--held`, `--clip` and `--out` narrow a run. See `tools/bake/README.md` |
| `tools/shot.mjs`, `tools/scenarios.mjs` | Headless play-through harness and its scripted scenarios (`bun tools/shot.mjs --scenario nightfall|save|features`) |
| `tools/record.mjs`, `tools/headless.mjs` | Clip recorders: frame-stepped in the browser, and through `createHeadlessStage` under Bun or Node (`bun tools/headless.mjs …`); `--scenario fishing` plays the fishing showcase, `--digest` prints a hash over every frame so two runs can be compared |
| `tools/dbg/` | Probes and one-off checks: animation, tool angles, sprite rotation, play feel (`feel-check.mjs`), the objective chain (`objective-check.mjs`), what can be clicked (`pick-check.mjs`), the shelter respawn (`respawn-check.mjs`), the bow, the archer and the leader (`bow-check.mjs`), waves, rifts and levels (`wave-check.mjs`), fishing (`fish-check.mjs`), … |

## Controls

WASD / arrows move · left click interacts · Space acts on the nearest target · with a bow in hand, a click on a
creature shoots it and Space looses at the nearest one hunting you · right click on an inventory slot drops
the stack on the ground · `1`–`9`, `0`, `-`, `=` inventory slots ·
`C` cycles crafting categories · `F` all companions follow / stay · `N` map · `M` mute · `Esc` pause · `Shift+R` clear the save.
Click a companion to make it stay where it stands or follow you again.
Resting the pointer on a thing, a creature or a pack slot brings up a tooltip beside it: what it is and what a click
does. It comes after a fifth of a second, goes at once when the pointer leaves, and flips to the other side at the
screen's edge. The line above the pack is left for fishing and placing.
Whatever the pointer is on and can click lights up at once: a dialog's button with a ring and a lighter
wash, a button of the HUD with a ring. A finger has nothing to hover with, so a touch gets none.
With a fishing rod in hand, a click on the water casts (Space casts too); while the line is out a click or Space
strikes at a bite, and reels in otherwise.
Touch: the same game played by tapping — tap the ground to walk, tap a thing to work on it. There is no movement
stick. Hold a pack slot for the menu that drops it; tap the slot of what is being placed again to give up placing;
tap the open chest again (or walk away) to close it.
A phone is offered the whole screen and a place on the home screen, by a banner at the top until it is answered and
then in Settings, which has Full screen and Add to Home screen. Opened from the home screen the game is full screen
and landscape; with no network it opens from the copy the service worker keeps, and a new version is picked up at the
next opening.
Settings has Export save and Import save: the save (the run in hand, its map and the levels finished) travels as a file
or as text, from one device to another.
Gamepad: the left stick moves · the right stick moves a pointer · RT clicks and LT right-clicks · A acts like Space ·
B reels in, cancels placing or closes a chest · X held with LT drops half a stack · LB / RB change the tool in hand ·
Y crafting panel · D-pad map, crafting list, companions · Start pauses. In a dialog the pointer starts on the first
button, the D-pad moves it between buttons, A presses one and B goes back.

URL parameters: `?autostart=1` skips the title screen, `?seed=<number>` picks the world,
`?map=<island|archipelago|mire|highlands|woods>` the map and `?lang=<en|zh>` the language (both can also be
picked on the title screen; English is the default).
The run is autosaved to `localStorage['nightfall-v4-save']` every 15 seconds.
