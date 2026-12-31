"""Oryginalna muzyka gry (celtyckie fantasy, orkiestra, chór, bębny) → propozycje_muzyki/*.mp3 (do odsłuchu; do gry kopiuje się je do assets/muzyka/)

Użycie:  python narzedzia/komponuj.py --synth fluidsynth.exe --sf MuseScore_General.sf3 [--tylko las,final]
Wymaga:  python -m pip install numpy scipy lameenc
         FluidSynth (github.com/FluidSynth/fluidsynth/releases)
         MuseScore_General.sf3 (ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/, licencja MIT)

Zapis melodii: stopień skali na ósemkę (0 = pryma, 7 = oktawa wyżej), '-' przytrzymanie, '.' pauza, 8 taktów w wierszu.
Sekcja utworu: (melodia 'A' / 'B', lista warstw[, transpozycja w półtonach]). Warstwy są opisane w funkcji layer().
"""
import argparse, os, random, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt

OUT = Path(__file__).resolve().parent.parent / 'propozycje_muzyki'
SCALES = dict(minor=[0, 2, 3, 5, 7, 8, 10], dorian=[0, 2, 3, 5, 7, 9, 10], lydian=[0, 2, 4, 6, 7, 9, 11], major=[0, 2, 4, 5, 7, 9, 11])
# numery instrumentów General MIDI; (program, głośność, panorama)
INS = dict(skrzypce=(40, 96, 50), smyczki=(48, 88, 44), pad=(49, 68, 74), staccato=(48, 92, 40), wiolonczela=(42, 104, 82), kontrabas=(43, 104, 80),
           harfa=(46, 100, 30), dzwonki=(9, 62, 90), celesta=(8, 84, 88), chor=(52, 84, 64), chorO=(53, 96, 64), trabki=(56, 86, 78), puzony=(57, 84, 86),
           rogi=(60, 92, 36), tuba=(58, 88, 76), flet=(73, 106, 56), fletnia=(75, 112, 62), whistle=(78, 88, 60), fiddle=(110, 122, 52),
           altowki=(41, 88, 40), lutnia=(24, 92, 34), dulcimer=(15, 80, 96), fagot=(70, 100, 72), kotly=(47, 112, 64), taiko=(116, 122, 64), gitara=(30, 38, 28), dzwony=(14, 74, 64),
           pozytywka=(10, 100, 72), klarnet=(71, 100, 54), akordeon=(21, 88, 84), pizz=(45, 90, 40), krysztal=(98, 70, 28), synteza=(81, 50, 98), basSyn=(38, 92, 64),
           cieply=(89, 78, 64), glos=(54, 116, 60), dudy=(109, 60, 48), gliss=(46, 84, 90))

