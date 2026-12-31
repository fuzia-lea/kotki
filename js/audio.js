// Efekty dźwiękowe generowane w kodzie (Web Audio) – bez plików audio.

const Sfx = (() => {
  let ctx = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem('kotek_muted') === '1'; } catch (e) { /* brak dostępu */ }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  let noiseBuf = null;
  function noise(dur, vol, freq, delay = 0, filterType = 'bandpass') {
    const c = ensure();
    if (!c || muted) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  return {
    unlock: ensure,
    get muted() { return muted; },
    get context() { return ctx; },
    get output() { return master; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('kotek_muted', muted ? '1' : '0'); } catch (e) { /* brak dostępu */ }
      if (master) master.gain.value = muted ? 0 : 0.35;
      return muted;
    },

    jump()  { tone(320, 0.14, 'square', 0.12, 640); },
    // kolejne smaczki zjedzone szybko po sobie brzmią coraz wyżej (n = długość serii)
    treat(n = 0) { const k = Math.pow(2, [0, 2, 4, 7, 9, 12][Math.min(n, 5)] / 12); tone(880 * k, 0.08, 'sine', 0.3); tone(1320 * k, 0.14, 'sine', 0.3, null, 0.07); },
    // zatrzymanie czasu: opadający „zjazd”, głęboki dzwon, potem tykanie i powrót w górę
    timeStop() { tone(1400, 0.7, 'sine', 0.22, 90); tone(700, 0.6, 'triangle', 0.12, 60); noise(0.5, 0.25, 500, 0, 'lowpass'); [196, 392, 587].forEach(f => tone(f, 1.6, 'sine', 0.13, null, 0.12)); },
    tick(n)    { tone(n % 2 ? 1500 : 2000, 0.05, 'square', 0.07); noise(0.03, 0.12, 3500); },
    timeGo()   { tone(110, 0.4, 'sine', 0.25, 1300); noise(0.35, 0.2, 2500, 0.05); [784, 1175, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.12, null, 0.25 + i * 0.05)); },
    timeReady(){ tone(1175, 0.18, 'sine', 0.12); tone(1760, 0.3, 'sine', 0.12, null, 0.08); },
    dash()  { noise(0.2, 0.3, 1800); tone(700, 0.16, 'sawtooth', 0.07, 220); },
    spring(){ tone(220, 0.28, 'triangle', 0.35, 900); tone(330, 0.2, 'sine', 0.2, 1200, 0.05); },
    crumble(){ noise(0.3, 0.22, 500, 0, 'lowpass'); noise(0.2, 0.18, 900, 0.18, 'lowpass'); },
    land()  { noise(0.06, 0.12, 300, 0, 'lowpass'); },
    gold()  { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.4, 'sine', 0.2, null, i * 0.07)); },
    star(n) { tone([784, 988, 1319][n] || 784, 0.45, 'triangle', 0.3); tone(([784, 988, 1319][n] || 784) * 2, 0.3, 'sine', 0.12, null, 0.03); },
    badge() { [784, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, null, i * 0.08)); },
    firework() { noise(0.5, 0.12, 700, 0, 'lowpass'); tone(1800, 0.3, 'sine', 0.05, 500); },
    crack() { noise(0.07, 0.25, 4500, 0, 'highpass'); tone(2600, 0.09, 'triangle', 0.12, 1800); tone(3400, 0.12, 'sine', 0.08, null, 0.03); },
    chomp() { noise(0.05, 0.3, 1200, 0, 'lowpass'); noise(0.05, 0.25, 1000, 0.09, 'lowpass'); },
    select(){ tone(660, 0.06, 'square', 0.1); },
    stomp() { tone(180, 0.2, 'square', 0.18, 520); noise(0.1, 0.15, 2000); },
    rune()  { tone(1568, 1.2, 'sine', 0.22); tone(2349, 1.0, 'sine', 0.1, null, 0.02); tone(3136, 0.8, 'sine', 0.05, null, 0.04); },
    poof()  { noise(0.35, 0.3, 900, 0, 'lowpass'); tone(520, 0.3, 'triangle', 0.15, 140); },
    rotten(){ tone(300, 0.25, 'sawtooth', 0.12, 120); tone(90, 0.6, 'sawtooth', 0.12, 55, 0.2); },
    rumble(){ tone(70, 0.45, 'sawtooth', 0.12, 48); tone(95, 0.3, 'triangle', 0.18, 60, 0.15); },
    gateOpen(){ noise(0.5, 0.22, 420, 0, 'lowpass'); tone(110, 0.45, 'sawtooth', 0.1, 190); tone(988, 0.12, 'sine', 0.14, null, 0.02); },
    gateShut(){ noise(0.18, 0.35, 260, 0, 'lowpass'); tone(130, 0.2, 'square', 0.12, 60); },
    book(){ for (let i = 0; i < 3; i++) noise(0.09, 0.16, 1500, i * 0.12); },
    lawina(){ noise(1.3, 0.3, 180, 0, 'lowpass'); noise(0.5, 0.16, 700, 0.25, 'lowpass'); tone(1900 + Math.random() * 900, 0.2, 'triangle', 0.05, 900, 0.3); tone(48, 1.1, 'sine', 0.3, 36); },
    // widmowy smok: machnięcie skrzydeł, ryk z syczącym ogniem, obrzydzone kichnięcie na końcu
    flap(){ noise(0.32, 0.22, 260, 0, 'lowpass'); noise(0.22, 0.07, 900, 0.06); },
    roar(){ tone(150, 1.0, 'sawtooth', 0.16, 58); tone(97, 1.1, 'square', 0.09, 44, 0.04); tone(420, 0.7, 'triangle', 0.08, 170, 0.05); noise(1.0, 0.3, 480, 0.05, 'lowpass'); noise(0.9, 0.12, 2600, 0.25, 'highpass'); },
    sneeze(){ tone(240, 0.35, 'sawtooth', 0.08, 420); noise(0.3, 0.3, 1600, 0.4); tone(520, 0.3, 'sawtooth', 0.1, 130, 0.4); },
    // Chmury: miękkie zapadnięcie, dzwoneczek tęczy, palnik balonu, pęknięcie, zawodząca śnieżyca
    puff(){ noise(0.22, 0.16, 600, 0, 'lowpass'); tone(420, 0.16, 'sine', 0.08, 260); },
    bell(){ [1319, 1976, 2637].forEach((f, i) => tone(f, 1.0 - i * 0.2, 'sine', 0.2 - i * 0.05)); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, 0.08 + i * 0.05)); },
    balloon(){ noise(0.6, 0.16, 700, 0, 'lowpass'); tone(200, 0.5, 'sine', 0.1, 340); },
    pop(){ noise(0.08, 0.45, 2200, 0, 'highpass'); tone(520, 0.12, 'square', 0.12, 120); },
    blizzard(){ noise(1.5, 0.22, 520, 0); noise(1.3, 0.12, 1500, 0.3); tone(310, 1.4, 'sine', 0.05, 520, 0.1); tone(420, 1.1, 'sine', 0.04, 250, 0.9); },
    thunder(){ noise(1.6, 0.26, 110, 0.25, 'lowpass'); tone(52, 1.2, 'sine', 0.2, 34, 0.25); },
    // Zachód: skrzypnięcie huśtawki, lądowanie gwiazdy, dzień i noc, syk Wielkiego Cienia
    swing(){ tone(300, 0.16, 'triangle', 0.07, 380); tone(250, 0.18, 'triangle', 0.06, 210, 0.14); noise(0.08, 0.08, 800, 0, 'lowpass'); },
    star2(){ [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.045)); noise(0.18, 0.14, 900, 0, 'lowpass'); },
    dusk(night){ (night ? [1047, 784, 659, 523] : [523, 659, 784, 1047]).forEach((f, i) => tone(f, 0.5, 'sine', 0.17, null, i * 0.07)); noise(0.4, 0.08, night ? 500 : 2600, 0.05); },
    hiss(){ noise(0.95, 0.2, 3800, 0, 'highpass'); noise(0.7, 0.12, 1500, 0.05); tone(130, 0.9, 'sawtooth', 0.09, 62); },
    shatter(){ noise(0.25, 0.3, 380, 0, 'lowpass'); noise(0.12, 0.2, 4200, 0, 'highpass'); tone(2200, 0.2, 'triangle', 0.09, 1200); },
    litter(){
      for (let i = 0; i < 4; i++) noise(0.12, 0.25, 3000, i * 0.18, 'highpass');
      tone(700, 0.6, 'sine', 0.18, 330, 0.8);
    },
    plop()  { tone(260, 0.12, 'sine', 0.3, 90); tone(140, 0.25, 'sine', 0.25, 60, 0.1); noise(0.15, 0.12, 400, 0.08, 'lowpass'); },
    grow()  { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, null, i * 0.09)); },
    win()   {
      [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'square', 0.1, null, i * 0.14));
      tone(1047, 1.2, 'sine', 0.2, null, 1.0);
    },
  };
})();
