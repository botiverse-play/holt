"""Scratch: the original's XML data (game.xml, maps/*.xml) as JSON, nothing lost: attributes, text, child order.

Usage: python3 -I xml2json.py <in.xml> <out.json>
"""
import json
import sys
import xml.etree.ElementTree as ET


def node(el):
    o = {'tag': el.tag}
    if el.attrib:
        o['attrs'] = dict(el.attrib)
    if el.text and el.text.strip():
        o['text'] = el.text.strip()
    if len(el):
        o['children'] = [node(k) for k in el]
    return o


root = ET.parse(sys.argv[1]).getroot()
json.dump(node(root), open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(sys.argv[2], len(list(root.iter())), 'elements')