# n = ósemek w takcie (6 → 6/8, 8 → 4/4), tempo = ósemek na minutę
SONGS = {
    # koci walc: przytulny, figlarny, bez bębnów – zupełnie inny nastrój niż krainy
    'menu': dict(n=6, tempo=252, key=67, scale='major', cichy=True,
        A=([0, 2, 3, 0, 1, 4, 0, 4], '4 - 2 - 4 - | 6 - 4 - 2 - | 5 - 7 - 5 - | 4 - - - - . | 3 - 5 - 8 - | 6 - 4 - 1 - | 2 - 4 - 7 - | 6 - - - 4 .'),
        B=([3, 2, 1, 0, 3, 2, 4, 0], '7 - 9 10 12 - | 11 - 9 - 6 - | 10 - 8 - 5 - | 9 - - 7 4 - | 7 - 9 10 12 - | 13 - 11 - 9 - | 11 - 8 - 6 - | 7 - - - - .'),
        form=[('A', 'pozytywka:mel+ pizz:walc'), ('A', 'klarnet:mel pizz:walc cieply:cicho pozytywka:blask'), ('B', 'skrzypce:mel klarnet:mel3 pizz:walc akordeon:walc cieply:cicho gliss'),
              ('A', 'akordeon:mel pozytywka:mel+ pizz:walc wiolonczela:kontra'), ('B', 'klarnet:mel flet:mel+ skrzypce:mel3 pizz:walc akordeon:walc harfa cieply:cicho gliss'), ('A', 'pozytywka:mel+ pizz:walc chorO:cicho')]),
    # leśna jiga: flażolet i skrzypce ludowe
    'las': dict(n=6, tempo=348, key=62, scale='dorian',
        A=([0, 6, 3, 0, 0, 6, 4, 0], '7 8 9 11 - 9 | 10 9 8 6 - 8 | 10 11 12 10 - 7 | 9 8 7 4 - - | 7 8 9 11 - 9 | 10 11 12 13 - 10 | 11 9 8 6 7 8 | 7 - 7 7 - .'),
        B=([2, 6, 0, 0, 2, 6, 4, 0], '13 - 11 9 10 11 | 13 12 10 8 - 10 | 11 12 11 9 - 7 | 9 - 11 14 - - | 16 15 13 11 - 13 | 15 13 12 10 - 8 | 11 9 8 6 7 8 | 7 - 9 7 - .'),
        form=[('A', 'harfa whistle:mel cieply:cicho burdon'), ('A', 'lutnia:arp fiddle:mel whistle:mel kontrabas:bas burdon bodhran klaski'), ('B', 'lutnia:arp fiddle:mel skrzypce:mel3 pad kontrabas:bas bodhran klaski rogi:kontra gliss'),
              ('A', 'harfa fletnia:mel chorO dzwonki:blask kontrabas:bas'), ('B', 'smyczki:mel fiddle:mel whistle:mel+ rogi:kontra chor pad kontrabas:bas taiko2 bodhran klaski lutnia:arp gliss'),
              ('A', 'smyczki:mel fiddle:mel trabki:mel3 rogi:kontra chor pad staccato:ost kontrabas:bas sub taiko3 klaski', 2), ('B', 'smyczki:mel fiddle:mel whistle:mel+ rogi:kontra trabki:mel3 chor pad staccato:ost kontrabas:bas sub taiko3 klaski kotly gliss', 2)]),
    # kryształowa elektronika: pulsujący syntezator, dzwoneczki, głosy, rytm 3+3+2
    'jaskinie': dict(n=8, tempo=236, key=57, scale='minor',
        A=([0, 5, 2, 6, 0, 5, 3, 4], '7 - - 9 - - 11 - | 12 - - 11 - 9 7 - | 9 - - 11 - - 13 - | 10 - - 8 - - - . | 7 - - 9 - - 11 - | 14 - - 12 - 11 9 - | 10 - - 12 - - 10 - | 8 - - 11 - - - .'),
        B=([5, 6, 0, 2, 5, 6, 0, 0], '14 - 14 12 - 14 16 - | 15 - 15 13 - 10 13 - | 14 - 11 9 - 11 14 - | 13 - - 11 - - . 9 | 14 - 14 12 - 14 16 - | 17 - 15 13 - 15 17 - | 16 - - 14 - - 11 - | 14 - - - - - . .'),
        form=[('A', 'krysztal:echo celesta:mel cieply:cicho'), ('A', 'krysztal:echo celesta:mel+ glos:mel wiolonczela:kontra basSyn:puls cieply:cicho sub rock1'), ('B', 'krysztal:echo smyczki:mel glos:mel skrzypce:mel3 synteza:ost basSyn:puls chorO pad sub rock2 gliss'),
              ('A', 'celesta:arp fletnia:mel chorO:cicho wiolonczela:kontra krysztal:echo'), ('B', 'krysztal:echo synteza:ost smyczki:mel fiddle:mel rogi:kontra chor pad basSyn:puls sub rock2 taiko2 dzwonki:blask gliss', 2)]),
    # rycerski marsz-rock: dudy, rogi, gitary
    'ruiny': dict(n=8, tempo=222, key=64, scale='dorian',
        A=([0, 0, 6, 3, 0, 2, 6, 0], '4 - 4 7 - 7 8 9 | 11 - 9 7 - 4 7 - | 8 - 8 10 - 8 6 - | 7 - 5 3 - - 5 7 | 4 - 4 7 - 7 8 9 | 11 - 13 11 - 9 11 - | 10 - 8 6 - 8 10 8 | 7 - - 7 - - . .'),
        B=([2, 6, 3, 0, 2, 6, 3, 0], '13 - - 11 13 - 11 9 | 10 - - 8 10 - 13 - | 12 - 10 12 - 14 12 10 | 11 - - 9 7 - - - | 13 - - 11 13 - 16 - | 15 - - 13 10 - 13 - | 12 - 14 12 - 10 8 7 | 7 - - 7 - - . .'),
        form=[('A', 'burdon dudy:mel taiko1 staccato:ost'), ('A', 'burdon rogi:mel dudy:mel staccato:ost kontrabas:bas werbel taiko2 klaski'), ('B', 'smyczki:mel rogi:mel- trabki:mel3 chor staccato:ost gitara:ost kontrabas:bas sub werbel rock2 gliss'),
              ('A', 'lutnia:arp fiddle:mel wiolonczela:kontra chorO:cicho bodhran kontrabas:bas'), ('B', 'smyczki:mel fiddle:mel trabki:mel3 rogi:kontra puzony:akcent chor pad gitara:ost staccato:ost kontrabas:bas sub taiko3 rock2 werbel kotly gliss', 2)]),
    # lot nad chmurami: kołyszące 6/8, flet i szerokie smyczki
    'chmury': dict(n=6, tempo=276, key=65, scale='major',
        A=([0, 4, 5, 3, 0, 4, 3, 0], '4 - 7 9 - 8 | 8 - 6 4 - 6 | 7 - 9 12 - 11 | 10 - 9 7 - - | 11 - 9 7 - 9 | 8 - 11 13 - 11 | 12 - 10 7 8 10 | 9 - - 7 - .'),
        B=([3, 0, 4, 5, 3, 0, 4, 0], '14 - 12 10 - 12 | 11 - 9 7 - 9 | 11 - 13 15 - 13 | 14 - - 12 - 9 | 12 - 14 17 - 14 | 16 - 14 11 - 9 | 13 - 11 8 - 6 | 7 - - - - .'),
        form=[('A', 'harfa flet:mel cieply:cicho dzwonki:blask'), ('A', 'harfa flet:mel skrzypce:mel3 chorO pad kontrabas:bas bodhran gliss'), ('B', 'harfa smyczki:mel flet:mel rogi:kontra chor pad kontrabas:bas sub taiko2 dzwonki:blask gliss'),
              ('A', 'harfa glos:mel fletnia:mel cieply:cicho wiolonczela:kontra'), ('B', 'harfa smyczki:mel fiddle:mel rogi:kontra chor pad staccato:ost kontrabas:bas sub taiko2 klaski gliss'),
              ('B', 'harfa smyczki:mel flet:mel trabki:mel3 rogi:kontra chor pad staccato:ost kontrabas:bas sub taiko3 klaski kotly dzwony:blask gliss', 2)]),
    # bitwa o zachodzie: gitary, chór, elektronika, pełna moc
    'zachod': dict(n=8, tempo=300, key=59, scale='minor', harm=True,
        A=([0, 5, 2, 6, 0, 5, 3, 4], '7 - 7 9 - 7 11 - | 12 - 11 9 - 7 9 - | 13 - 11 9 - 11 13 - | 10 - 8 10 - 13 12 10 | 11 - 11 14 - 11 9 - | 12 - 14 16 - 14 12 - | 14 - 12 10 - 12 14 - | 13 - - 11 - - 8 -'),
        B=([5, 6, 2, 0, 5, 6, 4, 4], '16 - - 14 - - 12 14 | 15 - - 13 - - 10 13 | 13 - 15 16 - 15 13 11 | 14 - - 11 - - - . | 16 - - 14 - - 16 19 | 17 - - 15 - - 13 15 | 15 - 13 11 - 13 15 18 | 18 - - 15 - - . .'),
        form=[('A', 'staccato:ost skrzypce:mel chor:cicho sub taiko1'), ('A', 'staccato:ost synteza:ost smyczki:mel fiddle:mel rogi:kontra kontrabas:bas basSyn:puls taiko2 rock1'), ('B', 'staccato:ost gitara:ost smyczki:mel trabki:mel3 chor rogi:kontra puzony:akcent kontrabas:bas sub rock2 taiko3 gliss'),
              ('A', 'harfa glos:mel wiolonczela:kontra chorO cieply:cicho'), ('A', 'staccato:ost gitara:ost trabki:mel- smyczki:mel fiddle:mel chor puzony:akcent kontrabas:bas sub taiko2 rock2'),
              ('B', 'staccato:ost gitara:ost synteza:ost smyczki:mel fiddle:mel trabki:mel3 chor pad rogi:kontra puzony:akcent kontrabas:bas sub taiko3 rock2 kotly dzwony:blask gliss', 2)]),
    # szalony reel: komiczny fagot, potem galop całej orkiestry
    'ucieczka': dict(n=8, tempo=356, key=55, scale='minor', harm=True,
        A=([0, 0, 6, 6, 0, 0, 4, 0], '7 4 7 8 9 7 9 11 | 9 8 7 4 7 - 7 - | 6 3 6 8 10 8 6 8 | 10 9 8 6 8 - 8 - | 7 4 7 8 9 7 9 11 | 14 11 9 11 14 - 11 - | 13 11 8 11 13 11 8 6 | 7 - 7 7 7 - . .'),
        B=([2, 6, 0, 4, 2, 6, 4, 0], '13 - 11 13 16 - 13 11 | 15 13 10 13 15 - 13 - | 14 - 11 14 16 - 14 11 | 13 11 8 11 13 - - - | 16 - 13 16 18 - 16 13 | 17 15 13 15 17 - 15 - | 18 15 13 11 13 15 13 11 | 14 - 14 14 14 - . .'),
        form=[('A', 'fagot:mel- tuba:umpa pizz:umpa klaski'), ('A', 'fiddle:mel fagot:mel- tuba:umpa lutnia:umpa staccato:ost bodhran klaski'), ('B', 'fiddle:mel smyczki:mel skrzypce:mel3 gitara:ost chor kontrabas:bas sub rock2 rogi:kontra gliss'),
              ('A', 'whistle:mel fagot:mel- akordeon:umpa tuba:umpa bodhran klaski'), ('A', 'fiddle:mel trabki:mel- gitara:ost puzony:akcent chor kontrabas:bas sub rock2 taiko2', 2),
              ('B', 'smyczki:mel fiddle:mel whistle:mel+ skrzypce:mel3 gitara:ost staccato:ost chor puzony:akcent rogi:kontra kontrabas:bas sub taiko3 rock2 kotly gliss', 2)]),
    # święto kotów: radosny hornpipe w dur
    'final': dict(n=8, tempo=312, key=62, scale='major',
        A=([0, 3, 0, 4, 0, 3, 4, 0], '4 - 7 8 9 - 7 9 | 10 - 9 10 12 - 10 - | 11 - 9 7 9 - 11 - | 8 - - 6 4 - - - | 4 - 7 8 9 - 7 9 | 10 - 12 14 12 - 10 - | 11 - 10 8 6 - 8 - | 7 - 7 7 7 - . .'),
        B=([5, 3, 0, 4, 5, 3, 4, 0], '16 - 14 12 14 - 16 - | 17 - 16 14 12 - 10 - | 11 - 14 16 14 - 11 9 | 13 - - 11 8 - 11 - | 12 - 14 16 14 - 12 - | 14 - 17 16 14 - 12 10 | 11 - 13 15 13 - 11 8 | 14 - 14 14 14 - . .'),
        form=[('A', 'lutnia:arp fiddle:mel klaski burdon'), ('A', 'lutnia:arp fiddle:mel whistle:mel+ akordeon:umpa kontrabas:bas bodhran klaski'), ('B', 'smyczki:mel fiddle:mel trabki:mel3 rogi:kontra chor pad kontrabas:bas sub taiko2 klaski dzwony:blask gliss'),
              ('A', 'harfa klarnet:mel flet:mel+ pizz:umpa cieply:cicho'), ('B', 'smyczki:mel fiddle:mel skrzypce:mel3 rogi:kontra chor pad staccato:ost kontrabas:bas sub rock2 klaski gliss'),
              ('B', 'smyczki:mel fiddle:mel whistle:mel+ trabki:mel3 rogi:kontra puzony:akcent chor pad staccato:ost kontrabas:bas sub taiko3 rock2 klaski kotly dzwony:blask gliss', 2)]),
}

