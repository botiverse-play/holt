"""Read-only helper for reverse-engineering the Krafteers DEX (the DEX is data; it is never executed).

Wraps tools/re/dexdis.py (unmodified) and adds: float/double decoding of constants, a parameter-register
map, class field listing, and full-text search over the disassembly of every method.

Usage (run with `python3 -I` from the workspace root):
  kd.py DEX classes [regex]                 class, superclass, source file
  kd.py DEX src <source-file regex>         classes whose source file matches
  kd.py DEX methods <class> [regex]         methods of a class (code size, params)
  kd.py DEX fields <class> [regex]          fields of a class (type, static/instance)
  kd.py DEX dis <class> <method regex>      annotated disassembly of matching methods
  kd.py DEX grep <regex> [class regex]      every instruction line matching, with method + source file
  kd.py DEX xm <method regex>               call sites of matching methods
  kd.py DEX xf <field regex>                read/write sites of matching fields
  kd.py DEX xs <string regex>               sites that load a matching string
"""
import os
import re
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dexdis  # noqa: E402
import dexstr  # noqa: E402


def f32(u):
    return struct.unpack('<f', struct.pack('<I', u & 0xFFFFFFFF))[0]


def f64(u):
    return struct.unpack('<d', struct.pack('<Q', u & 0xFFFFFFFFFFFFFFFF))[0]


def annotate(text):
    """Add float/double readings to const instructions."""
    m = re.match(r'^(const(?:/high16)?|const-wide(?:/high16)?) (v\d+), #(-?\d+)$', text)
    if m:
        op, reg, val = m.group(1), m.group(2), int(m.group(3))
        # dexdis prints the literal of const/high16 and of const-wide/high16 already shifted left by 16, as a
        # 32-bit value. A const/high16 float is that value; a const-wide/high16 double is that value shifted
        # left by 32 more (the literal sits in the high half of the 64-bit constant).
        if op.startswith('const-wide'):
            extra = f'double {f64(val << 32 if op.endswith("high16") else val)!r}'
        else:
            extra = f'float {f32(val)!r}'
        return f'{text}   ; {extra}'
    return text


class Kd(dexdis.Dex):
    def class_fields(self, c):
        info = self.classes.get(c)
        if not info or not info['off']:
            return []
        data = self.data
        o = info['off']
        sizes = []
        for _ in range(4):
            n, o = dexstr.uleb128(data, o)
            sizes.append(n)
        out = []
        for k in range(2):
            idx = 0
            for _ in range(sizes[k]):
                diff, o = dexstr.uleb128(data, o)
                acc, o = dexstr.uleb128(data, o)
                idx += diff
                cls, typ, name = self.d['fields'][idx]
                out.append((name, typ, bool(acc & 0x8)))
        return out

    def all_methods(self):
        for c, info in self.classes.items():
            for mi, acc, code in self.class_methods(c):
                yield c, mi, acc, code

    def header(self, c, mi, acc, co):
        regs, ins, outs, insns = co
        name = self.method(mi)
        static = bool(acc & 0x8)
        p = f'  registers={regs} ins={ins} outs={outs} units={len(insns) // 2} access=0x{acc:04x}'
        if ins:
            first = regs - ins
            p += f'  params=v{first}..v{regs - 1}' + ('' if static else f' (this=v{regs - 1})')
        return f'=== {name}  (class {c}, source {self.classes[c]["src"]})\n{p}'


def cmd_dis(dx, key, rx):
    for c in dx.find_classes(key):
        for mi, acc, code in dx.class_methods(c):
            name = dx.method(mi)
            if not rx.search(name):
                continue
            co = dx.code(code)
            print('\n' + dx.header(c, mi, acc, co))
            for off, text in dx.disasm(co[3]):
                print(f'  {off:04x}: {annotate(text)}')


def cmd_grep(dx, rx, crx):
    for c, mi, acc, code in dx.all_methods():
        if crx is not None and not crx.search(c):
            continue
        co = dx.code(code)
        if not co:
            continue
        try:
            for off, text in dx.disasm(co[3]):
                t = annotate(text)
                if rx.search(t):
                    print(f'{dx.method(mi)}  [{dx.classes[c]["src"]}]  {off:04x}: {t[:220]}')
        except (struct.error, IndexError):
            pass


def main():
    path, cmd = sys.argv[1], sys.argv[2]
    dx = Kd(path)
    if cmd == 'classes':
        rx = re.compile(sys.argv[3], re.I) if len(sys.argv) > 3 else None
        for c, info in dx.classes.items():
            line = f'{c} extends {info["super"]}  [{info["src"]}]'
            if rx is None or rx.search(line):
                print(line)
    elif cmd == 'src':
        rx = re.compile(sys.argv[3], re.I)
        for c, info in dx.classes.items():
            if info['src'] and rx.search(info['src']):
                print(f'{c} extends {info["super"]}  [{info["src"]}]')
    elif cmd == 'methods':
        key = sys.argv[3]
        rx = re.compile(sys.argv[4]) if len(sys.argv) > 4 else None
        for c in dx.find_classes(key):
            for mi, acc, code in dx.class_methods(c):
                name = dx.method(mi)
                if rx is None or rx.search(name):
                    co = dx.code(code)
                    n = len(co[3]) // 2 if co else 0
                    print(f'{name}  regs={co[0] if co else 0} units={n} access=0x{acc:04x}')
    elif cmd == 'fields':
        key = sys.argv[3]
        rx = re.compile(sys.argv[4]) if len(sys.argv) > 4 else None
        for c in dx.find_classes(key):
            for name, typ, static in dx.class_fields(c):
                line = f'{c}->{name}: {typ}  {"static" if static else "instance"}'
                if rx is None or rx.search(line):
                    print(line)
    elif cmd == 'dis':
        cmd_dis(dx, sys.argv[3], re.compile(sys.argv[4]))
    elif cmd == 'grep':
        rx = re.compile(sys.argv[3])
        crx = re.compile(sys.argv[4]) if len(sys.argv) > 4 else None
        cmd_grep(dx, rx, crx)
    elif cmd in ('xm', 'xf', 'xs'):
        rx = re.compile(sys.argv[3])
        want = {'xm': ('invoke',), 'xf': ('iget', 'iput', 'sget', 'sput'), 'xs': ('const-string',)}[cmd]
        for c, mi, acc, code in dx.all_methods():
            co = dx.code(code)
            if not co:
                continue
            try:
                for off, text in dx.disasm(co[3]):
                    if text.startswith(want) and rx.search(text):
                        print(f'{dx.method(mi)}  [{dx.classes[c]["src"]}]  {off:04x}: {text[:200]}')
            except (struct.error, IndexError):
                pass
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main()
