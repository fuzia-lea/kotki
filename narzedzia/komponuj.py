"""Oryginalna muzyka gry (celtyckie fantasy, orkiestra, chór, bębny) → assets/muzyka/*.mp3

Użycie:  python narzedzia/komponuj.py --synth fluidsynth.exe --sf MuseScore_General.sf3 [--tylko las,final]
Wymaga:  python -m pip install numpy scipy lameenc
         FluidSynth (github.com/FluidSynth/fluidsynth/releases)
         MuseScore_General.sf3 (ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/, licencja MIT)

Zapis melodii: stopień skali na ósemkę (0 = pryma, 7 = oktawa wyżej), '-' przytrzymanie, '.' pauza, 8 taktów w wierszu.
Sekcja utworu: (melodia 'A' / 'B', lista warstw). Warstwy są opisane w funkcji layer().
"""
import argparse, os, random, struct, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'muzyka'
SCALES = dict(minor=[0, 2, 3, 5, 7, 8, 10], dorian=[0, 2, 3, 5, 7, 9, 10], lydian=[0, 2, 4, 6, 7, 9, 11], major=[0, 2, 4, 5, 7, 9, 11])
# numery instrumentów General MIDI; (program, głośność, panorama)
INS = dict(skrzypce=(40, 96, 50), smyczki=(48, 88, 44), pad=(49, 68, 74), staccato=(48, 92, 40), wiolonczela=(42, 104, 82), kontrabas=(43, 104, 80),
           harfa=(46, 100, 30), dzwonki=(9, 62, 90), celesta=(8, 84, 88), chor=(52, 84, 64), chorO=(53, 96, 64), trabki=(56, 74, 78), puzony=(57, 84, 86),
           rogi=(60, 92, 36), tuba=(58, 88, 76), flet=(73, 106, 56), fletnia=(75, 112, 62), whistle=(78, 88, 60), fiddle=(110, 122, 52),
           lutnia=(24, 88, 34), dulcimer=(15, 80, 96), fagot=(70, 100, 72), kotly=(47, 112, 64), taiko=(116, 122, 64), gitara=(30, 38, 28), dzwony=(14, 74, 64))

