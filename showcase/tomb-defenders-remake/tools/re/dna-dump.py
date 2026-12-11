"""Scratch: decode the original game's dna.dat (Krafteers: Tomb Defenders 4.0.3) into named JSON.

The binary layout follows `DnaSerializer.h` (the read method, in the game's own code); the names are the XML
attribute names its `DnaCompiler` uses for the fields; the enum tables are read from the enum classes in the DEX
(see tools/re/enums.py). The APK is untrusted data: it is only read, never executed.

Usage: python3 -I dna-dump.py <dna.dat> <out.json> [--summary]
"""
import json
import struct
import sys

GROUPS = {'PLAYER': 1, 'MEAT': 2, 'VEGETABLE': 4, 'WOOD': 8, 'ROCK': 16, 'WATER': 32, 'CARNIVORE': 64, 'HERBIVORE': 128,
          'FLESH': 256, 'METAL': 512, 'LEADER': 1024, 'HOME': 2048, 'STRUCTURE': 4096, 'ENEMY': 8192, 'FISH': 16384,
          'FOOD': 32768, 'POWER': 65536, 'PORTAL': 131072, 'TARGET': 262144, 'VEGETATION': 524288, 'TRAP': 1048576,
          'WAVE': 2097152, 'TEAM': 4194304, 'SPAWN': 8388608, 'BIRD': 16777216}
ACTIONS = {'craft': 1, 'pick': 2, 'switch': 4, 'view': 8, 'rotate': 16, 'consume': 32, 'label': 64, 'drag': 128,
           'apply': 256, 'link': 512, 'guard': 1024, 'enter': 2048, 'mount': 4096}
SURFACES = {'water': 1, 'land': 2, 'sand': 4, 'sea': 8, 'ground': 16, 'field': 32}
FLAGS = {'selectable': 1, 'snap': 2, 'savable': 4, 'carryLinked': 8}
GAME_STATES = {1: 'winning', 2: 'losing'}
VISIBILITY = {1: 'always'}
EQUIP = {-1: 'head', -2: 'torso', -3: 'legs', -4: 'hand', -5: 'feet'}
TARGETING = {0: 'closest', 1: 'best'}
PATHFIND = {0: 'closest', 1: 'smart'}


def bits(v, table):
    return [k for k, b in table.items() if v & b]


class Reader:
    def __init__(self, b, o=0):
        self.b, self.o = b, o

    def short(self):
        v = struct.unpack_from('>h', self.b, self.o)[0]
        self.o += 2
        return v

    def int(self):
        v = struct.unpack_from('>i', self.b, self.o)[0]
        self.o += 4
        return v

    def float(self):
        v = struct.unpack_from('>f', self.b, self.o)[0]
        self.o += 4
        return round(v, 6)

    def byte(self):
        v = struct.unpack_from('>b', self.b, self.o)[0]
        self.o += 1
        return v

    def boolean(self):
        v = self.b[self.o] != 0
        self.o += 1
        return v

    def string(self):
        n = self.short()
        if n == -1:
            return None
        if n == 0:
            return ''
        s = self.b[self.o:self.o + n].decode('utf-8', 'replace')
        self.o += n
        return s

    def shorts(self):
        n = self.short()
        if n < 0:
            raise ValueError(f'short[] of {n} at {self.o}')
        return [self.short() for _ in range(n)]

    def filter(self):
        return {'include': self.int(), 'exclude': self.int(), 'includeDnas': self.shorts(), 'excludeDnas': self.shorts()}


