// Symulacja rozgrywki w Node: node narzedzia/testy/symulacja.js
const assert = require('assert');
const { G, update, render, Input, LEVELS, loadLevel, setState, CATS, Save, STEP, step, storage, lastInSection, Music } = require('./atrapa.js');
const at = id => LEVELS.findIndex(l => l.id === id);   // numer poziomu po stałym kluczu
const ok = m => console.log('OK  ' + m);

// 1) Render wszystkich ekranów bez wyjątków
for (const s of ['menu', 'select', 'help', 'badges', 'options', 'map', 'path', 'intro']) { setState(s); step(10); render(); }
G.catIndex = 1; loadLevel(0); setState('card'); render();
setState('play'); step(10); render();
setState('pause'); render();
for (let i = 0; i < LEVELS.length; i++) { loadLevel(i); setState('play'); step(30); assert.equal(G.state, 'play'); render(); }
setState('end'); step(5); render();
for (const l of LEVELS) assert(Music.TRACKS[l.muzyka], 'utwór ' + l.muzyka);
assert.deepEqual([...LEVELS.slice(0, 5).map(l => l.muzyka)], ['las', 'las2', 'las3', 'las4', 'las5']);
assert.deepEqual([...LEVELS.slice(5, 10).map(l => l.muzyka)], ['jaskinie', 'jaskinie2', 'jaskinie3', 'jaskinie4', 'jaskinie5']);
assert.deepEqual([...LEVELS.slice(10, 15).map(l => l.muzyka)], ['ruiny', 'ruiny2', 'ruiny3', 'ruiny4', 'ruiny5']);
ok('wszystkie ekrany i krainy się rysują, każdy poziom ma muzykę');

// 2) Bot: idzie w prawo, skacze przed przepaścią/ścianą/przeszkodą, zbiera smaczki.
function botRun(li, maxSec = 120) {
  loadLevel(li); setState('play');
  const L = G.level;
  let fails = 0, stomps = 0, maxX = 0;
  const origFail = G.score;
  let lastJump = 0, t = 0;
  const failsBefore = () => 0;
  let lastPoof = false;
  while (t < maxSec && G.state === 'play') {
    const c = G.cat;
    const front = c.x + c.w;
    const isS = (x, y) => x < 0 || x >= L.w ? true : (y >= 0 && y < L.h && L.solid[y * L.w + x] === 1);
    const footY = Math.floor((c.bottom + 4) / 32);
    const bodyRow = Math.floor((c.bottom - 4) / 32);
    const gapAhead = !isS(Math.floor((front + 6) / 32), footY);
    const wallAhead = isS(Math.floor((front + 10) / 32), bodyRow) || isS(Math.floor((front + 10) / 32), bodyRow - 1);
    const hazardAhead = L.hazards.some(h => h.x - front > 0 && h.x - front < 14 && Math.abs(h.y + h.h - c.bottom) < 40);
    const enemyAhead = G.enemies.some(e => !e.asleep && e.x - front > -4 && e.x - front < 30 + Math.abs(e.vx || 0) * 0.3 && Math.abs(e.y + e.h - c.bottom) < 80);
    Input.held.right = true;
    const want = c.onGround && (gapAhead || wallAhead || hazardAhead || enemyAhead);
    if (want && t - lastJump > 0.08) { Input.pressed.jump = true; Input.held.jump = true; lastJump = t; }
    if (t - lastJump > 0.6) Input.held.jump = false;
    step(1); t += STEP;
    if (G.poofT > 0 && !lastPoof) fails++;
    lastPoof = G.poofT > 0;
    maxX = Math.max(maxX, G.cat.cx);
  }
  Input.held.right = false; Input.held.jump = false;
  const total = G.treats.filter(t => !t.rotten).length;
  const taken = G.treats.filter(t => !t.rotten && t.taken).length;
  return { level: li + 1, state: G.state, collected: G.collected, required: LEVELS[li].required, totalTreats: total, takenAll: taken, fails, time: Math.round(G.levelTime), reachedX: Math.round(maxX / 32) + '/' + L.w, runesLit: G.runes.filter(r => r.lit).length + '/' + G.runes.length };
}
for (let i = 0; i < LEVELS.length; i++) console.log('bot', JSON.stringify(botRun(i)));

