// Postacie i obiekty gry oraz ich rysowanie.
// Każdy obiekt najpierw próbuje użyć grafiki PNG z assets/, a jeśli jej nie ma – rysuje kształt zastępczy.

const CATS = [
  { id: 'szprotek', name: 'Szprotek', body: '#9aa4b0', dark: '#646d79', belly: '#dfe4ea', eye: '#ffd23a', ear: '#e9a3b4', stripes: true,
    ability: 'dash', trait: 'Zryw', hint: 'Zryw Szprotka: naciśnij Shift. Rozpędzony kotek usypia grzybki!', hintTouch: 'Zryw Szprotka: przycisk z błyskawicą. Usypia grzybki!' },
  { id: 'fuzia',    name: 'Fuzia',    body: '#2b2733', dark: '#16141b', belly: '#3b3644', eye: '#b65cff', ear: '#6b4a5c', stripes: false,
    ability: 'time', trait: 'Zatrzymanie czasu', hint: 'Fuzia: naciśnij Shift, a czas stanie! Dotknięte stworki zasną', hintTouch: 'Fuzia: przycisk z klepsydrą zatrzymuje czas! Dotknięte stworki zasną' },
  { id: 'klaczek',  name: 'Kłaczek',  body: '#f6f3ec', dark: '#d6cebf', belly: '#ffffff', eye: '#4dff6a', ear: '#f3b1c0', fluffy: true,
    ability: 'glide', trait: 'Puszyste szybowanie', hint: 'Kłaczek szybuje na futerku: w locie przytrzymaj skok' },
];

// Zatrzymanie czasu (Fuzia): ile sekund trwa i ile się potem odnawia.
const TIME_STOP = 4, TIME_COOLDOWN = 8;

// Rozmiar kotka w kolejnych krainach (w kafelkach).
const CAT_SIZES = [0.75, 1.0, 1.25, 1.5, 1.75];

function catPhysics(levelIndex) {
  const i = levelIndex;
  const gravity = 1400 + 40 * i;
  const jumpTiles = 3.2 + 0.3 * i;
  return {
    speed: 150 + 14 * i,
    gravity, jumpTiles,
    jumpV: Math.sqrt(2 * gravity * jumpTiles * TILE),
  };
}

// ---------------------------------------------------------------- KOT

class Cat {
  constructor(def, levelIndex) {
    this.def = def;
    this.phys = catPhysics(levelIndex);
    this.vx = 0; this.vy = 0;
    this.x = 0; this.y = 0;
    this.facing = 1;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.anim = 0;
    this.invuln = 0;
    this.ride = null;               // platforma, na której kot stoi
    this.dashT = 0; this.dashCd = 0; this.dashDir = 1;
    this.airDash = true;
    this.timeT = 0; this.timeCd = 0;
    this.gliding = false;
    this.launched = false;          // wybicie ze sprężynki / stworka: bez skracania skoku
    this.fx = [];                   // zdarzenia dla gry: 'dash', 'stop', 'tick', 'go', 'ready'
    this.trail = [];                // smuga zrywu
    // --- animacja (tylko wygląd, nie wpływa na fizykę) ---
    this.sy = 1; this.syV = 0;      // sprężyna rozciągnięcia/przysiadu (1 = normalnie)
    this.flip = 1;                  // płynne zawracanie: od -1 do 1
    this.gallop = 0;                // faza galopu
    this.idleT = 0;                 // jak długo kot stoi w miejscu
    this.lean = 0;                  // pochylenie przy przyspieszaniu
    this.wasGround = true;
    this.dust = [];                 // kurz do narysowania przez grę: {x, y, n, s}
    this.setScale(CAT_SIZES[levelIndex]);
  }

  setScale(scale) {
    const cx = this.x + (this.w || 0) / 2;
    const bottom = this.y + (this.h || 0);
    this.scale = scale;
    this.S = scale * TILE;
    this.w = Math.round(this.S * 0.9);
    this.h = Math.round(this.S * 0.72);
    this.x = cx - this.w / 2;
    this.y = bottom - this.h;
  }

  placeAt(cx, bottom) {
    this.x = cx - this.w / 2;
    this.y = bottom - this.h;
    this.vx = 0; this.vy = 0;
    this.ride = null; this.dashT = 0; this.gliding = false; this.launched = false; this.bouncy = false;
    this.trail.length = 0;
  }

  get cx() { return this.x + this.w / 2; }
  get bottom() { return this.y + this.h; }

  // Mniejszy prostokąt do kolizji z przeszkodami i stworkami – muśnięcie futerkiem nie boli.
  get hurt() { return { x: this.x + this.w * 0.17, y: this.y + this.h * 0.12, w: this.w * 0.66, h: this.h * 0.88 }; }