def read_dna(r):
    d = {'id': r.short(), 'name': r.string()}
    d['skus'] = r.int()
    d['flags'] = r.int()
    d['instantCraft'] = r.boolean()
    d['starve'] = r.boolean()
    d['gameState'] = r.byte()
    d['height'] = r.float()
    d['terrainLevel'] = r.byte()
    d['visibility'] = r.byte()
    d['maxHealth'] = r.float()
    d['maxStamina'] = r.float()
    d['actions'] = r.int()
    d['color'] = r.int()
    d['range'] = r.short()
    d['actionRange'] = r.float()
    d['targeting'] = r.byte()
    d['pathfindMode'] = r.byte()
    d['pathfindRange'] = r.short()
    d['rate'] = r.float()
    d['populationRatio'] = r.byte()
    d['surface'] = r.int()
    d['mobility'] = r.int()
    d['fly'] = r.short()
    d['bounds'] = r.byte()
    d['density'] = r.byte()
    d['speed'] = r.byte()
    d['group'] = r.int()   # Lo7/e;->M:I: what the thing counts as (what can target it)
    d['modify'] = r.int()  # Lo7/e;->N:I: what it acts on
    for k in ('modifyHealth', 'modifyStamina', 'modifyInfection', 'modifyTemperature', 'modifyRange'):
        d[k] = r.short()
    d['modifyBack'] = r.boolean()
    d['modifyExplode'] = r.boolean()
    d['modifyCounter'] = r.byte()
    d['counterMode'] = r.byte()
    d['countdown'] = r.byte()
    for k in ('resistDamage', 'resistHeat', 'resistCold', 'resistInfection', 'healHealth', 'healStamina', 'healInfection'):
        d[k] = r.float()
    for k in ('chase', 'evade', 'follow', 'consume'):
        d[k] = r.filter()
    for k in ('switch', 'morphConsumerTo', 'splash', 'stack'):
        d[k] = r.short()
    present = r.int()
    d['present'] = present
    if present & 128:
        d['container'] = {'size': r.byte(), 'dnas': r.shorts(), 'stash': r.boolean()}
    if present & 1:
        d['interval'] = {'b': r.short(), 'c': r.short(), 'dnas': r.shorts()}
    if present & 512:
        d['respawn'] = r.shorts()
    if present & 2:
        d['morph'] = {'delay': r.short(), 'dnas': r.shorts(), 'always': r.boolean()}
    if present & 4:
        d['split'] = {'chance': r.float(), 'dnas': r.shorts(), 'dropItemsChance': r.byte()}
    if present & 8:
        d['generate'] = {'interval': r.short(), 'dnas': r.shorts()}
    if present & 16:
        d['light'] = [r.float() for _ in range(4)]
    if present & 32:
        d['activeHours'] = [r.byte(), r.byte()]
    if present & 64:
        d['extract'] = {'from': r.short(), 'dnas': r.shorts(), 'chance': r.byte()}
    if present & 256:
        d['cast'] = {'dnas': r.shorts(), 'c': r.boolean(), 'b': r.float(), 'd': r.float()}
    if present & 1024:
        d['deploy'] = {'multiplier': r.float(), 'minLevel': r.byte(), 'maxLevel': r.byte(), 'interval': r.byte(),
                       'triggers': r.shorts(), 'dnas': r.shorts()}
    if present & 2048:
        d['editor'] = r.string()
    if present & 4096:
        d['sensor'] = {'a': r.float(), 'c': r.float(), 'd': r.byte(), 'b': r.short(), 'activePeriod': [r.byte(), r.byte()],
                       'filter': r.filter()}
    d['recipePriority'] = r.short()
    d['recipe'] = [r.shorts() for _ in range(r.byte())]
    d['drop'] = [{'chance': r.float(), 'd': r.float(), 'dna': r.short(), 'always': r.boolean()} for _ in range(r.byte())]
    d['equip'] = r.int()
    d['waveSpawner'] = r.boolean()
    d['level'] = r.byte()
    d['expire'] = r.byte()
    d['createWith'] = r.shorts()
    d['forwardTime'] = r.short()
    d['temperature'] = r.float()
    d['humidity'] = r.float()
    d['sprite'] = {'name': r.string(), 'scale': r.float(), 'offsetX': r.float(), 'offsetY': r.float(), 'offsetZ': r.float(),
                   'frameRate': r.float(), 'layer': r.int()}
    d['fx'] = [r.string() for _ in range(r.byte())]
    return d


def read_file(path, header=8):
    b = open(path, 'rb').read()
    r = Reader(b, header)
    out = []
    while r.o < len(b) - 1:
        start = r.o
        try:
            d = read_dna(r)
        except (struct.error, ValueError, IndexError) as e:
            raise ValueError(f'record {len(out)} at {start}: {e} (o={r.o})')
        d['_at'] = start
        out.append(d)
    return out, r.o, len(b)


