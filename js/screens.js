// Tła krain, kafelki, ekrany menu i HUD.

const THEMES = [
  { kind: 'forest', sky: ['#13203a', '#2d5a5e'], far: '#18383a', near: '#0f2624', particle: '#eaff8a',
    ground: '#5b3d2b', groundDark: '#45301f', top: '#4f9a3c', topLight: '#7cc45c' },
  { kind: 'cave', sky: ['#100a22', '#2a1a4a'], far: '#251842', near: '#1a1030', particle: '#8ff3ff',
    ground: '#3b2d5c', groundDark: '#2c2146', top: '#6b55a8', topLight: '#9a86d9' },
  { kind: 'ruins', sky: ['#2d2145', '#d0907a'], far: '#46365c', near: '#2a2038', particle: '#ffc8d8',
    ground: '#6f6577', groundDark: '#58505f', top: '#8c8296', topLight: '#b3a9bd' },
  // fillShift: o ile kafelków przesuwać fragment tekstury wnętrza w każdym rzędzie w głąb
  // (kamienie: 3 – mniej powtórzeń; chmury: 0 – tekstura łączy się w pionie bez linii)
  // topShift: o ile px podnieść wierzch ziemi (chmury mają u góry rzadkie obłoczki, gęste dopiero niżej)
  // fluff: ile px górnych obłoczków narysować jeszcze raz PRZED postaciami – łapki toną w chmurach
  // roundEnds: boki ziemi/platform zaokrąglone puszystymi łukami (chmury)
  // fillUnder: wnętrze ziemi także pod wierzchem (dół wierzchu jest postrzępiony – bez prześwitów tła)
  { kind: 'clouds', fillShift: 0, topShift: -12, fluff: 18, fillUnder: true, roundEnds: true, sky: ['#78b0f0', '#f3dcff'], far: '#c9b8ea', near: '#ffffff', particle: '#ffffff',
    ground: '#fdfbff', groundDark: '#cfc9ee', top: '#ffffff', topLight: '#ffffff' },
  { kind: 'sunset', sky: ['#3a1d78', '#f08a6e'], far: '#4b2c8a', near: '#2a1a5c', particle: '#8fe0ff',
    ground: '#17143f', groundDark: '#120f33', top: '#2d2370', topLight: '#6fd8ff' },
];