  update(dt, level) {
    const p = this.phys;
    const ab = this.def.ability;
    const dir = (Input.held.right ? 1 : 0) - (Input.held.left ? 1 : 0);

    // jazda na ruchomej płycie
    if (this.ride) {
      if (this.ride.gone) this.ride = null;
      else { this.x += this.ride.dx; this.y = (this.ride.surf ? this.ride.surf(this.cx) : this.ride.y) - this.h; }
    }

    // zryw (Szprotek)
    this.dashCd -= dt;
    if (ab === 'dash' && Input.pressed.ability && this.dashT <= 0 && this.dashCd <= 0 && this.airDash) {
      this.dashDir = dir || this.facing;
      this.dashT = 0.17; this.dashCd = 0.45;
      this.airDash = this.onGround;
      this.fx.push('dash');
      Sfx.dash();
    }

    // zatrzymanie czasu (Fuzia): resztę świata wstrzymuje updatePlay, efekty są w js/czas.js
    if (this.timeT > 0) {
      const rate = this.timeT < 0.9 ? 6 : 2, before = Math.floor(this.timeT * rate);   // tykanie, pod koniec szybsze
      this.timeT -= dt;
      if (this.timeT <= 0) { this.timeT = 0; this.fx.push('go'); }
      else if (Math.floor(this.timeT * rate) !== before) this.fx.push('tick');
    } else if (this.timeCd > 0) {
      this.timeCd -= dt;
      if (this.timeCd <= 0) { this.timeCd = 0; this.fx.push('ready'); }
    } else if (ab === 'time' && Input.pressed.ability) {
      this.timeT = TIME_STOP;
      this.fx.push('stop');
    }

    if (this.dashT > 0) {
      this.dashT -= dt;
      this.vx = this.dashDir * p.speed * (this.dashT > 0 ? 2.5 : 1);
      this.vy = 0;
      this.facing = this.dashDir;
    } else {
      const target = dir * p.speed;
      this.icy = this.onGround && !this.ride && onIce(level, this);
      const accel = this.icy ? (dir ? 420 : 170) : this.onGround ? 1800 : 1200;   // lód: wolny rozpęd, długi poślizg
      if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt);
      else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);
      if (dir) this.facing = dir;
    }

    if (this.onGround) { this.airDash = true; this.launched = false; }
    this.coyote = this.onGround ? 0.1 : this.coyote - dt;
    this.jumpBuf = Input.pressed.jump ? 0.13 : this.jumpBuf - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = -p.jumpV;
      this.jumpBuf = 0;
      this.coyote = 0;
      this.dashT = 0;
      this.launched = false;
      Sfx.jump();
    }
    if (this.vy >= 0) this.launched = false;
    if (this.vy >= 0) this.bouncy = false;
    // Krótkie naciśnięcie = niższy skok (na trampolinie: niższe odbicie).
    const cut = p.jumpV * (this.bouncy ? 0.8 : 0.45);
    if (!Input.held.jump && !this.launched && this.vy < -cut) this.vy = -cut;

    if (this.dashT <= 0) this.vy = Math.min(this.vy + p.gravity * dt, 900);
    // szybowanie (Kłaczek)
    this.gliding = ab === 'glide' && !!Input.held.jump && !this.onGround && this.vy > 80;
    if (this.gliding) this.vy = 80;
    // podmuch wiatru unosi do góry
    this.windy = this.timeT <= 0 && level.winds.some(z => z.holds(this));
    if (this.windy && this.vy > -WIND_LIFT) { this.vy = Math.max(this.vy - (p.gravity + 1100) * dt, -WIND_LIFT); this.launched = true; }

    this.prevBottom = this.bottom;
    moveBody(level, this, dt);
    this.landOnPlatforms(level);

    this.animate(dt, dir);
    if (this.invuln > 0) this.invuln -= dt;
  }

  // Platformy jednostronne: liczy się tylko opadanie na wierzch.
  landOnPlatforms(level) {
    const was = this.ride;
    this.ride = null;
    if (this.vy < 0) return;
    for (const pl of level.platforms) {
      if (pl.gone) continue;
      if (this.x + this.w * 0.85 < pl.x || this.x + this.w * 0.15 > pl.x + pl.w) continue;
      const top = pl.surf ? pl.surf(this.cx) : pl.y;            // tęcza jest wygięta: wysokość zależy od miejsca
      if (this.prevBottom > (pl.surf ? top : Math.max(pl.y, pl.prevY)) + 4 || this.bottom + (pl.surf && was === pl ? 5 : 0) < top) continue;
      this.y = top - this.h;
      this.vy = 0;
      this.onGround = true;
      this.ride = pl;
      pl.step();
      return;
    }
  }

  // Animacja: galop, wybicie, lądowanie, zawracanie, oddech, siadanie.
  animate(dt, dir) {
    const S = this.S;
    const speed = Math.abs(this.vx);
    this.anim += dt * (speed > 10 ? speed / 30 : 1);

    // wybicie: ciało się wydłuża
    if (this.wasGround && !this.onGround && this.vy < -50) {
      this.sy = 1.16; this.syV = 0;
      this.dust.push({ x: this.cx, y: this.bottom, n: 4, s: 0.6 });
    }
    // lądowanie: przysiad zależny od prędkości opadania + kurz
    if (!this.wasGround && this.onGround) {
      const impact = Math.min(1, (this.lastFallV || 0) / 800);
      this.sy = 1 - 0.24 * impact;
      this.syV = 0;
      if (impact > 0.25) this.dust.push({ x: this.cx, y: this.bottom, n: Math.round(4 + impact * 8), s: 0.7 + impact });
    }
    if (!this.onGround) this.lastFallV = Math.max(0, this.vy);
    this.wasGround = this.onGround;

    // sprężyna wracająca do 1 (lekko „gumowa”)
    this.syV += ((1 - this.sy) * 320 - this.syV * 16) * dt;
    this.sy += this.syV * dt;

    // płynne zawracanie; ostre zawrócenie w biegu sypie kurzem
    const prevFlip = this.flip;
    const fs = this.facing;
    this.flip += Math.sign(fs - this.flip) * Math.min(Math.abs(fs - this.flip), dt * 16);
    if (Math.sign(prevFlip) !== Math.sign(this.flip) && this.onGround && speed > 40) {
      this.dust.push({ x: this.cx, y: this.bottom, n: 5, s: 0.7 });
    }

    // galop: liczony w pełnych krokach (jak u prawdziwego kota ok. 2–3,6 kroku na sekundę);
    // jeden krok = klatka „zebranie” + klatka „wyciągnięcie”
    if (this.onGround && speed > 10) {
      const k = Math.min(1, speed / this.phys.speed);
      const before = Math.floor(this.gallop);
      this.gallop += dt * (2.0 + 1.6 * k);
      if (Math.floor(this.gallop) !== before && speed > 90 && Math.random() < 0.6) {
        this.dust.push({ x: this.cx - this.facing * this.w * 0.35, y: this.bottom, n: 2, s: 0.45 });
      }
    } else if (this.onGround) {
      this.gallop = 0;
    }

    // pochylenie przy przyspieszaniu / hamowaniu
    const targetLean = dir !== 0 && this.onGround ? (dir * this.facing) * Math.min(1, speed / this.phys.speed) * 0.06 : 0;
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 8);

    // bezruch → po chwili kot siada
    if (this.onGround && speed < 5 && dir === 0) this.idleT += dt; else this.idleT = 0;
  }

  // Co narysować w tej chwili: klatka + przekształcenia.
  visual(diarrhea, t) {
    const S = this.S;
    const speed = Math.abs(this.vx);
    let pose = 'stand';
    let sx = 1, sy = this.sy, rot = 0, lift = 0, shake = 0;

    if (!this.onGround) {
      // w locie: wznoszenie – wyciągnięty; opadanie – łapy do przodu (klatka biegu)
      pose = this.vy < 120 ? 'jump' : 'run';
      rot = Math.max(-1, Math.min(1, this.vy / 700)) * 0.16;
    } else if (speed > 10) {
      // galop: w każdym kroku najpierw „zebranie” (klatka biegu), potem „wyciągnięcie” (klatka skoku);
      // podskok, kołysanie i ugniatanie – jeden płynny cykl na krok
      const ph = this.gallop % 1;
      pose = ph < 0.5 ? 'run' : 'jump';
      const k = Math.min(1, speed / this.phys.speed);
      const wave = (1 - Math.cos(ph * Math.PI * 2)) / 2;          // 0 → 1 → 0 w trakcie kroku
      lift = wave * S * 0.05 * k;
      rot = Math.sin(ph * Math.PI * 2) * 0.03 * k + this.lean;
      sy *= 1 + (wave - 0.5) * 0.03 * k;
    } else if (this.idleT > 4) {
      pose = 'sit';
      sy *= 1 + Math.sin(t * 2.2) * 0.012;
    } else {
      // oddech
      sy *= 1 + Math.sin(t * 2.6) * 0.015;
    }

    if (diarrhea) {
      if (this.onGround && speed < 10) pose = 'sit';
      shake = Math.sin(t * 50) * S * 0.035;
      sy *= 0.97;                       // „zaciśnięty” kotek
    }
    if (this.dashT > 0) { pose = 'jump'; sy = 0.86; rot = 0; }
    if (this.gliding) { pose = 'jump'; sy = 0.9 + Math.sin(t * 9) * 0.02; rot = Math.sin(t * 4) * 0.07; }
    sx = 2 - sy;                          // zachowaj objętość: niższy = szerszy
    sx = 1 + (sx - 1) * 0.6;
    const flip = Math.sign(this.flip || 1) * Math.max(0.5, Math.abs(this.flip));
    return { pose, sx, sy, rot, lift, shake, flip, aura: this.timeT > 0 };
  }

  pose(diarrhea) {
    return this.visual(diarrhea, 0).pose;
  }
}

const POSE_FRAME = { stand: 0, run: 1, jump: 2, sraczka: 3, sit: 3, litter: 4 };

