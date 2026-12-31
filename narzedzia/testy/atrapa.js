// Atrapa przeglądarki: wczytuje kod gry w Node i udostępnia jego wnętrze testom.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');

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
  document: { getElementById: el, body: el(), createElement: el, documentElement: {} },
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
// kolejność skryptów prosto z index.html
const files = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/src="js\/(\w+)\.js"/g)].map(m => m[1]);
let code = files.map(f => fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8')).join('\n;\n');
// Kod w funkcji: zwykłe zmienne lokalne zamiast wolnego obiektu globalnego vm (kilkanaście razy szybciej).
code = '(function (Math, JSON, performance, localStorage) {\n' + code + '\n;globalThis.__ = { G, update, render, Input, LEVELS, loadLevel, setState, CATS, Save, Cat, Music, Sfx, Crumble, Mover, Log, Leaf, Blink, Stalactite, FlyBook, Cog, Gate, Puff, Rainbow, Balloon, Swing, FallStar, DuskSlab, DuskOrb, SECTIONS, levelsOf, lastInSection, overlap, startLevel, moveBody, ACHIEVEMENTS, store, CAT_SIZES };\n})(Math, JSON, performance, localStorage);';
vm.runInContext(code, sandbox, { filename: 'game-bundle.js' });
const api = sandbox.__;
const { update, Input } = api;
const STEP = 1 / 120;
function step(n = 1) { for (let i = 0; i < n; i++) { update(STEP); Input.endFrame(); } }

module.exports = { ...api, STEP, step, storage: store };