// 3) Sraczka: zepsuty smaczek, spóźnienie, kuweta
G.toasts.length = 0;
loadLevel(0); setState('play');
const eat = () => { const r = G.treats.find(t => t.rotten && !t.taken); G.cat.placeAt(r.cx, r.y + r.h + 6); step(2); };
eat();
assert(G.diarrhea > 4.9 && G.targetLitter);
step(Math.ceil(5.2 / STEP));
assert(G.diarrhea === 0 && G.poops.length === 1 && G.plopT > 0);
step(Math.ceil(0.95 / STEP)); assert(G.poofT > 0);
step(120);
assert(Math.abs(G.cat.cx - G.checkpoint.x) < 2 && G.fails === 1 && Save.data.ach.plum);
eat();
const lit = G.targetLitter, s0 = G.score;
G.cat.placeAt(lit.x + lit.w / 2, lit.y + lit.h); step(2); assert(G.litterT > 1);
step(200); assert(G.diarrhea === 0 && G.score - s0 === 50);
ok('sraczka: spóźnienie cofa do kamienia, kuweta daje +50');

// 4) Umiejętności: Szprotek leci dalej, Fuzia zatrzymuje czas, Kłaczek opada wolniej
function jumpWith(ci, act) {
  G.catIndex = ci; loadLevel(0); setState('play'); G.enemies.length = 0; step(30);
  Input.pressed.jump = true; Input.held.jump = true;
  const x0 = G.cat.x, y0 = G.cat.y; let top = y0, n = 0;
  do { act(n); step(1); top = Math.min(top, G.cat.y); n++; } while (!G.cat.onGround && n < 600);
  Input.held.jump = false;
  return { up: y0 - top, dx: G.cat.x - x0, time: n * STEP };
}
const base = jumpWith(0, () => {});
const dash = jumpWith(0, n => { if (n === 40) Input.pressed.ability = true; });
const gli = jumpWith(2, () => {});
assert(dash.dx > base.dx + 50, 'zryw'); assert(gli.time > base.time * 1.8, 'szybowanie');
ok(`umiejętności: zryw +${Math.round(dash.dx - base.dx)} px, szybowanie ${gli.time.toFixed(1)} s`);

// Zryw usypia grzybki, ale nie duszki; zwykły bieg w grzybka to wpadka
function runInto(kind, withDash) {
  G.catIndex = 0; loadLevel(0); setState('play'); G.level.hazards.length = 0;
  const e = G.enemies.find(q => ('variant' in q) === (kind === 'grzybek'));
  G.enemies = [e]; G.treats.length = 0;
  e.update = () => {};
  G.cat.placeAt(5 * 32, 12 * 32); step(10);
  e.x = G.cat.x + G.cat.w + 12; e.y = G.cat.bottom - e.h;
  const s = G.score;
  Input.held.right = true; if (withDash) Input.pressed.ability = true;
  step(40); Input.held.right = false;
  return { asleep: e.asleep, fails: G.fails, pts: G.score - s };
}
assert.deepEqual({ ...runInto('grzybek', true) }, { asleep: true, fails: 0, pts: 25 });
assert.equal(runInto('grzybek', false).fails, 1);
assert.equal(runInto('duszek', true).fails, 1);
ok('zryw Szprotka usypia grzybki (+25), duszki i zwykły bieg to nadal wpadka');