function hash(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------- TŁO

function drawBackground(ctx, ti, camX, camY, t) {
  const th = THEMES[ti];
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, th.sky[0]);
  sky.addColorStop(1, th.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const img = Assets.get('bg' + (ti + 1));
  if (img) {
    const scale = VIEW_H / img.height;
    const w = img.width * scale;
    const off = -((camX * 0.3) % w);
    ctx.imageSmoothingEnabled = true;
    for (let x = off; x < VIEW_W; x += w) ctx.drawImage(img, x, 0, w + 0.5, VIEW_H);
    drawAmbientParticles(ctx, th, t);
    return;
  }

  if (th.kind === 'forest') {
    // księżyc
    ctx.fillStyle = 'rgba(255,250,220,0.9)';
    ctx.beginPath(); ctx.arc(500 - camX * 0.02, 70, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,220,0.12)';
    ctx.beginPath(); ctx.arc(500 - camX * 0.02, 70, 44, 0, Math.PI * 2); ctx.fill();
    layer(ctx, camX * 0.25, 90, th.far, (x, h, i) => tree(ctx, x, 300 - camY * 0.2, 60 + h * 70, 26 + h * 16));
    layer(ctx, camX * 0.5, 130, th.near, (x, h, i) => tree(ctx, x, 345 - camY * 0.35, 90 + h * 90, 34 + h * 20));
  } else if (th.kind === 'cave') {
    layer(ctx, camX * 0.25, 70, th.far, (x, h) => {
      ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x, 60 + h * 90); ctx.lineTo(x + 20, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 15, VIEW_H); ctx.lineTo(x + 35, VIEW_H - 50 - h * 80); ctx.lineTo(x + 55, VIEW_H); ctx.fill();
    });
    layer(ctx, camX * 0.45, 110, null, (x, h, i) => crystal(ctx, x, 330 - camY * 0.3, 20 + h * 40, i, t));
  } else if (th.kind === 'ruins') {
    ctx.fillStyle = 'rgba(255,225,190,0.85)';
    ctx.beginPath(); ctx.arc(140 - camX * 0.02, 230, 46, 0, Math.PI * 2); ctx.fill();
    layer(ctx, camX * 0.25, 120, th.far, (x, h) => {
      const top = 170 + h * 70 - camY * 0.2;
      ctx.fillRect(x, top, 22, VIEW_H);
      if (h > 0.4) { ctx.fillRect(x - 6, top - 10, 34, 10); ctx.fillRect(x + 22, top + 20, 46, 12); }
    });
    layer(ctx, camX * 0.5, 170, th.near, (x, h) => {
      const top = 220 + h * 60 - camY * 0.35;
      ctx.beginPath();
      ctx.moveTo(x, VIEW_H); ctx.lineTo(x, top + 30); ctx.arc(x + 35, top + 30, 35, Math.PI, 0); ctx.lineTo(x + 70, VIEW_H);
      ctx.lineTo(x + 58, VIEW_H); ctx.lineTo(x + 58, top + 34); ctx.arc(x + 35, top + 34, 23, 0, Math.PI, true); ctx.lineTo(x + 12, VIEW_H);
      ctx.fill();
    });
  } else {
    // daleki zamek
    const cx = 420 - camX * 0.06;
    ctx.fillStyle = th.far;
    ctx.fillRect(cx, 140, 90, 120);
    ctx.fillRect(cx - 20, 110, 24, 150); ctx.fillRect(cx + 86, 100, 24, 160); ctx.fillRect(cx + 35, 80, 20, 70);
    for (const [tx, ty] of [[cx - 20, 110], [cx + 86, 100], [cx + 35, 80]]) {
      ctx.beginPath(); ctx.moveTo(tx - 4, ty); ctx.lineTo(tx + 12, ty - 30); ctx.lineTo(tx + 28, ty); ctx.fill();
    }
    layer(ctx, camX * 0.2, 150, 'rgba(255,255,255,0.3)', (x, h) => cloud(ctx, x, 200 + h * 50 - camY * 0.2, 40 + h * 30));
    layer(ctx, camX * 0.45, 190, 'rgba(255,255,255,0.4)', (x, h) => cloud(ctx, x, 270 + h * 40 - camY * 0.35, 50 + h * 35));
  }
  drawAmbientParticles(ctx, th, t);
}

// Powtarzalna warstwa paralaksy: draw(x, losowa wysokość 0..1, indeks).
function layer(ctx, offset, spacing, color, draw) {
  if (color) ctx.fillStyle = color;
  const first = Math.floor(offset / spacing) - 1;
  for (let i = first; i < first + VIEW_W / spacing + 3; i++) {
    const x = i * spacing - offset + hash(i) * spacing * 0.5;
    draw(x, hash(i + 99), i);
  }
}

function tree(ctx, x, base, h, w) {
  ctx.fillRect(x - 3, base - h * 0.3, 6, h * 0.3);
  for (let k = 0; k < 3; k++) {
    const y = base - h * 0.25 - k * h * 0.25;
    const ww = w * (1 - k * 0.22);
    ctx.beginPath(); ctx.moveTo(x - ww / 2, y); ctx.lineTo(x, y - h * 0.4); ctx.lineTo(x + ww / 2, y); ctx.fill();
  }
}

