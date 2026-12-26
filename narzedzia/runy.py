"""Tnie arkusz 8 kamieni runicznych (4 pary: zgaszony + zapalony) na pliki dla każdej krainy
i przemalowuje niebieskie świecenie zapalonych kamieni na kolor danej krainy.

Użycie:
  python narzedzia/runy.py "assets/oryginaly/Osiem Kamiennych Run Magii.png"

Układ arkusza (2 rzędy × 4 kolumny, w każdej parze: zgaszony, zapalony):
  lewa górna para  → kraina 3 Ruiny Zamku
  prawa górna para → kraina 4 Zamek w Chmurach
  lewa dolna para  → kraina 1 Zaczarowany Las
  prawa dolna para → kraina 2 Kryształowe Jaskinie
Wynik: assets/rune1_off.png, assets/rune1_on.png, … assets/rune4_on.png
Wymaga: python -m pip install pillow numpy
"""
import os
import sys
import numpy as np
from PIL import Image

# kraina: (rząd, para) w arkuszu, kolor świecenia (RRGGBB) – ten sam kolor jest w js/screens.js (THEMES.rune)
LANDS = {
    1: ((1, 0), 'ffcf3a'),   # Zaczarowany Las – złoty jak świetliki
    2: ((1, 1), '35f0d8'),   # Kryształowe Jaskinie – turkusowy
    3: ((0, 0), 'ff7a2e'),   # Ruiny Zamku – pomarańczowy płomień
    4: ((0, 1), 'ff5fd0'),   # Zamek w Chmurach – różowo-magentowy
    5: ((0, 0), '6ebeff'),   # Kraina Zachodzącego Słońca – kamień „do miasta” jak w Ruinach, błękitny
}
OUT_H = 160   # wysokość wynikowego obrazka w px (gra skaluje)

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
sheet = Image.open(src).convert('RGBA')
W, H = sheet.size
cw, ch = W // 4, H // 2


def recolor(img, hexcol):
    """Zamienia odcień niebieskich pikseli (świecenie) na wybrany kolor, zachowując jasność."""
    rgb = img.convert('RGB')
    hsv = np.asarray(rgb.convert('HSV')).astype(np.int16).copy()
    target = Image.new('RGB', (1, 1), '#' + hexcol).convert('HSV').getpixel((0, 0))
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    # niebieski w skali PIL (0..255): ok. 120–185
    blue = (h > 115) & (h < 190) & (s > 50)
    hsv[..., 0] = np.where(blue, target[0], h)
    # trochę więcej nasycenia, żeby kolor był wyraźny
    hsv[..., 1] = np.where(blue, np.clip(s * 1.1, 0, 255), s)
    out = Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')
    out.putalpha(img.getchannel('A'))
    return out, int(blue.sum())


def crop_alpha(img, pad=4):
    a = np.asarray(img.getchannel('A'))
    ys, xs = np.where(a > 8)
    return img.crop((max(0, xs.min() - pad), max(0, ys.min() - pad),
                     min(img.width, xs.max() + pad + 1), min(img.height, ys.max() + pad + 1)))


for land, ((row, pair), col) in LANDS.items():
    for k, state in enumerate(['off', 'on']):
        c = pair * 2 + k
        cell = sheet.crop((c * cw, row * ch, (c + 1) * cw, (row + 1) * ch))
        if state == 'on':
            cell, n = recolor(cell, col)
        cell = crop_alpha(cell)
        scale = OUT_H / cell.height
        cell = cell.resize((round(cell.width * scale), OUT_H), Image.LANCZOS)
        path = os.path.join(root, f'rune{land}_{state}.png')
        cell.save(path, optimize=True)
        extra = f', przemalowano {n} px' if state == 'on' else ''
        print(f'kraina {land} {state}: {cell.size}{extra} -> {os.path.normpath(path)}')
