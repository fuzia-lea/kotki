// Główna pętla gry, stany i logika rozgrywki.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let renderScale = 1;

function resize() {
  const fit = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const dpr = window.devicePixelRatio || 1;
  renderScale = Math.max(1, Math.round(fit * dpr));
  canvas.width = VIEW_W * renderScale;
  canvas.height = VIEW_H * renderScale;
  canvas.style.width = Math.floor(VIEW_W * fit) + 'px';
  canvas.style.height = Math.floor(VIEW_H * fit) + 'px';
  const v = document.getElementById('winieta');
  if (v) { v.style.width = canvas.style.width; v.style.height = canvas.style.height; }
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- STAN GRY

const G = {
  state: 'menu',
  t: 0,
  wt: 0,           // zegar świata: staje, gdy Fuzia zatrzyma czas
  wave: null,      // fala zatrzymania czasu (js/czas.js)
  stateT: 0,
  best: Math.max(0, store.get('kotek_best', 0) | 0),
  catIndex: Math.min(2, Math.max(0, store.get('kotek_cat', 0) | 0)),
  levelIndex: 0,
  menuSel: 0,
  pauseSel: 0,
  optSel: 0, optBack: 'menu', resetAsk: false,
  mapSel: 0, mapX: 0,            // poziom wybrany na ścieżce krainy
  landSel: 0, landX: 0,          // kraina wybrana na mapie
  resultSel: 0, introPage: 0,
  toasts: [],
  shake: 0, freeze: 0, iris: 1,
  score: 0,
  newRecord: false,
  cam: { x: 0, y: 0 },
  particles: [],
  pieces: [],
  texts: [],
};

function setState(s) {
  // zmiana ekranu odsłania się rosnącym kołem; pauza i powrót z niej – bez efektu
  const quiet = s === 'grow' || s === 'pause' || (G.state === 'pause' && s === 'play') || s === 'options' || G.state === 'options' || s === G.state;
  if (!quiet) G.iris = 0;
  G.state = s;
  G.stateT = 0;
  document.body.classList.toggle('playing', s === 'play');
  // dotykowy przycisk umiejętności: błyskawica (zryw) albo klepsydra (czas)
  const ab = CATS[G.catIndex].ability, btn = document.getElementById('tDash');
  document.body.classList.toggle('dash', ab === 'dash' || ab === 'time');
  if (btn) btn.textContent = ab === 'time' ? '⏳\uFE0E' : '⚡\uFE0E';
  const inLevel = ['card', 'play', 'grow', 'result', 'pause'].includes(s);
  if (s === 'end') Music.play('final');
  else if (inLevel) Music.play(LEVELS[G.levelIndex].muzyka);
  else if (s !== 'options') Music.play('menu');
  Music.setFrozen(inLevel && timeStopped());
  Music.duck(s === 'pause' || s === 'options' || s === 'card');
}

function startLevel(i) {
  G.newRecord = false;
  loadLevel(i);
  setState('card');
}

function openMap(sel) {
  G.mapSel = Math.max(0, Math.min(Save.data.unlocked, sel));
  G.landSel = G.landX = LEVELS[G.mapSel].sekcja;
  setState('map');
}
// Ścieżka krainy z jej poziomami; kraina z jednym poziomem nie ma ścieżki – zostaje mapa.
function openPath(sel) {
  openMap(sel);
  const list = levelsOf(G.landSel);
  if (list.length < 2) return;
  G.mapX = list.indexOf(G.mapSel);
  setState('path');
}
// Po ukończeniu poziomu: następny poziom na ścieżce albo mapa, gdy zaczyna się nowa kraina.
function goNext() {
  const i = G.levelIndex;
  if (i === LEVELS.length - 1) setState('end');
  else if (lastInSection(i)) openMap(i + 1);
  else openPath(i + 1);
}

function achieve(id) {
  if (Save.data.ach[id]) return;
  Save.data.ach[id] = 1;
  Save.flush();
  G.toasts.push({ a: ACHIEVEMENTS.find(a => a.id === id), t: 0 });
  Sfx.badge();
}

function shake(v) { if (Save.data.shake) G.shake = Math.max(G.shake, v); }

function loadLevel(i) {
  G.levelIndex = i;
  const level = parseLevel(LEVELS[i], i);
  G.level = level;
  const land = level.index;
  G.land = land;
  const sekcja = level.sekcja;
  G.score = 0;
  G.cat = new Cat(CATS[G.catIndex], sekcja);
  G.cat.placeAt(level.spawn.x, level.spawn.y);
  G.checkpoint = { x: level.spawn.x, y: level.spawn.y };
  G.treats = [];
  G.litters = [];
  G.runes = [];
  G.enemies = [];
  G.springs = [];
  G.golds = [];
  G.goldLitter = null;
  for (const o of level.objects) {
    if (o.ch === 'T') G.treats.push(new Treat(o, false));
    else if (o.ch === 'X') G.treats.push(new Treat(o, true));
    else if (o.ch === 'K') G.litters.push(new Litter(o));
    else if (o.ch === 'R') G.runes.push(new Rune(o, sekcja));
    else if (o.ch === 'M') G.enemies.push(new Mushroom(o, mushroomVariant(level, o), sekcja));
    else if (o.ch === 'W') G.enemies.push(new Wisp(o));
    else if (o.ch === 'S') G.springs.push(new Spring(o));
    else if (o.ch === 'B') G.springs.push(new BounceCap(o));
    else if (o.ch === 'Z') G.golds.push(o);
    else if (o.ch === 'G') { G.goldLitter = new GoldLitter(o); G.litters.push(G.goldLitter); }
  }
  // numer złotej rybki = kolejność od lewej (tak jest zapisywana w postępie)
  G.golds = G.golds.sort((a, b) => a.c - b.c).map((o, n) => new GoldFish(o, n, Save.hasGold(i, n)));
  G.wave = null;
  G.smok = null;
  G.poops = [];
  G.plopT = 0;
  G.collected = 0;
  G.diarrhea = 0;
  G.rumbleT = 0;
  G.litterT = 0;
  G.poofT = 0;
  G.levelTime = 0;
  G.fails = 0;
  G.combo = 0; G.comboT = 0;
  G.airStomps = 0;
  G.shake = 0; G.freeze = 0;
  G.scroll = 0; G.scrollWait = 1.4;
  Music.setUrgent(false);
  G.particles.length = 0;
  G.pieces = [];
  G.texts.length = 0;
  updateCamera(1, true);
}

// Który obrazek grzybka (pole `grzybki` w levels.js) – kolejne grzybki liczone od lewej.
function mushroomVariant(level, o) {
  const list = level.def.grzybki || [];
  if (!list.length) return 0;
  const order = level.objects.filter(m => m.ch === 'M').sort((a, b) => a.c - b.c || a.r - b.r);
  return list[order.indexOf(o) % list.length];
}

// Rekord = suma najlepszych wyników ze wszystkich krain.
function saveBest() {
  const sum = Save.totalScore();
  if (sum > G.best) {
    G.best = sum;
    G.newRecord = true;
    store.set('kotek_best', G.best);
  }
}

// Koniec krainy: gwiazdki (ukończenie, czas, bez wpadek), zapis i odznaki.
function completeLevel() {
  const i = G.levelIndex, L = LEVELS[i];
  const mask = 1 | (G.levelTime <= L.par ? 2 : 0) | (G.fails === 0 ? 4 : 0);
  G.result = { mask, time: G.levelTime, fails: G.fails, score: G.score, old: Save.data.best[i] || 0 };
  Save.finish(i, mask, G.score, G.cat.def.id);
  saveBest();
  achieve('mniam');
  if (G.fails === 0) achieve('lapki');
  if (Save.data.stars.filter(v => v & 2).length >= 3) achieve('strzala');
  if (CATS.every(c => Save.data.cats[c.id])) achieve('rodzina');
  if (Save.totalStars() >= Save.maxStars()) achieve('gwiazdy');
  if (L.escape) achieve('ulga');
}

// ---------------------------------------------------------------- EFEKTY

// Kula pęka: odłamki rozlatują się na boki, a rybka podskakuje łukiem do pyszczka kotka.
function crackTreat(tr) {
  const cx = tr.cx, cy = tr.cy;
  Sfx.crack();
  const shards = [1, 2, 3, 4, 5].map(i => Assets.get('shard' + i)).filter(Boolean);
  if (shards.length) {
    shards.forEach((img, i) => {
      const a = -Math.PI / 2 + (i - (shards.length - 1) / 2) * 0.75 + (Math.random() - 0.5) * 0.4;
      const s = 70 + Math.random() * 50;
      G.pieces.push({ kind: 'shard', img, x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, life: 0.7, max: 0.7 });
    });
  } else {
    burst(cx, cy, '#bfeaff', 10, 100);
  }
  burst(cx, cy, tr.rotten ? '#a6d65a' : '#d9f4ff', 6, 70);   // kropelki wody
  const fish = Assets.get(tr.rotten ? 'rotten_fish' : 'treat_fish');
  if (fish) G.pieces.push({ kind: 'fish', img: fish, x0: cx, y0: cy, x: cx, y: cy, t: 0, dur: 0.32, rotten: tr.rotten });
}

function catMouth() {
  const c = G.cat;
  return { x: c.cx + c.facing * c.w * 0.45, y: c.bottom - c.h * 0.7 };
}

function updatePieces(dt) {
  for (const p of G.pieces) {
    if (p.kind === 'shard') {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
      p.rot += p.vr * dt; p.life -= dt;
    } else {
      p.t += dt;
      const k = Math.min(1, p.t / p.dur), m = catMouth();
      p.dir = m.x >= p.x0 ? 1 : -1;               // rybka płynie przodem do pyszczka
      p.x = p.x0 + (m.x - p.x0) * k;
      p.y = p.y0 + (m.y - p.y0) * k - Math.sin(k * Math.PI) * 18;   // łuk
      if (k >= 1) {
        p.life = 0;
        if (!p.rotten) { Sfx.chomp(); burst(m.x, m.y, '#ffb34d', 5, 50); }
      } else p.life = 1;
    }
  }
  G.pieces = G.pieces.filter(p => p.life > 0);
}

function drawPieces(ctx) {
  for (const p of G.pieces) {
    const k = treatScale(p.img);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'shard') {
      ctx.globalAlpha = Math.min(1, p.life / p.max * 2);
      ctx.rotate(p.rot);
    } else {
      const q = Math.min(1, p.t / p.dur);
      const s = 1 - q * 0.55;                       // maleje, znikając w pyszczku
      ctx.scale(s * (p.dir || 1), s);
      ctx.rotate(-0.4 * Math.cos(q * Math.PI));   // najpierw w górę, potem w dół łuku
    }
    ctx.drawImage(p.img, -p.img.width * k / 2, -p.img.height * k / 2, p.img.width * k, p.img.height * k);
    ctx.restore();
  }
}

