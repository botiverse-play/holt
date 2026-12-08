"""Check the numbers in a behaviour spec against the constants of the methods the spec cites.

Every number on a spec line must be a constant (int, float or double, or an instruction literal) of one of the
methods that line cites (`Lclass;->name(sig)`, or `->name(sig)` right after one). A number that is not is printed:
it is either derived in the code (0.05 = 0.5 * 0.1), read from data, prose, or wrong.

Usage (the DEX is data, it is only read):
  python3 -I const-audit.py <classes.dex> <spec.md>            numbers on lines that cite a method which no cited method has
  python3 -I const-audit.py <classes.dex> <spec.md> --near     also the lines that cite nothing, against the nearest
                                                               lines above and below that do
  python3 -I const-audit.py <classes.dex> --dump 'Lclass;->name(sig)'   every constant of one method
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kd  # noqa: E402

METHOD = re.compile(r'(?:L([A-Za-z0-9/$]+);)?->([A-Za-z0-9_$<>]+)\(([^)]*)\)([A-Za-z0-9_$/;\[]*)')
HEX = re.compile(r'0x[0-9a-fA-F]+')
NUMBER = re.compile(r'(?<![\w.])(\d+\.\d+|\d+)(?![\w.])')
CONST = re.compile(r'^(const(?:/4|/16|/high16)?|const-wide(?:/16|/32|/high16)?) v\d+, #(-?\d+)$')
LIT = re.compile(r'^[a-z-]+/lit(?:8|16) v\d+(?:, v\d+)?, #(-?\d+)$')   # rem-int/lit16 v0, v0, #1440


def value(op, raw):
    """The constant an instruction loads: an int, a float or a double."""
    if op == 'const-wide/high16':
        return kd.f64(raw << 32)      # dexdis prints the literal already shifted left by 16
    if op == 'const-wide':
        return raw                     # a 64-bit integer
    if op.startswith('const-wide'):
        return raw                     # const-wide/16 and /32: a sign-extended integer
    if op in ('const', 'const/high16'):
        return kd.f32(raw)
    return raw                         # const/4, const/16


def main():
    dx = kd.Kd(sys.argv[1])
    if sys.argv[2] == '--dump':
        for key in sys.argv[3:]:
            key = key.replace(' ', '')
            for c, mi, acc, code in dx.all_methods():
                if dx.method(mi).replace(' ', '') == key:
                    print(f'=== {key}  [{dx.classes[c]["src"]}]')
                    for off, v in constants(dx, code):
                        print(f'  0x{off:04x}: {v!r}')
                    break
            else:
                print(f'=== {key}: no such method')
        return

    methods = {}
    for c, mi, acc, code in dx.all_methods():
        methods[dx.method(mi).replace(' ', '')] = code

    misses = unknown = 0
    last_class = None
    near = '--near' in sys.argv
    spec = next(a for a in sys.argv[2:] if not a.startswith('--'))
    lines = open(spec, encoding='utf-8').read().split('\n')
    own = []                      # the methods each line cites itself
    for line in lines:
        cited = []
        for m in METHOD.finditer(line):
            cls = m.group(1) or last_class
            if not cls:
                continue
            last_class = cls
            cited.append(f'L{cls};->{m.group(2)}({m.group(3).replace(" ", "")}){m.group(4)}')
        own.append(cited)
    for i, line in enumerate(lines):
        cited = own[i]
        # With --near, a line that cites nothing (the sentence goes on from the line before, or the citation is
        # on the next line) is checked against the nearest lines above and below that cite something.
        inherited = False
        if not cited:
            if not near:
                continue
            above = next((own[j] for j in range(i - 1, -1, -1) if own[j]), [])
            below = next((own[j] for j in range(i + 1, len(lines)) if own[j]), [])
            cited, inherited = above + below, True
            if not cited:
                continue
        have = []
        for key in cited:
            if key not in methods:
                unknown += 1
                print(f'{i + 1}: cites {key}, which is not a method of the package')
                continue
            have += [v for _, v in constants(dx, methods[key])]
        text = METHOD.sub(' ', HEX.sub(' ', line))
        for m in NUMBER.finditer(text):
            num = float(m.group(1))
            if not any(abs(v - num) <= 1e-6 * max(1.0, abs(num)) for v in have):
                misses += 1
                print(f'{i + 1}: {m.group(1)} is not a constant of {" ".join(cited)}{" (cited near)" if inherited else ""}\n      {line.strip()[:230]}')
    print(f'\n{misses} number(s) not found, {unknown} method(s) not found')


def constants(dx, code):
    co = dx.code(code)
    out = []
    if not co:
        return out
    for off, text in dx.disasm(co[3]):
        m = CONST.match(text)
        if m:
            out.append((off, value(m.group(1), int(m.group(2)))))
            continue
        m = LIT.match(text)
        if m:
            out.append((off, int(m.group(1))))
    return out


if __name__ == '__main__':
    main()
