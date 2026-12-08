# data

The original game's static data, as DataSheets (`.dl`, read with `parseDataSheet` from `@holtjs/stage/save`).
Every number is the original's; nothing here is tuned. Checked by `node tools/re/check-data.mjs`.

| sheet | what |
|---|---|
| `content.dl` | 234 records from the original's `dna.dat`, grouped by the original's editor categories: `tools`, `vegetation`, `items`, `minerals`, `animals`, `structures`, `characters`, `enemies`, `misc`. Each record has `id` (snake_case of the original name), `name` (the original's name), `dnaId` (its id in the original file) and the attributes it sets. |
| `maps.dl` | the four maps: `settings`, `adds` (placed things), `objectives`, `terrain` (`size`, `legend`, `grid`: one character per cell, row by row) and `outline` (the island's edge). |
| `game.dl` | the original's `game.xml`: `levels`, `menu`, `achievements`, `environment`, `particles`, `skins`, `fx`. |

## Fields worth knowing (content.dl)

- `maxHealth`, `maxStamina`, `speed`, `range`, `actionRange`, `rate`, `pathfindRange`, `pathfindMode` (`closest` / `smart`), `density`, `bounds`, `height`: the units are being established from the code.
- `chase` / `evade` / `follow` / `consume`: `include` and `exclude` are group names (PLAYER, MEAT, …); `includeDnas` and `excludeDnas` are record ids.
- `group`: the groups the thing counts as — what can target it (PLAYER, MEAT, …). `modify`: the groups it acts on. (`stash` is the flag inside `container`.)
- `recipe`: a list of recipes, each a list of `{ count, item }`; `recipePriority`.
- `drop`: `{ item, chance (percent), radius, always }`. `split`: `{ radius, pieces: [{ count, item }], dropItemsChance }`, what is left when it is destroyed.
- `modifyHealth` / `modifyStamina` / `modifyInfection` / `modifyTemperature` / `modifyRange`, `heal*`, `resist*`; `light: { radius, r, g, b }`; `container: { size, items, stash }`.
- `sprite`: the original's sprite name, scale, offsets and frame rate. The art itself is not in this repository.

## Not in the sheets yet

- The formulas that live in the original's code (day length, waves, damage, stamina drain, the units): they are
  being read and will go into `rules.dl`.
- The original's text and art.
