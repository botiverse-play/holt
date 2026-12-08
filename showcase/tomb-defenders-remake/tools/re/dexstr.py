"""Scratch (not in the repo): read the tables of an Android DEX file, to see what the original game's code is made of.

Usage (the DEX is data, never executed; run with `python3 -I`):
  python3 -I dexstr.py <file.dex> strings [regex]
  python3 -I dexstr.py <file.dex> methods [regex]     # Lclass;->name(proto)   (with the class's source file, when kept)
  python3 -I dexstr.py <file.dex> fields [regex]
  python3 -I dexstr.py <file.dex> classes [regex]
"""
import re
import struct
import sys


def uleb128(b, o):
    r = 0
    s = 0
    while True:
        x = b[o]
        o += 1
        r |= (x & 0x7F) << s
        if not (x & 0x80):
            return r, o
        s += 7


def load(path):
    data = open(path, 'rb').read()
    if data[:4] != b'dex\n':
        raise SystemExit('not a DEX file')
    size = struct.unpack_from('<I', data, 32)[0]
    if size != len(data):
        print(f'# note: header says {size} bytes, file has {len(data)}', file=sys.stderr)
    (string_ids_size, string_ids_off, type_ids_size, type_ids_off, proto_ids_size, proto_ids_off,
     field_ids_size, field_ids_off, method_ids_size, method_ids_off, class_defs_size, class_defs_off) = struct.unpack_from('<12I', data, 56)
    strings = []
    for i in range(string_ids_size):
        off = struct.unpack_from('<I', data, string_ids_off + 4 * i)[0]
        _, o = uleb128(data, off)
        end = data.index(b'\0', o)
        strings.append(data[o:end].decode('utf-8', 'replace'))
    types = [strings[struct.unpack_from('<I', data, type_ids_off + 4 * i)[0]] for i in range(type_ids_size)]
    protos = []
    for i in range(proto_ids_size):
        shorty, ret, params = struct.unpack_from('<3I', data, proto_ids_off + 12 * i)
        # `parameters` is the offset of a type_list (0: none): a count, then that many 16-bit type indexes
        plist = []
        if params:
            n = struct.unpack_from('<I', data, params)[0]
            plist = [types[struct.unpack_from('<H', data, params + 4 + 2 * k)[0]] for k in range(n)]
        protos.append((types[ret], plist))
    fields = []
    for i in range(field_ids_size):
        cls, typ, name = struct.unpack_from('<HHI', data, field_ids_off + 8 * i)
        fields.append((types[cls], types[typ], strings[name]))
    methods = []
    for i in range(method_ids_size):
        cls, proto, name = struct.unpack_from('<HHI', data, method_ids_off + 8 * i)
        methods.append((types[cls], strings[name], protos[proto]))
    classes = []
    for i in range(class_defs_size):
        class_idx, access, superclass_idx, interfaces_off, source_file_idx, annotations_off, class_data_off, static_values_off = struct.unpack_from('<8I', data, class_defs_off + 32 * i)
        classes.append((types[class_idx], types[superclass_idx] if superclass_idx != 0xFFFFFFFF else None,
                        strings[source_file_idx] if source_file_idx != 0xFFFFFFFF else None, class_data_off))
    return {'data': data, 'strings': strings, 'types': types, 'fields': fields, 'methods': methods, 'classes': classes}


def main():
    what = sys.argv[2]
    rx = re.compile(sys.argv[3], re.I) if len(sys.argv) > 3 else None
    d = load(sys.argv[1])
    out = []
    if what == 'strings':
        out = d['strings']
    elif what == 'classes':
        out = [f'{c} extends {s}  [{src}]' for c, s, src, _ in d['classes']]
    elif what == 'methods':
        out = [f'{c}->{n}({", ".join(p[1] for p in pr[1])}) -> {pr[0]}' if False else f'{c}->{n}' for c, n, pr in d['methods']]
    elif what == 'fields':
        out = [f'{c}->{n}: {t}' for c, t, n in d['fields']]
    for line in out:
        if rx is None or rx.search(line):
            print(line)


if __name__ == '__main__':
    main()
