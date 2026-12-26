"""Rysuje ziemię w stylu ciemnej sylwetki ze świecącym brzegiem (np. dla Krainy Zachodzącego Słońca).

Użycie:
  python narzedzia/ziemia_sylwetka.py --kraina 5 --kolor 17143f --brzeg 2d2370 --poswiata 6fd8ff

Wynik (paski 8 kafelków po 64 px, bez szwów w poziomie i w pionie):
  assets/tileN_top.png – wierzch: falisty brzeg z poświatą, czarne źdźbła, świecące roślinki,
                         pod spodem zwisające „sople” (widać je pod unoszącymi się platformami)
  assets/tileN.png     – wnętrze: ciemna masa z delikatnymi plamami
Wymaga: python -m pip install pillow numpy
"""
import argparse
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('--kraina', type=int, required=True)
ap.add_argument('--kolor', default='17143f', help='kolor wnętrza ziemi')
ap.add_argument('--brzeg', default='2d2370', help='kolor ziemi tuż pod powierzchnią')
ap.add_argument('--poswiata', default='6fd8ff', help='kolor świecącego brzegu i roślinek')
ap.add_argument('--ziarno', type=int, default=5)
args = ap.parse_args()

hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
BASE, EDGE, GLOW = hexc(args.kolor), hexc(args.brzeg), hexc(args.poswiata)
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
rnd = random.Random(args.ziarno)

K = 4                       # rysujemy 4× większe i zmniejszamy – gładkie krawędzie
W, T, FR = 512, 64, 22      # szerokość paska, wysokość kafelka, zwisające sople
SW, ST, SH = W * K, T * K, (T + FR) * K
SURF = 9                    # na jakiej wysokości kafelka (px) leży powierzchnia


def surf(x):                # falisty brzeg, okresowy na szerokości paska
    u = 2 * math.pi * x / SW
    return (SURF + 1.6 * math.sin(3 * u) + 1.0 * math.sin(7 * u + 1.3) + 0.5 * math.sin(13 * u + 0.4)) * K


def wrap(draw_fn):          # rysuj kształt także przesunięty o szerokość paska – brak szwów
    for dx in (-SW, 0, SW):
        draw_fn(dx)


# ---------------- wierzch
top = Image.new('RGBA', (SW, SH), (0, 0, 0, 0))
mask = Image.new('L', (SW, SH), 0)
md = ImageDraw.Draw(mask)
poly = [(x, surf(x)) for x in range(0, SW + 1, 4)] + [(SW, ST), (0, ST)]
md.polygon(poly, fill=255)
# sople pod spodem (widoczne pod platformami)
for i in range(14):
    cx = rnd.uniform(0, SW)
    wd = rnd.uniform(18, 46) * K / 4 * 2
    ln = rnd.uniform(6, FR - 2) * K
    wrap(lambda dx: md.polygon([(cx + dx - wd, ST - 2), (cx + dx + wd, ST - 2), (cx + dx + wd * 0.2, ST + ln)], fill=255))
md.rectangle((0, ST - 4, SW, ST + 3 * K), fill=255)
m = np.asarray(mask).astype(np.float32) / 255

# kolor: jaśniejszy fiolet tuż pod brzegiem, w głąb ciemnieje do koloru wnętrza
ys = np.arange(SH)[:, None].repeat(SW, 1).astype(np.float32)
depth = ys - np.array([surf(x) for x in range(SW)], np.float32)[None, :]
k = np.clip(depth / (16 * K), 0, 1)[..., None]
rgb = np.array(EDGE, np.float32) * (1 - k) + np.array(BASE, np.float32) * k
# sople ciemnieją ku dołowi
rgb = np.where((ys > ST)[..., None], np.array(BASE, np.float32) * 0.85, rgb)
img = np.dstack([rgb, m * 255]).astype(np.uint8)
top = Image.fromarray(img, 'RGBA')

