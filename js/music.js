// Muzyka grana na żywo w kodzie (Web Audio) – każda kraina ma własną skalę, tempo i melodię.
// Melodia: 64 ósemki (8 taktów). Liczba = stopień skali, '.' = pauza, '-' = przytrzymanie.
// Własne utwory: plik assets/muzyka/<nazwa z TRACKS>.mp3 (albo .ogg) zastępuje melodię z kodu; gdy go brak, gra kod.
// Podczas sraczki (setUrgent) utwór przyspiesza i dochodzi komiczny bas „um-pa”.

const Music = (() => {
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  };
  const TRACKS = {
    menu: { bpm: 84, root: 55, scale: 'major', chords: [0, 2, 3, 0, 1, 4, 0, 4], lead: 'sine', arp: 'triangle',
      mel: '4 - . 2 - . 4 - 6 - . 4 - . 2 - 5 - . 7 - . 5 - 4 - - - . . . . 3 - . 5 - . 8 - 6 - . 4 - . 1 - 2 - . 4 - . 7 - 6 - - - 4 - . .' },
    las: { bpm: 98, root: 55, scale: 'major', chords: [0, 5, 3, 4, 0, 5, 1, 4], lead: 'triangle', arp: 'sine',
      mel: '4 - 2 . 4 5 7 - 5 - 4 . 2 - . . 3 - 5 . 7 8 7 5 4 - 1 - 1 . . . 4 - 2 . 4 5 7 - 9 - 8 7 5 - . . 3 4 5 3 1 - 3 - 4 - - - . . . .' },
    jaskinie: { bpm: 78, root: 57, scale: 'minor', chords: [0, 5, 2, 6, 0, 3, 5, 4], lead: 'sine', arp: 'triangle',
      mel: '7 - - . 4 - . . 5 - - . 2 - . . 4 - - 6 9 - . . 8 - 6 - 4 - . . 7 - 9 - 11 - . . 10 - 7 - 5 - . . 5 - 7 - 9 - 7 - 8 - - - . . . .' },
    ruiny: { bpm: 104, root: 52, scale: 'dorian', chords: [0, 3, 0, 6, 0, 3, 6, 0], lead: 'triangle', arp: 'triangle',
      mel: '7 . 7 8 9 - 7 . 5 - 7 5 3 - . . 4 . 4 5 7 - 4 . 6 - 5 - 3 - . . 7 . 9 10 11 - 9 . 10 - 9 7 5 - . . 6 - 8 6 5 - 3 - 7 - - - . . . .' },
    chmury: { bpm: 88, root: 53, scale: 'lydian', chords: [0, 1, 0, 4, 5, 1, 4, 0], lead: 'sine', arp: 'sine',
      mel: '9 - - 8 7 - 4 - 8 - - 7 5 - . . 7 - 9 - 11 - 9 - 8 - - - . . . . 9 - - 11 12 - 9 - 8 - 10 - 8 - 5 - 6 - 8 - 4 - 6 - 7 - - - . . . .' },
    zachod: { bpm: 106, root: 59, scale: 'minor', chords: [0, 5, 3, 4, 0, 2, 5, 4], lead: 'triangle', arp: 'triangle',
      mel: '4 - 7 - 9 8 7 . 5 - 7 . 9 - . . 5 - 3 - 7 5 3 . 4 - 6 - 8 - . . 11 - 9 - 7 8 9 . 9 - 8 6 4 - . . 5 7 9 7 5 - 7 - 8 - 6 - 4 . . .' },
    ucieczka: { bpm: 164, root: 55, scale: 'major', polka: true, chords: [0, 0, 4, 4, 0, 3, 4, 0], lead: 'square', arp: 'triangle',
      mel: '7 7 9 7 4 . 4 . 7 7 9 7 4 . . . 6 6 8 6 4 . 4 . 6 8 11 8 6 . . . 7 8 9 10 11 . 9 . 10 9 8 7 5 . . . 4 5 6 8 11 8 6 4 7 . 9 . 7 . . .' },
    final: { bpm: 118, root: 60, scale: 'major', chords: [0, 3, 4, 0, 5, 3, 4, 0], lead: 'triangle', arp: 'sine',
      mel: '4 . 4 5 7 - 4 . 5 - 7 - 8 - 5 . 6 - 8 - 11 - 8 . 9 - - - . . . . 9 - 7 - 5 - 7 9 8 - 7 - 5 - . . 6 7 8 6 4 - 6 - 7 - - - . . . .' },
  };
  // poziomy 2–5 Zaczarowanego Lasu: ta sama melodia w innym nastroju (tu tylko na wypadek braku plików)
  Object.assign(TRACKS, {
    las2: { ...TRACKS.las, bpm: 78, root: 50 }, las3: { ...TRACKS.las, bpm: 90, root: 57, lead: 'sine' },
    las4: { ...TRACKS.las, bpm: 84, root: 52, lead: 'sine', arp: 'triangle' }, las5: { ...TRACKS.las, bpm: 164, polka: true, lead: 'square' },
  });
  Object.assign(TRACKS, {                       // tak samo poziomy 2–5 Kryształowych Jaskiń
    jaskinie2: { ...TRACKS.jaskinie, bpm: 80, root: 52 }, jaskinie3: { ...TRACKS.jaskinie, bpm: 100, root: 59, arp: 'triangle' },
    jaskinie4: { ...TRACKS.jaskinie, bpm: 90, root: 55, lead: 'triangle' }, jaskinie5: { ...TRACKS.jaskinie, bpm: 164, root: 57, polka: true, lead: 'square' },
  });
  Object.assign(TRACKS, {                       // i poziomy 2–5 Ruin Zamku
    ruiny2: { ...TRACKS.ruiny, bpm: 96, root: 50, lead: 'triangle' }, ruiny3: { ...TRACKS.ruiny, bpm: 84, root: 54, lead: 'sine', arp: 'triangle' },
    ruiny4: { ...TRACKS.ruiny, bpm: 104, root: 48 }, ruiny5: { ...TRACKS.ruiny, bpm: 160, root: 50, polka: true, lead: 'square' },
  });
  Object.assign(TRACKS, {                       // i poziomy 2–5 Zamku w Chmurach
    chmury2: { ...TRACKS.chmury, bpm: 76, root: 48 }, chmury3: { ...TRACKS.chmury, bpm: 104, root: 50, arp: 'triangle' },
    chmury4: { ...TRACKS.chmury, bpm: 92, root: 57, lead: 'triangle' }, chmury5: { ...TRACKS.chmury, bpm: 160, root: 50, scale: 'minor', polka: true, lead: 'square' },
  });
  Object.assign(TRACKS, {                       // i poziomy 2–5 Krainy Zachodzącego Słońca
    zachod2: { ...TRACKS.zachod, bpm: 82, root: 57 }, zachod3: { ...TRACKS.zachod, bpm: 90, root: 64, lead: 'sine', arp: 'sine' },
    zachod4: { ...TRACKS.zachod, bpm: 98, root: 62, arp: 'sine' }, zachod5: { ...TRACKS.zachod, bpm: 160, root: 60, polka: true, lead: 'square' },
  });
  for (const k in TRACKS) TRACKS[k].mel = TRACKS[k].mel.split(' ');

  let on = store.get('kotek_muzyka', true) !== false;
  let id = null, urgent = false, ducked = false, frozen = false;
  let gain = null, echo = null, muffle = null, ac = null;
  let step = 0, nextT = 0;

  function ready() {
    ac = Sfx.context;
    if (!ac || ac.state !== 'running') return false;
    if (!gain) {
      gain = ac.createGain();
      gain.gain.value = 0;
      muffle = ac.createBiquadFilter();              // przytłumienie, gdy Fuzia zatrzymuje czas
      muffle.type = 'lowpass'; muffle.frequency.value = 20000;
      gain.connect(muffle); muffle.connect(Sfx.output);
      const d = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
      d.delayTime.value = 0.31; fb.gain.value = 0.33; wet.gain.value = 0.32;
      echo = ac.createGain();
      echo.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(gain);
    }
    return true;
  }
  // --- własne pliki: zwykły element audio, bo z file:// przeglądarka nie pozwala przetwarzać dźwięku ---
  const FILE_VOL = 0.32, EXT = ['mp3', 'ogg'];
  const files = {};
  function fileFor(name) {
    if (files[name]) return files[name];
    const f = files[name] = { el: null, state: 'missing' };
    if (typeof Audio === 'undefined') return f;
    f.state = 'loading';
    const el = f.el = new Audio();
    let n = 0;
    el.loop = true; el.preload = 'auto'; el.volume = 0;
    el.preservesPitch = el.mozPreservesPitch = el.webkitPreservesPitch = false;   // wolniej = niżej, szybciej = wyżej
    el.addEventListener('canplay', () => { f.state = 'ok'; });
    el.addEventListener('error', () => { if (++n < EXT.length) el.src = `assets/muzyka/${name}.${EXT[n]}`; else f.state = 'missing'; });
    el.src = `assets/muzyka/${name}.${EXT[0]}`;
    return f;
  }
  // Pilnuje plików: płynna głośność, wyciszanie poprzedniego utworu, tempo. Zwraca true, gdy bieżący utwór jest z pliku.
  function runFiles() {
    const audible = on && !Sfx.muted && !document.hidden && ready();
    const cur = id ? fileFor(id) : null;
    for (const name in files) {
      const f = files[name], el = f.el;
      if (f.state !== 'ok') continue;
      const target = f === cur && audible ? FILE_VOL * (ducked ? 0.35 : 1) * (frozen ? 0.5 : 1) : 0;
      if (target && el.paused && !f.starting) {
        f.starting = true;
        const p = el.play();
        if (p && p.then) p.then(() => { f.starting = false; }, () => { f.starting = false; }); else f.starting = false;
      }
      const d = target - el.volume;
      el.volume = Math.max(0, Math.min(1, Math.abs(d) < 0.02 ? target : el.volume + d * 0.18));
      if (!target && !el.volume && !el.paused) { el.pause(); if (f !== cur) el.currentTime = 0; }
      const rate = frozen ? 0.5 : urgent && !TRACKS[name].polka ? 1.2 : 1;
      if (f === cur && el.playbackRate !== rate) el.playbackRate = rate;
    }
    return !!cur && cur.state !== 'missing';
  }
  function setVolume() {
    if (gain) gain.gain.setTargetAtTime(on ? (ducked ? 0.35 : 1.1) : 0, ac.currentTime, 0.15);
    if (muffle) muffle.frequency.setTargetAtTime(frozen ? 420 : 20000, ac.currentTime, frozen ? 0.12 : 0.05);
  }
  function hz(tr, deg, oct = 0) {
    const s = SCALES[tr.scale], n = s.length;
    return 440 * Math.pow(2, (tr.root + 12 * (Math.floor(deg / n) + oct) + s[((deg % n) + n) % n] - 69) / 12);
  }
  function note(f, t, dur, type, vol, wet) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(vol * 0.45, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(gain);
    if (wet) g.connect(echo);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function schedule(tr, s, t, len) {
    const bar = Math.floor(s / 8) % 8, beat = s % 8, pass = Math.floor(s / 64) % 3;
    const ch = tr.chords[bar];
    const comic = tr.polka || urgent;
    if (comic) {                                          // „um-pa”
      if (beat % 2 === 0) note(hz(tr, ch + (beat % 4 ? 4 : 0), -2), t, len * 0.9, 'sawtooth', 0.26);
      else [0, 2, 4].forEach(k => note(hz(tr, ch + k, 0), t, len * 0.5, 'triangle', 0.09));
    } else {
      if (beat === 0) {
        note(hz(tr, ch, -2), t, len * 7, 'triangle', 0.22);
        [0, 2, 4].forEach(k => note(hz(tr, ch + k, -1), t, len * 8, 'sine', 0.05, true));   // tło akordowe
      }
      if (beat === 4) note(hz(tr, ch + 4, -2), t, len * 3, 'triangle', 0.12);
      note(hz(tr, ch + [0, 2, 4, 7, 4, 2, 4, 2][beat], 0), t, len * 1.6, tr.arp, 0.045, true);
    }
    // melodia: co trzecie przejście odpoczywa, żeby się nie znudziła
    const m = tr.mel[s % 64];
    if (m !== '.' && m !== '-' && (pass !== 2 || comic)) {
      let hold = 1;
      while (tr.mel[(s + hold) % 64] === '-' && hold < 8) hold++;
      note(hz(tr, +m, pass === 1 && !comic ? 1 : 0), t, len * hold * 0.95, tr.lead, tr.lead === 'square' ? 0.12 : 0.13, true);
    }
  }
  function tick() {
    if (runFiles()) { nextT = 0; return; }
    if (!id || !on || Sfx.muted || !ready()) return;
    const tr = TRACKS[id];
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;   // start lub powrót z uśpionej karty
    while (nextT < ac.currentTime + 0.25) {
      const len = 30 / (tr.bpm * (urgent && !tr.polka ? 1.45 : 1) * (frozen ? 0.5 : 1));
      schedule(tr, step++, nextT, len);
      nextT += len;
    }
  }
  if (typeof setInterval !== 'undefined') setInterval(() => { tick(); }, 60);

  return {
    TRACKS,
    fromFile: name => !!files[name] && files[name].state === 'ok',
    get on() { return on; },
    get current() { return id; },
    play(name) { if (id !== name) { id = name; step = 0; urgent = false; } if (ready()) setVolume(); },
    setUrgent(v) { urgent = !!v; },
    setFrozen(v) { if (frozen !== !!v) { frozen = !!v; if (ready()) setVolume(); } },
    duck(v) { if (ducked !== v) { ducked = v; if (ready()) setVolume(); } },
    refresh() { if (ready()) setVolume(); },
    toggle() { on = !on; store.set('kotek_muzyka', on); if (ready()) setVolume(); return on; },
  };
})();
