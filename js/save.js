// Zapis gry w przeglądarce (localStorage): postęp, gwiazdki, złote rybki, osiągnięcia, opcje.

const store = {
  get(key, def) {
    try { const v = localStorage.getItem(key); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* brak dostępu – gra działa dalej */ }
  },
};

const ACHIEVEMENTS = [
  { id: 'mniam',    icon: '🐟', name: 'Mniam!',              desc: 'Ukończ pierwszy poziom.' },
  { id: 'lapki',    icon: '🐾', name: 'Czyste łapki',        desc: 'Ukończ poziom bez żadnej wpadki.' },
  { id: 'sekunda',  icon: '⏱', name: 'Ostatnia sekunda',    desc: 'Wskocz do kuwety, gdy została niecała sekunda.' },
  { id: 'plum',     icon: '💩', name: 'Plum!',               desc: 'Nie zdąż do kuwety. Zdarza się najlepszym.' },
  { id: 'kolysanka', icon: '💤', name: 'Kołysanka',          desc: 'Uśpij razem 15 stworków.' },
  { id: 'hopsa',    icon: '🦘', name: 'Hopsa, hopsa',        desc: 'Uśpij dwa stworki bez dotykania ziemi.' },
  { id: 'strzala',  icon: '⚡', name: 'Kot jak strzała',     desc: 'Zdobądź gwiazdkę za czas na trzech poziomach.' },
  { id: 'drzemka',  icon: '🌙', name: 'Koci obowiązek',      desc: 'Posiedź w bezruchu przez 10 sekund.' },
  { id: 'rodzina',  icon: '🐈', name: 'Kocia rodzina',       desc: 'Ukończ dowolny poziom każdym z trzech kotów.' },
  { id: 'polow',    icon: '✨', name: 'Złoty połów',         desc: 'Znajdź wszystkie złote rybki.' },
  { id: 'gwiazdy',  icon: '⭐', name: 'Gwiazdozbiór',        desc: 'Zdobądź wszystkie gwiazdki.' },
  { id: 'ulga',     icon: '👑', name: 'Wielka Ulga',         desc: 'Ucieknij chmurze do Złotej Kuwety.' },
];

const GOLD_PER_LAND = 3;

// Numery poziomów należących do sekcji (krainy) s.
const levelsOf = s => LEVELS.map((l, i) => (l.sekcja === s ? i : -1)).filter(i => i >= 0);
const lastInSection = i => !LEVELS[i + 1] || LEVELS[i + 1].sekcja !== LEVELS[i].sekcja;

const Save = (() => {
  const KEY = 'kotek_postep';
  const OLD_IDS = {                            // układ poziomów w zapisach bez listy `ids`
    v1: ['las1', 'jaskinie1', 'ruiny1', 'chmury1', 'zachod1'],
    v2: ['las1', 'las2', 'las3', 'las4', 'las5', 'jaskinie1', 'ruiny1', 'chmury1', 'zachod1'],
  };
  const fresh = () => ({ v: 3, ids: LEVELS.map(l => l.id), unlocked: 0, stars: [], best: [], gold: [], ach: {}, stomps: 0, cats: {}, intro: false, shake: true });
  let d = fresh();

  // Odczyt odporny na uszkodzony lub stary zapis: przyjmujemy tylko pola właściwego typu.
  function load() {
    const raw = store.get(KEY, null);
    d = fresh();
    if (!raw || typeof raw !== 'object') return;
    // Postęp jest zapisany razem z listą `id` poziomów, więc dokładanie nowych niczego nie przesuwa.
    const ids = Array.isArray(raw.ids) ? raw.ids : raw.v === 2 ? OLD_IDS.v2 : OLD_IDS.v1;
    const at = ids.map(id => LEVELS.findIndex(l => l.id === id));
    for (const k of ['stars', 'gold', 'best']) {
      const old = Array.isArray(raw[k]) ? raw[k] : [], now = LEVELS.map(() => 0);
      at.forEach((to, from) => { if (to >= 0) now[to] = old[from]; });
      raw[k] = now;
    }
    const ost = Math.max(0, Math.min(at.length - 1, raw.unlocked | 0));
    raw.unlocked = Math.max(0, at[ost]);
    if (ost === at.length - 1 && raw.stars[raw.unlocked] & 1) raw.unlocked++;      // ukończony dawny ostatni poziom otwiera dołożone po nim
    const nums = a => (Array.isArray(a) ? a.slice(0, LEVELS.length).map(v => Math.max(0, v | 0)) : []);
    d.unlocked = Math.max(0, Math.min(LEVELS.length - 1, raw.unlocked | 0));
    d.stars = nums(raw.stars).map(v => v & 7);
    d.gold = nums(raw.gold).map(v => v & 7);
    d.best = nums(raw.best);
    d.stomps = Math.max(0, raw.stomps | 0);
    for (const a of ACHIEVEMENTS) if (raw.ach && raw.ach[a.id]) d.ach[a.id] = 1;
    for (const c of ['szprotek', 'fuzia', 'klaczek']) if (raw.cats && raw.cats[c]) d.cats[c] = 1;
    d.intro = !!raw.intro;
    d.shake = raw.shake !== false;
  }
  const flush = () => store.set(KEY, d);
  const bits = v => ((v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1));
  const sum = a => a.reduce((s, v) => s + (v || 0), 0);
  load();

  return {
    get data() { return d; },
    flush, load,
    reset() { const shake = d.shake; d = fresh(); d.shake = shake; flush(); store.set('kotek_best', 0); },
    stars: i => bits(d.stars[i] || 0),
    totalStars: () => sum(d.stars.map(bits)),
    maxStars: () => LEVELS.length * 3,
    hasGold: (i, n) => !!((d.gold[i] || 0) & (1 << n)),
    totalGold: () => sum(d.gold.map(bits)),
    maxGold: () => LEVELS.filter(l => !l.escape).length * GOLD_PER_LAND,
    allGold() { return this.totalGold() >= this.maxGold(); },
    totalScore: () => sum(d.best),
    // sumy dla całej sekcji (krainy)
    sekcjaStars: s => sum(levelsOf(s).map(i => bits(d.stars[i] || 0))),
    addGold(i, n) { d.gold[i] = (d.gold[i] || 0) | (1 << n); flush(); },
    // Zapis ukończonej krainy; mask: 1 = ukończona, 2 = czas, 4 = bez wpadek.
    finish(i, mask, score, catId) {
      d.stars[i] = (d.stars[i] || 0) | mask;
      d.best[i] = Math.max(d.best[i] || 0, score);
      d.unlocked = Math.max(d.unlocked, Math.min(LEVELS.length - 1, i + 1));
      d.cats[catId] = 1;
      flush();
    },
  };
})();
