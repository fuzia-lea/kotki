GRAFIKI DO GRY „Kotek zje smaczki, czy dostanie sraczki”
=========================================================

Wrzuć tu pliki PNG o podanych nazwach. Każdy plik jest opcjonalny:
jeśli go nie ma, gra rysuje własny kształt zastępczy. Możesz więc
dodawać grafiki po kolei i od razu sprawdzać efekt (odśwież stronę F5).

Używaj przezroczystego tła (PNG z kanałem alfa).

KOTY – arkusz klatek ułożonych POZIOMO, każda klatka kwadratowa
(np. 64×64, czyli cały plik 320×64 dla 5 klatek). Kot patrzy W PRAWO.
  cat_szprotek.png
  cat_fuzia.png
  cat_klaczek.png
Kolejność klatek:
  1. stoi   2. biegnie   3. skacze   4. ma sraczkę   5. siedzi w kuwecie
Jeśli plik ma mniej klatek (np. jedną), brakujące stany użyją klatki 1.
Gra sama skaluje kota – w każdej krainie jest większy.

OBIEKTY (sugerowane wymiary, gra przeskaluje):
  tile1.png … tile4.png         – wnętrze ziemi w krainie 1–4 (może być paskiem kilku kafelków)
  tile1_top.png … tile4_top.png – wierzch ziemi (trawa itp.; może być wyższy – nadmiar zwisa niżej)
  tile.png       – wspólny kafelek ziemi, jeśli nie ma wersji dla krainy
  treat.png      – smaczek: rybka w kuli (gra rysuje kulę ok. 28 px szerokości)
  treat_fish.png – sama rybka – po pęknięciu kuli leci do pyszczka kotka
  rotten.png     – zepsuta rybka w kuli (ze smużkami; muszkę gra dorysuje sama)
  rotten_fish.png – sama zepsuta rybka
  shard1.png … shard5.png – odłamki pękającej kuli
                 (wszystkie w tej samej skali co treat.png – tak zapisuje je smaczki.py)
  litter.png     – kuweta (gra rysuje 44 px szerokości przy najmniejszym kocie i powiększa ją razem z kotem)
  litter_front.png – sama przednia ścianka kuwety – rysowana przed kotem, który siedzi w środku
  poop.png       – kupka zostawiana, gdy kot nie zdąży do kuwety (dowolny rozmiar,
                   proporcje ok. 3:2; muszkę i smużki gra dorysuje sama)
  rune1_off.png … rune5_off.png – kamień runiczny zgaszony w krainie 1–5
  rune1_on.png  … rune5_on.png  – kamień runiczny zapalony w krainie 1–5
                 (dowolny rozmiar, gra skaluje do wysokości ok. 42 px;
                  rune_off.png / rune_on.png – wspólne, jeśli nie ma wersji dla krainy)
  wisp.png       – duszek: pasek 5 kwadratowych klatek (patrzy w prawo): 1,2 lot · 3,5 straszenie w miejscu · 4 uśpiony
                 (pojedynczy obrazek też zadziała – bez animacji)
  mushroom1.png … mushroom10.png – różne grzybki (dowolny rozmiar, gra skaluje);
                 które chodzą w której krainie: pole `grzybki` w js/levels.js
  mushroom.png   – wspólny grzybek, gdy nie ma wersji numerowanych
  thorns.png     – ciernie: długie poziome pnącze (sąsiednie pola ^ dostają jeden wspólny kawałek)
  puddle.png     – bagno (magiczna kałuża ~): szeroki obrazek – maź na dole, opary nad nią;
                 sąsiednie pola ~ dostają jedno wspólne bagno, opary falują

TŁA KRAIN – obraz o wysokości 360 px (lub większej, w tych proporcjach),
przewija się w poziomie i powtarza:
  bg1.png – Zaczarowany Las
  bg2.png – Kryształowe Jaskinie
  bg3.png – Ruiny Zamku
  bg4.png – Zamek w Chmurach
  bg5.png – Kraina Zachodzącego Słońca

POPRAWIANIE GRAFIKI KOTA
Jeśli grafika ma narysowaną szachownicę zamiast prawdziwej przezroczystości
albo klatki nie są kwadratowe, użyj skryptu (5 póz w jednym rzędzie, jak w cat_klaczek):
  python narzedzia/popraw_kota.py assets/oryginaly/cat_fuzia.png assets/cat_fuzia.png
