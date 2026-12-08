"""Scratch: the original's sprite atlas (libGDX texture atlas) and translation strings as JSON. Names and geometry
only: no pixels are copied.

Usage: python3 -I atlas.py <DefaultSprites.atlas> <out.json> ; python3 -I atlas.py --strings <translation.properties> <out.json>
"""
import json
import sys


def atlas(path, out):
    regions, pages, page, cur = [], {}, None, None
    for raw in open(path, encoding='utf-8', errors='replace'):
        line = raw.strip()
        if not line:
            cur = None
            continue
        if line.endswith('.png') and ':' not in line:
            page = line
            pages[page] = {}
            cur = None
            continue
        if ':' not in line:
            cur = {'name': line, 'page': page}
            regions.append(cur)
            continue
        k, v = [x.strip() for x in line.split(':', 1)]
        vals = v.split(',')
        val = [int(x) for x in vals] if len(vals) > 1 and all(x.strip().lstrip('-').isdigit() for x in vals) else v
        if cur is None:  # size, format, filter, repeat: they belong to the page
            pages[page][k] = val
        else:
            cur[k] = val
    json.dump({'pages': pages, 'regions': regions}, open(out, 'w', encoding='utf-8'), indent=0)
    tops = {}
    for r in regions:
        tops[r['name'].split('/')[0]] = tops.get(r['name'].split('/')[0], 0) + 1
    print(f'{len(regions)} regions; pages:', {k: v.get('size') for k, v in pages.items()})
    print('top-level groups:', dict(sorted(tops.items(), key=lambda kv: -kv[1])[:30]))
    print('sample:', [r for r in regions if r['name'].startswith('Wolf')][:3])


def strings(path, out):
    d = {}
    for raw in open(path, encoding='utf-8', errors='replace'):
        line = raw.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('#') or '=' not in line:
            continue
        k, v = line.split('=', 1)
        d[k.strip()] = v
    json.dump(d, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(f'{len(d)} strings; sample:', list(d.items())[:6])


if sys.argv[1] == '--strings':
    strings(sys.argv[2], sys.argv[3])
else:
    atlas(sys.argv[1], sys.argv[2])