function crystal(ctx, x, base, h, i, t) {
  const hue = hash(i + 7) > 0.5 ? '120,230,255' : '200,140,255';
  const glow = 0.35 + Math.sin(t * 1.5 + i) * 0.15;
  const g = ctx.createRadialGradient(x, base - h * 0.5, 1, x, base - h * 0.5, h * 0.9);
  g.addColorStop(0, `rgba(${hue},${glow * 0.35})`);
  g.addColorStop(1, `rgba(${hue},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, base - h * 0.5, h * 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(${hue},${0.55 + glow * 0.5})`;
  ctx.beginPath(); ctx.moveTo(x - 7, base); ctx.lineTo(x - 5, base - h * 0.7); ctx.lineTo(x, base - h); ctx.lineTo(x + 5, base - h * 0.7); ctx.lineTo(x + 7, base); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 6, base); ctx.lineTo(x + 12, base - h * 0.5); ctx.lineTo(x + 16, base); ctx.fill();
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.arc(x + r * 0.6, y - r * 0.25, r * 0.55, 0, Math.PI * 2);
  ctx.arc(x + r * 1.2, y, r * 0.5, 0, Math.PI * 2);
  ctx.arc(x + r * 0.5, y + r * 0.2, r * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawAmbientParticles(ctx, th, t) {
  for (let i = 0; i < 28; i++) {
    const x = (hash(i) * VIEW_W + Math.sin(t * 0.3 + i) * 30 + t * 6 * (hash(i + 3) - 0.5)) % VIEW_W;
    const y = (hash(i + 50) * VIEW_H + Math.cos(t * 0.4 + i * 2) * 20 - t * 4 * hash(i + 9) + VIEW_H) % VIEW_H;
    const a = 0.3 + 0.7 * Math.max(0, Math.sin(t * (1 + hash(i + 5) * 2) + i));
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = th.particle;
    ctx.beginPath(); ctx.arc((x + VIEW_W) % VIEW_W, y, 1.2 + hash(i + 11) * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- KAFELKI

// Kafelki ziemi. Grafiki (opcjonalne, od najbardziej szczegółowej):
//   tileN.png / tileN_top.png – wnętrze i wierzch ziemi w krainie N,
//   tile.png                  – wspólny kafelek dla wszystkich krain.
// Plik może być paskiem kilku kafelków (szerokość = kilka × wysokość) – gra wybiera kafelek
// według pozycji, więc wzór się nie powtarza. Wierzch może być wyższy niż kafelek:
// nadmiar (np. zwisające frędzle trawy) rysuje się na kafelku poniżej.
// Przycina rysowanie kafelka przy brzegu ziemi do puszystego kształtu: łańcuch kółek wzdłuż
// boku (side −1 lewy, +1 prawy), na górze duży zaokrąglony róg. Kółka liczone od pozycji
// bezwzględnej, więc łuk ciągnie się płynnie przez kolejne kafelki w dół.
function puffEdgeClip(ctx, x, y0, y1, side, corner) {
  ctx.beginPath();
  const edge = side < 0 ? x : x + TILE;               // zewnętrzna krawędź kafelka
  const at = d => edge - side * d;                    // d px w głąb ziemi od krawędzi
  // wnętrze kafelka: od środka kółek w głąb
  ctx.rect(side < 0 ? at(11) : x - 1, y0 - 1, TILE - 10, y1 - y0 + 2);
  let start = y0 - 14;
  if (corner) {
    const r = 18;                                     // duży, okrągły róg na górze
    ctx.moveTo(at(r + 1) + r, y0 + r - 2);
    ctx.arc(at(r + 1), y0 + r - 2, r, 0, Math.PI * 2);
    start = y0 + 20;
  }
  const step = 14;
  for (let yy = Math.floor(start / step) * step; yy < y1 + step; yy += step) {
    if (yy < start) continue;
    const h = hash(yy * 0.37 + x * 1.3);
    const r = 8 + h * 3;                              // nieregularne obłoczki wzdłuż boku
    const cx = at(r + 1 + (h > 0.5 ? 2.5 : 0));
    ctx.moveTo(cx + r, yy);
    ctx.arc(cx, yy, r, 0, Math.PI * 2);
  }
  ctx.clip();
}

// Rysuje coś w kafelku (c, r) – przy brzegu ziemi (gdy THEMES.roundEnds) przycięte do puszystego łuku.
function withRoundEnds(ctx, level, th, c, r, y0, y1, corner, draw) {
  const left = th.roundEnds && !isSolid(level, c - 1, r);
  const right = th.roundEnds && !isSolid(level, c + 1, r);
  if (!left && !right) { draw(); return; }
  ctx.save();
  if (left) puffEdgeClip(ctx, c * TILE, y0, y1, -1, corner);
  if (right) puffEdgeClip(ctx, c * TILE, y0, y1, 1, corner);
  draw();
  ctx.restore();
}

function drawTiles(ctx, level, camX, camY) {
  const th = THEMES[level.index];
  const L = level.index + 1;
  const fill = Assets.get('tile' + L) || Assets.get('tile');
  const topImg = Assets.get(`tile${L}_top`);
  const c0 = Math.max(0, Math.floor(camX / TILE));
  const c1 = Math.min(level.w - 1, Math.floor((camX + VIEW_W) / TILE));
  const r0 = Math.max(0, Math.floor(camY / TILE) - 1);
  const r1 = Math.min(level.h - 1, Math.floor((camY + VIEW_H) / TILE));
  ctx.imageSmoothingEnabled = true;

  // ile kafelków jest w pasku i jaki fragment wziąć
  const strip = (img, tileH) => {
    const n = Math.max(1, Math.round(img.width / tileH));
    return { n, w: img.width / n };
  };
  const fs = fill && strip(fill, fill.height);
  const ts = topImg && strip(topImg, Math.min(64, topImg.width));   // pasek po 64 px na kafelek

  // przejście 1: wnętrze ziemi (i kafelki bez osobnej grafiki wierzchu)
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (!isSolid(level, c, r)) continue;
      const x = c * TILE, y = r * TILE;
      const open = !isSolid(level, c, r - 1) && r > 0;
      const openBelow = r < level.h - 1 && !isSolid(level, c, r + 1);
      if (fill && !(open && topImg)) {
        const i = (c + r * (th.fillShift ?? 3)) % fs.n;
        withRoundEnds(ctx, level, th, c, r, y, y + TILE, false, () =>
          ctx.drawImage(fill, i * fs.w, 0, fs.w, fill.height, x, y, TILE + 0.5, TILE + 0.5));
      } else if (fill && th.fillUnder && !openBelow) {   // pod platformą zostaje puszysty spód
        // dolne ¾ kafelka pod wierzchem – zakrywa szczeliny między postrzępionym dołem wierzchu a ziemią
        const i = (c + r * (th.fillShift ?? 3)) % fs.n;
        withRoundEnds(ctx, level, th, c, r, y + (th.topShift || 0), y + TILE, true, () =>
          ctx.drawImage(fill, i * fs.w, fill.height / 4, fs.w, fill.height * 3 / 4, x, y + TILE / 4, TILE + 0.5, TILE * 3 / 4 + 0.5));
      } else if (!fill && !(open && topImg)) {
        drawTile(ctx, th, c, r, x, y, open, openBelow);
      }
    }
  }
  // przejście 2: wierzch ziemi – na końcu, żeby frędzle przykryły kafelek poniżej
  if (topImg) {
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (!isSolid(level, c, r) || r === 0 || isSolid(level, c, r - 1)) continue;
        const i = c % ts.n;
        const h = TILE * topImg.height / ts.w;
        const y0 = r * TILE + (th.topShift || 0);
        withRoundEnds(ctx, level, th, c, r, y0, y0 + h, true, () =>
          ctx.drawImage(topImg, i * ts.w, 0, ts.w, topImg.height, c * TILE, y0, TILE + 0.5, h));
      }
    }
  }
}

// Obłoczki przed postaciami (tylko krainy z `fluff` w THEMES) – kot i przedmioty stoją W chmurach.
function drawTilesFront(ctx, level, camX, t = 0) {
  const th = THEMES[level.index];
  const topImg = Assets.get(`tile${level.index + 1}_top`);
  if (!th.fluff || !topImg) return;
  const n = Math.max(1, Math.round(topImg.width / Math.min(64, topImg.width)));
  const sw = topImg.width / n;
  const k = TILE / sw;                       // px gry na px grafiki
  const srcH = th.fluff / k;
  const c0 = Math.max(0, Math.floor(camX / TILE));
  const c1 = Math.min(level.w - 1, Math.floor((camX + VIEW_W) / TILE));
  ctx.imageSmoothingEnabled = true;
  for (let r = 1; r < level.h; r++) {
    for (let c = c0; c <= c1; c++) {
      if (!isSolid(level, c, r) || isSolid(level, c, r - 1)) continue;
      // obłoczki lekko dryfują i „oddychają” – każda kolumna w swoim rytmie
      const dx = Math.sin(t * 0.8 + c * 1.7) * 1.5;
      const dy = Math.sin(t * 1.1 + c * 2.3) * 0.8;
      const y0 = r * TILE + (th.topShift || 0);
      withRoundEnds(ctx, level, th, c, r, y0, y0 + th.fluff + 2, true, () =>
        ctx.drawImage(topImg, (c % n) * sw, 0, sw, srcH, c * TILE + dx - 0.5, y0 + dy, TILE + 1.5, th.fluff));
    }
  }
}

function drawTile(ctx, th, c, r, x, y, open, openBelow) {
  const h = hash(c * 31 + r * 17);
  if (th.kind === 'clouds') {
    ctx.fillStyle = th.groundDark;
    ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
    ctx.fillStyle = th.ground;
    ctx.fillRect(x, y, TILE + 0.5, TILE - 6);
    if (open) {
      ctx.strokeStyle = '#b9b0e6';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + 8, y + 4, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 22, y + 2 + h * 3, 11, Math.PI * 1.1, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 8, y + 4, 9, 0, Math.PI * 2);
      ctx.arc(x + 22, y + 2 + h * 3, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    if (openBelow) {
      ctx.fillStyle = th.groundDark;
      ctx.beginPath(); ctx.arc(x + 10, y + 30, 8, 0, Math.PI); ctx.arc(x + 24, y + 30, 7, 0, Math.PI); ctx.fill();
    }
    return;
  }

  ctx.fillStyle = (c + r) % 2 ? th.ground : th.groundDark;
  ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);

  if (th.kind === 'forest') {
    ctx.fillStyle = th.groundDark;
    ctx.fillRect(x + 6 + h * 16, y + 12 + h * 10, 4, 3);
    ctx.fillRect(x + 20 - h * 8, y + 22, 3, 3);
    if (open) {
      ctx.fillStyle = th.top; ctx.fillRect(x, y, TILE + 0.5, 8);
      ctx.fillStyle = th.topLight; ctx.fillRect(x, y, TILE + 0.5, 3);
      ctx.fillStyle = th.top;
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 3 + k * 8 + h * 3, y + 8, 3, 3 + ((k + c) % 2) * 2);
      if (h > 0.75) { ctx.fillStyle = '#ffd6f2'; ctx.fillRect(x + 14, y - 3, 3, 3); }
    }
  } else if (th.kind === 'cave') {
    if (h > 0.6) {
      ctx.fillStyle = h > 0.8 ? '#8ff3ff' : '#d39bff';
      ctx.beginPath(); ctx.moveTo(x + 10, y + 22); ctx.lineTo(x + 13, y + 14); ctx.lineTo(x + 16, y + 22); ctx.fill();
    }
    if (open) {
      ctx.fillStyle = th.top; ctx.fillRect(x, y, TILE + 0.5, 6);
      ctx.fillStyle = th.topLight; ctx.fillRect(x, y, TILE + 0.5, 2);
    }
    if (openBelow) {
      ctx.fillStyle = th.groundDark;
      ctx.beginPath(); ctx.moveTo(x + 6, y + TILE); ctx.lineTo(x + 10 + h * 6, y + TILE + 8 + h * 10); ctx.lineTo(x + 16 + h * 6, y + TILE); ctx.fill();
    }
  } else if (th.kind === 'ruins') {
    ctx.strokeStyle = th.groundDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 16); ctx.lineTo(x + TILE, y + 16);
    ctx.moveTo(x + (r % 2 ? 10 : 22), y); ctx.lineTo(x + (r % 2 ? 10 : 22), y + 16);
    ctx.moveTo(x + (r % 2 ? 24 : 6), y + 16); ctx.lineTo(x + (r % 2 ? 24 : 6), y + 32);
    ctx.stroke();
    if (open) {
      ctx.fillStyle = th.top; ctx.fillRect(x, y, TILE + 0.5, 5);
      ctx.fillStyle = th.topLight; ctx.fillRect(x, y, TILE + 0.5, 2);
      if (h > 0.7) { ctx.fillStyle = '#6fa05a'; ctx.fillRect(x + 4 + h * 10, y - 2, 8, 4); }
    }
  }
}

