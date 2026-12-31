// Elementy krain: sprężynki, grzyby-trampoliny, kłody, liście, kruszące się kamienie, ruchome platformy, wiatr, złote rybki, Złota Kuweta.
// Platformy (Mover, Crumble) są jednostronne: można na nie wskoczyć od dołu i stanąć z góry.

// Grafika przebarwiona na wybrany kolor (z pamięci podręcznej) – bez dodatkowych plików PNG.
const tintCache = {};
function tinted(name, color) {
  const img = Assets.get(name);
  if (!img) return null;
  const key = name + color;
  if (tintCache[key]) return tintCache[key];
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'color';
  g.fillStyle = color; g.fillRect(0, 0, cv.width, cv.height);
  if (color === GOLD) { g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#5a4210'; g.fillRect(0, 0, cv.width, cv.height); }   // blask złota
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(img, 0, 0);
  return (tintCache[key] = cv);
}

function glow(ctx, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------------------------------------------------------------- SPRĘŻYNKA (S)

class Spring {
  constructor(o) {
    this.x = o.x + 1; this.y = o.y + 15; this.w = TILE - 2; this.h = 17;
    this.v = 0; this.k = 0;                 // ugięcie kapelusza (sprężyna)
  }
  hit() { this.k = -0.55; this.v = 0; }
  // wyrzuca kotka w górę (wspólne dla gry i testu osiągalności)
  launch(c) {
    c.y = this.y - c.h;
    c.vy = -Math.sqrt(2 * c.phys.gravity * (c.phys.jumpTiles + 3) * TILE);
    c.launched = true; c.airDash = true; c.onGround = false;
  }
  update(dt) { this.v += (-this.k * 420 - this.v * 11) * dt; this.k += this.v * dt; }
  draw(ctx, t) {
    const cx = this.x + this.w / 2, by = this.y + this.h;
    glow(ctx, cx, by - 12, 28, '120,235,255', 0.28 + Math.sin(t * 3 + cx) * 0.08);
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(1 - this.k * 0.35, 1 + this.k);
    ctx.fillStyle = '#e8f6ff';
    roundRect(ctx, -6, -11, 12, 11, 3);
    ctx.fillStyle = '#2b7fb8';
    ctx.beginPath(); ctx.ellipse(0, -10, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(0, -22, 0, -8);
    g.addColorStop(0, '#a6f4ff'); g.addColorStop(1, '#2fa6d8');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -11, 18, 10, 0, Math.PI, 0); ctx.fill();
    // strzałki w górę: „tu się skacze”
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(0, -17); ctx.lineTo(6, -13); ctx.stroke();
    ctx.restore();
    const p = (t * 0.9 + cx * 0.01) % 1;
    ctx.strokeStyle = `rgba(190,245,255,${(1 - p) * 0.8})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 6, by - 26 - p * 12); ctx.lineTo(cx, by - 30 - p * 12); ctx.lineTo(cx + 6, by - 26 - p * 12); ctx.stroke();
  }
}

// Grzyb-trampolina (B): przytrzymany skok = wysokie odbicie, bez niego tylko małe podbicie.
const CAP_HIGH = 2.5;                       // o ile kafelków wyżej niż zwykły skok
class BounceCap extends Spring {
  constructor(o) { super(o); this.x = o.x - 5; this.w = TILE + 10; this.y = o.y + 9; this.h = 23; }
  launch(c) {
    c.y = this.y - c.h;
    c.vy = -Math.sqrt(2 * c.phys.gravity * (c.phys.jumpTiles + CAP_HIGH) * TILE);
    c.launched = false; c.bouncy = true;    // puszczenie skoku skraca lot (Cat.update)
    c.airDash = true; c.onGround = false;
  }
  draw(ctx, t) {
    const cx = this.x + this.w / 2, by = this.y + this.h, breath = Math.sin(t * 2.4 + cx) * 0.03;
    glow(ctx, cx, by - 16, 40, '255,150,235', 0.34 + breath * 3);
    ctx.save();
    ctx.translate(cx, by); ctx.scale(1 - this.k * 0.4 - breath, 1 + this.k + breath);
    let g = ctx.createLinearGradient(-8, 0, 8, 0);            // trzon
    g.addColorStop(0, '#f6e3ff'); g.addColorStop(1, '#b58ad0');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-6, -13); ctx.quadraticCurveTo(-5, -5, -10, 0); ctx.lineTo(10, 0); ctx.quadraticCurveTo(5, -5, 6, -13); ctx.fill();
    ctx.fillStyle = '#5b2a86'; ctx.beginPath(); ctx.ellipse(0, -12, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    g = ctx.createLinearGradient(0, -28, 0, -10);             // sprężysty kapelusz
    g.addColorStop(0, '#ff9be8'); g.addColorStop(0.55, '#d24fc4'); g.addColorStop(1, '#8a2fa8');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-23, -12); ctx.bezierCurveTo(-23, -31, 23, -31, 23, -12); ctx.quadraticCurveTo(0, -7, -23, -12); ctx.fill();
    ctx.fillStyle = 'rgba(255,245,255,0.92)';
    for (const [x, y, r] of [[-12, -18, 3], [-1, -22, 3.6], [11, -18, 2.8], [4, -14, 1.8], [-6, -13.5, 1.6]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 3; i++) {                             // zarodniki lecące w górę
      const p = (t * 0.5 + i / 3 + cx * 0.013) % 1;
      ctx.fillStyle = `rgba(255,205,250,${(1 - p) * 0.8})`;
      ctx.beginPath(); ctx.arc(cx - 12 + i * 12 + Math.sin(t * 2 + i) * 3, by - 28 - p * 30, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- PLATFORMY

const STONE = [
  ['#7d5f3e', '#4b3724', '#8fce5a'], ['#6257b8', '#352c74', '#8ff3ff'], ['#9a8c86', '#5e524e', '#a9c65a'],
  ['#ffffff', '#c3b8ec', '#ffd9f4'], ['#2d2a6e', '#15123c', '#6fd8ff'],
  ['#4c5a46', '#26352f', '#6fe0a0'], ['#8a6236', '#4a321c', '#ffd34a'], ['#6a4a7c', '#35264a', '#dd9ae6'], ['#2f5578', '#14304c', '#4fd4e8'],
  ['#4f86c8', '#1f3f80', '#e8f8ff'], ['#6a48a8', '#34246a', '#ff9af0'], ['#8a5a3a', '#4a2e24', '#ffc04a'], ['#4a3a7a', '#221c4c', '#ff6a7a'],
  ['#a39a8c', '#645a52', '#d8e04a'], ['#a898a8', '#64566a', '#f0b0f0'], ['#a8886a', '#5c4444', '#ffc86a'], ['#6a6a9a', '#34345e', '#a8e8ff'],
  ['#4a62b8', '#24347a', '#a8f04a'], ['#5a6ab0', '#2c3a74', '#d0f04a'], ['#6a4a80', '#3a2450', '#ffb04a'], ['#4668c0', '#1c2f7c', '#e0ecff'],
  ['#7a4a78', '#3e2344', '#ffb0a0'], ['#3f6a86', '#1f3350', '#7fe0a0'], ['#7a5a50', '#42303a', '#ffc860'], ['#3f4aa0', '#1c2262', '#5fe0e0'],
];
function drawSlab(ctx, x, y, w, h, land, seed) {
  const [a, b, edge] = STONE[land];
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + 2, y); ctx.lineTo(x + w - 2, y); ctx.lineTo(x + w, y + 4);
  const n = Math.max(3, Math.round(w / 12));       // nierówny spód jak odłupany kamień
  for (let i = 0; i <= n; i++) ctx.lineTo(x + w - 2 - (w - 4) * i / n, y + h - 5 + hash(seed + i) * 6);
  ctx.lineTo(x, y + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = edge;
  roundRect(ctx, x, y - 1, w, 4, 2);
}

// Ruchoma płyta: krąży płynnie między położeniem startowym a przesuniętym o (dx, dy) px.
class Mover {
  constructor(d, land) {
    this.x0 = d.c * TILE; this.y0 = d.r * TILE;
    this.w = d.w * TILE; this.h = 16;
    this.mx = (d.dc || 0) * TILE; this.my = (d.dr || 0) * TILE;
    this.time = d.czas; this.land = land;
    this.t = 0; this.x = this.x0; this.y = this.y0; this.prevY = this.y; this.dx = 0;
  }
  update(dt) {
    this.t += dt;
    const k = (1 - Math.cos(this.t / this.time * Math.PI * 2)) / 2;
    const nx = this.x0 + this.mx * k;
    this.prevY = this.y;
    this.dx = nx - this.x;
    this.x = nx; this.y = this.y0 + this.my * k;
  }
  step() {}
  draw(ctx, t) {
    const rgb = RUNE_COLORS[this.land], cx = this.x + this.w / 2;
    // tor lotu – kropki pokazują, dokąd płyta popłynie
    ctx.fillStyle = `rgba(${rgb},0.4)`;
    for (let i = 0; i <= 8; i++) {
      ctx.beginPath(); ctx.arc(this.x0 + this.w / 2 + this.mx * i / 8, this.y0 + 8 + this.my * i / 8, 1.3, 0, Math.PI * 2); ctx.fill();
    }
    glow(ctx, cx, this.y + 14, this.w * 0.55, rgb, 0.3 + Math.sin(t * 3) * 0.08);
    drawSlab(ctx, this.x, this.y, this.w, this.h, this.land, this.x0);
    ctx.fillStyle = `rgb(${rgb})`;
    ctx.save(); ctx.translate(cx, this.y + 8); ctx.rotate(Math.PI / 4); ctx.fillRect(-2.5, -2.5, 5, 5); ctx.restore();
  }
}

// Kruszące się kamienie (=): drżą pod łapkami, po chwili spadają, potem odrastają.
const CRUMBLE_TIME = 0.55, CRUMBLE_BACK = 2.4;
class Crumble {
  constructor(d, land) {
    this.x = d.c * TILE; this.y = d.r * TILE; this.w = d.w * TILE; this.h = 14;
    this.prevY = this.y; this.dx = 0; this.land = land;
    this.shake = 0; this.gone = 0; this.fall = 0;
  }
  step() { if (!this.shake && !this.gone) { this.shake = CRUMBLE_TIME; Sfx.crumble(); } }
  update(dt) {
    if (this.shake > 0) {
      this.shake -= dt;
      if (this.shake <= 0) { this.shake = 0; this.gone = CRUMBLE_BACK; this.fall = 0; }
    } else if (this.gone > 0) {
      this.fall += dt;
      this.gone = Math.max(0, this.gone - dt);
    }
  }
  draw(ctx, t) {
    const n = Math.round(this.w / TILE);
    ctx.save();
    if (this.gone > 0) {
      const back = this.gone < 0.4 ? 1 - this.gone / 0.4 : 0;
      ctx.globalAlpha = back ? back * 0.6 : Math.max(0, 1 - this.fall * 1.8);
    }
    for (let i = 0; i < n; i++) {
      const s = this.shake > 0 ? Math.sin(t * 70 + i * 2) * 1.4 : 0;
      const drop = this.gone >= 0.4 ? this.fall * this.fall * 420 * (0.8 + hash(this.x + i) * 0.5) : 0;
      drawSlab(ctx, this.x + i * TILE + 1 + s, this.y + drop, TILE - 2, this.h, this.land, this.x + i * 9);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;     // pęknięcia
      ctx.beginPath(); ctx.moveTo(this.x + i * TILE + 12 + s, this.y + 3 + drop); ctx.lineTo(this.x + i * TILE + 16 + s, this.y + 7 + drop); ctx.lineTo(this.x + i * TILE + 13 + s, this.y + 11 + drop); ctx.stroke();
    }
    ctx.restore();
  }
}

// Pływająca kłoda: pod kotkiem powoli tonie w bagnie, bez niego wypływa.
const LOG_SINK = 13, LOG_RISE = 26, LOG_DEEP = 40;      // px/s, px/s, największe zanurzenie w px
class Log {
  constructor(d) {
    this.x = d.c * TILE + 2; this.w = d.w * TILE - 4; this.h = 17;
    this.y0 = d.r * TILE + 7; this.y = this.prevY = this.y0; this.dx = 0;
    this.deep = 0; this.ridden = 0; this.wt = hash(d.c) * 6;
  }
  step() { if (!this.ridden && this.deep < 1) Sfx.crumble(); this.ridden = 0.06; }
  update(dt) {
    this.wt += dt;
    this.deep = this.ridden > 0 ? Math.min(LOG_DEEP, this.deep + LOG_SINK * dt) : Math.max(0, this.deep - LOG_RISE * dt);
    this.ridden = Math.max(0, this.ridden - dt);
    this.prevY = this.y;
    this.y = this.y0 + this.deep + Math.sin(this.wt * 1.8) * 1.2 * (1 - this.deep / LOG_DEEP);
  }
  draw(ctx) {
    const { x, y, w, h } = this, surf = this.y0 + 14;          // surf = tafla bagna
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 8, y - 14, w + 16, Math.max(1, surf + 5 - y + 14)); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#a87a4c'); g.addColorStop(0.45, '#7a5230'); g.addColorStop(1, '#3c2615');
    ctx.fillStyle = g; roundRect(ctx, x, y, w, h, 8);
    ctx.strokeStyle = 'rgba(45,26,12,0.55)'; ctx.lineWidth = 1;  // kora
    for (let i = 0; i < w / 14; i++) { const a = x + 14 + i * 14; ctx.beginPath(); ctx.moveTo(a, y + 6 + hash(a) * 5); ctx.lineTo(a + 8, y + 6 + hash(a) * 5); ctx.stroke(); }
    ctx.fillStyle = '#7fbf5a';                                  // mech
    for (let i = 0; i < w / 10; i++) { const a = x + 5 + i * 10; if (hash(a) > 0.35 && a < x + w - 6) { ctx.beginPath(); ctx.ellipse(a, y + 1, 6, 2.6 + hash(a + 3) * 1.6, 0, 0, Math.PI * 2); ctx.fill(); } }
    ctx.fillStyle = '#d9b27c'; ctx.beginPath(); ctx.ellipse(x + w - 4, y + h / 2, 4.5, h / 2 - 1, 0, 0, Math.PI * 2); ctx.fill();   // słoje
    ctx.strokeStyle = '#8f6236'; ctx.beginPath(); ctx.ellipse(x + w - 4, y + h / 2, 2.4, h / 4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = `rgba(215,255,130,${0.35 + this.deep / LOG_DEEP * 0.5})`; ctx.lineWidth = 1.5;   // kręgi na bagnie
    const q = (this.wt * 0.7) % 1;
    ctx.beginPath(); ctx.ellipse(x + w / 2, surf + 2, w / 2 + 3 + q * 6, 3 + q * 1.5, 0, 0, Math.PI); ctx.stroke();
  }
}

// Spadający liść: kołysze się i opada, na dole znika i pojawia się znów u góry. Położenie zależy tylko od `t`.
const LEAF_FADE = 0.5;
class Leaf {
  constructor(d) {
    this.x0 = d.c * TILE; this.y0 = d.r * TILE; this.mx = 0; this.w = d.w * TILE; this.h = 12;
    this.fall = d.ile * TILE; this.time = d.czas; this.faza = (d.faza || 0) * d.czas;
    this.t = 0; this.x = this.x0; this.y = this.y0; this.dx = 0; this.gone = 0; this.ridden = 0;
    this.update(0); this.dx = 0; this.prevY = this.y;
  }
  step() { this.ridden = 0.15; }
  update(dt) {
    this.t += dt; this.ridden = Math.max(0, this.ridden - dt);
    this.p = (this.t + this.faza) % this.time;
    const live = this.time - LEAF_FADE, k = Math.min(1, this.p / live);
    this.gone = this.p > live ? 1 : 0;
    const nx = this.x0 + Math.sin(k * Math.PI * 4) * 9, ny = this.y0 + this.fall * k;
    this.dx = this.gone || ny < this.y ? 0 : nx - this.x;       // przeskok na górę nie zabiera kotka
    this.prevY = ny < this.y ? ny : this.y;
    this.x = nx; this.y = ny;
  }
  draw(ctx, t) {
    const live = this.time - LEAF_FADE, a = this.gone ? 1 - (this.p - live) / LEAF_FADE : Math.min(1, this.p / 0.35);
    const { w } = this, cx = this.x + w / 2, rot = Math.cos(this.p / live * Math.PI * 4) * 0.07 * (this.ridden ? 0.4 : 1);
    ctx.save();
    ctx.globalAlpha = a;
    glow(ctx, cx, this.y + 8, w * 0.7, '255,190,80', 0.28);
    ctx.translate(cx, this.y + (this.ridden ? 1.5 : 0)); ctx.rotate(rot);
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 16);
    g.addColorStop(0, '#ffc04a'); g.addColorStop(0.5, '#f27a2e'); g.addColorStop(1, '#c23f22');
    ctx.fillStyle = g; ctx.strokeStyle = '#7a2414'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const h = w / 2;
    ctx.beginPath(); ctx.moveTo(-h - 11, -3); ctx.quadraticCurveTo(-h - 6, 3, -h + 2, 4); ctx.stroke();   // ogonek
    ctx.beginPath(); ctx.moveTo(-h, 2);                          // wierzch: miękka łódeczka, na niej stoi kotek
    ctx.quadraticCurveTo(-h * 0.5, -2, 0, 0); ctx.quadraticCurveTo(h * 0.6, -1, h + 8, -5);
    const n = 5;                                                 // spód: zaokrąglone ząbki
    let px = h + 8, py = -5;
    for (let i = 1; i <= n; i++) {
      const q = i / n, nx = h + 8 - (w + 8) * q, ny = i === n ? 2 : 5 + Math.sin(q * Math.PI) * 13;
      ctx.quadraticCurveTo((px + nx) / 2 + 3, Math.max(py, ny) + 7, nx, ny);
      px = nx; py = ny;
    }
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,170,0.9)'; ctx.lineWidth = 1.4;                                       // nerwy
    ctx.beginPath(); ctx.moveTo(-h + 2, 4); ctx.quadraticCurveTo(0, 9, h + 3, -2);
    for (const q of [-0.45, -0.05, 0.35]) { ctx.moveTo(h * q, 6); ctx.lineTo(h * (q + 0.2), 14); ctx.moveTo(h * q, 6); ctx.lineTo(h * (q + 0.22), 1.5); }
    ctx.stroke();
    ctx.restore();
  }
}

// Migoczący kryształ: w stałym rytmie jest i znika; zanim zniknie, ostrzegawczo mruga. Zależy tylko od `t`.
const BLINK_ON = 0.64, BLINK_WARN = 0.55;                   // część cyklu, gdy istnieje; ile sekund mruga
class Blink {
  constructor(d) {
    this.x0 = this.x = d.c * TILE; this.y = this.prevY = d.r * TILE; this.w = d.w * TILE; this.h = 14;
    this.dx = 0; this.mx = 0; this.time = d.czas; this.faza = (d.faza || 0) * d.czas; this.t = 0;
    this.hue = d.faza ? 1 : 0;                              // dwie barwy = dwa rytmy
    this.update(0);
  }
  step() {}
  update(dt) {
    this.t += dt;
    this.p = (this.t + this.faza) % this.time;
    this.gone = this.p > this.time * BLINK_ON ? 1 : 0;
  }
  draw(ctx, t) {
    const { x, y, w, h } = this, on = this.time * BLINK_ON, left = on - this.p;
    const [rgb, a, b] = this.hue ? ['255,130,235', '#ffd9fb', '#b545c8'] : ['90,240,255', '#dffcff', '#2b93c9'];
    const n = Math.round(w / 16);
    const shape = () => {
      ctx.beginPath(); ctx.moveTo(x + 3, y); ctx.lineTo(x + w - 3, y); ctx.lineTo(x + w, y + 5);
      for (let i = 0; i <= n; i++) ctx.lineTo(x + w - w * i / n, y + (i % 2 ? h + 5 + hash(x + i) * 5 : h - 5));
      ctx.lineTo(x, y + 5); ctx.closePath();
    };
    ctx.save();
    if (this.gone) {                                        // zarys pokazuje, gdzie kryształ wróci
      const back = Math.max(0, 1 - (this.time - this.p) / 0.4);
      ctx.globalAlpha = 0.28 + back * 0.4; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
      shape(); ctx.stroke();
    } else {
      ctx.globalAlpha = Math.min(1, this.p / 0.12) * (left < BLINK_WARN ? 0.55 + 0.45 * Math.cos(left * 38) : 1);
      glow(ctx, x + w / 2, y + 7, w * 0.75, rgb, 0.42 + Math.sin(t * 3 + x) * 0.06);
      const g = ctx.createLinearGradient(0, y, 0, y + h + 8);
      g.addColorStop(0, a); g.addColorStop(0.35, `rgb(${rgb})`); g.addColorStop(1, b);
      ctx.fillStyle = g; shape(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;     // szlif
      ctx.beginPath(); ctx.moveTo(x + 3, y + 0.5); ctx.lineTo(x + w - 3, y + 0.5);
      for (let i = 1; i < n; i++) { ctx.moveTo(x + w * i / n, y + 1); ctx.lineTo(x + w * (i + 0.5) / n, y + h - 4); }
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Stalaktyt (V): gdy kotek nadbiega, drży, potem spada (wtedy rani), a wbity w ziemię staje się stopniem.
const STAL_NEAR = 150, STAL_SHAKE = 0.6;
class Stalactite {
  constructor(d) {
    this.x = d.c * TILE + 3; this.w = TILE - 6; this.h = 42; this.y0 = this.y = this.prevY = d.r * TILE - 2;
    this.dx = 0; this.seed = d.c; this.reset();
  }
  reset() { this.state = 'wisi'; this.gone = 1; this.shake = 0; this.vy = 0; this.y = this.prevY = this.y0; }   // gone = nie da się stanąć
  step() {}
  update() {}
  get falling() { return this.state === 'spada'; }
  // osobno od update(): potrzebuje kotka i mapy; zwraca true w chwili uderzenia
  fall(dt, level, cat) {
    this.prevY = this.y;
    if (this.state === 'wisi') {
      if (dt && Math.abs(cat.cx - this.x - this.w / 2) < STAL_NEAR && cat.y > this.y) { this.state = 'drzy'; this.shake = STAL_SHAKE; Sfx.crumble(); }
    } else if (this.state === 'drzy') {
      if ((this.shake -= dt) <= 0) this.state = 'spada';
    } else if (this.state === 'spada') {
      this.vy = Math.min(620, this.vy + 1300 * dt);
      this.y += this.vy * dt;
      const c = Math.floor((this.x + this.w / 2) / TILE), r = Math.floor((this.y + this.h) / TILE);
      if (r >= level.h + 2) { this.state = 'przepadl'; return false; }
      if (isSolid(level, c, r)) { this.y = this.prevY = r * TILE - this.h + 6; this.state = 'lezy'; this.gone = 0; return true; }
    }
    return false;
  }
  draw(ctx, t) {
    if (this.state === 'przepadl') return;
    const { x, y, w, h } = this, sx = this.state === 'drzy' ? Math.sin(t * 80) * 1.6 : 0;
    ctx.save(); ctx.translate(x + w / 2 + sx, y);
    glow(ctx, 0, h * 0.5, 30, '120,245,255', this.state === 'drzy' ? 0.8 : 0.4);
    const face = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); };
    const q = w / 2;
    face([[-q, 0], [-q * 0.2, 0], [0, h], [-q * 0.75, h * 0.42]], '#e2fdff');     // trzy ścianki turkusowego kryształu (kontrast z bursztynem i czerwienią)
    face([[-q * 0.2, 0], [q * 0.45, 0], [0, h]], '#4fd6e6');
    face([[q * 0.45, 0], [q, 0], [q * 0.7, h * 0.38], [0, h]], '#1c6f9c');
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-q, 0.5); ctx.lineTo(q, 0.5); ctx.moveTo(-q * 0.2, 1); ctx.lineTo(0, h - 3); ctx.stroke();
    if (this.state === 'drzy') {                                                   // sypiący się pył ostrzega z dołu
      ctx.fillStyle = 'rgba(215,250,255,0.9)';
      for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; ctx.fillRect(-q + i * w / 6, h * 0.6 + p * 90, 2, 2); }
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- RUINY: bramy, książki, koła zębate
// Brama: przycisk na łapkę otwiera ją na `czas` sekund (odlicza się po zejściu z przycisku). Drugi przycisk jest za bramą, więc zawsze można wrócić.
const GATE_H = 3;
class Gate {
  constructor(d) {
    this.c = d.c; this.r = d.r; this.x = d.c * TILE; this.y = d.r * TILE; this.w = TILE; this.h = GATE_H * TILE;
    this.time = d.czas; this.open = 0; this.k = 0; this.pressed = null; this.tick = 0;
    this.btns = d.btns.map(b => ({ x: b.c * TILE + 1, y: b.r * TILE, w: TILE - 2, h: TILE, down: 0 }));
  }
  reset() { this.open = 0; this.pressed = null; }
  // dt = czas świata (stoi przy mocy Fuzi), real = czas animacji
  update(dt, real, cat) {
    let on = null;
    for (const b of this.btns) {
      if (cat.onGround && cat.x + cat.w > b.x + 3 && cat.x < b.x + b.w - 3 && Math.abs(cat.y + cat.h - b.y - b.h) < 3) on = b;
      b.down += ((on === b ? 1 : 0) - b.down) * Math.min(1, real * 18);
    }
    if (on) {
      if (!this.pressed && !this.open) Sfx.gateOpen();
      this.open = this.time;
    } else if (this.open > 0) {
      const before = Math.ceil(this.open * 2);
      this.open = Math.max(0, this.open - dt);
      if (this.open && this.open < 1.5 && Math.ceil(this.open * 2) !== before) Sfx.tick(before);
      if (!this.open) {
        if (overlap(cat, this)) this.open = 0.05;       // nikogo nie przytrzaskuje
        else Sfx.gateShut();
      }
    }
    this.pressed = on;
    this.k += ((this.open ? 1 : 0) - this.k) * Math.min(1, real * (this.open ? 9 : 14));
  }
  draw(ctx, t, land) {
    const rgb = RUNE_COLORS[land], { x, y, w, h } = this, up = this.k * (h - 14), warn = this.open > 0 && this.open < 1.5 && Math.sin(this.open * 25) > 0;
    const [sa, sb, moss] = STONE[land];                 // zamkowy mur nad bramą: cegły w przewiązce, jaśniejszy lewy brzeg, mech
    for (let r = 0, by = y - 16; by > -16; r++, by -= 16) {
      const cut = r % 2 ? 14 : 26;
      for (const [bx, bw, k] of [[x - 5, cut, 0], [x - 5 + cut, w + 10 - cut, 1]]) {
        ctx.fillStyle = hash(r * 3 + k + this.c) > 0.45 ? sa : sb; ctx.fillRect(bx, by, bw, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(bx, by, bw, 1.5); ctx.fillStyle = 'rgba(15,8,20,0.45)'; ctx.fillRect(bx, by + 14.5, bw, 1.5); ctx.fillRect(bx + bw - 1.5, by, 1.5, 16);
      }
      if (hash(r + this.c * 2) > 0.72) { ctx.fillStyle = moss; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(x - 4 + hash(r * 7) * w, by + 1, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    }
    ctx.fillStyle = sb; ctx.fillRect(x - 9, y - 5, w + 18, 7); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x - 9, y - 5, w + 18, 1.5);
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 4, y, w + 8, h); ctx.clip();
    ctx.fillStyle = 'rgba(12,8,20,0.35)'; ctx.fillRect(x, y, w, h);
    ctx.translate(0, -up);
    for (let i = 0; i < 4; i++) {                       // żelazna krata z kolcami
      const bx = x + 2 + i * 8.6, g = ctx.createLinearGradient(bx, 0, bx + 5, 0);
      g.addColorStop(0, '#a9a4b4'); g.addColorStop(0.5, '#6d6778'); g.addColorStop(1, '#3a3544');
      ctx.fillStyle = g; ctx.fillRect(bx, y - 4, 5, h - 6);
      ctx.beginPath(); ctx.moveTo(bx - 1, y + h - 10); ctx.lineTo(bx + 6, y + h - 10); ctx.lineTo(bx + 2.5, y + h); ctx.fill();
    }
    for (let q = 10; q < h - 14; q += 24) {
      ctx.fillStyle = '#4a4456'; ctx.fillRect(x - 1, y + q, w + 2, 6); ctx.fillStyle = '#c2bccb'; ctx.fillRect(x - 1, y + q, w + 2, 1.5);
    }
    ctx.restore();
    glow(ctx, x + w / 2, y + 2, 26, rgb, this.open ? (warn ? 0.9 : 0.6) : 0.25);
    ctx.fillStyle = this.open ? `rgb(${rgb})` : '#5a4a50'; drawPaw(ctx, x + w / 2, y - 10, 9);
    for (const b of this.btns) {                        // przycisk: kamienna płytka z łapką
      const s = b.down * 4, by = b.y + b.h - 8 + s, lit = this.open > 0;
      glow(ctx, b.x + b.w / 2, by, 26, rgb, (lit ? 0.7 : 0.35) + Math.sin(t * 3 + b.x) * 0.1);
      ctx.fillStyle = '#4c434e'; roundRect(ctx, b.x - 2, b.y + b.h - 4, b.w + 4, 6, 2); ctx.fill();
      ctx.fillStyle = lit ? `rgb(${rgb})` : '#b0a294'; roundRect(ctx, b.x + 1, by, b.w - 2, 8 - s, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(b.x + 4, by + 0.5, b.w - 8, 1.2);
      ctx.fillStyle = `rgba(${rgb},${0.65 + Math.sin(t * 3) * 0.2})`; drawPaw(ctx, b.x + b.w / 2, by - 13 + Math.sin(t * 2.4) * 2, 6);
    }
  }
}
function drawPaw(ctx, x, y, s) {
  const dot = (a, b, rx, ry) => { ctx.beginPath(); ctx.ellipse(x + a * s, y + b * s, rx * s, ry * s, 0, 0, Math.PI * 2); ctx.fill(); };
  dot(0, 0.35, 0.55, 0.45); dot(-0.68, -0.15, 0.2, 0.28); dot(-0.25, -0.55, 0.2, 0.3); dot(0.25, -0.55, 0.2, 0.3); dot(0.68, -0.15, 0.2, 0.28);
}
// Pole zamkniętej bramy zatrzymuje jak ściana.
function gateAt(level, tx, ty) {
  for (const g of level.gates) if (!g.open && tx === g.c && ty >= g.r && ty < g.r + GATE_H) return true;
  return false;
}

// Latająca książka: rusza, gdy kotek na niej stanie, a porzucona po chwili wraca na miejsce.
class FlyBook {
  constructor(d) {
    this.x0 = this.x = d.c * TILE; this.y0 = this.y = this.prevY = d.r * TILE; this.w = 2 * TILE; this.h = 12;
    this.mx = d.dc * TILE; this.my = d.dr * TILE; this.time = d.czas; this.dx = 0; this.hue = d.c % 3; this.reset();
  }
  reset() { this.q = 0; this.idle = 0; this.ridden = 0; }
  step() { if (!this.ridden && this.q === 0) Sfx.book(); this.ridden = 1; }
  update(dt) {
    if (this.ridden) { this.idle = 0; this.q = Math.min(1, this.q + dt / this.time); }
    else if ((this.idle += dt) > 0.8) this.q = Math.max(0, this.q - dt / this.time / 0.8);
    this.ridden = 0;
    const k = this.q * this.q * (3 - 2 * this.q), nx = this.x0 + this.mx * k;
    this.prevY = this.y; this.dx = nx - this.x; this.x = nx; this.y = this.y0 + this.my * k;
  }
  draw(ctx, t) {
    const { x, y, w } = this, cx = x + w / 2, fly = this.q > 0 && this.q < 1, flap = Math.sin(t * (fly ? 16 : 3)) * (fly ? 7 : 2.5);
    const [cover, dark] = [['#b8324a', '#6e1a30'], ['#2f6fb8', '#183c70'], ['#7a3fb0', '#452068']][this.hue];
    ctx.fillStyle = 'rgba(255,240,190,0.45)';                      // tor lotu
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.arc(this.x0 + w / 2 + this.mx * i / 8, this.y0 + 8 + this.my * i / 8, 1.3, 0, Math.PI * 2); ctx.fill(); }
    glow(ctx, cx, y + 8, 46, '255,225,150', 0.4);
    for (const s of [-1, 1]) {                                      // dwie okładki machają jak skrzydła, wierzch zostaje równy
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(cx, y + 9); ctx.lineTo(cx + s * w / 2, y + 7 + flap); ctx.lineTo(cx + s * w / 2, y + 12 + flap); ctx.lineTo(cx, y + 15); ctx.fill();
      ctx.fillStyle = cover; ctx.beginPath(); ctx.moveTo(cx, y + 6); ctx.lineTo(cx + s * (w / 2 + 2), y + 3 + flap); ctx.lineTo(cx + s * (w / 2 + 2), y + 8 + flap); ctx.lineTo(cx, y + 12); ctx.fill();
      ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.moveTo(cx, y + 3); ctx.quadraticCurveTo(cx + s * w / 4, y - 3, cx + s * (w / 2 - 2), y + 1);
      ctx.lineTo(cx + s * (w / 2 - 2), y + 4 + flap * 0.4); ctx.lineTo(cx, y + 9); ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,60,0.5)'; ctx.lineWidth = 0.8;
      for (const q of [2, 4.5]) { ctx.beginPath(); ctx.moveTo(cx + s * 5, y + q); ctx.lineTo(cx + s * (w / 2 - 7), y + q - 1.5); ctx.stroke(); }
    }
    ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, y + 2); ctx.lineTo(cx, y + 14); ctx.stroke();
    if (fly) for (let i = 0; i < 5; i++) { const p = (t * 1.4 + i / 5) % 1; ctx.fillStyle = `rgba(255,235,160,${1 - p})`; ctx.fillRect(cx - Math.sign(this.mx || 1) * p * 40 + hash(i) * 20 - 10, y + 14 + p * 16 + hash(i + 3) * 8, 2, 2); }
  }
}

// Podest na kole zębatym: krąży wokół osi (cx, cy), zawsze poziomo. Zależy tylko od `t`; koło rysuje podest nr 0.
class Cog {
  constructor(d, i, land) {
    this.cx = (d.c + 0.5) * TILE; this.cy = d.r * TILE; this.R = d.R * TILE; this.w = 56; this.h = 14;
    this.n = d.n; this.i = i; this.time = d.czas; this.land = land; this.t = 0;
    this.x0 = this.cx - this.R - this.w / 2; this.mx = this.R * 2; this.x = this.x0; this.y = this.prevY = this.cy; this.dx = 0;
    this.update(0); this.dx = 0; this.prevY = this.y;
  }
  step() {}
  update(dt) {
    this.t += dt;
    this.a = (this.t / this.time + this.i / this.n) * Math.PI * 2;
    const nx = this.cx + Math.cos(this.a) * this.R - this.w / 2;
    this.prevY = this.y; this.dx = nx - this.x; this.x = nx; this.y = this.cy + Math.sin(this.a) * this.R;
  }
  draw(ctx, t) {
    if (this.i === 0) this.drawWheel(ctx);
    drawSlab(ctx, this.x, this.y, this.w, this.h, this.land, this.i * 7 + this.cx);
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(this.x + this.w / 2, this.y + 7, 3, 0, Math.PI * 2); ctx.fill();
  }
  drawWheel(ctx) {
    const { cx, cy, R, n } = this, r = R - 16, teeth = Math.round(R / 5);
    ctx.save(); ctx.translate(cx, cy + 7); ctx.rotate(this.a);
    const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r + 8);
    g.addColorStop(0, '#f0b868'); g.addColorStop(0.7, '#b06a30'); g.addColorStop(1, '#6a3a20');
    ctx.fillStyle = g; ctx.beginPath();
    for (let k = 0; k < teeth; k++) for (const [o, q] of [[0, r], [0.18, r + 8], [0.5, r + 8], [0.68, r]]) { const a = (k + o) / teeth * Math.PI * 2; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    ctx.closePath(); ctx.arc(0, 0, r - 13, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(255,225,160,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r - 12, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < n; k++) {                      // ramiona prowadzą do podestów
      ctx.save(); ctx.rotate(k / n * Math.PI * 2);
      ctx.fillStyle = '#7e4826'; ctx.fillRect(6, -4.5, R - 6, 9); ctx.fillStyle = '#d8964e'; ctx.fillRect(6, -4.5, R - 6, 2.5); ctx.restore();
    }
    ctx.fillStyle = '#c98644'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c3420'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- CHMURY: miękkie chmurki, tęcze z dzwoneczkami, balony
// Miękka chmurka: kotek powoli się w niej zapada, w końcu chmurka się rozwiewa i po chwili wraca.
const PUFF_SINK = 20, PUFF_RISE = 34, PUFF_DEEP = 36, PUFF_BACK = 1.6;
class Puff {
  constructor(d) {
    this.x = d.c * TILE; this.w = d.w * TILE; this.h = 18; this.y0 = d.r * TILE; this.dx = 0; this.seed = d.c; this.wt = hash(d.c) * 6;
    this.reset();
  }
  reset() { this.deep = 0; this.ridden = 0; this.gone = 0; this.y = this.prevY = this.y0; }
  step() { if (!this.ridden && this.deep < 1) Sfx.puff(); this.ridden = 0.06; }
  update(dt) {
    this.wt += dt; this.prevY = this.y;
    if (this.gone) { if ((this.gone = Math.max(0, this.gone - dt)) === 0) this.reset(); return; }
    this.deep = this.ridden > 0 ? this.deep + PUFF_SINK * dt : Math.max(0, this.deep - PUFF_RISE * dt);
    this.ridden = Math.max(0, this.ridden - dt);
    if (this.deep >= PUFF_DEEP) { this.gone = PUFF_BACK; Sfx.poof(); }
    this.y = this.y0 + this.deep;
  }
  draw(ctx) {
    const { x, w, seed } = this, k = this.deep / PUFF_DEEP, n = Math.round(w / 20);
    const back = this.gone ? Math.max(0, 1 - this.gone / 0.4) * 0.6 : 1, blow = this.gone ? 1 - this.gone / PUFF_BACK : 0;
    const y = this.y + Math.sin(this.wt * 1.6) * (1 - k) * 1.2;
    ctx.save();
    ctx.globalAlpha = this.gone ? Math.max(back, 0.8 - blow * 2.4) : 1 - k * 0.45;
    if (this.gone && !back) ctx.translate(0, blow * 14);
    glow(ctx, x + w / 2, y + 10, w * 0.7, '255,225,255', 0.4);
    const blob = (dy, dr, col) => {                       // równy wierzch, pękaty spód
      ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const q = i / n, r = 11 + Math.sin(q * Math.PI) * 6 + hash(seed + i) * 3 + dr, bx = x + 9 + (w - 18) * q + (this.gone && !back ? (q - 0.5) * blow * 90 : 0);
        ctx.moveTo(bx + r, y + r + dy - 1); ctx.arc(bx, y + r + dy - 1, r, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    blob(5, 1, '#b9a6ea'); blob(1, 0, '#efe4ff'); blob(-1, -3, '#ffffff');
    if (!this.gone) {                                     // śpiąca buźka: pod kotkiem otwiera zdziwione oczka
      const cx = x + w / 2, fy = y + 13;
      ctx.fillStyle = 'rgba(255,150,195,0.65)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 14, fy + 4, 4, 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = ctx.fillStyle = '#6b5aa8'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const s of [-1, 1]) { ctx.beginPath(); if (this.deep > 2) { ctx.arc(cx + s * 7, fy, 1.9, 0, Math.PI * 2); ctx.fill(); } else { ctx.arc(cx + s * 7, fy - 1, 3, 0.2, Math.PI - 0.2); ctx.stroke(); } }
      ctx.beginPath(); if (this.deep > 2) { ctx.ellipse(cx, fy + 5.5, 1.8, 2.4, 0, 0, Math.PI * 2); ctx.fill(); } else { ctx.arc(cx, fy + 3, 2.4, 0.3, Math.PI - 0.3); ctx.stroke(); }
    }
    ctx.restore();
  }
}

// Tęcza: most po łuku. Pojawia się po dotknięciu dzwoneczka na `czas` sekund, przed zniknięciem mruga.
const RAINBOW_WARN = 1.2, RAINBOW = ['#ff5a6e', '#ff9a3c', '#ffe14a', '#5fdc6a', '#4ac8ff', '#6a7cff', '#c06aff'];
class Rainbow {
  constructor(d) {
    this.x = d.c * TILE; this.w = d.w * TILE; this.y0 = d.r * TILE; this.up = d.up * TILE; this.rise = d.dr * TILE; this.h = 14;
    this.time = d.czas; this.dx = 0; this.on = 0; this.k = 0; this.touch = null;
    this.y = this.prevY = this.y0 - this.up - Math.max(0, -this.rise);
    this.bells = d.bells.map(b => ({ x: b.c * TILE + 3, y: b.r * TILE - 8, w: TILE - 6, h: TILE + 8, swing: 0 }));
  }
  get gone() { return this.on <= 0; }
  surf(cx) { const q = Math.max(0, Math.min(1, (cx - this.x) / this.w)); return this.y0 + this.rise * q - this.up * 4 * q * (1 - q); }   // wysokość łuku pod kotkiem
  reset() { this.on = 0; this.touch = null; }
  step() {}
  update(dt) {
    const before = Math.ceil(this.on * 3);
    if (this.on > 0) { this.on = Math.max(0, this.on - dt); if (this.on && this.on < RAINBOW_WARN && Math.ceil(this.on * 3) !== before) Sfx.tick(before); }
  }
  ring(cat, dt) {                                         // osobno od update(): potrzebuje kotka
    let hit = null;
    for (const b of this.bells) { if (overlap(cat, b)) hit = b; b.swing = Math.max(0, b.swing - dt); }
    if (hit) { if (this.touch !== hit) { hit.swing = 1.4; Sfx.bell(); } this.on = this.time; }
    this.touch = hit;
    this.k += ((this.on > 0 ? 1 : 0) - this.k) * Math.min(1, dt * 7);
  }
  arc(ctx, off, q1 = 1) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const x = this.x + this.w * i / 24 * q1; ctx.lineTo(x, this.surf(x) + off); }
  }
  draw(ctx, t) {
    ctx.save(); ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([3, 7]); this.arc(ctx, 2); ctx.stroke(); ctx.setLineDash([]);   // zarys: tu będzie most
    if (this.k > 0.02) {
      const warn = this.on > 0 && this.on < RAINBOW_WARN;
      ctx.globalAlpha = Math.min(1, this.k * 1.2) * (warn ? 0.6 + 0.4 * Math.cos(this.on * 24) : 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 24; this.arc(ctx, 9); ctx.stroke();
      RAINBOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 3; this.arc(ctx, 1.5 + i * 2.5); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4; this.arc(ctx, 0.4); ctx.stroke();
      for (let i = 0; i < 9; i++) {                       // iskierki płynące po łuku
        const p = (t * 0.3 + i / 9) % 1, x = this.x + this.w * p, a = Math.sin(p * Math.PI), y = this.surf(x) - 3 - hash(i) * 9;
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(x - 2.5 * a, y, 5 * a, 1); ctx.fillRect(x - 0.5, y - 2.5 * a, 1, 5 * a);
      }
      ctx.globalAlpha = 1;
    }
    for (const b of this.bells) {
      const cx = b.x + b.w / 2, by = b.y + 6, lit = this.on > 0, a = b.swing > 0 ? Math.sin(b.swing * 18) * 0.45 * b.swing : Math.sin(t * 1.7 + cx) * 0.05;
      glow(ctx, cx, by + 14, 30, '255,225,120', (lit ? 0.7 : 0.4) + Math.sin(t * 3 + cx) * 0.08);
      ctx.save(); ctx.translate(cx, by); ctx.rotate(a);
      ctx.strokeStyle = '#ff7ab8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(-5, 0, 5, 3, 0.5, 0, Math.PI * 2); ctx.ellipse(5, 0, 5, 3, -0.5, 0, Math.PI * 2); ctx.stroke();   // kokardka
      const g = ctx.createLinearGradient(-11, 0, 11, 0); g.addColorStop(0, '#fff3a8'); g.addColorStop(0.45, '#ffcf3a'); g.addColorStop(1, '#c9781a');
      ctx.fillStyle = '#a85a14'; ctx.beginPath(); ctx.arc(0, 25, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = g; ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-11, 23); ctx.quadraticCurveTo(-8, 18, -7, 11); ctx.quadraticCurveTo(-6, 3, 0, 3); ctx.quadraticCurveTo(6, 3, 7, 11); ctx.quadraticCurveTo(8, 18, 11, 23); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (b.swing > 0) { ctx.strokeStyle = `rgba(255,240,170,${b.swing / 1.4})`; ctx.lineWidth = 1.5; const r = (1.4 - b.swing) * 40 + 12; ctx.beginPath(); ctx.arc(cx, by + 14, r, -0.7, 0.7); ctx.moveTo(cx - r * 0.76, by + 14 + r * 0.64); ctx.arc(cx, by + 14, r, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke(); }
    }
    ctx.restore();
  }
}

// Balon z koszem: rusza z kotkiem jak książka, a u celu po chwili pęka i wraca na start.
const BALLOON_HOLD = 1, BALLOON_BACK = 1.8;
class Balloon extends FlyBook {
  constructor(d) { super(d); this.hue = d.c % 4; }
  reset() { super.reset(); this.hold = 0; this.gone = 0; this.popped = false; }
  step() { if (!this.ridden && this.q === 0) Sfx.balloon(); this.ridden = 1; }
  update(dt) {
    if (this.gone) {
      this.dx = 0;
      if ((this.gone = Math.max(0, this.gone - dt)) === 0) { this.reset(); this.x = this.x0; this.y = this.prevY = this.y0; }
      return;
    }
    const on = this.ridden;
    super.update(dt);
    this.hold = on && this.q >= 1 ? this.hold + dt : 0;
    if (this.hold >= BALLOON_HOLD) { this.gone = BALLOON_BACK; this.popped = true; Sfx.pop(); }   // popped: gra dorysuje strzępki
  }
  draw(ctx, t) {
    const { x, w } = this, cx = x + w / 2, sway = Math.sin(t * 1.5 + this.x0) * 2, warn = this.hold > 0 ? Math.sin(t * 60) * this.hold * 2 : 0;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';                        // tor lotu
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.arc(this.x0 + w / 2 + this.mx * i / 8, this.y0 + 8 + this.my * i / 8, 1.3, 0, Math.PI * 2); ctx.fill(); }
    if (this.gone) return;
    const [a, b] = [['#ff6a8e', '#fff1dc'], ['#4ab0ff', '#fff3c0'], ['#ffb03a', '#fff6e0'], ['#a878f0', '#ffe0f4']][this.hue];
    const y = this.y, r = 34 * (1 + this.hold * 0.12), by = y - 92, bx = cx + sway + warn;
    ctx.save();
    ctx.strokeStyle = 'rgba(90,55,40,0.8)'; ctx.lineWidth = 1.2;
    for (const [u, v] of [[-1, -0.55], [-0.35, -0.2], [0.35, 0.2], [1, 0.55]]) { ctx.beginPath(); ctx.moveTo(cx + u * (w / 2 - 3), y + 1); ctx.lineTo(bx + v * r * 0.8, by + r * 0.95); ctx.stroke(); }
    const shape = () => { ctx.beginPath(); ctx.moveTo(bx - 11, by + r * 1.15); ctx.bezierCurveTo(bx - r * 1.35, by + r * 0.35, bx - r * 1.15, by - r, bx, by - r); ctx.bezierCurveTo(bx + r * 1.15, by - r, bx + r * 1.35, by + r * 0.35, bx + 11, by + r * 1.15); ctx.closePath(); };
    shape(); ctx.save(); ctx.clip();
    ctx.fillStyle = b; ctx.fillRect(bx - 50, by - 50, 100, 110);
    ctx.fillStyle = a; for (const s of [-0.95, 0, 0.95]) { ctx.beginPath(); ctx.ellipse(bx + s * r * 0.95, by, r * (s ? 0.3 : 0.26), r * 1.35, 0, 0, Math.PI * 2); ctx.fill(); }
    const g = ctx.createRadialGradient(bx - r * 0.4, by - r * 0.45, 3, bx, by, r * 1.35); g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(60,20,70,0.45)');
    ctx.fillStyle = g; ctx.fillRect(bx - 50, by - 50, 100, 110); ctx.restore();
    ctx.strokeStyle = 'rgba(80,35,60,0.7)'; ctx.lineWidth = 1.3; shape(); ctx.stroke();
    const k = ctx.createLinearGradient(0, y, 0, y + 15); k.addColorStop(0, '#d89a56'); k.addColorStop(1, '#8a5228');           // kosz
    ctx.fillStyle = k; roundRect(ctx, x + 2, y + 1, w - 4, 14, 5);
    ctx.strokeStyle = 'rgba(80,42,18,0.6)'; ctx.lineWidth = 1; for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x + 2 + i * (w - 4) / 8, y + 3); ctx.lineTo(x + 2 + i * (w - 4) / 8, y + 14); ctx.stroke(); }
    ctx.fillStyle = '#f3c482'; roundRect(ctx, x, y - 1, w, 4, 2);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- WIATR – słup powietrza unoszący kotka

// ---------------------------------------------------------------- KRAINA ZACHODZĄCEGO SŁOŃCA

// Huśtawka na linach: wahadło zawieszone na małym księżycu. Zależy tylko od czasu świata.
class Swing {
  constructor(d) {
    this.px = (d.c + 0.5) * TILE; this.py = d.r * TILE; this.len = d.len * TILE; this.amp = d.amp; this.time = d.czas; this.faza = (d.faza || 0) * d.czas;
    this.w = 76; this.h = 12; this.t = 0; this.quiet = 0;
    const reach = Math.sin(d.amp) * this.len;
    this.x0 = this.px - reach - this.w / 2; this.mx = reach * 2;
    this.x = this.px; this.y = 0; this.update(0); this.dx = 0; this.prevY = this.y;
  }
  step() { if (this.quiet <= 0) Sfx.swing(); this.quiet = 0.25; }
  update(dt) {
    this.t += dt; this.quiet = Math.max(0, this.quiet - dt);
    this.a = Math.sin((this.t + this.faza) / this.time * Math.PI * 2) * this.amp;
    const nx = this.px + Math.sin(this.a) * this.len - this.w / 2;
    this.prevY = this.y; this.dx = nx - this.x; this.x = nx; this.y = this.py + Math.cos(this.a) * this.len;
  }
  draw(ctx, t) {
    const { px, py, x, y, w } = this, cx = x + w / 2;
    glow(ctx, px, py - 6, 34, '255,232,150', 0.5 + Math.sin(t * 2 + px) * 0.08);
    ctx.fillStyle = 'rgba(255,240,200,0.4)';                      // łuk, po którym się buja
    for (let i = -4; i <= 4; i++) { const a = this.amp * i / 4; ctx.beginPath(); ctx.arc(px + Math.sin(a) * this.len, py + Math.cos(a) * this.len + 16, 1.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {                                     // liny z pnączem i listkami
      const x1 = px + s * 9, y1 = py - 2, x2 = cx + s * (w / 2 - 7), y2 = y + 3;
      ctx.strokeStyle = '#5a3524'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = '#e0a868'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      for (let i = 1; i < 6; i++) {
        const q = i / 6, lx = x1 + (x2 - x1) * q, ly = y1 + (y2 - y1) * q, r = (i % 2 ? 1 : -1);
        ctx.fillStyle = i % 2 ? '#ff7ac0' : '#7fd08a'; ctx.beginPath(); ctx.ellipse(lx + r * 4, ly, 4.4, 2.2, r * 0.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.save(); ctx.translate(px, py - 8); ctx.rotate(-0.5 + Math.sin(t * 1.3 + px) * 0.05);     // księżyc trzymający liny
    ctx.fillStyle = '#ffe9a0'; ctx.strokeStyle = '#c98a2c'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI * 0.15, Math.PI * 1.35, false); ctx.quadraticCurveTo(-1, -1, 12.5, 6.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(cx, y); ctx.rotate(-this.a * 0.12);  // deska prawie pozioma, żeby łapki stały równo
    const g = ctx.createLinearGradient(0, 0, 0, 12); g.addColorStop(0, '#f0b878'); g.addColorStop(0.4, '#b8743c'); g.addColorStop(1, '#6e3e22');
    ctx.fillStyle = g; roundRect(ctx, -w / 2, 0, w, 11, 4);
    ctx.fillStyle = 'rgba(255,240,205,0.85)'; ctx.fillRect(-w / 2 + 3, 0, w - 6, 1.6);
    ctx.strokeStyle = 'rgba(80,42,20,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w / 2 + 14, 5); ctx.lineTo(-6, 6); ctx.moveTo(6, 7); ctx.lineTo(w / 2 - 12, 6); ctx.stroke();
    ctx.restore();
  }
}

// Spadająca gwiazda: błysk w miejscu lądowania, upadek (rani), potem przez chwilę świecący stopień.
const STAR_WARN = 0.9, STAR_FALL = 0.36, STAR_REST = 0.45, STAR_DX = 170, STAR_DY = 340;
class FallStar {
  constructor(d) {
    this.w = 58; this.h = 14; this.x0 = this.x = (d.c + 1) * TILE - this.w / 2; this.y = this.prevY = d.r * TILE; this.mx = 0; this.dx = 0;
    this.time = d.czas; this.faza = (d.faza || 0) * d.czas; this.t = 0; this.landed = false; this.squash = 0; this.update(0); this.landed = false;
  }
  step() { if (this.squash <= 0) this.squash = 0.3; }
  update(dt) {
    this.t += dt; this.squash = Math.max(0, this.squash - dt);
    const was = this.falling;
    this.p = (this.t + this.faza) % this.time;
    this.falling = this.p >= STAR_WARN && this.p < STAR_WARN + STAR_FALL;
    this.gone = this.p < STAR_WARN + STAR_FALL || this.p > this.time - STAR_REST ? 1 : 0;
    if (was && !this.falling && !this.gone) this.landed = true;    // gra dorysuje iskry i dźwięk
  }
  get at() { const q = Math.min(1, Math.max(0, (this.p - STAR_WARN) / STAR_FALL)); return { x: this.x0 + this.w / 2 + STAR_DX * (1 - q), y: this.y + 10 - STAR_DY * (1 - q), q }; }
  get hit() { const a = this.at; return { x: a.x - 11, y: a.y - 11, w: 22, h: 22 }; }
  draw(ctx, t) {
    const cx = this.x0 + this.w / 2, { y, w } = this;
    ctx.save();
    if (this.p < STAR_WARN) {                                      // ostrzeżenie: smuga toru i pulsujące kółko
      const k = this.p / STAR_WARN, a = 0.35 + 0.5 * k;
      const g = ctx.createLinearGradient(cx, y, cx + STAR_DX, y - STAR_DY); g.addColorStop(0, `rgba(255,240,150,${0.5 * k})`); g.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.setLineDash([5, 7]); ctx.lineDashOffset = t * 60; ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + STAR_DX, y - STAR_DY); ctx.stroke(); ctx.setLineDash([]);
      glow(ctx, cx, y + 6, 40, '255,230,120', 0.6 * a);
      ctx.strokeStyle = `rgba(255,246,190,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, y + 6, w / 2 * (1.35 - 0.35 * k), 8 * (1.35 - 0.35 * k), 0, 0, Math.PI * 2); ctx.stroke();
      const s = 3 + 6 * k; ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - s, y + 6); ctx.lineTo(cx + s, y + 6); ctx.moveTo(cx, y + 6 - s); ctx.lineTo(cx, y + 6 + s); ctx.stroke();
    } else if (this.falling) {
      const a = this.at, g = ctx.createLinearGradient(a.x, a.y, a.x + 90, a.y - 180); g.addColorStop(0, 'rgba(255,245,170,0.95)'); g.addColorStop(0.4, 'rgba(255,170,220,0.5)'); g.addColorStop(1, 'rgba(150,150,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a.x - 10, a.y - 5); ctx.lineTo(a.x + 90, a.y - 180); ctx.lineTo(a.x + 10, a.y + 5); ctx.fill();
      glow(ctx, a.x, a.y, 44, '255,240,160', 0.9); this.star(ctx, a.x, a.y, 17, t * 14, 1);
    } else {
      const left = this.time - STAR_REST - this.p, out = this.gone ? Math.max(0, 1 - (this.p - this.time + STAR_REST) / 0.3) : 1;
      ctx.globalAlpha = out * (left < 0.7 && left > 0 ? 0.6 + 0.4 * Math.cos(left * 30) : 1);
      const d = Math.sin(Math.min(1, this.squash / 0.3) * Math.PI) * 2;
      glow(ctx, cx, y + 10, 58, '255,232,130', 0.55 + Math.sin(t * 4 + cx) * 0.08);
      this.star(ctx, cx, y + 15 + d, 25, 0, 1);
      const g = ctx.createLinearGradient(0, y, 0, y + 9); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.5, '#ffe58a'); g.addColorStop(1, '#f2b23a');
      ctx.fillStyle = g; roundRect(ctx, cx - w / 2, y + d, w, 8, 4);
      ctx.fillStyle = '#6a3a1c'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 6, y + 15 + d, 1.9, 0, Math.PI * 2); ctx.fill(); }      // buźka
      ctx.strokeStyle = '#6a3a1c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, y + 17 + d, 3.4, 0.25, Math.PI - 0.25); ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,150,0.55)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 11, y + 18.5 + d, 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
  star(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.55 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
    const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.3, 1, x, y, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.55, '#ffd84a'); g.addColorStop(1, '#f59a2a');
    ctx.fillStyle = g; ctx.fill(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#d9801e'; ctx.lineWidth = 1.4; ctx.stroke();
  }
}