# Poziomy 2–5 Zaczarowanego Lasu: ta sama melodia co 'las', inne tempo, tonacja i instrumenty.
def odmiana(z, **zmiany): return {**SONGS[z], **zmiany}


SONGS['las2'] = odmiana('las', tempo=282, key=57,       # Stare Korzenie: wolniej, głęboko, drewniany flet
    form=[('A', 'burdon fletnia:mel harfa'), ('A', 'burdon fletnia:mel altowki:mel- lutnia:arp kontrabas:bas bodhran cieply:cicho'), ('B', 'smyczki:mel fletnia:mel wiolonczela:kontra pad kontrabas:bas sub taiko1 harfa gliss'),
          ('A', 'klarnet:mel fagot:mel- harfa chorO:cicho kontrabas:bas'), ('B', 'smyczki:mel fletnia:mel altowki:mel- rogi:kontra chorO pad kontrabas:bas sub taiko2 bodhran lutnia:arp gliss')])
SONGS['las3'] = odmiana('las', tempo=318, key=64,       # Jesienne Ruiny: ciepło, harfa i skrzypce, lekkie bębny
    form=[('A', 'harfa skrzypce:mel cieply:cicho'), ('A', 'harfa skrzypce:mel klarnet:mel3 kontrabas:bas bodhran'), ('B', 'harfa fiddle:mel skrzypce:mel3 cieply:cicho kontrabas:bas bodhran klaski wiolonczela:kontra gliss'),
          ('A', 'lutnia:arp akordeon:mel wiolonczela:kontra dzwonki:blask'), ('B', 'harfa smyczki:mel fiddle:mel flet:mel+ rogi:kontra pad kontrabas:bas bodhran klaski taiko1 gliss'), ('A', 'harfa skrzypce:mel wiolonczela:kontra cieply:cicho')])
SONGS['las4'] = odmiana('las', tempo=300, key=59,       # Fioletowa Gęstwina: dzwoneczki, chór, magia
    form=[('A', 'krysztal:echo celesta:mel chorO:cicho'), ('A', 'krysztal:echo celesta:mel+ glos:mel cieply:cicho kontrabas:bas bodhran'), ('B', 'harfa glos:mel celesta:mel+ chorO pad wiolonczela:kontra kontrabas:bas sub taiko1 dzwonki:blask gliss'),
          ('A', 'pozytywka:mel+ krysztal:echo chorO:cicho'), ('B', 'krysztal:echo smyczki:mel glos:mel celesta:mel+ rogi:kontra chor pad kontrabas:bas sub taiko2 bodhran dzwonki:blask gliss')])
SONGS['las5'] = odmiana('las', tempo=432, key=62,       # Ucieczka przez Noc: ta sama melodia w pędzie, mocne bębny
    form=[('A', 'staccato:ost fiddle:mel taiko2 kontrabas:bas'), ('A', 'staccato:ost fiddle:mel whistle:mel rogi:kontra kontrabas:bas sub taiko2 rock2 klaski'), ('B', 'staccato:ost smyczki:mel fiddle:mel trabki:mel3 chor puzony:akcent kontrabas:bas sub taiko3 rock2 gliss'),
          ('A', 'staccato:ost trabki:mel- fagot:mel- puzony:akcent kontrabas:bas taiko3 kotly'), ('B', 'staccato:ost smyczki:mel fiddle:mel whistle:mel+ rogi:kontra chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 klaski gliss', 2),
          ('A', 'staccato:ost gitara:ost smyczki:mel fiddle:mel trabki:mel3 chor puzony:akcent rogi:kontra kontrabas:bas sub taiko3 rock2 kotly', 2), ('B', 'staccato:ost gitara:ost smyczki:mel fiddle:mel whistle:mel+ trabki:mel3 chor pad puzony:akcent rogi:kontra kontrabas:bas sub taiko3 rock2 kotly gliss', 2)])

# Poziomy 2–5 Kryształowych Jaskiń: ta sama melodia co 'jaskinie'.
SONGS['jaskinie2'] = odmiana('jaskinie', tempo=212, key=64,      # Lodowa Komora: chłodno i przestrzennie, dzwonki i flet
    form=[('A', 'celesta:mel krysztal:echo cieply:cicho'), ('A', 'flet:mel celesta:arp krysztal:echo cieply:cicho kontrabas:bas'), ('B', 'flet:mel skrzypce:mel3 harfa chorO pad kontrabas:bas sub taiko1 dzwonki:blask gliss'),
          ('A', 'pozytywka:mel+ glos:mel cieply:cicho dzwonki:blask'), ('B', 'smyczki:mel flet:mel celesta:mel+ harfa chorO pad kontrabas:bas sub taiko1 bodhran dzwonki:blask gliss')])