// ---------------------------------------------------------------- TEKST

function text(ctx, str, x, y, size, color = '#fff', align = 'center', outline = 'rgba(20,10,30,0.85)') {
  ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 5);
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, color = 'rgba(15,10,30,0.55)') {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 8);
}

// ---------------------------------------------------------------- EKRANY

// ---------------------------------------------------------------- LISTA OPCJI (menu, pauza)
// Opcje ułożone pionowo; zaznaczoną zmienia się ↑ ↓, zatwierdza Enter / Spacja,
// można też kliknąć / dotknąć opcję.

function menuBoxes(n, top, w = 230, h = 30, gap = 8) {
  const x = (VIEW_W - w) / 2;
  return Array.from({ length: n }, (_, i) => ({ x, y: top + i * (h + gap), w, h }));
}

function drawMenuList(ctx, labels, sel, top, t) {
  const boxes = menuBoxes(labels.length, top);
  labels.forEach((label, i) => {
    const b = boxes[i];
    const active = i === sel;
    panel(ctx, b.x, b.y, b.w, b.h, active ? 'rgba(255,227,107,0.28)' : 'rgba(15,10,30,0.5)');
    if (active) {
      ctx.strokeStyle = 'rgba(255,227,107,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x + 8, b.y); ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, 8);
      ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, 8); ctx.arcTo(b.x, b.y + b.h, b.x, b.y, 8);
      ctx.arcTo(b.x, b.y, b.x + b.w, b.y, 8); ctx.closePath(); ctx.stroke();
      const nudge = Math.sin(t * 6) * 2;
      text(ctx, '►', b.x + 16 + nudge, b.y + b.h / 2, 13, '#ffe36b', 'center', null);
      text(ctx, '◄', b.x + b.w - 16 - nudge, b.y + b.h / 2, 13, '#ffe36b', 'center', null);
    }
    text(ctx, label, VIEW_W / 2, b.y + b.h / 2, active ? 18 : 16, active ? '#ffe36b' : '#f3f0ff');
  });
}