// Zatrzymanie czasu Fuzi: świat stoi, kot biega, dotknięte stworki (także duszki) zasypiają
const stopNow = () => { Input.pressed.ability = true; step(1); assert(G.cat.timeT > 3.9, 'moc rusza'); };
function touchStopped(kind) {
  G.catIndex = 1; loadLevel(0); setState('play'); G.level.hazards.length = 0; G.treats.length = 0;
  const e = G.enemies.find(q => ('variant' in q) === (kind === 'grzybek')); G.enemies = [e];
  G.cat.placeAt(5 * 32, 12 * 32); step(10); stopNow();
  e.x = G.cat.x + G.cat.w + 40; e.y = G.cat.bottom - e.h; const x0 = e.x, t0 = G.levelTime, wt0 = G.wt;
  step(60); assert(e.x === x0 && G.levelTime === t0 && G.wt === wt0, 'świat stoi');
  render();
  Input.held.right = true; step(80); Input.held.right = false; render();
  return { asleep: e.asleep, fails: G.fails, passed: G.cat.x > e.x };
}
for (const k of ['grzybek', 'duszek']) assert.deepEqual({ ...touchStopped(k) }, { asleep: true, fails: 0, passed: true });
step(350); assert(G.cat.timeT === 0 && G.cat.timeCd > 7); const lt = G.levelTime; step(12); assert(G.levelTime > lt, 'czas wraca');
Input.pressed.ability = true; step(1); assert.equal(G.cat.timeT, 0, 'moc musi się odnowić');
step(8 * 120); stopNow();
// sraczka stoi, ale ciernie nadal kłują, a wpadka kończy zatrzymanie i odświeża moc
loadLevel(0); setState('play'); G.enemies.length = 0; eat(); const d0 = G.diarrhea; stopNow(); step(240);
assert(d0 - G.diarrhea < 0.02 && G.diarrhea > 4.9, 'sraczka stoi'); step(360); assert(G.diarrhea < 4.5, 'sraczka wraca');
loadLevel(0); setState('play'); G.enemies.length = 0; stopNow();
const th = G.level.hazards.find(q => q.kind === 'thorns'); G.cat.placeAt(th.x + th.w / 2, 12 * 32); step(2);
assert(G.fails === 1 && G.cat.timeT === 0); step(100); assert.equal(G.cat.timeCd, 0); stopNow();
// ruchome płyty, kruszące się kamienie, wiatr i zielona chmura
loadLevel(at('ruiny1')); setState('play'); const pm = G.level.platforms.find(p => p.mx); G.cat.placeAt(pm.x + pm.w / 2, pm.y - 6); step(30);
stopNow(); const px = pm.x; step(120); assert(pm.x === px && G.cat.onGround, 'płyta stoi'); step(420); assert(pm.x !== px);
loadLevel(at('jaskinie1')); setState('play'); G.enemies.length = 0; const kr = G.level.platforms.find(p => 'shake' in p);
G.cat.placeAt(kr.x + kr.w / 2, kr.y - 6); step(1); stopNow(); step(240); assert(G.cat.onGround && !kr.gone, 'kamienie się nie kruszą');
loadLevel(at('chmury1')); setState('play'); const wi = G.level.winds[0]; G.cat.placeAt(wi.x + wi.w / 2, 11 * 32); step(1); stopNow(); assert(!G.cat.windy);
loadLevel(4); setState('play'); G.enemies.length = 0; step(240); const sc = G.scroll; stopNow(); const sc1 = G.scroll; step(200);
assert(sc > 0 && G.scroll === sc1, 'chmura stoi'); render(); step(380); assert(G.scroll > sc1);
// zjedzenie ostatniego smaczka w zatrzymanym czasie kończy krainę normalnie
loadLevel(0); setState('play'); G.enemies.length = 0; stopNow(); G.collected = LEVELS[0].required - 1;
const lastT = G.treats.find(t => !t.rotten); G.cat.placeAt(lastT.cx, lastT.y + lastT.h + 4); step(1);
assert(G.state === 'grow' && G.cat.timeT === 0); step(240); assert.equal(G.wave, null); render();
ok('czas Fuzi: stoją stworki, sraczka, płyty, kamienie, wiatr i chmura; ciernie kłują; moc wraca po 8 s');

// 5) Elementy krain
G.catIndex = 0; loadLevel(at('jaskinie1')); setState('play'); G.enemies.length = 0;
const cr = G.level.platforms.find(p => 'shake' in p);
G.cat.placeAt(cr.x + cr.w / 2, cr.y - 6); step(30); assert(G.cat.onGround && cr.shake > 0);
step(70); assert(cr.gone > 0 && !G.cat.onGround); step(400); assert(cr.gone === 0);
loadLevel(at('ruiny1')); setState('play');
const mv = G.level.platforms.find(p => p.mx);
G.cat.placeAt(mv.x + mv.w / 2, mv.y - 6); step(20); const rel = G.cat.cx - mv.x; step(300);
assert(G.cat.onGround && Math.abs(G.cat.cx - mv.x - rel) < 1.5, 'płyta niesie kota');
loadLevel(at('chmury1')); setState('play');
const w = G.level.winds[0]; G.cat.placeAt(w.x + w.w / 2, 11 * 32); const y1 = G.cat.y; step(120); assert(G.cat.y < y1 - 100, 'wiatr unosi');
loadLevel(0); setState('play');
const sp = G.springs[0]; G.cat.placeAt(sp.x + 15, sp.y - 20); let hi = 1e9; for (let i = 0; i < 90; i++) { step(1); hi = Math.min(hi, G.cat.bottom); }
assert(sp.y - hi > 5.5 * 32, 'sprężynka');
ok('kruszące się kamienie, ruchome płyty, wiatr i sprężynki działają');

