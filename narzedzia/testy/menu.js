// Nawigacja klawiszami po menu, opcjach, mapie i pauzie: node narzedzia/testy/menu.js
const assert = require('assert');
const { G, render, Input, Save, Sfx, Music, step } = require('./atrapa.js');
const press = (...a) => { a.forEach(x => { Input.pressed[x] = true; }); step(1); };
const is = (state, m) => { assert.equal(G.state, state, m); render(); console.log('OK  ' + m); };

step(20); is('menu', 'start w menu');
press('down'); press('down'); press('down'); assert.equal(G.menuSel, 3);
press('down'); assert.equal(G.menuSel, 0); press('up'); assert.equal(G.menuSel, 3);
press('jump', 'up'); assert.equal(G.menuSel, 2); is('menu', '↑ zawija listę i niczego nie zatwierdza');
press('confirm'); step(20); is('help', 'Jak grać'); press('pause'); step(20); is('menu', 'Esc wraca');
press('up'); press('confirm'); step(20); is('badges', 'Odznaki'); press('confirm'); step(20);
G.menuSel = 3; press('confirm'); step(20); is('options', 'Opcje');
const m = Sfx.muted; press('confirm'); assert.notEqual(Sfx.muted, m); press('confirm'); assert.equal(Sfx.muted, m);
press('down'); const mu = Music.on; press('confirm'); assert.notEqual(Music.on, mu); press('confirm');
Save.data.unlocked = 2; Save.data.intro = true;
G.optSel = 4; press('confirm'); assert(G.resetAsk); press('down'); assert(!G.resetAsk && Save.data.unlocked === 2);
console.log('OK  dźwięk, muzyka i pytanie przed skasowaniem postępu');
press('pause'); step(20); is('menu', 'Esc zamyka opcje');
G.menuSel = 0; press('jump', 'confirm'); step(20); is('select', 'Spacja na „Graj”');
press('right'); press('right'); assert.equal(G.catIndex, 2);
press('confirm'); step(20); is('map', 'wybór kota prowadzi na mapę');
assert.equal(G.mapSel, 2); press('right'); assert.equal(G.mapSel, 2, 'zablokowana kraina'); press('left'); assert.equal(G.mapSel, 1);
press('confirm'); step(60); is('card', 'plansza krainy'); press('confirm'); step(5); is('play', 'gra');
press('pause'); step(20); is('pause', 'P – pauza');
press('down'); press('down'); press('confirm'); step(20); is('options', 'Opcje z pauzy'); press('pause'); step(20); is('pause', 'powrót do pauzy');
press('up'); press('confirm'); step(60); is('card', 'krainę można zacząć od nowa'); press('confirm'); step(5);
press('pause'); step(20); press('up'); press('confirm'); step(5); is('map', 'pauza → mapa krain'); assert.equal(G.mapSel, 1);
press('pause'); step(20); press('pause'); is('menu', 'Esc z mapy wraca do menu');