function menuHit(tap, n, top) {
  return menuBoxes(n, top).findIndex(b => tap.x >= b.x && tap.x <= b.x + b.w && tap.y >= b.y && tap.y <= b.y + b.h);
}

const MAIN_MENU_TOP = 150;
function mainMenuLabels() {
  return ['Graj', 'Jak grać', `Dźwięk: ${Sfx.muted ? 'wyłączony' : 'włączony'}`];
}

function drawMenu(ctx, t, best, sel) {
  drawBackground(ctx, 0, t * 20, 0, t);
  ctx.fillStyle = THEMES[0].top;
  ctx.fillRect(0, 300, VIEW_W, 60);
  ctx.fillStyle = THEMES[0].ground;
  ctx.fillRect(0, 310, VIEW_W, 50);

  const wob = Math.sin(t * 2) * 2;
  text(ctx, 'Kotek zje smaczki,', VIEW_W / 2, 52 + wob, 34, '#ffe9a8');
  text(ctx, 'czy dostanie sraczki', VIEW_W / 2, 94 - wob, 34, '#c9f59a');
  text(ctx, `Rekord: ${best}`, VIEW_W / 2, 128, 13, '#ffe36b');

  drawMenuList(ctx, mainMenuLabels(), sel, MAIN_MENU_TOP, t);

  // koty po bokach, żeby nie zasłaniały opcji
  CATS.forEach((def, i) => {
    const x = [70, 570, 150][i];
    const hop = Math.max(0, Math.sin(t * 3 + i * 2)) * 8;
    drawCat(ctx, def, x, 300 - hop, 48, i === 1 ? -1 : 1, hop > 1 ? 'jump' : 'stand', t * 3 + i);
  });

  text(ctx, '↑ ↓ – wybór   ·   Enter / Spacja – zatwierdź', VIEW_W / 2, 340, 12, '#f3f0ff');
}