// 5b) Elementy Lasu: kłody, liście, trampoliny (i czas Fuzi na nich)
const only = li => { loadLevel(li); setState('play'); G.enemies.length = 0; G.treats.length = 0; };
only(1); const lg = G.level.platforms.find(p => 'deep' in p), onLog = () => { G.cat.placeAt(lg.x + lg.w / 2, lg.y - 6); step(20); };
onLog(); assert(G.cat.onGround && lg.deep > 0, 'kłoda niesie i tonie'); render();
step(60); assert(G.fails === 0, 'jest chwila na skok'); step(200); assert(G.fails === 1, 'kłoda w końcu zatapia kotka'); step(300); assert(lg.deep === 0, 'kłoda wypływa');
G.catIndex = 1; only(1); const lg2 = G.level.platforms.find(p => 'deep' in p);
G.cat.placeAt(lg2.x + lg2.w / 2, lg2.y - 6); step(20); stopNow(); const dp = lg2.deep; step(420); assert(lg2.deep === dp && G.fails === 0, 'w zatrzymanym czasie kłoda nie tonie');
only(2); const lf = G.level.platforms.find(p => 'faza' in p); step(40);
G.cat.placeAt(lf.x + lf.w / 2, lf.y - 4); step(10); const ly = lf.y, off = G.cat.cx - lf.x; step(120);
assert(G.cat.onGround && lf.y > ly + 20 && Math.abs(G.cat.bottom - lf.y) < 1.5 && Math.abs(G.cat.cx - lf.x - off) < 1.5, 'liść niesie w dół'); render();
stopNow(); const ly2 = lf.y; step(200); assert(lf.y === ly2 && G.cat.onGround, 'liść stoi w zatrzymanym czasie');
G.catIndex = 0;
const bounce = held => { only(3); const b = G.springs[0]; G.golds.length = 0; G.cat.placeAt(b.x + b.w / 2, b.y - 20); Input.held.jump = held; let top = 1e9; for (let i = 0; i < 90; i++) { step(1); top = Math.min(top, G.cat.bottom); } Input.held.jump = false; return (b.y - top) / 32; };
const hiB = bounce(true), loB = bounce(false); assert(hiB > 5.2 && loB > 1.6 && loB < 2.8, `trampolina ${hiB} ${loB}`);
ok('kłody, liście i trampoliny działają, a moc Fuzi je zatrzymuje');

// 5c) Elementy Jaskiń: lód, migoczące kryształy, stalaktyty, lawina
const slide = ice => {
  only(at('jaskinie2')); G.level.hazards.length = 0; if (!ice) G.level.ice.fill(0);
  G.cat.placeAt(37 * 32, 10 * 32); step(20); Input.held.right = true; step(70); Input.held.right = false;
  const v = G.cat.vx; G.cat.vx = 150; const x = G.cat.x; step(150); return { v, dx: G.cat.x - x };
};
const iced = slide(true), dry = slide(false);
assert(iced.dx > dry.dx * 3 && iced.dx < 110 && iced.v < dry.v + 1, `lód ${iced.dx} ${dry.dx}`); render();
only(at('jaskinie3')); const bl = G.level.platforms.find(p => 'hue' in p);
while (bl.gone || bl.p > 0.2) step(1);
G.cat.placeAt(bl.x + bl.w / 2, bl.y - 4); step(20); assert(G.cat.onGround, 'kryształ niesie'); render();
step(Math.ceil(2 / STEP)); assert(bl.gone && G.cat.bottom > bl.y + 10, 'kryształ znika'); render();
G.catIndex = 1; only(at('jaskinie3')); const bl2 = G.level.platforms.find(p => 'hue' in p); while (bl2.gone || bl2.p > 0.2) step(1);
G.cat.placeAt(bl2.x + bl2.w / 2, bl2.y - 4); step(20); stopNow(); step(440); assert(!bl2.gone && G.cat.onGround, 'kryształ czeka w zatrzymanym czasie');
const under = () => { only(at('jaskinie4')); G.level.hazards.length = 0; const s = G.level.stalactites[0]; G.cat.placeAt(s.x + s.w / 2, 11 * 32); return s; };
let st = under(); step(30); assert.equal(st.state, 'drzy'); render(); step(140); assert.equal(G.fails, 1, 'stalaktyt trafia stojącego kotka');
step(120); assert.equal(st.state, 'wisi', 'po wpadce wisi od nowa');
st = under(); step(30); G.cat.placeAt(st.x - 90, 11 * 32); step(200); assert(st.state === 'lezy' && G.fails === 0); render();
G.cat.placeAt(st.x + st.w / 2, st.y - 6); step(20); assert(G.cat.onGround && Math.abs(G.cat.bottom - st.y) < 1.5, 'na leżącym można stanąć');
st = under(); step(30); stopNow(); step(440); assert(st.state === 'drzy' && G.fails === 0, 'w zatrzymanym czasie nie spada');
G.catIndex = 0; loadLevel(at('jaskinie5')); setState('play'); G.enemies.length = 0; render(); step(Math.ceil(5 / STEP)); assert(G.fails >= 1, 'lawina dogania'); render();
ok('lód, kryształy, stalaktyty i lawina działają, a moc Fuzi je zatrzymuje');

