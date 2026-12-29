# Gra „Kotek zje smaczki, czy dostanie sraczki”

Platformówka 2D w przeglądarce. Czysty JS + `<canvas>`, bez bibliotek i bez serwera – uruchamiana dwuklikiem `index.html` (działa z `file://`, więc **bez `fetch()` i modułów ES**; skrypty ładowane zwykłymi `<script>` w kolejności z `index.html`).

Użytkownik pisze po polsku – odpowiadaj po polsku. Przy dłuższej pracy podawaj postęp w procentach. Zmiany fabuły/mechaniki najpierw omów, nie zgaduj.

## Fabuła i zasady (ustalone z użytkownikiem)
- Świat fantasy, tajemniczy ale pozytywny, humor przez motyw sraczki.
- 3 koty do wyboru: **Szprotek** (szary, żółte świecące oczy), **Fuzia** (czarna, fioletowe świecące oczy), **Kłaczek** (rudo-kremowy – grafika użytkownika, zielone świecące oczy).
- Umiejętności: **Szprotek** zryw (Shift/X/K; w trakcie zrywu dotknięcie usypia grzybki, ale nie duszki), **Fuzia** zatrzymanie czasu (te same klawisze; 4 s, odnawia się 8 s – `TIME_STOP`, `TIME_COOLDOWN`; stoją stworki, płyty, kruszące się kamienie, wiatr, chmura, odliczanie sraczki i zegar krainy; dotknięte stworki, także duszki, zasypiają; ciernie, bagno i przepaść nadal groźne; po wpadce moc od razu gotowa; ma być widowiskowa i najatrakcyjniejsza – życzenie użytkownika, wcześniejszy „cień” odrzucony), **Kłaczek** szybowanie (przytrzymany skok). Tylko ułatwiają – każda kraina i każda złota rybka jest osiągalna bez nich (`osiagalnosc.js`).
- **Układ gry (od 2026-12-27):** każda kraina = sekcja: 4 poziomy + 5. poziom **ucieczka** (`escape: true`, `poscig` = prędkość chmury; goni zielona chmura, metą jest Złota Kuweta `G`). Pełny jest Zaczarowany Las (`LEVELS[0..4]`); Kryształowe Jaskinie (`LEVELS[5..9]`) też są pełne (grafiki użytkownika wstawione 2026-12-28); Ruiny Zamku (`LEVELS[10..14]`) mają 5 poziomów; w ucieczce goni **widmowy smok** z niebieskiego ognia (`goni: 'smok'`, grafika użytkownika wstawiona 2026-12-29); pozostałe krainy mają po 1 poziomie (`LEVELS[15..16]`). Po wszystkich sekcjach będzie końcowy boss, którego wymyśli użytkownik. Dawna Wielka Ucieczka usunięta. Kot rośnie dopiero po całej krainie.
- Las (tła „od dnia do nocy”): 1 Zielona Polana (sprężynki), 2 Stare Korzenie (pływające kłody `Log`), 3 Jesienne Ruiny (spadające liście `Leaf`), 4 Fioletowa Gęstwina (grzyby-trampoliny `B`, trzymany skok = wyżej), 5 Ucieczka przez Noc. Fuzia na ciemnych tłach ma poświatę (`ciemno` w THEMES).
- Jaskinie („coraz głębiej pod ziemię”, zatwierdzone 2026-12-27): 1 Kryształowa Grota (kruszące się kamienie, dawna mapa), 2 Lodowa Komora (śliski lód `I`, `level.ice`, `onIce`), 3 Świecące Ogrody (migoczące kryształy `Blink`, dwa rytmy), 4 Bursztynowa Kopalnia (spadające stalaktyty `V`, `Stalactite`: drży 0,6 s, spada i rani, leżący jest stopniem), 5 Ucieczka z Głębin (goni lawina kryształów: `goni: 'lawina'`, `drawAvalanche`; każda kraina ma mieć własny pościg).
- Ruiny (tła wybrane z obrazów użytkownika, `wzory-krain/ruiny zamku`): 1 Złote Ruiny (ruchome płyty, dawna mapa), 2 Zarośnięty Dziedziniec (bramy `Gate`: przycisk na łapkę otwiera na kilka sekund, drugi przycisk za bramą), 3 Ogrody Czarodzieja (latające książki `FlyBook`, ruszają pod kotkiem i wracają), 4 Podniebne Zegary (koła zębate, podesty `Cog`), 5 Ucieczka przy Pełni (goni widmowy smok: `updateDragon`/`drawDragon` w ui.js, stan `G.smok`; leci na wysokości kotka, macha skrzydłami, ryczy ogniem, który sam nie rani; łapie lewy brzeg ekranu; przy Złotej Kuwecie zatyka nos). Nowości zatwierdzone 2026-12-28.
- Muzyka: jedna melodia na krainę, każdy poziom w innym nastroju (wybór A użytkownika). Las: `las`, `las2..las5` (zaakceptowane 2026-12-27). Jaskinie: `jaskinie`, `jaskinie2..5` (zaakceptowane 2026-12-27). Ruiny: `ruiny`, `ruiny2..5` (zaakceptowane 2026-12-28). Utwór `ucieczka` jest nieużywany – czeka na końcowego bossa; `paczka.py` pomija nieużywane utwory.
- Mapa krain (`map`) → ścieżka krainy z poziomami (`path`; kraina z jednym poziomem startuje od razu). Gwiazdki (ukończenie / czas `par` / bez wpadek), 3 ukryte złote rybki na poziom poza ucieczką (`Z`, komplet = korony), 12 odznak. Rekord = suma najlepszych wyników poziomów. Zapis (`v: 3`) trzyma listę stałych kluczy poziomów (`ids`, pole `id` w levels.js, np. `las3`), więc dokładanie poziomów niczego nie przesuwa; nie zmieniaj istniejących `id`.
- Nowe elementy: Las sprężynki `S`, Jaskinie kruszące się kamienie `=`, Ruiny ruchome płyty (`movers`), Chmury wiatr (`winds`), Zachód wszystko naraz.
- 5 krain: 1 Zaczarowany Las, 2 Kryształowe Jaskinie, 3 Ruiny Zamku, 4 Zamek w Chmurach, 5 Kraina Zachodzącego Słońca (finał, najtrudniejsza, 16 smaczków). Cel poziomu: zebrać wymaganą liczbę smaczków → kot rośnie (0,75 → 1 → 1,25 → 1,5 → 1,75 kafelka; pod platformami w krainie 5 min. 3 wolne rzędy) i przechodzi dalej.
- Smaczek = rybka w magicznej kuli: kula pęka, rybka wskakuje kotkowi do pyszczka.
- Zepsuty smaczek → sraczka → **5 s** (`DIARRHEA_TIME` w `js/physics.js`) na dobiegnięcie do kuwety. Zdąży: +50. Nie zdąży: „plum”, zostaje kupka, cofnięcie do kamienia runicznego. Każdy zepsuty smaczek ma kuwetę w pobliżu.
- **Brak serduszek** – każda wpadka (ciernie, kałuża, przepaść, stworek z boku, spóźnienie do kuwety) cofa kota do ostatniego zapalonego kamienia runicznego (−20 pkt). Skok na głowę usypia stworki (+25).
- Runy zapalają się w kolorze krainy: Las złoty, Jaskinie turkusowy, Ruiny pomarańczowy, Chmury różowy, Zachód błękitny (kształt runy jak w Ruinach) (`RUNE_COLORS` w `js/entities.js`).
- Menu i zakończenie mają wspólną scenę `drawMenuScene` (`bg_menu.png`: nocne drzewo smaczków z jedną zepsutą kulą, księżyc z kocimi uszami; kule pulsują, `MENU_ORBS`); tytuł i przyciski stoją między drzewem a księżycem (`MENU_CX`).
- Menu sterowane ↑↓ + Enter/Spacja (Graj / Odznaki / Jak grać / Opcje); przebieg: menu → wybór kota → (wstęp za pierwszym razem) → mapa → plansza → gra → wynik; pauza P/Esc; F = pełny ekran; działa pad; w grze ↑/W/Spacja = skok, ←→/AD = ruch, M = dźwięk.