BY_ID = {}  # dna id -> name, filled in by main(): ids are sparse, so a reference is an id, not a position


def name_of(records, i):
    return BY_ID.get(i, f'#{i}')


def named(records, ids):
    return [name_of(records, i) for i in ids]


def filt(records, f):
    out = {}
    if f['include']:
        out['include'] = bits(f['include'], GROUPS)
    if f['exclude']:
        out['exclude'] = bits(f['exclude'], GROUPS)
    if f['includeDnas']:
        out['includeDnas'] = named(records, f['includeDnas'])
    if f['excludeDnas']:
        out['excludeDnas'] = named(records, f['excludeDnas'])
    return out


def present(d, records):
    """The record with empty and default fields dropped, enums and dna ids turned into names."""
    o = {'id': d['id'], 'name': d['name']}
    if d['skus']:
        o['skus'] = bits(d['skus'], {'premium': 1})
    if d['flags']:
        o['flags'] = bits(d['flags'], FLAGS)
    for k in ('instantCraft', 'starve', 'modifyBack', 'modifyExplode', 'waveSpawner'):
        if d[k]:
            o[k] = True
    if d['gameState']:
        o['gameState'] = GAME_STATES.get(d['gameState'], d['gameState'])
    if d['visibility']:
        o['visibility'] = VISIBILITY.get(d['visibility'], d['visibility'])
    for k in ('terrainLevel', 'fly', 'bounds', 'density', 'speed', 'populationRatio', 'modifyCounter', 'counterMode', 'countdown',
              'level', 'expire', 'forwardTime', 'stack'):
        if d[k]:
            o[k] = d[k]
    for k in ('height', 'maxHealth', 'maxStamina', 'actionRange', 'rate', 'temperature', 'humidity',
              'modifyHealth', 'modifyStamina', 'modifyInfection', 'modifyTemperature', 'modifyRange', 'resistDamage',
              'resistHeat', 'resistCold', 'resistInfection', 'healHealth', 'healStamina', 'healInfection'):
        if d[k]:
            o[k] = d[k]
    if d['recipePriority'] != 32767:
        o['recipePriority'] = d['recipePriority']
    if d['range']:
        o['range'] = d['range']
    if d['pathfindRange']:
        o['pathfindRange'] = d['pathfindRange']
    if d['actions']:
        o['actions'] = bits(d['actions'], ACTIONS)
    if d['color']:
        # the file holds it as A B G R (DnaUtils.a, Lk7/b; 0x0002-0x000d: red is the lowest byte); the sheet writes #aarrggbb
        c = d['color'] & 0xFFFFFFFF
        o['color'] = '#%08x' % (c & 0xFF00FF00 | (c & 0xFF) << 16 | (c >> 16) & 0xFF)
    if d['targeting']:
        o['targeting'] = TARGETING.get(d['targeting'], d['targeting'])
    if d['pathfindMode']:
        o['pathfindMode'] = PATHFIND.get(d['pathfindMode'], d['pathfindMode'])
    if d['surface']:
        o['surface'] = bits(d['surface'], SURFACES)
    if d['mobility']:
        o['mobility'] = bits(d['mobility'], SURFACES)
    if d['group']:
        o['group'] = bits(d['group'], GROUPS)
    if d['modify']:
        o['modify'] = bits(d['modify'], GROUPS)
    for k in ('chase', 'evade', 'follow', 'consume'):
        f = filt(records, d[k])
        if f:
            o[k] = f
    for k in ('switch', 'morphConsumerTo', 'splash'):
        if d[k] > 0:
            o[k] = d[k]  # a short: a dna id (see the note in dna-schema.md)
    if 'container' in d:
        o['container'] = {'size': d['container']['size'], 'dnas': named(records, d['container']['dnas']),
                          'stash': d['container']['stash']}
    if 'interval' in d:
        o['interval'] = {'b': d['interval']['b'], 'c': d['interval']['c'], 'dnas': named(records, d['interval']['dnas'])}
    if 'respawn' in d:
        o['respawn'] = named(records, d['respawn'])
    if 'morph' in d:
        o['morph'] = {'delay': d['morph']['delay'], 'dnas': named(records, d['morph']['dnas']), 'always': d['morph']['always']}
    if 'split' in d:
        # b is the radius the pieces scatter over, a is flat [count, dnaId, ...] (Entity.f1), c the chance that what
        # the entity carried is lost rather than dropped
        flat = d['split']['dnas']
        o['split'] = {'radius': d['split']['chance'],
                      'pieces': [{'count': flat[i], 'dna': name_of(records, flat[i + 1])} for i in range(0, len(flat) - 1, 2)],
                      'dropItemsChance': d['split']['dropItemsChance']}
    if 'generate' in d:
        o['generate'] = {'interval': d['generate']['interval'], 'dnas': named(records, d['generate']['dnas'])}
    if 'light' in d:
        o['light'] = {'radius': d['light'][0], 'r': d['light'][1], 'g': d['light'][2], 'b': d['light'][3]}
    if 'activeHours' in d:
        o['activeHours'] = {'start': d['activeHours'][0], 'end': d['activeHours'][1]}
    if 'extract' in d:
        o['extract'] = {'from': d['extract']['from'], 'dnas': named(records, d['extract']['dnas']), 'chance': d['extract']['chance']}
    if 'cast' in d:
        o['cast'] = {'dnas': named(records, d['cast']['dnas']), 'c': d['cast']['c'], 'b': d['cast']['b'], 'd': d['cast']['d']}
    if 'deploy' in d:
        o['deploy'] = {'multiplier': d['deploy']['multiplier'], 'minLevel': d['deploy']['minLevel'], 'maxLevel': d['deploy']['maxLevel'],
                       'interval': d['deploy']['interval'], 'triggers': named(records, d['deploy']['triggers']),
                       'dnas': named(records, d['deploy']['dnas'])}
    if 'editor' in d:
        o['editor'] = d['editor']
    if 'sensor' in d:
        s = d['sensor']
        o['sensor'] = {'a': s['a'], 'c': s['c'], 'd': s['d'], 'b': s['b'], 'activePeriod': s['activePeriod'], 'filter': filt(records, s['filter'])}
    if d['recipe']:
        o['recipe'] = [[{'count': flat[i], 'dna': name_of(records, flat[i + 1])} for i in range(0, len(flat) - 1, 2)] for flat in d['recipe']]
    if d['drop']:
        # chance is a percentage (Entity.f1 rolls 0..100); d the radius it scatters over; always: placed whatever the ground
        o['drop'] = [{'dna': name_of(records, x['dna']), 'chance': x['chance'], 'radius': x['d'], 'always': x['always']} for x in d['drop']]
    if d['equip']:
        o['equip'] = EQUIP.get(d['equip'], d['equip'])
    if d['createWith']:
        o['createWith'] = named(records, d['createWith'])
    if d['sprite']['name']:
        o['sprite'] = d['sprite']
    if d['fx']:
        o['fx'] = d['fx']
    return o


