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
  // sekcja Zaczarowany Las, poziomy 2–5 (poziom 1 = wpis pierwszy)
  { kind: 'forest', sky: ['#0f3a3c', '#4fb08e'], far: '#1c5450', near: '#0f3533', particle: '#b8ffe0', ciemno: 0.45,
    ground: '#23474a', groundDark: '#173437', top: '#2f9a70', topLight: '#6fe0a0' },
  { kind: 'forest', sky: ['#c98a2c', '#ffe08a'], far: '#8a6a3a', near: '#57401f', particle: '#ffb45a',
    ground: '#4a3c2e', groundDark: '#33291f', top: '#d39a1e', topLight: '#ffd34a' },
  { kind: 'forest', sky: ['#4a3a8a', '#a58ae0'], far: '#4c3f86', near: '#2c2456', particle: '#f3c8ff', ciemno: 0.5,
    ground: '#3a3450', groundDark: '#28233a', top: '#a565b8', topLight: '#dd9ae6' },
  { kind: 'forest', sky: ['#0a2348', '#2470b0'], far: '#123a68', near: '#0a2344', particle: '#9fe8ff', ciemno: 0.6,
    ground: '#1c3a5e', groundDark: '#122844', top: '#1f95ae', topLight: '#4fd4e8' },
  // sekcja Kryształowe Jaskinie, poziomy 2–5: Lodowa Komora, Świecące Ogrody, Bursztynowa Kopalnia, Głębiny
  { kind: 'cave', sky: ['#0d2f78', '#5cc4f5'], far: '#14408c', near: '#0c2a60', particle: '#e6faff', ciemno: 0.4,
    ground: '#1f3a78', groundDark: '#142858', top: '#9fd4f5', topLight: '#e8f8ff' },
  { kind: 'cave', sky: ['#2a1560', '#a06ae8'], far: '#3a2080', near: '#241250', particle: '#ffb0f5', ciemno: 0.55,
    ground: '#2c2458', groundDark: '#1e183f', top: '#8a48c8', topLight: '#c98af0' },
  { kind: 'cave', sky: ['#4a2a18', '#e09a3c'], far: '#6a4020', near: '#3f2614', particle: '#ffe08a',
    ground: '#55403a', groundDark: '#3a2a28', top: '#d88a1e', topLight: '#ffc04a' },
  { kind: 'cave', sky: ['#101c4a', '#c03a40'], far: '#241c50', near: '#140f30', particle: '#ff9a7a', ciemno: 0.65,
    ground: '#1c2048', groundDark: '#121532', top: '#8a2a58', topLight: '#d84a70' },
  // sekcja Ruiny Zamku, poziomy 2–5: Zarośnięty Dziedziniec, Ogrody Czarodzieja, Podniebne Zegary, Ucieczka przy Pełni
  { kind: 'ruins', sky: ['#4a9ae0', '#e0f0fa'], far: '#6a8a9a', near: '#3a5a4a', particle: '#fff6c0',
    ground: '#5e4a48', groundDark: '#443534', top: '#8aa82a', topLight: '#d8e04a' },
  { kind: 'ruins', sky: ['#8a90e8', '#ffd8d0'], far: '#8a7aa8', near: '#4a4a5a', particle: '#ffb8f0',
    ground: '#5e4a50', groundDark: '#44353c', top: '#8aa82a', topLight: '#d8e04a' },
  { kind: 'ruins', sky: ['#8a4a98', '#ffb060'], far: '#6a4a80', near: '#3a2a48', particle: '#ffd08a',
    ground: '#584452', groundDark: '#40303c', top: '#a89a28', topLight: '#e8d048' },
  { kind: 'ruins', sky: ['#141a58', '#6a6ad0'], far: '#2a2f78', near: '#181c48', particle: '#a8e8ff', ciemno: 0.6,
    ground: '#4e4048', groundDark: '#382e34', top: '#7a9a28', topLight: '#c8dc4a' },
  // sekcja Zamek w Chmurach, poziomy 2–5: Puszyste Ogrody, Tęczowe Mosty, Balonowy Port, Ucieczka przez Śnieżycę
  { kind: 'clouds', sky: ['#3fd0c8', '#c8f8f0'], far: '#7ab8c8', near: '#e8fffa', particle: '#ffd0ff',
    ground: '#2c3f8c', groundDark: '#1e2c66', top: '#6ab82a', topLight: '#b0f04a' },
  { kind: 'clouds', sky: ['#2f7ae8', '#cfe4ff'], far: '#8aa8d8', near: '#f0f6ff', particle: '#fff6b0',
    ground: '#34447c', groundDark: '#24305c', top: '#7ac02a', topLight: '#d0f04a' },
  { kind: 'clouds', sky: ['#4a3ac0', '#ffb8a0'], far: '#8a6ac0', near: '#e0b8e8', particle: '#ffe0a0',
    ground: '#4a3358', groundDark: '#33223f', top: '#d8702a', topLight: '#ffb04a' },
  { kind: 'clouds', sky: ['#0a1440', '#3a4aa8'], far: '#26358a', near: '#4a5ab0', particle: '#e8f4ff', ciemno: 0.6,
    ground: '#22388c', groundDark: '#162560', top: '#8aa8e8', topLight: '#e0ecff' },
  // sekcja Kraina Zachodzącego Słońca, poziomy 2–5: Huśtawki o Zmierzchu, Deszcz Gwiazd, Słońce i Księżyc, Ucieczka przed Nocą
  { kind: 'sunset', sky: ['#b0489c', '#ffb070'], far: '#8a3f98', near: '#4a2358', particle: '#ffe0a0', ciemno: 0.3,
    ground: '#4a2f4c', groundDark: '#332038', top: '#b89a90', topLight: '#ffd8b0' },
  { kind: 'sunset', sky: ['#0a5a8a', '#a0ecc0'], far: '#2f7a98', near: '#16465e', particle: '#fff6b8', ciemno: 0.35,
    ground: '#3a3a5c', groundDark: '#272845', top: '#2f9a6a', topLight: '#8ae89a' },
  { kind: 'sunset', sky: ['#c86a30', '#ffc860'], far: '#a0603a', near: '#5a3428', particle: '#fff0b0',
    ground: '#473a44', groundDark: '#312833', top: '#5a9a6a', topLight: '#d8e07a' },
  { kind: 'sunset', sky: ['#08124a', '#4a50c8'], far: '#262c8a', near: '#141860', particle: '#d8e0ff', ciemno: 0.6,
    ground: '#2a2a6c', groundDark: '#1c1c4e', top: '#1f8a9a', topLight: '#5fe0e0' },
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
  // cień na pionowych ścianach (krainy bez puszystych brzegów) – ziemia nabiera głębi
  if (!th.roundEnds) {
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (!isSolid(level, c, r)) continue;
        const x = c * TILE, y = r * TILE;
        for (const side of [-1, 1]) {
          if (isSolid(level, c + side, r)) continue;
          const e = side < 0 ? x : x + TILE;
          const g = ctx.createLinearGradient(e, 0, e - side * 14, 0);
          g.addColorStop(0, 'rgba(5,3,18,0.6)'); g.addColorStop(1, 'rgba(5,3,18,0)');
          ctx.fillStyle = g;
          ctx.fillRect(side < 0 ? x : x + TILE - 14, y, 14.5, TILE + 0.5);
        }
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

// Lodowa skorupa na polach I: szklisty wierzch, odblaski i sople na brzegach.
function drawIce(ctx, level, camX, t) {
  const c0 = Math.max(0, Math.floor(camX / TILE)), c1 = Math.min(level.w - 1, Math.floor((camX + VIEW_W) / TILE));
  for (let r = 0; r < level.h; r++) for (let c = c0; c <= c1; c++) {
    if (!level.ice[r * level.w + c]) continue;
    const x = c * TILE, y = r * TILE, ice = q => q >= 0 && q < level.w && level.ice[r * level.w + q];
    const g = ctx.createLinearGradient(0, y - 2, 0, y + 20);
    g.addColorStop(0, 'rgba(245,255,255,1)'); g.addColorStop(0.16, 'rgba(120,245,255,0.98)'); g.addColorStop(0.6, 'rgba(40,190,235,0.9)'); g.addColorStop(1, 'rgba(30,120,210,0.35)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y - 1.5); ctx.lineTo(x + TILE + 0.5, y - 1.5); ctx.lineTo(x + TILE + 0.5, y + 13);
    for (let i = 4; i >= 0; i--) ctx.lineTo(x + i * 8 - 4, y + (i % 2 ? 12 : 17 + hash(c * 5 + i) * 9));      // nierówne zacieki
    ctx.lineTo(x, y + 13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.3;
    const k = hash(c * 3) * 12;
    ctx.beginPath(); ctx.moveTo(x + 5 + k, y + 8); ctx.lineTo(x + 10 + k, y + 3); ctx.moveTo(x + 9 + k, y + 9); ctx.lineTo(x + 15 + k, y + 3); ctx.stroke();
    for (const s of [-1, 1]) if (!ice(c + s) && !isSolid(level, c + s, r)) {                                   // sople na krawędzi
      const e = s < 0 ? x : x + TILE;
      ctx.fillStyle = 'rgba(205,243,255,0.9)';
      for (const [o, l] of [[1, 15], [6, 9]]) { ctx.beginPath(); ctx.moveTo(e - s * o + 3, y + 2); ctx.lineTo(e - s * o - 3, y + 2); ctx.lineTo(e - s * o, y + 6 + l); ctx.fill(); }
    }
    const p = (t * 0.5 + hash(c * 7)) % 1;                                                                    // iskierka
    if (p < 0.35) { const a = Math.sin(p / 0.35 * Math.PI), px = x + hash(c) * 28 + 2; ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(px - 3 * a, y + 3, 6 * a, 1); ctx.fillRect(px - 0.5, y + 3.5 - 3 * a, 1, 6 * a); }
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

// Menu główne stoi między drzewem a księżycem, pozostałe listy pośrodku.
const MENU_CX = 378;
const menuCenter = top => (top === MAIN_MENU_TOP ? MENU_CX : VIEW_W / 2);
function menuBoxes(n, top, w = 240, h = 28, gap = 6) {
  const x = menuCenter(top) - w / 2;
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
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, active ? 18 : 16, active ? '#ffe36b' : '#f3f0ff');
  });
}

function menuHit(tap, n, top) {
  return menuBoxes(n, top).findIndex(b => tap.x >= b.x && tap.x <= b.x + b.w && tap.y >= b.y && tap.y <= b.y + b.h);
}

const MAIN_MENU_TOP = 148;
function mainMenuLabels() {
  return ['Graj', 'Odznaki', 'Jak grać', 'Opcje'];
}

// Nocna polana z drzewem smaczków i kocim księżycem (menu i zakończenie). Kule i księżyc delikatnie pulsują.
const MENU_ORBS = [[71, 54, 20], [181, 91, 18], [263, 100, 18], [108, 136, 18]];
function drawMenuScene(ctx, t) {
  const img = Assets.get('bg_menu');
  if (!img) { drawBackground(ctx, 0, t * 20, 0, t); drawGroundStrip(ctx, 0, 298); return; }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, 0, 0, VIEW_W, VIEW_H);
  glow(ctx, 555, 78, 96, '255,225,150', 0.16 + Math.sin(t * 0.9) * 0.07);
  MENU_ORBS.forEach(([x, y, r], i) => glow(ctx, x, y, r * 2.1, '255,190,80', 0.24 + Math.sin(t * 1.7 + i * 1.9) * 0.16));
  glow(ctx, 209, 124, 34, '120,255,90', 0.28 + Math.sin(t * 5) * 0.1 + Math.sin(t * 2.3) * 0.1);   // zepsuta mruga niespokojnie
  for (let i = 0; i < 16; i++) {                                                                  // mrugające gwiazdy
    const a = Math.max(0, Math.sin(t * (0.8 + hash(i) * 1.4) + i * 2.1));
    ctx.fillStyle = `rgba(230,238,255,${a * 0.8})`;
    ctx.fillRect(300 + hash(i + 5) * 180, 12 + hash(i + 11) * 190, 1.5, 1.5);
  }
}

function drawMenu(ctx, t, best, sel) {
  drawMenuScene(ctx, t);

  const wob = Math.sin(t * 2) * 2;
  text(ctx, 'Kotek zje smaczki,', MENU_CX, 36 + wob, 27, '#ffe9a8');
  text(ctx, 'czy dostanie sraczki', MENU_CX, 70 - wob, 26, '#c9f59a');
  if (best) text(ctx, `Rekord ${best}   ·   gwiazdki ${Save.totalStars()}/${Save.maxStars()}   ·   złote rybki ${Save.totalGold()}/${Save.maxGold()}`, VIEW_W / 2, 325, 12, '#ffe36b');

  drawMenuList(ctx, mainMenuLabels(), sel, MAIN_MENU_TOP, t);

  // koty po bokach, żeby nie zasłaniały opcji
  CATS.forEach((def, i) => {
    const x = [70, 570, 150][i];
    const hop = Math.max(0, Math.sin(t * 3 + i * 2)) * 8;
    drawCat(ctx, def, x, 302 - hop, 52, i === 1 ? -1 : 1, hop > 1 ? 'jump' : 'stand', t * 3 + i);
  });

  text(ctx, '↑ ↓ – wybór   ·   Enter / Spacja – zatwierdź   ·   F – pełny ekran', VIEW_W / 2, 344, 12, '#f3f0ff');
}

function drawHelp(ctx, t) {
  drawBackground(ctx, 0, 100 + t * 10, 0, t);
  ctx.fillStyle = 'rgba(10,8,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Jak grać', VIEW_W / 2, 36, 28, '#ffe9a8');
  const lines = [
    ['Sterowanie', '#ffe36b'],
    ['← → lub A D – bieg   ·   Spacja / ↑ / W – skok (dłużej = wyżej)', '#fff'],
    ['P lub Esc – pauza   ·   M – dźwięk   ·   F – pełny ekran   ·   działa też pad i dotyk', '#fff'],
    ['Shift – Szprotek: zryw, usypia grzybki   ·   Fuzia: stop, czas!   ·   Kłaczek: przytrzymaj skok', '#d9c2ff'],
    ['Zasady', '#ffe36b'],
    ['Zbierz wymaganą liczbę smaczków – kotek przejdzie dalej, a po całej krainie urośnie.', '#fff'],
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
    text(ctx, def.name, x, 278, active ? 24 : 19, active ? '#ffe36b' : '#e8e4f5');
    text(ctx, def.trait, x, 300, 12, active ? '#fff' : '#bdb6d6');
  });

  text(ctx, '← → wybór   ·   Enter / Spacja – start', VIEW_W / 2, 330, 14);
}