## Pliki
- `js/assets.js` – lista ładowanych PNG (brak pliku → rysunek zastępczy). Nowe grafiki trzeba dopisać do `FILES`.
- `js/audio.js` – dźwięki Web Audio. `js/input.js` – klawiatura/dotyk (jeden klawisz może dawać kilka akcji).
- `js/save.js` – `store`, `Save` (postęp w localStorage `kotek_postep`), `ACHIEVEMENTS`. `js/music.js` – muzyka w kodzie (`TRACKS`: skala, akordy, melodia 64 ósemki; `setUrgent` przy sraczce). Plik `assets/muzyka/<menu|las|jaskinie|ruiny|chmury|zachod|ucieczka|final>.mp3` (lub `.ogg`) zastępuje melodię z kodu (element `Audio`, działa z `file://`); autorzy i licencje w `assets/muzyka/autorzy.txt`, `paczka.py` dopisuje ich do `CZYTAJ.txt`.
- `js/world.js` – Spring, BounceCap, Log, Leaf, Mover, Crumble, Wind, GoldFish, GoldLitter, `tinted` (przebarwianie PNG), korona. `js/ui.js` – wczytywanie, wstęp, mapa, wynik, odznaki, opcje, zakończenie, podpowiedzi, HUD ucieczki.
- **`js/levels.js` jest w całości generowany** przez `node narzedzia/generuj_mapy.js` (mapy, opisy, podpowiedzi, `par`) – nie edytuj ręcznie.
- `js/levels.js` – mapy ASCII (`#` ziemia, `T` smaczek, `X` zepsuty, `K` kuweta, `R` runa, `W` ognik, `M` grzybek, `^` ciernie, `~` kałuża, `P` start) + `required`, `par`, `grzybki` (numery grafik grzybków od lewej), `sekcja` (kraina: wielkość kota, runa), `land` (zestaw grafiki `bgN`/`tileN`/THEMES: 1–5 krainy, 6–9 poziomy 2–5 Lasu, 10–13 poziomy 2–5 Jaskiń, 14–17 poziomy 2–5 Ruin; w generatorze `land` liczony od 0), `logs`, `leaves`. Generowane przez `narzedzia/generuj_mapy.js`.
- `js/physics.js` – kafelki 32 px, widok 640×360, kolizje AABB.
- `js/entities.js` – Cat (fizyka + proceduralna animacja: galop 2–3,6 kroku/s, wybicie, lądowanie, płynne zawracanie, oddech, siadanie po 4 s), Treat, Poop, Litter, Rune, Mushroom (warianty 1–10), Wisp, przeszkody. `drawEyeGlow` rysuje świecenie oczu z `js/oczy_kotow.js`.
- `js/czas.js` – efekty zatrzymania czasu Fuzi (`G.wave` fala, wyblakły świat, zegar, powidoki). Świat rysuje się według `G.wt` (staje), kot i HUD według `G.t`; w `updatePlay` `wdt` = upływ czasu świata.
- `js/screens.js` – tła, kafelki (`tileN.png`/`tileN_top.png` jako paski 8 kafelków; w THEMES: `fillShift`, `topShift` – podniesienie wierzchu, `fluff` – obłoczki rysowane przed postaciami przez `drawTilesFront` (dryfują), `fillUnder` – wnętrze także pod postrzępionym wierzchem, poza platformami; `roundEnds` – boki ziemi i platform przycięte do puszystych łuków (`puffEdgeClip`/`withRoundEnds`); chmury: −12 / 18 px), menu, HUD.
- `js/game.js` – stany (menu/help/select/card/play/pause/grow/end), logika, kamera, kurz spod łap.

