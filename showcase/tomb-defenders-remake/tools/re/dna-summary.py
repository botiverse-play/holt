"""Scratch: turn dna.json (tools/re/dna-dump.py) into a readable markdown summary.

Usage: python3 -I dna-summary.py <dna.json> <out.md>
"""
import collections
import json
import sys

rs = json.load(open(sys.argv[1], encoding='utf-8'))
out = []


def cell(v):
    if isinstance(v, (dict, list)):
        s = json.dumps(v, ensure_ascii=False, separators=(',', ':'))
        return s.replace('|', '\\|') if len(s) <= 150 else s[:147].replace('|', '\\|') + '…'
    return str(v)


def table(title, rows, cols):
    out.append(f'\n## {title} ({len(rows)})\n')
    if not rows:
        return
    out.append('| ' + ' | '.join(cols) + ' |')
    out.append('|' + '---|' * len(cols))
    for r in rows:
        out.append('| ' + ' | '.join(cell(r.get(c, '')) for c in cols) + ' |')


def pick(r, *keys):
    return {k: r[k] for k in keys if k in r}


cats = collections.Counter(r.get('editor', '(none)') for r in rs)
out.append('# dna.dat summary\n')
out.append(f'{len(rs)} records. Editor categories: ' + ', '.join(f'{k} {v}' for k, v in cats.most_common()) + '.')
out.append('\nEvery value here is read from the file; see `dna-schema.md` for the field meanings and `dna.json` for all of it.')

behave = ['starve', 'speed', 'range', 'actionRange', 'rate', 'pathfindMode', 'pathfindRange', 'chase', 'evade', 'follow', 'consume',
          'interval', 'drop', 'split', 'createWith', 'respawn', 'light']
table('Animals', [pick(r, 'name', 'maxHealth', 'maxStamina', *behave) for r in rs if r.get('editor') == 'Animals'],
      ['name', 'maxHealth', 'maxStamina', 'starve', 'speed', 'range', 'actionRange', 'rate', 'pathfindMode', 'pathfindRange', 'chase', 'evade',
       'follow', 'consume', 'interval', 'drop', 'split'])
table('Enemies', [pick(r, 'name', 'maxHealth', 'maxStamina', *behave, 'level', 'group', 'modify') for r in rs if r.get('editor') == 'Enemies'],
      ['name', 'maxHealth', 'maxStamina', 'speed', 'range', 'actionRange', 'rate', 'pathfindMode', 'pathfindRange', 'chase', 'evade', 'consume',
       'level', 'group', 'modify', 'drop', 'split', 'createWith', 'light'])
table('Characters (players)', [pick(r, 'name', 'maxHealth', 'maxStamina', *behave, 'recipe', 'group', 'modify', 'mobility') for r in rs
                               if r.get('editor') == 'Characters' or r['name'] in ('Player1', 'Player2', 'Player3', 'Player4', 'BattleKrafteer', 'Krafteer')],
      ['name', 'maxHealth', 'maxStamina', 'speed', 'range', 'actionRange', 'rate', 'pathfindMode', 'pathfindRange', 'chase', 'evade', 'follow',
       'consume', 'recipe', 'group', 'modify', 'mobility', 'createWith', 'respawn'])
item_cols = ['name', 'stack', 'equip', 'maxHealth', 'modifyHealth', 'modifyStamina', 'modifyInfection', 'modifyTemperature', 'modifyRange',
             'healHealth', 'healStamina', 'healInfection', 'resistDamage', 'resistHeat', 'resistCold', 'resistInfection', 'range', 'actionRange',
             'rate', 'expire', 'actions', 'extract', 'light', 'group', 'modify', 'recipe', 'drop', 'split']
table('Tools', [pick(r, *item_cols) for r in rs if r.get('editor') == 'Tools'], item_cols)
table('Items', [pick(r, *item_cols) for r in rs if r.get('editor') == 'Items'], item_cols)
table('Structures', [pick(r, 'name', 'maxHealth', 'bounds', 'density', 'range', 'actionRange', 'rate', 'actions', 'switch', 'container', 'light',
                           'cast', 'recipe', 'split', 'drop', 'group', 'modify', 'chase', 'gameState', 'waveSpawner', 'level', 'fx')
                     for r in rs if r.get('editor') == 'Structures'],
      ['name', 'maxHealth', 'bounds', 'density', 'range', 'actionRange', 'rate', 'actions', 'switch', 'container', 'light', 'cast', 'recipe',
       'split', 'drop', 'group', 'modify', 'chase', 'gameState', 'waveSpawner', 'level', 'fx'])
flora_cols = ['name', 'maxHealth', 'density', 'bounds', 'interval', 'generate', 'split', 'drop', 'morph', 'container', 'sensor', 'expire', 'group', 'modify', 'recipe']
table('Vegetation', [pick(r, *flora_cols) for r in rs if r.get('editor') == 'Vegetation'], flora_cols)
table('Minerals', [pick(r, *flora_cols) for r in rs if r.get('editor') == 'Minerals'], flora_cols)
table('Terrain generators', [pick(r, 'name', 'terrainLevel', 'generate', 'interval', 'surface', 'mobility', 'group', 'modify', 'density', 'bounds')
                             for r in rs if 'generate' in r],
      ['name', 'terrainLevel', 'generate', 'interval', 'surface', 'mobility', 'group', 'modify', 'density', 'bounds'])
proj = ['name', 'maxHealth', 'speed', 'range', 'actionRange', 'rate', 'fly', 'splash', 'modifyHealth', 'modifyStamina', 'modifyInfection',
        'modifyTemperature', 'modifyRange', 'modifyBack', 'modifyExplode', 'modifyCounter', 'counterMode', 'countdown', 'light', 'group', 'modify', 'expire']
table('Projectiles, effects and the rest (no editor category)',
      [pick(r, *proj) for r in rs if 'editor' not in r and 'generate' not in r], proj)

out.append(f'\n## Recipes ({sum(len(r["recipe"]) for r in rs if "recipe" in r)} in {sum(1 for r in rs if "recipe" in r)} records)\n')
out.append('| makes | from |')
out.append('|---|---|')
for r in rs:
    for line in r.get('recipe', []):
        out.append(f"| {r['name']} | " + ', '.join(f"{i['count']} {i['dna']}" for i in line) + ' |')

open(sys.argv[2], 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(f'{len(rs)} records, {len(out)} lines -> {sys.argv[2]}')
