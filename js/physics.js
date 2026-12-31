// Kafelki, wczytywanie mapy i kolizje prostokątów (AABB).

const TILE = 32;
const DIARRHEA_TIME = 5; // ile sekund ma kot na dobiegnięcie do kuwety
const VIEW_W = 640;
const VIEW_H = 360;

// Zamienia mapę ASCII z levels.js na obiekt poziomu.
function parseLevel(def, index) {
  const rows = def.map;
  const h = rows.length;
  const w = Math.max(...rows.map(r => r.length));
  const level = {
    index: def.land ?? index, def, w, h,      // index = zestaw grafiki (bgN, tileN, THEMES)
    sekcja: def.sekcja ?? def.land ?? index,  // sekcja = wielkość kota i grzybków, runa
    pxW: w * TILE, pxH: h * TILE,
    solid: new Uint8Array(w * h),
    ice: new Uint8Array(w * h),               // pola pokryte lodem (I): twarde i śliskie
    hazards: [], spawn: null, objects: [], platforms: [], winds: [], stalactites: [], gates: [], rainbows: [], orbs: [], night: false, nightK: 0,
  };
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const ch = rows[r][c] || '.';
      const x = c * TILE;
      const y = r * TILE;
      switch (ch) {
        case '#': level.solid[r * w + c] = 1; break;
        case 'I': level.solid[r * w + c] = level.ice[r * w + c] = 1; break;
        case 'V': level.stalactites.push({ c, r }); break;
        case '^': level.hazards.push({ kind: 'thorns', c, r, x: x + 3, y: y + 16, w: TILE - 6, h: 16 }); break;
        case '~': level.hazards.push({ kind: 'puddle', c, r, x: x + 2, y: y + 22, w: TILE - 4, h: 10 }); break;
        case '=': {                                   // sąsiednie pola = jedna krusząca się platforma
          const last = level.platforms[level.platforms.length - 1];
          if (c > 0 && rows[r][c - 1] === '=') last.w += TILE;
          else level.platforms.push(new Crumble({ c, r, w: 1 }, level.index));
          break;
        }
        case 'P': level.spawn = { x: x + TILE / 2, y: y + TILE }; break;
        default:
          if ('TXKRWMSZGB'.includes(ch)) level.objects.push({ ch, c, r, x, y });
      }
    }
  }
  for (const m of def.movers || []) level.platforms.push(new Mover(m, level.index));
  for (const d of def.logs || []) level.platforms.push(new Log(d));
  for (const d of def.leaves || []) level.platforms.push(new Leaf(d));
  for (const d of def.blinks || []) level.platforms.push(new Blink(d));
  for (const d of def.books || []) level.platforms.push(new FlyBook(d));
  for (const d of def.wheels || []) for (let i = 0; i < d.n; i++) level.platforms.push(new Cog(d, i, level.index));
  for (const d of def.puffs || []) level.platforms.push(new Puff(d));
  for (const d of def.balloons || []) level.platforms.push(new Balloon(d));
  level.rainbows = (def.rainbows || []).map(d => new Rainbow(d));
  level.platforms.push(...level.rainbows);
  for (const d of def.swings || []) level.platforms.push(new Swing(d));
  for (const d of def.stars || []) level.platforms.push(new FallStar(d));
  for (const d of def.dusks || []) level.platforms.push(new DuskSlab(d, level));   // platformy dnia i nocy
  level.orbs = (def.orbs || []).map(d => new DuskOrb(d));
  for (const d of def.gates || []) level.gates.push(new Gate(d));
  level.stalactites = level.stalactites.map(d => new Stalactite(d));
  level.platforms.push(...level.stalactites);     // po upadku można na nich stanąć
  for (const d of def.winds || []) level.winds.push(new Wind(d));
  // sąsiednie ciernie (kałuże) w jednym rzędzie tworzą jedno pnącze (bagno) – rysuje je pierwsze pole grupy
  let prev = null;
  for (const hz of level.hazards) {
    if (prev && prev.kind === hz.kind && prev.r === hz.r && prev.c === hz.c - 1) { hz.head = prev.head; hz.head.runLen++; }
    else { hz.head = hz; hz.runLen = 1; }
    prev = hz;
  }
  if (!level.spawn) level.spawn = { x: TILE * 2, y: TILE * 2 };
  return level;
}

function isSolid(level, tx, ty) {
  if (tx < 0 || tx >= level.w) return true; // niewidzialne ściany po bokach
  if (ty < 0 || ty >= level.h) return false;
  return level.solid[ty * level.w + tx] === 1;
}

// Czy kotek stoi na lodzie (środek lub choć jedna łapka).
function onIce(level, b) {
  const r = Math.floor((b.y + b.h + 2) / TILE);
  if (r < 0 || r >= level.h) return false;
  const at = x => { const c = Math.floor(x / TILE); return c >= 0 && c < level.w ? r * level.w + c : 0; };
  return level.ice[at(b.x + b.w / 2)] === 1;
}

// Ziemia albo zamknięta brama.
function blocked(level, tx, ty) { return isSolid(level, tx, ty) || (level.gates.length > 0 && gateAt(level, tx, ty)); }

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Przesuwa ciało o (vx, vy)*dt, osobno w osi X i Y, zatrzymując na ścianach.
// Ustawia body.onGround oraz zwraca, czy uderzyło w ścianę w poziomie.
function moveBody(level, b, dt) {
  let hitWall = false;

  // --- oś X ---
  b.x += b.vx * dt;
  {
    const top = Math.floor(b.y / TILE);
    const bot = Math.floor((b.y + b.h - 0.01) / TILE);
    if (b.vx > 0) {
      const tx = Math.floor((b.x + b.w - 0.01) / TILE);
      for (let ty = top; ty <= bot; ty++) {
        if (blocked(level, tx, ty)) { b.x = tx * TILE - b.w; b.vx = 0; hitWall = true; break; }
      }
    } else if (b.vx < 0) {
      const tx = Math.floor(b.x / TILE);
      for (let ty = top; ty <= bot; ty++) {
        if (blocked(level, tx, ty)) { b.x = (tx + 1) * TILE; b.vx = 0; hitWall = true; break; }
      }
    }
  }

  // --- oś Y ---
  b.y += b.vy * dt;
  b.onGround = false;
  {
    const left = Math.floor(b.x / TILE);
    const right = Math.floor((b.x + b.w - 0.01) / TILE);
    if (b.vy > 0) {
      const ty = Math.floor((b.y + b.h - 0.01) / TILE);
      for (let tx = left; tx <= right; tx++) {
        if (blocked(level, tx, ty)) { b.y = ty * TILE - b.h; b.vy = 0; b.onGround = true; break; }
      }
    } else if (b.vy < 0) {
      const ty = Math.floor(b.y / TILE);
      for (let tx = left; tx <= right; tx++) {
        if (blocked(level, tx, ty)) { b.y = (ty + 1) * TILE; b.vy = 0; break; }
      }
    }
  }
  return hitWall;
}

// Czy pod danym punktem (x, y) jest grunt – używane przez grzybki, by nie spadały z krawędzi.
function groundBelow(level, x, y) {
  return blocked(level, Math.floor(x / TILE), Math.floor((y + 2) / TILE));
}
