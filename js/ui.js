// Ekrany i nakładki: wczytywanie, wstęp, mapa krain, wynik, odznaki, opcje, zakończenie, podpowiedzi.

function clock(s) {
  const v = Math.floor(s);
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
}

// Tekst łamany do szerokości maxW, wyśrodkowany; y = środek pierwszego wiersza. Zwraca liczbę wierszy.
function wrapped(ctx, str, x, y, size, maxW, color = '#fff', lineH = size * 1.45) {
  ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const lines = [''];
  for (const w of str.split(' ')) {
    const cur = lines[lines.length - 1];
    if (cur && ctx.measureText(cur + ' ' + w).width > maxW) lines.push(w);
    else lines[lines.length - 1] = cur ? cur + ' ' + w : w;
  }
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color));
  return lines.length;
}

function star(ctx, x, y, r, on) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, r * 0.16);
  ctx.strokeStyle = on ? '#8a5a00' : 'rgba(255,255,255,0.35)';
  ctx.fillStyle = on ? '#ffd23a' : 'rgba(15,10,30,0.6)';
  ctx.fill(); ctx.stroke();
}

function dim(ctx, a) { ctx.fillStyle = `rgba(10,8,24,${a})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
function hintLine(ctx, t, str, y = 342) { if (Math.sin(t * 4) > -0.3) text(ctx, str, VIEW_W / 2, y, 13, '#ffe36b'); }

// ---------------------------------------------------------------- NAKŁADKI

function drawLoading(ctx, k) {
  ctx.fillStyle = '#0d0b16'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Kotek ostrzy pazurki…', VIEW_W / 2, 160, 20, '#ffe9a8');
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; roundRect(ctx, VIEW_W / 2 - 110, 188, 220, 10, 5);
  ctx.fillStyle = '#ffe36b'; roundRect(ctx, VIEW_W / 2 - 110, 188, Math.max(10, 220 * k), 10, 5);
}

// Przejście między ekranami: koło odsłaniające obraz (w grze – wokół kota).
function drawIris(ctx, k) {
  if (k >= 1) return;
  let x = VIEW_W / 2, y = VIEW_H / 2;
  if (G.state === 'play' && G.cat) { x = G.cat.cx - G.cam.x; y = G.cat.y - G.cam.y; }
  const r = k * k * 760;
  ctx.fillStyle = '#0d0b16';
  ctx.beginPath(); ctx.rect(0, 0, VIEW_W, VIEW_H); ctx.arc(x, y, r, 0, Math.PI * 2, true); ctx.fill();
}

function drawVignette(ctx, sick) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 190, VIEW_W / 2, VIEW_H / 2, 400);
  const pulse = 0.45 + Math.sin(G.t * 7) * 0.1;
  g.addColorStop(0, 'rgba(8,4,24,0)');
  g.addColorStop(1, sick ? `rgba(90,150,20,${pulse})` : 'rgba(8,4,24,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawToasts(ctx, g) {
  const o = g.toasts[0];
  if (!o) return;
  const k = Math.min(1, o.t * 4, (3.4 - o.t) * 4), e = 1 - Math.pow(1 - Math.max(0, k), 3);
  const w = 214, x = VIEW_W - 8 - w * e, y = 8;
  panel(ctx, x, y, w, 44, 'rgba(40,25,70,0.93)');
  ctx.fillStyle = '#ffe36b'; ctx.fillRect(x, y + 8, 3, 28);
  text(ctx, o.a.icon, x + 25, y + 23, 22, '#fff', 'center', null);
  text(ctx, 'Nowa odznaka', x + 47, y + 14, 10, '#cfc8ee', 'left', null);
  text(ctx, o.a.name, x + 47, y + 30, 14, '#ffe36b', 'left', null);
}

// Podpowiedzi samouczka (pole hints w levels.js) – obowiązuje ostatnia, której kolumnę kot minął.
function drawHint(ctx, g) {
  if (g.diarrhea > 0 || g.poofT > 0) return;
  const col = g.cat.cx / TILE;
  let h = null;
  for (const q of LEVELS[g.levelIndex].hints || []) if (col >= q.c) h = q;
  if (!h || !h.t) return;
  const touch = document.body.classList.contains && document.body.classList.contains('touch');
  let str = h.t;
  if (str === '{umiejetnosc}') str = touch && g.cat.def.hintTouch || g.cat.def.hint;
  if (touch) str = str.replace('← →  bieg     Spacja  skok', 'Strzałki  bieg     ▲  skok');
  ctx.font = 'bold 13px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(str).width + 34;
  panel(ctx, VIEW_W / 2 - w / 2, 64, w, 26, 'rgba(15,10,30,0.72)');
  text(ctx, str, VIEW_W / 2, 77, 13, '#fff6d0', 'center', null);
}

// ---------------------------------------------------------------- UCIECZKA

function drawChaseCloud(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 90, 0);
  g.addColorStop(0, 'rgba(110,170,30,0.9)'); g.addColorStop(1, 'rgba(130,200,40,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 90, VIEW_H);
  for (let i = 0; i < 16; i++) {
    const y = (i * 25 + Math.sin(t * 1.7 + i) * 10), r = 24 + hash(i) * 16 + Math.sin(t * 3 + i * 2) * 3;
    const x = -6 + Math.sin(t * 2.3 + i * 1.3) * 9;
    ctx.fillStyle = i % 2 ? 'rgba(150,205,60,0.75)' : 'rgba(105,160,35,0.8)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // złośliwe oczka chmury
  for (const ey of [150, 172]) {
    ctx.fillStyle = '#f6ffcf'; ctx.beginPath(); ctx.ellipse(17, ey + Math.sin(t * 2) * 5, 6, 8, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26380a'; ctx.beginPath(); ctx.arc(20, ey + Math.sin(t * 2) * 5, 3, 0, Math.PI * 2); ctx.fill();
  }
  // smugi pędu
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const x = VIEW_W - ((t * (420 + hash(i) * 300) + hash(i + 5) * 900) % (VIEW_W + 160)), y = 30 + hash(i + 30) * 250;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60, y); ctx.stroke();
  }
}

// Lawina kryształów (Jaskinie): ściana koziołkujących odłamków, przed nią kurz i sypiące się okruchy.
function drawAvalanche(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 130, 0);
  g.addColorStop(0, 'rgba(28,18,60,0.97)'); g.addColorStop(0.4, 'rgba(70,60,130,0.75)'); g.addColorStop(1, 'rgba(120,130,200,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 130, VIEW_H);
  const PAL = [['#dffcff', '#58d8f0', '#1f7fae'], ['#ffe0fb', '#e07ae0', '#8636a4'], ['#e6e0ff', '#9a86f0', '#4c3aa8']];
  for (let i = 0; i < 30; i++) {
    const s = 14 + hash(i * 3) * 24, sp = 150 + hash(i) * 170;
    const y = (hash(i + 9) * 500 + t * sp) % (VIEW_H + 90) - 45;          // odłamki walą się w dół…
    const x = hash(i + 4) * 58 - 8 + Math.sin(t * 5 + i) * 5 + (y / VIEW_H) * 16;   // …i wysypują u podstawy
    const [a, b, c] = PAL[i % 3];
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * (1.5 + hash(i + 2) * 3) * (i % 2 ? 1 : -1) + i);
    const f = (p, col) => { ctx.fillStyle = col; ctx.beginPath(); p.forEach(([u, v], k) => (k ? ctx.lineTo(u * s, v * s) : ctx.moveTo(u * s, v * s))); ctx.closePath(); ctx.fill(); };
    f([[0, -1], [-0.42, -0.45], [-0.3, 0.7], [0, 0.5]], a); f([[0, -1], [0.42, -0.45], [0, 0.5]], b); f([[0.42, -0.45], [0.34, 0.6], [0, 0.95], [-0.3, 0.7], [0, 0.5]], c);
    ctx.restore();
  }
  for (let i = 0; i < 14; i++) {                                            // kłęby pyłu
    const p = (t * 0.9 + hash(i + 20)) % 1, y = VIEW_H * (0.35 + 0.65 * hash(i + 40)), x = 45 + p * 75;
    ctx.fillStyle = `rgba(200,205,240,${0.32 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(x, y, 9 + p * 20, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 16; i++) {                                            // okruchy sypiące się ze stropu
    const x = hash(i + 60) * VIEW_W, y = (t * (170 + hash(i) * 120) + hash(i + 70) * 500) % (VIEW_H + 40) - 20;
    ctx.fillStyle = PAL[i % 3][i % 2]; ctx.globalAlpha = 0.6; ctx.fillRect(x, y, 2.5, 5); ctx.globalAlpha = 1;
  }
}

// Widmowy smok (Ruiny): dragon.png = 4 klatki 768×512 (skrzydła w górze, w dole, ryk, zatkany nos).
// Leci tuż za kotkiem na jego wysokości; gdy kotek zwalnia, zostaje przy lewym brzegu i ryczy ogniem.
// Łapie dopiero lewy brzeg ekranu (jak każdy pościg), smok jest obrazem tego zagrożenia.
const DRAGON = { w: 768, h: 512, k: 0.42, nose: 704, mouth: 215, fireX: 672, fireY: 205 };
const DRAGON_ROAR = 1.2, DRAGON_FLAP = 0.86;

function updateDragon(g, dt) {
  const catX = g.cat.cx - g.scroll, catY = g.cat.y + g.cat.h / 2 - g.cam.y;
  if (!g.smok) g.smok = { x: -70, y: Math.max(110, Math.min(250, catY)), w: [1, 0, 0, 0], a: 0, flap: 0, roar: 0, next: 0.7, fuj: 0 };
  const s = g.smok, meta = g.litterT > 0 || g.state === 'grow' || g.state === 'result';
  if (meta && g.poofT <= 0) {                                 // Złota Kuweta: smok hamuje, zatyka nos i odsuwa się
    if (!s.fuj) { Sfx.sneeze(); s.roar = 0; }
    s.fuj += dt;
  }
  const nx = s.fuj ? Math.max(150, Math.min(250, catX - 90)) - Math.min(40, s.fuj * 14) : Math.max(62, Math.min(240, catX - 110));
  const ny = Math.max(105, Math.min(255, catY - (s.fuj ? 30 : 0)));
  s.x += (nx - s.x) * Math.min(1, dt * 2.6);
  s.y += (ny - s.y) * Math.min(1, dt * 2.2);
  const przed = s.flap % DRAGON_FLAP; s.flap += dt * (s.fuj ? 0.7 : 1);
  if (g.state === 'play' && !s.fuj && g.poofT <= 0) {
    if (s.flap % DRAGON_FLAP < przed) Sfx.flap();
    if (s.roar > 0) s.roar -= dt;
    else if ((s.next -= dt) <= 0) { s.roar = DRAGON_ROAR; s.next = catX < 200 ? 1.6 : 4.5; Sfx.roar(); shake(catX < 200 ? 3 : 1.8); }
  }
  const cel = s.fuj ? 3 : s.roar > 0 ? 2 : s.flap % DRAGON_FLAP < DRAGON_FLAP * 0.48 ? 0 : 1;
  for (let i = 0; i < 4; i++) s.w[i] = Math.max(0, Math.min(1, s.w[i] + (i === cel ? 1 : -1) * dt / 0.16));
  s.a = Math.min(1, s.a + dt * 2);
  s.gap = catX - s.x;
}

function drawDragon(ctx, t) {
  const s = G.smok, img = Assets.get('dragon');
  const edge = ctx.createLinearGradient(0, 0, 70, 0);          // żar przy lewym brzegu: tu łapie
  edge.addColorStop(0, 'rgba(40,120,255,0.75)'); edge.addColorStop(1, 'rgba(60,160,255,0)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, 70, VIEW_H);
  for (let i = 0; i < 16; i++) {                               // języki ognia liżące brzeg
    const y = (i + 0.5) * VIEW_H / 16 + Math.sin(t * 2 + i) * 6, len = 20 + hash(i) * 18 + Math.sin(t * (6 + hash(i + 3) * 4) + i * 2) * 8;
    for (const [q, col] of [[1, 'rgba(40,110,250,0.5)'], [0.55, 'rgba(130,215,255,0.55)']]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-2, y - 15 * q);
      ctx.quadraticCurveTo(len * q * 0.7, y - 10 * q, len * q, y - 20 * q);          // czubek zagięty w górę
      ctx.quadraticCurveTo(len * q * 0.8, y + 8 * q, -2, y + 15 * q); ctx.fill();
    }
  }
  if (!s) return;
  const D = DRAGON, k = D.k, px = n => Math.round(n * renderScale) / renderScale;
  const x0 = px(s.x - D.nose * k), y0 = s.y - D.mouth * k + Math.sin(t * Math.PI * 2 / DRAGON_FLAP) * 5;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  glow(ctx, s.x - 70, s.y, 150, '70,160,255', 0.3 * s.a);
  if (img) {
    // paski szer. 32 px obrazka: przód stoi, ogon i skrzydła falują jak płomień
    const n = 24, cw = D.w / n;
    for (let f = 0; f < 4; f++) {
      if (s.w[f] <= 0) continue;
      ctx.globalAlpha = s.a * Math.min(1, s.w[f] * 1.8);
      for (let i = 0; i < n; i++) {
        const a = px(x0 + i * cw * k), b = px(x0 + (i + 1) * cw * k);
        if (b <= 0) continue;
        const luz = Math.max(0, 1 - i / 15), wave = Math.sin(t * 6.5 + i * 0.42) * 9 * luz * luz;
        ctx.drawImage(img, f * D.w + i * cw, 0, cw, D.h, a, y0 + wave, b - a, D.h * k);
      }
    }
    ctx.globalAlpha = 1;
  } else { ctx.fillStyle = '#5aa8ff'; ctx.beginPath(); ctx.ellipse(s.x - 40, s.y, 46, 34, 0, 0, Math.PI * 2); ctx.fill(); }
  // ogień z paszczy – nigdy nie sięga kotka, bo sam nie rani
  const sila = s.roar > 0 ? Math.min(1, (DRAGON_ROAR - s.roar) / 0.2, s.roar / 0.25) : 0, len = Math.min(95, s.gap - 14) * sila;
  if (len > 12) {
    const fx = x0 + D.fireX * k, fy = y0 + D.fireY * k;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const p = (t * 2.4 + i / 26) % 1, r = 4 + p * 15, x = fx + p * len, y = fy + p * 8 + Math.sin(i * 2.4 + t * 9) * p * 11;
      ctx.fillStyle = `rgba(${p < 0.35 ? '170,235,255' : p < 0.7 ? '60,150,255' : '40,70,220'},${0.5 * (1 - p)})`;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  for (let i = 0; i < 14; i++) {                               // iskry za smokiem
    const p = (t * (0.5 + hash(i) * 0.5) + hash(i + 8)) % 1;
    ctx.fillStyle = `rgba(150,220,255,${0.7 * (1 - p) * s.a})`;
    ctx.fillRect(s.x - 30 - p * 170 - hash(i + 2) * 40, s.y - 60 + hash(i + 5) * 130 - p * 25, 2.5, 2.5);
  }
  ctx.restore();
  if (s.fuj > 0.5 && G.state !== 'result') text(ctx, 'Fuuuj!', s.x - 30, s.y - 92 - Math.sin(t * 3) * 3, 16, '#bfe6ff');
}

// Śnieżyca (Chmury): biała, wirująca ściana śniegu. Przy Złotej Kuwecie cichnie i odsuwa się.
let snowPuffImg = null;
function snowPuff() {                                         // jeden miękki obłoczek, rysowany raz i powielany
  if (snowPuffImg) return snowPuffImg;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), g = c.createRadialGradient(56, 50, 6, 64, 64, 63);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.55, 'rgba(236,244,255,0.7)'); g.addColorStop(0.85, 'rgba(180,205,250,0.28)'); g.addColorStop(1, 'rgba(180,205,250,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return (snowPuffImg = cv);
}
function drawBlizzard(ctx, t) {
  const a = G.litterT > 0 ? Math.min(1, G.litterT / 2) : G.state === 'grow' || G.state === 'result' ? 0 : 1;
  if (a <= 0) return;
  ctx.save(); ctx.translate((a - 1) * 150, 0);
  const g = ctx.createLinearGradient(0, 0, 135, 0);
  g.addColorStop(0, 'rgba(240,248,255,0.97)'); g.addColorStop(0.35, 'rgba(205,225,255,0.75)'); g.addColorStop(1, 'rgba(170,200,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 135, VIEW_H);
  const puff = snowPuff();
  for (let i = 0; i < 34; i++) {                              // miękkie, toczące się kłęby śniegu na czole zamieci
    const p = (t * (0.25 + hash(i + 2) * 0.3) + hash(i * 3)) % 1, r = 34 + hash(i) * 34;
    const y = (hash(i + 13) + p * 0.35) % 1 * (VIEW_H + 80) - 40, x = -4 + hash(i + 7) * 46 + Math.sin(t * 2.6 + i * 1.7) * 9;
    ctx.globalAlpha = 0.35 + 0.6 * Math.sin(p * Math.PI); ctx.drawImage(puff, x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {                              // smugi wichury
    const p = (t * (0.9 + hash(i) * 0.6) + hash(i + 11)) % 1, l = 40 + hash(i + 1) * 60, x = p * 230 - 20, y = hash(i + 4) * VIEW_H + Math.sin(t * 1.3 + i * 2) * 10;
    ctx.strokeStyle = `rgba(255,255,255,${Math.sin(p * Math.PI) * 0.6})`; ctx.lineWidth = 1 + hash(i + 6) * 1.6;
    ctx.beginPath(); ctx.moveTo(x - l, y + 4); ctx.quadraticCurveTo(x - l / 2, y - 7, x, y); ctx.stroke();
  }
  for (let i = 0; i < 46; i++) {                              // śnieżki porwane do przodu
    const p = (t * (0.7 + hash(i) * 0.9) + hash(i + 20)) % 1, x = p * 170, y = hash(i + 40) * VIEW_H + Math.sin(p * 9 + i) * 16;
    ctx.fillStyle = `rgba(255,255,255,${1 - p})`; ctx.beginPath(); ctx.arc(x, y, 1.4 + hash(i + 9) * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// Padający śnieg w całym poziomie (pole `snieg`): trzy głębie, wiatr wieje w stronę biegu.
function drawSnow(ctx, t, camX) {
  for (let z = 0; z < 3; z++) {
    const sp = 1 + z * 0.6, w = VIEW_W + 40;
    ctx.fillStyle = `rgba(255,255,255,${0.45 + z * 0.2})`; ctx.beginPath();
    for (let i = z; i < 120; i += 3) {
      const x = (((hash(i) * w + t * (46 + hash(i + 2) * 40) * sp - camX * (0.35 + z * 0.3) + Math.sin(t * 1.4 + i) * 10) % w) + w) % w - 20, y = (hash(i + 90) * 400 + t * (52 + hash(i + 5) * 46) * sp) % (VIEW_H + 20) - 10, r = 0.9 + z * 0.7 + hash(i + 7) * 0.8;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}
// Daleka błyskawica w tle: rzadka i miękka (co ok. 9 s, bez ostrego migania).
const FLASH_EVERY = 9;
function drawLightning(ctx, t) {
  const p = t % FLASH_EVERY, n = Math.floor(t / FLASH_EVERY);
  if (p > 0.9) return;
  const a = Math.min(1, p / 0.12) * (1 - p / 0.9), x0 = 120 + hash(n) * 420;
  glow(ctx, x0, 40, 260, '190,205,255', 0.45 * a);
  ctx.strokeStyle = `rgba(235,240,255,${a})`; ctx.lineWidth = 2; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x0, -5);
  for (let i = 1; i < 8; i++) ctx.lineTo(x0 + (hash(n * 9 + i) - 0.5) * 46, i * 22);
  ctx.stroke();
}
// Noc w poziomie z przełącznikiem: tło ciemnieje i wychodzą gwiazdy (k = 0 dzień, 1 noc).
function drawNight(ctx, k, t, camX) {
  if (k < 0.02) return;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, `rgba(10,14,72,${0.82 * k})`); g.addColorStop(1, `rgba(38,34,120,${0.6 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 60; i++) {
    const x = (((hash(i) * 700 - camX * 0.12) % 700) + 700) % 700 - 30, y = hash(i + 50) * 210, r = 0.7 + hash(i + 9) * 1.2;
    ctx.fillStyle = `rgba(255,252,225,${k * (0.45 + 0.45 * Math.sin(t * (1 + hash(i + 3) * 2) + i))})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

// Wielki Cień Kota (Zachód): głowa i łapy z czarnego dymu, czerwone oczy, w środku połknięte gwiazdy.
// Biegnie tuż za kotkiem, co pewien czas syczy. Łapie lewy brzeg ekranu; przy Złotej Kuwecie kicha i rozwiewa się.
const SHADOW_HISS = 1.1;
function updateShadow(g, dt) {
  const catX = g.cat.cx - g.scroll, catY = g.cat.y + g.cat.h / 2 - g.cam.y;
  if (!g.smok) g.smok = { x: -90, y: 220, run: 0, hiss: 0, next: 0.8, fuj: 0, kich: false, a: 0 };
  const s = g.smok, meta = g.litterT > 0 || g.state === 'grow' || g.state === 'result';
  if (meta && g.poofT <= 0) { if (!s.fuj) { Sfx.sneeze(); s.hiss = 0; } s.fuj += dt; if (!s.kich && s.fuj > 0.42) { s.kich = true; shake(4); } }
  const nx = s.fuj ? (s.kich ? -190 : Math.max(120, Math.min(210, catX - 110))) : Math.max(46, Math.min(200, catX - 125));
  s.x += (nx - s.x) * Math.min(1, dt * (s.kich ? 1.5 : 2.6));
  s.y += (Math.max(120, Math.min(250, catY - 6)) - s.y) * Math.min(1, dt * 2);
  s.run += dt; s.a = Math.min(1, s.a + dt * 2); s.gap = catX - s.x;
  if (g.state === 'play' && !s.fuj && g.poofT <= 0) {
    if (s.hiss > 0) s.hiss -= dt;
    else if ((s.next -= dt) <= 0) { s.hiss = SHADOW_HISS; s.next = catX < 200 ? 1.8 : 4.4; Sfx.hiss(); shake(catX < 200 ? 2.5 : 1.4); }
  }
}
let darkPuffImg = null;
function darkPuff() {
  if (darkPuffImg) return darkPuffImg;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 63);
  g.addColorStop(0, 'rgba(12,8,34,0.95)'); g.addColorStop(0.6, 'rgba(20,12,52,0.7)'); g.addColorStop(1, 'rgba(40,20,90,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return (darkPuffImg = cv);
}
function drawShadow(ctx, t) {
  const s = G.smok; if (!s) return;
  const puff = darkPuff(), away = s.kich ? Math.min(1, (s.fuj - 0.42) / 1.4) : 0;
  ctx.save();
  if (away < 1) {                                               // mrok przy lewym brzegu: tu łapie
    const g = ctx.createLinearGradient(0, 0, 120, 0); g.addColorStop(0, `rgba(8,5,26,${0.95 * (1 - away)})`); g.addColorStop(1, 'rgba(16,8,48,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 120, VIEW_H);
    for (let i = 0; i < 22; i++) {
      const p = (t * (0.3 + hash(i) * 0.3) + hash(i + 5)) % 1, r = 26 + hash(i + 2) * 30, x = -14 + hash(i + 7) * 34 + p * 34, y = hash(i + 11) * VIEW_H - p * 22;
      ctx.globalAlpha = (1 - away) * Math.sin(p * Math.PI) * 0.85; ctx.drawImage(puff, x - r, y - r, r * 2, r * 2);
    }
  }
  const bob = Math.sin(s.run * 11) * 4, x = s.x, y = s.y + bob, hiss = s.hiss > 0 ? Math.min(1, (SHADOW_HISS - s.hiss) / 0.15, s.hiss / 0.2) : 0, sneeze = s.fuj > 0 && !s.kich ? 1 : 0;
  const A = s.a * (1 - away);
  ctx.globalAlpha = A;
  for (let i = 0; i < 26; i++) {                                // tułów z dymu ciągnie się w lewo
    const q = i / 26, r = 34 + hash(i) * 22, bx = x - 24 - q * 170 + Math.sin(t * 3 + i) * 6, by = y + 18 + Math.sin(t * 5 - i * 0.5) * 9 * q + (hash(i + 4) - 0.5) * 46;
    ctx.globalAlpha = A * (1 - q * 0.55); ctx.drawImage(puff, bx - r, by - r, r * 2, r * 2);
  }
  ctx.globalAlpha = A;
  const RIM = '#8f6cf0', ink = '#0d0824';
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [o, dy] of [[0, 6], [Math.PI, 0]]) {               // łapy z pazurami w biegu
    const k = Math.sin(s.run * 11 + o), fx = x + 26 + k * 26, fy = y + 62 - Math.max(0, k) * 14 + dy;
    ctx.strokeStyle = RIM; ctx.lineWidth = 23; ctx.beginPath(); ctx.moveTo(x - 26, y + 30); ctx.quadraticCurveTo(x + 2, y + 56, fx, fy); ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(x - 26, y + 30); ctx.quadraticCurveTo(x + 2, y + 56, fx, fy); ctx.stroke();
    ctx.strokeStyle = '#e8dcff'; ctx.lineWidth = 2; for (const c of [-5, 1, 7]) { ctx.beginPath(); ctx.moveTo(fx + 7, fy + c); ctx.quadraticCurveTo(fx + 15, fy + c, fx + 17, fy + c + 5); ctx.stroke(); }
  }
  // głowa zwrócona do gracza: okrągła, z dużymi uszami, puszystymi policzkami i czerwonymi oczami
  const ear = hiss * 0.55 + sneeze * 0.4, H = 46;
  ctx.fillStyle = ink; ctx.strokeStyle = RIM; ctx.lineWidth = 2;
  for (const q of [-1, 1]) {
    ctx.save(); ctx.translate(x + q * 27, y - 27); ctx.scale(q, 1); ctx.rotate(0.22 + ear);
    ctx.beginPath(); ctx.moveTo(-17, 14); ctx.quadraticCurveTo(-8, -22, 6, -38); ctx.quadraticCurveTo(18, -16, 19, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a2a78'; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.quadraticCurveTo(-1, -14, 6, -26); ctx.quadraticCurveTo(12, -10, 12, 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = ink; ctx.restore();
  }
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {                               // futro: ząbki tylko na policzkach
    const a = -Math.PI / 2 + i / 40 * Math.PI * 2, bok = Math.max(0, Math.sin(a) + 0.35) * Math.abs(Math.cos(a)), r = H * (1 + (i % 2 ? 0.2 : 0) * bok);
    ctx.lineTo(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 0.86);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 18; i++) {                                // połknięte gwiazdy
    ctx.fillStyle = `rgba(215,205,255,${0.35 + 0.35 * Math.sin(t * 3 + i * 2)})`; ctx.fillRect(x - 150 + hash(i + 30) * 180, y - 30 + hash(i + 60) * 74, 1.8, 1.8);
  }
  for (const q of [-1, 1]) {
    const ex = x + q * 20 + 3, ey = y - 5;
    glow(ctx, ex, ey, 27, '255,30,45', 0.7);
    ctx.save(); ctx.translate(ex, ey); ctx.scale(q, 1); ctx.rotate(-0.28);
    if (sneeze || s.kich) { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.quadraticCurveTo(0, 7, 10, -3); ctx.stroke(); }
    else {
      ctx.fillStyle = '#ff2b38'; ctx.beginPath(); ctx.moveTo(-12, 1); ctx.quadraticCurveTo(-2, -12, 12, -3); ctx.quadraticCurveTo(6, 11, -12, 1); ctx.fill();
      ctx.fillStyle = '#ff9a6a'; ctx.beginPath(); ctx.ellipse(1, 1, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(0.28); ctx.fillStyle = '#1a0006'; ctx.beginPath(); ctx.ellipse(1, 0, 2, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#e07ab0'; ctx.beginPath(); ctx.moveTo(x - 3, y + 11); ctx.lineTo(x + 9, y + 11); ctx.lineTo(x + 3, y + 17); ctx.fill();      // nos
  if (hiss > 0) {
    ctx.fillStyle = '#8a1238'; ctx.beginPath(); ctx.moveTo(x - 15, y + 20); ctx.quadraticCurveTo(x + 3, y + 14, x + 21, y + 20); ctx.quadraticCurveTo(x + 3, y + 22 + 24 * hiss, x - 15, y + 20); ctx.fill();
    ctx.fillStyle = '#fff'; for (const q of [-8, 14]) { ctx.beginPath(); ctx.moveTo(x + q - 3.5, y + 18); ctx.lineTo(x + q + 3.5, y + 18); ctx.lineTo(x + q, y + 18 + 11 * hiss); ctx.fill(); }
  } else { ctx.strokeStyle = '#b79aff'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - 10, y + 21); ctx.quadraticCurveTo(x - 3, y + 27, x + 3, y + 18); ctx.quadraticCurveTo(x + 9, y + 27, x + 16, y + 21); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(225,210,255,0.75)'; ctx.lineWidth = 1.1;
  for (const q of [-1, 1]) for (const v of [-5, 1, 7]) { ctx.beginPath(); ctx.moveTo(x + 3 + q * 20, y + 15 + v * 0.4); ctx.quadraticCurveTo(x + 3 + q * 44, y + 11 + v, x + 3 + q * 66, y + 12 + v * 2.2); ctx.stroke(); }
  if (s.kich && s.fuj < 1.3) for (let i = 0; i < 26; i++) {     // „apsik!”: uwolnione gwiazdki
    const p = (s.fuj - 0.42) / 0.9, a = (hash(i) - 0.5) * 1.6; ctx.globalAlpha = Math.max(0, 1 - p); ctx.fillStyle = i % 2 ? '#ffe98a' : '#d8ccff';
    ctx.fillRect(170 + Math.cos(a) * p * 210 * (0.5 + hash(i + 3)), s.y + Math.sin(a) * p * 170, 3.5, 3.5);
  }
  ctx.restore();
  if (s.fuj > 0.2 && G.state !== 'result') text(ctx, 'A-a-apsik!', 150, s.y - 74 - Math.sin(t * 3) * 3, 17, '#dccfff');
}

// Co goni kotka: pole `goni` w levels.js (domyślnie zielona chmura).
function drawChaser(ctx, t, L) { ({ lawina: drawAvalanche, smok: drawDragon, sniezyca: drawBlizzard, cien: drawShadow }[L.goni] || drawChaseCloud)(ctx, t); }

function drawEscapeHUD(ctx, g) {
  const x0 = 120, w = 400, goal = g.goldLitter.x;
  panel(ctx, x0 - 14, 8, w + 50, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x0, 21, w, 6, 3);
  const k = Math.max(0, Math.min(1, g.cat.cx / goal)), q = Math.max(0, Math.min(1, g.scroll / goal));
  ctx.fillStyle = '#ffe36b'; roundRect(ctx, x0, 21, Math.max(6, w * k), 6, 3);
  ctx.fillStyle = { lawina: '#8fb6ff', smok: '#4fb4ff', sniezyca: '#e4f2ff', cien: '#a884ff' }[LEVELS[g.levelIndex].goni] || '#9fd23c'; roundRect(ctx, x0, 21, Math.max(6, w * q), 6, 3);
  const img = Assets.get('cat_' + g.cat.def.id);
  if (img) ctx.drawImage(img, 256, 0, 256, 256, x0 + w * k - 14, 7, 28, 28);
  const lit = g.goldLitter.backImg;
  if (lit) ctx.drawImage(lit, x0 + w + 3, 16, 30, 12);
  text(ctx, `Punkty ${g.score}`, 14, 23, 11, '#fff', 'left');
  text(ctx, clock(g.levelTime), 622, 23, 12, g.levelTime <= LEVELS[g.levelIndex].par ? '#c9f59a' : '#fff', 'right');
}

// ---------------------------------------------------------------- WSTĘP

const INTRO = [
  { land: 0, s: 'W krainie, gdzie szepczą drzewa, a grzybki chodzą na spacery, pojawiły się magiczne smaczki.' },
  { land: 1, s: 'Każda rybka w kuli ma w sobie odrobinę czarów: kto ją zje, ten rośnie!' },
  { land: 3, s: 'Niestety niektóre leżą tu już od bardzo, bardzo dawna… Kotku, lepiej wiedz, gdzie stoi kuweta.' },
];

function drawIntro(ctx, t, st, page, def) {
  const p = INTRO[page];
  drawBackground(ctx, p.land, 60 + st * 14, 0, t);
  drawVignette(ctx, page === 2);
  const cx = VIEW_W / 2, img = Assets.get(['treat', 'treat', 'rotten'][page]);
  const list = page === 0 ? [[150, 120], [250, 80], [390, 95], [490, 130]] : [[430, 170]];
  if (img) for (const [i, [x, y]] of list.entries()) {
    const w = page === 0 ? 46 : 74, h = w * img.height / img.width;
    glow(ctx, x, y, w, page === 2 ? '170,220,80' : '255,235,160', 0.45);
    ctx.drawImage(img, x - w / 2, y - h / 2 + Math.sin(t * 2 + i) * 6, w, h);
  }
  const size = page === 1 ? 70 + Math.min(1, st / 2.5) * 70 : 110;
  drawCat(ctx, def, page === 0 ? cx : 250, 252, size, 1, page === 2 ? 'sit' : 'stand', t, null);
  ctx.fillStyle = 'rgba(10,8,24,0.8)'; ctx.fillRect(0, 262, VIEW_W, 98);
  ctx.globalAlpha = Math.min(1, st * 2);
  wrapped(ctx, p.s, cx, 288, 16, 540, '#fff6d0');
  ctx.globalAlpha = 1;
  text(ctx, 'Enter / Spacja – dalej   ·   Esc – pomiń', cx, 346, 11, '#cfc8ee');
}

// ---------------------------------------------------------------- MAPA KRAIN I ŚCIEŻKA KRAINY

const MAP_R = 40;
const mapPos = i => ({ x: 84 + i * 118, y: i % 2 ? 126 : 176 });
function mapHit(tap, n) {
  for (let i = 0; i < n; i++) { const p = mapPos(i); if (Math.hypot(tap.x - p.x, tap.y - p.y) < MAP_R + 6) return i; }
  return -1;
}

// Wspólny rysunek: kółka z podglądem tła, kropkowana ścieżka i wędrujący kotek.
// nodes: { land, open, dotOpen, escape, stars(ctx, x, y) }
function drawNodes(ctx, g, nodes, sel, at) {
  const t = g.t;
  for (let i = 0; i < nodes.length - 1; i++) {             // ścieżka z kropek
    const a = mapPos(i), b = mapPos(i + 1);
    for (let k = 1; k < 13; k++) {
      const q = k / 13, e = q * q * (3 - 2 * q);
      ctx.fillStyle = nodes[i + 1].open ? '#ffe36b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * e, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  nodes.forEach((n, i) => {
    const { x, y } = mapPos(i), on = i === sel, r = MAP_R + (on ? 3 + Math.sin(t * 4) * 1.5 : 0);
    if (on) glow(ctx, x, y, r * 1.7, RUNE_COLORS[n.land], 0.75);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = THEMES[n.land].sky[1]; ctx.fill(); ctx.clip();
    const bg = Assets.get('bg' + (n.land + 1));
    if (bg) { const h = r * 2, sw = bg.height; ctx.imageSmoothingEnabled = true; ctx.drawImage(bg, Math.min(bg.width - sw, bg.width * 0.08), 0, sw, sw, x - r, y - r, h, h); }
    if (n.escape && n.open) {
      const lit = tinted('litter', GOLD);
      glow(ctx, x, y + 6, r, '255,215,90', 0.8);
      if (lit) ctx.drawImage(lit, x - 27, y, 54, 20);
    }
    if (!n.open) { ctx.fillStyle = 'rgba(12,8,28,0.8)'; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.restore();
    ctx.lineWidth = on ? 4 : 2.5;
    ctx.strokeStyle = !n.open ? 'rgba(255,255,255,0.3)' : on ? '#ffe36b' : `rgb(${RUNE_COLORS[n.land]})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    if (!n.open) {                                          // kłódka
      ctx.strokeStyle = '#cfc8ee'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 4, 7, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#cfc8ee'; roundRect(ctx, x - 10, y - 4, 20, 15, 3);
    } else n.stars(ctx, x, y + r + 5);
  });
  const i0 = Math.max(0, Math.min(nodes.length - 1, Math.floor(at))), i1 = Math.min(nodes.length - 1, i0 + 1);
  const f = at - i0, a = mapPos(i0), b = mapPos(i1), moving = Math.abs(sel - at) > 0.04;
  drawCat(ctx, CATS[g.catIndex], a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - MAP_R + 5 - (moving ? Math.abs(Math.sin(t * 14)) * 7 : 0), 46,
    sel < at - 0.04 ? -1 : 1, moving ? 'jump' : 'stand', t, null);
}

function drawMapHeader(ctx, title) {
  text(ctx, title, VIEW_W / 2, 30, 26, '#ffe9a8');
  text(ctx, `★ ${Save.totalStars()}/${Save.maxStars()}`, 20, 30, 15, '#ffe36b', 'left');
  ctx.save(); ctx.translate(560, 30); drawGoldIcon(ctx, 24); ctx.restore();
  text(ctx, `${Save.totalGold()}/${Save.maxGold()}`, 620, 30, 15, '#ffe36b', 'right');
}

function drawMap(ctx, g) {
  const t = g.t, s = g.landSel, list = levelsOf(s), first = LEVELS[list[0]];
  drawBackground(ctx, first.land, t * 8, 0, t);
  dim(ctx, 0.62);
  drawMapHeader(ctx, 'Mapa krain');
  drawNodes(ctx, g, SECTIONS.map((_, i) => {
    const mine = levelsOf(i);
    return { land: LEVELS[mine[0]].land, open: mine[0] <= Save.data.unlocked,
      stars: (c, x, y) => { star(c, x - 17, y + 3, 8, Save.sekcjaStars(i) > 0); text(c, `${Save.sekcjaStars(i)}/${mine.length * 3}`, x - 5, y + 4, 12, '#ffe36b', 'left'); } };
  }), s, g.landX);
  panel(ctx, 110, 246, 420, 78, 'rgba(15,10,30,0.72)');
  text(ctx, SECTIONS[s], VIEW_W / 2, 264, 20, '#ffe9a8');
  const done = list.filter(i => (Save.data.stars[i] || 0) & 1).length;
  text(ctx, list.length > 1 ? `Ukończone poziomy: ${done} z ${list.length}` : first.subtitle, VIEW_W / 2, 286, 12, '#ece8ff', 'center', null);
  if (list.length > 1) text(ctx, 'Na końcu czeka ucieczka do Złotej Kuwety!', VIEW_W / 2, 308, 11, '#cfc8ee', 'center', null);
  else drawLevelGoals(ctx, list[0]);
  text(ctx, '← → – kraina   ·   Enter / Spacja – wejdź   ·   Esc – menu', VIEW_W / 2, 344, 12);
}

function drawLevelGoals(ctx, i) {
  const L = LEVELS[i];
  text(ctx, `Gwiazdki: ${L.escape ? 'dobiegnij' : 'ukończ'}   ·   do ${clock(L.par)}   ·   bez wpadek`, L.escape ? VIEW_W / 2 : 252, 308, 11, '#cfc8ee', 'center', null);
  if (!L.escape) for (let n = 0; n < GOLD_PER_LAND; n++) { ctx.save(); ctx.translate(424 + n * 32, 308); drawGoldIcon(ctx, 25, Save.hasGold(i, n)); ctx.restore(); }
}

function drawPath(ctx, g) {
  const t = g.t, list = levelsOf(g.landSel), cur = LEVELS[g.mapSel];
  drawBackground(ctx, cur.land, t * 8, 0, t);
  dim(ctx, 0.5);
  drawMapHeader(ctx, SECTIONS[g.landSel]);
  drawNodes(ctx, g, list.map(i => ({ land: LEVELS[i].land, open: i <= Save.data.unlocked, escape: LEVELS[i].escape,
    stars: (c, x, y) => { const s = Save.data.stars[i] || 0; for (let n = 0; n < 3; n++) star(c, x + (n - 1) * 19, y + (n === 1 ? 4 : 0), 8, !!(s & (1 << n))); } })), list.indexOf(g.mapSel), g.mapX);
  panel(ctx, 110, 246, 420, 78, 'rgba(15,10,30,0.72)');
  text(ctx, `${list.indexOf(g.mapSel) + 1}. ${cur.name}`, VIEW_W / 2, 264, 20, '#ffe9a8');
  const best = Save.data.best[g.mapSel];
  text(ctx, best ? `Najlepszy wynik: ${best}` : cur.subtitle, VIEW_W / 2, 286, 12, '#ece8ff', 'center', null);
  drawLevelGoals(ctx, g.mapSel);
  text(ctx, '← → – poziom   ·   Enter / Spacja – graj   ·   Esc – mapa krain', VIEW_W / 2, 344, 12);
}

// ---------------------------------------------------------------- WYNIK KRAINY

const RESULT_BTN = [{ x: 170, y: 282, w: 145, h: 32, s: 'Dalej' }, { x: 325, y: 282, w: 145, h: 32, s: 'Jeszcze raz' }];
function resultHit(tap) { return RESULT_BTN.findIndex(b => tap.x >= b.x && tap.x <= b.x + b.w && tap.y >= b.y && tap.y <= b.y + b.h); }

function drawResult(ctx, g) {
  const r = g.result, L = LEVELS[g.levelIndex], st = g.stateT;
  dim(ctx, 0.55);
  panel(ctx, 140, 34, 360, 292, 'rgba(28,18,56,0.92)');
  text(ctx, L.name, VIEW_W / 2, 58, 22, '#ffe9a8');
  text(ctx, lastInSection(g.levelIndex) ? 'Kraina ukończona!' : 'Poziom ukończony!', VIEW_W / 2, 82, 13, '#cfc8ee');
  const what = ['ukończone', `do ${clock(L.par)}`, 'bez wpadek'];
  for (let n = 0; n < 3; n++) {
    const x = VIEW_W / 2 + (n - 1) * 92, on = !!(r.mask & (1 << n));
    const k = Math.max(0, Math.min(1, (st - 0.5 - n * 0.4) / 0.3));
    star(ctx, x, 128, 26, false);
    if (on && k > 0) {
      if (k < 1) glow(ctx, x, 128, 60, '255,220,90', 1 - k);
      star(ctx, x, 128, 26 * (k < 0.6 ? k / 0.6 * 1.3 : 1.3 - (k - 0.6) / 0.4 * 0.3), true);
    }
    text(ctx, what[n], x, 165, 11, on ? '#ffe36b' : '#9a92b8');
  }
  text(ctx, `Czas ${clock(r.time)}   ·   Wpadki ${r.fails}`, VIEW_W / 2, 194, 14);
  text(ctx, `Punkty ${Math.round(r.score * Math.min(1, st / 1.2))}`, VIEW_W / 2, 220, 20, '#fff');
  if (r.old && r.score > r.old) text(ctx, 'Nowy najlepszy wynik!', 440, 220, 10, '#ff9fc4');
  if (L.escape) text(ctx, 'Uff… Wielka Ulga!', VIEW_W / 2, 252, 15, '#ffe36b');
  else for (let n = 0; n < GOLD_PER_LAND; n++) { ctx.save(); ctx.translate(VIEW_W / 2 + (n - 1) * 38, 252); drawGoldIcon(ctx, 30, Save.hasGold(g.levelIndex, n)); ctx.restore(); }
  RESULT_BTN.forEach((b, i) => {
    const on = i === g.resultSel;
    panel(ctx, b.x, b.y, b.w, b.h, on ? '#ffe36b' : 'rgba(255,255,255,0.12)');
    text(ctx, b.s, b.x + b.w / 2, b.y + b.h / 2, 15, on ? '#3a2350' : '#f3f0ff', 'center', null);
  });
  text(ctx, '← → – wybór   ·   Enter / Spacja – zatwierdź', VIEW_W / 2, 344, 12);
}

// ---------------------------------------------------------------- ODZNAKI

function drawBadges(ctx, t) {
  drawBackground(ctx, 4, t * 8, 0, t);
  dim(ctx, 0.6);
  const got = ACHIEVEMENTS.filter(a => Save.data.ach[a.id]).length;
  text(ctx, `Odznaki ${got}/${ACHIEVEMENTS.length}`, VIEW_W / 2, 30, 25, '#ffe9a8');
  ACHIEVEMENTS.forEach((a, i) => {
    const on = !!Save.data.ach[a.id], x = 20 + (i % 2) * 304, y = 54 + Math.floor(i / 2) * 45;
    panel(ctx, x, y, 296, 40, on ? 'rgba(90,60,140,0.8)' : 'rgba(15,10,30,0.6)');
    ctx.globalAlpha = on ? 1 : 0.3;
    text(ctx, a.icon, x + 23, y + 21, 20, '#fff', 'center', null);
    ctx.globalAlpha = 1;
    text(ctx, a.name, x + 46, y + 13, 13, on ? '#ffe36b' : '#b9b2d0', 'left', null);
    text(ctx, a.desc, x + 46, y + 29, 10, on ? '#f3f0ff' : '#a49dbd', 'left', null);
  });
  hintLine(ctx, t, 'Enter / Spacja / Esc – wróć', 343);
}

// ---------------------------------------------------------------- OPCJE

const OPTIONS_TOP = 92;
function optionLabels() {
  const yes = v => (v ? 'tak' : 'nie');
  return [`Dźwięk: ${yes(!Sfx.muted)}`, `Muzyka: ${yes(Music.on)}`, `Drgania ekranu: ${yes(Save.data.shake)}`,
    `Pełny ekran: ${yes(document.fullscreenElement)}`, G.resetAsk ? 'Na pewno? Skasuj' : 'Wyczyść postęp', 'Wróć'];
}
function drawOptions(ctx, t, sel, back) {
  if (back !== 'pause') drawBackground(ctx, 0, 60 + t * 10, 0, t);
  dim(ctx, 0.6);
  text(ctx, 'Opcje', VIEW_W / 2, 56, 32, '#ffe9a8');
  drawMenuList(ctx, optionLabels(), sel, OPTIONS_TOP, t);
  if (G.resetAsk) text(ctx, 'Znikną gwiazdki, złote rybki, odznaki i rekord.', VIEW_W / 2, 310, 12, '#ffb3c8');
  text(ctx, '↑ ↓ – wybór   ·   Enter / Spacja – zmień   ·   Esc – wróć', VIEW_W / 2, 338, 12);
}

// ---------------------------------------------------------------- ZAKOŃCZENIE

function drawEnd(ctx, g) {
  const t = g.t, st = g.stateT, def = CATS[g.catIndex];
  drawMenuScene(ctx, t);
  // fajerwerki
  for (let i = 0; i < 5; i++) {
    const cyc = t * 0.45 + i * 0.37, n = Math.floor(cyc), p = cyc - n;
    const x = 70 + hash(n * 7 + i) * 500, y = 40 + hash(n * 3 + i * 5) * 130;
    ctx.fillStyle = ['#ffd36b', '#ff8fb8', '#8fe3ff', '#b6f58a', '#d9a6ff'][(n + i) % 5];
    for (let k = 0; k < 22; k++) {
      const a = k / 22 * Math.PI * 2, r = (1 - Math.pow(1 - p, 3)) * (k % 2 ? 62 : 40);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 30, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // bohater w Złotej Kuwecie, przyjaciele skaczą z radości
  const lit = new GoldLitter({ x: VIEW_W / 2 - 16, y: 270 });
  const S = 88;
  lit.draw(ctx, t, false, S);
  drawCat(ctx, def, VIEW_W / 2, lit.catBottom(S), S, 1, 'litter', t, null);
  lit.drawFront(ctx, S);
  CATS.filter(c => c !== def).forEach((c, i) => {
    const hop = Math.abs(Math.sin(t * 4 + i)) * 20;
    drawCat(ctx, c, i ? 510 : 130, 303 - hop, 74, i ? -1 : 1, hop > 5 ? 'jump' : 'stand', t, null);
  });
  const k = Math.min(1, st * 2.5);
  text(ctx, 'Wielka Ulga!', MENU_CX, 54, 24 + 16 * k, '#ffe36b');
  text(ctx, `${def.name} ma pełny brzuszek i święty spokój.`, MENU_CX, 142, 15);
  text(ctx, `Punkty ${Save.totalScore()}   ·   gwiazdki ${Save.totalStars()}/${Save.maxStars()}   ·   złote rybki ${Save.totalGold()}/${Save.maxGold()}`, MENU_CX, 164, 14, '#ffe9a8');
  if (g.newRecord) text(ctx, 'Nowy rekord!', MENU_CX, 92, 15, '#ff9fc4');
  text(ctx, Save.allGold() ? 'Komplet złotych rybek! Koty noszą teraz królewskie korony.' : 'Podobno kto znajdzie wszystkie złote rybki, zostanie królem kuwety…', VIEW_W / 2, 325, 12, '#d9c2ff');
  hintLine(ctx, t, 'Enter / Spacja – menu', 344);
}