Dopisz  --osobno assets/poop.png  aby wyciąć z klatek osobne elementy (np. kupkę)
i zapisać je jako osobny plik.
(wymaga: python -m pip install pillow numpy scipy)
Oryginały trzymaj w assets/oryginaly/.

INNY KOLOR KOTA / ŚWIECĄCE OCZY
Wszystkie trzy koty powstają z bazy assets/oryginaly/cat_klaczek_baza.png
(Kłaczek z niebieskimi oczami – skrypt rozpoznaje oczy po kolorze niebieskim):
  python narzedzia/kolor_kota.py assets/oryginaly/cat_klaczek_baza.png assets/cat_klaczek.png --futro bez --oczy 4dff6a --kot klaczek --swiecenie 1.3
  python narzedzia/kolor_kota.py assets/oryginaly/cat_klaczek_baza.png assets/cat_szprotek.png --futro szary --oczy ffd23a --kot szprotek --swiecenie 1.3
  python narzedzia/kolor_kota.py assets/oryginaly/cat_klaczek_baza.png assets/cat_fuzia.png --futro czarny --oczy b65cff --kot fuzia --swiecenie 1.4 --szczegoly 1.3
Skrypt zapisuje też pozycje oczu do js/oczy_kotow.js – gra rysuje tam pulsujące światło.
Nowa grafika Kłaczka: najpierw popraw_kota.py do assets/oryginaly/cat_klaczek_baza.png,
potem uruchom powyższe trzy polecenia.

KAMIENIE RUNICZNE Z ARKUSZA
Arkusz 8 kamieni (2 rzędy × 4, w każdej parze: zgaszony, zapalony) tnie i koloruje skrypt:
  python narzedzia/runy.py "assets/oryginaly/Osiem Kamiennych Run Magii.png"
Lewa górna para = Ruiny Zamku, prawa górna = Zamek w Chmurach,
lewa dolna = Zaczarowany Las, prawa dolna = Kryształowe Jaskinie.
Kolory świecenia: Las złoty, Jaskinie turkusowy, Ruiny pomarańczowy, Chmury różowy,
Zachód Słońca błękitny (ten sam kamień co Ruiny).
Zmiana koloru: LANDS w narzedzia/runy.py oraz RUNE_COLORS w js/entities.js.

GRZYBKI Z ARKUSZA
Arkusz z grzybami (z przezroczystym tłem) tnie skrypt:
  python narzedzia/grzybki.py "assets/oryginaly/Kolorowa kolekcja magicznych grzybów.png"
Numeracja rzędami od lewej: górny rząd 1–5, dolny 6–10.
Przypisanie do krain (js/levels.js, pole grzybki – kolejne grzybki od lewej):
  Las [5, 4, 9]   Jaskinie [2, 10, 8]   Ruiny [1, 7, 6]   Chmury [3, 8, 5, 6]   Zachód [2, 9, 10, 1]

KUWETA Z KLATKI „KOT W KUWECIE”
Pusta kuweta wycięta z 5. klatki arkusza kota (środek zasłonięty przez kota jest odtwarzany):
  python narzedzia/kuweta.py assets/oryginaly/cat_klaczek_baza.png
Zapisuje litter.png i litter_front.png. Z kolei kolor_kota.py usuwa kuwetę z 5. klatki kotów
(zostaje sam siedzący kot), a gra rysuje: tył kuwety -> kot -> przednia ścianka.
Wymiary kuwety w klatce są w narzedzia/kuweta_maska.py (i LITTER_IN_FRAME w js/entities.js).
Opcja --z-kuweta w kolor_kota.py zostawia kuwetę w klatce.

SMACZKI Z ARKUSZA (rybki w kulach)
Arkusz w jednym rzędzie: rybka w kuli, sama rybka, odłamki kuli, zepsuta rybka w kuli,
sama zepsuta rybka (przezroczyste tło) – tnie skrypt:
  python narzedzia/smaczki.py "assets/oryginaly/Kolorowe ikony rybek i akwariów.png"

DUSZKI Z ARKUSZA
5 duszków w rzędzie (lot, lot, straszenie, smutny/uśpiony, straszenie) tnie skrypt:
  python narzedzia/duszki.py "assets/oryginaly/Zestaw pięciu upiornych duszków gry.png"

BAGNO Z ILUSTRACJI
  python narzedzia/bagno.py "assets/oryginaly/Toksyczne bagnisko neonowej mazi.png"
(wypisuje SWAMP_POOL_TOP – granicę oparów i mazi; przy innej grafice wpisz ją w js/entities.js)

