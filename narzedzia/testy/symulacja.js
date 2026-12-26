// Uruchamia kod gry w Node z atrapą przeglądarki i symuluje rozgrywkę.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = path.resolve(__dirname, "../..");

const noop = () => {};
const ctxProxy = new Proxy({}, {
  get: (t, k) => {
    if (k in t) return t[k];
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: noop });
    if (k === 'measureText') return () => ({ width: 10 });
    return noop;
  },
  set: (t, k, v) => { t[k] = v; return true; },
});
const el = () => ({ addEventListener: noop, classList: { add: noop, remove: noop, toggle: noop }, getContext: () => ctxProxy, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 360 }) });
const store = {};
const sandbox = {
  window: { addEventListener: noop, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1 },
  document: { getElementById: el, body: el() },
  Image: class { set src(v) { this._src = v; } },
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  performance: { now: () => 0 },
  requestAnimationFrame: noop,
  location: { hash: '' },
  navigator: {},
  console, Math, JSON,
};
sandbox.window.AudioContext = undefined;
vm.createContext(sandbox);
const files = ['assets', 'audio', 'input', 'levels', 'physics', 'oczy_kotow', 'entities', 'screens', 'game'];
let code = files.map(f => fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8')).join('\n;\n');
code += '\n;globalThis.__ = { G, update, render, Input, LEVELS, loadLevel, setState, CATS };';
vm.runInContext(code, sandbox, { filename: 'game-bundle.js' });
const { G, update, render, Input, LEVELS, loadLevel, setState } = sandbox.__;
const STEP = 1 / 120;
function step(n = 1) { for (let i = 0; i < n; i++) { update(STEP); Input.endFrame(); } }

// 1) Render wszystkich ekranów bez wyjątków
for (const s of ['menu', 'select']) { setState(s); step(10); render(); }
G.catIndex = 1; loadLevel(0); setState('card'); render();
setState('play'); step(10); render();
setState('pause'); render(); setState('end'); render();
console.log('render OK');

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
  return { level: li + 1, state: G.state, collected: G.collected, required: LEVELS[li].required, totalTreats: total, takenAll: taken, fails, reachedX: Math.round(maxX / 32) + '/' + L.w, runesLit: G.runes.filter(r => r.lit).length + '/' + G.runes.length };
}
for (let i = 0; i < LEVELS.length; i++) console.log(JSON.stringify(botRun(i)));

// 3) Sraczka: zjedz zepsuty smaczek i nie zdąż → cofnięcie
loadLevel(0); setState('play');
const rot = G.treats.find(t => t.rotten);
G.cat.placeAt(rot.cx, rot.y + rot.h + 6); step(2);
console.log('sraczka po zjedzeniu:', G.diarrhea.toFixed(2), 'kuweta:', !!G.targetLitter);
step(Math.ceil(5.2 / STEP));
console.log('po 5 s: diarrhea', G.diarrhea, 'plopT', G.plopT.toFixed(2), 'kupek', G.poops.length, 'kupka na gruncie y', G.poops[0] && (G.poops[0].y + G.poops[0].h), 'kot bottom', G.cat.bottom);
step(Math.ceil(0.95 / STEP));
console.log('po plum: poofT>0', G.poofT > 0);
step(120);
console.log('respawn at checkpoint', Math.round(G.cat.cx), G.checkpoint.x);
// zdąż do kuwety
const rot2 = G.treats.find(t => t.rotten && !t.taken);
G.cat.placeAt(rot2.cx, rot2.y + rot2.h + 6); step(2);
const lit = G.targetLitter; const s0 = G.score;
G.cat.placeAt(lit.x + lit.w / 2, lit.y + lit.h); step(2);
console.log('w kuwecie litterT', G.litterT.toFixed(2)); step(200);
console.log('po kuwecie diarrhea', G.diarrhea, 'score +', G.score - s0);

// 4) Przejście całej gry: przenoś kota do smaczków
setState('menu'); G.score = 0;
loadLevel(0); setState('play');
for (let li = 0; li < LEVELS.length; li++) {
  for (const tr of G.treats.filter(t => !t.rotten)) {
    if (G.state !== 'play') break;
    G.cat.placeAt(tr.cx, tr.y + tr.h + 4); step(1);
  }
  step(Math.ceil(2.6 / STEP));
  console.log('po poziomie', li + 1, 'state', G.state, 'levelIndex', G.levelIndex, 'scale', G.cat.scale);
  if (G.state === 'card') setState('play');
}
console.log('rekord zapisany:', store.kotek_best, 'state', G.state);
