"""Scratch (not in the repo): a small Dalvik disassembler, to read the original game's code (the DEX is data, never run).

Usage (run with `python3 -I`):
  python3 -I dexdis.py <file.dex> methods <source-file.java | Lclass;> [regex]     # list the methods of a class
  python3 -I dexdis.py <file.dex> dis <source-file.java | Lclass;> <method regex>   # print the code of matching methods
  python3 -I dexdis.py <file.dex> uses-string <regex>                               # methods that load a matching string
  python3 -I dexdis.py <file.dex> uses-method <Lclass;->name regex>                 # methods that call matching methods
"""
import re
import struct
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import dexstr  # noqa: E402

# opcode -> (mnemonic, format, kind)   kind: s=string, t=type, f=field, m=method, p=proto, h=method handle
OPS = {
    0x00: ('nop', '10x', None), 0x01: ('move', '12x', None), 0x02: ('move/from16', '22x', None), 0x03: ('move/16', '32x', None),
    0x04: ('move-wide', '12x', None), 0x05: ('move-wide/from16', '22x', None), 0x06: ('move-wide/16', '32x', None),
    0x07: ('move-object', '12x', None), 0x08: ('move-object/from16', '22x', None), 0x09: ('move-object/16', '32x', None),
    0x0A: ('move-result', '11x', None), 0x0B: ('move-result-wide', '11x', None), 0x0C: ('move-result-object', '11x', None),
    0x0D: ('move-exception', '11x', None), 0x0E: ('return-void', '10x', None), 0x0F: ('return', '11x', None),
    0x10: ('return-wide', '11x', None), 0x11: ('return-object', '11x', None), 0x12: ('const/4', '11n', None),
    0x13: ('const/16', '21s', None), 0x14: ('const', '31i', None), 0x15: ('const/high16', '21h', None),
    0x16: ('const-wide/16', '21s', None), 0x17: ('const-wide/32', '31i', None), 0x18: ('const-wide', '51l', None),
    0x19: ('const-wide/high16', '21h', None), 0x1A: ('const-string', '21c', 's'), 0x1B: ('const-string/jumbo', '31c', 's'),
    0x1C: ('const-class', '21c', 't'), 0x1D: ('monitor-enter', '11x', None), 0x1E: ('monitor-exit', '11x', None),
    0x1F: ('check-cast', '21c', 't'), 0x20: ('instance-of', '22c', 't'), 0x21: ('array-length', '12x', None),
    0x22: ('new-instance', '21c', 't'), 0x23: ('new-array', '22c', 't'), 0x24: ('filled-new-array', '35c', 't'),
    0x25: ('filled-new-array/range', '3rc', 't'), 0x26: ('fill-array-data', '31t', None), 0x27: ('throw', '11x', None),
    0x28: ('goto', '10t', None), 0x29: ('goto/16', '20t', None), 0x2A: ('goto/32', '30t', None),
    0x2B: ('packed-switch', '31t', None), 0x2C: ('sparse-switch', '31t', None),
    0x2D: ('cmpl-float', '23x', None), 0x2E: ('cmpg-float', '23x', None), 0x2F: ('cmpl-double', '23x', None),
    0x30: ('cmpg-double', '23x', None), 0x31: ('cmp-long', '23x', None),
    0x32: ('if-eq', '22t', None), 0x33: ('if-ne', '22t', None), 0x34: ('if-lt', '22t', None), 0x35: ('if-ge', '22t', None),
    0x36: ('if-gt', '22t', None), 0x37: ('if-le', '22t', None), 0x38: ('if-eqz', '21t', None), 0x39: ('if-nez', '21t', None),
    0x3A: ('if-ltz', '21t', None), 0x3B: ('if-gez', '21t', None), 0x3C: ('if-gtz', '21t', None), 0x3D: ('if-lez', '21t', None),
    0x44: ('aget', '23x', None), 0x45: ('aget-wide', '23x', None), 0x46: ('aget-object', '23x', None), 0x47: ('aget-boolean', '23x', None),
    0x48: ('aget-byte', '23x', None), 0x49: ('aget-char', '23x', None), 0x4A: ('aget-short', '23x', None),
    0x4B: ('aput', '23x', None), 0x4C: ('aput-wide', '23x', None), 0x4D: ('aput-object', '23x', None), 0x4E: ('aput-boolean', '23x', None),
    0x4F: ('aput-byte', '23x', None), 0x50: ('aput-char', '23x', None), 0x51: ('aput-short', '23x', None),
    0x52: ('iget', '22c', 'f'), 0x53: ('iget-wide', '22c', 'f'), 0x54: ('iget-object', '22c', 'f'), 0x55: ('iget-boolean', '22c', 'f'),
    0x56: ('iget-byte', '22c', 'f'), 0x57: ('iget-char', '22c', 'f'), 0x58: ('iget-short', '22c', 'f'),
    0x59: ('iput', '22c', 'f'), 0x5A: ('iput-wide', '22c', 'f'), 0x5B: ('iput-object', '22c', 'f'), 0x5C: ('iput-boolean', '22c', 'f'),
    0x5D: ('iput-byte', '22c', 'f'), 0x5E: ('iput-char', '22c', 'f'), 0x5F: ('iput-short', '22c', 'f'),
    0x60: ('sget', '21c', 'f'), 0x61: ('sget-wide', '21c', 'f'), 0x62: ('sget-object', '21c', 'f'), 0x63: ('sget-boolean', '21c', 'f'),
    0x64: ('sget-byte', '21c', 'f'), 0x65: ('sget-char', '21c', 'f'), 0x66: ('sget-short', '21c', 'f'),
    0x67: ('sput', '21c', 'f'), 0x68: ('sput-wide', '21c', 'f'), 0x69: ('sput-object', '21c', 'f'), 0x6A: ('sput-boolean', '21c', 'f'),
    0x6B: ('sput-byte', '21c', 'f'), 0x6C: ('sput-char', '21c', 'f'), 0x6D: ('sput-short', '21c', 'f'),
    0x6E: ('invoke-virtual', '35c', 'm'), 0x6F: ('invoke-super', '35c', 'm'), 0x70: ('invoke-direct', '35c', 'm'),
    0x71: ('invoke-static', '35c', 'm'), 0x72: ('invoke-interface', '35c', 'm'),
    0x74: ('invoke-virtual/range', '3rc', 'm'), 0x75: ('invoke-super/range', '3rc', 'm'), 0x76: ('invoke-direct/range', '3rc', 'm'),
    0x77: ('invoke-static/range', '3rc', 'm'), 0x78: ('invoke-interface/range', '3rc', 'm'),
    0x7B: ('neg-int', '12x', None), 0x7C: ('not-int', '12x', None), 0x7D: ('neg-long', '12x', None), 0x7E: ('not-long', '12x', None),
    0x7F: ('neg-float', '12x', None), 0x80: ('neg-double', '12x', None), 0x81: ('int-to-long', '12x', None), 0x82: ('int-to-float', '12x', None),
    0x83: ('int-to-double', '12x', None), 0x84: ('long-to-int', '12x', None), 0x85: ('long-to-float', '12x', None), 0x86: ('long-to-double', '12x', None),
    0x87: ('float-to-int', '12x', None), 0x88: ('float-to-long', '12x', None), 0x89: ('float-to-double', '12x', None),
    0x8A: ('double-to-int', '12x', None), 0x8B: ('double-to-long', '12x', None), 0x8C: ('double-to-float', '12x', None),
    0x8D: ('int-to-byte', '12x', None), 0x8E: ('int-to-char', '12x', None), 0x8F: ('int-to-short', '12x', None),
    0xFA: ('invoke-polymorphic', '45cc', 'm'), 0xFB: ('invoke-polymorphic/range', '4rcc', 'm'),
    0xFC: ('invoke-custom', '35c', None), 0xFD: ('invoke-custom/range', '3rc', None),
    0xFE: ('const-method-handle', '21c', None), 0xFF: ('const-method-type', '21c', None),
}
for _o in range(0x90, 0xB0):
    _n = ['add-int', 'sub-int', 'mul-int', 'div-int', 'rem-int', 'and-int', 'or-int', 'xor-int', 'shl-int', 'shr-int', 'ushr-int',
          'add-long', 'sub-long', 'mul-long', 'div-long', 'rem-long', 'and-long', 'or-long', 'xor-long', 'shl-long', 'shr-long', 'ushr-long',
          'add-float', 'sub-float', 'mul-float', 'div-float', 'rem-float', 'add-double', 'sub-double', 'mul-double', 'div-double', 'rem-double'][_o - 0x90]
    OPS[_o] = (_n, '23x', None)
