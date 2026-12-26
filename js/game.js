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
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- ZAPIS

const store = {
  get(key, def) {
    try { const v = localStorage.getItem(key); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* brak dostępu – gra działa dalej */ }
  },
};

// ---------------------------------------------------------------- STAN GRY

const G = {
  state: 'menu',
  t: 0,
  stateT: 0,
  best: store.get('kotek_best', 0),
  catIndex: Math.min(2, Math.max(0, store.get('kotek_cat', 0) | 0)),
  levelIndex: 0,
  menuSel: 0,
  pauseSel: 0,
  score: 0,
  newRecord: false,
  cam: { x: 0, y: 0 },
  particles: [],
  pieces: [],
  texts: [],
};

function setState(s) {
  G.state = s;
  G.stateT = 0;
  document.body.classList.toggle('playing', s === 'play');
}

function startGame() {
  G.score = 0;
  G.newRecord = false;
  loadLevel(0);
  setState('card');
}

function loadLevel(i) {
  G.levelIndex = i;
  const level = parseLevel(LEVELS[i], i);
  G.level = level;
  G.cat = new Cat(CATS[G.catIndex], i);
  G.cat.placeAt(level.spawn.x, level.spawn.y);
  G.checkpoint = { x: level.spawn.x, y: level.spawn.y };
  G.treats = [];
  G.litters = [];
  G.runes = [];
  G.enemies = [];
  for (const o of level.objects) {
    if (o.ch === 'T') G.treats.push(new Treat(o, false));
    else if (o.ch === 'X') G.treats.push(new Treat(o, true));
    else if (o.ch === 'K') G.litters.push(new Litter(o));
    else if (o.ch === 'R') G.runes.push(new Rune(o, i));
    else if (o.ch === 'M') G.enemies.push(new Mushroom(o, mushroomVariant(level, o), i));
    else if (o.ch === 'W') G.enemies.push(new Wisp(o));
  }
  G.poops = [];
  G.plopT = 0;
  G.collected = 0;
  G.diarrhea = 0;
  G.rumbleT = 0;
  G.litterT = 0;
  G.poofT = 0;
  G.levelTime = 0;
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

function saveBest() {
  if (G.score > G.best) {
    G.best = G.score;
    G.newRecord = true;
    store.set('kotek_best', G.best);
  }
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

const DUST_COLORS = ['#cdb48c', '#b7a6e6', '#d4c3bb', '#ffffff'];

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
  floatText(c.cx, c.y - 14, 'Plum! Za późno…', '#e2c49a');
}

function stomp(e) {
  const c = G.cat;
  if (e instanceof Wisp) e.sleep(); else e.asleep = true;
  c.vy = -c.phys.jumpV * 0.55;
  G.score += 25;
  Sfx.stomp();
  floatText(e.x + e.w / 2, e.y - 6, '+25 Dobranoc!', '#cfe8ff');
  burst(e.x + e.w / 2, e.y, '#ffffff', 8, 70);
}

function startGrow() {
  const L = LEVELS[G.levelIndex];
  const bonus = Math.max(0, Math.round((L.par - G.levelTime) * 5));
  G.score += bonus;
  G.diarrhea = 0;
  G.growFrom = G.cat.scale;
  G.growTo = G.levelIndex + 1 < CAT_SIZES.length ? CAT_SIZES[G.levelIndex + 1] : G.cat.scale * 1.3;
  floatText(G.cat.cx, G.cat.y - 30, 'Mniam! Kotek rośnie!', '#ffe36b');
  if (bonus) floatText(G.cat.cx, G.cat.y - 12, `Bonus za czas +${bonus}`, '#c9f59a');
  Sfx.grow();
  setState('grow');
}

function updatePlay(dt) {
  const c = G.cat;
  const level = G.level;
  G.levelTime += dt;

  for (const e of G.enemies) e.update(dt, level);
  for (const p of G.poops) p.age += dt;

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
      G.diarrhea = 0;
      G.score += 50;
      floatText(c.cx, c.y - 16, '+50 Ulga!', '#ffe36b');
      burst(c.cx, c.y, '#fff6c2', 16, 100);
    }
    return;
  }

  c.update(dt, level);
  // kurz spod łap (wybicie, lądowanie, galop, zawracanie) w kolorze podłoża krainy
  for (const d of c.dust) {
    const col = DUST_COLORS[G.levelIndex] || '#d8c8a8';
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
      floatText(tr.x + 8, tr.y - 8, 'Fuj! Burczy w brzuszku…', '#c9f59a');
    } else {
      tr.taken = true;
      G.collected++;
      G.score += 10;
      crackTreat(tr);
      Sfx.treat();
      floatText(tr.x + 8, tr.y - 4, '+10', '#ffe9a8');
      if (G.collected >= LEVELS[G.levelIndex].required) { startGrow(); return; }
    }
  }

  // kuweta
  if (G.diarrhea > 0) {
    for (const l of G.litters) {
      if (overlap(c, l)) {
        G.litterT = 1.4;
        c.vx = 0; c.vy = 0;
        c.placeAt(l.x + l.w / 2, l.y + l.h);
        Sfx.litter();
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
      if (overlap(c, hz)) { fail(hz.kind === 'thorns' ? 'Au, ciernie!' : 'Plusk!'); return; }
    }
  }

  // stworki
  for (const e of G.enemies) {
    if (e.asleep || !overlap(c, e)) continue;
    if (c.vy > 0 && c.prevBottom <= e.y + 8) stomp(e);
    else if (c.invuln <= 0) { fail('Ups!'); return; }
  }

  // przepaść
  if (c.y > level.pxH + 40) { fail('Ojej!'); return; }

  // sraczka
  if (G.diarrhea > 0) {
    G.diarrhea -= dt;
    G.rumbleT -= dt;
    if (G.rumbleT <= 0) { Sfx.rumble(); G.rumbleT = 1.4; }
    if (G.diarrhea <= 0) startPlop();
  }
}

