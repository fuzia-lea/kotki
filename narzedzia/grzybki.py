"""Tnie arkusz z grzybami (z przezroczystym tłem) na osobne pliki assets/mushroom1.png … mushroomN.png.

Użycie:
  python narzedzia/grzybki.py "assets/oryginaly/Kolorowa kolekcja magicznych grzybów.png"

Numeracja: rzędami od lewej do prawej (górny rząd 1–5, dolny 6–10).
Które grzyby chodzą w której krainie – pole `grzybki` w js/levels.js.
Wymaga: python -m pip install pillow numpy scipy
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

OUT_H = 112          # wysokość wynikowego obrazka (gra skaluje)
MIN_AREA = 2000      # mniejsze plamki to iskierki – dołączane do najbliższego grzyba

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
img = Image.open(src).convert('RGBA')
a = np.asarray(img)
al = a[..., 3]

lab, n = ndimage.label(al > 20, structure=np.ones((3, 3)))
areas = ndimage.sum(al > 20, lab, range(1, n + 1))
slices = ndimage.find_objects(lab)
big = [i + 1 for i, s in enumerate(areas) if s >= MIN_AREA]
small = [i + 1 for i, s in enumerate(areas) if s < MIN_AREA]

# kolejność: rzędami (po środku wysokości), w rzędzie od lewej
def center(i):
    sl = slices[i - 1]
    return ((sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2)
row_split = img.height / 2
big.sort(key=lambda i: (center(i)[0] > row_split, center(i)[1]))

# iskierki przypisz do najbliższego dużego grzyba
owner = {}
for s in small:
    cy, cx = center(s)
    owner[s] = min(big, key=lambda b: np.hypot(center(b)[0] - cy, center(b)[1] - cx))

for k, b in enumerate(big, start=1):
    mask = lab == b
    for s, o in owner.items():
        if o == b:
            mask |= lab == s
    # półprzezroczysta poświata na brzegach (alpha ≤ 20) – bierzemy w promieniu kilku px
    mask = ndimage.binary_dilation(mask, iterations=6) & (al > 0)
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    part = a[y0:y1, x0:x1].copy()
    part[..., 3] = np.where(mask[y0:y1, x0:x1], part[..., 3], 0)
    out = Image.fromarray(part, 'RGBA')
    scale = OUT_H / out.height
    out = out.resize((max(1, round(out.width * scale)), OUT_H), Image.LANCZOS)
    path = os.path.join(root, f'mushroom{k}.png')
    out.save(path, optimize=True)
    print(f'grzyb {k}: {out.size} -> {os.path.normpath(path)}')