// Rysuje kota: (x, bottom) = środek dolnej krawędzi, S = rozmiar w px.
// facing: 1 / -1, albo wartość pośrednia przy płynnym zawracaniu.
// m (opcjonalnie): { sx, sy, rot, lift } – rozciągnięcie, obrót i uniesienie z animacji ruchu.
function drawCat(ctx, def, x, bottom, S, facing, pose, t, m) {
  const img = Assets.get('cat_' + def.id);
  ctx.save();
  ctx.translate(x, bottom - (m ? m.lift : 0));
  if (m) {
    // obrót wokół środka ciała, rozciąganie od łap (dół zostaje na ziemi)
    const pivot = S * 0.4;
    ctx.translate(0, -pivot);
    ctx.rotate(m.rot * Math.sign(facing || 1));
    ctx.translate(0, pivot);
    ctx.scale(m.sx, m.sy);
  }
  ctx.scale(facing < 0 ? Math.min(-0.5, facing) : Math.max(0.5, facing), 1);
  if (img) {
    const frames = Math.max(1, Math.floor(img.width / img.height));
    let f = POSE_FRAME[pose] || 0;
    if (f >= frames) f = 0;
    const fw = img.width / frames;
    const size = S * 1.15;
    // Grafiki malowane wyglądają lepiej z wygładzaniem; pixel-art (mały plik, ≤64 px) – bez.
    ctx.imageSmoothingEnabled = img.height > 64;
    ctx.imageSmoothingQuality = 'high';
    if (m && m.ghost) {                        // powidok: sama świetlista sylwetka
      ctx.drawImage(silhouette('cat_' + def.id, m.ghost), f * fw, 0, fw, img.height, -size / 2, -size, size, size);
      ctx.restore();
      return;
    }
    if (m && m.aura) {                         // świetlista obwódka
      const sil = silhouette('cat_' + def.id, '#dca6ff'), d = 1.4;
      glow(ctx, 0, -size * 0.42, size * 0.75, '190,110,255', 0.8);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.drawImage(sil, f * fw, 0, fw, img.height, -size / 2 + Math.cos(a) * d, -size + Math.sin(a) * d, size, size);
      }
    }
    ctx.drawImage(img, f * fw, 0, fw, img.height, -size / 2, -size, size, size);
    drawEyeGlow(ctx, def.id, f, size);
    if (Save.allGold()) drawCrown(ctx, def.id, f, size);
  } else {
    drawCatShape(ctx, def, S / 32, pose === 'sit' ? 'stand' : pose, t);
  }
  ctx.restore();
}

