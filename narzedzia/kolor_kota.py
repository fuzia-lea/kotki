"""Robi z gotowego arkusza kota (np. Kłaczka) wersję z innym futrem i świecącymi oczami.

Użycie:
  python narzedzia/kolor_kota.py ŹRÓDŁO.png WYJŚCIE.png --futro szary|czarny|bez --oczy RRGGBB --kot ID

Źródłem jest zawsze assets/oryginaly/cat_klaczek_baza.png (Kłaczek z niebieskimi oczami –
skrypt rozpoznaje oczy po niebieskim kolorze, więc nie podawaj już przemalowanego pliku).

Przykłady:
  python narzedzia/kolor_kota.py assets/oryginaly/cat_klaczek_baza.png assets/cat_szprotek.png --futro szary --oczy ffd23a --kot szprotek
  python narzedzia/kolor_kota.py assets/oryginaly/cat_klaczek_baza.png assets/cat_fuzia.png --futro czarny --oczy b65cff --kot fuzia

Co robi:
- futro (odcienie pomarańczu i kremu) → szarości albo czerń, pręgi zostają widoczne,
- różowe uszy, nosek i poduszki łap zostają różowe, niebieska kuweta zostaje niebieska,
- niebieskie tęczówki (górna część klatki, więc nie kuweta) → wybrany kolor + poświata,
- zapisuje pozycje oczu w każdej klatce do js/oczy_kotow.js – gra dorysowuje tam pulsujące światło.
Wymaga: python -m pip install pillow numpy scipy
"""
import argparse
import json
import os
import re
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument('src')
ap.add_argument('dst')
ap.add_argument('--futro', choices=['szary', 'czarny', 'bez'], required=True,
                help='bez = futro bez zmian (zmieniane są tylko oczy)')
ap.add_argument('--oczy', required=True, help='kolor oczu, np. ffd23a')
ap.add_argument('--kot', required=True, help='id kota w grze: szprotek / fuzia / klaczek')
ap.add_argument('--swiecenie', type=float, default=1.0, help='siła poświaty wpieczonej w obrazek')
ap.add_argument('--z-kuweta', action='store_true', help='zostaw kuwetę w klatce 5 (domyślnie jest usuwana)')
ap.add_argument('--szczegoly', type=float, default=1.0, help='czarne futro: jak mocno wydobyć fakturę sierści')
args = ap.parse_args()

