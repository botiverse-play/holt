"""Scratch: one line per class: source file, obfuscated name, superclass, total code units.

Usage: python3 -I index.py <file.dex> [source-file regex]
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dexdis  # noqa: E402

dx = dexdis.Dex(sys.argv[1])
rx = re.compile(sys.argv[2]) if len(sys.argv) > 2 else None
sup = {c: s for c, s, src, _ in dx.d['classes']}
rows = []
for c, info in dx.classes.items():
    if rx and not rx.search(info['src'] or ''):
        continue
    units = 0
    n = 0
    for mi, acc, code in dx.class_methods(c):
        co = dx.code(code)
        n += 1
        if co:
            units += len(co[3]) // 2
    rows.append((info['src'] or '', c, sup.get(c) or '-', units, n))
for src, c, s, units, n in sorted(rows):
    print(f'{src:40s} {c:45s} extends {s:40s} units={units:6d} methods={n}')