## Grafiki (assets/, oryginały w assets/oryginaly/) i narzędzia (narzedzia/)
Wymagają `python -m pip install pillow numpy scipy`. Dokładne polecenia są w `assets/README.txt`.
- `popraw_kota.py` – usuwa narysowaną szachownicę, tnie 5 póz (stoi, bieg, skok, sraczka/siedzi, kuweta) na klatki 256×256; `--osobno` wycina np. kupkę.
- `kolor_kota.py` – z bazy `assets/oryginaly/cat_klaczek_baza.png` (Kłaczek z NIEBIESKIMI oczami – skrypt rozpoznaje oczy po niebieskim) robi wszystkie 3 koty (`--futro szary|czarny|bez --oczy RRGGBB --kot id`) i zapisuje `js/oczy_kotow.js`.
- `runy.py` – arkusz 8 run → `rune1..4_off/on.png` w kolorach krain.
- `grzybki.py` – arkusz 10 grzybów → `mushroom1..10.png`.
- `smaczki.py` – arkusz rybek w kulach → `treat.png`, `treat_fish.png`, `rotten.png`, `rotten_fish.png`, `shard1..5.png` (wspólna skala; w grze kula = `TREAT_PX` 28 px). Zebranie: `crackTreat` w game.js – kula pęka (odłamki, dźwięk `Sfx.crack`), rybka leci łukiem do pyszczka (`G.pieces`), „chrup” `Sfx.chomp`.
- `kuweta.py` – pusta kuweta z 5. klatki `cat_klaczek_baza.png` → `litter.png` + `litter_front.png` (zasłonięty środek odtworzony). `kolor_kota.py` usuwa kuwetę z klatki 5 kotów (`kuweta_maska.py`, wspólne wymiary; `--z-kuweta` wyłącza). W grze: tył kuwety → kot (`Litter.catBottom`, `LITTER_IN_FRAME`) → `drawFront`. Kuweta rośnie z kotem: szer. 44 + (S−24)·0,75 px.
- `duszki.py` – arkusz 5 duszków → `wisp.png` (pasek klatek 160×160). Wisp: lot tam i z powrotem (klatki 0/1, wygładzony start/hamowanie, pochylenie), na końcach trasy postój i straszenie (2/4), uśpiony (3, przygaszony, Zzz); `WISP_FRAMES`, `WISP_SIZE` 40, `WISP_SPEED` w entities.js.
- `smok.py` – obraz 2×2 na czarnym tle → `dragon.png` (4 klatki 768×512: skrzydła w górze, w dole, ryk, zatkany nos; wyrównane do medalionu na obroży).
- `bagno.py` – bagno → `puddle.png`; grupa `~` = jedno bagno (`drawSwamp`: opary falują paskami powyżej `SWAMP_POOL_TOP`, pęcherzyki). Grupowanie sąsiednich pól (`hz.head`/`runLen`) działa dla cierni i kałuż.
- `ciernie.py` – pnącze z kolcami → `thorns.png`; sąsiednie `^` rysowane jako jedno pnącze (`hz.head`/`runLen` z `parseLevel`, `vineSprite` w entities.js).
- `ziemia_sylwetka.py` – rysuje ziemię-sylwetkę (ciemna masa, świecący brzeg, źdźbła, świecące roślinki, sople pod platformami) → `tileN_top.png`, `tileN.png`; użyta w krainie 5.
- `tlo_krainy.py` – ilustracja krainy → `bgN.png`, `tileN_top.png`, `tileN.png` (opcje `--kafelek`, `--lustro`, `--wytnij`, `--przejscie`, `--chmury`, `--usun-w-odbiciu`, `--stonuj NAS JASN`, `--wnetrze RRGGBB FAKTURA`). Jaskinie i Chmury: tło przygaszone `--stonuj 0.65 0.8`; Chmury: wnętrze ziemi `--wnetrze b2ace8 0.8`. Kraina 5: tło z lustrem, słońce usunięte z kopii (`--usun-poziomo` – przejście między kolorami po bokach), kafelki z `ziemia_sylwetka.py`.. Ruiny: wycięty łuk i filar. Chmury: wieloryb tylko raz (usunięty z lustrzanej kopii); w jego miejscu gładki model nieba i obłoczki `--obloki`). Las: `--fredzle-kolor` (trawa w dowolnym kolorze), `--obetnij`.