const DUST_COLORS = ['#cdb48c', '#b7a6e6', '#d4c3bb', '#ffffff', '#d8c8a8', '#a9d8c0', '#e8c878', '#d9b0e6', '#9adcec', '#e8f8ff', '#cfa0f0', '#ffcf7a', '#d86a90', '#d8e08a', '#e0d8a0', '#ecd08a', '#b8d08a', '#d8f0b8', '#e4f0b0', '#ffd0a0', '#f0f6ff', '#ffc8b0', '#a8e8b8', '#e0d8a0', '#a0e8e8'];

function burst(x, y, color, n = 12, speed = 120) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.6);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.6 + Math.random() * 0.4, max: 1, color, size: 1.5 + Math.random() * 2 });
  }
}

function floatText(x, y, str, color = '#fff') {
  G.texts.push({ x, y, str, color, life: 1.2 });
}

// ---------------------------------------------------------------- LOGIKA ROZGRYWKI

function fail(msg) {
  if (G.poofT > 0 || G.state !== 'play') return;
  const c = G.cat;
  if (timeStopped()) resumeTime();
  G.fails++;
  shake(5);
  Music.setUrgent(false);
  G.poofT = 0.6;
  burst(c.cx, c.y + c.h / 2, '#e9d8ff', 22, 160);
  Sfx.poof();
  G.score = Math.max(0, G.score - 20);
  floatText(c.cx, c.y - 10, msg ? `${msg} −20` : '−20', '#ffb3c8');
  G.diarrhea = 0;
  G.litterT = 0;
}

function respawn() {
  const c = G.cat;
  c.placeAt(G.checkpoint.x, G.checkpoint.y);
  c.facing = 1;
  c.invuln = 1.2;
  for (const st of G.level.stalactites) st.reset();
  for (const g of G.level.gates) g.reset();
  for (const p of G.level.platforms) if (p instanceof FlyBook || p instanceof Puff || p instanceof Rainbow) p.reset();
  G.level.night = false;                    // po wpadce zawsze wraca dzień
  for (const o of G.level.orbs) o.armed = true;
  c.timeCd = 0;                             // po wpadce moc jest od razu gotowa
  if (LEVELS[G.levelIndex].escape) {      // ucieczka rusza od kamienia, z chwilą na oddech
    G.scroll = Math.max(0, c.cx - 230);
    G.scrollWait = 1.1;
    G.smok = null;                        // smok nadlatuje od nowa
    updateCamera(1, true);
  }
  burst(c.cx, c.y + c.h / 2, '#9ff6ff', 14, 90);
}

