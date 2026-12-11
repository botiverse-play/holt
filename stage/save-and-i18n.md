# Saves, DataSheets & I18n

> Structured DataSheet game data, versioned CRC-32 savegame codecs, content ID migrations & rolling backup slots (@holtjs/stage/save), and compositional $(clause) localization, device-aware [action:...] prompts & data-table field translation (@holtjs/stage/i18n).

- Canonical URL: https://holt.js.org/stage/save-and-i18n/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/save-and-i18n.md

---

`@holtjs/stage/save` and `@holtjs/stage/i18n` provide zero-dependency structured game data, crash-safe versioned savegames, and compositional multi-language localization across browsers, Bun, and Node.js.

---

## 1. `DataSheet` Structured Game Data (`@holtjs/stage/save`)

JSON lacks comments, loses bit-exact IEEE-754 float reproducibility across text round-trips, and cannot express shared or cyclic object graphs. `parseDataSheet()` and `formatDataSheet()` implement a one-pass indentation-structured `.dl` data language designed for game balance sheets and readable save files:

- **Clean Block & List Hierarchy**: Indentation-scoped key-value maps (`key : value`), dash sequences (`- item`), inline `{ a: 1, b: 2 }` / `[1, 2, 3]` literals, and `#` comments.
- **Bit-Exact Hex Floats**: `formatDataSheet(data, { exactFloats: true })` emits C99 hex floats alongside human-readable decimal previews (`0x1.921fb54442d18p+1 (3.14159265)`), guaranteeing bit-identical deterministic replay after save/load.
- **Graph Anchors & TypedArrays**: `&anchor` / `*anchor` pointers preserve DAGs and cyclic entity references without duplication, while `@f32[...]`, `@i32[...]`, and `@u8[...]` round-trip native `TypedArray` buffers.

```ts
import { formatDataSheet, parseDataSheet } from '@holtjs/stage/save';

const sheetText = `
# Weapon balance table
weapons
  - id : iron_axe
    damage : 18
    swingSec : 0x1.4cccccccccccdp-1 (0.65)
    tags : [melee, harvest]
  - id : oak_bow
    damage : 14
    swingSec : 0.85
    tags : [ranged]
`;

const parsed = parseDataSheet(sheetText);
const serialized = formatDataSheet(parsed, { exactFloats: true });
```

---

## 2. Versioned Save Envelopes, Migrations & Crash-Safe Slots (`@holtjs/stage/save`)

`defineSaveCodec()` wraps arbitrary game state (including [`@holtjs/stage/world`](../tilemaps-and-world/) `WorldDeltaSnapshot`s and [`@holtjs/stage/ecs`](../game-primitives/) `captureEcsSnapshot()` payloads) in a tamper-checked envelope (`'datasheet'`, `'json'`, or `'binary'` `STGB`):

- **CRC-32 Integrity & O(header) Slot Previews**: `codec.inspect(raw)` (and `slots.inspect(slotId)`) verifies the envelope header and extracts summary metadata (map name, day count, playtime, screenshot tag) **without parsing the multi-megabyte world body**.
- **Ordered `v1 -> vN` Schema Migrations**: Automatically steps older saves through `migrations[1] -> migrations[2] -> ... -> currentVersion`.
- **Content ID Alias Remapping (`createIdRemapper`, `remapWorldDeltaIds`)**: When updates rename `'science_station'` to `'workbench'` or retire `'deprecated_token'` (`null`), `remapWorldDeltaIds` rewrites or strips stale item, recipe, and entity IDs cleanly instead of crashing on load.
- **Atomic Rolling Backups (`createSaveSlotStore`)**: Rotates `.bak1` / `.bak2` generations on every write (across browser `localStorage`, in-memory stores, or custom file/cloud backends) and automatically recovers from the newest valid backup if the primary slot is truncated or corrupted.

```ts
import {
  captureEcsSnapshot,
  createSaveSlotStore,
  defineSaveCodec,
  remapWorldDeltaIds,
  restoreEcsSnapshot,
} from '@holtjs/stage/save';

const saveCodec = defineSaveCodec({
  gameId: 'island-survival',
  currentVersion: 2,
  defaultFormat: 'datasheet',
  exactFloats: true,
  idAliases: {
    item: { raw_meat: 'spoiled_meat', legacy_coin: null },
    entityKind: { science_station: 'workbench' },
  },
  migrations: {
    1: (v1: any) => ({ ...v1, weather: 'clear', difficulty: 'standard' }),
  },
  normalize: (save, remapper) => ({
    ...save,
    world: remapWorldDeltaIds(save.world, remapper),
  }),
  summarize: (save) => ({
    map: save.map,
    day: save.day,
    weather: save.weather,
  }),
});

const slots = createSaveSlotStore({
  codec: saveCodec,
  namespace: 'island-survival.saves',
  maxBackups: 2,
});

// Save current state (rotates previous valid save to .bak1 automatically):
slots.save('slot-1', {
  map: 'archipelago',
  day: 7,
  weather: 'rain',
  world: worldDelta,
  ecs: captureEcsSnapshot(soaWorld, [Pos, Health]),
});

// Fast O(header) load-screen preview without decoding world/ecs payloads:
const meta = slots.inspect('slot-1'); // { ok: true, header: { summary: { map: 'archipelago', day: 7, ... } } }

// Full load (auto-migrates v1 -> v2, remaps retired IDs, and falls back to .bak1 if corrupted):
const loaded = slots.load('slot-1');
if (loaded.ok) {
  restoreEcsSnapshot(soaWorld, loaded.data.ecs, [Pos, Health]);
}
```

