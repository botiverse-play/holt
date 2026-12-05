# Contact sheets of the baked survivor with each held tool composited at its anchor: rows = clip frames, columns = d0..d7.
import sys, json
from PIL import Image, ImageDraw
atlas_dir, out, tools = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
a = json.load(open(f'{atlas_dir}/atlas.json'))
im = Image.open(f'{atlas_dir}/atlas.webp').convert('RGBA')
fr = a['frames']
def crop(f): return im.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
clips = [('idle', 2), ('walk', 6), ('work', 6), ('attack', 4)]
rows = [(c, f) for c, n in clips for f in range(n)]
CW, CH, AX, AY = 150, 170, 75, 150
for tool in tools:
    for part in range(3):
        rset = rows[part * 6:(part + 1) * 6]
        sheet = Image.new('RGB', (CW * 8, CH * len(rset)), (96, 130, 70))
        d = ImageDraw.Draw(sheet)
        for r, (clip, f) in enumerate(rset):
            for dir in range(8):
                b = fr[f'chars/survivor/{clip}/d{dir}/f{f}']
                cell = Image.new('RGBA', (CW, CH), (96, 130, 70, 255))
                bc = crop(b); cell.alpha_composite(bc, (round(AX - b['ax']), round(AY - b['ay'])))
                h = fr.get(f'held/{tool}/{clip}/d{dir}/f{f}')
                if h:
                    hc = crop(h); cell.alpha_composite(hc, (round(AX - h['ax']), round(AY - h['ay'])))
                sheet.paste(cell.convert('RGB'), (dir * CW, r * CH))
                d.text((dir * CW + 3, r * CH + 2), f'{tool} {clip} f{f} d{dir}', fill=(255, 255, 160))
        sheet.save(f'{out}/held-{tool}-{part}.png')
print('ok')