function drawHelp(ctx, t) {
  drawBackground(ctx, 0, 100 + t * 10, 0, t);
  ctx.fillStyle = 'rgba(10,8,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Jak grać', VIEW_W / 2, 36, 28, '#ffe9a8');
  const lines = [
    ['Sterowanie', '#ffe36b'],
    ['← → lub A D – bieg   ·   Spacja / ↑ / W – skok (dłużej = wyżej)', '#fff'],
    ['P lub Esc – pauza   ·   M – dźwięk   ·   na telefonie: przyciski na ekranie', '#fff'],
    ['', ''],
    ['Zasady', '#ffe36b'],
    ['Zbierz wymaganą liczbę smaczków – kotek urośnie i przejdzie do następnej krainy.', '#fff'],
    [`Zielony, śmierdzący smaczek = sraczka! Masz ${DIARRHEA_TIME} s, żeby dobiec do kuwety.`, '#c9f59a'],
    ['Skok na głowę usypia ogniki i grzybki. Uważaj na ciernie, kałuże i przepaści.', '#fff'],
    ['Wpadka cofa kotka do ostatniego zapalonego kamienia runicznego.', '#fff'],
  ];
  lines.forEach(([s, c], i) => { if (s) text(ctx, s, VIEW_W / 2, 80 + i * 26, i === 0 || i === 4 ? 16 : 12, c); });
  if (Math.sin(t * 4) > -0.3) text(ctx, 'Enter / Spacja / Esc – wróć', VIEW_W / 2, 336, 13, '#ffe36b');
}

const SELECT_X = [170, 320, 470];

