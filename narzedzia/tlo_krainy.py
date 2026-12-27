"""Wyciąga z ilustracji krainy (tło z ziemią na dole, np. las-tło.jpg) grafiki do gry:

  assets/bgN.png        – tło krainy (część nad ziemią; powtarzane w poziomie)
  assets/tileN_top.png  – wierzch ziemi: pasek 8 kafelków (trawa + zwisające „frędzle” poniżej)
  assets/tileN.png      – wnętrze ziemi: pasek 8 kafelków (kamienie), bez szwów w poziomie
Gra wybiera kafelek z paska według pozycji (w głąb ziemi z przesunięciem), więc wzór się nie powtarza.

Użycie:
  python narzedzia/tlo_krainy.py "assets/oryginaly/las-tło.jpg" --kraina 1 --trawa 356 --kamienie 390 --koniec 446
  python narzedzia/tlo_krainy.py "assets/oryginaly/Złote ruiny z błękitnym portalem.png" --kraina 3 --trawa 814 --kafelek 64 --kamienie 870 --koniec 941 --wytnij 460 1400 --przejscie 160
  python narzedzia/tlo_krainy.py "assets/oryginaly/Magiczna jaskinia kryształów z lśniącą rzeką.png" --kraina 2 --trawa 786 --kafelek 64 --kamienie 850 --koniec 941 --lustro

--trawa     wiersz obrazka, w którym zaczyna się powierzchnia trawy (tu kończy się tło),
--kamienie  wiersz, w którym kończy się pas trawy i zaczynają kamienie (frędzle schodzą niżej),
--koniec    ostatni wiersz z kamieniami, który ma sens brać (niżej robi się już czarno).
--kafelek   ile pikseli obrazka to 1 kafelek gry; wtedy wierzch = [trawa, trawa+kafelek],
            a wnętrze = [kamienie, kamienie+kafelek] (dla dużych obrazków z dużymi kamieniami).
--lustro    tło sklejone z lustrzanym odbiciem (gdy brzegi obrazka do siebie nie pasują).
--chmury    ziemia z chmur: puszysty wierzch i spód, bez ciemnych linii między rzędami.
--usun-w-odbiciu "x,y x,y ..."  przy --lustro: obiekt w tym wielokącie (np. wieloryb) znika
            z lustrzanej kopii – w tle występuje tylko raz.
--usun-poziomo   przy --usun-w-odbiciu: zamalowanie przejściem poziomym (niebo o zachodzie).
--wytnij X0 X1  tło tylko z części obrazka między kolumnami X0 i X1 (pomija elementy przy brzegach).
--przejscie N   lewa i prawa krawędź tła łączone płynnym przejściem na N pikselach.
--wnetrze RRGGBB FAKTURA  wnętrze ziemi w jednym kolorze z delikatną fakturą (np. chmury: b4ade6 0.6).
--stonuj NASYCENIE JASNOSC  przygaszenie tła, np. 0.65 0.8 (1 1 = bez zmian); ziemi nie zmienia.
Wymaga: python -m pip install pillow numpy
"""
import argparse
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('src')
ap.add_argument('--kraina', type=int, required=True)
ap.add_argument('--trawa', type=int, required=True)
ap.add_argument('--kamienie', type=int, required=True)
ap.add_argument('--koniec', type=int, required=True)
ap.add_argument('--kafelek', type=int, default=0,
                help='ile pikseli obrazka to jeden kafelek gry (domyślnie: wysokość pasa trawy)')
ap.add_argument('--wytnij', type=int, nargs=2, metavar=('X0', 'X1'),
                help='tło tylko z kolumn X0..X1 (np. żeby pominąć elementy przy brzegach)')
ap.add_argument('--przejscie', type=int, default=0,
                help='połącz lewą i prawą krawędź tła płynnym przejściem na tylu pikselach')
ap.add_argument('--obetnij', type=int, default=0,
                help='ile pikseli uciąć z góry i z boków (np. jasna linia na skraju obrazka)')