function updateCamera(dt, snap) {
  const c = G.cat;
  const L = G.level;
  const tx = Math.max(0, Math.min(L.pxW - VIEW_W, c.cx - VIEW_W / 2 + c.facing * 40));
  const ty = Math.max(0, Math.min(L.pxH - VIEW_H, c.y - VIEW_H * 0.55));
  const k = snap ? 1 : Math.min(1, dt * 5);
  G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
}

function updateEffects(dt) {
  for (const p of G.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 200 * dt;
    p.life -= dt;
  }
  G.particles = G.particles.filter(p => p.life > 0);
  updatePieces(dt);
  for (const tx of G.texts) { tx.y -= 28 * dt; tx.life -= dt; }
  G.texts = G.texts.filter(t => t.life > 0);
}

// ---------------------------------------------------------------- AKTUALIZACJA

function update(dt) {
  G.t += dt;
  G.stateT += dt;
  const P = Input.pressed;
  const tapped = Input.taps.length > 0;

  if (P.mute) {
    const m = Sfx.toggleMute();
    if (G.cat && G.state === 'play') floatText(G.cat.cx, G.cat.y - 20, m ? 'Dźwięk wyłączony' : 'Dźwięk włączony');
  }

  switch (G.state) {
    case 'menu': {
      // ↑ ↓ wybór, Enter / Spacja zatwierdza; klik / dotyk w opcję też działa
      const n = mainMenuLabels().length;
      if (P.up) { G.menuSel = (G.menuSel + n - 1) % n; Sfx.select(); }
      if (P.down) { G.menuSel = (G.menuSel + 1) % n; Sfx.select(); }
      let choose = P.confirm && G.stateT > 0.1;
      for (const tap of Input.taps) {
        const i = menuHit(tap, n, MAIN_MENU_TOP);
        if (i >= 0) { G.menuSel = i; choose = true; }
      }
      if (choose) {
        if (G.menuSel === 0) { Sfx.select(); setState('select'); }
        else if (G.menuSel === 1) { Sfx.select(); setState('help'); }
        else { Sfx.toggleMute(); Sfx.select(); }
      }
      break;
    }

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
        startGame();
      }
      break;

    case 'card':
      if (G.stateT > 0.4 && (P.confirm || tapped) || G.stateT > 5) setState('play');
      break;

    case 'play':
      if (P.pause) { G.pauseSel = 0; setState('pause'); break; }
      updatePlay(dt);
      updateCamera(dt);
      updateEffects(dt);
      break;

    case 'pause': {
      const n = pauseLabels().length;
      if (P.up) { G.pauseSel = (G.pauseSel + n - 1) % n; Sfx.select(); }
      if (P.down) { G.pauseSel = (G.pauseSel + 1) % n; Sfx.select(); }
      let choice = null;
      if (P.confirm && G.stateT > 0.1) choice = G.pauseSel;
      for (const tap of Input.taps) {
        const i = menuHit(tap, n, PAUSE_MENU_TOP);
        if (i >= 0) { G.pauseSel = i; choice = i; }
      }
      if (P.pause && G.stateT > 0.1) choice = 0;   // P / Esc – graj dalej
      if (P.quit) choice = 2;                       // Q – menu
      if (choice === 0) setState('play');
      else if (choice === 1) { Sfx.toggleMute(); Sfx.select(); }
      else if (choice === 2) { saveBest(); G.menuSel = 0; setState('menu'); }
      break;
    }

    case 'grow': {
      const c = G.cat;
      const k = Math.min(1, G.stateT / 1.3);
      const ease = 1 - Math.pow(1 - k, 3);
      const wobble = Math.sin(G.stateT * 22) * 0.06 * (1 - k);
      c.setScale(G.growFrom + (G.growTo - G.growFrom) * ease + wobble);
      if (Math.random() < 0.5) burst(c.cx + (Math.random() - 0.5) * c.w, c.y + Math.random() * c.h, '#ffe9a8', 1, 60);
      updateEffects(dt);
      updateCamera(dt);
      if (G.stateT > 2.4) {
        if (G.levelIndex + 1 < LEVELS.length) {
          loadLevel(G.levelIndex + 1);
          setState('card');
        } else {
          saveBest();
          Sfx.win();
          setState('end');
        }
      }
      break;
    }

    case 'end':
      if (G.stateT > 1.2 && (P.confirm || tapped)) setState('menu');
      break;
  }
}

