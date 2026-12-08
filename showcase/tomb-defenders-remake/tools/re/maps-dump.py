"""Scratch: the original's four maps as JSON: the XML (settings, placed things, objectives) and the .terrain binary.

.terrain layout (all four files decode to the last byte): three big-endian ints (version, objectCount, gridSize n),
an n*n grid of bytes (the dna id of the terrain of each cell), an int k, and k pairs of big-endian floats (the
island's outline, a closed chain of points).

Usage: python3 -I maps-dump.py <data dir> <dna.json> <out dir>
"""
import json
import os
import struct
import sys

data, dna_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
terrain_name = {r['id']: r['name'] for r in json.load(open(dna_path, encoding='utf-8'))}
ALPHA = '0123456789abcdefghijklmnopqrstuvwxyz'
os.makedirs(out, exist_ok=True)
for name in ['Archipelago', 'BattleIsland', 'Bridge', 'Coast']:
    xml = json.load(open(f'{out}/{name}.xml.json', encoding='utf-8'))
    b = open(f'{data}/maps/{name}.terrain', 'rb').read()
    version, count, n = struct.unpack_from('>iii', b, 0)
    off = 12
    grid = [b[off + y * n: off + (y + 1) * n] for y in range(n)]
    off += n * n
    (k,) = struct.unpack_from('>i', b, off)
    off += 4
    chain = [list(struct.unpack_from('>ff', b, off + 8 * i)) for i in range(k)]
    off += 8 * k
    assert off == len(b), (name, off, len(b))
    used = sorted({v for row in grid for v in row})
    o = {
        'name': name,
        'settings': {c['tag']: c.get('attrs', c.get('text')) for c in xml['children'] if c['tag'] not in ('add', 'objective')},
        'adds': [c.get('attrs') for c in xml['children'] if c['tag'] == 'add'],
        'objectives': [c.get('attrs') for c in xml['children'] if c['tag'] == 'objective'],
        'terrain': {
            'version': version, 'objectCount': count, 'size': n,
            'legend': {ALPHA[v]: {'dnaId': v, 'name': terrain_name.get(v, f'#{v}')} for v in used},
            'grid': [''.join(ALPHA[v] for v in row) for row in grid],  # one character per cell, row by row, see legend
        },
        'outline': chain,
    }
    json.dump(o, open(f'{out}/{name}.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(name, f'{n}x{n}', 'adds', len(o['adds']), 'objectives', len(o['objectives']), 'outline', k,
          'terrain:', ', '.join(f"{terrain_name.get(v, v)}:{sum(row.count(v) for row in grid)}" for v in used))