function nearestLitter() {
  let best = null, bd = Infinity;
  for (const l of G.litters) {
    const d = Math.abs(l.x + l.w / 2 - G.cat.cx) + Math.abs(l.y - G.cat.y) * 0.5;
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}

// Kot nie zdążył do kuwety: zatrzymuje się, „plum”, zostaje kupka, a potem cofa się do kamienia.
function startPlop() {
  const c = G.cat;
  const L = G.level;
  G.diarrhea = 0;
  G.plopT = 0.9;
  c.vx = 0;
  // kupka ląduje za kotem, na najbliższym gruncie pod nim
  const px = c.cx - c.facing * c.w * 0.7;
  const tx = Math.floor(px / TILE);
  let ground = null;
  for (let ty = Math.floor((c.bottom - 1) / TILE); ty < L.h; ty++) {
    if (isSolid(L, tx, ty)) { ground = ty * TILE; break; }
  }
  if (ground !== null) G.poops.push(new Poop(px, ground, c.S));
  Sfx.plop();
  Music.setUrgent(false);
  achieve('plum');
  floatText(c.cx, c.y - 14, 'Plum! Za późno…', '#e2c49a');
}

// Uśpienie stworka: punkty, dźwięk, licznik odznak (wspólne dla skoku na głowę i zrywu).
function lull(e) {
  if (e instanceof Wisp) e.sleep(); else e.asleep = true;
  G.freeze = 0.05;
  shake(2);
  if (!G.cat.onGround && ++G.airStomps >= 2) achieve('hopsa');
  if (++Save.data.stomps >= 15) achieve('kolysanka');
  Save.flush();
  G.score += 25;
  Sfx.stomp();
  floatText(e.x + e.w / 2, e.y - 6, '+25 Dobranoc!', '#cfe8ff');
  burst(e.x + e.w / 2, e.y, '#ffffff', 8, 70);
}

function stomp(e) {
  const c = G.cat;
  c.vy = -c.phys.jumpV * (Input.held.jump ? 0.85 : 0.55);   // trzymany skok = wyższe odbicie
  c.launched = true;
  c.airDash = true;
  lull(e);
}

function startGrow() {
  if (timeStopped()) resumeTime();
  const L = LEVELS[G.levelIndex];
  const bonus = Math.max(0, Math.round((L.par - G.levelTime) * 5));
  G.score += bonus;
  G.diarrhea = 0;
  G.growFrom = G.cat.scale;
  const last = lastInSection(G.levelIndex);            // kotek rośnie dopiero po całej krainie
  G.growTo = last ? CAT_SIZES[G.level.sekcja + 1] || G.cat.scale * 1.3 : G.cat.scale;
  Music.setUrgent(false);
  floatText(G.cat.cx, G.cat.y - 30, last ? 'Mniam! Kotek rośnie!' : 'Mniam! Komplet smaczków!', '#ffe36b');
  if (bonus) floatText(G.cat.cx, G.cat.y - 12, `Bonus za czas +${bonus}`, '#c9f59a');
  if (last) Sfx.grow(); else Sfx.gold();
  setState('grow');
}

function updatePlay(dt) {
  const c = G.cat;
  const level = G.level;
  const stopped = timeStopped(), wdt = stopped ? 0 : dt;   // wdt – upływ czasu świata (bez kotka)
  G.levelTime += wdt;

  for (const pl of level.platforms) {
    pl.update(wdt);
    if (pl.landed) { pl.landed = false; if (Math.abs(pl.x - c.x) < 380) { Sfx.star2(); burst(pl.x + pl.w / 2, pl.y, '#ffe98a', 14, 130); } }   // gwiazda wylądowała
    if (pl.popped) { pl.popped = false; for (const col of ['#ff6a8e', '#ffd34a', '#4ab0ff', '#ffffff']) burst(pl.x + pl.w / 2, pl.y - 90, col, 8, 170); }   // balon pękł
  }
  for (const rb of level.rainbows) rb.ring(c, dt);
  if (G.poofT <= 0) for (const o of level.orbs) if (o.touch(c, level, dt)) { Sfx.dusk(level.night); burst(o.x + 15, o.y + 15, level.night ? '#bcd0ff' : '#ffe08a', 24, 170); floatText(o.x + 15, o.y - 12, level.night ? 'Noc!' : 'Dzień!', level.night ? '#cfdcff' : '#ffe36b'); }
  level.nightK += ((level.night ? 1 : 0) - level.nightK) * Math.min(1, dt * 5);
  for (const g of level.gates) g.update(wdt, dt, c);
  for (const st of level.stalactites) if (st.fall(wdt, level, c)) {
    Sfx.shatter(); shake(3);
    burst(st.x + st.w / 2, st.y + st.h - 6, '#aef4ff', 14, 130);
  }
  for (const sp of G.springs) sp.update(dt);
  if (!stopped) for (const e of G.enemies) e.update(dt, level);
  if (G.comboT > 0 && (G.comboT -= wdt) <= 0) G.combo = 0;
  for (const p of G.poops) p.age += wdt;

  if (G.plopT > 0) {
    G.plopT -= dt;
    c.vy = Math.min(c.vy + c.phys.gravity * dt, 900);
    moveBody(level, c, dt);
    if (G.plopT <= 0) fail();
    return;
  }

  if (G.poofT > 0) {
    G.poofT -= dt;
    if (G.poofT <= 0) respawn();
    return;
  }

  if (G.litterT > 0) {
    G.litterT -= dt;
    if (G.litterT <= 0) {
      if (LEVELS[G.levelIndex].escape) { finishEscape(); return; }
      G.diarrhea = 0;
      G.score += 50;
      floatText(c.cx, c.y - 16, '+50 Ulga!', '#ffe36b');
      burst(c.cx, c.y, '#fff6c2', 16, 100);
    }
    return;
  }

  c.update(dt, level);
  if (c.onGround) G.airStomps = 0;
  if (c.idleT > 10) achieve('drzemka');
  for (const f of c.fx) {
    if (f === 'dash') { burst(c.cx - c.facing * c.w * 0.5, c.y + c.h / 2, '#fff3b0', 8, 90); shake(1.5); }
    else if (f === 'stop') stopTime();
    else if (f === 'go') resumeTime();
    else if (f === 'tick') Sfx.tick(G.tickN = (G.tickN | 0) + 1);
    else if (f === 'ready') { Sfx.timeReady(); burst(c.cx, c.y + c.h / 2, '#d9a6ff', 12, 80); }
  }
  c.fx.length = 0;
  if (c.timeT > 0) {                               // świetliste powidoki i iskry za Fuzią
    const moving = Math.abs(c.vx) + Math.abs(c.vy) > 40;
    if (moving && (c.ghostT = (c.ghostT || 0) - dt) <= 0) {
      const v = c.visual(false, G.t);
      c.trail.push({ x: c.cx, y: c.bottom, f: v.flip, life: 0.5, pose: v.pose, m: { ...v, ghost: '#b45cff' } });
      c.ghostT = 0.05;
    }
    if (moving && Math.random() < dt * 45) G.particles.push({ x: c.cx + (Math.random() - 0.5) * c.w, y: c.y + Math.random() * c.h, vx: -c.vx * 0.15, vy: -25, life: 0.7, max: 1, color: Math.random() < 0.3 ? '#ffe9b0' : '#cf8bff', size: 2.5 });
  }
  if (c.dashT > 0) c.trail.push({ x: c.cx, y: c.bottom, f: c.facing, life: 0.22 });
  for (const q of c.trail) q.life -= dt;
  while (c.trail.length && c.trail[0].life <= 0) c.trail.shift();
  if (c.gliding && Math.random() < dt * 22) G.particles.push({ x: c.cx + (Math.random() - 0.5) * c.w, y: c.y, vx: -c.vx * 0.2, vy: -20, life: 0.6, max: 1, color: '#ffe2c0', size: 2 });

  // sprężynki: tylko skok z góry
  for (const sp of G.springs) {
    if (c.vy > 0 && c.prevBottom <= sp.y + 8 && overlap(c, sp)) {
      sp.launch(c);
      c.sy = 1.22; c.syV = 0;
      sp.hit(); Sfx.spring();
      burst(sp.x + sp.w / 2, sp.y, sp instanceof BounceCap ? '#ffb8f0' : '#a6f4ff', 10, 110);
    }
  }

  // złote rybki
  for (const g of G.golds) {
    if (g.taken || !overlap(c, g)) continue;
    g.taken = true;
    G.score += 100;
    floatText(g.x + 14, g.y - 8, g.found ? '+100' : '+100 Złota rybka!', '#ffe36b');
    burst(g.x + 14, g.y + 12, '#ffd23a', 26, 150);
    Sfx.gold();
    if (!g.found) { Save.addGold(G.levelIndex, g.n); if (Save.allGold()) achieve('polow'); }
  }
  // kurz spod łap (wybicie, lądowanie, galop, zawracanie) w kolorze podłoża krainy
  for (const d of c.dust) {
    const col = DUST_COLORS[G.land] || '#d8c8a8';
    for (let k = 0; k < d.n; k++) {
      const side = k % 2 ? 1 : -1;
      G.particles.push({
        x: d.x + side * Math.random() * c.w * 0.3, y: d.y - 1,
        vx: side * (20 + Math.random() * 50) * d.s, vy: -(10 + Math.random() * 35) * d.s,
        life: 0.35 + Math.random() * 0.25, max: 1, color: col, size: 1.5 + Math.random() * 2 * d.s,
      });
    }
  }
  c.dust.length = 0;

  // smaczki
  for (const tr of G.treats) {
    if (tr.taken || !overlap(c, tr)) continue;
    if (tr.rotten) {
      if (G.diarrhea > 0) continue; // w trakcie sraczki zepsute smaczki nie działają
      tr.taken = true;
      G.diarrhea = DIARRHEA_TIME;
      G.rumbleT = 0.6;
      G.targetLitter = nearestLitter();
      crackTreat(tr);
      Sfx.rotten();
      Music.setUrgent(true);
      shake(3);
      floatText(tr.x + 8, tr.y - 8, 'Fuj! Burczy w brzuszku…', '#c9f59a');
    } else {
      tr.taken = true;
      G.collected++;
      G.score += 10;
      crackTreat(tr);
      Sfx.treat(G.combo);
      G.combo++; G.comboT = 1.5;
      floatText(tr.x + 8, tr.y - 4, '+10', '#ffe9a8');
      if (!LEVELS[G.levelIndex].escape && G.collected >= LEVELS[G.levelIndex].required) { startGrow(); return; }
    }
  }

  // meta ucieczki
  if (G.goldLitter && overlap(c, G.goldLitter)) {
    if (timeStopped()) resumeTime();
    G.litterT = 2.2;
    c.placeAt(G.goldLitter.x + G.goldLitter.w / 2, G.goldLitter.y + G.goldLitter.h);
    Sfx.litter(); Sfx.gold();
    burst(c.cx, c.y, '#ffe36b', 40, 200);
    floatText(c.cx, c.y - 26, 'Uff… Wielka Ulga!', '#ffe36b');
    return;
  }

  // kuweta
  if (G.diarrhea > 0) {
    for (const l of G.litters) {
      if (overlap(c, l)) {
        G.litterT = 1.4;
        c.vx = 0; c.vy = 0;
        c.placeAt(l.x + l.w / 2, l.y + l.h);
        Sfx.litter();
        Music.setUrgent(false);
        if (G.diarrhea < 1) achieve('sekunda');
        return;
      }
    }
  }

  // kamienie runiczne (punkty kontrolne)
  for (const r of G.runes) {
    if (r.flash > 0) r.flash = Math.max(0, r.flash - dt);
    if (!r.lit && c.cx >= r.x + r.w / 2) {
      r.lit = true;
      r.flash = 1;
      G.checkpoint = r.spawn;
      Sfx.rune();
      floatText(r.x + 10, r.y - 10, 'Kamień runiczny świeci!', runeColorHex(r.land));
      burst(r.x + 10, r.y + 10, runeColorHex(r.land), 18, 90);
    }
  }

  // przeszkody
  if (c.invuln <= 0) {
    for (const hz of level.hazards) {
      if (overlap(c.hurt, hz)) { fail(hz.kind === 'thorns' ? 'Au, ciernie!' : 'Plusk!'); return; }
    }
  }

  for (const st of level.stalactites) if (!stopped && st.falling && c.invuln <= 0 && overlap(c.hurt, st)) { fail('Bęc! Stalaktyt!'); return; }

  for (const pl of level.platforms) if (!stopped && pl.falling && pl.hit && c.invuln <= 0 && overlap(c.hurt, pl.hit)) { fail('Bęc! Gwiazdka!'); return; }

  // stworki
  for (const e of G.enemies) {
    if (e.asleep || !overlap(c, e)) continue;
    if (c.vy > 0 && c.prevBottom <= e.y + 8) stomp(e);
    else if (c.timeT > 0) lull(e);                            // w zatrzymanym czasie wystarczy dotknąć
    else if (c.dashT > 0 && e instanceof Mushroom) lull(e);   // zryw Szprotka usypia grzybki (duszków nie)
    else if (c.invuln <= 0 && overlap(c.hurt, e)) { fail('Ups!'); return; }
  }

  // przepaść
  if (c.y > level.pxH + 40) { fail('Ojej!'); return; }

  // Ucieczka: ekran sam jedzie w prawo, z lewej goni zielona chmura (w zatrzymanym czasie stoi)
  if (LEVELS[G.levelIndex].escape) {
    if (G.scrollWait > 0) G.scrollWait -= wdt;
    else G.scroll += escapeSpeed() * wdt;
    G.scroll = Math.min(level.pxW - VIEW_W, Math.max(G.scroll, c.cx - VIEW_W * 0.62));
    G.rumbleT -= wdt;
    const goni = LEVELS[G.levelIndex].goni;
    if (G.rumbleT <= 0) {
      if (goni === 'lawina') { Sfx.lawina(); shake(2.5); G.rumbleT = 1.1; } else if (goni === 'smok') G.rumbleT = 9; else if (goni === 'sniezyca') { Sfx.blizzard(); G.rumbleT = 1.7; } else if (goni === 'cien') G.rumbleT = 9; else { Sfx.rumble(); G.rumbleT = 2.6; }
    }
    if (c.cx < G.scroll + 14) { fail({ lawina: 'Lawina cię dopadła!', smok: 'Smok cię dogonił!', sniezyca: 'Śnieżyca cię zasypała!', cien: 'Cień cię dogonił!' }[goni] || 'Dogoniła cię!'); return; }
  }

  // sraczka
  if (G.diarrhea > 0) {
    G.diarrhea -= wdt;
    G.rumbleT -= wdt;
    if (G.rumbleT <= 0) { Sfx.rumble(); G.rumbleT = 1.4; }
    if (G.diarrhea <= 0) startPlop();
  }
}

// Chmura przyspiesza wraz z drogą; poscig = [początek, przyrost] jako część prędkości kota.
function escapeSpeed() {
  const [od, plus] = LEVELS[G.levelIndex].poscig;
  return G.cat.phys.speed * (od + plus * Math.min(1, G.scroll / G.level.pxW));
}

function finishEscape() {
  G.score += 200;
  startGrow();                                         // bonus za czas, wzrost i wynik jak w innych poziomach
  Sfx.win();
}

function updateCamera(dt, snap) {
  const c = G.cat;
  const L = G.level;
  const tx = Math.max(0, Math.min(L.pxW - VIEW_W, c.cx - VIEW_W / 2 + c.facing * 40));
  const ty = Math.max(0, Math.min(L.pxH - VIEW_H, c.y - VIEW_H * 0.55));
  const k = snap ? 1 : Math.min(1, dt * 5);
  if (LEVELS[G.levelIndex].escape) G.cam.x = G.scroll;
  else G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
}

function updateEffects(dt) {
  updateWave(dt);
  for (const p of G.particles) {
    if (p.hold) continue;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 200 * dt;
    p.life -= dt;
  }
  G.particles = G.particles.filter(p => p.life > 0);
  updatePieces(dt);
  for (const tx of G.texts) { tx.y -= 28 * dt; tx.life -= dt; }
  G.texts = G.texts.filter(t => t.life > 0);
  G.shake = Math.max(0, G.shake - dt * 16);
}

// ---------------------------------------------------------------- AKTUALIZACJA

function update(dt) {
  G.t += dt;
  if (!timeStopped()) { if (G.state === 'play' && LEVELS[G.levelIndex].snieg && Math.floor(G.wt / FLASH_EVERY) !== Math.floor((G.wt + dt) / FLASH_EVERY)) Sfx.thunder(); G.wt += dt; if (LEVELS[G.levelIndex].goni === 'smok') updateDragon(G, dt); if (LEVELS[G.levelIndex].goni === 'cien') updateShadow(G, dt); }
  G.stateT += dt;
  G.iris = Math.min(1, G.iris + dt / 0.45);
  if (G.toasts.length && (G.toasts[0].t += dt) > 3.4) G.toasts.shift();
  const P = Input.pressed;
  const tapped = Input.taps.length > 0;

  if (P.fullscreen) toggleFullscreen();
  if (P.mute) {
    const m = Sfx.toggleMute();
    if (G.cat && G.state === 'play') floatText(G.cat.cx, G.cat.y - 20, m ? 'Dźwięk wyłączony' : 'Dźwięk włączony');
  }

  switch (G.state) {
    case 'menu': {
      // ↑ ↓ wybór, Enter / Spacja zatwierdza; klik / dotyk w opcję też działa
      const c = menuChoice('menuSel', mainMenuLabels().length, MAIN_MENU_TOP);
      if (c === 0) { Sfx.select(); setState('select'); }
      else if (c === 1) { Sfx.select(); setState('badges'); }
      else if (c === 2) { Sfx.select(); setState('help'); }
      else if (c === 3) { Sfx.select(); openOptions('menu'); }
      break;
    }

    case 'options': {
      const c = menuChoice('optSel', optionLabels().length, OPTIONS_TOP);
      if (P.up || P.down) G.resetAsk = false;
      if (P.quit || (P.pause && G.stateT > 0.1)) { closeOptions(); break; }
      if (c < 0) break;
      Sfx.select();
      if (c === 0) { Sfx.toggleMute(); Sfx.select(); }
      else if (c === 1) Music.toggle();
      else if (c === 2) { Save.data.shake = !Save.data.shake; Save.flush(); }
      else if (c === 3) toggleFullscreen();
      else if (c === 4) {
        if (G.resetAsk) { Save.reset(); G.best = 0; G.resetAsk = false; G.optBack = 'menu'; }
        else G.resetAsk = true;
      } else closeOptions();
      break;
    }

    case 'badges':
    case 'help':
      if (G.stateT > 0.1 && (P.confirm || P.pause || P.quit || tapped)) { Sfx.select(); setState('menu'); }
      break;

    case 'select':
      if (P.left) { G.catIndex = (G.catIndex + 2) % 3; Sfx.select(); }
      if (P.right) { G.catIndex = (G.catIndex + 1) % 3; Sfx.select(); }
      if (P.quit || (P.pause && G.stateT > 0.1)) { setState('menu'); break; }
      for (const tap of Input.taps) {
        const i = selectHit(tap);
        if (i >= 0) { G.catIndex = i; P.confirm = true; }
      }
      if (P.confirm && G.stateT > 0.15) {
        store.set('kotek_cat', G.catIndex);
        Sfx.grow();
        if (!Save.data.intro) { G.introPage = 0; setState('intro'); }
        else openMap(Save.data.unlocked);
      }
      break;

    case 'intro':
      if (P.pause || P.quit || ((P.confirm || tapped) && G.stateT > 0.25) || (G.stateT > 9 && G.introPage < INTRO.length - 1)) {
        const skip = P.pause || P.quit;
        if (!skip && G.introPage < INTRO.length - 1) { G.introPage++; Sfx.select(); setState('intro'); G.iris = 0; }
        else { Save.data.intro = true; Save.flush(); startLevel(0); }
      }
      break;

    case 'map': {
      const max = LEVELS[Save.data.unlocked].sekcja;
      G.landX += (G.landSel - G.landX) * Math.min(1, dt * 9);
      if (P.left && G.landSel > 0) { G.landSel--; Sfx.select(); }
      if (P.right && G.landSel < max) { G.landSel++; Sfx.select(); }
      if (P.quit || (P.pause && G.stateT > 0.1)) { setState('menu'); break; }
      let go = P.confirm && G.stateT > 0.15;
      for (const tap of Input.taps) {
        const i = mapHit(tap, SECTIONS.length);
        if (i >= 0 && i <= max) { if (i === G.landSel) go = true; else { G.landSel = i; Sfx.select(); } }
      }
      if (go) {
        Sfx.select();
        const list = levelsOf(G.landSel);                  // kotek staje przy najdalszym odblokowanym poziomie
        if (list.length > 1) openPath(LEVELS[G.mapSel].sekcja === G.landSel ? G.mapSel : Math.min(Save.data.unlocked, list[list.length - 1]));
        else startLevel(list[0]);
      }
      break;
    }

    case 'path': {
      const list = levelsOf(G.landSel), cur = list.indexOf(G.mapSel);
      const pick = n => { if (n >= 0 && n < list.length && list[n] <= Save.data.unlocked) { G.mapSel = list[n]; Sfx.select(); } };
      G.mapX += (cur - G.mapX) * Math.min(1, dt * 9);
      if (P.left) pick(cur - 1);
      if (P.right) pick(cur + 1);
      if (P.quit || (P.pause && G.stateT > 0.1)) { Sfx.select(); setState('map'); break; }
      let go = P.confirm && G.stateT > 0.15;
      for (const tap of Input.taps) {
        const n = mapHit(tap, list.length);
        if (n < 0) continue;
        if (list[n] === G.mapSel) go = true; else pick(n);
      }
      if (go) { Sfx.select(); startLevel(G.mapSel); }
      break;
    }

    case 'card':
      if (G.stateT > 0.4 && (P.confirm || tapped) || G.stateT > 5) setState('play');
      break;

    case 'play':
      if (P.pause) { G.pauseSel = 0; setState('pause'); break; }
      if (P.blur) { G.pauseSel = 0; setState('pause'); break; }   // okno straciło fokus
      if (G.freeze > 0) { G.freeze -= dt; if (P.jump) G.cat.jumpBuf = 0.13; break; }
      updatePlay(dt);
      if (G.state !== 'play') break;
      updateCamera(dt);
      updateEffects(dt);
      break;

    case 'pause': {
      let choice = menuChoice('pauseSel', pauseLabels().length, PAUSE_MENU_TOP);
      if (P.pause && G.stateT > 0.1) choice = 0;   // P / Esc – graj dalej
      if (P.quit) choice = 3;                       // Q – mapa krain
      if (choice === 0) setState('play');
      else if (choice === 1) { Sfx.select(); startLevel(G.levelIndex); }
      else if (choice === 2) { Sfx.select(); openOptions('pause'); }
      else if (choice === 3) openPath(G.levelIndex);
      break;
    }

    case 'grow': {
      const c = G.cat;
      const k = Math.min(1, G.stateT / 1.3);
      const ease = 1 - Math.pow(1 - k, 3);
      const wobble = G.growTo === G.growFrom ? 0 : Math.sin(G.stateT * 22) * 0.06 * (1 - k);
      c.setScale(G.growFrom + (G.growTo - G.growFrom) * ease + wobble);
      if (Math.random() < 0.5) burst(c.cx + (Math.random() - 0.5) * c.w, c.y + Math.random() * c.h, '#ffe9a8', 1, 60);
      updateEffects(dt);
      updateCamera(dt);
      if (G.stateT > (G.growTo === G.growFrom ? 1.5 : 2.4)) {
        completeLevel();
        G.resultSel = 0;
        setState('result');
      }
      break;
    }

    case 'result': {
      // gwiazdki wskakują po kolei
      for (let n = 0; n < 3; n++) {
        const at = 0.5 + n * 0.4;
        if (G.stateT >= at && G.stateT - dt < at && G.result.mask & (1 << n)) Sfx.star(n);
      }
      if (P.left) { G.resultSel = 0; Sfx.select(); }
      if (P.right) { G.resultSel = 1; Sfx.select(); }
      let go = P.confirm && G.stateT > 0.5;
      for (const tap of Input.taps) {
        const i = resultHit(tap);
        if (i >= 0) { G.resultSel = i; go = true; }
      }
      if (P.pause || P.quit) goNext();
      else if (go && G.resultSel === 1) startLevel(G.levelIndex);
      else if (go) goNext();
      break;
    }

    case 'end':
      if (Math.random() < dt * 1.1) Sfx.firework();
      if (G.stateT > 1.2 && (P.confirm || P.pause || tapped)) setState('menu');
      break;
  }
}

// Wspólna obsługa list opcji: zwraca numer zatwierdzonej opcji albo −1.
function menuChoice(key, n, top) {
  const P = Input.pressed;
  if (P.up) { G[key] = (G[key] + n - 1) % n; Sfx.select(); }
  if (P.down) { G[key] = (G[key] + 1) % n; Sfx.select(); }
  let c = P.confirm && G.stateT > 0.1 ? G[key] : -1;
  for (const tap of Input.taps) {
    const i = menuHit(tap, n, top);
    if (i >= 0) { G[key] = i; c = i; }
  }
  return c;
}

function openOptions(back) { G.optBack = back; G.optSel = 0; G.resetAsk = false; setState('options'); }
function closeOptions() { Sfx.select(); G.resetAsk = false; setState(G.optBack); }

function toggleFullscreen() {
  const el = document.documentElement;
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : el && el.requestFullscreen && el.requestFullscreen();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* przeglądarka nie pozwala – trudno */ }
}