function drawSelect(ctx, t, sel) {
  drawBackground(ctx, 0, 200 + t * 10, 0, t);
  ctx.fillStyle = 'rgba(10,8,20,0.35)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Wybierz kotka', VIEW_W / 2, 50, 32, '#ffe9a8');

  CATS.forEach((def, i) => {
    const x = SELECT_X[i];
    const active = i === sel;
    if (active) {
      const g = ctx.createRadialGradient(x, 210, 5, x, 210, 85);
      g.addColorStop(0, 'rgba(255,240,170,0.45)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 90, 120, 180, 180);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, 252, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
    const hop = active ? Math.abs(Math.sin(t * 5)) * 10 : 0;
    drawCat(ctx, def, x, 250 - hop, active ? 92 : 76, 1, active && hop > 2 ? 'jump' : 'stand', t * 2 + i);
    text(ctx, def.name, x, 285, active ? 24 : 19, active ? '#ffe36b' : '#e8e4f5');
  });

  text(ctx, '← → wybór   ·   Enter / Spacja – start', VIEW_W / 2, 330, 14);
}

function selectHit(tap) {
  for (let i = 0; i < SELECT_X.length; i++) {
    if (Math.abs(tap.x - SELECT_X[i]) < 70 && tap.y > 120 && tap.y < 305) return i;
  }
  return -1;
}

function drawCard(ctx, t, levelIndex, def) {
  const L = LEVELS[levelIndex];
  drawBackground(ctx, levelIndex, t * 15, 40, t);
  ctx.fillStyle = 'rgba(10,8,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `Kraina ${levelIndex + 1} z ${LEVELS.length}`, VIEW_W / 2, 60, 18, '#cfc8ee');
  text(ctx, L.name, VIEW_W / 2, 100, 36, '#ffe9a8');
  text(ctx, L.subtitle, VIEW_W / 2, 140, 14, '#ece8ff');
  drawCat(ctx, def, VIEW_W / 2, 235, CAT_SIZES[levelIndex] * TILE * 1.6, 1, 'stand', t * 2);
  text(ctx, `${def.name}: zbierz ${L.required} smaczków`, VIEW_W / 2, 265, 20, '#fff');
  if (levelIndex === 0) {
    text(ctx, 'Zielone, śmierdzące smaczki są zepsute – grożą sraczką!', VIEW_W / 2, 295, 13, '#c9f59a');
    text(ctx, `Wtedy masz tylko ${DIARRHEA_TIME} sekund, żeby dobiec do kuwety!`, VIEW_W / 2, 313, 13, '#c9f59a');
  }
  if (Math.sin(t * 4) > -0.3) text(ctx, 'Enter / Spacja – dalej', VIEW_W / 2, 342, 13, '#ffe36b');
}

const PAUSE_MENU_TOP = 150;
function pauseLabels() {
  return ['Graj dalej', `Dźwięk: ${Sfx.muted ? 'wyłączony' : 'włączony'}`, 'Menu główne'];
}

function drawPause(ctx, sel, t) {
  ctx.fillStyle = 'rgba(10,8,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Pauza', VIEW_W / 2, 95, 40, '#ffe9a8');
  drawMenuList(ctx, pauseLabels(), sel, PAUSE_MENU_TOP, t);
  text(ctx, '↑ ↓ – wybór   ·   Enter / Spacja – zatwierdź   ·   P / Esc – graj dalej', VIEW_W / 2, 300, 12);
}

// Pas ziemi ostatniej krainy na ekranie końcowym (te same grafiki co w grze).
function drawGroundStrip(ctx, ti, y) {
  const th = THEMES[ti];
  const top = Assets.get(`tile${ti + 1}_top`), fill = Assets.get(`tile${ti + 1}`);
  ctx.imageSmoothingEnabled = true;
  for (let x = 0, i = 0; x < VIEW_W; x += TILE, i++) {
    for (let yy = y + TILE; yy < VIEW_H; yy += TILE) {
      if (fill) {
        const n = Math.max(1, Math.round(fill.width / fill.height)), w = fill.width / n;
        ctx.drawImage(fill, (i % n) * w, 0, w, fill.height, x, yy, TILE + 0.5, TILE + 0.5);
      } else { ctx.fillStyle = th.ground; ctx.fillRect(x, yy, TILE + 0.5, TILE + 0.5); }
    }
    if (top) {
      const n = Math.max(1, Math.round(top.width / Math.min(64, top.width))), w = top.width / n;
      ctx.drawImage(top, (i % n) * w, 0, w, top.height, x, y + (th.topShift || 0), TILE + 0.5, TILE * top.height / w);
    } else { ctx.fillStyle = th.top; ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5); }
  }
}

