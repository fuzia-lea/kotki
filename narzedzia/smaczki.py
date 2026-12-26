"""Tnie arkusz smaczków (z przezroczystym tłem) na osobne pliki w assets/.

Użycie:
  python narzedzia/smaczki.py "assets/oryginaly/Kolorowe ikony rybek i akwariów.png"

Arkusz – w jednym rzędzie od lewej:
  1. rybka w kuli          -> treat.png
  2. sama rybka            -> treat_fish.png
  3. odłamki kuli (kilka)  -> shard1.png … shardN.png
  4. zepsuta rybka w kuli  -> rotten.png (razem ze smużkami)
  5. sama zepsuta rybka    -> rotten_fish.png
Wszystkie pliki mają tę samą skalę (szerokość kuli = BOWL_W px), więc gra
zachowuje proporcje między nimi.
Wymaga: python -m pip install pillow numpy scipy
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

BOWL_W = 128        # szerokość kuli w pliku wynikowym (gra rysuje ok. 28 px)
BIG = 30000         # duże elementy (kule i rybki); mniejsze od SMALL to drobinki
SMALL = 1000

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
img = Image.open(src).convert('RGBA')
a = np.asarray(img)
al = a[..., 3]

lab, n = ndimage.label(al > 20, structure=np.ones((3, 3)))
areas = ndimage.sum(al > 20, lab, range(1, n + 1))
slices = ndimage.find_objects(lab)
ids = range(1, n + 1)
big = sorted([i for i in ids if areas[i - 1] >= BIG], key=lambda i: slices[i - 1][1].start)
if len(big) != 4:
    sys.exit(f'Oczekiwano 4 dużych elementów (2 kule, 2 rybki), znaleziono {len(big)}.')
mid = [i for i in ids if SMALL <= areas[i - 1] < BIG]          # odłamki
tiny = [i for i in ids if areas[i - 1] < SMALL]

def center(i):
    s = slices[i - 1]
    return ((s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2)

def dist(i, j):
    (ay, ax), (by, bx) = center(i), center(j)
    return np.hypot(ay - by, ax - bx)

# drobinki (np. kawałek smużki, pęcherzyk) – do najbliższego elementu
groups = {i: [i] for i in big + mid}
for t in tiny:
    groups[min(groups, key=lambda g: dist(g, t))].append(t)

bowl, fish, rbowl, rfish = big
scale = BOWL_W / (slices[bowl - 1][1].stop - slices[bowl - 1][1].start)

def save(group, name):
    mask = np.isin(lab, group)
    mask = ndimage.binary_dilation(mask, iterations=4) & (al > 0)   # miękkie brzegi
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    part = a[y0:y1, x0:x1].copy()
    part[..., 3] = np.where(mask[y0:y1, x0:x1], part[..., 3], 0)
    out = Image.fromarray(part, 'RGBA')
    out = out.resize((max(1, round(out.width * scale)), max(1, round(out.height * scale))), Image.LANCZOS)
    path = os.path.normpath(os.path.join(root, name + '.png'))
    out.save(path, optimize=True)
    print(f'{name}: {out.size} -> {path}')

save(groups[bowl], 'treat')
save(groups[fish], 'treat_fish')
save(groups[rbowl], 'rotten')
save(groups[rfish], 'rotten_fish')
for k, s in enumerate(sorted(mid, key=lambda i: center(i)), start=1):
    save(groups[s], f'shard{k}')
print(f'odłamków: {len(mid)}')
