"""Scratch: pull the original game's name -> value tables out of its enum classes (the DEX is data, never run).

Each enum class has a method that turns a name (or a space-separated list of names) into an int. This reads the
disassembly of such a method and prints the pairs it finds: `const-string "name"` followed by the constant that is
or-ed in, returned, or stored.

Usage: python3 -I enums.py <file.dex> <Lclass;> [<Lclass;> ...]
"""
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STR = re.compile(r'const-string(?:/jumbo)? v\d+, "([^"]*)"')
VAL = re.compile(r'(or-int/lit(?:8|16) v\d+, v\d+, #(-?\d+)|const(?:/4|/16|/high16)? v\d+, #(-?\d+)|shl-int/lit8 v\d+, v\d+, #(-?\d+))')


def pairs(dex, cls):
    out = subprocess.run([sys.executable, '-I', f'{HERE}/kd.py', dex, 'dis', cls, '.'], capture_output=True, text=True).stdout
    res = []
    for block in out.split('=== ')[1:]:
        head = block.split('\n', 1)[0]
        lines = block.split('\n')[1:]
        for i, line in enumerate(lines):
            m = STR.search(line)
            if not m or not m.group(1):
                continue
            for nxt in lines[i + 1:i + 9]:
                if STR.search(nxt):
                    break
                v = VAL.search(nxt)
                if v:
                    n = int(next(g for g in v.groups()[1:] if g is not None))
                    if 'shl-int' in v.group(1):
                        n = 1 << n
                    res.append((m.group(1), n))
                    break
        if res:
            print(f'## {head}')
            print('  ' + ', '.join(f'{k}={v}' for k, v in res))
            res = []


for c in sys.argv[2:]:
    pairs(sys.argv[1], c)
