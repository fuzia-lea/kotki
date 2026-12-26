"""Wycina pustą kuwetę z klatki „kot w kuwecie” (5. klatka arkusza kota) -> assets/litter.png.

Użycie:
  python narzedzia/kuweta.py assets/oryginaly/cat_klaczek_baza.png

Kot zasłania środek kuwety – ten fragment (tylny brzeg, wnętrze i żwirek) jest
odtwarzany płynnym przejściem między brzegami po obu stronach kota,
a żwirek – z ziarenek widocznych obok kota.
Wymiary kuwety w klatce: narzedzia/kuweta_maska.py.
Zapisuje też litter_front.png (sama przednia ścianka – rysowana przed kotem).
Wymaga: python -m pip install pillow numpy
"""
import os
import sys
import numpy as np
from PIL import Image

from kuweta_maska import HIDDEN, SAND, FRONT_TOP   # wymiary kuwety w klatce
OUT_W = 120             # szerokość pliku wynikowego (gra rysuje ok. 40 px)

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
sheet = Image.open(src).convert('RGBA')
fw = sheet.width // 5
f = np.array(sheet.crop((4 * fw, 0, 5 * fw, sheet.height))).astype(int)
r, g, b, a = (f[..., i] for i in range(4))
blue = (a > 100) & (b > r + 15)

out = f.copy()
h, w = a.shape
# 1) góra każdej kolumny: wszystko nad brzegiem kuwety (głowa, ogon kota) – przezroczyste
for x in range(w):
    ys = np.where(blue[150:, x])[0]
    top = 150 + ys[0] if len(ys) else h
    if HIDDEN[0] <= x < HIDDEN[1]:
        continue
    out[:top, x] = 0
# 2) środek zasłonięty przez kota: w każdym wierszu płynne przejście między kolumną
#    tuż na lewo i tuż na prawo od kota (tylny brzeg, wewnętrzna ścianka)
L, R = HIDDEN[0] - 1, HIDDEN[1]
rim_top = min(150 + np.where(blue[150:, L])[0][0], 150 + np.where(blue[150:, R])[0][0])
for x in range(*HIDDEN):
    t = (x - L) / (R - L)
    out[:FRONT_TOP, x] = np.round(f[:FRONT_TOP, L] * (1 - t) + f[:FRONT_TOP, R] * t)
    out[:rim_top, x] = 0
# …i żwirek: tekstura z widocznych ziarenek po bokach kota, wypełniająca pas nad przednim brzegiem
rng = np.random.default_rng(7)
ys, xs = np.where((a > 100) & (r > b + 15) & ~blue)
side = (ys >= SAND) & (ys < FRONT_TOP) & ((xs < HIDDEN[0]) | (xs >= HIDDEN[1] - 2))
grains = f[ys[side], xs[side]]
for x in range(*HIDDEN):
    top = SAND + int(round(1.5 * np.sin(x * 0.21) + rng.integers(0, 2)))
    for y in range(top, FRONT_TOP):
        out[y, x] = grains[rng.integers(len(grains))]
print(f'ziarenek-wzorów: {len(grains)}, tylny brzeg od wiersza {rim_top}')
# 3) przedni brzeg: piksele kota nachodzące na brzeg (łapki) zamień na kolor brzegu z sąsiedztwa
y0 = FRONT_TOP - 4
for y in range(y0, FRONT_TOP):
    row = out[y]
    for x in range(*HIDDEN):
        rr, gg, bb, aa = row[x]
        if aa > 100 and rr > bb + 15:
            row[x] = out[FRONT_TOP, x]

img = Image.fromarray(out.astype(np.uint8), 'RGBA')
bbox = img.getbbox()
size = (OUT_W, round((bbox[3] - bbox[1]) * OUT_W / (bbox[2] - bbox[0])))
img = img.crop(bbox).resize(size, Image.LANCZOS)
path = os.path.normpath(os.path.join(root, 'litter.png'))
img.save(path, optimize=True)
print(f'kuweta: {img.size} -> {path}')
# przednia ścianka osobno – gra rysuje ją PRZED kotem siedzącym w kuwecie
front = out.copy()
front[:FRONT_TOP] = 0
fimg = Image.fromarray(front.astype(np.uint8), 'RGBA').crop(bbox).resize(size, Image.LANCZOS)
path = os.path.normpath(os.path.join(root, 'litter_front.png'))
fimg.save(path, optimize=True)
print(f'przód kuwety: {fimg.size} -> {path}')
# skala kuwety względem klatki kota – gra dopasowuje do niej kota siedzącego w kuwecie
print(f'kuweta w klatce: x {bbox[0]}–{bbox[2]}, y {bbox[1]}–{bbox[3]}, przód od y {FRONT_TOP}')