// ---------------------------------------------------------------- RYSOWANIE

function renderWorld() {
  const rs = renderScale;
  const sh = G.state === 'pause' ? 0 : G.shake;
  const camX = Math.round((G.cam.x + Math.sin(G.t * 71) * sh) * rs) / rs;
  const camY = Math.round((G.cam.y + Math.cos(G.t * 57) * sh * 0.7) * rs) / rs;
  const escape = LEVELS[G.levelIndex].escape;
  const wt = G.wt;
  drawBackground(ctx, G.land, camX, camY, wt);
  const snieg = LEVELS[G.levelIndex].snieg;
  if (snieg) drawLightning(ctx, wt);
  if (G.level.orbs.length) drawNight(ctx, G.level.nightK, wt, camX);

  ctx.save();
  ctx.translate(-camX, -camY);
  for (const w of G.level.winds) w.draw(ctx, wt);
  drawTiles(ctx, G.level, camX, camY);
  drawIce(ctx, G.level, camX, wt);
  for (const g of G.level.gates) if (Math.abs(g.x - camX - VIEW_W / 2) < 900) g.draw(ctx, wt, G.level.index);
  for (const pl of G.level.platforms) if (pl instanceof Cog ? Math.abs(pl.cx - camX - VIEW_W / 2) < 560 : pl instanceof Swing ? Math.abs(pl.px - camX - VIEW_W / 2) < 560 : pl instanceof FallStar ? Math.abs(pl.x - camX - VIEW_W / 2) < 560 : onScreen(pl, camX)) pl.draw(ctx, wt);
  for (const o of G.level.orbs) if (onScreen(o, camX)) o.draw(ctx, wt, G.level.night);
  for (const sp of G.springs) if (onScreen(sp, camX)) sp.draw(ctx, wt);
  for (const hz of G.level.hazards) drawHazard(ctx, hz, wt);
  for (const r of G.runes) r.draw(ctx, wt);
  // Kot siedzący w kuwecie (klatka 5 bez kuwety): tył kuwety za kotem, przedni brzeg przed nim.
  const catSprite = Assets.get('cat_' + G.cat.def.id);
  const sitLitter = G.litterT > 0 ? G.litters.find(l => overlap(G.cat, l)) : null;
  for (const l of G.litters) l.draw(ctx, wt, G.diarrhea > 0 && l === G.targetLitter, G.cat.S);
  for (const tr of G.treats) if (!tr.taken) tr.draw(ctx, wt);
  for (const g of G.golds) if (!g.taken) g.draw(ctx, wt);
  for (const p of G.poops) p.draw(ctx, wt);
  for (const e of G.enemies) e.draw(ctx);
  if (G.wave) {                                    // zatrzymany czas: wszystko poza Fuzią blednie
    drawTilesFront(ctx, G.level, camX, wt);
    if (escape) { ctx.save(); ctx.translate(camX, camY); drawChaser(ctx, wt, LEVELS[G.levelIndex]); ctx.restore(); }
    drawStoppedWorld(ctx, camX, camY);
    // smaczki i przeszkody nadal działają, więc muszą być czytelne – zostają w kolorze
    for (const hz of G.level.hazards) drawHazard(ctx, hz, wt);
    for (const tr of G.treats) if (!tr.taken) tr.draw(ctx, wt);
    for (const g of G.golds) if (!g.taken) g.draw(ctx, wt);
  }

  const c = G.cat;
  // czarna Fuzia na ciemnym tle: delikatna poświata, żeby było ją widać
  const mrok = Math.max(THEMES[G.land].ciemno || 0, G.level.nightK * 0.55);
  if (c.def.id === 'fuzia' && mrok > 0.05 && G.poofT <= 0 && !G.wave) glow(ctx, c.cx, c.bottom - c.S * 0.45, c.S * 0.95, '205,190,255', mrok);
  for (const q of c.trail) {                       // smuga zrywu albo powidoki Fuzi
    ctx.globalAlpha = q.m ? q.life * 1.3 : q.life * 2;
    drawCat(ctx, c.def, q.x, q.y, c.S, q.f, q.pose || 'jump', c.anim, q.m || null);
  }
  ctx.globalAlpha = 1;
  const blink = c.invuln > 0 && Math.floor(G.t * 12) % 2 === 0;
  if (G.poofT <= 0 && !blink) {
    const v = c.visual((G.diarrhea > 0 || (escape && !LEVELS[G.levelIndex].goni)) && !timeStopped(), G.t);
    let pose = v.pose;
    let m = v;
    if (G.litterT > 0) { pose = 'litter'; m = null; }
    if (G.plopT > 0) { pose = 'sraczka'; m = { sx: 1.04, sy: 0.96, rot: 0, lift: 0 }; v.shake = Math.sin(G.t * 50) * c.S * 0.04; }
    if (G.state === 'grow') { pose = 'stand'; m = null; }
    if (sitLitter && catSprite) {
      const b = sitLitter.box(c.S);
      drawCat(ctx, c.def, b.cx, sitLitter.catBottom(c.S), c.S, c.facing, pose, c.anim, null);
      sitLitter.drawFront(ctx, c.S);
    } else {
      drawCat(ctx, c.def, c.cx + (m ? v.shake : 0), c.bottom, c.S, m ? v.flip : c.facing, pose, c.anim, m);
      // bez grafiki kota: cała kuweta przed kotkiem – kotek „siedzi” w środku
      if (sitLitter) sitLitter.draw(ctx, G.t, false, c.S);
    }
  }

  // pasek nad Fuzią: ile mocy już się odnowiło (pozostały czas pokazuje zegar za nią)
  if (c.timeCd > 0 && G.state === 'play' && G.poofT <= 0) {
    const k = 1 - c.timeCd / TIME_COOLDOWN;
    ctx.fillStyle = 'rgba(15,10,30,0.7)'; ctx.fillRect(c.cx - 14, c.bottom - c.S * 1.15 - 9, 28, 4);
    ctx.fillStyle = '#b98be0'; ctx.fillRect(c.cx - 13, c.bottom - c.S * 1.15 - 8, 26 * k, 2);
  }

  if (!G.wave) drawTilesFront(ctx, G.level, camX, wt);
  drawPieces(ctx);
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const tx of G.texts) {
    ctx.globalAlpha = Math.min(1, tx.life * 2);
    text(ctx, tx.str, tx.x, tx.y, 12, tx.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (snieg) drawSnow(ctx, wt, camX);
  if (escape && !G.wave) drawChaser(ctx, wt, LEVELS[G.levelIndex]);
  drawHUD(ctx, G);
  if (G.state === 'play') drawHint(ctx, G);
}

function onScreen(o, camX) { return o.x < camX + VIEW_W + 40 && o.x + o.w > camX - 40; }

function render() {
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (Assets.progress < 1 && performance.now() < 15000) { drawLoading(ctx, Assets.progress); return; }
  switch (G.state) {
    case 'menu': drawMenu(ctx, G.t, G.best, G.menuSel); break;
    case 'help': drawHelp(ctx, G.t); break;
    case 'badges': drawBadges(ctx, G.t); break;
    case 'options': if (G.optBack === 'pause') renderWorld(); drawOptions(ctx, G.t, G.optSel, G.optBack); break;
    case 'intro': drawIntro(ctx, G.t, G.stateT, G.introPage, CATS[G.catIndex]); break;
    case 'map': drawMap(ctx, G); break;
    case 'path': drawPath(ctx, G); break;
    case 'result': renderWorld(); drawResult(ctx, G); break;
    case 'select': drawSelect(ctx, G.t, G.catIndex); break;
    case 'card': drawCard(ctx, G.t, G.levelIndex, CATS[G.catIndex]); break;
    case 'play': case 'grow': renderWorld(); break;
    case 'pause': renderWorld(); drawPause(ctx, G.pauseSel, G.t); break;
    case 'end': drawEnd(ctx, G); break;
  }
  drawIris(ctx, G.iris);
  drawToasts(ctx, G);
}

// ---------------------------------------------------------------- PĘTLA

const STEP = 1 / 120;
let acc = 0;
let last = performance.now();

function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  Input.pollPad();
  while (acc >= STEP) {
    if (!G.still) update(STEP);
    Input.endFrame();
    acc -= STEP;
  }
  render();
  const inWorld = G.state === 'play' || G.state === 'grow';
  document.body.classList.toggle('winieta', inWorld);
  document.body.classList.toggle('czas', inWorld && timeStopped());
  document.body.classList.toggle('sraczka', inWorld && (G.diarrhea > 0 || (!!LEVELS[G.levelIndex].escape && !LEVELS[G.levelIndex].goni)));
  requestAnimationFrame(frame);
}