function drawSunSign(ctx, x, y, r) {
  ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * 0.72 : r * 1.25; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill();
}
function drawMoonSign(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0.35, Math.PI * 1.62); ctx.quadraticCurveTo(x - r * 0.35, y + r * 0.1, x + r * 0.94, y + r * 0.34); ctx.closePath(); ctx.fill(); }

// Platforma dnia albo nocy: istnieje tylko, gdy w poziomie jest odpowiednia pora (level.night).
class DuskSlab {
  constructor(d, level) { this.level = level; this.noc = !!d.noc; this.x0 = this.x = d.c * TILE; this.y = this.prevY = d.r * TILE; this.w = d.w * TILE; this.h = 14; this.dx = 0; this.k = this.gone ? 0 : 1; }
  get gone() { return this.level.night !== this.noc; }
  step() {}
  update() {}
  draw(ctx, t) {
    const { x, y, w, h, noc } = this, cx = x + w / 2, rgb = noc ? '170,200,255' : '255,205,90', sign = noc ? drawMoonSign : drawSunSign;
    this.k += ((this.gone ? 0 : 1) - this.k) * 0.18;
    ctx.save();
    if (this.k < 0.97) {                                           // zarys: tu pojawi się platforma
      ctx.globalAlpha = 0.75 * (1 - this.k);
      ctx.fillStyle = 'rgba(20,14,50,0.35)'; roundRect(ctx, x, y, w, h, 6);
      ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 1.6; ctx.setLineDash([6, 5]); ctx.strokeRect(x + 2, y + 1, w - 4, h - 2); ctx.setLineDash([]);
      ctx.fillStyle = `rgb(${rgb})`; sign(ctx, cx, y + h / 2, 5);
    }
    if (this.k > 0.03) {
      ctx.globalAlpha = this.k;
      glow(ctx, cx, y + 8, w * 0.75, rgb, 0.45 + Math.sin(t * 2.4 + x) * 0.07);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      if (noc) { g.addColorStop(0, '#f2f6ff'); g.addColorStop(0.4, '#9db4f0'); g.addColorStop(1, '#4a58b0'); } else { g.addColorStop(0, '#fff6cc'); g.addColorStop(0.4, '#ffc23e'); g.addColorStop(1, '#d0641e'); }
      ctx.fillStyle = g; roundRect(ctx, x, y, w, h, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x + 5, y + 1, w - 10, 1.6);
      ctx.fillStyle = noc ? '#5a6ac8' : '#e88a24'; ctx.beginPath(); ctx.arc(cx, y + h - 1, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = noc ? '#dfe8ff' : '#fff0b8'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = noc ? '#f4f8ff' : '#fff3b0'; sign(ctx, cx, y + h - 1, 6);
    }
    ctx.restore();
  }
}

// Magiczna kula: dotknięcie zamienia dzień w noc i z powrotem. Działa raz na skok (uzbraja się, gdy kotek stanie na łapkach).
class DuskOrb {
  constructor(d) { this.x = d.c * TILE + 1; this.y = d.r * TILE + 1; this.w = this.h = TILE - 2; this.armed = true; this.spin = 0; this.a = 0; }
  touch(cat, level, dt) {
    const on = overlap(cat, this);
    this.spin = Math.max(0, this.spin - dt);
    if (on && this.armed) { this.armed = false; this.spin = 0.7; level.night = !level.night; return true; }
    if (!on && cat.onGround) this.armed = true;
    return false;
  }
  draw(ctx, t, night) {
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2 + Math.sin(t * 2 + this.x) * 2.5, r = 15, target = night ? Math.PI : 0;
    this.a += (target - this.a) * 0.15;
    glow(ctx, cx, cy, 52, night ? '170,200,255' : '255,210,100', 0.65 + this.spin * 0.5 + Math.sin(t * 3) * 0.06);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(this.a);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.save(); ctx.clip();
    ctx.fillStyle = '#ffb52e'; ctx.fillRect(-r, -r, r * 2, r); ctx.fillStyle = '#33409a'; ctx.fillRect(-r, 0, r * 2, r);
    ctx.fillStyle = '#fff3b0'; drawSunSign(ctx, 0, -7, 4.2); ctx.fillStyle = '#eef3ff'; drawMoonSign(ctx, 0, 7.5, 4.6);
    ctx.restore(); ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(cx - 5, cy - 8, 4.5, 2.4, -0.6, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 4; i++) { const a = t * 1.4 + i * Math.PI / 2; ctx.fillStyle = i % 2 ? '#ffe28a' : '#bcd0ff'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 22, cy + Math.sin(a) * 8, 1.8, 0, Math.PI * 2); ctx.fill(); }
    if (this.spin > 0) { ctx.strokeStyle = `rgba(255,250,220,${this.spin})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, 18 + (0.7 - this.spin) * 130, 0, Math.PI * 2); ctx.stroke(); }
  }
}

const WIND_LIFT = 200;
class Wind {
  constructor(d) {
    this.x = d.c * TILE; this.y = d.r * TILE; this.w = d.w * TILE; this.h = d.h * TILE;
  }
  holds(c) { const cy = c.y + c.h / 2; return c.cx > this.x && c.cx < this.x + this.w && cy > this.y && cy < this.y + this.h; }
  draw(ctx, t) {
    const g = ctx.createLinearGradient(this.x, 0, this.x + this.w, 0);   // miękkie brzegi słupa
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    for (let i = 0; i < 8; i++) { ctx.globalAlpha = (i + 0.5) / 8; ctx.fillRect(this.x, this.y + i * 8, this.w, 8); }   // zanika u góry
    ctx.globalAlpha = 1;
    ctx.fillRect(this.x, this.y + 64, this.w, this.h - 64);
    const n = Math.round(this.w / 7);
    ctx.lineCap = 'round'; ctx.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      const p = (t * (0.45 + hash(i) * 0.3) + hash(i + 7)) % 1;
      const y = this.y + this.h * (1 - p), x = this.x + 4 + (i + 0.5) / n * (this.w - 8) + Math.sin(p * 12 + i) * 4;
      ctx.strokeStyle = `rgba(255,255,255,${Math.sin(p * Math.PI) * 0.85})`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y + 9, x, y + 20); ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- ZŁOTA RYBKA (Z) – sekret krainy

const GOLD = '#ffc21a';
class GoldFish {
  constructor(o, n, found) {
    this.n = n; this.found = found;             // found: znaleziona już wcześniej (rysowana jako cień)
    this.x = o.x + 2; this.y = o.y + 4; this.w = 28; this.h = 26;
    this.taken = false;
  }
  draw(ctx, t) {
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2 + Math.sin(t * 2.2 + this.n) * 3;
    if (!this.found) {
      glow(ctx, cx, cy, 34, '255,205,70', 0.5 + Math.sin(t * 4) * 0.12);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.5);
      ctx.fillStyle = 'rgba(255,235,150,0.28)';
      for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-3.5, -25); ctx.lineTo(3.5, -25); ctx.fill(); }
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = this.found ? 0.45 : 1;
    ctx.translate(cx, cy);
    drawGoldIcon(ctx, 27);
    ctx.restore();
  }
}
// Złota rybka wyśrodkowana w (0,0); w = szerokość w px gry.
function drawGoldIcon(ctx, w, on = true) {
  const img = on ? tinted('treat_fish', GOLD) : tinted('treat_fish', '#6b6b80');
  if (!on) ctx.globalAlpha *= 0.4;
  if (img) { const h = w * img.height / img.width; ctx.imageSmoothingEnabled = true; ctx.drawImage(img, -w / 2, -h / 2, w, h); }
  else { ctx.fillStyle = on ? GOLD : '#777'; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.4, w * 0.25, 0, 0, Math.PI * 2); ctx.fill(); }
  if (!on) ctx.globalAlpha /= 0.4;
}

// ---------------------------------------------------------------- ZŁOTA KUWETA (G) – meta Wielkiej Ucieczki

class GoldLitter extends Litter {
  get backImg() { return tinted('litter', GOLD); }
  get frontImg() { return tinted('litter_front', GOLD); }
  draw(ctx, t, active, S) {
    const cx = this.x + this.w / 2, cy = this.y;
    glow(ctx, cx, cy, 110, '255,215,90', 0.55 + Math.sin(t * 3) * 0.1);
    ctx.save();
    ctx.beginPath(); ctx.rect(cx - 130, cy - 130, 260, 130 + this.h); ctx.clip();   // promienie tylko nad ziemią
    ctx.translate(cx, cy); ctx.rotate(t * 0.25);
    ctx.fillStyle = 'rgba(255,240,170,0.16)';
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, -115); ctx.lineTo(10, -115); ctx.fill(); }
    ctx.restore();
    super.draw(ctx, t, false, S);
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.6 + i / 6) % 1;
      ctx.fillStyle = `rgba(255,245,190,${1 - p})`;
      ctx.fillRect(cx - 30 + i * 12, cy + 4 - p * 46, 2.5, 2.5);
    }
  }
}

// Korona za komplet złotych rybek – rysowana nad oczami (pozycje z js/oczy_kotow.js).
function drawCrown(ctx, id, frame, size) {
  const eyes = typeof CAT_EYES !== 'undefined' && CAT_EYES[id] && CAT_EYES[id].frames[frame];
  if (!eyes || !eyes.length) return;
  const ex = eyes.reduce((s, e) => s + e[0], 0) / eyes.length - (eyes.length > 1 ? 0.03 : 0.09);
  const ey = Math.min(...eyes.map(e => e[1])) - 0.15;
  ctx.save();
  ctx.translate(-size / 2 + ex * size, -size + ey * size);
  ctx.rotate(-0.08);
  const u = size * 0.012;
  ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = Math.max(0.6, u);
  ctx.beginPath();
  ctx.moveTo(-9 * u, 4 * u); ctx.lineTo(-10 * u, -6 * u); ctx.lineTo(-5 * u, -1 * u); ctx.lineTo(0, -9 * u);
  ctx.lineTo(5 * u, -1 * u); ctx.lineTo(10 * u, -6 * u); ctx.lineTo(9 * u, 4 * u); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff5f8f'; ctx.beginPath(); ctx.arc(0, 0, 1.8 * u, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