CIERNIE Z ILUSTRACJI PNĄCZA
Grafikę kolczastego pnącza (z przezroczystym tłem) przycina skrypt:
  python narzedzia/ciernie.py "assets/oryginaly/Kolczasta zielona winorośl do gry.png"
Grupa 3 pól ^ pokazuje całe pnącze z zawijasami, krótsza – środkowy kawałek z wygaszonymi końcami.
Pnącze jest odwrócone do góry nogami; --bez-odwracania zostawia je jak w oryginale.

TŁO I ZIEMIA Z ILUSTRACJI KRAINY
Z ilustracji z ziemią na dole (np. las-tło.jpg) skrypt robi tło + kafelki ziemi:
  python narzedzia/tlo_krainy.py "assets/oryginaly/las-tło.jpg" --kraina 1 --trawa 356 --kamienie 390 --koniec 446
--trawa = wiersz, gdzie zaczyna się powierzchnia trawy; --kamienie = koniec pasa trawy;
--koniec = ostatni sensowny wiersz kamieni. Wynik: bg1.png, tile1_top.png, tile1.png.
Zaczarowany Las – 5 poziomów (zestawy 1, 6, 7, 8, 9; las-tło.jpg to poprzednia wersja):
  python narzedzia/tlo_krainy.py "assets/oryginaly/Zaczarowany las i ruiny wśród mgieł.png" --kraina 1 --trawa 750 --kamienie 812 --koniec 936 --przejscie 90 --obetnij 2 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/las_zielono_turkusowy.png" --kraina 6 --trawa 390 --kamienie 420 --koniec 462 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/las_jesienny.png" --kraina 7 --trawa 373 --kamienie 403 --koniec 462 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/las_fioletowy.png" --kraina 8 --trawa 390 --kamienie 420 --koniec 462 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/las_blekitny.png" --kraina 9 --trawa 373 --kamienie 403 --koniec 462 --przejscie 45 --obetnij 3 --fredzle-kolor
  (--fredzle-kolor = trawa w dowolnym kolorze, --obetnij usuwa jasną linię na skraju)
Kryształowe Jaskinie, poziomy 2–5 (zestawy 10–13):
  python narzedzia/tlo_krainy.py "assets/oryginaly/jaskinia_lodowa.png" --kraina 10 --trawa 400 --kamienie 434 --koniec 466 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/jaskinia_ogrody.png" --kraina 11 --trawa 400 --kamienie 434 --koniec 466 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/jaskinia_bursztynowa.png" --kraina 12 --trawa 400 --kamienie 434 --koniec 466 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/jaskinia_glebiny.png" --kraina 13 --trawa 400 --kamienie 434 --koniec 466 --przejscie 45 --obetnij 3 --fredzle-kolor
Ruiny Zamku, poziomy 2–5 (zestawy 14–17):
  python narzedzia/tlo_krainy.py "assets/oryginaly/ruiny_dziedziniec.png" --kraina 14 --trawa 388 --kamienie 420 --koniec 464 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/ruiny_ogrody.png" --kraina 15 --trawa 387 --kamienie 419 --koniec 464 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/ruiny_zegary.png" --kraina 16 --trawa 409 --kamienie 440 --koniec 464 --przejscie 45 --obetnij 3 --fredzle-kolor
  python narzedzia/tlo_krainy.py "assets/oryginaly/ruiny_pelnia.png" --kraina 17 --trawa 401 --kamienie 432 --koniec 464 --przejscie 45 --obetnij 3 --fredzle-kolor
Zamek w Chmurach, poziomy 2–5 (zestawy 18–21; zimowe tło najpierw zamienione w noc):
  python narzedzia/noc.py "wzory-krain/chmurne wyspy/5_ucieczka_przez_burze.png" assets/oryginaly/chmury_sniezyca.png --trawa 375
  python narzedzia/tlo_krainy.py assets/oryginaly/chmury_ogrody.png --kraina 18 --trawa 376 --kamienie 409 --koniec 464 --lustro --obetnij 4 --fredzle-kolor
  python narzedzia/tlo_krainy.py assets/oryginaly/chmury_mosty.png --kraina 19 --trawa 397 --kamienie 429 --koniec 464 --lustro --obetnij 4 --fredzle-kolor
  python narzedzia/tlo_krainy.py assets/oryginaly/chmury_port.png --kraina 20 --trawa 397 --kamienie 429 --koniec 464 --lustro --obetnij 4 --fredzle-kolor
  python narzedzia/tlo_krainy.py assets/oryginaly/chmury_sniezyca.png --kraina 21 --trawa 374 --kamienie 409 --koniec 464 --lustro --obetnij 4 --fredzle-kolor