for _o in range(0xB0, 0xD0):
    OPS[_o] = (OPS[_o - 0x20][0] + '/2addr', '12x', None)
for _o in range(0xD0, 0xD8):
    OPS[_o] = (['add-int', 'rsub-int', 'mul-int', 'div-int', 'rem-int', 'and-int', 'or-int', 'xor-int'][_o - 0xD0] + '/lit16', '22s', None)
for _o in range(0xD8, 0xE3):
    OPS[_o] = (['add-int', 'rsub-int', 'mul-int', 'div-int', 'rem-int', 'and-int', 'or-int', 'xor-int', 'shl-int', 'shr-int', 'ushr-int'][_o - 0xD8] + '/lit8', '22b', None)

UNITS = {'10x': 1, '12x': 1, '11n': 1, '11x': 1, '10t': 1, '20t': 2, '22x': 2, '21t': 2, '21s': 2, '21h': 2, '21c': 2, '23x': 2,
         '22b': 2, '22t': 2, '22s': 2, '22c': 2, '30t': 3, '32x': 3, '31i': 3, '31t': 3, '31c': 3, '35c': 3, '3rc': 3, '45cc': 4, '4rcc': 4, '51l': 5}


def s8(v):
    return v - 256 if v > 127 else v


def s16(v):
    return v - 65536 if v > 32767 else v