ap.add_argument('--fredzle-kolor', dest='fredzle_kolor', action='store_true',
                help='frędzle trawy w dowolnym kolorze: rozpoznawane po różnicy między trawą a kamieniami')
ap.add_argument('--chmury', action='store_true',
                help='ziemia z chmur: puszysty wierzch (jasne chmury oddzielone od tła), '
                     'puszysty spód zamiast frędzli, bez ciemnych linii między rzędami')
ap.add_argument('--usun-w-odbiciu', dest='usun', default='',
                help='przy --lustro: wielokąt "x,y x,y ..." (współrzędne obrazka) – ten obiekt znika '
                     'z lustrzanej kopii i zastępuje go niebo (np. żeby wieloryb był tylko raz)')
ap.add_argument('--usun-poziomo', dest='usun_poziomo', action='store_true',
                help='przy --usun-w-odbiciu: zamaluj przejściem między kolorami po bokach (np. słońce na tle zachodu)')
ap.add_argument('--obloki', default='',
                help='przy --usun-w-odbiciu: przenieś obłoczki w puste niebo, "x0,y0,x1,y1:x,y,skala ..." '
                     '(prostokąt źródła : lewy górny róg celu i powiększenie; ujemna skala = odbicie)')
ap.add_argument('--lustro', action='store_true',
                help='tło sklejone z lustrzanym odbiciem – gdy lewa i prawa krawędź do siebie nie pasują')
ap.add_argument('--stonuj', type=float, nargs=2, metavar=('NASYCENIE', 'JASNOSC'),
                help='przygaszenie samego tła: mnożnik nasycenia i jasności, np. 0.65 0.8')
ap.add_argument('--wnetrze', nargs=2, metavar=('RRGGBB', 'FAKTURA'),
                help='przemaluj wnętrze ziemi na kolor RRGGBB; FAKTURA 0–1 = jak mocno zostawić wzór (np. b9b0e6 0.6)')
args = ap.parse_args()

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
img = Image.open(args.src).convert('RGB')
if args.obetnij:
    img = img.crop((args.obetnij, 0, img.width - args.obetnij, img.height))
W, H = img.size
a = np.asarray(img).astype(np.float32)
L = args.kraina
OUT = 64          # kafelek 32 px w grze, zapisany w 2× rozdzielczości
N = 8             # ile różnych kafelków w pasku


def seamless_x(arr, overlap):
    """Zszywa lewą i prawą krawędź płynnym przejściem (obraz traci `overlap` kolumn)."""
    w = arr.shape[1] - overlap
    out = arr[:, :w].copy()
    t = np.linspace(0, 1, overlap)[None, :, None]
    out[:, :overlap] = arr[:, w:w + overlap] * (1 - t) + arr[:, :overlap] * t
    return out


def seamless_y(arr, overlap):
    return np.transpose(seamless_x(np.transpose(arr, (1, 0, 2)), overlap), (1, 0, 2))


# ---------------- 1) tło: wszystko nad powierzchnią trawy (z małym zapasem na krzaki)
bg = img.crop((0, args.obetnij, W, args.trawa))
if args.wytnij:
    bg = bg.crop((args.wytnij[0], 0, args.wytnij[1], args.trawa))
if args.przejscie:
    arr = seamless_x(np.asarray(bg).astype(np.float32), args.przejscie)
    bg = Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGB')
