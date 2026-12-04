# Contact sheets of the tool close-ups: rows = clip/phase, columns = facing d0..d7 (world angle d*45deg).
import sys, math
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
tools = sys.argv[3].split(',')
rows = [('idle', 0), ('walk', 0), ('work', 0.1), ('work', 0.5), ('work', 0.9), ('attack', 0.1), ('attack', 0.5), ('attack', 0.9)]
W, H = 220, 230
for tool in tools:
    for part, rset in (('a', rows[:5]), ('b', rows[5:])):
        sheet = Image.new('RGB', (W * 8, H * len(rset)), (20, 24, 30))
        d = ImageDraw.Draw(sheet)
        for r, (clip, frac) in enumerate(rset):
            for dir in range(8):
                im = Image.open(f'{src}/{tool}-{clip}-{frac}-d{dir}.png').convert('RGB')
                sheet.paste(im, (dir * W, r * H))
                a = dir * math.pi / 4
                sx = math.cos(a) * math.cos(math.pi / 4) + math.sin(a) * math.sin(math.pi / 4)
                sy = (-math.cos(a) * math.sin(math.pi / 4) + math.sin(a) * math.cos(math.pi / 4)) * math.sin(math.pi / 6)
                d.rectangle([dir * W, r * H, dir * W + 219, r * H + 15], fill=(0, 0, 0))
                d.text((dir * W + 3, r * H + 2), f'{tool} {clip} {frac} d{dir} scr({sx:+.2f},{sy:+.2f})', fill=(255, 235, 150))
        sheet.save(f'{out}/sheet-{tool}-{part}.png')
print('ok')