# poświata brzegu: cienka jasna linia + rozmyta łuna
glow = Image.new('L', (SW, SH), 0)
gd = ImageDraw.Draw(glow)
line = [(x, surf(x)) for x in range(-8, SW + 9, 4)]
gd.line(line, fill=255, width=int(1.6 * K))
halo = glow.filter(ImageFilter.GaussianBlur(5 * K))
g = np.clip(np.asarray(halo).astype(np.float32) / 255 * 2.2, 0, 1) * 0.55
g = np.maximum(g, np.asarray(glow).astype(np.float32) / 255)
glow_img = np.dstack([np.full((SH, SW, 3), GLOW, np.float32), g * 255]).astype(np.uint8)
over = Image.fromarray(glow_img, 'RGBA')
top = Image.alpha_composite(over, top)                          # łuna za ziemią (nad brzegiem)
edge_line = Image.new('RGBA', (SW, SH), (0, 0, 0, 0))
ImageDraw.Draw(edge_line).line(line, fill=GLOW + (220,), width=int(1.2 * K))
top = Image.alpha_composite(top, edge_line)                     # jasny brzeg na wierzchu

# źdźbła (sylwetki) i świecące roślinki
d = ImageDraw.Draw(top)
dark = tuple(int(c * 0.8) for c in BASE) + (255,)
for i in range(46):
    x = rnd.uniform(0, SW)
    hgt = rnd.uniform(3, 9) * K
    lean = rnd.uniform(-3, 3) * K
    wd = rnd.uniform(0.8, 1.6) * K
    y0 = surf(x) + K
    wrap(lambda dx: d.polygon([(x + dx - wd, y0), (x + dx + wd, y0), (x + dx + lean, y0 - hgt)], fill=dark))

plants = Image.new('RGBA', (SW, SH), (0, 0, 0, 0))
pd = ImageDraw.Draw(plants)
light = tuple(min(255, int(c * 0.6 + 255 * 0.4)) for c in GLOW)
for i in range(4):
    x = (i + rnd.uniform(0.2, 0.8)) * SW / 4
    y0 = surf(x) + K
    s = rnd.uniform(0.8, 1.2) * K
    for ang, ln in ((-0.9, 9), (-0.35, 12), (0.35, 12), (0.9, 9), (0, 14)):
        ln *= s
        tipx, tipy = x + math.sin(ang) * ln, y0 - math.cos(ang) * ln
        wd = 2.2 * s
        nx, ny = math.cos(ang) * wd, math.sin(ang) * wd
        midx, midy = x + math.sin(ang) * ln * 0.45, y0 - math.cos(ang) * ln * 0.45
        wrap(lambda dx: pd.polygon([(x + dx, y0), (midx + dx + nx, midy + ny), (tipx + dx, tipy),
                                    (midx + dx - nx, midy - ny)], fill=light + (255,)))
pg = plants.split()[3].filter(ImageFilter.GaussianBlur(4 * K))
pg = pg.point(lambda v: min(255, int(v * 1.6)))
plant_glow = Image.merge('RGBA', [Image.new('L', (SW, SH), c) for c in GLOW] + [pg.point(lambda v: v * 0.6)])
top = Image.alpha_composite(Image.alpha_composite(top, plant_glow), plants)

out_top = top.resize((W, T + FR), Image.LANCZOS)
p = os.path.normpath(os.path.join(root, f'tile{args.kraina}_top.png'))
out_top.save(p, optimize=True)
print(f'wierzch: {out_top.size} -> {p}')

# ---------------- wnętrze: ciemna masa z delikatnymi, rozmytymi plamami (bez szwów w obu osiach)
fill = Image.new('RGB', (SW, ST), BASE)
spots = Image.new('L', (SW, ST), 0)
sd = ImageDraw.Draw(spots)
for i in range(26):
    cx, cy = rnd.uniform(0, SW), rnd.uniform(0, ST)
    rx, ry = rnd.uniform(14, 40) * K, rnd.uniform(6, 14) * K
    for dx in (-SW, 0, SW):
        for dy in (-ST, 0, ST):
            sd.ellipse((cx + dx - rx, cy + dy - ry, cx + dx + rx, cy + dy + ry), fill=rnd.choice((60, 90, 120)))
spots = spots.filter(ImageFilter.GaussianBlur(5 * K))
lighter = Image.new('RGB', (SW, ST), tuple(min(255, int(c * 1.35 + 6)) for c in BASE))
fill = Image.composite(lighter, fill, spots.point(lambda v: int(v * 0.5)))
out_fill = fill.resize((W, T), Image.LANCZOS)
p = os.path.normpath(os.path.join(root, f'tile{args.kraina}.png'))
out_fill.save(p, optimize=True)
print(f'wnętrze: {out_fill.size} -> {p}')
