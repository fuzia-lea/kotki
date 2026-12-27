// Zatrzymanie czasu (moc Fuzi): fala, wyblakły świat, gwiezdny pył, magiczny zegar i powidoki.
// G.wave = { x, y, a, on } – miejsce rzucenia czaru, wiek fali w sekundach, on: czas staje / wraca.

const WAVE_SPEED = 1000, WAVE_FULL = 900;      // px/s i promień, od którego fala na pewno objęła cały ekran
const timeStopped = () => !!(G.cat && G.cat.timeT > 0);

function stopTime() {
  const c = G.cat;
  G.wave = { x: c.cx, y: c.y + c.h / 2, a: 0, on: true };
  for (const p of G.particles) p.hold = true;       // pyłki zawisają w powietrzu
  burst(c.cx, c.y + c.h / 2, '#e2b8ff', 26, 190);
  shake(4);
  Sfx.timeStop();
  Music.setFrozen(true);
}

function resumeTime() {
  const c = G.cat;
  c.timeT = 0; c.timeCd = TIME_COOLDOWN;
  G.wave = { x: c.cx, y: c.y + c.h / 2, a: 0, on: false };
  for (const p of G.particles) p.hold = false;
  shake(2);
  Sfx.timeGo();
  Music.setFrozen(false);
}

function updateWave(dt) {
  if (!G.wave) return;
  G.wave.a += dt;
  if (!G.wave.on && G.wave.a * WAVE_SPEED > WAVE_FULL) G.wave = null;
}

// Rysowane po świecie, a przed kotkiem – dlatego tylko Fuzia zostaje w pełnym kolorze.
function drawStoppedWorld(ctx, camX, camY) {
  const w = G.wave, R = w.a * WAVE_SPEED;
  const x0 = camX - 8, y0 = camY - 8, W = VIEW_W + 16, H = VIEW_H + 16;
  const area = () => {
    ctx.beginPath();
    if (!w.on || R >= WAVE_FULL) ctx.rect(x0, y0, W, H);
    if (R < WAVE_FULL) { ctx.moveTo(w.x + R, w.y); ctx.arc(w.x, w.y, R, 0, Math.PI * 2); }
  };
  ctx.save();
  area(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(132,112,205,0.88)'; ctx.fill('evenodd');
  area(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(22,8,62,0.3)'; ctx.fill('evenodd');

  // gwiezdny pył zawieszony w powietrzu (przesuwa się wolniej niż świat)
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const deep = 0.4 + hash(i + 90) * 0.5;
    const sx = camX + (((hash(i) * 900 - camX * deep) % 660) + 660) % 660 - 10, sy = camY + hash(i + 40) * VIEW_H;
    const inside = Math.hypot(sx - w.x, sy - w.y) < R;
    if (inside !== w.on) continue;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(G.t * (1 + hash(i + 9) * 2) + i)), s = (1.5 + hash(i + 20) * 4) * (0.6 + a * 0.4);
    ctx.fillStyle = `rgba(${i % 3 ? '214,170,255' : '255,240,190'},${a})`;
    ctx.beginPath();                              // czteroramienna gwiazdka
    ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.2, sy - s * 0.2); ctx.lineTo(sx + s, sy); ctx.lineTo(sx + s * 0.2, sy + s * 0.2);
    ctx.lineTo(sx, sy + s); ctx.lineTo(sx - s * 0.2, sy + s * 0.2); ctx.lineTo(sx - s, sy); ctx.lineTo(sx - s * 0.2, sy - s * 0.2);
    ctx.fill();
  }

  // świetlista krawędź fali
  if (R < WAVE_FULL) {
    const rgb = w.on ? '196,110,255' : '255,226,150';
    [[26, 0.16], [12, 0.35], [4, 0.95]].forEach(([lw, a]) => {
      ctx.strokeStyle = `rgba(${rgb},${a})`; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(w.x, w.y, R, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.strokeStyle = `rgba(${rgb},0.4)`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w.x, w.y, R * 0.82, 0, Math.PI * 2); ctx.stroke();
  }
  if (w.a < 0.18) { ctx.fillStyle = `rgba(200,150,255,${0.4 * (1 - w.a / 0.18)})`; ctx.fillRect(x0, y0, W, H); }
  ctx.restore();
  drawTimeDial(ctx);
}

// Magiczny zegar za Fuzią: świetlny łuk i wskazówka pokazują, ile zostało zatrzymanego czasu.
function drawTimeDial(ctx) {
  const w = G.wave, c = G.cat;
  const q = w.on ? Math.min(1, w.a / 0.3) : 1 + w.a * 2.5;
  const alpha = w.on ? Math.min(1, w.a / 0.15) : 1 - w.a / 0.4;
  if (alpha <= 0) return;
  const k = c.timeT / TIME_STOP, hurry = w.on && c.timeT < 0.9;
  const r = (46 + c.S * 0.45) * (w.on ? 1 - Math.pow(1 - q, 3) + Math.sin(q * Math.PI) * 0.25 : q);
  const TOP = -Math.PI / 2;
  ctx.save();
  ctx.translate(c.cx, c.bottom - c.S * 0.45);
  ctx.globalAlpha = alpha * (hurry ? 0.65 + 0.35 * Math.sin(c.timeT * 28) : 1);
  glow(ctx, 0, 0, r * 1.35, '150,80,255', 0.5);
  ctx.strokeStyle = 'rgba(222,190,255,0.75)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.rotate(G.t * 0.35);                            // gwiazda z dwóch trójkątów wiruje w tarczy
  ctx.strokeStyle = 'rgba(200,150,255,0.35)';
  for (const o of [0, Math.PI]) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = o + i * Math.PI * 2 / 3; ctx.lineTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84); }
    ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const a = TOP + i * Math.PI / 6, r1 = r * (i % 3 ? 0.77 : 0.68);
    ctx.strokeStyle = '#f0dcff'; ctx.lineWidth = i % 3 ? 1.2 : 2.6;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84); ctx.stroke();
  }
  if (k > 0) {
    const end = TOP + k * Math.PI * 2, col = hurry ? '255,190,110' : '206,130,255';
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(${col},0.35)`; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, r, TOP, end); ctx.stroke();
    ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, 0, r, TOP, end); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(end) * r * 0.8, Math.sin(end) * r * 0.8); ctx.stroke();
    glow(ctx, Math.cos(end) * r, Math.sin(end) * r, 11, '255,240,200', 1);
  }
  ctx.restore();
}

// Jednobarwna, świetlista sylwetka z arkusza kota (powidoki i obwódka Fuzi).
const silhouettes = {};
function silhouette(name, color) {
  const img = Assets.get(name), key = name + color;
  if (!img) return null;
  if (silhouettes[key]) return silhouettes[key];
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, cv.width, cv.height);
  return (silhouettes[key] = cv);
}