def s32(v):
    return v - (1 << 32) if v >= (1 << 31) else v


class Dex:
    def __init__(self, path):
        self.d = dexstr.load(path)
        self.data = self.d['data']
        self.classes = {}
        for c, sup, src, off in self.d['classes']:
            self.classes[c] = {'super': sup, 'src': src, 'off': off, 'methods': [], 'fields': []}

    def proto(self, i):
        ret, params = self.d['methods'][i][2]
        return f'({", ".join(params)}){ret}'

    def method(self, i):
        c, n, _ = self.d['methods'][i]
        return f'{c}->{n}{self.proto(i)}'

    def field(self, i):
        c, t, n = self.d['fields'][i]
        return f'{c}->{n}:{t}'

    def class_methods(self, c):
        """[(method_idx, access, code_off)] of a class, direct methods first."""
        info = self.classes.get(c)
        if not info or not info['off']:
            return []
        data = self.data
        o = info['off']
        out = []
        # On disk the four sizes come first (static fields, instance fields, direct methods, virtual methods), then
        # the four lists in that order — each method list's first index is relative to 0, the rest to the one before.
        sizes = []
        for _ in range(4):
            n, o = dexstr.uleb128(data, o)
            sizes.append(n)
        for n in sizes[:2]:
            for _ in range(n):
                _, o = dexstr.uleb128(data, o)
                _, o = dexstr.uleb128(data, o)
        for n in sizes[2:]:
            idx = 0
            for _ in range(n):
                diff, o = dexstr.uleb128(data, o)
                acc, o = dexstr.uleb128(data, o)
                code, o = dexstr.uleb128(data, o)
                idx += diff
                out.append((idx, acc, code))
        return out

    def code(self, code_off):
        """(registers, ins, outs, insns bytes) of a code_item."""
        if not code_off:
            return None
        regs, ins, outs, tries = struct.unpack_from('<4H', self.data, code_off)
        size = struct.unpack_from('<I', self.data, code_off + 12)[0]
        return regs, ins, outs, self.data[code_off + 16: code_off + 16 + 2 * size]

    def disasm(self, insns):
        """Yield (offset, text) for every instruction."""
        d = self.d
        n = len(insns) // 2
        i = 0
        while i < n:
            u = struct.unpack_from('<H', insns, 2 * i)[0]
            op = u & 0xFF
            if op == 0 and (u >> 8) != 0:  # a payload table
                kind = u >> 8
                if kind == 1:
                    size = struct.unpack_from('<H', insns, 2 * i + 2)[0]
                    units = 4 + size * 2  # ident, size, first key (2 units), targets (2 units each)
                    yield i, f'packed-switch-payload  size={size}'
                elif kind == 2:
                    size = struct.unpack_from('<H', insns, 2 * i + 2)[0]
                    units = 2 + size * 4
                    yield i, f'sparse-switch-payload  size={size}'
                else:
                    width, size = struct.unpack_from('<HH', insns, 2 * i + 2)
                    units = 2 + (width * size + 1) // 2
                    yield i, f'fill-array-data-payload  {size} x {width}'
                i += units
                continue
            spec = OPS.get(op)
            if spec is None:
                yield i, f'.unknown 0x{op:02x}'
                i += 1
                continue
            name, fmt, kind = spec
            units = UNITS[fmt]
            w = [struct.unpack_from('<H', insns, 2 * (i + k))[0] for k in range(units)]
            b1 = w[0] >> 8
            a = b1 & 0xF
            b = b1 >> 4
            idx = w[1] if units > 1 else 0
            ref = ''
            if kind == 's':
                ref = f'"{d["strings"][idx]}"'
            elif kind == 't':
                ref = d['types'][idx]
            elif kind == 'f':
                ref = self.field(idx)
            elif kind == 'm':
                ref = self.method(idx)
            if fmt == '10x':
                t = name
            elif fmt == '12x':
                t = f'{name} v{a}, v{b}'
            elif fmt == '11n':
                t = f'{name} v{a}, #{s8(b << 4) >> 4}'
            elif fmt == '11x':
                t = f'{name} v{b1}'
            elif fmt == '10t':
                t = f'{name} {i + s8(b1):04x}'
            elif fmt == '20t':
                t = f'{name} {i + s16(idx):04x}'
            elif fmt == '22x':
                t = f'{name} v{b1}, v{idx}'
            elif fmt == '21t':
                t = f'{name} v{b1}, {i + s16(idx):04x}'
            elif fmt == '21s':
                t = f'{name} v{b1}, #{s16(idx)}'
            elif fmt == '21h':
                t = f'{name} v{b1}, #{idx << 16}'
            elif fmt == '21c':
                t = f'{name} v{b1}, {ref}'
            elif fmt == '23x':
                t = f'{name} v{b1}, v{idx & 0xFF}, v{idx >> 8}'
            elif fmt == '22b':
                t = f'{name} v{b1}, v{idx & 0xFF}, #{s8(idx >> 8)}'
            elif fmt == '22t':
                t = f'{name} v{a}, v{b}, {i + s16(idx):04x}'
            elif fmt == '22s':
                t = f'{name} v{a}, v{b}, #{s16(idx)}'
            elif fmt == '22c':
                t = f'{name} v{a}, v{b}, {ref}'
            elif fmt == '30t':
                t = f'{name} {i + s32(w[1] | (w[2] << 16)):04x}'
            elif fmt == '32x':
                t = f'{name} v{idx}, v{w[2]}'
            elif fmt == '31i':
                t = f'{name} v{b1}, #{s32(w[1] | (w[2] << 16))}'
            elif fmt == '31t':
                t = f'{name} v{b1}, {i + s32(w[1] | (w[2] << 16)):04x}'
            elif fmt == '31c':
                t = f'{name} v{b1}, "{d["strings"][w[1] | (w[2] << 16)]}"'
            elif fmt == '35c':
                cnt = b
                regs = [w[2] & 0xF, (w[2] >> 4) & 0xF, (w[2] >> 8) & 0xF, (w[2] >> 12) & 0xF, a][:cnt]
                t = f'{name} {{{", ".join("v" + str(r) for r in regs)}}}, {ref}'
            elif fmt == '3rc':
                cnt = b1
                t = f'{name} {{v{idx} .. v{idx + cnt - 1}}}, {ref}'
            elif fmt == '45cc':
                cnt = b
                regs = [w[2] & 0xF, (w[2] >> 4) & 0xF, (w[2] >> 8) & 0xF, (w[2] >> 12) & 0xF, a][:cnt]
                t = f'{name} {{{", ".join("v" + str(r) for r in regs)}}}, {ref}, proto@{w[3]}'
            elif fmt == '4rcc':
                t = f'{name} {{v{idx} .. v{idx + b1 - 1}}}, {ref}, proto@{w[3]}'
            elif fmt == '51l':
                t = f'{name} v{b1}, #{s32(w[1] | (w[2] << 16)) | (s32(w[3] | (w[4] << 16)) << 32)}'
            else:
                t = name
            yield i, t
            i += units

    def find_classes(self, key):
        if key.startswith('L'):
            return [key] if key in self.classes else []
        return [c for c, info in self.classes.items() if info['src'] == key]