# n = ósemek w takcie (6 → 6/8, 8 → 4/4), tempo = ósemek na minutę
SONGS = {
    'las': dict(n=6, tempo=290, key=62, scale='dorian',
        A=([0, 6, 3, 0, 2, 6, 4, 0], '7 - 4 7 8 9 | 8 - 6 8 9 10 | 10 - 7 5 - 7 | 9 - 8 7 - . | 9 - 11 13 - 11 | 10 - 8 6 - 8 | 11 - 8 6 7 8 | 7 - - - . .'),
        B=([2, 6, 0, 4, 2, 6, 3, 0], '13 - 12 11 - 9 | 13 - - 10 11 12 | 11 - 9 7 - 9 | 8 - 11 - . . | 13 - 12 11 9 11 | 10 - 8 13 - 12 | 12 - 10 7 8 10 | 7 - - - . .'),
        form=[('A', 'harfa fletnia:mel pad:cicho'), ('A', 'harfa whistle:mel lutnia:arp kontrabas:bas bodhran'), ('B', 'harfa fiddle:mel pad chorO bodhran kontrabas:bas dzwonki:blask'),
              ('A', 'smyczki:mel fiddle:mel rogi:kontra chor pad kontrabas:bas taiko2 lutnia:arp'), ('B', 'smyczki:mel whistle:mel+ rogi:kontra chor pad staccato:ost kontrabas:bas taiko3 kotly'),
              ('B', 'harfa skrzypce:mel chorO pad:cicho kontrabas:bas'), ('A', 'harfa fletnia:mel fiddle:mel pad lutnia:arp kontrabas:bas bodhran')]),
    'jaskinie': dict(n=8, tempo=168, key=57, scale='minor', harm=True,
        A=([0, 5, 3, 4, 0, 2, 5, 4], '4 - - - 7 - 9 - | 9 - - 7 5 - - - | 7 - - - 10 - 9 7 | 8 - - - - - . . | 9 - - - 11 - 9 7 | 9 - - 11 13 - 11 - | 12 - - 11 9 - 7 - | 8 - - - - - . .'),
        B=([5, 6, 0, 0, 5, 6, 2, 4], '14 - 12 - 9 - 12 - | 13 - - - 10 - 8 - | 11 - - 9 7 - 9 - | 11 - - - - - . . | 12 - 14 - 16 - 14 12 | 13 - - - 15 - 13 - | 13 - 11 - 9 - 11 - | 11 - - - - - . .'),
        form=[('A', 'celesta:arp chorO:cicho wiolonczela:mel-'), ('B', 'celesta:arp harfa fletnia:mel pad chorO kontrabas:bas dzwonki:blask'),
              ('A', 'celesta:arp smyczki:mel wiolonczela:mel- chor pad kontrabas:bas taiko1 staccato:ost'), ('B', 'harfa celesta:arp smyczki:mel rogi:kontra chor pad kontrabas:bas taiko2 kotly')]),
    'ruiny': dict(n=8, tempo=192, key=64, scale='minor', harm=True,
        A=([0, 0, 5, 6, 0, 3, 5, 4], '0 - - 4 4 - 2 3 | 4 - - 7 6 4 2 - | 5 - - 7 9 - 7 5 | 6 - - 8 8 - . 6 | 7 - - 9 8 7 4 - | 10 - - 9 7 - 5 - | 9 - 7 - 5 - 7 - | 8 - - - - - . .'),
        B=([5, 6, 0, 2, 5, 6, 4, 4], '9 - - 7 9 - 12 - | 10 - - 8 10 - 13 - | 11 - - 9 11 - 14 - | 13 - 11 - 9 - - - | 12 - - 11 9 - 7 - | 10 - - 11 13 - 10 - | 11 - - - 8 - 11 - | 11 - - - - - . .'),
        form=[('A', 'staccato:ost kontrabas:bas rogi:mel- taiko1'), ('B', 'staccato:ost wiolonczela:mel- fiddle:mel pad kontrabas:bas taiko1 chorO'),
              ('A', 'staccato:ost rogi:mel- smyczki:mel puzony:akcent chor kontrabas:bas taiko2 werbel'), ('B', 'staccato:ost smyczki:mel trabki:mel- rogi:kontra puzony:akcent chor pad kontrabas:bas taiko3 werbel kotly')]),
    'chmury': dict(n=6, tempo=230, key=65, scale='lydian',
        A=([0, 1, 0, 4, 5, 1, 4, 0], '4 - - 7 - 8 | 10 - - 8 - - | 9 - 8 7 - 4 | 8 - - - - . | 9 - 10 12 - 9 | 10 - - 12 - 10 | 11 - 10 8 - 6 | 7 - - - - .'),
        B=([5, 4, 0, 1, 5, 4, 1, 0], '12 - - 14 - 12 | 11 - - 13 - 11 | 11 - 9 7 - 9 | 10 - - - - . | 12 - 14 16 - 14 | 15 - 13 11 - - | 12 - 10 8 - 10 | 11 - - - - .'),
        form=[('A', 'harfa flet:mel pad:cicho dzwonki:blask'), ('A', 'harfa skrzypce:mel chorO pad kontrabas:bas'), ('B', 'harfa smyczki:mel rogi:kontra chor pad kontrabas:bas taiko1 dzwonki:blask'),
              ('A', 'harfa fletnia:mel chorO:cicho pad:cicho'), ('B', 'harfa smyczki:mel flet:mel+ rogi:kontra chor pad staccato:ost kontrabas:bas taiko2 kotly'), ('A', 'harfa smyczki:mel trabki:mel- rogi:kontra chor pad kontrabas:bas taiko2 kotly')]),
    'zachod': dict(n=8, tempo=276, key=59, scale='minor', harm=True,
        A=([0, 5, 2, 6, 0, 5, 3, 4], '7 - - 8 9 - 7 - | 9 - - 8 7 - 5 - | 9 - - 11 13 - 11 - | 10 - - 9 8 - - - | 11 - - 9 7 - 9 - | 12 - - 11 9 - 12 - | 10 - 12 - 14 - 12 - | 11 - - - - - . .'),
        B=([5, 6, 0, 0, 3, 0, 4, 4], '14 - - 12 14 - 16 - | 15 - - 13 15 - 17 - | 16 - - 14 11 - 14 - | 16 - - - - - . . | 17 - - 16 14 - 12 - | 14 - - 11 9 - 11 - | 13 - 11 - 8 - 11 - | 11 - - - - - . .'),
        form=[('A', 'staccato:ost fiddle:mel kontrabas:bas taiko1 chorO:cicho'), ('A', 'staccato:ost smyczki:mel rogi:kontra pad kontrabas:bas taiko2'), ('B', 'staccato:ost smyczki:mel chor rogi:kontra puzony:akcent kontrabas:bas taiko3 kotly werbel'),
              ('A', 'harfa skrzypce:mel chorO pad:cicho wiolonczela:mel-'), ('A', 'staccato:ost trabki:mel- smyczki:mel chor puzony:akcent kontrabas:bas taiko2 werbel'),
              ('B', 'staccato:ost smyczki:mel fiddle:mel trabki:mel- chor pad rogi:kontra puzony:akcent kontrabas:bas taiko3 werbel kotly dzwony:blask')]),
    'ucieczka': dict(n=8, tempo=336, key=55, scale='minor', harm=True,
        A=([0, 0, 6, 6, 5, 5, 4, 4], '7 4 7 8 9 8 7 4 | 7 8 9 11 9 8 7 - | 6 3 6 8 10 8 6 3 | 8 10 13 10 8 - 6 - | 5 7 9 7 12 9 7 5 | 9 12 14 12 9 7 5 - | 8 4 8 11 13 11 8 6 | 11 8 6 8 4 - . .'),
        B=([3, 0, 3, 0, 5, 6, 4, 4], '10 - 12 - 14 - 12 10 | 11 - 9 7 9 - 11 - | 10 - 12 - 14 - 17 - | 16 - 14 11 9 - - - | 12 - 14 - 16 14 12 9 | 13 - 15 - 17 15 13 10 | 15 13 11 8 11 13 15 18 | 18 - 15 - 11 - . .'),
        form=[('A', 'fagot:mel- tuba:umpa lutnia:umpa bodhran'), ('A', 'fiddle:mel fagot:mel- tuba:umpa staccato:ost taiko2'), ('B', 'smyczki:mel fiddle:mel gitara:ost chor kontrabas:bas taiko3 rogi:kontra'),
              ('A', 'whistle:mel fagot:mel- lutnia:umpa tuba:umpa bodhran staccato:ost'), ('A', 'fiddle:mel trabki:mel- gitara:ost puzony:akcent chor kontrabas:bas taiko3 werbel'),
              ('B', 'smyczki:mel fiddle:mel whistle:mel+ gitara:ost chor puzony:akcent rogi:kontra kontrabas:bas taiko3 werbel kotly')]),
    'final': dict(n=8, tempo=240, key=62, scale='major',
        A=([0, 4, 5, 3, 0, 3, 4, 0], '4 - - 5 7 - 9 - | 8 - - 7 6 - 4 - | 9 - - 7 5 - 7 - | 10 - - 9 7 - 5 - | 9 - - 10 11 - 9 - | 12 - - 10 7 - 10 - | 11 - 8 - 6 - 8 - | 7 - - - - - . .'),
        B=([5, 3, 0, 4, 5, 3, 4, 0], '12 - - 14 12 - 9 - | 10 - - 12 10 - 7 - | 11 - - 9 11 - 14 - | 13 - - - 11 - - - | 16 - - 14 12 - 14 - | 17 - - 16 14 - 12 - | 15 - 13 - 11 - 13 - | 14 - - - - - . .'),
        form=[('A', 'harfa rogi:mel- pad kontrabas:bas dzwonki:blask'), ('A', 'harfa smyczki:mel fiddle:mel chorO pad kontrabas:bas taiko2'), ('B', 'smyczki:mel trabki:mel- rogi:kontra chor pad staccato:ost kontrabas:bas taiko2 kotly dzwony:blask'),
              ('A', 'harfa whistle:mel fiddle:mel lutnia:arp kontrabas:bas bodhran'), ('B', 'smyczki:mel fiddle:mel trabki:mel- rogi:kontra puzony:akcent chor pad staccato:ost kontrabas:bas taiko3 werbel kotly dzwony:blask')]),
}