function selectHit(tap) {
  for (let i = 0; i < SELECT_X.length; i++) {
    if (Math.abs(tap.x - SELECT_X[i]) < 70 && tap.y > 120 && tap.y < 305) return i;
  }
  return -1;
}

// „Zaczarowany Las · poziom 2 z 5”, a w krainie z jednym poziomem: „Kraina 2 z 5”.
function levelLabel(i) {
  const s = LEVELS[i].sekcja, list = levelsOf(s);
  return list.length > 1 ? `${SECTIONS[s]}   ·   poziom ${list.indexOf(i) + 1} z ${list.length}` : `Kraina ${s + 1} z ${SECTIONS.length}`;
}

function drawCard(ctx, t, levelIndex, def) {
  const L = LEVELS[levelIndex];
  const land = L.land ?? levelIndex;
  drawBackground(ctx, land, t * 15, 40, t);
  ctx.fillStyle = 'rgba(10,8,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, levelLabel(levelIndex), VIEW_W / 2, 60, 18, '#cfc8ee');
  text(ctx, L.name, VIEW_W / 2, 100, 36, '#ffe9a8');
  text(ctx, L.subtitle, VIEW_W / 2, 140, 14, '#ece8ff');
  drawCat(ctx, def, VIEW_W / 2, 235, CAT_SIZES[L.sekcja] * TILE * 1.6, 1, 'stand', t * 2);
  text(ctx, L.escape ? `${def.name}: dobiegnij do Złotej Kuwety!` : `${def.name}: zbierz ${L.required} smaczków`, VIEW_W / 2, 265, 20, '#fff');
  if (levelIndex === 0) {
    text(ctx, 'Zielone, śmierdzące smaczki są zepsute – grożą sraczką!', VIEW_W / 2, 295, 13, '#c9f59a');
    text(ctx, `Wtedy masz tylko ${DIARRHEA_TIME} sekund, żeby dobiec do kuwety!`, VIEW_W / 2, 313, 13, '#c9f59a');
  }
  if (Math.sin(t * 4) > -0.3) text(ctx, 'Enter / Spacja – dalej', VIEW_W / 2, 342, 13, '#ffe36b');
}