// 5d) Elementy Ruin: bramy z przyciskami, książki, koła zębate
const run = (dir, n) => { Input.held[dir] = true; step(n); Input.held[dir] = false; };
const gateLevel = ci => { G.catIndex = ci; only(at('ruiny2')); return G.level.gates[0]; };
let ga = gateLevel(0); G.cat.placeAt(12.5 * 32, 11 * 32); step(5); run('right', 200);
assert(G.cat.x + G.cat.w <= ga.x + 0.1 && !ga.open, 'zamknięta brama zatrzymuje'); render();
ga = gateLevel(0); G.cat.placeAt(ga.btns[0].x + 15, 11 * 32); step(5); assert(ga.open === ga.time, 'przycisk otwiera'); step(200); assert(ga.open === ga.time, 'otwarta, póki kotek stoi'); render();
run('right', 170); assert(G.cat.x > ga.x + 32 && G.fails === 0, 'kotek przebiega'); step(Math.ceil((ga.time + 0.5) / STEP));
G.cat.placeAt(ga.x + 48, 11 * 32); step(200); run('left', 60); assert(!ga.open || G.cat.x > ga.x + 31, 'za bramą nie da się utknąć');
G.cat.placeAt(ga.btns[1].x + 15, 11 * 32); step(5); assert(ga.open > 0); run('left', 90); assert(G.cat.x < ga.x, 'drugi przycisk pozwala wrócić');
ga.open = 0.02; G.cat.placeAt(ga.x + 16, 11 * 32); step(60); assert(ga.open > 0, 'brama nikogo nie przytrzaskuje');
ga = gateLevel(1); G.cat.placeAt(ga.btns[0].x + 15, 11 * 32); step(5); G.cat.placeAt(12.5 * 32, 11 * 32); step(2); stopNow(); const go = ga.open; step(300); assert(ga.open === go, 'brama stoi w zatrzymanym czasie');
G.catIndex = 1; only(at('ruiny3')); const bk = G.level.platforms.find(p => 'q' in p), onBook = () => { G.cat.placeAt(bk.x + bk.w / 2, bk.y - 5); step(20); };
step(60); assert(bk.q === 0, 'książka czeka'); onBook(); const bo = G.cat.cx - bk.x; step(120); render(); assert(G.cat.onGround && bk.q > 0.3 && Math.abs(G.cat.cx - bk.x - bo) < 2, 'książka niesie');
stopNow(); const bx = bk.x; step(200); assert(bk.x === bx, 'książka stoi w zatrzymanym czasie'); G.cat.placeAt(3 * 32, 11 * 32); step(900); assert(bk.q === 0, 'porzucona wraca');
only(at('ruiny4')); const cg = G.level.platforms.find(p => 'R' in p && p.a > 3); G.cat.placeAt(cg.x + 28, cg.y - 5); step(20); const cy0 = cg.y, co = G.cat.cx - cg.x; step(100); render();
assert(G.cat.onGround && Math.abs(cg.y - cy0) > 5 && Math.abs(G.cat.cx - cg.x - co) < 2 && Math.abs(G.cat.bottom - cg.y) < 1.5, 'koło wozi kotka');
stopNow(); const ca = cg.a; step(200); assert(cg.a === ca && G.cat.onGround, 'koło stoi w zatrzymanym czasie');
G.catIndex = 0;
ok('bramy, książki i koła zębate działają, a moc Fuzi je zatrzymuje');