eye = np.array([int(args.oczy[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)

im = Image.open(args.src).convert('RGBA')
a = np.asarray(im).astype(np.float32) / 255
rgb, al = a[..., :3], a[..., 3]
H, W = al.shape
FRAME = H                      # klatki są kwadratowe
n_frames = W // FRAME

mx, mn = rgb.max(2), rgb.min(2)
d = mx - mn + 1e-9
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
sat = np.where(mx > 0, d / (mx + 1e-9), 0)
ys = np.arange(H)[:, None].repeat(W, 1)

visible = al > 0
blue = (hue > 165) & (hue < 235) & (sat > 0.15)
iris = visible & blue & (ys < FRAME * 0.56)
fur = visible & ~blue & (((hue >= 16) & (hue <= 65)) | (sat < 0.12))
pink = visible & ~fur & ~blue & ((hue < 16) | (hue > 330))

lum = 0.299 * r + 0.587 * g + 0.114 * b
out = rgb.copy()

# --- futro
if args.futro == 'szary':
    tone = 0.08 + 0.85 * np.power(lum, 1.9)
    tint = np.array([0.95, 0.98, 1.05], dtype=np.float32)      # srebrny
    pink_dim = 1.0
elif args.futro == 'czarny':
    # Czarne futro: ciemna baza z rozmytej jasności + wzmocnione drobne szczegóły (pasma sierści),
    # żeby faktura nie ginęła w czerni. Jaśniejsze pasma dostają chłodny, fioletowy połysk.
    # rozmycie liczone tylko z pikseli kota (bez przezroczystego tła), żeby brzegi nie jaśniały
    from scipy.ndimage import gaussian_filter
    wsum = gaussian_filter(al, 2.5) + 1e-6
    lb = gaussian_filter(lum * al, 2.5) / wsum
    detail = (lum - lb) * (al > 0.5)
    base = 0.028 + 0.21 * np.power(np.clip(lb, 0, 1), 1.5)
    tone = base + detail * 0.9 * args.szczegoly
    tint = np.array([0.95, 0.9, 1.15], dtype=np.float32)       # czerń z fioletowym połyskiem
    pink_dim = 0.6
    sheen = np.clip(detail * 1.6 * args.szczegoly, 0, 0.25)
    tone_rgb = tone[..., None] * tint + sheen[..., None] * np.array([0.35, 0.3, 0.55], dtype=np.float32)
    out[fur] = np.clip(tone_rgb[fur], 0.008, 1)
if args.futro == 'szary':
    out[fur] = np.clip(tone[fur, None] * tint, 0, 1)

# --- uszy, nosek, poduszki łap: różowe
pinkN = np.array([1.0, 0.66, 0.74], dtype=np.float32)
s2 = np.minimum(sat[pink], 0.55)[:, None]
if args.futro == 'bez':
    pass   # uszy i nosek bez zmian
elif args.futro == 'czarny':
    # u czarnego kota uszy i nosek: ciemnoróżowe, gładko przechodzące w futro (bez łat)
    out[pink] = np.clip((0.04 + 0.16 * np.power(lum[pink], 1.3))[:, None] * np.array([1.2, 0.95, 1.1], dtype=np.float32), 0, 1)
else:
    out[pink] = np.clip(mx[pink, None] * pink_dim * (1 - s2 * (1 - pinkN)), 0, 1)

# --- czarny kot: delikatny jasny obrys, żeby był widoczny na ciemnych tłach
if args.futro == 'czarny':
    amask = Image.fromarray((al * 255).astype(np.uint8))
    inner = np.asarray(amask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
    rim = np.clip(al - inner, 0, 1)[..., None]
    out = np.clip(out + rim * np.array([0.16, 0.14, 0.24], dtype=np.float32), 0, 1)

# --- oczy: wybrany kolor, rozjaśnione
bright = np.clip(mx[iris] * 1.15 + 0.3, 0, 1)[:, None]
out[iris] = np.clip(eye * bright + (1 - bright) * 0.12 + 0.15 * bright ** 3, 0, 1)

# --- poświata wpieczona w obrazek (tylko na kocie)
mask = Image.fromarray((iris * 255).astype(np.uint8))
s = args.swiecenie
glow = np.asarray(mask.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
glow = np.clip(glow * 3.5 * s, 0, 1)[..., None]
out = np.clip(out + glow * eye * 0.75, 0, 1)
core = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.3))).astype(np.float32)[..., None] / 255
out = np.clip(out + core * (eye * 0.5 + 0.2) * s, 0, 1)

# --- klatka 5 (kot w kuwecie): usuń kuwetę – w grze kot siedzi w kuwecie z planszy
if n_frames >= 5 and not args.z_kuweta:
    from kuweta_maska import box_mask
    src5 = (np.asarray(im)[:, 4 * FRAME:5 * FRAME]).astype(int)
    al = al.copy()
    al[:, 4 * FRAME:5 * FRAME][box_mask(src5)] = 0

res = np.dstack([out, al])
Image.fromarray((res * 255).round().astype(np.uint8), 'RGBA').save(args.dst, optimize=True)
print('zapisano', args.dst, f'futro: {fur.sum()} px, oczy: {iris.sum()} px')

# --- pozycje oczu w klatkach → js/oczy_kotow.js (współrzędne 0..1 względem klatki)
frames = []
for f in range(n_frames):
    sub = iris[:, f * FRAME:(f + 1) * FRAME]
    lab, n = ndimage.label(sub, structure=np.ones((3, 3)))
    parts = []
    for i in range(1, n + 1):
        area = (lab == i).sum()
        if area < 2:
            continue
        cy, cx = ndimage.center_of_mass(lab == i)
        parts.append([cx, cy, area])
    # tęczówka to pierścień wokół źrenicy – kawałki leżące blisko siebie to jedno oko
    eyes = []
    for cx, cy, area in sorted(parts, key=lambda p: -p[2]):
        for e in eyes:
            if np.hypot(e[0] - cx, e[1] - cy) < FRAME * 0.06:
                tot = e[2] + area
                e[0] = (e[0] * e[2] + cx * area) / tot
                e[1] = (e[1] * e[2] + cy * area) / tot
                e[2] = tot
                break
        else:
            eyes.append([cx, cy, area])
    # zostaw najwyżej 2 oczy, odrzuć drobne niebieskawe plamki (np. na uchu)
    eyes = sorted(eyes, key=lambda e: -e[2])
    eyes = [e for e in eyes if e[2] >= eyes[0][2] * 0.1 and abs(e[1] - eyes[0][1]) < FRAME * 0.06][:2] if eyes else []
    frames.append([[round(x / FRAME, 4), round(y / FRAME, 4), round(np.sqrt(ar / np.pi) / FRAME + 0.006, 4)]
                   for x, y, ar in eyes])
    print(f'klatka {f + 1}: oczy {len(eyes)}')

js_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'oczy_kotow.js')
data = {}
if os.path.exists(js_path):
    m = re.search(r'=\s*(\{.*\});', open(js_path, encoding='utf8').read(), re.S)
    if m:
        data = json.loads(m.group(1))
data[args.kot] = {'color': args.oczy, 'frames': frames}
with open(js_path, 'w', encoding='utf8') as fh:
    fh.write('// Wygenerowane przez narzedzia/kolor_kota.py – pozycje świecących oczu w klatkach kotów.\n')
    fh.write('// frames[klatka] = lista oczu [x, y, promień] (0..1 względem klatki).\n')
    fh.write('const CAT_EYES = ' + json.dumps(data, indent=1) + ';\n')
print('zaktualizowano', os.path.normpath(js_path))