// Pulsujące światło wokół oczu (pozycje z js/oczy_kotow.js, generowane przez narzedzia/kolor_kota.py).
function drawEyeGlow(ctx, id, frame, size) {
  const data = typeof CAT_EYES !== 'undefined' && CAT_EYES[id];
  if (!data || !data.frames[frame]) return;
  const c = data.color;
  const rgb = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)).join(',');
  const pulse = 0.85 + 0.15 * Math.sin(performance.now() / 300);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [ex, ey, er] of data.frames[frame]) {
    const x = -size / 2 + ex * size;
    const y = -size + ey * size;
    const R = Math.max(4, size * 0.13) * pulse;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(${rgb},0.95)`);
    g.addColorStop(0.25, `rgba(${rgb},0.55)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    // jasny środek
    const r0 = Math.max(1, er * size * 0.9);
    ctx.fillStyle = `rgba(255,255,255,${0.35 * pulse})`;
    ctx.beginPath(); ctx.arc(x, y, r0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawCatShape(ctx, def, u, pose, t) {
  const sitting = pose === 'litter';
  const runPhase = pose === 'run' ? Math.sin(t * 2.2) : 0;
  const bob = pose === 'run' ? Math.abs(runPhase) * 1.2 * u : 0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ogon
  const sway = Math.sin(t * 0.6) * 3 * u;
  ctx.strokeStyle = def.body;
  ctx.lineWidth = (def.fluffy ? 5 : 3.2) * u;
  ctx.beginPath();
  ctx.moveTo(-10 * u, -9 * u - bob);
  ctx.quadraticCurveTo(-19 * u, -10 * u, -17 * u + sway, -22 * u);
  ctx.stroke();
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 1 * u;
  ctx.beginPath();
  ctx.moveTo(-17.5 * u + sway, -19 * u);
  ctx.lineTo(-17 * u + sway, -22 * u);
  ctx.stroke();

  // nogi
  ctx.fillStyle = def.dark;
  const legs = [-8, -4, 4, 8];
  legs.forEach((lx, i) => {
    let off = 0;
    if (pose === 'run') off = (i % 2 ? runPhase : -runPhase) * 2.2 * u;
    let len = 5 * u;
    if (pose === 'jump') len = i < 2 ? 6 * u : 4 * u;
    if (sitting) len = 3 * u;
    roundRect(ctx, lx * u + off - 1.6 * u, -len - bob * 0.3, 3.2 * u, len, 1.5 * u);
  });

  // tułów
  ctx.fillStyle = def.body;
  ctx.beginPath();
  if (sitting) ctx.ellipse(-1 * u, -10 * u, 9 * u, 9 * u, 0, 0, Math.PI * 2);
  else ctx.ellipse(-1 * u, -9.5 * u - bob, 11.5 * u, 6.8 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  if (def.fluffy) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 5) {
      ctx.beginPath();
      ctx.arc(-1 * u + Math.cos(a) * 10.5 * u, -9.5 * u - bob + Math.sin(a) * 6 * u, 2.6 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = def.belly;
  ctx.beginPath();
  ctx.ellipse(1 * u, -6.5 * u - bob, 7 * u, 3.4 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  if (def.stripes) {
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 1.4 * u;
    for (const sx of [-7, -3, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * u, -15.5 * u - bob);
      ctx.quadraticCurveTo((sx + 1.5) * u, -12 * u - bob, sx * u, -10 * u - bob);
      ctx.stroke();
    }
  }

  // głowa
  const hx = 9 * u;
  const hy = (sitting ? -21 : -17) * u - bob;
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.moveTo(hx - 5.5 * u, hy - 3 * u);
  ctx.lineTo(hx - 4.5 * u, hy - 11 * u);
  ctx.lineTo(hx + 0.5 * u, hy - 6 * u);
  ctx.lineTo(hx + 3 * u, hy - 6.5 * u);
  ctx.lineTo(hx + 6.5 * u, hy - 11 * u);
  ctx.lineTo(hx + 7 * u, hy - 3 * u);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy, 7.5 * u, 0, Math.PI * 2);
  ctx.fill();
  if (def.fluffy) {
    ctx.beginPath();
    ctx.arc(hx - 6 * u, hy + 3 * u, 2.6 * u, 0, Math.PI * 2);
    ctx.arc(hx + 6.5 * u, hy + 3.5 * u, 2.3 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  // wnętrze uszu
  ctx.fillStyle = def.ear;
  ctx.beginPath();
  ctx.moveTo(hx - 4 * u, hy - 5 * u); ctx.lineTo(hx - 3.8 * u, hy - 9 * u); ctx.lineTo(hx - 1 * u, hy - 6 * u);
  ctx.moveTo(hx + 4 * u, hy - 6 * u); ctx.lineTo(hx + 5.8 * u, hy - 9 * u); ctx.lineTo(hx + 6 * u, hy - 5 * u);
  ctx.fill();
  if (def.stripes) {
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 1.2 * u;
    ctx.beginPath();
    ctx.moveTo(hx - 1 * u, hy - 7 * u); ctx.lineTo(hx - 0.5 * u, hy - 4.5 * u);
    ctx.moveTo(hx + 2 * u, hy - 7 * u); ctx.lineTo(hx + 2 * u, hy - 4.5 * u);
    ctx.stroke();
  }

  // oczy
  const blink = (t % 37) < 0.5;
  const ex1 = hx + 1 * u, ex2 = hx + 5.2 * u, ey = hy - 0.5 * u;
  if (pose === 'litter') {
    ctx.strokeStyle = '#2a1e1e';
    ctx.lineWidth = 1 * u;
    ctx.beginPath();
    ctx.arc(ex1, ey + 0.8 * u, 1.4 * u, Math.PI * 1.1, Math.PI * 1.9);
    ctx.arc(ex2, ey + 0.8 * u, 1.4 * u, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (pose === 'sraczka') {
    // wytrzeszczone, przerażone oczka
    for (const ex of [ex1, ex2]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex, ey, 2.2 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(ex + Math.sin(t * 9) * 0.6 * u, ey, 0.9 * u, 0, Math.PI * 2); ctx.fill();
    }
  } else if (blink) {
    ctx.strokeStyle = '#2a1e1e';
    ctx.lineWidth = 0.9 * u;
    ctx.beginPath();
    ctx.moveTo(ex1 - 1.4 * u, ey); ctx.lineTo(ex1 + 1.4 * u, ey);
    ctx.moveTo(ex2 - 1.4 * u, ey); ctx.lineTo(ex2 + 1.4 * u, ey);
    ctx.stroke();
  } else {
    for (const ex of [ex1, ex2]) {
      ctx.fillStyle = def.eye;
      ctx.beginPath(); ctx.ellipse(ex, ey, 1.6 * u, 2 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b1b22';
      ctx.beginPath(); ctx.ellipse(ex + 0.3 * u, ey, 0.6 * u, 1.6 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex + 0.6 * u, ey - 0.8 * u, 0.45 * u, 0, Math.PI * 2); ctx.fill();
    }
  }

  // nosek, pyszczek, wąsy
  ctx.fillStyle = '#e57c95';
  ctx.beginPath();
  ctx.moveTo(hx + 6.4 * u, hy + 2 * u); ctx.lineTo(hx + 8.2 * u, hy + 2 * u); ctx.lineTo(hx + 7.3 * u, hy + 3.2 * u);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,30,0.75)';
  ctx.lineWidth = 0.6 * u;
  ctx.beginPath();
  if (pose === 'sraczka') {
    ctx.moveTo(hx + 5 * u, hy + 5 * u);
    for (let i = 1; i <= 4; i++) ctx.lineTo(hx + (5 + i * 0.9) * u, hy + (i % 2 ? 4.3 : 5) * u);
  } else {
    ctx.arc(hx + 6.6 * u, hy + 3.4 * u, 0.9 * u, 0.1, Math.PI - 0.1);
  }
  ctx.moveTo(hx + 8 * u, hy + 2.6 * u); ctx.lineTo(hx + 12.5 * u, hy + 1.4 * u);
  ctx.moveTo(hx + 8 * u, hy + 3.2 * u); ctx.lineTo(hx + 12.5 * u, hy + 3.8 * u);
  ctx.stroke();

  if (pose === 'sraczka') {
    // zielonkawy rumieniec i kropla potu
    ctx.fillStyle = 'rgba(120,200,80,0.35)';
    ctx.beginPath(); ctx.arc(hx, hy + 1 * u, 7.5 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    const dy = (t * 6) % 6;
    ctx.beginPath();
    ctx.moveTo(hx - 6 * u, hy - 6 * u + dy * u);
    ctx.quadraticCurveTo(hx - 8 * u, hy - 3 * u + dy * u, hx - 6 * u, hy - 2.5 * u + dy * u);
    ctx.quadraticCurveTo(hx - 4 * u, hy - 3 * u + dy * u, hx - 6 * u, hy - 6 * u + dy * u);
    ctx.fill();
    // burczący brzuszek
    ctx.strokeStyle = 'rgba(140,200,90,0.9)';
    ctx.lineWidth = 0.9 * u;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const r = (2 + i * 1.6 + (t * 4 % 1.6)) * u;
      ctx.arc(1 * u, -6.5 * u, r, Math.PI * 0.2, Math.PI * 0.8);
    }
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- SMACZKI

class Treat {
  constructor(o, rotten) {
    this.rotten = rotten;
    this.x = o.x + 6; this.y = o.y + 8; this.w = 20; this.h = 20;
    this.phase = Math.random() * 6;
    this.taken = false;
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  draw(ctx, t) {
    const bob = Math.sin(t * 3 + this.phase) * 2;
    const cx = this.cx, cy = this.cy + bob;
    const img = Assets.get(this.rotten ? 'rotten' : 'treat');
    if (img) {
      // rybka w kuli – spód kuli na wysokości dołu smaczka (zepsuta ma smużki nad kulą)
      const k = treatScale(img);
      const w = img.width * k, h = img.height * k;
      ctx.drawImage(img, cx - w / 2, cy + TREAT_PX / 2 - h, w, h);
      if (!this.rotten) {   // błysk na szkle
        const s = (Math.sin(t * 2.5 + this.phase) + 1) / 2;
        ctx.fillStyle = `rgba(255,255,255,${s * 0.8})`;
        ctx.beginPath(); ctx.arc(cx - TREAT_PX * 0.27, cy - TREAT_PX * 0.22, 1.2 + s, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      drawFishTreat(ctx, cx, cy, this.rotten, t);
    }
    if (this.rotten) drawStink(ctx, cx, cy, t + this.phase, !img);
  }
}

// Wielkość smaczka w grze: kula z treat.png ma TREAT_PX szerokości, pozostałe
// grafiki z arkusza (rybki, odłamki, zepsuta kula) w tej samej skali.
const TREAT_PX = 28;
function treatScale(fallbackImg) {
  const ref = Assets.get('treat') || fallbackImg;
  return TREAT_PX / ref.width;
}

function drawFishTreat(ctx, cx, cy, rotten, t) {
  const body = rotten ? '#8fae46' : '#e0a24a';
  const dark = rotten ? '#5d7a2a' : '#a8682b';
  if (!rotten) {
    ctx.fillStyle = 'rgba(255,220,140,0.25)';
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy); ctx.lineTo(cx - 12, cy - 5); ctx.lineTo(cx - 12, cy + 5); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(cx + 4.5, cy - 1, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 1, cy - 4); ctx.lineTo(cx - 1, cy + 4); ctx.moveTo(cx + 2, cy - 4.5); ctx.lineTo(cx + 2, cy + 4.5); ctx.stroke();
  if (rotten) {
    ctx.fillStyle = '#4c6420';
    ctx.beginPath(); ctx.arc(cx - 3, cy + 2, 1.5, 0, Math.PI * 2); ctx.arc(cx + 3, cy + 2.5, 1.1, 0, Math.PI * 2); ctx.fill();
  } else {
    const s = (Math.sin(t * 4) + 1) / 2;
    ctx.fillStyle = `rgba(255,255,255,${0.4 + s * 0.6})`;
    ctx.fillRect(cx + 6, cy - 8, 2, 2);
  }
}

function drawStink(ctx, cx, cy, t, smudges = true) {
  // falujące smużki zapachu (grafika zepsutej kuli ma własne – wtedy tylko muszka)
  if (smudges) {
    ctx.strokeStyle = 'rgba(160,210,90,0.55)';
    ctx.lineWidth = 1.4;
    for (let i = -1; i <= 1; i++) {
      const rise = (t * 12 + i * 7) % 14;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const yy = cy - 8 - rise - k * 1.6;
        const xx = cx + i * 5 + Math.sin(k * 0.9 + t * 5) * 1.6;
        k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
      }
      ctx.stroke();
    }
  }
  // muszka krążąca nad smaczkiem
  const fx = cx + Math.cos(t * 5) * 11;
  const fy = cy - 12 + Math.sin(t * 7) * 4;
  ctx.fillStyle = 'rgba(220,240,255,0.8)';
  const flap = Math.sin(t * 60) * 1.5;
  ctx.beginPath(); ctx.ellipse(fx - 1.5, fy - 2, 2, 1 + flap * 0.3, -0.5, 0, Math.PI * 2); ctx.ellipse(fx + 1.5, fy - 2, 2, 1 + flap * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath(); ctx.arc(fx, fy, 1.6, 0, Math.PI * 2); ctx.fill();
}

// ---------------------------------------------------------------- KUPKA (gdy kot nie zdąży do kuwety)

class Poop {
  constructor(cx, bottom, catSize) {
    this.w = Math.max(14, Math.round(catSize * 0.45));
    this.h = Math.round(this.w * 0.66);
    this.x = cx - this.w / 2;
    this.y = bottom - this.h;
    this.phase = Math.random() * 6;
    this.age = 0;
  }
  draw(ctx, t) {
    // krótkie „plum” – kupka wyskakuje z lekkim sprężynowaniem
    const k = Math.min(1, this.age / 0.25);
    const sy = k < 1 ? 0.4 + k * 0.8 : 1;
    const cx = this.x + this.w / 2, by = this.y + this.h;
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(1, Math.min(1.15, sy));
    const img = Assets.get('poop');
    if (img) {
      ctx.drawImage(img, -this.w / 2, -this.h, this.w, this.h);
    } else {
      const w = this.w, h = this.h;
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath(); ctx.ellipse(0, -h * 0.22, w * 0.5, h * 0.24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9c6a36';
      ctx.beginPath(); ctx.ellipse(0, -h * 0.5, w * 0.36, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ad7a43';
      ctx.beginPath(); ctx.moveTo(-w * 0.2, -h * 0.62); ctx.quadraticCurveTo(0, -h * 1.05, w * 0.2, -h * 0.62); ctx.fill();
    }
    ctx.restore();
    if (k >= 1) drawStink(ctx, cx, this.y + this.h * 0.4, t + this.phase);
  }
}

// ---------------------------------------------------------------- KUWETA

// Kuweta w 5. klatce kota (256×256) – z tych liczb gra dopasowuje kota siedzącego w kuwecie
// do kuwety z planszy (wypisuje je narzedzia/kuweta.py).
const LITTER_IN_FRAME = { top: 180, bottom: 252, front: 209 };

class Litter {
  constructor(o) {
    this.x = o.x - 4; this.y = o.y + 14; this.w = 40; this.h = 18;
  }
  get backImg() { return Assets.get('litter'); }
  get frontImg() { return Assets.get('litter_front'); }
  // Kuweta rośnie razem z kotem: 44 px przy najmniejszym kocie (S = 24).
  box(S = 24) {
    const img = this.backImg;
    const w = 44 + (S - 24) * 0.75;
    const h = img ? w * img.height / img.width : 16;
    const cx = this.x + this.w / 2, bottom = this.y + this.h + 1;
    return { img, w, h, x: cx - w / 2, y: bottom - h, cx, bottom };
  }
  // Gdzie postawić kota, żeby siedział w środku: linia cięcia klatki tuż pod przednim brzegiem.
  catBottom(S) {
    const b = this.box(S), L = LITTER_IN_FRAME;
    const frontY = b.y + b.h * (L.front - L.top) / (L.bottom - L.top);
    return frontY + 2 + S * 1.15 * (256 - L.front) / 256;
  }
  drawFront(ctx, S) {
    const front = this.frontImg;
    const b = this.box(S);
    if (front) ctx.drawImage(front, b.x, b.y, b.w, b.h);
  }
  draw(ctx, t, active, S) {
    const b = this.box(S);
    const img = b.img;
    if (active) {
      const g = 0.35 + Math.sin(t * 6) * 0.2;
      ctx.fillStyle = `rgba(255,240,150,${g})`;
      ctx.beginPath(); ctx.ellipse(this.x + 20, this.y + 10, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (img) {
      ctx.drawImage(img, b.x, b.y, b.w, b.h);   // proporcje grafiki, spód na ziemi
    } else {
      ctx.fillStyle = '#5c8fd6';
      roundRect(ctx, this.x, this.y + 4, 40, 14, 3);
      ctx.fillStyle = '#e9d6a1';
      ctx.beginPath(); ctx.ellipse(this.x + 20, this.y + 5, 17, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9b47e';
      ctx.fillRect(this.x + 10, this.y + 4, 2, 2); ctx.fillRect(this.x + 24, this.y + 5, 2, 2);
      ctx.fillStyle = '#3f6cae';
      ctx.fillRect(this.x + 2, this.y + 12, 36, 2);
    }
    if (active) {
      // podskakująca strzałka nad kuwetą
      const ay = this.y - 22 + Math.sin(t * 8) * 4;
      ctx.fillStyle = '#ffe36b';
      ctx.strokeStyle = '#6b4a00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.x + 20, ay + 12); ctx.lineTo(this.x + 11, ay); ctx.lineTo(this.x + 16, ay);
      ctx.lineTo(this.x + 16, ay - 8); ctx.lineTo(this.x + 24, ay - 8); ctx.lineTo(this.x + 24, ay);
      ctx.lineTo(this.x + 29, ay); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- KAMIEŃ RUNICZNY

// Kolor, na jaki zapalają się runy w kolejnych krainach (taki sam jak w narzedzia/runy.py).
const RUNE_COLORS = [
  '255,207,58',   // 1. Zaczarowany Las – złoty
  '53,240,216',   // 2. Kryształowe Jaskinie – turkusowy
  '255,122,46',   // 3. Ruiny Zamku – pomarańczowy
  '255,95,208',   // 4. Zamek w Chmurach – różowo-magentowy
  '110,190,255',  // 5. Kraina Zachodzącego Słońca – błękitny jak świecące roślinki
  '255,207,58', '255,207,58', '255,207,58', '255,207,58',   // zestawy grafik 6–9: poziomy 2–5 Zaczarowanego Lasu
  '53,240,216', '53,240,216', '53,240,216', '53,240,216',   // zestawy 10–13: poziomy 2–5 Kryształowych Jaskiń
  '255,122,46', '255,122,46', '255,122,46', '255,122,46',   // zestawy 14–17: poziomy 2–5 Ruin Zamku
  '255,95,208', '255,95,208', '255,95,208', '255,95,208',   // 18–21: poziomy 2–5 Zamku w Chmurach
  '110,190,255', '110,190,255', '110,190,255', '110,190,255',   // 22–25: poziomy 2–5 Krainy Zachodzącego Słońca
];
function runeColorHex(land) {
  return '#' + RUNE_COLORS[land].split(',').map(v => (+v).toString(16).padStart(2, '0')).join('');
}

class Rune {
  constructor(o, land = 0) {
    this.c = o.c;
    this.land = land;
    this.rgb = RUNE_COLORS[land] || RUNE_COLORS[0];
    this.x = o.x + 6; this.y = o.y + 2; this.w = 20; this.h = 30;
    this.spawn = { x: o.x + TILE / 2, y: o.y + TILE };
    this.lit = false;
    this.flash = 0;
  }
  draw(ctx, t) {
    const state = this.lit ? 'on' : 'off';
    const img = Assets.get(`rune${this.land + 1}_${state}`) || Assets.get('rune_' + state);
    const cx = this.x + 10;
    const bottom = this.y + this.h;
    if (this.lit) {
      // poświata w kolorze krainy (mocniejsza tuż po zapaleniu)
      const g = 0.3 + Math.sin(t * 2) * 0.08 + this.flash * 0.6;
      const R = 40 + this.flash * 20;
      const grad = ctx.createRadialGradient(cx, bottom - 18, 2, cx, bottom - 18, R);
      grad.addColorStop(0, `rgba(${this.rgb},${g})`);
      grad.addColorStop(1, `rgba(${this.rgb},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(cx - R, bottom - 18 - R, R * 2, R * 2);
      // unoszące się iskierki
      ctx.fillStyle = `rgb(${this.rgb})`;
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.5 + i / 4 + this.c * 0.13) % 1;
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.fillRect(cx - 14 + i * 9 + Math.sin(t * 3 + i) * 3, bottom - 20 - p * 34, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    if (img) {
      const h = 42;
      const w = h * img.width / img.height;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, cx - w / 2, bottom - h + 2, w, h);
      return;
    }
    ctx.fillStyle = '#6e6a80';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + 30);
    ctx.lineTo(this.x + 1, this.y + 8);
    ctx.quadraticCurveTo(cx, this.y - 4, this.x + 19, this.y + 8);
    ctx.lineTo(this.x + 20, this.y + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#58546a';
    ctx.fillRect(this.x + 13, this.y + 10, 5, 20);
    ctx.strokeStyle = this.lit ? `rgb(${this.rgb})` : '#45425a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, this.y + 7); ctx.lineTo(cx, this.y + 25);
    ctx.moveTo(cx, this.y + 11); ctx.lineTo(cx + 5, this.y + 15);
    ctx.moveTo(cx, this.y + 17); ctx.lineTo(cx - 5, this.y + 21);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- STWORKI

class Mushroom {
  // variant – numer grafiki assets/mushroomN.png (z pola `grzybki` w levels.js), 0 = rysunek zastępczy
  constructor(o, variant = 0, levelIndex = 0) {
    const f = 1 + 0.1 * levelIndex;          // w dalszych krainach grzybki są trochę większe
    this.variant = variant;
    this.w = Math.round(22 * f); this.h = Math.round(26 * f);
    this.dispH = Math.round(38 * f);          // wysokość rysunku (kapelusz wystaje nad hitbox)
    this.x = o.x + (TILE - this.w) / 2; this.y = o.y + TILE - this.h;
    this.vx = -28; this.vy = 0;
    this.asleep = false;
    this.t = Math.random() * 5;
  }
  update(dt, level) {
    this.t += dt;
    if (this.asleep) { this.vx = 0; }
    this.vy = Math.min(this.vy + 1400 * dt, 900);
    const dir = Math.sign(this.vx);
    const hit = moveBody(level, this, dt);
    if (this.asleep) return;
    if (hit) { this.vx = -dir * 28; return; }
    if (this.onGround) {
      const ahead = dir > 0 ? this.x + this.w + 1 : this.x - 1;
      if (!groundBelow(level, ahead, this.y + this.h)) this.vx = -this.vx;
    }
  }
  draw(ctx) {
    const img = (this.variant && Assets.get('mushroom' + this.variant)) || Assets.get('mushroom');
    const cx = this.x + this.w / 2, by = this.y + this.h;
    if (img) {
      const H = this.dispH;
      const W = H * img.width / img.height;
      // cień pod grzybkiem
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(cx, by, W * 0.38, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(cx, by);
      if (this.asleep) {
        // uśpiony: przechylony, przygaszony, powoli „oddycha”
        ctx.rotate(-0.22);
        ctx.scale(1, 1 + Math.sin(this.t * 2) * 0.03);
        ctx.filter = 'brightness(0.7) saturate(0.75)';
      } else {
        // chód: kołysanie i lekkie sprężynowanie
        const ph = this.t * 7;
        const squash = Math.sin(ph * 2) * 0.05;
        ctx.translate(0, -Math.abs(Math.sin(ph)) * 1.5);
        ctx.rotate(Math.sin(ph) * 0.07);
        ctx.scale(1 - squash * 0.8, 1 + squash);
      }
      if (this.vx > 0) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, -W / 2, -H, W, H);
      ctx.restore();
      if (this.asleep) drawZzz(ctx, cx + W * 0.3, by - H - 2, this.t);
      return;
    }
    ctx.save();
    ctx.translate(cx, by);
    if (this.asleep) ctx.rotate(-0.25);
    {
      const sway = this.asleep ? 0 : Math.sin(this.t * 6) * 1.5;
      ctx.fillStyle = '#f2e6cf';
      roundRect(ctx, -6, -12, 12, 12, 4);
      ctx.fillStyle = '#b05bc2';
      ctx.beginPath();
      ctx.ellipse(sway, -13, 13, 9, 0, Math.PI, 0);
      ctx.lineTo(13 + sway, -12); ctx.lineTo(-13 + sway, -12);
      ctx.fill();
      ctx.fillStyle = '#f7d7ff';
      ctx.beginPath();
      ctx.arc(-6 + sway, -17, 2.2, 0, Math.PI * 2);
      ctx.arc(3 + sway, -20, 2.6, 0, Math.PI * 2);
      ctx.arc(8 + sway, -15, 1.6, 0, Math.PI * 2);
      ctx.fill();
      // zaspane oczka
      ctx.strokeStyle = '#4a3540';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (this.asleep) {
        ctx.moveTo(-4, -7); ctx.lineTo(-1, -7); ctx.moveTo(2, -7); ctx.lineTo(5, -7);
      } else {
        ctx.arc(-2.5, -8, 1.6, 0.2, Math.PI - 0.2); ctx.arc(3.5, -8, 1.6, 0.2, Math.PI - 0.2);
      }
      ctx.stroke();
    }
    ctx.restore();
    if (this.asleep) drawZzz(ctx, cx + 8, this.y - 4, this.t);
  }
}

// Duszek (W): przelatuje tam i z powrotem, na końcach trasy zatrzymuje się i straszy.
// Grafika wisp.png – pasek klatek (narzedzia/duszki.py): 0,1 lot · 2,4 straszenie · 3 uśpiony.
const WISP_FRAMES = { fly: [0, 1], hover: [2, 4], sleep: [3] };
const WISP_SIZE = 40;          // ile px gry zajmuje pole klatki
const WISP_SPEED = 45;         // px/s w locie (średnio)

class Wisp {
  constructor(o) {
    this.w = 18; this.h = 18;
    this.x0 = o.x + 16; this.y0 = o.y + 16;
    this.range = TILE * 1.5;
    this.t = Math.random() * 6;
    this.asleep = false;
    this.sleepY = 0;
    // start w losowym miejscu cyklu, żeby duszki nie ruszały się jednocześnie
    this.from = -1; this.dir = 1;
    this.mode = Math.random() < 0.5 ? 'fly' : 'hover';
    this.modeT = Math.random();
    this.hoverDur = 1.2;
    this.ox = this.mode === 'fly' ? -this.range : this.range * this.from;
    this.update(0);
  }
  get flyDur() { return (this.range * 2) / WISP_SPEED; }
  update(dt) {
    this.t += dt;
    this.modeT += dt;
    let cx, cy;
    if (this.asleep) {
      cx = this.x + this.w / 2;
      cy = this.sleepY + Math.sin(this.t * 1.2) * 3;
    } else {
      if (this.mode === 'fly') {
        const k = Math.min(1, this.modeT / this.flyDur);
        const e = k * k * (3 - 2 * k);                 // łagodny start i hamowanie
        this.ox = this.range * (this.from + 2 * -this.from * e);
        this.dir = -this.from;
        this.speedK = 6 * k * (1 - k) / 1.5;           // 0…1 – do pochylenia w locie
        if (k >= 1) { this.mode = 'hover'; this.modeT = 0; this.hoverDur = 0.9 + Math.random() * 0.9; this.from = -this.from; }
      } else {
        this.speedK = 0;
        if (this.modeT >= this.hoverDur) { this.mode = 'fly'; this.modeT = 0; }
      }
      cx = this.x0 + this.ox;
      cy = this.y0 + (this.mode === 'fly' ? Math.sin(this.t * 2.3) * 5 : Math.sin(this.t * 3.2) * 3);
    }
    this.x = cx - this.w / 2;
    this.y = cy - this.h / 2;
  }
  sleep() {
    this.asleep = true;
    this.sleepY = this.y + this.h / 2;
  }
  draw(ctx) {
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
    const img = Assets.get('wisp');
    if (img && img.width >= img.height * 5) {
      this.drawSprite(ctx, img, cx, cy);
      if (this.asleep) drawZzz(ctx, cx + 8, cy - 16, this.t);
      return;
    }
    const a = this.asleep ? 0.45 : 0.85;
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20);
    grad.addColorStop(0, `rgba(190,240,255,${a})`);
    grad.addColorStop(0.45, `rgba(120,190,255,${a * 0.5})`);
    grad.addColorStop(1, 'rgba(120,160,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
    if (img) {
      ctx.save();
      ctx.translate(cx, cy);
      if (this.dir < 0) ctx.scale(-1, 1);
      ctx.globalAlpha = this.asleep ? 0.6 : 1;
      ctx.drawImage(img, -12, -12, 24, 24);
      ctx.restore();
    } else {
      // płomyczek z ogonkiem
      ctx.fillStyle = this.asleep ? '#b9c9e8' : '#e9fbff';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.moveTo(cx - 6, cy + 2);
      ctx.quadraticCurveTo(cx - 12 * this.dir, cy + 9, cx - 14 * this.dir, cy + 4 + Math.sin(this.t * 8) * 2);
      ctx.quadraticCurveTo(cx - 6 * this.dir, cy + 4, cx + 6, cy + 2);
      ctx.fill();
      ctx.strokeStyle = '#2e3b66';
      ctx.fillStyle = '#2e3b66';
      ctx.lineWidth = 1.2;
      if (this.asleep) {
        ctx.beginPath(); ctx.moveTo(cx - 3.5, cy - 1); ctx.lineTo(cx - 1, cy - 1); ctx.moveTo(cx + 1, cy - 1); ctx.lineTo(cx + 3.5, cy - 1); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(cx - 2.2 + this.dir, cy - 1, 1.3, 0, Math.PI * 2); ctx.arc(cx + 2.2 + this.dir, cy - 1, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + this.dir, cy + 2, 2, 0.2, Math.PI - 0.2); ctx.stroke();
      }
    }
    if (this.asleep) drawZzz(ctx, cx + 8, cy - 12, this.t);
  }
  // Klatki z płynnym przenikaniem + oddech (rozciąganie), pochylenie w locie, poświata.
  drawSprite(ctx, img, cx, cy) {
    const fh = img.height, n = Math.round(img.width / fh);
    const seq = this.asleep ? WISP_FRAMES.sleep : WISP_FRAMES[this.mode];
    const rate = this.mode === 'fly' ? 3.2 : 2.2;      // zmiany klatki na sekundę
    const p = this.t * rate;
    const fa = seq[Math.floor(p) % seq.length], fb = seq[(Math.floor(p) + 1) % seq.length];
    const mix = Math.max(0, (p - Math.floor(p) - 0.55) / 0.45);
    const breathe = Math.sin(this.t * (this.asleep ? 2 : 5));
    ctx.save();
    // poświata
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
    const ga = this.asleep ? 0.12 : 0.28 + 0.08 * breathe;
    g.addColorStop(0, `rgba(150,220,255,${ga})`);
    g.addColorStop(1, 'rgba(120,170,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
    ctx.translate(cx, cy);
    ctx.scale(this.dir < 0 ? -1 : 1, 1);
    ctx.translate(-3, 0);                               // głowa (z przodu) nad środkiem duszka
    const lean = this.asleep ? 0.18 + Math.sin(this.t * 1.2) * 0.06 : 0.16 * (this.speedK || 0);
    ctx.rotate(lean);
    ctx.scale(1 + breathe * 0.04, 1 - breathe * 0.04);
    ctx.globalAlpha = this.asleep ? 0.6 : 0.95;
    ctx.imageSmoothingEnabled = true;
    const D = WISP_SIZE;
    ctx.drawImage(img, (fa % n) * fh, 0, fh, fh, -D / 2, -D / 2, D, D);
    if (fb !== fa && mix > 0) {
      ctx.globalAlpha *= mix;
      ctx.drawImage(img, (fb % n) * fh, 0, fh, fh, -D / 2, -D / 2, D, D);
    }
    ctx.restore();
  }
}

function drawZzz(ctx, x, y, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 9px system-ui, sans-serif';
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.6 + i / 3) % 1;
    ctx.globalAlpha = 1 - p;
    ctx.fillText('z', x + p * 8, y - p * 14);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- PRZESZKODY (ciernie, kałuże)

// Kawałek pnącza na grupę n cierni – środek grafiki, końce wygaszone (z pamięci podręcznej).
const VINE_H = 24;
const vineCache = {};
function vineSprite(img, n) {
  const key = n + ':' + img.width;
  if (vineCache[key]) return vineCache[key];
  const k = 4;                                  // rysujemy w 4× większej rozdzielczości
  const fullW = img.width * VINE_H / img.height;
  const w = Math.min(fullW, n * TILE + 12);
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * k); cv.height = VINE_H * k;
  const g = cv.getContext('2d');
  const srcW = w / fullW * img.width;
  g.drawImage(img, (img.width - srcW) / 2, 0, srcW, img.height, 0, 0, cv.width, cv.height);
  if (w < fullW - 1) {                          // ucięte końce – miękko wygaś
    g.globalCompositeOperation = 'destination-in';
    const gr = g.createLinearGradient(0, 0, cv.width, 0);
    const f = Math.min(0.25, 8 / w);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(f, 'rgba(0,0,0,1)');
    gr.addColorStop(1 - f, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  }
  return (vineCache[key] = { cv, w });
}

// Bagno (puddle.png) na grupę n pól: maź na dole, opary nad nią falują poziomymi paskami.
const SWAMP_POOL_TOP = 0.61;   // gdzie w obrazku kończą się opary, a zaczyna tafla (wypisuje narzedzia/bagno.py)
// Rozlewisko (ponad 4 pola, z kłodami): tafla od brzegu do brzegu, a nad nią opary z grafiki bagna.
function drawWideSwamp(ctx, img, x, y, n, t, seed) {
  const w = n * TILE, top = y + 20;
  const wave = q => top + Math.sin(q * 0.055 + t * 1.6 + seed) * 1.4 + Math.sin(q * 0.13 - t * 1.1) * 0.8;
  const poolY = img.height * SWAMP_POOL_TOP;
  ctx.imageSmoothingEnabled = true;
  for (let i = 0; i * 3 < n - 1; i++) {                    // opary
    const px = x + i * 96 + 6;
    ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 1.3 + i * 2);
    ctx.drawImage(img, 0, 0, img.width, poolY, px + Math.sin(t * 1.5 + i) * 2, top - 24, 86, 27);
  }
  ctx.globalAlpha = 1;
  const g = ctx.createLinearGradient(0, top, 0, y + TILE + 20);   // w głębi maź miesza się z dnem
  g.addColorStop(0, '#b4e02c'); g.addColorStop(0.25, '#6fae1c'); g.addColorStop(0.55, 'rgba(52,104,20,0.9)'); g.addColorStop(1, 'rgba(30,60,14,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x, y + TILE + 20);
  for (let q = 0; q <= w; q += 8) ctx.lineTo(x + q, wave(q));
  ctx.lineTo(x + w, y + TILE + 20); ctx.fill();
  ctx.strokeStyle = 'rgba(236,255,150,0.8)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); for (let q = 0; q <= w; q += 8) q ? ctx.lineTo(x + q, wave(q)) : ctx.moveTo(x, wave(0)); ctx.stroke();
  for (let i = 0; i < n * 2; i++) {                        // pęcherzyki
    const p = (t * 0.5 + i * 0.37 + seed * 0.13) % 1, bx = x + ((i * 0.618 + seed * 0.3) % 1) * w;
    ctx.fillStyle = `rgba(220,255,120,${0.85 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(bx, top + 5 - p * 12, 1 + p * 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSwamp(ctx, img, x, y, n, t, seed) {
  const w = n * TILE + 14;                   // brzegi mazi lekko poza polem
  const h = w * img.height / img.width * 1.15;
  const left = x + n * TILE / 2 - w / 2;
  const top = y + TILE + 6 - h;              // spód mazi wchodzi w trawę (bagno trochę niżej)
  const poolY = img.height * SWAMP_POOL_TOP;
  ctx.imageSmoothingEnabled = true;
  // delikatna, pulsująca zielona poświata pod bagnem
  const gy = top + h * 0.72, rx = w * 0.66, ry = h * 0.7;
  const pulse = 0.42 + 0.1 * Math.sin(t * 2 + seed);
  ctx.save();
  ctx.translate(left + w / 2, gy);
  ctx.scale(1, ry / rx);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  glow.addColorStop(0, `rgba(200,255,110,${pulse})`);
  glow.addColorStop(0.5, `rgba(170,255,70,${pulse * 0.45})`);
  glow.addColorStop(1, 'rgba(120,220,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // opary: paski przesunięte falą – im wyżej, tym mocniej się kołyszą
  const strips = 10, sh = poolY / strips;
  for (let i = 0; i < strips; i++) {
    const k = 1 - i / strips;                // 1 na górze, 0 przy tafli
    const dx = Math.sin(t * 1.8 + i * 0.7 + seed) * 2.2 * k;
    const sy = i * sh;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 1.3 + seed + i * 0.3);
    ctx.drawImage(img, 0, sy, img.width, sh + 1, left + dx, top + sy * h / img.height, w, (sh + 1) * h / img.height);
  }
  ctx.globalAlpha = 1;
  // tafla
  ctx.drawImage(img, 0, poolY, img.width, img.height - poolY, left, top + poolY * h / img.height, w, (img.height - poolY) * h / img.height);
  // pęcherzyki wypływające z mazi
  for (let i = 0; i < n * 2; i++) {
    const p = (t * 0.6 + i * 0.37 + seed * 0.13) % 1;
    const bx = left + 6 + ((i * 0.618 + seed * 0.3) % 1) * (w - 12);
    const by = top + poolY * h / img.height + 3 - p * 12;
    ctx.fillStyle = `rgba(200,255,90,${0.8 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(bx, by, 0.8 + p * 1.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHazard(ctx, hz, t) {
  const x = hz.c * TILE, y = hz.r * TILE;
  const img = Assets.get(hz.kind === 'thorns' ? 'thorns' : 'puddle');
  if (img && hz.kind === 'thorns') {
    if (hz.head !== hz) return;                 // grupę rysuje jej pierwsze pole
    const v = vineSprite(img, hz.runLen);
    const cx = x + hz.runLen * TILE / 2;
    const sway = Math.sin(t * 1.3 + hz.c) * 0.6;
    ctx.drawImage(v.cv, cx - v.w / 2 + sway, y + TILE - VINE_H + 3, v.w, VINE_H);
    return;
  }
  if (img && hz.kind === 'puddle') {
    if (hz.head === hz) (hz.runLen > 4 ? drawWideSwamp : drawSwamp)(ctx, img, x, y, hz.runLen, t, hz.c);
    return;
  }
  if (img) { ctx.drawImage(img, x, y, TILE, TILE); return; }
  if (hz.kind === 'thorns') {
    ctx.strokeStyle = '#2f5a35';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 28);
    ctx.bezierCurveTo(x + 8, y + 12, x + 16, y + 34, x + 24, y + 18);
    ctx.quadraticCurveTo(x + 28, y + 12, x + 32, y + 24);
    ctx.stroke();
    ctx.fillStyle = '#c47be0';
    const spikes = [[4, 22, -1], [11, 19, 1], [17, 25, -1], [23, 17, 1], [29, 20, -1]];
    for (const [sx, sy, d] of spikes) {
      ctx.beginPath();
      ctx.moveTo(x + sx - 3, y + sy); ctx.lineTo(x + sx, y + sy - 8 * (d > 0 ? 1 : 0.8)); ctx.lineTo(x + sx + 3, y + sy);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd1f5';
    ctx.beginPath(); ctx.arc(x + 14, y + 20, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    const g = 0.75 + Math.sin(t * 3 + hz.c) * 0.15;
    ctx.fillStyle = `rgba(150,90,230,${g})`;
    ctx.beginPath(); ctx.ellipse(x + 16, y + 28, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(230,200,255,0.8)';
    ctx.beginPath(); ctx.ellipse(x + 11, y + 27, 5, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    const p = (t * 0.8 + hz.c * 0.37) % 1;
    ctx.strokeStyle = `rgba(230,200,255,${1 - p})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x + 20, y + 26 - p * 10, 2 + p, 0, Math.PI * 2); ctx.stroke();
  }
}