// 6) Przejście całej gry od zera: gwiazdki, złote rybki, mapa, finał, zapis
const press = a => { Input.pressed[a] = true; step(1); };
Save.reset(); G.catIndex = 0; setState('menu'); step(20);
press('confirm'); step(30); assert.equal(G.state, 'select');
press('confirm'); step(40); assert.equal(G.state, 'intro');
for (let i = 0; i < 3; i++) { press('confirm'); step(40); }
assert.equal(G.state, 'card');
const GOLD = LEVELS.filter(l => !l.escape).length * 3, N = LEVELS.length, sizes = [];
for (let li = 0; li < N; li++) {
  const last = lastInSection(li);
  step(60); press('confirm'); assert.equal(G.state, 'play'); assert.equal(G.levelIndex, li);
  const size0 = G.cat.scale;
  G.enemies.length = 0; G.level.hazards.length = 0;
  for (const g of G.golds) { G.cat.placeAt(g.x + 14, g.y + 20); step(1); }
  if (LEVELS[li].escape) { G.cat.placeAt(G.goldLitter.x + 20, G.goldLitter.y + 18); step(3); assert(G.litterT > 0); step(Math.ceil(2.4 / STEP)); }
  else for (const tr of G.treats.filter(t => !t.rotten)) { if (G.state !== 'play') break; G.cat.placeAt(tr.cx, tr.y + tr.h + 4); step(1); }
  assert.equal(G.state, 'grow'); step(Math.ceil(2.6 / STEP));
  assert.equal(G.state, 'result'); render(); assert.equal(Save.data.stars[li], 7);
  assert.equal(G.cat.scale > size0 + 0.1, last, 'kotek rośnie tylko po całej krainie'); sizes.push(size0);
  step(120); press('confirm');
  if (li === N - 1) break;
  assert.equal(G.state, last ? 'map' : 'path'); render(); step(40);
  if (last) assert.equal(G.landSel, LEVELS[li + 1].sekcja); else assert.equal(G.mapSel, li + 1);
  press('confirm');
  if (G.state === 'path') { step(40); assert.equal(G.mapSel, li + 1, 'nowa kraina zaczyna się od pierwszego poziomu'); press('confirm'); }
  assert.equal(G.state, 'card');
}
assert.deepEqual([...sizes], LEVELS.map(l => [0.75, 1, 1.25, 1.5, 1.75][l.sekcja]));
assert.equal(G.state, 'end'); render();
assert.equal(Save.totalStars(), N * 3); assert.equal(Save.totalGold(), GOLD); assert(Save.allGold() && Save.data.ach.ulga && Save.data.ach.polow && Save.data.ach.gwiazdy);
assert.equal(+storage.kotek_best, Save.totalScore());
Save.load(); assert.equal(Save.totalStars(), N * 3);
storage.kotek_postep = '{"v":2,"stars":"x","unlocked":99,"gold":[null,900]}'; Save.load(); assert(Save.data.unlocked === at('zachod1') && Save.totalStars() === 0);
storage.kotek_postep = '{"v":3,"ids":["las1","zachod1"],"unlocked":1,"stars":[7,3]}'; Save.load(); assert(Save.data.unlocked === at('zachod2'), 'nowe poziomy otwarte dla tych, którzy skończyli grę');
storage.kotek_postep = JSON.stringify({ v: 3, ids: LEVELS.map(l => l.id), unlocked: N - 1, stars: LEVELS.map(() => 7) }); Save.load(); assert(Save.data.unlocked === N - 1);
// zapis sprzed podziału na poziomy: krainy trafiają na nowe miejsca, nic się nie blokuje
storage.kotek_postep = '{"unlocked":3,"stars":[7,3,1,0,0,0],"gold":[7,1],"best":[500,400,300]}'; Save.load();
const J = at('jaskinie1'), R = at('ruiny1');
assert(Save.data.stars[0] === 7 && Save.data.stars[J] === 3 && Save.data.stars[R] === 1 && Save.totalStars() === 6);
assert(Save.data.unlocked === at('chmury1') && Save.data.best[J] === 400 && Save.data.gold[J] === 1);
// zapis z dziewięcioma poziomami (v2) i zapis z listą id: dołożone poziomy niczego nie przesuwają
storage.kotek_postep = '{"v":2,"unlocked":6,"stars":[7,7,7,7,7,3,1,0,0],"gold":[7,0,0,0,0,5]}'; Save.load();
assert(Save.data.unlocked === R && Save.data.stars[4] === 7 && Save.data.stars[J] === 3 && Save.data.stars[R] === 1 && Save.data.gold[J] === 5 && Save.data.stars[J + 1] === 0);
Save.flush(); Save.load(); assert(Save.data.unlocked === R && Save.data.stars[R] === 1);
storage.kotek_postep = '{"v":3,"ids":["las1","ruiny1","nieznany"],"unlocked":1,"stars":[7,3,7]}'; Save.load(); assert(Save.data.unlocked === R && Save.data.stars[R] === 3 && Save.totalStars() === 5);
storage.kotek_postep = '{"unlocked":0,"stars":[]}'; Save.load(); assert(Save.data.unlocked === 0 && Save.totalStars() === 0);
ok(`cała gra: ${N * 3} gwiazdek, ${GOLD} złotych rybek, zakończenie, stary i uszkodzony zapis`);