class Song:
    def __init__(self, name):
        self.name, self.d = name, SONGS[name]
        self.n, self.sc = self.d['n'], SCALES[self.d['scale']]
        self.rnd = random.Random(name)
        self.ev = []                  # (czas w ósemkach, dane MIDI)
        self.chan = {}
        self.sound = {t: [([(None if x == '.' else x) for x in bar.split()]) for bar in self.d[t][1].split('|')] for t in 'AB'}
        for t in 'AB':
            assert len(self.sound[t]) == 8 and all(len(b) == self.n for b in self.sound[t]), (name, t, [len(b) for b in self.sound[t]])

    def pitch(self, deg, chord, low, high=None):
        """Stopień skali → numer nuty w oktawie zaczynającej się od `low`; w molowej dominancie podwyższona septyma."""
        k = self.d['key'] % 12
        p = k - 12 * (k >= 7) + 12 * (deg // 7) + self.sc[deg % 7]
        if self.d.get('harm') and chord == 4 and deg % 7 == 6: p += 1
        return p + low

    def near(self, deg, chord, center):
        p = self.pitch(deg, chord, 0)
        return p + 12 * round((center - p) / 12)

    def ch(self, ins):
        if ins == 'bebny': return 9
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

    def melody(self, ins, tune, t0, shift, vel, legato=True):
        prev = None
        cells = [(b, i, x) for b, bar in enumerate(self.sound[tune]) for i, x in enumerate(bar)]
        k = 0
        while k < len(cells):
            b, i, x = cells[k]; k += 1
            if x in (None, '-'): continue
            ln = 1
            while k < len(cells) and cells[k][2] == '-': ln += 1; k += 1
            chord = self.d[tune][0][b]
            p = self.pitch(int(x), chord, shift)
            t = t0 + b * self.n + i
            accent = 9 if i == 0 else 4 if i in (3, 4) else 0
            v = vel + accent + 8 * np.sin(np.pi * (b % 4 + i / self.n) / 4)     # fraza wznosi się i opada
            if ins in ('fiddle', 'whistle', 'fletnia', 'flet') and ln >= 2 and prev is not None and self.rnd.random() < 0.4:
                self.note(ins, t - 0.14, 0.13, self.pitch(int(x) + 1, chord, shift), v - 22, 0)    # celtycka przednutka
            self.note(ins, t, ln * (1.03 if legato else 0.7), p, v)
            prev = p

    def layer(self, spec, tune, t0, sec, last):
        ins, _, mode = spec.partition(':')
        n, T = self.n, 8 * self.n
        chords = self.d[tune][0]
        k6 = self.d['key'] % 12
        power = sec / max(1, last)
        beats = [0, 3] if n == 6 else [0, 2, 4, 6]
        if ins.startswith('taiko') or ins in ('bodhran', 'werbel', 'kotly'): return self.drums(ins, chords, t0)
        if mode.startswith('mel'):
            shift = 60 + {'': 0, '-': -12, '+': 12}[mode[3:]]
            if ins == 'smyczki':                                    # skrzypce w oktawach + solowe skrzypce dla wyrazistości
                self.melody('smyczki', tune, t0, shift, 88); self.melody('smyczki', tune, t0, shift - 12, 74); self.melody('skrzypce', tune, t0, shift, 70)
            else: self.melody(ins, tune, t0, shift, 90, ins != 'fagot')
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
                for i, o in enumerate(pat):
                    v = 78 + 18 * (i in beats[::2] or i == 0) + 6 * power
                    self.note(ins, t + i, 0.42, hi(o), v, 0.5)
                    if ins == 'gitara': self.note(ins, t + i, 0.42, hi(o) + 7, v, 0.5)
                    elif i % 2 == 1 and n == 8: self.note(ins, t + i + 0.5, 0.3, hi(o), v - 20, 0.5)
            elif mode == 'bas':
                p = self.near(c, c, 36)
                for i in ([0, 3] if n == 6 else [0, 3, 4, 6]): self.note(ins, t + i, 1.4 if n == 8 else 2.6, p, 92 if i == 0 else 78)
                self.note('wiolonczela', t, n * 0.95, p + 12, 66)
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
            if kind == 'bodhran':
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
        for s, (tune, layers) in enumerate(form):
            for spec in layers.split(): self.layer(spec, tune, t, s, len(form) - 1)
            t += 8 * self.n
        # zakończenie: wybrzmiewający akord toniczny – pętla wraca po oddechu do cichego początku
        for ins, cen, v in (('pad', 58, 84), ('chor', 62, 80), ('harfa', 60, 80)):
            for d in (0, 2, 4): self.note(ins, t, self.n * 0.9, self.near(d, 0, cen), v)
        self.note('kontrabas', t, self.n * 0.9, self.near(0, 0, 36), 92); self.note('taiko', t, 2, 36, 104)
        self.length = t + self.n
        return self

    def midi(self, path, part):
        PPQ = 480
        ev = sorted(((round(t * PPQ), 0 if m[0] == 0x80 else 1 if m[0] != 0x90 else 2, c, m) for t, c, m in self.ev if c // 16 == part), key=lambda e: e[:2])
        def var(x):
            out = [x & 127]; x >>= 7
            while x: out.append(x & 127 | 128); x >>= 7
            return bytes(out[::-1])
        body = b'\x00\xff\x51\x03' + round(60e6 / self.d['tempo']).to_bytes(3, 'big') + b'\x00\xc9\x30'      # zestaw perkusji orkiestrowej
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


def master(x, sr, seconds):
    x = x.astype(np.float64) / 32768
    x = np.concatenate([x, np.zeros((sr * 3, 2))])[:int(sr * (seconds + 1.6))]
    x = sosfilt(butter(2, 32, 'high', fs=sr, output='sos'), x, axis=0)
    ir = hall(sr, np.random.default_rng(7))
    wet = np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in range(2)], 1)
    x = x + 0.32 * wet
    # wolny kompresor: ciche początki zostają cichsze, ale słyszalne pod dźwiękami gry
    env = np.sqrt(np.maximum(1e-9, fftconvolve((x ** 2).mean(1), np.hanning(int(sr * 0.8)) / np.hanning(int(sr * 0.8)).sum(), 'same')))
    ref = np.sqrt((x ** 2).mean())
    x *= ((np.maximum(env, ref * 0.12) / ref) ** -0.4)[:, None]
    x *= 10 ** (-17 / 20) / np.sqrt((x ** 2).mean())
    x = np.tanh(x * 1.05) / 1.05
    x *= min(1, 0.94 / np.abs(x).max())
    f = int(sr * 1.4); x[-f:] *= (np.linspace(1, 0, f) ** 1.5)[:, None]
    return x


def render(name, a, tmp):
    import lameenc
    s = Song(name).build()
    x = None
    for part in range(2 if max(s.chan.values()) > 15 else 1):       # do 16 kanałów w jednym przebiegu syntezatora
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
    y = master(x, sr, sec)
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
    ap.add_argument('--tylko', default=','.join(SONGS)); ap.add_argument('--kbps', type=int, default=112)
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding='utf8')
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as ex:
        for line in ex.map(lambda n: render(n, a, tmp), a.tylko.split(',')): print(line, flush=True)