---

## 3. Compositional `$(clause)` Localization & Rich Action Prompts (`@holtjs/stage/i18n`)

Hardcoded flat string concatenation (`"Press " + key + " to " + verb + " " + noun`) breaks across CJK/SVO word orders and duplicates item names across hundreds of lines. `createI18n()` treats every locale `.dl` sheet or nested dictionary as a composable morpheme graph:

- **Recursive `$(key)` Clause Composition & Dynamic Keys**: Reference shared terms via `$(item.iron_axe)` or dynamically compose keys from runtime parameters via `$(verb.${kind})` with cycle detection.
- **Formatting Pipes & CLDR `plural` / `select`**: Transform values with `${name | capitalize}`, `${code | upper}`, `${hp | num}`, `{count, plural, one {# log} other {# logs}}`, and `{missingTool, select, true { (requires $(item.${tool}))} other {}}`.
- **Live Device-Aware `[action:...]` Rich-Text AST & Canvas Renderer**: `i18n.bindActionPrompts(game.kernel)` links `[action:interact]`, `[key:Space]`, `[icon:wood]`, and `[color:#b6ef48]...[/color]` spans to `StageKernel.activeInputDevice` — automatically switching between keyboard keys (`E` / `Space`) and controller glyphs (`A` / `Cross` / `RT`), parsed via `i18n.rich(key, params)` and drawn on Canvas2D/HUD textures via `drawRichTextLine()`.
- **CI Catalog Auditing**: `i18n.audit()` reports missing keys, extra keys, broken `$(...)` clause references, and `{param}` placeholder mismatches across all registered locales.

```ts
import { createI18n, drawRichTextLine } from '@holtjs/stage/i18n';

const i18n = createI18n({
  defaultLocale: 'en',
  fallbackLocale: 'en',
  catalogs: {
    en: `
      item.iron_axe : "Iron Axe"
      node.pine : "Pine Tree"
      verb.pine : "chop"
      hud.logs : "{count, plural, one {# Pine Log} other {# Pine Logs}}"
      hint.node : "$(node.\${kind}) · Press [action:harvest] to $(verb.\${kind}){needTool, select, true { (needs $(item.\${tool}))} other {}}"
    `,
    zh: `
      item.iron_axe : "铁斧"
      node.pine : "松树"
      verb.pine : "砍伐"
      hud.logs : "{count} 根松木"
      hint.node : "$(node.\${kind}) · 按 [action:harvest] $(verb.\${kind}){needTool, select, true {（需要$(item.\${tool})）} other {}}"
    `,
  },
});

// Link [action:harvest] directly to StageKernel's live keyboard-mouse / gamepad device state:
i18n.bindActionPrompts(game.kernel);

i18n.setLocale('zh');
const plain = i18n.t('hint.node', { kind: 'pine', needTool: 'true', tool: 'iron_axe' });
// -> "松树 · 按 空格 砍伐（需要铁斧）" (or "松树 · 按 RT 砍伐（需要铁斧）" when using a gamepad)

// Parse into typed text / keycap / icon spans for custom HUD badges:
const spans = i18n.rich('hint.node', { kind: 'pine', needTool: 'false', tool: 'iron_axe' });
// Render text + rounded keycap pills directly onto any Canvas2D context:
// drawRichTextLine(ctx, spans, 16, 24, { font: '600 14px Outfit, sans-serif' });
```

---

## 4. Declarative Data-Table Field Translation (`viewTable` & `bindTable`)

Keep gameplay balance tables language-neutral (pure IDs and numbers, including `Object.freeze`d [`defineWorldCatalog`](../tilemaps-and-world/) arrays) and overlay localized `name` / `description` properties reactively without duplicating rows or mutating source definitions:

```ts
const itemsCatalog = Object.freeze([
  Object.freeze({ id: 'iron_axe', damage: 18 }),
  Object.freeze({ id: 'pine_log', damage: 2 }),
]);

i18n.mergeCatalog('en', {
  'item.iron_axe.name': 'Iron Axe',
  'item.iron_axe.desc': 'Chops timber ({damage} DMG)',
  'item.pine_log.name': 'Pine Log',
  'item.pine_log.desc': ' Sturdy building timber',
});
i18n.mergeCatalog('zh', {
  'item.iron_axe.name': '铁斧',
  'item.iron_axe.desc': '高效砍伐木材（伤害 {damage}）',
  'item.pine_log.name': '松木',
  'item.pine_log.desc': '结实的建造原木',
});

const localizedItems = i18n.viewTable(itemsCatalog, {
  keyOf: (row) => row.id,
  fields: {
    name: 'item.{id}.name',
    description: (row, tr) => tr(`item.${row.id}.desc`, { damage: row.damage }),
  },
});

i18n.setLocale('en');
console.log(localizedItems[0].name, localizedItems[0].damage); // "Iron Axe", 18

i18n.setLocale('zh');
console.log(localizedItems[0].name, localizedItems[0].description); // "铁斧", "高效砍伐木材（伤害 18）"
```