def main():
    cmd = sys.argv[2]
    dx = Dex(sys.argv[1])
    if cmd == 'methods':
        key, rx = sys.argv[3], (re.compile(sys.argv[4]) if len(sys.argv) > 4 else None)
        for c in dx.find_classes(key):
            for mi, acc, code in dx.class_methods(c):
                name = dx.method(mi)
                if rx is None or rx.search(name):
                    print(f'{name}  regs={dx.code(code)[0] if code else 0} {"native" if not code else ""}')
    elif cmd == 'dis':
        key, rx = sys.argv[3], re.compile(sys.argv[4])
        for c in dx.find_classes(key):
            for mi, acc, code in dx.class_methods(c):
                name = dx.method(mi)
                if not rx.search(name):
                    continue
                print(f'\n=== {name}  (class {c}, source {dx.classes[c]["src"]})')
                co = dx.code(code)
                if not co:
                    print('  <no code>')
                    continue
                regs, ins, outs, insns = co
                print(f'  registers={regs} ins={ins} outs={outs} units={len(insns) // 2}')
                for off, text in dx.disasm(insns):
                    print(f'  {off:04x}: {text}')
    elif cmd in ('uses-string', 'uses-method', 'uses-field'):
        rx = re.compile(sys.argv[3])
        want = {'uses-string': ('const-string',), 'uses-method': ('invoke',), 'uses-field': ('iget', 'sget')}[cmd]
        for c, info in dx.classes.items():
            for mi, acc, code in dx.class_methods(c):
                co = dx.code(code)
                if not co:
                    continue
                try:
                    for off, text in dx.disasm(co[3]):
                        if text.startswith(want) and rx.search(text):
                            print(f'{dx.method(mi)}  [{info["src"]}]  {off:04x}: {text[:160]}')
                except (struct.error, IndexError):
                    pass


if __name__ == '__main__':
    main()
