"""Usuwa narysowaną szachownicę z arkusza kota i układa 5 póz w równe, kwadratowe klatki.

Użycie:
  python narzedzia/popraw_kota.py WEJŚCIE.png WYJŚCIE.png [--osobno PLIK.png] [--klatka 256]

--osobno PLIK.png  oddzielne, niewielkie elementy stojące obok kota (np. kupka przy klatce
                   ze sraczką) są wycinane z klatek, a największy z nich zapisywany do PLIK.png.
--klatka N         rozmiar kwadratowej klatki w px (domyślnie 256).

Wymaga: python -m pip install pillow numpy scipy
"""
import argparse
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument('src')
ap.add_argument('dst')
ap.add_argument('--osobno')
ap.add_argument('--klatka', type=int, default=256)
args = ap.parse_args()
FRAME = args.klatka
N_FRAMES = 5

img = Image.open(args.src).convert('RGB')
a = np.asarray(img).astype(np.int16)
sat = a.max(2) - a.min(2)
bri = a.mean(2)

# 1) Tło = jasne, szare piksele połączone z krawędzią obrazu (zalewanie od brzegów),
#    więc jasne miejsca wewnątrz kota (białe futro, błyski w oczach) zostają.
cand = (sat < 9) & (bri > 205)
lab, _ = ndimage.label(cand)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
fg = ~np.isin(lab, list(border))
fg = ndimage.binary_opening(fg, iterations=1)            # usuń pojedyncze okruchy
lab_fg, k = ndimage.label(fg)
sizes = ndimage.sum(fg, lab_fg, range(1, k + 1))
fg = np.isin(lab_fg, [i + 1 for i, s in enumerate(sizes) if s > 150])

# 2) Podział na pozy: szukamy pustych kolumn między postaciami.
cols = fg.any(axis=0)
runs, start = [], None
for x, on in enumerate(cols):
    if on and start is None:
        start = x
    if not on and start is not None:
        runs.append([start, x])
        start = None
if start is not None:
    runs.append([start, len(cols)])
while len(runs) > N_FRAMES:   # scal fragmenty oddzielone wąską przerwą
    gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
    i = int(np.argmin(gaps))
    runs[i] = [runs[i][0], runs[i + 1][1]]
    del runs[i + 1]
assert len(runs) == N_FRAMES, f'znaleziono {len(runs)} póz zamiast {N_FRAMES}'

# 3) Opcjonalnie: wytnij małe, oddzielne elementy obok kota.
extras = []
if args.osobno:
    for fi, (x0, x1) in enumerate(runs):
        sub = fg[:, x0:x1]
        l, n = ndimage.label(sub)
        if n < 2:
            continue
        areas = ndimage.sum(sub, l, range(1, n + 1))
        main = areas.max()
        for ci, area in enumerate(areas, start=1):
            if 500 <= area < main * 0.1:
                m = np.zeros_like(fg)
                m[:, x0:x1] = l == ci
                fg &= ~m
                extras.append((area, m))
                print(f'klatka {fi + 1}: wycięto element {int(area)} px')

def soft_alpha(mask):
    # Miękka krawędź (1–2 px), żeby nie było postrzępionego, białego obrysu.
    return (Image.fromarray((mask * 255).astype(np.uint8))
            .filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)))

rgba = img.convert('RGBA')
rgba.putalpha(soft_alpha(fg))

boxes = []
for x0, x1 in runs:
    sub = fg[:, x0:x1]
    rows = np.where(sub.any(axis=1))[0]
    cs = np.where(sub.any(axis=0))[0]
    boxes.append((x0 + cs[0], rows[0], x0 + cs[-1] + 1, rows[-1] + 1))
    print(f'poza: x {boxes[-1][0]}-{boxes[-1][2]}, y {boxes[-1][1]}-{boxes[-1][3]}')

# 4) Wspólna skala dla wszystkich póz, dosunięcie do dołu, wyśrodkowanie w poziomie.
margin = 4
max_w = max(b[2] - b[0] for b in boxes)
max_h = max(b[3] - b[1] for b in boxes)
scale = (FRAME - 2 * margin) / max(max_w, max_h)
sheet = Image.new('RGBA', (FRAME * N_FRAMES, FRAME), (0, 0, 0, 0))
for i, (x0, y0, x1, y1) in enumerate(boxes):
    part = rgba.crop((x0, y0, x1, y1))
    w, h = max(1, round((x1 - x0) * scale)), max(1, round((y1 - y0) * scale))
    part = part.resize((w, h), Image.LANCZOS)
    sheet.paste(part, (i * FRAME + (FRAME - w) // 2, FRAME - margin - h), part)
sheet.save(args.dst, optimize=True)
print('zapisano', args.dst, sheet.size, 'skala', round(scale, 3))

if args.osobno:
    if not extras:
        print('nie znaleziono oddzielnych elementów')
    else:
        _, m = max(extras, key=lambda e: e[0])
        ys, xs = np.where(m)
        piece = img.convert('RGBA')
        piece.putalpha(soft_alpha(m))
        piece = piece.crop((xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3))
        piece.save(args.osobno, optimize=True)
        print('zapisano', args.osobno, piece.size)