const PAUSE_MENU_TOP = 150;
function pauseLabels() {
  return ['Graj dalej', 'Zacznij poziom od nowa', 'Opcje', 'Mapa krain'];
}

function drawPause(ctx, sel, t) {
  ctx.fillStyle = 'rgba(10,8,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Pauza', VIEW_W / 2, 95, 40, '#ffe9a8');
  drawMenuList(ctx, pauseLabels(), sel, PAUSE_MENU_TOP, t);
  text(ctx, '↑ ↓ – wybór   ·   Enter / Spacja – zatwierdź   ·   P / Esc – graj dalej', VIEW_W / 2, 310, 12);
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

// ---------------------------------------------------------------- HUD

function drawHUD(ctx, g) {
  const L = LEVELS[g.levelIndex];
  if (L.escape) { drawEscapeHUD(ctx, g); return; }
  panel(ctx, 8, 8, 236, 46);
  drawFishTreat(ctx, 26, 23, false, g.t);
  // złote rybki krainy i czas
  panel(ctx, 250, 8, 86, 24);
  g.golds.forEach((f, i) => { ctx.save(); ctx.translate(268 + i * 25, 20); drawGoldIcon(ctx, 20, f.taken || f.found); ctx.restore(); });
  panel(ctx, 342, 8, 52, 24);
  text(ctx, clock(g.levelTime), 368, 20, 12, g.levelTime <= L.par ? '#c9f59a' : '#d8d2f0', 'center', null);
  text(ctx, `${g.cat.def.name} · smaczki ${g.collected}/${L.required}`, 42, 23, 14, '#fff', 'left', null);
  text(ctx, `Punkty ${g.score}   ·   ${L.name}`, 18, 42, 11, '#d8d2f0', 'left', null);
  if (Sfx.muted) text(ctx, 'dźwięk wył. (M)', 402, 20, 10, '#d8d2f0', 'left');

  if (g.diarrhea > 0) {
    const shake = Math.sin(g.t * 40) * 1.5;
    const stopped = timeStopped();
    panel(ctx, VIEW_W / 2 - 150, 62, 300, 48, stopped ? 'rgba(70,30,120,0.8)' : 'rgba(60,90,20,0.75)');
    text(ctx, stopped ? 'Czas stoi! Do kuwety!' : 'Sraczka! Biegnij do kuwety!', VIEW_W / 2 + (stopped ? 0 : shake), 78, 17, stopped ? '#ecd0ff' : '#e9ffb0');
    const frac = Math.max(0, g.diarrhea / DIARRHEA_TIME);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(VIEW_W / 2 - 130, 94, 260, 8);
    ctx.fillStyle = stopped ? '#c98bff' : frac > 0.3 ? '#c9f59a' : '#ff9a7a';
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