// ---------------------------------------------------------------- RYSOWANIE

function renderWorld() {
  const rs = renderScale;
  const camX = Math.round(G.cam.x * rs) / rs;
  const camY = Math.round(G.cam.y * rs) / rs;
  drawBackground(ctx, G.levelIndex, camX, camY, G.t);

  ctx.save();
  ctx.translate(-camX, -camY);
  drawTiles(ctx, G.level, camX, camY);
  for (const hz of G.level.hazards) drawHazard(ctx, hz, G.t);
  for (const r of G.runes) r.draw(ctx, G.t);
  // Kot siedzący w kuwecie (klatka 5 bez kuwety): tył kuwety za kotem, przedni brzeg przed nim.
  const catSprite = Assets.get('cat_' + G.cat.def.id);
  const sitLitter = G.litterT > 0 ? G.litters.find(l => overlap(G.cat, l)) : null;
  for (const l of G.litters) l.draw(ctx, G.t, G.diarrhea > 0 && l === G.targetLitter, G.cat.S);
  for (const tr of G.treats) if (!tr.taken) tr.draw(ctx, G.t);
  for (const p of G.poops) p.draw(ctx, G.t);
  for (const e of G.enemies) e.draw(ctx);

  const c = G.cat;
  const blink = c.invuln > 0 && Math.floor(G.t * 12) % 2 === 0;
  if (G.poofT <= 0 && !blink) {
    const v = c.visual(G.diarrhea > 0, G.t);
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

  drawTilesFront(ctx, G.level, camX, G.t);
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

  drawHUD(ctx, G);
}

function render() {
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  switch (G.state) {
    case 'menu': drawMenu(ctx, G.t, G.best, G.menuSel); break;
    case 'help': drawHelp(ctx, G.t); break;
    case 'select': drawSelect(ctx, G.t, G.catIndex); break;
    case 'card': drawCard(ctx, G.t, G.levelIndex, CATS[G.catIndex]); break;
    case 'play': case 'grow': renderWorld(); break;
    case 'pause': renderWorld(); drawPause(ctx, G.pauseSel, G.t); break;
    case 'end': drawEnd(ctx, G.t, CATS[G.catIndex], G.score, G.best, G.newRecord); break;
  }
}

// ---------------------------------------------------------------- PĘTLA

const STEP = 1 / 120;
let acc = 0;
let last = performance.now();

function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    update(STEP);
    Input.endFrame();
    acc -= STEP;
  }
  render();
  requestAnimationFrame(frame);
}

// Skróty do testów: index.html#poziom=3 uruchamia od razu wybraną krainę, #koniec – ekran końcowy.
// #kot=1..3 wybiera kota (np. index.html#poziom=2&kot=3).
(function devShortcuts() {
  const k = location.hash.match(/kot=(\d)/);
  if (k) G.catIndex = Math.max(0, Math.min(2, +k[1] - 1));
  const m = location.hash.match(/poziom=(\d)/);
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
      while (r < L.h - 1 && !isSolid(L, c, r + 1)) r++;
      G.cat.placeAt(c * TILE + TILE / 2, (r + 1) * TILE);
      updateCamera(1, true);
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
    G.score = 1234;
    setState('end');
  } else if (location.hash.includes('pomoc')) {
    setState('help');
  } else if (location.hash.includes('wybor')) {
    setState('select');
  }
})();

requestAnimationFrame(frame);
