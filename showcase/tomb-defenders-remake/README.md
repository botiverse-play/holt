# 卡塔尔坟墓守卫者重制版

A remake of Krafteers: Tomb Defenders on the web, built on `@holtjs/stage` and driven by the original's own data.

- `data/` — the original's static data as DataSheets: `content.dl`, `maps.dl`, `game.dl`, and `rules.dl`, the
  numbers and formulas that live in its code.
- `docs/original-behaviour.md` — how the original behaves, line by line, with the bytecode each line was read from.
- `tools/re/` — the scripts that read the original's package and write those sheets, and the check that reads
  them back.

The game itself comes next: 3D skeletal characters and a batched world, rigid-body collision and a simulation
that reads the sheets and nothing else, then multiplayer.

## The name

artin chose to keep the original's name. "Krafteers: Tomb Defenders" is the name of the original game and belongs
to its developer; this project is not affiliated with or endorsed by them.

## Multiplayer

The original has multiplayer (host, join, chat commands). The interface will be defined after the original's,
and the server side will run on holt's server (artin).
