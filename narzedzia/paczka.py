"""Buduje paczkę konkursową: python narzedzia/paczka.py
Wynik: wydanie/kotek/ (gotowa gra) i wydanie/kotek.zip. Zawiera tylko pliki potrzebne do gry:
bez oryginałów, narzędzi i notatek. Tła PNG są zamieniane na lżejszy WebP.
"""
import re, shutil, zipfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'wydanie' / 'kotek'
ZIP = ROOT / 'wydanie' / 'kotek.zip'

if OUT.exists():
    shutil.rmtree(OUT)          # folder tworzony wyłącznie przez ten skrypt
(OUT / 'assets').mkdir(parents=True)
(OUT / 'js').mkdir()

html = (ROOT / 'index.html').read_text(encoding='utf8')
shutil.copy(ROOT / 'index.html', OUT)
shutil.copy(ROOT / 'style.css', OUT)
for name in re.findall(r'src="js/(\w+\.js)"', html):
    shutil.copy(ROOT / 'js' / name, OUT / 'js')

src = (OUT / 'js' / 'assets.js').read_text(encoding='utf8')
line = "const BG_EXT = 'png';"
assert src.count(line) == 1, 'nie znaleziono BG_EXT w js/assets.js'
(OUT / 'js' / 'assets.js').write_text(src.replace(line, "const BG_EXT = 'webp';"), encoding='utf8', newline='\n')

files = re.search(r'const FILES = \[(.*?)\];', src, re.S).group(1)
for name in re.findall(r"'(\w+)'", files):
    png = ROOT / 'assets' / f'{name}.png'
    if name.startswith('bg'):
        Image.open(png).convert('RGB').save(OUT / 'assets' / f'{name}.webp', quality=90, method=6)
    else:
        shutil.copy(png, OUT / 'assets')

# własna muzyka: assets/muzyka/<utwór>.mp3|ogg + autorzy.txt (dopisywani do CZYTAJ.txt)
TRACKS = ['menu', *dict.fromkeys(re.findall(r'muzyka: "(\w+)"', (ROOT / 'js' / 'levels.js').read_text(encoding='utf-8'))), 'final']   # tylko używane
MUSIC = ROOT / 'assets' / 'muzyka'
songs = []
for t in TRACKS:
    f = next((MUSIC / f'{t}.{e}' for e in ('mp3', 'ogg') if (MUSIC / f'{t}.{e}').exists()), None)
    if f:
        (OUT / 'assets' / 'muzyka').mkdir(exist_ok=True)
        shutil.copy(f, OUT / 'assets' / 'muzyka')
        songs.append(f.name)
authors = MUSIC / 'autorzy.txt'
credit = authors.read_text(encoding='utf-8-sig').strip() if authors.exists() else ''
if songs and not credit:
    print('UWAGA: brak assets/muzyka/autorzy.txt – wpisz tam autorów i licencje utworów:', ', '.join(songs))
music_note = 'Dźwięki powstają na żywo w kodzie (Web Audio).' if songs else 'Muzyka i dźwięki powstają na żywo w kodzie (Web Audio).'
if songs and credit:
    music_note += '\n\nMUZYKA\n' + credit

(OUT / 'CZYTAJ.txt').write_text(f'''KOTEK ZJE SMACZKI, CZY DOSTANIE SRACZKI
Baśniowa platformówka w przeglądarce

URUCHOMIENIE
Rozpakuj cały folder i otwórz plik index.html (Chrome, Edge, Firefox lub Safari).
Niczego nie trzeba instalować, internet nie jest potrzebny.

STEROWANIE
Strzałki lub A / D     bieg
Spacja, W lub ↑        skok (dłużej = wyżej)
Shift                  zryw (Szprotek), usypia grzybki
                       zatrzymanie czasu na 4 s, także sraczki (Fuzia)
Przytrzymany skok      szybowanie (Kłaczek)
P lub Esc              pauza
M                      dźwięk
F                      pełny ekran
Działa też pad oraz ekran dotykowy.

O GRZE
Pięć krain, trzy koty z własnymi umiejętnościami i finałowa Wielka Ucieczka do Złotej Kuwety.
Zjadaj smaczki i rośnij, ale uważaj na zepsute: po nich masz 5 sekund, żeby dobiec do kuwety.
W każdej krainie czekają trzy gwiazdki i trzy ukryte złote rybki.

TECHNIKA
Czysty JavaScript i Canvas, bez bibliotek i silnika gry.
{music_note}
''', encoding='utf-8-sig', newline='\r\n')

ZIP.unlink(missing_ok=True)
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in sorted(OUT.rglob('*')):
        if f.is_file():
            z.write(f, Path('kotek') / f.relative_to(OUT))
print(f'{ZIP}  {ZIP.stat().st_size / 1e6:.1f} MB, {sum(1 for f in OUT.rglob("*") if f.is_file())} plików')
