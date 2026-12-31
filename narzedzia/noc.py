"""Zamienia jasne zimowe tło w nocną burzę śnieżną: niebo ciemnieje do granatu, świecące kryształy zostają, śnieg na ziemi lekko przygasa.
  python narzedzia/noc.py ZRODLO WYNIK --trawa WIERSZ
"""
import argparse
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('wynik'); ap.add_argument('--trawa', type=int, required=True)
a = ap.parse_args()
x = np.asarray(Image.open(a.src).convert('RGB')).astype(float) / 255
h, w = x.shape[:2]
szary = x.mean(2, keepdims=True)
noc = (0.75 * x + 0.25 * szary) ** 1.25 * np.array([0.40, 0.42, 0.66]) + np.array([0.015, 0.02, 0.07])
y = np.linspace(0, 1, h)[:, None, None]
noc *= 0.72 + 0.5 * y                                                   # u góry najciemniej
swieci = np.clip((x[..., 1] - x[..., 0] - 0.38) * 6, 0, 1) * (x[..., 2] > 0.75)   # turkusowe kryształy
swieci *= (np.arange(h)[:, None] > h * 0.55)
m = np.clip(gaussian_filter(swieci, 1.2), 0, 1)[..., None]
out = noc * (1 - m) + x * m
out += gaussian_filter(swieci, 14)[..., None] * np.array([0.05, 0.35, 0.5])         # ich poświata
ziemia = x * np.array([0.72, 0.78, 0.92])
out[a.trawa:] = ziemia[a.trawa:]
Image.fromarray((np.clip(out, 0, 1) * 255).round().astype('uint8')).save(a.wynik, optimize=True)