SONGS['jaskinie3'] = odmiana('jaskinie', tempo=258, key=59,      # Świecące Ogrody: lekki, taneczny puls migoczących kryształów
    form=[('A', 'pizz:mel krysztal:echo synteza:ost'), ('A', 'pizz:mel klarnet:mel krysztal:echo basSyn:puls rock1 klaski'), ('B', 'glos:mel celesta:mel+ synteza:ost basSyn:puls chorO pad sub rock2 klaski gliss'),
          ('A', 'celesta:mel harfa glos:mel cieply:cicho'), ('B', 'synteza:ost krysztal:echo smyczki:mel glos:mel klarnet:mel3 basSyn:puls pad sub rock2 klaski dzwonki:blask gliss')])
SONGS['jaskinie4'] = odmiana('jaskinie', tempo=228, key=55,      # Bursztynowa Kopalnia: ciepło i rytmicznie, jak kilofy
    form=[('A', 'lutnia:arp wiolonczela:mel klaski'), ('A', 'lutnia:arp fiddle:mel fagot:mel- kontrabas:bas bodhran klaski'), ('B', 'dulcimer:arp fiddle:mel akordeon:mel3 rogi:kontra kontrabas:bas taiko2 bodhran klaski gliss'),
          ('A', 'dulcimer:arp klarnet:mel wiolonczela:kontra cieply:cicho kontrabas:bas'), ('B', 'lutnia:arp smyczki:mel fiddle:mel rogi:kontra puzony:akcent pad staccato:ost kontrabas:bas sub taiko2 werbel klaski gliss')])
SONGS['jaskinie5'] = odmiana('jaskinie', tempo=336, key=57,      # Ucieczka z Głębin: lawina, wielkie bębny i ciemny chór
    form=[('A', 'staccato:ost basSyn:puls smyczki:mel taiko2 sub'), ('A', 'staccato:ost synteza:ost smyczki:mel trabki:mel- basSyn:puls kontrabas:bas sub taiko3 rock2'), ('B', 'staccato:ost gitara:ost smyczki:mel trabki:mel3 chor puzony:akcent kontrabas:bas sub taiko3 rock2 kotly gliss'),
          ('A', 'krysztal:echo glos:mel chorO staccato:ost taiko2 kontrabas:bas'), ('B', 'staccato:ost gitara:ost synteza:ost smyczki:mel fiddle:mel trabki:mel3 rogi:kontra chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 gliss'),
          ('B', 'staccato:ost gitara:ost synteza:ost smyczki:mel fiddle:mel trabki:mel3 chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 kotly dzwony:blask gliss', 2)])

# Poziomy 2–5 Ruin Zamku: ta sama melodia co 'ruiny'.
SONGS['ruiny2'] = odmiana('ruiny', tempo=204, key=62,      # Zarośnięty Dziedziniec: słoneczna dworska melodia, lutnia i flet
    form=[('A', 'lutnia:arp flet:mel'), ('A', 'lutnia:arp flet:mel fiddle:mel3 kontrabas:bas bodhran klaski'), ('B', 'dulcimer:arp skrzypce:mel flet:mel rogi:kontra pad kontrabas:bas taiko1 klaski gliss'),
          ('A', 'harfa klarnet:mel cieply:cicho'), ('B', 'lutnia:arp smyczki:mel flet:mel akordeon:mel3 rogi:kontra pad kontrabas:bas sub taiko2 klaski gliss')])
SONGS['ruiny3'] = odmiana('ruiny', tempo=192, key=66,      # Ogrody Czarodzieja: magicznie, dzwonki, harfa i głosy
    form=[('A', 'harfa celesta:mel krysztal:echo'), ('A', 'harfa glos:mel celesta:arp cieply:cicho kontrabas:bas'), ('B', 'harfa flet:mel smyczki:mel chorO pad kontrabas:bas sub taiko1 dzwonki:blask gliss'),
          ('A', 'pozytywka:mel+ fletnia:mel cieply:cicho'), ('B', 'harfa glos:mel smyczki:mel celesta:mel+ chor pad kontrabas:bas sub taiko1 bodhran dzwonki:blask gliss')])
SONGS['ruiny4'] = odmiana('ruiny', tempo=232, key=60,      # Podniebne Zegary: tykający mechanizm, skubane struny i fagot
    form=[('A', 'pizz:mel synteza:ost klaski'), ('A', 'pizz:mel fagot:mel- synteza:ost kontrabas:bas klaski bodhran'), ('B', 'staccato:ost klarnet:mel skrzypce:mel rogi:kontra kontrabas:bas taiko2 klaski gliss'),
          ('A', 'pozytywka:mel+ pizz:mel wiolonczela:kontra'), ('B', 'staccato:ost synteza:ost smyczki:mel klarnet:mel trabki:mel3 rogi:kontra pad kontrabas:bas sub taiko2 werbel klaski dzwony:blask gliss')])
SONGS['ruiny5'] = odmiana('ruiny', tempo=318, key=62,      # Ucieczka przy Pełni: dudy i gitary w pełnym galopie
    form=[('A', 'burdon dudy:mel taiko2 staccato:ost'), ('A', 'burdon dudy:mel fiddle:mel staccato:ost gitara:ost kontrabas:bas sub werbel rock2'), ('B', 'staccato:ost gitara:ost smyczki:mel trabki:mel3 chor puzony:akcent kontrabas:bas sub taiko3 rock2 werbel gliss'),
          ('A', 'glos:mel chorO staccato:ost taiko2 kontrabas:bas'), ('B', 'staccato:ost gitara:ost smyczki:mel dudy:mel trabki:mel3 rogi:kontra chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 werbel kotly gliss', 2)])

# Poziomy 2–5 Zamku w Chmurach: ta sama melodia co 'chmury'.
SONGS['chmury2'] = odmiana('chmury', tempo=240, key=60,      # Puszyste Ogrody: miękko i sennie, klarnet, harfa, pozytywka
    form=[('A', 'harfa klarnet:mel cieply:cicho'), ('A', 'harfa klarnet:mel skrzypce:mel3 pizz:walc cieply:cicho'), ('B', 'harfa flet:mel altowki:mel- chorO pad kontrabas:bas bodhran dzwonki:blask gliss'),
          ('A', 'pozytywka:mel+ pizz:walc cieply:cicho'), ('B', 'harfa smyczki:mel flet:mel wiolonczela:kontra chorO pad kontrabas:bas sub taiko1 dzwonki:blask gliss')])
SONGS['chmury3'] = odmiana('chmury', tempo=300, key=62,      # Tęczowe Mosty: jasno i skocznie, dzwoneczki, whistle, klaskanie
    form=[('A', 'celesta:mel krysztal:echo'), ('A', 'celesta:mel+ whistle:mel lutnia:arp kontrabas:bas bodhran klaski'), ('B', 'lutnia:arp fiddle:mel skrzypce:mel3 pad kontrabas:bas bodhran klaski dzwonki:blask dzwony:blask gliss'),
          ('A', 'pozytywka:mel+ harfa glos:mel krysztal:echo cieply:cicho'), ('B', 'lutnia:arp smyczki:mel whistle:mel+ celesta:mel+ rogi:kontra chor pad kontrabas:bas sub taiko2 klaski dzwonki:blask dzwony:blask gliss')])