function drawEnd(ctx, t, def, score, best, newRecord) {
  const last = LEVELS.length - 1;               // tło i ziemia ostatniej krainy
  drawBackground(ctx, last, t * 12, 0, t);
  drawGroundStrip(ctx, last, 302);
  // konfetti
  for (let i = 0; i < 40; i++) {
    const x = (hash(i) * VIEW_W + Math.sin(t + i) * 20) % VIEW_W;
    const y = (hash(i + 20) * VIEW_H + t * (30 + hash(i + 40) * 40)) % VIEW_H;
    ctx.fillStyle = ['#ffd36b', '#ff8fb8', '#8fe3ff', '#b6f58a'][i % 4];
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore();
  }
  drawCat(ctx, def, VIEW_W / 2, 302, 110, 1, Assets.get('cat_' + def.id) ? 'stand' : 'litter', t * 2);
  text(ctx, `Brawo, ${def.name}!`, VIEW_W / 2, 50, 38, '#ffe36b');
  text(ctx, 'Brzuszek pełny, wszystkie krainy przemierzone.', VIEW_W / 2, 90, 15, '#3a2a5a', 'center', 'rgba(255,255,255,0.8)');
  text(ctx, `Punkty: ${score}`, VIEW_W / 2, 125, 22);
  text(ctx, newRecord ? 'Nowy rekord!' : `Rekord: ${best}`, VIEW_W / 2, 155, 16, newRecord ? '#ff8fb8' : '#fff');
  if (Math.sin(t * 4) > -0.3) text(ctx, 'Enter / Spacja – menu', VIEW_W / 2, 340, 13, '#3a2a5a', 'center', 'rgba(255,255,255,0.8)');
}

// ---------------------------------------------------------------- HUD

function drawHUD(ctx, g) {
  const L = LEVELS[g.levelIndex];
  panel(ctx, 8, 8, 236, 46);
  drawFishTreat(ctx, 26, 23, false, g.t);
  text(ctx, `${g.cat.def.name} · smaczki ${g.collected}/${L.required}`, 42, 23, 14, '#fff', 'left', null);
  text(ctx, `Punkty ${g.score}   ·   ${L.name}`, 18, 42, 11, '#d8d2f0', 'left', null);
  if (Sfx.muted) text(ctx, 'dźwięk wył. (M)', 252, 23, 10, '#d8d2f0', 'left');

  if (g.diarrhea > 0) {
    const shake = Math.sin(g.t * 40) * 1.5;
    panel(ctx, VIEW_W / 2 - 150, 62, 300, 48, 'rgba(60,90,20,0.75)');
    text(ctx, 'Sraczka! Biegnij do kuwety!', VIEW_W / 2 + shake, 78, 17, '#e9ffb0');
    const frac = Math.max(0, g.diarrhea / DIARRHEA_TIME);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(VIEW_W / 2 - 130, 94, 260, 8);
    ctx.fillStyle = frac > 0.3 ? '#c9f59a' : '#ff9a7a';
    ctx.fillRect(VIEW_W / 2 - 130, 94, 260 * frac, 8);
    text(ctx, Math.ceil(g.diarrhea) + ' s', VIEW_W / 2 + 145, 98, 11, '#fff', 'left');

    // strzałka na krawędzi ekranu, gdy kuwety nie widać
    const lit = g.targetLitter;
    if (lit) {
      const sx = lit.x + lit.w / 2 - g.cam.x;
      const sy = lit.y - g.cam.y;
      if (sx < 0 || sx > VIEW_W) {
        const right = sx > VIEW_W;
        const ax = right ? VIEW_W - 24 : 24;
        const ay = Math.max(130, Math.min(VIEW_H - 40, sy));
        const pulse = Math.sin(g.t * 10) * 4;
        ctx.save();
        ctx.translate(ax + (right ? pulse : -pulse), ay);
        if (!right) ctx.scale(-1, 1);
        ctx.fillStyle = '#ffe36b';
        ctx.strokeStyle = '#6b4a00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 0); ctx.lineTo(-2, -13); ctx.lineTo(-2, -6); ctx.lineTo(-14, -6);
        ctx.lineTo(-14, 6); ctx.lineTo(-2, 6); ctx.lineTo(-2, 13); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
        text(ctx, 'kuweta', ax, ay + 22, 10, '#ffe36b');
      }
    }
  }
}
