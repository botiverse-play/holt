# 3x close-ups of the survivor with one held tool for facings d2, d3, d4 across the frames of one clip (scratch bake).
import sys, json
from PIL import Image, ImageDraw
atlas_dir, out, tool = sys.argv[1], sys.argv[2], sys.argv[3]
rows = [tuple(r.split(':')) for r in sys.argv[4].split(',')]
a = json.load(open(f'{atlas_dir}/atlas.json')); fr = a['frames']
im = Image.open(f'{atlas_dir}/atlas.webp').convert('RGBA')
def cell(clip, f, d):
    b = fr[f'chars/survivor/{clip}/d{d}/f{f}']
    c = Image.new('RGBA', (150, 170), (96, 130, 70, 255))
    c.alpha_composite(im.crop((b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h'])), (75 - round(b['ax']), 150 - round(b['ay'])))
    h = fr.get(f'held/{tool}/{clip}/d{d}/f{f}')
    if h: c.alpha_composite(im.crop((h['x'], h['y'], h['x'] + h['w'], h['y'] + h['h'])), (75 - round(h['ax']), 150 - round(h['ay'])))
    return c.convert('RGB')
S = 3
sheet = Image.new('RGB', (150 * S * 3, 170 * S * len(rows)))
d = ImageDraw.Draw(sheet)
for r, (clip, f) in enumerate(rows):
    for c, dir in enumerate((2, 3, 4)):
        sheet.paste(cell(clip, int(f), dir).resize((150 * S, 170 * S), Image.LANCZOS), (c * 150 * S, r * 170 * S))
        d.text((c * 150 * S + 4, r * 170 * S + 2), f'{tool} {clip} f{f} d{dir}', fill=(255, 255, 0))
sheet.save(out)
