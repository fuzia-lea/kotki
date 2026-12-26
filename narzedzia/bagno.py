"""Przycina grafikę bagna (z przezroczystym tłem) do assets/puddle.png.

Użycie:
  python narzedzia/bagno.py "assets/oryginaly/Toksyczne bagnisko neonowej mazi.png"

Gra rysuje z niej magiczne kałuże (~): grupa sąsiednich pól dostaje jedno wspólne
bagno na całą szerokość grupy. Górna część obrazka (opary) faluje w grze – granica
oparów i mazi to SWAMP_POOL_TOP w js/entities.js (skrypt wypisuje jej wartość).
Wymaga: python -m pip install pillow numpy
"""
import os
import sys
import numpy as np
from PIL import Image

OUT_H = 160
MARGIN = 4

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
img = Image.open(src).convert('RGBA')
a = np.asarray(img)
al = a[..., 3]
ys, xs = np.where(al > 20)
box = (max(0, xs.min() - MARGIN), max(0, ys.min() - MARGIN),
       min(img.width, xs.max() + 1 + MARGIN), min(img.height, ys.max() + 1 + MARGIN))
# granica oparów: pierwszy wiersz, w którym obrazek zajmuje ponad 60% szerokości (tafla mazi)
fill = (al[box[1]:box[3], box[0]:box[2]] > 20).mean(1)
pool = int(np.argmax(fill > 0.6))
out = img.crop(box)
scale = OUT_H / out.height
out = out.resize((round(out.width * scale), OUT_H), Image.LANCZOS)
path = os.path.normpath(os.path.join(root, 'puddle.png'))
out.save(path, optimize=True)
print(f'bagno: {out.size} -> {path}')
print(f'SWAMP_POOL_TOP = {pool / (box[3] - box[1]):.2f}')
