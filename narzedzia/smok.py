"""Widmowy smok (ucieczka w Ruinach): obraz 2x2 na czarnym tle -> assets/dragon.png.

Pasek 4 klatek 768x512: skrzydła w górze, skrzydła w dole, ryk, zatkany nos.
Klatki są wyrównane do medalionu na obroży, żeby smok nie skakał przy zmianie pozy.
  python narzedzia/smok.py assets/oryginaly/smok.png
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

MEDAL = [(584, 292), (543, 295), (570, 270), (558, 275)]   # środek medalionu w każdym polu
CEL = (570, 290)

im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
h, w = im.shape[0] // 2, im.shape[1] // 2
out = np.zeros((h, w * 4, 4))
for i, (mx, my) in enumerate(MEDAL):
    q = im[i // 2 * h:(i // 2 + 1) * h, i % 2 * w:(i % 2 + 1) * w]
    jas = q.max(2)
    lab, n = nd.label(jas < 26)
    pole = nd.sum(np.ones_like(jas), lab, np.arange(n + 1))
    tlo = (lab > 0) & (pole[lab] > 60)                       # małe ciemne plamki to kontury, nie tło
    cien = nd.binary_propagation(tlo, mask=tlo | (jas < 80))  # ciemna poświata stykająca się z tłem
    d = nd.distance_transform_edt(~cien)
    a = np.where(d > 2, 1.0, np.clip((jas - 14) / 90, 0, 1)) * ~tlo
    # samotne okruchy przy krawędziach
    lab, n = nd.label(a > 0.05)
    pole = nd.sum(np.ones_like(a), lab, np.arange(n + 1))
    a[(pole[lab] < 40)] = 0
    rgb = np.where(a[..., None] > 0, np.clip(q / np.maximum(a, 0.12)[..., None], 0, 255), 0)
    k = nd.shift(np.dstack([rgb, a * 255]), (CEL[1] - my, CEL[0] - mx, 0), order=0)
    out[:, i * w:(i + 1) * w] = k
cel = Path(__file__).resolve().parent.parent / 'assets' / 'dragon.png'
Image.fromarray(out.round().astype('uint8'), 'RGBA').save(cel, optimize=True)
print(cel.name, out.shape, round(cel.stat().st_size / 1e6, 2), 'MB')
