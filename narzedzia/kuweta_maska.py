"""Wspólne wymiary kuwety z 5. klatki arkusza kota (klatka 256×256, kot siedzi w kuwecie).

Używane przez kuweta.py (wycina pustą kuwetę) i kolor_kota.py (usuwa kuwetę z klatki,
żeby w grze kot siedział w kuwecie z planszy – tył kuwety za kotem, przedni brzeg przed nim).
"""
import numpy as np
from scipy import ndimage

HIDDEN = (54, 200)      # kolumny zasłonięte przez kota
SAND = 197              # od tego wiersza żwirek nad przednim brzegiem
FRONT_TOP = 209         # od tego wiersza przedni brzeg kuwety jest w całości widoczny


def box_mask(f):
    """f: klatka RGBA (int, 0–255). Zwraca maskę pikseli kuwety (bez kota)."""
    r, g, b, a = (f[..., i] for i in range(4))
    h, w = a.shape
    ys, xs = np.mgrid[0:h, 0:w]
    blue = (a > 0) & (b > r + 15) & (ys > 170)     # wyżej są niebieskie oczy kota
    fur = (r > b + 40) & (r > 120)
    near = ndimage.binary_dilation(blue, iterations=3) & ~fur          # kontur i odblaski kuwety
    side = (xs < HIDDEN[0]) | (xs >= HIDDEN[1])
    grains = side & (ys >= SAND - 12) & (ys < FRONT_TOP) & (ys > 175)  # żwirek obok kota
    front = ys >= FRONT_TOP - 1                                         # przednia ścianka
    return (blue | near | grains | front) & (a > 0)