SONGS['chmury4'] = odmiana('chmury', tempo=270, key=57,      # Balonowy Port: podróżniczo, akordeon i skrzypce jak w porcie o zachodzie
    form=[('A', 'akordeon:mel pizz:walc'), ('A', 'akordeon:mel klarnet:mel3 pizz:walc wiolonczela:kontra bodhran'), ('B', 'fiddle:mel akordeon:walc lutnia:arp rogi:kontra kontrabas:bas bodhran klaski gliss'),
          ('A', 'wiolonczela:mel harfa cieply:cicho'), ('B', 'lutnia:arp smyczki:mel fiddle:mel akordeon:mel3 rogi:kontra pad kontrabas:bas sub taiko2 bodhran klaski gliss')])
SONGS['chmury5'] = odmiana('chmury', tempo=414, key=62, scale='minor', harm=True,      # Ucieczka przez Burzę: melodia ciemnieje do molla, grzmoty bębnów i chór
    form=[('A', 'staccato:ost wiolonczela:mel taiko2 sub'), ('A', 'staccato:ost smyczki:mel rogi:kontra kontrabas:bas sub taiko3 kotly'), ('B', 'staccato:ost gitara:ost smyczki:mel trabki:mel3 chor puzony:akcent kontrabas:bas sub taiko3 rock2 gliss'),
          ('A', 'glos:mel chorO staccato:ost taiko2 kontrabas:bas'), ('B', 'staccato:ost gitara:ost smyczki:mel fiddle:mel trabki:mel3 rogi:kontra chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 kotly gliss'),
          ('B', 'staccato:ost gitara:ost smyczki:mel fiddle:mel whistle:mel+ trabki:mel3 rogi:kontra chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 kotly dzwony:blask gliss', 2)])

# Poziomy 2–5 Krainy Zachodzącego Słońca: ta sama melodia co 'zachod'.
SONGS['zachod2'] = odmiana('zachod', tempo=234, key=57,      # Huśtawki o Zmierzchu: ciepło i kołysząco, lutnia, klarnet, wiolonczela
    form=[('A', 'lutnia:arp klarnet:mel'), ('A', 'lutnia:arp klarnet:mel wiolonczela:kontra kontrabas:bas bodhran cieply:cicho'), ('B', 'harfa fiddle:mel altowki:mel- rogi:kontra pad kontrabas:bas bodhran taiko1 gliss'),
          ('A', 'harfa fletnia:mel wiolonczela:kontra cieply:cicho'), ('B', 'lutnia:arp smyczki:mel klarnet:mel fiddle:mel3 rogi:kontra pad kontrabas:bas sub bodhran taiko2 gliss')])
SONGS['zachod3'] = odmiana('zachod', tempo=258, key=64,      # Deszcz Gwiazd: iskrzące dzwoneczki, flet i głosy
    form=[('A', 'celesta:mel krysztal:echo'), ('A', 'harfa flet:mel celesta:arp cieply:cicho kontrabas:bas'), ('B', 'harfa glos:mel smyczki:mel celesta:arp chorO pad kontrabas:bas sub taiko1 dzwonki:blask gliss'),
          ('A', 'pozytywka:mel+ krysztal:echo cieply:cicho'), ('B', 'harfa smyczki:mel flet:mel celesta:mel+ rogi:kontra chor pad kontrabas:bas sub taiko2 dzwonki:blask dzwony:blask gliss')])
SONGS['zachod4'] = odmiana('zachod', tempo=276, key=62,      # Słońce i Księżyc: na zmianę słoneczne skrzypce z klaskaniem i ciche, księżycowe dzwonki
    form=[('A', 'dulcimer:arp fiddle:mel bodhran klaski kontrabas:bas'), ('A', 'harfa celesta:mel krysztal:echo cieply:cicho'), ('B', 'dulcimer:arp smyczki:mel fiddle:mel trabki:mel3 rogi:kontra kontrabas:bas taiko2 klaski gliss'),
          ('A', 'harfa glos:mel celesta:arp chorO cieply:cicho'), ('B', 'dulcimer:arp smyczki:mel fiddle:mel celesta:mel+ rogi:kontra chor pad kontrabas:bas sub taiko2 klaski dzwonki:blask gliss')])
SONGS['zachod5'] = odmiana('zachod', tempo=408, key=60,      # Ucieczka przed Nocą: Wielki Cień Kota, skradający się fagot, potem pełny pęd
    form=[('A', 'pizz:mel fagot:mel- sub taiko1'), ('A', 'staccato:ost smyczki:mel fagot:mel- kontrabas:bas sub taiko3 werbel'), ('B', 'staccato:ost gitara:ost smyczki:mel trabki:mel3 chor puzony:akcent kontrabas:bas sub taiko3 rock2 gliss'),
          ('A', 'glos:mel chorO staccato:ost taiko2 kontrabas:bas'), ('B', 'staccato:ost gitara:ost synteza:ost smyczki:mel fiddle:mel rogi:kontra chor puzony:akcent kontrabas:bas sub taiko3 rock2 werbel gliss'),
          ('B', 'staccato:ost gitara:ost synteza:ost smyczki:mel fiddle:mel whistle:mel+ trabki:mel3 rogi:kontra chor pad puzony:akcent kontrabas:bas sub taiko3 rock2 kotly dzwony:blask gliss', 2)])


