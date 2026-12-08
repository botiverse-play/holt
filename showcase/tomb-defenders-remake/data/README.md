# data

The original game's static data, as DataSheets (`.dl`, read with `parseDataSheet` from `@holtjs/stage/save`).
Every number is the original's; nothing here is tuned. Checked by `node tools/re/check-data.mjs`.

| sheet | what |
|---|---|
| `content.dl` | 234 records from the original's `dna.dat`, grouped by the original's editor categories: `tools`, `vegetation`, `items`, `minerals`, `animals`, `structures`, `characters`, `enemies`, `misc`. Each record has `id` (snake_case of the original name), `name` (the original's name), `dnaId` (its id in the original file) and the attributes it sets. |
| `maps.dl` | the four maps: `settings`, `adds` (placed things), `objectives`, `terrain` (`size`, `legend`, `grid`: one character per cell, row by row) and `outline` (the island's edge). |
| `game.dl` | the original's `game.xml`: `levels`, `menu`, `achievements`, `environment`, `particles`, `skins`, `fx`. |
| `rules.dl` | the numbers and formulas that live in the original's code rather than in its data files: `tick`, `time`, `waves`, `units`, `combat`, `ai`, `death`, `vitals`, `towers`, `crafting`, `environment`, `camera`, `physics`. `docs/original-behaviour.md` carries the evidence for each. |

## Fields worth knowing (content.dl)

- `maxHealth`, `maxStamina`: points. `speed`: tiles per second. `range`: search radius in tiles. `actionRange`: reach in tiles. `rate`: seconds between attacks. `pathfindRange`: A* cost limit in tiles, for flying attackers. `pathfindMode`: `closest` / `smart`. `density`: 0–100, 100 blocks. `bounds`, `height`: tiles. `expire`, `interval.b`, `generate.interval`, `morph.delay`: minutes; `countdown`: seconds. See `rules.dl` → `units`, `vitals`.
- `chase` / `evade` / `follow` / `consume`: `include` and `exclude` are group names (PLAYER, MEAT, …); `includeDnas` and `excludeDnas` are record ids.
- `group`: the groups the thing counts as — what can target it (PLAYER, MEAT, …). `modify`: the groups it acts on. (`stash` is the flag inside `container`.)
- `recipe`: a list of recipes, each a list of `{ count, item }`; `recipePriority`.
- `drop`: `{ item, chance (percent), radius, always }`. `split`: `{ radius, pieces: [{ count, item }], dropItemsChance }`, what is left when it is destroyed.
- `modifyHealth` / `modifyStamina` / `modifyInfection` / `modifyTemperature` / `modifyRange`, `heal*`, `resist*`; `light: { radius, r, g, b }`; `container: { size, items, stash }`.
- `sprite`: the original's sprite name, scale, offsets and frame rate. The art itself is not in this repository.

## Not in the sheets yet

- The original's text and art.
- What the code does that has no number to show: the order of an entity's decisions, how a path is found, the
  camera. `docs/original-behaviour.md` describes it; `rules.dl` holds what can be written as a value or a formula.