- `komponuj.py` – oryginalna muzyka (inspirowana klimatem „Archmage” Fox Sailor – celtyckie epic fantasy; samego albumu nie wolno użyć): melodie, akordy i orkiestracja w `SONGS` → MIDI → FluidSynth + MuseScore_General.sf3 (MIT) → `propozycje_muzyki/*.mp3` (najpierw do odsłuchu dla użytkownika, po akceptacji kopiowane do `assets/muzyka/`; obecne 8 utworów zaakceptowane 2026-12-27; każda kraina inna, menu w zupełnie innym nastroju). Ścieżki do syntezatora i brzmień w opisie skryptu; są poza repo.

## Paczka konkursowa
- `python narzedzia/paczka.py` → `wydanie/kotek.zip` (tylko pliki gry, tła jako WebP, `CZYTAJ.txt`). Uruchom po każdej zmianie. Użytkownik wysyła na konkurs plik lub link.
- Git: `main` = wersja sprzed rozbudowy, `upgrade` = rozbudowa z 2026-12-26.

## Testowanie
- `node narzedzia/testy/osiagalnosc.js [poziom 1..17] [odcinek]` – przeszukuje poziomy odcinkami od kamienia do kamienia prawdziwą fizyką: czy da się zebrać wszystko (ok. 60 s, równolegle). Uruchom po każdej zmianie map lub fizyki. Wspólna atrapa przeglądarki: `narzedzia/testy/atrapa.js`.
- Winieta jest w CSS (`#winieta`), nie na płótnie – pełnoekranowy gradient kosztował 3–4 ms na klatkę.
- `node narzedzia/testy/symulacja.js` – gra w Node z atrapą przeglądarki: render, bot przechodzi krainy, sraczka/kuweta/kupka, przejście całej gry, rekord.
- `node narzedzia/testy/menu.js` – nawigacja klawiszami po menu i pauzie.
- Zrzuty: Chrome headless `--screenshot --window-size=1280,720 --virtual-time-budget=1500` na `index.html#...`.
- Skróty w adresie (potem F5): `#poziom=1..17` (1–5 Las, 6–10 Jaskinie, 11–15 Ruiny, 16–17 krainy 4–5), `#mapa`, `#sciezka`, `#wynik`, `#odznaki`, `#opcje`, `#wstep=1..3`, `&kot=1..3`, `&kol=N` (kot nad kolumną N), `&zapal`, `&pauza`, `&uspij`, `&czas=0.3` (stopklatka zatrzymanego czasu, liczba = wiek fali w s), `#sraczka`, `#kupka`, `#koniec`, `#wybor`, `#pomoc`.

## Otwarte / do rozważenia
- Potrójne ciernie w krainie 3: złagodzone mniejszym prostokątem kolizji (`Cat.hurt`) – użytkownik jeszcze nie ocenił.
- Teksty wstępu (`INTRO` w ui.js), czasy `par` – użytkownik jeszcze nie ocenił.
- Tło ruin jest węższe (zamek ~2× na ekran) – użytkownik zaakceptował.
