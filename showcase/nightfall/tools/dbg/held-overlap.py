# How much of the held tool layer is drawn over the body (the "clipping" a viewer sees), per facing and frame.
import sys, json
from PIL import Image, ImageChops
atlas_dir, tool = sys.argv[1], sys.argv[2]
a = json.load(open(f'{atlas_dir}/atlas.json'))
im = Image.open(f'{atlas_dir}/atlas.webp').convert('RGBA')
fr = a['frames']
def mask(f): return im.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])).getchannel('A').point(lambda v: 255 if v > 128 else 0)
print(f'{tool}: share of the tool drawn over the body (%), rows = clip frames, cols = d0..d7')
for clip, n in (('idle', 2), ('walk', 6), ('work', 6), ('attack', 4)):
    for f in range(n):
        row = []
        for d in range(8):
            b = fr[f'chars/survivor/{clip}/d{d}/f{f}']
            h = fr.get(f'held/{tool}/{clip}/d{d}/f{f}')
            if not h: row.append('  - '); continue
            # put both in one canvas by their shared pivot
            W, H = 320, 320
            bm = Image.new('L', (W, H), 0); hm = Image.new('L', (W, H), 0)
            bm.paste(mask(b), (160 - round(b['ax']), 200 - round(b['ay'])))
            hm.paste(mask(h), (160 - round(h['ax']), 200 - round(h['ay'])))
            both = ImageChops.multiply(bm, hm)
            hb = hm.getbbox()
            area = sum(hm.crop(hb).getdata()) / 255 if hb else 0
            ov = sum(both.getdata()) / 255
            row.append(f'{100 * ov / area:4.0f}' if area else '  0 ')
        print(f'{clip:6s} f{f}  ' + ' '.join(row))