// 7) Ucieczka: stanie w miejscu = chmura dogania; pauza po utracie fokusu
Save.reset(); loadLevel(4); setState('play'); G.enemies.length = 0; step(Math.ceil(5 / STEP)); assert(G.fails >= 1);
setState('play'); press('blur'); assert.equal(G.state, 'pause');
ok('chmura w ucieczce goni, utrata fokusu wstrzymuje grę');
// 8) Widmowy smok: nadlatuje, ryczy, łapie, stoi przy mocy Fuzi, na końcu zatyka nos
G.catIndex = 1; loadLevel(at('ruiny5')); setState('play'); G.enemies.length = 0; step(100); render();
assert(G.smok && G.smok.x > 0 && G.smok.roar > 0, 'smok ryczy'); stopNow(); const sx = G.smok.x, sf = G.smok.flap; step(200); render();
assert(G.smok.x === sx && G.smok.flap === sf, 'smok stoi w zatrzymanym czasie');
step(Math.ceil(9 / STEP)); assert(G.fails >= 1, 'smok dogania'); render();
loadLevel(at('ruiny5')); setState('play'); G.enemies.length = 0; step(60); G.scroll = G.level.pxW - 640; G.cat.placeAt(G.goldLitter.x + 20, G.goldLitter.y + 18); step(150); render();
assert(G.litterT > 0 && G.smok.fuj > 0 && G.smok.w[3] === 1, 'smok zatyka nos'); step(Math.ceil(2 / STEP)); render(); assert.notEqual(G.state, 'play');
ok('widmowy smok goni, ryczy, staje przy mocy Fuzi i zatyka nos przy Złotej Kuwecie');

// 9) Elementy Chmur: miękkie chmurki, tęcze z dzwoneczkami, balony, śnieżyca
{
  const quiet = (id, ci = 0) => { G.catIndex = ci; loadLevel(at(id)); setState('play'); G.enemies.length = 0; G.treats.length = 0; G.golds.length = 0; };
  const { Puff, Rainbow, Balloon } = require('./atrapa.js');
  quiet('chmury2'); const pf = G.level.platforms.find(p => p instanceof Puff); G.cat.placeAt(pf.x + pf.w / 2, pf.y - 2); step(60); render();
  assert(G.cat.onGround && pf.deep > 5 && !pf.gone, 'chmurka się ugina'); step(180); assert(pf.gone > 0 && G.cat.bottom > pf.y0 + 40, 'chmurka się rozwiewa'); render();
  step(400); assert(!pf.gone && pf.deep === 0, 'chmurka wraca');
  quiet('chmury2', 1); const pf2 = G.level.platforms.find(p => p instanceof Puff); G.cat.placeAt(pf2.x + pf2.w / 2, pf2.y - 2); step(30); stopNow(); const pd = pf2.deep; step(300); assert(pf2.deep === pd && G.cat.onGround, 'chmurka czeka w zatrzymanym czasie');
  quiet('chmury3'); const rb = G.level.rainbows[0]; assert(rb.gone); G.cat.placeAt(rb.bells[0].x + 13, 11 * 32); step(3); assert(!rb.gone, 'dzwoneczek otwiera tęczę'); render();
  let high = 1e9, air = 0; Input.held.right = true;
  for (let i = 0; i < 300 && G.cat.cx < rb.x + rb.w + 40; i++) { step(1); high = Math.min(high, G.cat.bottom); if (!G.cat.onGround) air++; }
  Input.held.right = false; assert(high < rb.y0 - 30 && air === 0 && G.cat.cx > rb.x + rb.w, `kotek przechodzi po tęczy ${high} ${air}`); render();
  step(Math.ceil(6 / STEP)); const ev = rb.on; quiet('chmury3', 1); const r2 = G.level.rainbows[0]; r2.on = 1; G.cat.placeAt(r2.x + r2.w / 2, r2.surf(r2.x + r2.w / 2)); step(3); stopNow(); step(300); assert(r2.on > 0.9 && G.cat.onGround, 'tęcza czeka w zatrzymanym czasie');
  quiet('chmury4'); const ba = G.level.platforms.find(p => p instanceof Balloon); G.cat.placeAt(ba.x + 32, ba.y - 2); step(60); render(); assert(G.cat.onGround && ba.q > 0.1, 'balon rusza');
  step(210); assert(ba.q === 1 && G.cat.onGround && !ba.gone, 'balon u celu'); step(125); assert(ba.gone > 0 && !G.cat.onGround, 'balon pęka'); render(); step(400); assert(!ba.gone && ba.x === ba.x0, 'balon wraca');
  quiet('chmury5'); render(); step(Math.ceil(5 / STEP)); assert(G.fails >= 1, 'śnieżyca dogania'); render(); step(1300); render();
  G.cat.placeAt(G.goldLitter.x + 20, G.goldLitter.y + 18); step(60); render(); assert(G.litterT > 0);
  ok('chmurki, tęcze, balony i śnieżyca działają, a moc Fuzi je zatrzymuje');
}

