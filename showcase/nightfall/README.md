# 孤岛守夜 v4 (Nightfall)

A 2.5D isometric survival sandbox built on `@holtjs/stage`: gather by day, hold the camp at night.
It is the showcase game on [holt.js.org](https://holt.js.org) and ships as one self-contained page,
`public/showcase/nightfall/index.html` (no network requests: the engine and the sprite atlas are embedded).

## Build

```bash
npm install
node build.mjs        # → dist/nightfall.html (what the tools open) and ../../public/showcase/nightfall/index.html
```

`public/showcase/nightfall/index.html` is generated and committed: rebuild it whenever `src/` or `assets/` changes.

## Layout

| Path | What it is |
|---|---|
| `src/` | The game: `game.js` (rules and simulation), `render.js` (drawing), `ui.js` (HUD), `world.js` (world generation), `data.js` (items, recipes, structures, creatures), `atlas.js`, `sfx.js`, `config.js`, `util.js`, `main.js`, `nightfall.html` (page template) |
| `assets/atlas.{png,json}` | The sprite atlas the game embeds. It is produced by the baker, not edited by hand |
| `tools/bake/` | Offline 3D → 2D sprite baker (three.js models rendered in headless Chromium at the game's camera angle). `node tools/bake/run.mjs` bakes everything into `assets/`; `--only`, `--held`, `--clip` and `--out` narrow a run. See `tools/bake/README.md` |
| `tools/shot.mjs`, `tools/scenarios.mjs` | Headless play-through harness and its scripted scenarios (`node tools/shot.mjs --scenario nightfall`) |
| `tools/record.mjs`, `tools/headless.mjs` | Clip recorders: frame-stepped in the browser, and pure Node through `createHeadlessStage` |
| `tools/dbg/` | Probes and one-off checks (animation, tool angles, sprite rotation, …) |

## Controls

WASD / arrows move · left click interacts · Space acts on the nearest target · `1`–`9`, `0`, `-`, `=` inventory slots ·
`C` cycles crafting categories · `N` map · `M` mute · `Esc` pause · `Shift+R` clear the save.
Touch: a virtual joystick appears on the left.

URL parameters: `?autostart=1` skips the title screen, `?seed=<number>` picks the world.
The run is autosaved to `localStorage['nightfall-v4-save']` every 15 seconds.
