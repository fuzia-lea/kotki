"""Ociepla kolor wierzchu ziemi (szara trawa → malina i brzoskwinia, jak niebo o zmierzchu).
Użycie (po tlo_krainy.py, tylko raz): python narzedzia/ciepla_trawa.py assets/tile22_top.png
"""
import sys
import numpy as np
from PIL import Image

p = sys.argv[1]
a = np.asarray(Image.open(p).convert('RGBA')).astype(float)
lum = a[..., :3].mean(2, keepdims=True) / 255
c0, c1, c2 = (np.array(c, float) for c in ((70, 24, 72), (232, 96, 132), (255, 226, 170)))
warm = np.where(lum < .5, c0 + (c1 - c0) * lum * 2, c1 + (c2 - c1) * (lum - .5) * 2)
h = a.shape[0]
k = np.clip(1.15 - np.arange(h) / h * 1.1, .15, .85)[:, None, None]      # najmocniej u góry
a[..., :3] = a[..., :3] * (1 - k) + warm * k
Image.fromarray(a.clip(0, 255).astype('uint8')).save(p)
