// Czy wszystko da się zebrać? Przeszukuje krainę prawdziwą fizyką gry, kotem BEZ umiejętności
// (umiejętności tylko dodają możliwości, więc wynik dotyczy każdego kota). Stworki są pomijane.
// node narzedzia/testy/osiagalnosc.js [numer krainy 1..6]   – bez numeru: wszystkie naraz, równolegle
const only = +process.argv[2];
if (!only) {
  const { spawn } = require('child_process');
  let bad = 0;
  for (let i = 1; i <= 6; i++) spawn(process.execPath, [__filename, i], { stdio: 'inherit' }).on('exit', c => { if (c) { bad = 1; process.exitCode = 1; } });
} else {
  const { G, Input, CATS, loadLevel, overlap, STEP, Crumble, Mover } = require('./atrapa.js');
  const li = only - 1;
  G.catIndex = 0; loadLevel(li);
  const L = G.level, c = G.cat, T = 32;
  c.def = { ...c.def, ability: null };
  c.animate = () => {};
  const allMovers = L.platforms.filter(p => p instanceof Mover), still = L.platforms.filter(p => !(p instanceof Mover));
  let movers = [];
  const crumbles = L.platforms.filter(p => p instanceof Crumble);
  const targets = [...G.treats.filter(t => !t.rotten).map(o => ({ o, s: 'T' })), ...G.golds.map(o => ({ o, s: 'Z' + (o.n + 1) }))];
  if (G.goldLitter) targets.push({ o: G.goldLitter, s: 'G' });
  const escape = !!G.goldLitter;
  // czoło chmury w chwili t (bez pchania ekranu przez kota)
  const front = [0]; if (escape) { let s = 0; for (let t = 0; t < 90; t += 0.1) { if (t > 1.4) s += 0.1 * c.phys.speed * (0.58 + 0.16 * Math.min(1, s / L.pxW)); front.push(s); } }
  const near = x => movers.some(m => Math.abs(x - m.x0 - m.mx / 2) < Math.abs(m.mx) / 2 + 260);
  const key = n => [Math.round(n.x / (escape ? 16 : 11)), Math.round(n.y / 8), Math.sign(Math.round(n.vx / 100)), near(n.x) ? Math.floor(n.t % movers[0].time / 0.8) : 0].join();
  const setPlatforms = t => { for (const m of movers) { m.t = t; m.x = m.x0; m.update(0); m.dx = 0; m.prevY = m.y; } for (const k of crumbles) { k.shake = 0; k.gone = 0; } };
  const acts = [];
  const cuts = L.winds.length ? [0.12, 0.3, 0.6, 1.4, 2.4] : [0.12, 0.3, 0.55];
  for (const d of [1, -1, 0]) {
    acts.push({ d, hold: 0, run: 0.09 });
    for (const hold of [0.05, 0.18, 9]) { acts.push({ d, hold, cut: 9 }); for (const cut of cuts) for (const e of [1, 0, -1]) if (e !== d) acts.push({ d, hold, cut, e }); }
  }
  const wait = { d: 0, hold: 0, run: 0.6 };
  // Odcinki od kamienia do kamienia: z każdego trzeba dojść do następnego i zebrać wszystko po drodze.
  // Ucieczka jest jednym odcinkiem, bo liczy się w niej łączny czas.
  const pts = [L.spawn, ...(escape ? [] : G.runes.map(r => r.spawn))];
  let sims = 0;
  const t0 = Date.now(), stuck = [];
  // Najpierw bez ruchomych płyt (szybko); płyty – z fazą ruchu w stanie – tylko, gdy czegoś brakuje.
  pts.forEach((sp0, pi) => {
  const next = pts[pi + 1], end = next ? next.x : L.pxW;
  const mine = targets.filter(q => q.o.x >= (pi ? sp0.x : 0) && q.o.x < end);
  let reached = !next;
  for (const ms of [[], allMovers.filter(m => m.x0 > sp0.x - 320 && m.x0 < end + 200)]) {
  if (reached && mine.every(q => q.at !== undefined)) break;
  movers = ms; L.platforms = [...still, ...ms];
  const start = { x: sp0.x - c.w / 2, y: sp0.y - c.h, vx: 0, t: 0 };
  // kolejka po czasie dotarcia (kubełki co 0,1 s)
  const Q = [[start]]; const seen = new Set();
  for (let b = 0; b < Q.length; b++) for (let qi = 0; Q[b] && qi < Q[b].length; qi++) {
    const n = Q[b][qi], k = key(n);
    if (seen.has(k)) continue; seen.add(k);
    if ((reached && mine.every(q => q.at !== undefined)) || Date.now() - t0 > 55000) { b = Q.length; break; }
    for (const a of movers.length ? [...acts, wait] : acts) {
      c.x = n.x; c.y = n.y; c.vx = n.vx; c.vy = 0; c.onGround = true; c.ride = null; c.jumpBuf = 0; c.coyote = 0.1; c.launched = false;
      setPlatforms(n.t); sims++;
      if (a.hold) { Input.pressed.jump = true; }
      let t = 0, dead = false;
      const lim = a.run || (L.winds.length ? 5 : 2.6);
      for (let i = 0; t < lim; i++) {
        const d = a.run || t < a.cut ? a.d : a.e;
        Input.held.right = d > 0; Input.held.left = d < 0; Input.held.jump = t < a.hold;
        for (const p of L.platforms) p.update(STEP);
        c.update(STEP, L); Input.pressed.jump = false; t += STEP;
        for (const sp of G.springs) if (c.vy > 0 && c.prevBottom <= sp.y + 8 && overlap(c, sp)) { c.y = sp.y - c.h; c.vy = -Math.sqrt(2 * c.phys.gravity * (c.phys.jumpTiles + 3) * T); c.launched = true; c.onGround = false; }
        if (c.y > L.pxH || L.hazards.some(h => overlap(c.hurt, h))) { dead = true; break; }
        if (escape && c.cx < front[Math.min(front.length - 1, Math.floor((n.t + t) * 10))] + 14) { dead = true; break; }
        if (i % 3 === 0) for (const q of targets) if (q.at === undefined && overlap(c, q.o)) q.at = n.t + t;
        if (!a.run && c.onGround) break;
      }
      if (dead || !c.onGround) continue;
      if (next && c.cx >= next.x - 6) reached = true;
      if (c.cx > end + 260 || c.cx < sp0.x - 420) continue;
      const m = { x: c.x, y: c.y, vx: c.vx, t: n.t + t };
      if (!seen.has(key(m))) { const at = Math.floor(m.t * 10); while (Q.length <= at) Q.push([]); Q[at].push(m); }
    }
  }
  }
  if (!reached) stuck.push(pi + 1);
  });
  const miss = targets.filter(q => q.at === undefined);
  const extra = escape ? ` | najszybciej do kuwety: ${(targets.find(q => q.s === 'G').at || 0).toFixed(1)} s, chmura dociera po ${(front.findIndex(s => s + 14 > G.goldLitter.x) / 10).toFixed(1)} s` : '';
  console.log(`${miss.length || stuck.length ? 'BŁĄD' : 'OK  '} kraina ${only}: osiągalne ${targets.length - miss.length}/${targets.length}${miss.length ? ', brakuje ' + miss.map(q => q.s + '@kol' + Math.floor(q.o.x / T)).join(' ') : ''}${stuck.length ? ', nieprzechodnie odcinki: ' + stuck : ''}${extra} (${sims} prób, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exitCode = miss.length || stuck.length ? 1 : 0;
}