def erase_to_sky(img_rgb, polygon, edge_only=False):
    """Zamalowuje wielokąt gładkim kolorem nieba (i obłoczkami z --obloki) z miękką krawędzią.
    Przy --usun-poziomo: w każdym wierszu płynne przejście między kolorem tuż na lewo i na prawo
    od wielokąta (dobre dla nieba o zachodzie, gdzie kolor zmienia się z wysokością)."""
    arr = np.asarray(img_rgb).astype(np.float32)
    h, w = arr.shape[:2]
    mimg = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mimg).polygon(polygon, fill=255)
    mimg = mimg.filter(ImageFilter.MaxFilter(21))
    m = np.asarray(mimg) > 0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    if args.usun_poziomo:
        fillc = arr.copy()
        for y in range(h):
            xs = np.where(m[y])[0]
            if len(xs):
                x0, x1 = max(0, xs[0] - 3), min(w - 1, xs[-1] + 3)
                t = np.linspace(0, 1, x1 - x0 + 1)[:, None]
                fillc[y, x0:x1 + 1] = arr[y, x0] * (1 - t) + arr[y, x1] * t
        rows_img = fillc
    else:
        # gładki model nieba: kolor zależny od wysokości, z czystego nieba tuż przed wielokątem
        # (wielomian 3. stopnia, jaśniejsze chmury odrzucane) – bez poziomych pasów
        x0 = int(min(p[0] for p in polygon)); y1 = int(max(p[1] for p in polygon)) + 20
        ys, xs = np.mgrid[0:y1, max(0, x0 - 170):max(1, x0 - 14)]
        ys, xs = ys.ravel()[::5], xs.ravel()[::5]
        ok = ~m[ys, xs]; ys, xs = ys[ok], xs[ok]
        basis = lambda y: np.stack([y ** 0, y, y * y, y ** 3], -1)
        B, V = basis(ys / h), arr[ys, xs]
        med = np.array([np.median(V[np.abs(ys - y) < 6], axis=0) if (np.abs(ys - y) < 6).any() else [0, 0, 0] for y in range(y1)])
        keep = (V - med[ys]).mean(1) < 10
        for _ in range(6):
            co = np.linalg.lstsq(B[keep], V[keep], rcond=None)[0]
            d = (V - B @ co).mean(1)
            keep = (d < 9) & (d > -14)
        model = np.repeat((basis(np.minimum(np.arange(h), y1) / h) @ co)[:, None, :], w, 1).astype(np.float32)
        rows_img = model + np.random.default_rng(4).normal(0, 1.1, (h, w, 1))      # ziarno jak w ilustracji
        for spec in ([] if edge_only else args.obloki.split()):
            src, dst = spec.split(':')
            x0, y0, x1, y1 = map(int, src.split(',')); tx, ty, sc = map(float, dst.split(','))
            patch = arr[y0:y1, x0:x1]
            cover = np.clip(((patch - model[y0:y1, x0:x1]).mean(2) - 7) / 38, 0, 1)      # ile chmury jest w pikselu
            hh, ww = cover.shape
            edge = np.minimum(np.minimum(np.arange(ww), np.arange(ww)[::-1])[None, :], np.minimum(np.arange(hh), np.arange(hh)[::-1])[:, None])
            cover *= np.clip(edge / 14, 0, 1)
            size = (int(ww * abs(sc)), int(hh * abs(sc)))
            patch = np.maximum(patch - model[y0:y1, x0:x1], 0)           # o ile chmura jest jaśniejsza od swojego nieba
            lift = Image.fromarray(np.dstack([patch, cover * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
            if sc < 0: lift = lift.transpose(Image.FLIP_LEFT_RIGHT)
            lift = np.asarray(lift.resize(size, Image.LANCZOS)).astype(np.float32)
            tx, ty = int(tx), int(ty); c = lift[..., 3:] / 255 * 0.85
            rows_img[ty:ty + size[1], tx:tx + size[0]] = rows_img[ty:ty + size[1], tx:tx + size[0]] + lift[..., :3] * c
    alpha = np.asarray(mimg.filter(ImageFilter.GaussianBlur(12))).astype(np.float32) / 255
    alpha = np.clip(alpha * 1.6, 0, 1)
    if edge_only:
        # tylko przy prawej krawędzi (oś lustra): obiekt łagodnie rozpływa się w niebie
        ramp = np.clip(1 - (w - 1 - np.arange(w)) / 140.0, 0, 1) ** 1.3
        alpha = alpha * ramp[None, :]
    alpha = alpha[..., None]
    out = arr * (1 - alpha) + rows_img * alpha
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGB')


if args.lustro:
    mirror_src = bg
    if args.usun:
        x_off = args.wytnij[0] if args.wytnij else 0
        poly = [(float(p.split(',')[0]) - x_off, float(p.split(',')[1])) for p in args.usun.split()]
        mirror_src = erase_to_sky(bg, poly)               # w kopii: obiekt znika całkiem
        bg = erase_to_sky(bg, poly, edge_only=True)       # w oryginale: tylko końcówka przy osi
    both = Image.new('RGB', (bg.width * 2, bg.height))
    both.paste(bg, (0, 0))
    both.paste(mirror_src.transpose(Image.FLIP_LEFT_RIGHT), (bg.width, 0))
    bg = both
if args.stonuj:
    from PIL import ImageEnhance
    bg = ImageEnhance.Color(bg).enhance(args.stonuj[0])
    bg = ImageEnhance.Brightness(bg).enhance(args.stonuj[1])
bg.save(os.path.join(root, f'bg{L}.png'), optimize=True)
print(f'tło: bg{L}.png {bg.size}')

def grass_score(px):
    """0 = kamień, 1 = trawa: prosta (LDA) między kolorem spodu trawy a kolorem kamieni."""
    gh = args.kafelek or (args.kamienie - args.trawa)
    A = a[args.trawa + gh // 2:args.trawa + gh * 3 // 4].reshape(-1, 3)
    B = a[args.kamienie + (args.koniec - args.kamienie) // 2:args.koniec].reshape(-1, 3)
    axis = np.linalg.solve(np.cov(A.T) + np.cov(B.T) + np.eye(3) * 4, A.mean(0) - B.mean(0))
    lo, hi = B.mean(0) @ axis, A.mean(0) @ axis
    return np.clip(((px @ axis - lo) / (hi - lo) - 0.2) / 0.25, 0, 1)


# ---------------- 2) wierzch ziemi: pas trawy + frędzle (frędzle tylko tam, gdzie są zielone)
grass_h = args.kafelek or (args.kamienie - args.trawa)  # ile wierszy źródła = 1 kafelek wierzchu
fringe_h = round(grass_h * 0.4)                       # ile frędzli pod spodem
src_w = grass_h * N                                   # N kafelków szerokości (pas trawy = 1 kafelek wysokości)
ov = max(4, src_w // 3)
x0 = 0                                                # pasek z całej szerokości obrazka
top = a[args.trawa:args.kamienie + fringe_h, x0:x0 + src_w + ov]
top = seamless_x(top, ov)
alpha = np.ones(top.shape[:2], np.float32)
r, g, b = top[..., 0], top[..., 1], top[..., 2]
if args.chmury:
    # wierzch: jasne (kremowe) chmury zostają, ciemniejsze chmury tła za nimi – przezroczyste
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    edge = grass_h // 3
    alpha[:edge] = np.clip((lum[:edge] - 214) / 16, 0, 1)
    # spód: zaokrąglone kłęby (powtarzalne co pół kafelka, więc bez szwów)
    fh = top.shape[0] - grass_h
    xs = np.arange(top.shape[1])
    per = grass_h / 2
    depth = fh * (0.35 + 0.65 * np.abs(np.sin(np.pi * xs / per)) ** 0.6)
    rows = np.arange(fh)[:, None]
    alpha[grass_h:] = np.clip((depth[None, :] - rows) / 2.5, 0, 1)
elif args.fredzle_kolor:
    from scipy import ndimage
    grassy = grass_score(top)
    solid = grassy > 0.5
    solid[:grass_h] = True
    lab, _ = ndimage.label(solid)                         # tylko frędzle połączone z trawą
    drip = ndimage.gaussian_filter((lab == lab[0, 0]).astype(np.float32), 0.6)[grass_h:]
    alpha[grass_h:] = drip * np.clip((drip.shape[0] - np.arange(drip.shape[0])) / (drip.shape[0] * 0.4), 0, 1)[:, None]
    # resztki kwiatków uciętych górną krawędzią: zastąp kolorem trawy z tego samego wiersza
    k = grass_h * 2 // 5
    med = np.median(top[:k], axis=1, keepdims=True)
    off = ndimage.binary_dilation(np.abs(top[:k] - med).max(2) > 42, iterations=2).astype(np.float32)
    off = ndimage.gaussian_filter(off, 1.0)[..., None]
    top[:k] = top[:k] * (1 - off) + med * off
else:
    green = np.clip((g - np.maximum(r, b) * 0.85 - 18) / 30, 0, 1)   # jak bardzo piksel jest „trawiasty”
    alpha[grass_h:] = green[grass_h:]                                # pod pasem trawy zostają tylko frędzle
rgba = np.dstack([top, alpha * 255]).clip(0, 255).astype(np.uint8)
out_h = round(OUT * N * top.shape[0] / src_w)
Image.fromarray(rgba, 'RGBA').resize((OUT * N, out_h), Image.LANCZOS).save(
    os.path.join(root, f'tile{L}_top.png'), optimize=True)
print(f'wierzch: tile{L}_top.png {OUT * N}x{out_h} ({N} kafelki + frędzle)')

# ---------------- 3) wnętrze ziemi: pasek kamieni (1 kafelek wysokości, N kafelków szerokości)
if args.kafelek:
    st_y0 = args.kamienie                             # pas kamieni podany wprost
    band_h = min(args.kafelek, args.koniec - st_y0)
else:
    st_y0 = args.kamienie + fringe_h
    band_h = args.koniec - st_y0                      # wysokość pasa kamieni w źródle = 1 kafelek
ovy = band_h // 3 if args.chmury and st_y0 + band_h + band_h // 3 <= H else 0
stone = a[st_y0:st_y0 + band_h + ovy].copy()
if args.fredzle_kolor:                                # frędzle nie mogą wisieć w każdym rzędzie kamieni
    from scipy import ndimage
    g_ = ndimage.gaussian_filter(ndimage.grey_dilation(grass_score(stone), size=(3, 3)), 0.8)[..., None]
    stone = stone * (1 - g_) + np.percentile(stone.reshape(-1, 3), 12, axis=0) * g_
# źródło ciemnieje ku dołowi – wyrównaj jasność wierszy do średniej
row_mean = stone.mean(axis=(1, 2), keepdims=True)
stone = stone * (stone.mean() / np.maximum(row_mean, 1))
if ovy:
    stone = seamless_y(stone, ovy)                    # chmury: rzędy łączą się płynnie (bez linii)
src_w = min(W - 8, band_h * N)
ov = band_h // 2
stone = seamless_x(stone[:, :src_w + ov] if src_w + ov <= W else stone[:, :W], ov)
img_out = Image.fromarray(stone.clip(0, 255).astype(np.uint8), 'RGB').resize((OUT * N, OUT), Image.LANCZOS)
# delikatnie przyciemnione górne i dolne wiersze – styk rzędów wygląda jak warstwy skały
arr = np.asarray(img_out).astype(np.float32)
fade = np.ones(OUT, np.float32)
if not args.chmury:
    fade[:3] = [0.55, 0.75, 0.9]
    fade[-3:] = [0.9, 0.75, 0.55]
arr *= fade[:, None, None]
if args.wnetrze:
    # przemaluj wnętrze na podany kolor (zostaje tylko delikatna faktura jasności) – np. żeby
    # ziemia z chmur łączyła się kolorem z dołem wierzchu, bez widocznej granicy i powtórzeń
    col = np.array([int(args.wnetrze[0][i:i + 2], 16) for i in (0, 2, 4)], np.float32)
    lum = arr.mean(2, keepdims=True)
    tex = (lum - lum.mean()) / max(lum.std(), 1)            # faktura: -/+ wokół 0
    arr = col[None, None, :] * (1 + tex * 0.06 * float(args.wnetrze[1]))
Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGB').save(os.path.join(root, f'tile{L}.png'), optimize=True)
print(f'wnętrze: tile{L}.png {OUT * N}x{OUT} ({N} kafelków)')