// 10) Elementy Krainy Zachodzącego Słońca: huśtawki, spadające gwiazdy, dzień i noc, Wielki Cień
{
  const { Swing, FallStar, DuskSlab } = require('./atrapa.js');
  const quiet = (id, ci = 0) => { G.catIndex = ci; loadLevel(at(id)); setState('play'); G.enemies.length = 0; G.treats.length = 0; G.golds.length = 0; };
  const find = C => G.level.platforms.find(p => p instanceof C);
  quiet('zachod2'); const sw = find(Swing); G.cat.placeAt(sw.x + sw.w / 2, sw.y - 2); let lo = 1e9, hi = 0, off = 0;
  for (let i = 0; i < 500; i++) { step(1); lo = Math.min(lo, G.cat.cx); hi = Math.max(hi, G.cat.cx); if (i > 30 && !G.cat.onGround) off++; }
  render(); assert(hi - lo > 120 && off === 0, `kotek buja się na huśtawce ${hi - lo} ${off}`);
  quiet('zachod2', 1); const s2 = find(Swing); G.cat.placeAt(s2.x + s2.w / 2, s2.y - 2); step(60); stopNow(); const sx2 = s2.x; step(200); render(); assert(s2.x === sx2 && G.cat.onGround, 'huśtawka stoi w zatrzymanym czasie');
  quiet('zachod3'); const st = find(FallStar); st.t = 0; st.faza = 0; st.update(0.5); render(); assert(st.gone && !st.falling, 'gwiazda ostrzega'); st.update(0.5); render(); assert(st.falling && st.gone, 'gwiazda spada');
  G.cat.placeAt(st.at.x, st.at.y + 20); step(1); assert(G.fails === 1, 'spadająca gwiazda rani'); step(200);
  while (st.gone) step(1); G.cat.placeAt(st.x + st.w / 2, st.y - 2); step(40); render(); assert(G.cat.onGround && G.cat.ride === st, 'na gwieździe można stać'); step(400); assert(G.cat.ride !== st, 'gwiazda gaśnie');
  quiet('zachod3', 1); const f2 = find(FallStar); f2.t = 1.0; f2.faza = 0; f2.update(0); stopNow(); G.cat.placeAt(f2.at.x, f2.at.y + 20); step(1); assert(f2.falling && G.fails === 0, 'zatrzymana gwiazda nie rani'); render();
  quiet('zachod4'); const L = G.level, sun = L.platforms.find(p => p instanceof DuskSlab && !p.noc), moon = L.platforms.find(p => p instanceof DuskSlab && p.noc), orb = L.orbs[0];
  assert(!sun.gone && moon.gone); step(5); G.cat.placeAt(orb.x + 15, orb.y + 40); step(2); assert(L.night && sun.gone && !moon.gone, 'kula włącza noc'); render(); step(20); assert(L.night, 'jeden skok = jedna zmiana');
  step(150); render(); G.cat.placeAt(moon.x + 48, moon.y - 2); step(20); assert(G.cat.ride === moon, 'platforma nocy trzyma'); G.cat.placeAt(orb.x + 15, orb.y + 40); step(2); assert(!L.night, 'kula przywraca dzień');
  L.night = true; G.cat.placeAt(G.cat.cx, L.pxH + 100); step(200); assert(!L.night && G.fails === 1, 'po wpadce wraca dzień');
  quiet('zachod5'); step(130); render(); assert(G.smok && G.smok.hiss > 0, 'Cień syczy'); step(Math.ceil(6 / STEP)); render(); assert(G.fails >= 1, 'Cień dogania');
  quiet('zachod5', 1); step(150); stopNow(); const cx = G.smok.run; step(200); render(); assert(G.smok.run === cx, 'Cień stoi w zatrzymanym czasie');
  quiet('zachod5'); step(60); G.scroll = G.level.pxW - 640; G.cat.placeAt(G.goldLitter.x + 20, G.goldLitter.y + 18); step(40); render(); assert(G.smok.fuj > 0 && !G.smok.kich); step(80); render(); assert(G.smok.kich, 'Cień kicha'); step(200); render(); assert.notEqual(G.state, 'play');
  ok('huśtawki, gwiazdy, dzień i noc oraz Wielki Cień działają, a moc Fuzi je zatrzymuje');
}
