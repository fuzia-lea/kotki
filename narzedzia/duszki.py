"""Tnie arkusz duszków (z przezroczystym tłem) na pasek klatek assets/wisp.png.

Użycie:
  python narzedzia/duszki.py "assets/oryginaly/Zestaw pięciu upiornych duszków gry.png"

Arkusz – 5 duszków w rzędzie od lewej, patrzą w prawo:
  1, 2 – lot (gra przeplata je, gdy duszek się przemieszcza)
  3, 5 – straszenie (gdy duszek zatrzymuje się w miejscu)
  4    – smutny (uśpiony po skoku kota na głowę)
Wszystkie klatki w tej samej skali, wyśrodkowane w kwadratowych polach CELL×CELL.
Wymaga: python -m pip install pillow numpy scipy
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

CELL = 160          # rozmiar pola jednej klatki w pliku wynikowym
FIT = 150           # największy duszek mieści się w FIT px
BIG = 20000

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
img = Image.open(src).convert('RGBA')
a = np.asarray(img)
al = a[..., 3]
lab, n = ndimage.label(al > 20, structure=np.ones((3, 3)))
areas = ndimage.sum(al > 20, lab, range(1, n + 1))
slices = ndimage.find_objects(lab)
big = sorted([i for i in range(1, n + 1) if areas[i - 1] >= BIG], key=lambda i: slices[i - 1][1].start)
if len(big) != 5:
    sys.exit(f'Oczekiwano 5 duszków, znaleziono {len(big)}.')

def center(i):
    s = slices[i - 1]
    return ((s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2)

# kropelki/iskierki – do najbliższego duszka
groups = {b: [b] for b in big}
for i in range(1, n + 1):
    if i in groups:
        continue
    cy, cx = center(i)
    groups[min(big, key=lambda b: np.hypot(center(b)[0] - cy, center(b)[1] - cx))].append(i)

parts = []
for b in big:
    mask = ndimage.binary_dilation(np.isin(lab, groups[b]), iterations=4) & (al > 0)
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    part = a[y0:y1, x0:x1].copy()
    part[..., 3] = np.where(mask[y0:y1, x0:x1], part[..., 3], 0)
    parts.append(Image.fromarray(part, 'RGBA'))

scale = FIT / max(max(p.size) for p in parts)
sheet = Image.new('RGBA', (CELL * len(parts), CELL), (0, 0, 0, 0))
for k, p in enumerate(parts):
    p = p.resize((round(p.width * scale), round(p.height * scale)), Image.LANCZOS)
    sheet.alpha_composite(p, (k * CELL + (CELL - p.width) // 2, (CELL - p.height) // 2))
path = os.path.normpath(os.path.join(root, 'wisp.png'))
sheet.save(path, optimize=True)
print(f'duszki: {len(parts)} klatek {CELL}x{CELL} -> {path}')
