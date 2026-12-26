// Elementy krain: sprężynki, kruszące się kamienie, ruchome platformy, wiatr, złote rybki, Złota Kuweta.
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

// ---------------------------------------------------------------- PLATFORMY

const STONE = [
  ['#7d5f3e', '#4b3724', '#8fce5a'], ['#6257b8', '#352c74', '#8ff3ff'], ['#9a8c86', '#5e524e', '#a9c65a'],
  ['#ffffff', '#c3b8ec', '#ffd9f4'], ['#2d2a6e', '#15123c', '#6fd8ff'],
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

// ---------------------------------------------------------------- WIATR – słup powietrza unoszący kotka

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
