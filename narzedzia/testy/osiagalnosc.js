// Czy wszystko da się zebrać? Przeszukuje krainę prawdziwą fizyką gry, kotem BEZ umiejętności
// (umiejętności tylko dodają możliwości, więc wynik dotyczy każdego kota). Stworki są pomijane.
// node narzedzia/testy/osiagalnosc.js [numer poziomu 1..25]   – bez numeru: wszystkie poziomy, odcinkami, równolegle
const only = +process.argv[2];
if (!only) {
  const { spawn } = require('child_process');
  const { LEVELS } = require('./atrapa.js');
  // każdy odcinek (od kamienia do kamienia) to osobne zadanie; naraz najwyżej połowa wątków procesora
  const jobs = LEVELS.flatMap((l, i) => Array.from({ length: l.map.join('').split('R').length }, (_, k) => [i + 1, k + 1])
    .flatMap(a => {                                            // odcinek ucieczki z liśćmi lub migoczącymi kryształami: w czterech chwilach cyklu
      const runes = l.map.flatMap(r => [...r].flatMap((ch, c) => ch === 'R' ? [c] : [])).sort((p, q) => p - q);
      const from = a[1] > 1 ? runes[a[1] - 2] : 0, to = runes[a[1] - 1] ?? 1e9;
      const live = l.escape && [...l.leaves, ...l.blinks, ...l.wheels, ...l.swings, ...l.stars].find(d => d.c >= from && d.c < to);
      return live ? [0, 0.25, 0.5, 0.75].map(f => [...a, f * live.czas]) : [a];
    }));
  const n = Math.max(2, Math.min(8, require('os').cpus().length >> 1));
  const next = () => { const a = jobs.shift(); if (a) spawn(process.execPath, [__filename, ...a], { stdio: 'inherit' }).on('exit', c => { if (c) process.exitCode = 1; next(); }); };
  for (let k = 0; k < n; k++) next();
} else {
  const { G, Input, CATS, loadLevel, overlap, STEP, Crumble, Mover, Log, Leaf, Blink, FlyBook, Cog, Puff, Balloon, Swing, FallStar } = require('./atrapa.js');
  const li = only - 1;
  G.catIndex = 0; loadLevel(li);
  const L = G.level, c = G.cat, T = 32;
  c.def = { ...c.def, ability: null };
  c.animate = () => {};
  // liście, jak płyty, zależą tylko od czasu; kłody w każdej próbie startują wynurzone (toną w trakcie skoku)
  const moves = p => p instanceof Mover || p instanceof Leaf || p instanceof Blink || p instanceof Cog || p instanceof Swing || p instanceof FallStar;
  const allMovers = L.platforms.filter(moves), still = L.platforms.filter(p => !moves(p));
  const logs = L.platforms.filter(p => p instanceof Log);
  // bramy i książki pamiętają, co zrobił kot – ich stan jest częścią węzła (snap/restore), a w kluczu tylko te w pobliżu
  const books = L.platforms.filter(p => p instanceof FlyBook), gates = L.gates, bows = L.rainbows, puffs = L.platforms.filter(p => p instanceof Puff);
  const snap = () => [...gates.map(g => g.open), ...books.flatMap(b => [b.q, b.idle]), ...books.flatMap(b => [b.hold || 0, b.gone || 0]), ...bows.map(b => b.on), L.night ? 1 : 0];
  const restore = s => {
    L.night = !!(s && s[s.length - 1]); for (const o of L.orbs) o.armed = !overlap(c, o);
    gates.forEach((g, i) => { g.open = s ? s[i] : 0; g.pressed = null; });
    books.forEach((b, i) => { const k = gates.length + i * 2; b.reset(); if (s) { b.q = s[k]; b.idle = s[k + 1]; } b.x = b.x0; b.ridden = 0; const d = b.idle; b.update(0); b.idle = d; b.dx = 0; b.prevY = b.y; if (s && b instanceof Balloon) { b.hold = s[gates.length + books.length * 2 + i * 2]; b.gone = s[gates.length + books.length * 2 + i * 2 + 1]; } });
    bows.forEach((b, i) => { b.on = s ? s[gates.length + books.length * 4 + i] : 0; b.touch = null; });
  };
  const mem = n => !n.s ? '' : gates.map((g, i) => Math.abs(n.x - g.x) < 500 ? Math.ceil(n.s[i] * 2) : 0).join('') + ':' + books.map((b, i) => Math.abs(n.x - b.x0 - b.mx / 2) < Math.abs(b.mx) / 2 + 150 ? Math.round(n.s[gates.length + i * 2] * 6) + (n.s[gates.length + books.length * 2 + i * 2 + 1] ? 'p' + Math.ceil(n.s[gates.length + books.length * 2 + i * 2 + 1] * 2) : '') : 0).join('') + ':' + bows.map((b, i) => n.x > b.x - 200 && n.x < b.x + b.w + 100 ? Math.ceil(n.s[gates.length + books.length * 4 + i] * 2) : 0).join('') + (n.s[n.s.length - 1] ? 'n' : '');
  let movers = [];
  const crumbles = L.platforms.filter(p => p instanceof Crumble);
  const targets = [...G.treats.filter(t => !t.rotten).map(o => ({ o, s: 'T' })), ...G.golds.map(o => ({ o, s: 'Z' + (o.n + 1) }))];
  if (G.goldLitter) targets.push({ o: G.goldLitter, s: 'G' });
  const escape = !!G.goldLitter;
  const odc = +process.argv[3] || 0, faza = +process.argv[4] || 0;   // dalsze parametry: tylko ten odcinek; chwila cyklu liści i kryształów
  const pts = [L.spawn, ...G.runes.map(r => r.spawn).sort((a, b) => a.x - b.x)];
  // czoło chmury w chwili t, licząc od startu lub powrotu do kamienia (bez pchania ekranu przez kota)
  const front = []; if (escape) { let s = odc > 1 ? Math.max(0, pts[odc - 1].x - 230) : 0; for (let t = 0; t < 90; t += 0.1) { if (t > (odc > 1 ? 1.1 : 1.4)) s += 0.1 * c.phys.speed * (L.def.poscig[0] + L.def.poscig[1] * Math.min(1, s / L.pxW)); front.push(s); } }
  const near = x => movers.some(m => Math.abs(x - m.x0 - m.mx / 2) < Math.abs(m.mx) / 2 + 260);
  const key = n => [Math.round(n.x / (escape ? 16 : 11)), Math.round(n.y / 8), Math.sign(Math.round(n.vx / 100)), near(n.x) ? Math.floor(n.t % movers[0].time / 0.8) : 0, mem(n)].join();
  const setPlatforms = t => { for (const m of movers) { m.t = t + faza; m.x = m.x0; m.update(0); m.ridden = 0; m.dx = 0; m.prevY = m.y; } for (const k of crumbles) { k.shake = 0; k.gone = 0; } for (const k of logs) { k.deep = 0; k.ridden = 0; k.update(0); k.prevY = k.y; } for (const k of puffs) k.reset(); };
  const acts = [];
  const cuts = L.winds.length ? [0.12, 0.3, 0.6, 1.4, 2.4] : [0.12, 0.3, 0.55];
  for (const d of [1, -1, 0]) {
    acts.push({ d, hold: 0, run: 0.09 });
    for (const hold of [0.05, 0.18, 9]) { acts.push({ d, hold, cut: 9 }); for (const cut of cuts) for (const e of [1, 0, -1]) if (e !== d) acts.push({ d, hold, cut, e }); }
  }
  const wait = { d: 0, hold: 0, run: 0.6 };
  // Odcinki od kamienia do kamienia: z każdego trzeba dojść do następnego i zebrać wszystko po drodze.
  // W ucieczce kot po wpadce też wraca do kamienia, a chmura rusza z tyłu.
  let sims = 0;
  const t0 = Date.now(), stuck = [];
  // Najpierw bez ruchomych płyt (szybko); płyty – z fazą ruchu w stanie – tylko, gdy czegoś brakuje.
  if (odc) targets.splice(0, targets.length, ...targets.filter(q => q.o.x >= (odc > 1 ? pts[odc - 1].x : 0) && q.o.x < (pts[odc] ? pts[odc].x : L.pxW)));
  let far = 0; const done = [];
  pts.forEach((sp0, pi) => {
  if (odc && pi !== odc - 1) return;
  const s1 = sims;                                             // limit prób, nie czasu: wynik nie zależy od szybkości komputera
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
    if ((reached && mine.every(q => q.at !== undefined)) || sims - s1 > 600000) { b = Q.length; break; }
    for (const a of movers.length || books.length ? [...acts, wait] : acts) {
      c.x = n.x; c.y = n.y; c.vx = n.vx; c.vy = 0; c.onGround = true; c.ride = null; c.jumpBuf = 0; c.coyote = 0.1; c.launched = c.bouncy = false;
      setPlatforms(n.t); restore(n.s); sims++;
      if (a.hold) { Input.pressed.jump = true; }
      let t = 0, dead = false;
      const lim = a.run || (L.winds.length ? 5 : 2.6);
      for (let i = 0; t < lim; i++) {
        const d = a.run || t < a.cut ? a.d : a.e;
        Input.held.right = d > 0; Input.held.left = d < 0; Input.held.jump = t < a.hold;
        for (const p of L.platforms) p.update(STEP);
        c.update(STEP, L); Input.pressed.jump = false; t += STEP;
        for (const g of gates) g.update(STEP, STEP, c);
        for (const b of bows) b.ring(c, STEP);
        for (const o of L.orbs) o.touch(c, L, STEP);
        for (const sp of G.springs) if (c.vy > 0 && c.prevBottom <= sp.y + 8 && overlap(c, sp)) sp.launch(c);
        if (c.y > L.pxH || L.hazards.some(h => overlap(c.hurt, h)) || movers.some(m => m.falling && overlap(c.hurt, m.hit))) { dead = true; break; }
        if (escape && c.cx < front[Math.min(front.length - 1, Math.floor((n.t + t) * 10))] + 14) { dead = true; break; }
        if (i % 3 === 0) for (const q of targets) if (q.at === undefined && overlap(c, q.o)) q.at = n.t + t;
        if (!a.run && c.onGround) break;
      }
      if (dead || !c.onGround) continue;
      far = Math.max(far, c.cx / T);
      if (next && c.cx >= next.x - 6 && !reached) { reached = true; done[pi] = n.t + t; }
      if (c.cx > end + 260 || c.cx < sp0.x - 420) continue;
      const m = { x: c.x, y: c.y, vx: c.vx, t: n.t + t, s: gates.length || books.length || bows.length || L.orbs.length ? snap() : undefined };
      if (!seen.has(key(m))) { const at = Math.floor(m.t * 10); while (Q.length <= at) Q.push([]); Q[at].push(m); }
    }
  }
  }
  if (!reached) stuck.push(pi + 1);
  });
  const miss = targets.filter(q => q.at === undefined);
  const goal = targets.find(q => q.s === 'G');
  const extra = escape ? ` | czas odcinka ${((goal ? goal.at : done[odc - 1]) || 0).toFixed(1)} s` : '';
  console.log(`${miss.length || stuck.length ? 'BŁĄD' : 'OK  '} poziom ${only}${odc ? '.' + odc : ''}${faza ? ' (+' + faza + ' s)' : ''}: osiągalne ${targets.length - miss.length}/${targets.length}${miss.length ? ', brakuje ' + miss.map(q => q.s + '@kol' + Math.floor(q.o.x / T)).join(' ') : ''}${stuck.length ? ', nieprzechodnie odcinki: ' + stuck : ''}${extra}${miss.length ? ', najdalej kol ' + far.toFixed(1) : ''} (${sims} prób, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exitCode = miss.length || stuck.length ? 1 : 0;
}