Widmowy smok (dragon.png, 4 klatki 768x512, wyrównane do obroży):
  python narzedzia/smok.py assets/oryginaly/smok.png
Menu i zakończenie: bg_menu.png = kopia assets/oryginaly/menu_drzewo.png (1672x941, bez kafelków).
Jaskinia (duży obrazek, duże kamienie, brzegi nie pasują – stąd --kafelek i --lustro):
  python narzedzia/tlo_krainy.py "assets/oryginaly/Magiczna jaskinia kryształów z lśniącą rzeką.png" --kraina 2 --trawa 786 --kafelek 64 --kamienie 850 --koniec 941 --lustro --stonuj 0.65 0.8
  (--stonuj NASYCENIE JASNOSC przygasza samo tło; 1 1 = oryginalne kolory)
Ruiny Zamku:
  python narzedzia/tlo_krainy.py "assets/oryginaly/Złote ruiny z błękitnym portalem.png" --kraina 3 --trawa 814 --kafelek 64 --kamienie 870 --koniec 941 --wytnij 460 1400 --przejscie 160
  (--wytnij pomija łuk po lewej i filar po prawej, --przejscie płynnie łączy krawędzie)
Zamek w Chmurach (ziemia z chmur, wieloryb tylko raz – usuwany z lustrzanej kopii):
  python narzedzia/tlo_krainy.py "assets/oryginaly/Baśniowe królestwo chmur o zachodzie słońca.png" --kraina 4 --trawa 796 --kafelek 60 --kamienie 846 --koniec 941 --lustro --chmury --usun-w-odbiciu "1012,135 1060,105 1200,98 1290,86 1380,76 1505,86 1522,118 1560,152 1645,146 1672,165 1650,258 1600,288 1520,258 1450,268 1440,300 1452,372 1395,378 1330,322 1250,312 1232,345 1200,358 1130,345 1120,300 1060,240 1008,198" --obloki "560,0,825,84:1190,190,-1.25 1190,0,1390,88:1060,130,0.8" --stonuj 0.65 0.8 --wnetrze b2ace8 0.8
  (--wnetrze: wnętrze ziemi w kolorze dołu chmur – bez widocznej granicy pod wierzchem)
Kraina Zachodzącego Słońca (słońce tylko raz; ziemia rysowana osobnym skryptem):
  python narzedzia/tlo_krainy.py "wzory-krain/kraina zachodzącego słońca/kraina zachodzącego słońca.jpg" --kraina 5 --trawa 868 --kamienie 900 --koniec 940 --lustro --usun-w-odbiciu "830,602 830,548 900,538 980,538 1050,548 1050,602" --usun-poziomo
  python narzedzia/ziemia_sylwetka.py --kraina 5 --kolor 17143f --brzeg 2d2370 --poswiata 6fd8ff
  (drugie polecenie MUSI być po pierwszym – nadpisuje kafelki ziemi ciemną sylwetką ze świecącym brzegiem)
Kraina Zachodzącego Słońca, poziomy 2–5 (zestawy 22–25; słońce tylko raz):
  python narzedzia/tlo_krainy.py assets/oryginaly/zachod_hustawki.png --kraina 22 --trawa 418 --kamienie 438 --koniec 466 --lustro --obetnij 4 --fredzle-kolor --usun-w-odbiciu "440,257 440,225 460,206 487,203 514,208 536,228 536,252 510,257" --usun-poziomo
  python narzedzia/ciepla_trawa.py assets/tile22_top.png
  python narzedzia/tlo_krainy.py assets/oryginaly/zachod_gwiazdy.png --kraina 23 --trawa 418 --kamienie 441 --koniec 466 --lustro --obetnij 4 --fredzle-kolor
  python narzedzia/tlo_krainy.py assets/oryginaly/zachod_slonce.png --kraina 24 --trawa 410 --kamienie 431 --koniec 466 --lustro --obetnij 4 --fredzle-kolor --usun-w-odbiciu "342,226 338,195 360,166 397,158 434,166 456,195 456,232 430,240 380,240" --usun-poziomo
  python narzedzia/tlo_krainy.py assets/oryginaly/zachod_noc.png --kraina 25 --trawa 410 --kamienie 431 --koniec 466 --lustro --obetnij 4 --fredzle-kolor
Dla innej krainy zmień --kraina i odczytaj wiersze z jej obrazka.