class Song:
    def __init__(self, name):
        self.name, self.d = name, SONGS[name]
        self.n, self.sc = self.d['n'], SCALES[self.d['scale']]
        self.rnd = random.Random(name)
        self.rockset = False
        self.ev = []                  # (czas w ósemkach, dane MIDI)
        self.chan = {}
        self.tr = 0                   # transpozycja bieżącej sekcji
        self.fx = []                  # efekty dogrywane w masterze: (rodzaj, czas, wysokość, długość)
        self.sound = {t: [([(None if x == '.' else x) for x in bar.split()]) for bar in self.d[t][1].split('|')] for t in 'AB'}
        for t in 'AB':
            assert len(self.sound[t]) == 8 and all(len(b) == self.n for b in self.sound[t]), (name, t, [len(b) for b in self.sound[t]])

    def pitch(self, deg, chord, low, high=None):
        """Stopień skali → numer nuty w oktawie zaczynającej się od `low`; w molowej dominancie podwyższona septyma."""
        k = self.d['key'] % 12
        p = k - 12 * (k >= 7) + 12 * (deg // 7) + self.sc[deg % 7]
        if self.d.get('harm') and chord == 4 and deg % 7 == 6: p += 1
        return p + low + self.tr

    def near(self, deg, chord, center):
        p = self.pitch(deg, chord, 0)
        return p + 12 * round((center - p) / 12)

    def ch(self, ins):
        if ins == 'bebny': return 9
        if ins == 'rock':              # drugi zestaw perkusji (kanał 9 w drugim pliku)
            if not self.rockset: self.ev += [(0, 25, bytes([0xC0, 16])), (0, 25, bytes([0xB0, 7, 84]))]; self.rockset = True
            return 25
        if ins not in self.chan:
            c = [c for c in range(32) if c % 16 != 9][len(self.chan)]      # kanał 9 to perkusja; 16–31 trafiają do drugiego pliku
            self.chan[ins] = c
            prog, vol, pan = INS[ins]
            self.ev += [(0, c, bytes([0xC0, prog])), (0, c, bytes([0xB0, 7, vol])), (0, c, bytes([0xB0, 10, pan])), (0, c, bytes([0xB0, 11, 100]))]
        return self.chan[ins]

    def note(self, ins, t, dur, p, vel, loose=1):
        c = self.ch(ins)
        t = max(0, t + self.rnd.gauss(0, 0.022) * loose)          # gra „ludzka”: drobne odchyłki czasu i siły
        v = int(max(8, min(127, vel + self.rnd.gauss(0, 5))))
        self.ev += [(t, c, bytes([0x90, int(p), v])), (t + max(0.12, dur), c, bytes([0x80, int(p), 0]))]

    def swell(self, ins, t, dur, a, b):
        c = self.ch(ins)
        for i in range(17): self.ev.append((t + dur * i / 16, c, bytes([0xB0, 11, int(a + (b - a) * i / 16)])))

    def melody(self, ins, tune, t0, shift, vel, legato=True, third=False):
        prev = None
        cells = [(b, i, x) for b, bar in enumerate(self.sound[tune]) for i, x in enumerate(bar)]
        k = 0
        while k < len(cells):
            b, i, x = cells[k]; k += 1
            if x in (None, '-'): continue
            ln = 1
            while k < len(cells) and cells[k][2] == '-': ln += 1; k += 1
            chord = self.d[tune][0][b]
            deg = int(x)
            if third: deg = next((deg - o for o in (2, 3, 4) if (deg - o - chord) % 7 in (0, 2, 4)), deg - 2)   # drugi głos: najbliższy dźwięk akordu poniżej
            p = self.pitch(deg, chord, shift)
            t = t0 + b * self.n + i
            accent = 9 if i == 0 else 4 if i in (3, 4) else 0
            v = vel + accent + 8 * np.sin(np.pi * (b % 4 + i / self.n) / 4)     # fraza wznosi się i opada
            if ins in ('fiddle', 'whistle', 'fletnia', 'flet', 'dudy') and ln >= 2 and prev is not None and self.rnd.random() < 0.4:
                self.note(ins, t - 0.14, 0.13, self.pitch(deg + 1, chord, shift), v - 22, 0)    # celtycka przednutka
            self.note(ins, t, ln * (1.03 if legato else 0.7), p, v)
            prev = p

    def layer(self, spec, tune, t0, sec, last):
        ins, _, mode = spec.partition(':')
        n, T = self.n, 8 * self.n
        chords = self.d[tune][0]
        power = sec / max(1, last)
        beats = [0, 3] if n == 6 else [0, 2, 4, 6]
        if ins.startswith('taiko') or ins.startswith('rock') or ins in ('bodhran', 'werbel', 'kotly', 'klaski'): return self.drums(ins, chords, t0)
        if mode.startswith('mel'):
            shift = 60 + {'': 0, '-': -12, '+': 12, '3': 0}[mode[3:]]
            if mode == 'mel3': return self.melody(ins, tune, t0, shift, 80, third=True)
            if ins == 'smyczki':                                    # skrzypce w oktawach + solowe skrzypce dla wyrazistości
                self.melody('smyczki', tune, t0, shift, 88); self.melody('smyczki', tune, t0, shift - 12, 74); self.melody('skrzypce', tune, t0, shift, 70)
            else: self.melody(ins, tune, t0, shift, 90, ins != 'fagot')
            return
        if ins == 'gliss':                                         # harfa rozbiega się w górę na wejściu do sekcji
            for i in range(14): self.note('gliss', t0 - 2.2 + i * 0.16, 3, self.pitch(chords[0] + [0, 1, 2, 4, 5][i % 5] + 7 * (i // 5), 0, 60), 58 + i * 3, 0.3)
            return
        for b, c in enumerate(chords):
            t = t0 + b * n
            tri = [c, c + 2, c + 4]
            if ins == 'harfa' or mode == 'arp':
                pat = [0, 2, 4, 7, 4, 2] if n == 6 else [0, 2, 4, 7, 9, 7, 4, 2]
                base = 60 if ins in ('celesta', 'dulcimer') else 48
                start = self.near(c, c, base + 2)
                for i, o in enumerate(pat):
                    self.note(ins, t + i, 2.6, start + self.pitch(c + o, c, 0) - self.pitch(c, c, 0), 74 + (10 if i in beats else 0))
            elif mode == 'ost':                                    # smyczki staccato: silnik napędzający utwór
                root = self.near(c, c, 45)
                hi = lambda o: root + self.pitch(c + o, c, 0) - self.pitch(c, c, 0)
                pat = [0, 0, 4, 0, 7, 4] if n == 6 else [0, 0, 7, 0, 4, 0, 7, 4]
                if ins == 'synteza':                               # pulsujący syntezator w szesnastkach
                    for i in range(2 * n): self.note(ins, t + i / 2, 0.4, hi((0, 4, 7, 9)[i % 4]) + 12, 62 + 16 * (i % 4 == 0) + 10 * power, 0.2)
                    continue
                for i, o in enumerate(pat):
                    v = 78 + 18 * (i in beats[::2] or i == 0) + 6 * power
                    self.note(ins, t + i, 0.42, hi(o), v, 0.5)
                    if ins == 'gitara': self.note(ins, t + i, 0.42, hi(o) + 7, v, 0.5)
                    elif i % 2 == 1 and n == 8: self.note(ins, t + i + 0.5, 0.3, hi(o), v - 20, 0.5)
            elif mode == 'bas':
                p = self.near(c, c, 36)
                for i in ([0, 3] if n == 6 else [0, 3, 4, 6]): self.note(ins, t + i, 1.4 if n == 8 else 2.6, p, 92 if i == 0 else 78)
                self.note('wiolonczela', t, n * 0.95, p + 12, 66)
            elif ins == 'burdon':                                  # długi dźwięk jak w dudach
                self.note('wiolonczela', t, n * 1.02, self.near(0, 0, 38), 78, 0.4); self.note('altowki', t, n * 1.02, self.near(4, 0, 50), 66, 0.4)
            elif ins == 'sub': self.fx.append(('sub', t, self.near(c, c, 33), n))
            elif mode == 'puls':
                for i in ([0, 1.5, 3, 4, 5.5, 7] if n == 8 else [0, 2, 3, 5]): self.note(ins, t + i, 0.8, self.near(c, c, 36) + (12 if i in (3, 7, 5) else 0), 88, 0.3)
            elif mode == 'echo':                                   # dzwoneczki z gasnącym echem
                for i in range(0, n, 2):
                    p = self.near(c, c, 72) + self.pitch(c + (0, 4, 7, 2)[i // 2 % 4], c, 0) - self.pitch(c, c, 0)
                    for e in range(3): self.note(ins, t + i + e * 1.5, 1.6, p, 82 - e * 24, 0.3)
            elif mode == 'walc':
                self.note(ins, t, 1.6, self.near(c, c, 43), 92)
                for i in (2, 4):
                    for d in tri: self.note(ins, t + i, 0.9 if ins == 'pizz' else 1.2, self.near(d, c, 62), 62)
            elif mode == 'umpa':                                   # komiczne „um-pa” w ucieczce
                if ins == 'tuba':
                    for i, o in ((0, 0), (4, 4)): self.note(ins, t + i, 0.9, self.near(c + o, c, 38), 92)
                else:
                    for i in (2, 6):
                        for d in tri: self.note(ins, t + i, 0.6, self.near(d, c, 60), 72)
            elif mode == 'akcent':
                for i in ([0] if n == 6 else [0, 3]):
                    for d in (c, c + 4): self.note(ins, t + i, 1.6 if i == 0 else 0.8, self.near(d, c, 48), 92)
            elif mode == 'kontra':                                 # długie, wznoszące się nuty rogów pod melodią
                d1, d2 = (c + 2, c + 4) if b % 2 == 0 else (c + 4, c + 7)
                self.note(ins, t, n / 2 + 0.05, self.near(d1, c, 56), 80); self.note(ins, t + n / 2, n / 2, self.near(d2, c, 60), 84)
            elif mode == 'blask':
                if ins == 'dzwony':
                    if b % 2 == 0: self.note(ins, t, n, self.near(c, c, 60), 82)
                else:
                    for i, o in enumerate((7, 9, 11)): self.note(ins, t + n - 3 + i * 0.5, 3, self.near(c + o % 7, c, 84), 56 + i * 5)
            else:                                                  # pady i chór: płynne prowadzenie głosów
                quiet = mode == 'cicho'
                for d in tri: self.note(ins, t, n * 1.02, self.near(d, c, 62 if 'chor' in ins else 58), 60 if quiet else 84, 0.6)
                if 'chor' in ins and not quiet: self.note(ins, t, n * 1.02, self.near(c, c, 48), 78, 0.6)
                a, z = ((58, 82) if quiet else (78, 118))
                if b % 4 == 0: self.swell(ins, t, 4 * n - 0.2, a, z)

    def hit(self, t, key, vel): self.note('bebny', t, 0.5, key, vel, 0.4)

    def drums(self, kind, chords, t0):
        n = self.n
        for b in range(8):
            t = t0 + b * n
            fill = b in (3, 7)
            if kind == 'klaski':                                   # klaskanie i tamburyn: skoczność
                for i in ([3] if n == 6 else [2, 6]): self.note('rock', t + i, 0.4, 39, 72, 0.5)
                for i in range(n): self.note('rock', t + i, 0.3, 54, 58 if i in ((0, 3) if n == 6 else (2, 6)) else 34, 0.4)
            elif kind.startswith('rock'):
                full = kind[-1] == '2'
                for i, v in (((0, 112), (2, 78), (3, 60), (5, 82)) if n == 6 else ((0, 114), (3, 96), (5, 84) if full else (4, 92))): self.note('rock', t + i, 0.4, 36, v, 0.2)
                for i in ([3] if n == 6 else [2, 6]): self.note('rock', t + i, 0.4, 40 if full else 37, 100 if full else 66, 0.2)
                for i in range(n): self.note('rock', t + i, 0.3, 42, 54 if i % 2 else 70, 0.3)
                if b == 0 and full: self.note('rock', t, 4, 49, 96, 0)
                if fill and full:
                    for i in range(8): self.note('rock', t + n - 2 + i * 0.25, 0.3, (48, 48, 47, 47, 45, 45, 41, 41)[i], 76 + i * 5, 0.2)
            elif kind == 'bodhran':
                for i, v in enumerate([84, 40, 56, 72, 42, 60] if n == 6 else [86, 40, 62, 44, 78, 42, 66, 52]): self.note('taiko', t + i, 0.8, 55 if v > 65 else 62, v * 0.8, 0.6)
                for i in ([2, 5] if n == 6 else [2, 6]): self.hit(t + i, 54, 44)
            elif kind.startswith('taiko'):
                lv = int(kind[-1])
                pat = {6: {1: [(0, 96)], 2: [(0, 108), (3, 88), (5, 70)], 3: [(0, 120), (2, 74), (3, 104), (4, 74), (5, 86)]},
                       8: {1: [(0, 96), (3, 66)], 2: [(0, 110), (3, 84), (6, 92)], 3: [(0, 122), (2, 74), (3, 104), (4, 82), (5, 74), (6, 110), (7, 80)]}}[n][lv]
                for i, v in pat:
                    self.note('taiko', t + i, 1.5, 41 if v > 95 else 48, v, 0.4)
                    if v > 100: self.hit(t + i, 35, v - 22); self.note('taiko', t + i, 1.5, 36, v - 8, 0.4)
                if fill and lv > 1:
                    for i in range(6): self.note('taiko', t + n - 1.5 + i * 0.25, 0.4, 50 - i * 2, 70 + i * 9, 0.3)
                if b == 0 and lv > 1: self.hit(t, 49, 88 + lv * 6)
                if b == 4 and lv == 3: self.hit(t, 57, 92)
            elif kind == 'werbel':
                for i, v in ([(2, 62), (3, 48), (5, 66)] if n == 6 else [(1, 44), (2, 74), (3.5, 46), (4, 52), (5, 44), (6, 80), (7, 50), (7.5, 58)]): self.hit(t + i, 38, v * 0.75)
            elif kind == 'kotly':
                c = chords[b]
                self.note('kotly', t, 2, self.near(c, c, 40), 100, 0.4)
                if fill:
                    for i in range(12): self.note('kotly', t + n - 3 + i * 0.25, 0.3, self.near(c, c, 40), 52 + i * 5, 0.3)

    def build(self):
        t = 0
        form = self.d['form']
        for s, (tune, layers, *tr) in enumerate(form):
            self.tr = tr[0] if tr else 0
            if s and not self.d.get('cichy'):                      # filmowe wejście w sekcję: narastający szum i uderzenie
                big = 'sub' in layers.split()
                self.fx.append(('szum', t - self.n, 1.0 if big else 0.45, self.n))
                if big: self.fx.append(('bum', t, self.near(0, 0, 30), 6))
            for spec in layers.split(): self.layer(spec, tune, t, s, len(form) - 1)
            t += 8 * self.n
        # zakończenie: wybrzmiewający akord toniczny – pętla wraca po oddechu do cichego początku
        for ins, cen, v in (('pad', 58, 84), ('chor', 62, 80), ('harfa', 60, 80)):
            for d in (0, 2, 4): self.note(ins, t, self.n * 0.9, self.near(d, 0, cen), v)
        self.note('kontrabas', t, self.n * 0.9, self.near(0, 0, 36), 92)
        if not self.d.get('cichy'): self.note('taiko', t, 2, 36, 104); self.fx.append(('bum', t, self.near(0, 0, 30), 6))
        self.length = t + self.n
        return self

    def midi(self, path, part):
        PPQ = 480
        ev = sorted(((round(t * PPQ), 0 if m[0] == 0x80 else 1 if m[0] != 0x90 else 2, c, m) for t, c, m in self.ev if c // 16 == part), key=lambda e: e[:2])
        def var(x):
            out = [x & 127]; x >>= 7
            while x: out.append(x & 127 | 128); x >>= 7
            return bytes(out[::-1])
        body = b'\x00\xff\x51\x03' + round(60e6 / self.d['tempo']).to_bytes(3, 'big') + (b'\x00\xc9\x10' if part else b'\x00\xc9\x30')      # zestaw perkusji orkiestrowej
        now = 0
        for t, _, c, m in ev:
            body += var(t - now) + bytes([m[0] | c % 16]) + m[1:]; now = t
        body += b'\x00\xff\x2f\x00'
        Path(path).write_bytes(b'MThd' + struct.pack('>IHHH', 6, 0, 1, PPQ) + b'MTrk' + struct.pack('>I', len(body)) + body)


def hall(sr, rng):
    """Pogłos dużej sali: gasnący szum, wyższe tony gasną szybciej."""
    n = int(sr * 2.6); t = np.arange(n) / sr
    out = []
    for _ in range(2):
        x = rng.standard_normal(n)
        lo = sosfilt(butter(2, 1800, 'low', fs=sr, output='sos'), x) * np.exp(-t * 2.4)
        hi = sosfilt(butter(2, [1800, 7000], 'band', fs=sr, output='sos'), x) * np.exp(-t * 4.6)
        y = np.concatenate([np.zeros(int(sr * 0.022)), (lo + 0.6 * hi) * np.minimum(1, t / 0.012)])
        out.append(sosfilt(butter(2, 160, 'high', fs=sr, output='sos'), y))
    ir = np.stack(out, 1)
    return ir / np.sqrt((ir ** 2).sum(0))


def effects(s, sr, n):
    """Efekty liczone wprost: głęboki sub-bas, narastający szum przed sekcją i niskie uderzenie."""
    y = np.zeros((n, 2)); q = 60 / s.d['tempo']; rng = np.random.default_rng(3)
    for kind, t, p, d in s.fx:
        a = int(max(0, t) * q * sr); m = min(int(d * q * sr * (1.0 if kind != 'bum' else 1.6)), n - a)
        if m <= 0: continue
        u = np.arange(m) / sr; k = u / (m / sr)
        if kind == 'sub':
            f = 440 * 2 ** ((p - 69) / 12)
            w = np.sin(2 * np.pi * f * u) + 0.25 * np.sin(4 * np.pi * f * u)
            pulse = 0.55 + 0.45 * np.exp(-((u / q) % (3 if s.n == 6 else 4)) * 0.9)      # „pompowanie” w rytmie bębnów
            e = w * pulse * np.minimum(1, np.minimum(u, u[-1] - u) / 0.02) * 0.085; st = (1, 1)
        elif kind == 'bum':
            f = 34 + 60 * np.exp(-u * 9)
            e = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-u * 2.6) * 0.30; st = (1, 1)
        else:
            z = rng.standard_normal(m); lo = sosfilt(butter(2, [300, 1500], 'band', fs=sr, output='sos'), z); hi = sosfilt(butter(2, [2500, 9000], 'band', fs=sr, output='sos'), z)
            e = (lo * (1 - k) + hi * k) * k ** 2.5 * np.minimum(1, (1 - k) / 0.02) * 0.075 * p
            y[a:a + m, 0] += e * np.cos(k * 1.4); y[a:a + m, 1] += e * np.sin(0.17 + k * 1.4); continue
        y[a:a + m, 0] += e * st[0]; y[a:a + m, 1] += e * st[1]
    return y


def master(x, sr, seconds, s):
    x = x.astype(np.float64) / 32768
    x = np.concatenate([x, np.zeros((sr * 3, 2))])[:int(sr * (seconds + 1.6))]
    x = sosfilt(butter(2, 32, 'high', fs=sr, output='sos'), x, axis=0)
    ir = hall(sr, np.random.default_rng(7))
    wet = np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in range(2)], 1)
    x = x + 0.36 * wet
    mid, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2                  # szersza panorama, cieplejszy dół
    x = np.stack([mid + 1.35 * side, mid - 1.35 * side], 1)
    x += 0.35 * sosfilt(butter(1, 140, 'low', fs=sr, output='sos'), x, axis=0)
    x *= 0.13 / np.sqrt((x ** 2).mean())
    x += effects(s, sr, len(x))
    # wolny kompresor: ciche początki zostają cichsze, ale słyszalne pod dźwiękami gry
    env = np.sqrt(np.maximum(1e-9, fftconvolve((x ** 2).mean(1), np.hanning(int(sr * 0.8)) / np.hanning(int(sr * 0.8)).sum(), 'same')))
    ref = np.sqrt((x ** 2).mean())
    x *= ((np.maximum(env, ref * 0.12) / ref) ** -0.4)[:, None]
    x *= 10 ** (-16 / 20) / np.sqrt((x ** 2).mean())
    x = np.tanh(x * 1.05) / 1.05
    x *= min(1, 0.94 / np.abs(x).max())
    f = int(sr * 1.4); x[-f:] *= (np.linspace(1, 0, f) ** 1.5)[:, None]
    return x


def render(name, a, tmp):
    import lameenc
    s = Song(name).build()
    x = None
    for part in range(2 if max(s.chan.values()) > 15 or s.rockset else 1):       # do 16 kanałów w jednym przebiegu syntezatora
        mid, wav = f'{tmp}/{name}{part}.mid', f'{tmp}/{name}{part}.wav'
        s.midi(mid, part)
        subprocess.run([a.synth, '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.35', '-r', '44100', '-F', wav, a.sf, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sr, y = wavfile.read(wav)
        y = y.astype(np.float64)
        if x is None: x = y
        else:
            if len(y) > len(x): x, y = y, x
            x[:len(y)] += y
    clip = (np.abs(x) >= 32767).mean()
    sec = s.length * 60 / s.d['tempo']
    y = master(x, sr, sec, s)
    enc = lameenc.Encoder(); enc.set_bit_rate(a.kbps); enc.set_in_sample_rate(sr); enc.set_channels(2); enc.set_quality(2); enc.silence()
    (OUT / f'{name}.mp3').write_bytes(enc.encode((y * 32767).astype('<i2').tobytes()) + enc.flush())
    part = 8 * s.n * 60 / s.d['tempo']
    lv = [20 * np.log10(np.sqrt((y[int(i * part * sr):int((i + 1) * part * sr)] ** 2).mean())) for i in range(len(s.d['form']))]
    # ile mocnych części taktu melodii to dźwięki akordu
    ok = [(int(bar[0]) - c) % 7 in (0, 2, 4) for t in 'AB' for bar, c in zip(s.sound[t], s.d[t][0])]
    return f'{name:9} {sec:5.0f} s  {len(s.chan) + 1:2} instr.  głośność sekcji {" ".join(f"{v:.0f}" for v in lv)} dB  szczyt {np.abs(y).max():.2f}  przester {clip:.5f}  zgodność z akordem {sum(ok)}/{len(ok)}'


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--synth', required=True); ap.add_argument('--sf', required=True)
    ap.add_argument('--wyjscie', default=str(OUT)); ap.add_argument('--tylko', default=','.join(SONGS)); ap.add_argument('--kbps', type=int, default=112)
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding='utf8')
    OUT = Path(a.wyjscie); OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as ex:
        for line in ex.map(lambda n: render(n, a, tmp), a.tylko.split(',')): print(line, flush=True)
