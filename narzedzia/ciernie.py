"""Przycina grafikę kolczastej winorośli (z przezroczystym tłem) do assets/thorns.png.

Użycie:
  python narzedzia/ciernie.py "assets/oryginaly/Kolczasta zielona winorośl do gry.png"

Gra rysuje z niej ciernie: grupa sąsiednich pól `^` dostaje jeden wspólny
kawałek pnącza (3 pola ≈ całe pnącze z zawijasami, mniej – środkowy fragment
z wygaszonymi końcami).
Domyślnie odwraca pnącze do góry nogami; --bez-odwracania zostawia jak w oryginale.
Wymaga: python -m pip install pillow numpy
"""
import os
import sys
import numpy as np
from PIL import Image

OUT_H = 96   # wysokość wynikowego obrazka (gra rysuje ok. 24 px – 4× zapasu na ostrość)
MARGIN = 6   # px zapasu wokół rysunku w oryginale

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
img = Image.open(src).convert('RGBA')
al = np.asarray(img)[..., 3]
ys, xs = np.where(al > 20)
box = (max(0, xs.min() - MARGIN), max(0, ys.min() - MARGIN),
       min(img.width, xs.max() + 1 + MARGIN), min(img.height, ys.max() + 1 + MARGIN))
out = img.crop(box)
scale = OUT_H / out.height
out = out.resize((round(out.width * scale), OUT_H), Image.LANCZOS)
if '--bez-odwracania' not in sys.argv:
    out = out.transpose(Image.FLIP_TOP_BOTTOM)   # do góry nogami – lepiej wygląda na ziemi
path = os.path.normpath(os.path.join(root, 'thorns.png'))
out.save(path, optimize=True)
print(f'ciernie: {out.size} -> {path}')