def main():
    path, out = sys.argv[1], sys.argv[2]
    records, end, size = read_file(path)
    if end != size:
        raise SystemExit(f'read to {end} of {size}')
    if len({d['id'] for d in records}) != len(records):
        raise SystemExit('dna ids are not unique')
    BY_ID.update({d['id']: d['name'] for d in records})
    named_records = [present(d, records) for d in records]
    json.dump(named_records, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if '--summary' in sys.argv:
        print(f'{len(records)} records -> {out}')
        keys = {}
        for d in records:
            for k, v in d.items():
                if v not in (0, 0.0, False, '', [], None):
                    keys[k] = keys.get(k, 0) + 1
        print('fields in use:', ', '.join(f'{k}:{n}' for k, n in sorted(keys.items(), key=lambda kv: -kv[1])))
        print('recipes:', sum(1 for d in records if d['recipe']), 'drops:', sum(1 for d in records if d['drop']),
              'starving:', sum(1 for d in records if d['starve']), 'equip:', sum(1 for d in records if d['equip']),
              'generate:', sum(1 for d in records if 'generate' in d), 'deploy:', sum(1 for d in records if 'deploy' in d),
              'container:', sum(1 for d in records if 'container' in d), 'sensor:', sum(1 for d in records if 'sensor' in d),
              'waveSpawner:', sum(1 for d in records if d['waveSpawner']))


if __name__ == '__main__':
    main()