// Skróty do testów: index.html#poziom=3 uruchamia od razu wybraną krainę, #koniec – ekran końcowy.
// #kot=1..3 wybiera kota (np. index.html#poziom=2&kot=3).
(function devShortcuts() {
  const k = location.hash.match(/kot=(\d)/);
  if (k) G.catIndex = Math.max(0, Math.min(2, +k[1] - 1));
  const m = location.hash.match(/poziom=(\d+)/);
  if (m) {
    loadLevel(Math.max(0, Math.min(LEVELS.length - 1, +m[1] - 1)));
    setState('play');
    if (location.hash.includes('pauza')) { G.pauseSel = 1; setState('pause'); }
    if (location.hash.includes('uspij')) G.enemies.filter(e => e instanceof Mushroom).sort((a, b) => a.x - b.x).slice(0, 1).forEach(e => { e.asleep = true; });
    if (location.hash.includes('zapal') && G.runes.length) {
      // #zapal – kot stoi obok pierwszego kamienia, który już świeci (do podglądu)
      const r = G.runes[0];
      r.lit = true;
      G.cat.placeAt(r.spawn.x + 40, r.spawn.y);
      updateCamera(1, true);
    }
    const kol = location.hash.match(/kol=(\d+)/);
    if (kol) {
      // #kol=N – kot stoi nad kolumną N (do podglądu dowolnego miejsca)
      const c = +kol[1], L = G.level;
      let r = 0;
      while (r < L.h - 1 && isSolid(L, c, r)) r++;      // pod stropem jaskini
      while (r < L.h - 1 && !isSolid(L, c, r + 1)) r++;
      G.cat.placeAt(c * TILE + TILE / 2, (r + 1) * TILE);
      updateCamera(1, true);
    }
    if (location.hash.includes('czas')) {      // #…&czas=0.3 – stopklatka zatrzymanego czasu, 0.3 = wiek fali w s (do podglądu)
      G.still = true; G.t = G.wt = 1; G.iris = 1;
      const c = G.cat;
      c.timeT = TIME_STOP * 0.7; stopTime(); G.wave.a = +(location.hash.match(/czas=([\d.]+)/) || [0, 2])[1];
      for (let i = 1; i < 9; i++) c.trail.push({ x: c.cx - (9 - i) * 13, y: c.bottom - Math.sin(i / 9 * 3) * 26, f: 1, life: 0.05 + i * 0.05, pose: i % 2 ? 'run' : 'jump', m: { ...c.visual(false, 0), ghost: '#b45cff' } });
    }
  } else if (location.hash.includes('kupka')) {
    loadLevel(0);
    G.cat.placeAt(33 * TILE + 16, 11 * TILE);
    setState('play');
    startPlop();
  } else if (location.hash.includes('sraczka')) {
    loadLevel(0);
    G.cat.placeAt(29 * TILE + 16, 11 * TILE);
    setState('play');
  } else if (location.hash.includes('koniec')) {
    G.levelIndex = LEVELS.length - 1;
    setState('end');
  } else if (location.hash.includes('mapa')) {
    openMap(Save.data.unlocked);
  } else if (location.hash.includes('sciezka')) {
    openPath(Math.min(4, Save.data.unlocked));
  } else if (location.hash.includes('wynik')) {
    loadLevel(0);
    G.result = { mask: 5, time: 82, fails: 0, score: 240, old: 0 };
    setState('result');
  } else if (location.hash.includes('odznaki')) {
    setState('badges');
  } else if (location.hash.includes('opcje')) {
    openOptions('menu');
  } else if (location.hash.includes('wstep')) {
    G.introPage = Math.min(INTRO.length - 1, +(location.hash.match(/wstep=(\d)/) || [0, 1])[1] - 1);
    setState('intro');
  } else if (location.hash.includes('pomoc')) {
    setState('help');
  } else if (location.hash.includes('wybor')) {
    setState('select');
  }
})();

if (!Music.current) Music.play('menu');      // zabrzmi po pierwszym klawiszu lub dotknięciu (wymóg przeglądarek)
requestAnimationFrame(frame);
