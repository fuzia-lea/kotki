// Generator poziomów: zapisuje cały plik js/levels.js. Uruchom: node narzedzia/generuj_mapy.js
// Współrzędna y = ile rzędów nad dołem mapy; plat(…, y) i at(…, y) z tym samym y = przedmiot stoi na platformie.
const fs = require('fs');
const path = require('path');
function L(w, h = 14) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const movers = [], winds = [], logs = [], leaves = [], blinks = [], gates = [], books = [], wheels = [], puffs = [], rainbows = [], balloons = [], swings = [], stars = [], dusks = [], orbs = [];
  const api = {
    // krusząca się platforma
    crumble(c0, c1, y) { for (let c = c0; c <= c1; c++) { if (g[h - y][c] !== '.') throw new Error(`zajete = c${c} y${y}`); g[h - y][c] = '='; } return api; },
    // ruchoma płyta: w kafelków szeroka, przesuwa się o dc kolumn i dy rzędów w górę, pełny obieg = czas s
    move(c, w, y, dc, dy, czas) { movers.push({ c, r: h - y, w, dc, dr: -dy, czas }); return api; },
    // pływająca kłoda nad bagnem: y = rząd brzegu (jak ground po bokach)
    log(c, w, y) { logs.push({ c, r: h - y, w }); return api; },
    // rozlewisko: bagno od c0 do c1 między brzegami na wysokości y
    pool(c0, c1, y) { return api.ground(c0, c1, y - 1).row('~', c0, c1, y - 1); },
    // spadający liść: startuje w rzędzie y, opada o `ile` rzędów; dwa liście na zmianę, więc długo się nie czeka
    leaf(c, w, y, ile, czas) { for (const faza of [0, 0.5]) leaves.push({ c, r: h - y, w, ile, czas, faza }); return api; },
    // lód na wierzchu istniejącej ziemi lub platformy (śliski)
    ice(c0, c1, y) { for (let c = c0; c <= c1; c++) { if (g[h - y][c] !== '#') throw new Error(`lód bez ziemi c${c} y${y}`); g[h - y][c] = 'I'; } return api; },
    // migoczący kryształ: faza 0 i 0.5 = dwa naprzemienne rytmy (na chwilę oba są widoczne)
    blink(c, w, y, faza) { blinks.push({ c, r: h - y, w, czas: 3.2, faza }); return api; },
    // brama w kolumnie c na ziemi o wysokości y (nad nią mur po sam szczyt), przycisk w (bc, by), drugi zawsze 2 pola za bramą; otwarta `czas` s
    gate(c, y, bc, by, czas) {
      for (let q = y + 4; q <= h; q++) g[h - q][c] = '#';
      for (const [a, b] of [[bc, by], [c + 2, y]]) if (g[h - 1 - b][a] !== '.' || g[h - b][a] !== '#') throw new Error(`przycisk c${a} y${b}`);
      gates.push({ c, r: h - y - 3, btns: [{ c: bc, r: h - 1 - by }, { c: c + 2, r: h - 1 - y }], czas }); return api;
    },
    // latająca książka (2 pola): z kotkiem leci o dc kolumn i dy rzędów w górę w `czas` s
    book(c, y, dc, dy, czas) { books.push({ c, r: h - y, dc, dr: -dy, czas }); return api; },
    // koło zębate: oś w kolumnie c na wysokości y, promień R, n podestów, obrót w `czas` s
    wheel(c, y, R, n, czas) { wheels.push({ c, r: h - y, R, n, czas }); return api; },
    // miękka chmurka: zapada się pod kotkiem, w końcu się rozwiewa
    puff(c, w, y) { puffs.push({ c, r: h - y, w }); return api; },
    // tęcza od brzegu kolumny c przez w pól: zaczyna się na wysokości y, kończy na y+dy, w środku wygięta o `up`; dzwoneczki [[c, y], …], trwa `czas` s
    rainbow(c, y, w, up, dy, czas, bells) {
      if (Math.abs(dy) >= up * 4) throw new Error(`tęcza c${c}: za mało wygięta`);
      for (const [a, b] of bells) if (g[h - 1 - b][a] !== '.') throw new Error(`dzwonek c${a} y${b}`);
      rainbows.push({ c, r: h - y, w, up, dr: -dy, czas, bells: bells.map(([a, b]) => ({ c: a, r: h - 1 - b })) }); return api;
    },
    // balon z koszem (2 pola): z kotkiem leci o dc kolumn i dy rzędów w górę w `czas` s, u celu po 1 s pęka
    balloon(c, y, dc, dy, czas) { balloons.push({ c, r: h - y, dc, dr: -dy, czas }); return api; },
    // huśtawka: siedzisko w najniższym punkcie na wysokości y pod kolumną c, liny `len` pól, wychylenie amp (rad), pełny obieg `czas` s
    swing(c, y, len, amp, czas, faza = 0) { swings.push({ c, r: h - y - len, len, amp, czas, faza }); return api; },
    // spadająca gwiazda (2 pola): co `czas` s błysk, upadek i chwilowy stopień na wysokości y
    star(c, y, faza = 0, czas = 4.4) { stars.push({ c, r: h - y, czas, faza }); return api; },
    // platformy dnia (sun) i nocy (moon) oraz kula, która zamienia porę (orb)
    sun(c, w, y) { dusks.push({ c, r: h - y, w, noc: 0 }); return api; },
    moon(c, w, y) { dusks.push({ c, r: h - y, w, noc: 1 }); return api; },
    orb(c, y) { if (g[h - 1 - y][c] !== '.') throw new Error(`kula c${c} y${y}`); orbs.push({ c, r: h - 1 - y }); return api; },
    // słup wiatru: kolumny c0..c1, od dołu mapy do rzędu yTop włącznie
    wind(c0, c1, yTop) { winds.push({ c: c0, r: h - 1 - yTop, w: c1 - c0 + 1, h: yTop + 1 }); return api; },
    ground(c0, c1, y) { for (let c = c0; c <= c1; c++) for (let r = h - y; r < h; r++) g[r][c] = '#'; return api; },
    plat(c0, c1, y) { for (let c = c0; c <= c1; c++) g[h - y][c] = '#'; return api; },
    ceil(c0, c1, rows) { for (let c = c0; c <= c1; c++) for (let r = 0; r < rows; r++) g[r][c] = '#'; return api; },
    at(ch, c, y) { if (g[h - 1 - y][c] !== '.') throw new Error(`zajete ${ch} c${c} y${y}`); g[h - 1 - y][c] = ch; return api; },
    row(ch, c0, c1, y) { for (let c = c0; c <= c1; c++) api.at(ch, c, y); return api; },
    out() { return { map: g.map(r => r.join('')), movers, winds, logs, leaves, blinks, gates, books, wheels, puffs, rainbows, balloons, swings, stars, dusks, orbs }; },
  };
  return api;
}

const levels = [];

// 1. Zaczarowany Las
levels.push(L(96)
  .ground(0, 14, 2).at('P', 2, 2).at('T', 5, 2).at('T', 7, 2).at('M', 12, 2)
  .plat(8, 10, 4).at('T', 9, 4)
  .ground(17, 26, 2).row('^', 20, 21, 2).at('T', 20, 4).at('R', 24, 2)
  .at('S', 18, 2).plat(19, 21, 7).at('Z', 20, 7)
  .ground(27, 45, 3).at('X', 29, 3).at('T', 31, 3).at('T', 33, 3).at('W', 35, 5).at('K', 37, 3)
  .row('~', 40, 41, 3).at('R', 44, 3)
  .plat(47, 48, 3).at('T', 47, 3)
  .ground(50, 62, 3).at('T', 52, 3).at('M', 54, 3).at('T', 56, 3).at('M', 59, 3).at('R', 61, 3).at('K', 51, 3)
  .plat(55, 57, 5).at('X', 55, 5).plat(59, 60, 8).at('Z', 60, 8)
  .ground(65, 80, 2).row('^', 68, 69, 2).at('T', 68, 4).at('K', 71, 2).at('T', 72, 2).at('T', 74, 2)
  .plat(75, 77, 4).at('T', 76, 4).at('W', 79, 4).at('S', 75, 4).plat(71, 73, 9).at('Z', 72, 9)
  .ground(83, 95, 3).at('R', 84, 3).at('T', 85, 3).at('T', 87, 3).at('T', 89, 3).at('T', 91, 3)
  .out());

// Las 2. Stare Korzenie – bagno i pływające kłody
levels.push(L(98)
  .ground(0, 13, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 11, 3)
  .pool(14, 20, 3).log(15, 2, 3).log(18, 2, 3).at('T', 16, 4).at('T', 19, 4)
  .ground(21, 31, 3).at('R', 22, 3).at('X', 25, 3).at('K', 28, 3).at('T', 30, 3)
  .plat(27, 29, 6).at('T', 28, 6).plat(31, 33, 9).at('Z', 32, 9)
  .pool(32, 43, 3).log(33, 2, 3).log(37, 2, 3).log(41, 2, 3).at('T', 35, 5).at('T', 38, 4).at('W', 40, 7)
  .ground(44, 56, 4).at('R', 45, 4).row('^', 48, 49, 4).at('T', 48, 7).at('K', 51, 4).at('T', 53, 4).at('M', 55, 4)
  .plat(52, 54, 7).at('X', 53, 7)
  .pool(57, 66, 4).log(58, 2, 4).log(62, 3, 4).at('T', 59, 5).at('T', 63, 5).plat(60, 61, 6).plat(63, 65, 9).at('Z', 64, 9)
  .ground(67, 78, 4).at('R', 68, 4).at('K', 70, 4).at('T', 72, 4).at('W', 73, 6).at('X', 75, 4).at('T', 77, 4)
  .ground(81, 97, 3).at('R', 82, 3).at('T', 85, 3).at('M', 87, 3).row('^', 89, 90, 3).at('T', 89, 6).at('T', 92, 3).at('S', 93, 3)
  .at('T', 96, 3).plat(95, 97, 8).at('Z', 96, 8)
  .out());

// Las 3. Jesienne Ruiny – spadające liście
levels.push(L(100)
  .ground(0, 12, 2).at('P', 2, 2).at('T', 5, 2).at('T', 7, 2).at('M', 10, 2)
  .leaf(15, 2, 6, 6, 5).at('T', 16, 6)
  .ground(20, 32, 2).at('R', 21, 2).at('T', 24, 2).row('^', 26, 27, 2).at('T', 26, 4).at('X', 29, 2).at('K', 31, 2)
  .plat(21, 23, 5).leaf(25, 2, 9, 5, 5).plat(28, 30, 9).at('Z', 29, 9)
  .leaf(35, 2, 6, 6, 5).at('T', 36, 5).leaf(39, 3, 7, 7, 5).at('T', 40, 6)
  .ground(44, 55, 3).at('R', 45, 3).at('K', 46, 3).at('M', 48, 3).at('T', 50, 3).at('W', 52, 5).at('T', 54, 3)
  .plat(49, 51, 6).at('X', 50, 6)
  .ground(56, 60, 5).at('T', 58, 5).leaf(63, 2, 8, 8, 5).at('T', 64, 7)
  .ground(67, 78, 4).at('R', 68, 4).row('^', 70, 71, 4).at('T', 70, 7).at('T', 74, 4).at('M', 75, 4).at('K', 76, 4).at('X', 77, 4)
  .plat(73, 75, 7).at('T', 74, 7).leaf(77, 2, 11, 6, 5).plat(80, 81, 10).at('Z', 81, 10)
  .ground(82, 99, 3).at('R', 83, 3).at('T', 86, 3).row('^', 88, 89, 3).at('T', 88, 6).at('W', 91, 6).at('M', 92, 3).at('T', 94, 3)
  .at('S', 95, 3).at('T', 98, 3).plat(97, 99, 8).at('Z', 98, 8)
  .out());

// Las 4. Fioletowa Gęstwina – grzyby-trampoliny
levels.push(L(104)
  .ground(0, 13, 2).at('P', 2, 2).at('T', 5, 2).at('B', 8, 2).at('T', 8, 6).plat(10, 12, 7).at('T', 11, 7).at('M', 12, 2)
  .ground(16, 28, 3).at('R', 17, 3).at('T', 19, 3).at('X', 21, 3).at('K', 23, 3).at('T', 25, 3).row('^', 26, 27, 3).at('T', 26, 6).at('B', 28, 3)
  .ground(29, 31, 8).at('T', 30, 8).plat(24, 25, 10).at('Z', 24, 10)
  .ground(32, 45, 3).at('R', 33, 3).at('T', 35, 3).at('M', 37, 3).at('K', 39, 3).at('T', 41, 3).at('W', 42, 5).at('X', 43, 3)
  .plat(47, 49, 2).at('B', 48, 2).at('T', 48, 5).at('T', 51, 7)
  .ground(53, 64, 5).at('R', 54, 5).row('^', 56, 57, 5).at('T', 56, 8).at('K', 59, 5).at('M', 61, 5).at('T', 62, 5).at('B', 64, 5)
  .plat(61, 62, 10).at('Z', 62, 10)
  .ground(68, 80, 3).at('R', 69, 3).at('X', 71, 3).at('K', 73, 3).at('T', 74, 3).at('W', 76, 5).at('T', 78, 3).at('B', 80, 3)
  .plat(84, 85, 6).at('B', 85, 6).at('T', 85, 9).plat(88, 90, 10).at('T', 89, 10).plat(93, 94, 12).at('Z', 94, 12)
  .ground(83, 103, 3).at('R', 86, 3).at('T', 88, 3).row('^', 90, 91, 3).at('T', 90, 6).at('M', 94, 3).at('T', 96, 3).at('K', 98, 3)
  .at('T', 100, 3).at('T', 102, 3)
  .out());

// Las 5. Ucieczka przez Noc – ekran sam się przesuwa, chmura goni aż do Złotej Kuwety (G)
levels.push(L(136)
  .ground(0, 16, 3).at('P', 5, 3).at('T', 10, 3).at('T', 12, 3).row('^', 15, 15, 3).at('T', 15, 6)
  .ground(19, 29, 3).at('T', 22, 3).at('M', 25, 3).at('T', 28, 3)
  .pool(30, 37, 3).log(31, 2, 3).log(35, 2, 3).at('T', 32, 4).at('T', 35, 5)
  .ground(38, 50, 3).at('R', 39, 3).at('S', 42, 3).plat(44, 47, 7).at('T', 45, 7).at('T', 46, 7).at('T', 48, 3)
  .leaf(53, 2, 6, 5, 4).at('T', 54, 5)
  .ground(58, 70, 3).at('R', 59, 3).at('T', 61, 3).at('M', 63, 3).at('T', 66, 3).at('B', 70, 3).at('T', 72, 8)
  .ground(74, 82, 6).at('T', 76, 6).at('T', 80, 6)
  .ground(83, 94, 4).at('R', 84, 4).at('T', 86, 4).row('^', 88, 89, 4).at('T', 88, 7).at('T', 92, 4)
  .pool(95, 103, 4).log(96, 2, 4).log(100, 3, 4).at('T', 97, 5).at('T', 101, 5)
  .ground(104, 114, 4).at('R', 105, 4).at('T', 108, 4).at('W', 110, 7).at('T', 112, 4)
  .ground(117, 135, 3).row('~', 120, 121, 3).at('T', 120, 6).at('T', 124, 3).at('T', 126, 3).at('G', 130, 3)
  .out());

// 2. Kryształowe Jaskinie
levels.push(L(100)
  .ceil(0, 99, 2)
  .ground(0, 12, 2).at('P', 2, 2).at('T', 5, 2).at('T', 8, 2).at('M', 10, 2)
  .ground(13, 16, 3).at('T', 15, 3).ground(17, 20, 4).at('T', 19, 4)
  .crumble(21, 23, 2).at('Z', 22, 2)
  .ground(24, 34, 4).at('R', 25, 4).row('^', 28, 29, 4).at('T', 28, 6).at('X', 32, 4).at('W', 33, 6).at('K', 26, 4)
  .ground(35, 44, 2).plat(35, 44, 5).at('T', 37, 2).at('K', 39, 2).at('T', 40, 2).at('T', 43, 2).at('X', 42, 5)
  .crumble(37, 38, 8).crumble(40, 41, 10).at('Z', 41, 10)
  .ground(45, 56, 2).at('R', 46, 2).row('~', 48, 49, 2).at('T', 51, 2).at('M', 53, 2).at('T', 55, 2)
  .plat(58, 59, 3).at('T', 58, 5)
  .ground(61, 75, 3).at('R', 62, 3).plat(64, 66, 6).at('T', 65, 6).at('X', 66, 6)
  .plat(69, 71, 8).at('T', 70, 8).at('W', 68, 5).at('M', 73, 3).at('K', 70, 3)
  .crumble(74, 75, 9).at('Z', 75, 9)
  .ground(78, 99, 2).at('R', 79, 2).row('^', 82, 83, 2).at('T', 82, 4).at('K', 86, 2).at('T', 89, 2)
  .at('W', 90, 4).at('T', 92, 2).at('T', 95, 2)
  .out());

// Jaskinie 2. Lodowa Komora – śliski lód
levels.push(L(100)
  .ceil(0, 99, 2)
  .ground(0, 13, 3).ice(8, 13, 3).at('P', 2, 3).at('T', 5, 3).at('T', 10, 3)
  .ground(16, 30, 3).ice(18, 25, 3).at('R', 16, 3).at('T', 19, 3).row('^', 22, 23, 3).at('T', 22, 6).at('X', 26, 3).at('K', 29, 3)
  .plat(24, 26, 6).at('T', 25, 6).plat(28, 30, 9).at('Z', 29, 9)
  .ground(33, 45, 4).ice(36, 45, 4).at('R', 34, 4).at('T', 36, 4).at('W', 38, 6).at('T', 39, 4).at('T', 43, 4)
  .ground(46, 50, 6).ice(46, 50, 6).at('T', 48, 6).plat(54, 57, 5).ice(54, 57, 5).at('T', 55, 5)
  .ground(61, 74, 3).ice(66, 71, 3).at('R', 62, 3).at('K', 64, 3).at('T', 66, 3).at('M', 69, 3).at('X', 72, 3).at('T', 74, 3)
  .plat(67, 69, 6).ice(67, 69, 6).at('T', 68, 6).plat(71, 73, 9).at('Z', 72, 9)
  .ground(78, 99, 3).ice(81, 92, 3).at('R', 79, 3).row('^', 84, 85, 3).at('T', 84, 6).at('T', 88, 3).row('^', 91, 91, 3).at('T', 91, 6)
  .crumble(87, 88, 6).plat(90, 92, 9).at('Z', 91, 9).at('K', 94, 3).at('X', 96, 3).at('T', 98, 3).at('T', 93, 3)
  .out());

// Jaskinie 3. Świecące Ogrody – migoczące kryształy
levels.push(L(104)
  .ceil(0, 103, 2)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3)
  .blink(14, 2, 3, 0).blink(18, 2, 3, 0.5).at('T', 14, 5).at('T', 18, 5)
  .ground(22, 33, 3).at('R', 23, 3).at('T', 26, 3).at('X', 29, 3).at('K', 32, 3).at('W', 30, 6)
  .blink(26, 2, 6, 0).blink(29, 2, 9, 0.5).at('Z', 30, 9)
  .blink(35, 2, 4, 0).blink(38, 2, 5, 0.5).blink(42, 2, 5, 0).at('T', 35, 6).at('T', 39, 7).at('T', 42, 7)
  .ground(45, 58, 5).at('R', 46, 5).row('^', 49, 50, 5).at('T', 49, 8).at('M', 52, 5).at('X', 54, 5).at('T', 55, 5).at('K', 57, 5)
  .blink(60, 2, 5, 0.5).blink(64, 2, 4, 0).at('T', 61, 6).at('T', 65, 6)
  .ground(68, 80, 3).at('R', 69, 3).at('T', 71, 3).at('K', 73, 3).at('T', 75, 3).at('W', 77, 6).at('X', 78, 3)
  .plat(73, 75, 6).at('T', 74, 6).blink(77, 2, 9, 0).at('Z', 78, 9)
  .blink(82, 2, 3, 0).crumble(85, 86, 4).blink(88, 2, 4, 0.5).at('T', 82, 5).at('T', 88, 6)
  .ground(91, 103, 3).at('R', 92, 3).at('T', 94, 3).row('~', 96, 97, 3).at('T', 96, 6).at('T', 99, 3).at('K', 101, 3).at('T', 102, 3)
  .blink(93, 2, 6, 0).plat(97, 99, 9).at('Z', 98, 9)
  .out());

// Jaskinie 4. Bursztynowa Kopalnia – spadające stalaktyty (V pod stropem)
levels.push(L(106)
  .ceil(0, 105, 2)
  .ground(0, 14, 3).at('P', 2, 3).at('T', 5, 3).at('V', 9, 11).at('T', 9, 3).at('V', 11, 11).at('T', 13, 3)
  .ground(17, 32, 3).at('R', 18, 3).at('T', 21, 3).at('V', 23, 11).at('T', 24, 3).at('V', 26, 11).at('X', 27, 3).at('V', 29, 11).at('T', 30, 3).at('K', 31, 3)
  .plat(19, 21, 6).at('T', 20, 6).crumble(16, 17, 9).at('Z', 17, 9)
  .ground(33, 45, 5).at('R', 34, 5).row('^', 36, 37, 5).at('T', 36, 8).at('V', 40, 11).at('T', 40, 5).at('W', 42, 8).at('T', 43, 5).at('M', 44, 5)
  .plat(49, 51, 5).at('V', 50, 11).at('T', 50, 5)
  .ground(54, 68, 4).at('R', 55, 4).at('T', 57, 4).at('T', 60, 4).at('K', 62, 4).at('X', 65, 4).at('V', 66, 11).at('T', 67, 4)
  .plat(58, 60, 7).at('T', 59, 7).plat(62, 64, 10).at('Z', 63, 10)
  .move(70, 2, 4, 4, 0, 5).at('T', 72, 6)
  .ground(77, 105, 3).at('R', 78, 3).at('V', 81, 11).at('T', 82, 3).at('V', 84, 11).at('T', 85, 3).row('~', 87, 88, 3).at('T', 87, 6)
  .at('X', 90, 3).at('K', 92, 3).plat(90, 92, 6).crumble(94, 95, 9).at('Z', 95, 9).at('V', 97, 11).at('T', 96, 3).at('M', 98, 3)
  .at('T', 99, 3).at('V', 101, 11).at('T', 103, 3)
  .out());

// Jaskinie 5. Ucieczka z Głębin – goni lawina kryształów
levels.push(L(150)
  .ceil(0, 149, 2)
  .ground(0, 18, 3).ice(12, 17, 3).at('P', 5, 3).at('T', 10, 3).at('T', 13, 3)
  .ground(22, 34, 3).at('T', 24, 3).row('^', 26, 26, 3).at('T', 26, 6).at('V', 31, 11).at('T', 32, 3)
  .blink(36, 3, 3, 0).blink(40, 3, 3, 0.5).at('T', 37, 5).at('T', 41, 5)
  .ground(44, 58, 3).ice(53, 58, 3).at('R', 45, 3).at('T', 47, 3).at('M', 50, 3).at('T', 53, 3).at('T', 56, 3)
  .crumble(61, 64, 4).at('T', 62, 5).crumble(66, 69, 5).at('T', 67, 6)
  .ground(72, 86, 4).at('R', 73, 4).at('T', 75, 4).at('T', 78, 4).at('V', 79, 11).row('^', 82, 83, 4).at('T', 82, 7)
  .ground(88, 96, 6).at('T', 90, 6).at('T', 94, 6)
  .ground(97, 110, 3).at('R', 98, 3).at('T', 101, 3).at('M', 104, 3).at('T', 107, 3).at('V', 108, 11)
  .crumble(112, 115, 3).at('T', 113, 4).blink(117, 3, 3, 0).blink(121, 3, 3, 0.5).at('T', 118, 5).at('T', 122, 5)
  .ground(125, 149, 3).at('R', 126, 3).at('T', 129, 3).row('^', 132, 133, 3).at('T', 132, 6).at('T', 137, 3).at('T', 139, 3).at('G', 143, 3)
  .out());

// 3. Ruiny Zamku
levels.push(L(104)
  .ground(0, 14, 2).ground(9, 9, 5).at('P', 2, 2).at('T', 5, 2).at('T', 7, 2).at('T', 9, 5)
  .move(15, 2, 3, 0, 5, 6).plat(11, 13, 9).at('Z', 12, 9)
  .ground(18, 30, 3).at('R', 19, 3).at('M', 22, 3).at('T', 24, 3).at('M', 26, 3).at('T', 28, 3)
  .plat(23, 25, 6).at('X', 24, 6).at('K', 29, 3)
  .ground(31, 46, 3).row('^', 31, 33, 3).at('T', 32, 6).at('R', 35, 3).at('T', 38, 3).at('K', 40, 3)
  .at('T', 43, 3).at('W', 44, 5)
  .ground(47, 49, 5).at('T', 48, 5).ground(50, 52, 7).at('T', 51, 7)
  .move(53, 2, 9, 8, 0, 7).plat(64, 66, 10).at('Z', 65, 10)
  .ground(56, 62, 6).at('R', 57, 6).at('X', 60, 6).at('T', 62, 6)
  .ground(63, 75, 2).row('~', 66, 67, 2).at('K', 64, 2).at('T', 66, 5).at('T', 69, 2).at('M', 72, 2).at('T', 74, 2)
  .ground(79, 103, 3).at('R', 80, 3).at('T', 84, 3).at('W', 86, 5).at('T', 88, 3).row('^', 90, 91, 3)
  .at('T', 92, 3).at('K', 94, 3).at('T', 96, 3).at('X', 98, 3).at('T', 100, 3)
  .move(87, 2, 6, 6, 0, 6).plat(96, 97, 9).at('Z', 97, 9)
  .out());

// Ruiny 2. Zarośnięty Dziedziniec – przyciski na łapkę i bramy
levels.push(L(104)
  .ground(0, 30, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).gate(14, 3, 10, 3, 3).at('T', 12, 3)
  .at('R', 18, 3).at('T', 20, 3).at('M', 22, 3).at('X', 25, 3).at('T', 27, 3).at('K', 29, 3).plat(22, 24, 6).at('T', 23, 6)
  .ground(34, 50, 3).at('R', 35, 3).at('T', 37, 3).row('^', 41, 42, 3).at('T', 41, 6).at('T', 44, 3).gate(46, 3, 38, 3, 4)
  .plat(36, 38, 6).plat(40, 42, 9).at('Z', 41, 9).at('T', 50, 3)
  .ground(54, 78, 4).at('R', 55, 4).at('T', 57, 4).at('W', 58, 6).at('T', 60, 4).at('X', 62, 4).at('K', 66, 4).at('T', 68, 4)
  .plat(63, 65, 7).gate(71, 4, 64, 7, 4).at('T', 75, 4).plat(74, 75, 7).at('T', 74, 7).plat(77, 78, 10).at('Z', 78, 10)
  .ground(82, 103, 3).at('R', 83, 3).at('T', 85, 3).row('^', 88, 89, 3).at('T', 88, 6).at('X', 91, 3).at('K', 94, 3).at('T', 95, 3)
  .plat(91, 93, 6).at('T', 92, 6).plat(87, 88, 9).at('Z', 87, 9).gate(97, 3, 86, 3, 4.5).at('T', 101, 3).at('T', 102, 3)
  .out());

// Ruiny 3. Ogrody Czarodzieja – latające książki
levels.push(L(112)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3).book(13, 3, 6, 0, 2.2).at('T', 17, 4)
  .ground(22, 34, 3).at('R', 23, 3).at('T', 25, 3).at('X', 27, 3).at('K', 31, 3).at('T', 33, 3).at('W', 28, 6)
  .book(27, 6, 3, 3, 1.8).plat(34, 36, 10).at('Z', 35, 10)
  .book(36, 3, 6, 3, 2.4).at('T', 40, 6)
  .ground(46, 58, 5).at('R', 47, 5).at('T', 49, 5).row('^', 51, 52, 5).at('T', 51, 8).at('X', 54, 5).at('T', 55, 5).at('K', 57, 5)
  .book(59, 5, 8, 0, 2.6).at('T', 62, 6).at('T', 66, 6)
  .ground(71, 82, 4).at('R', 72, 4).at('T', 74, 4).at('M', 76, 4).at('T', 78, 4).at('X', 79, 4).at('K', 81, 4)
  .plat(74, 76, 7).at('T', 75, 7).book(77, 7, 0, 3, 1.8).plat(80, 82, 11).at('Z', 81, 11)
  .book(83, 4, 4, 2, 2).at('T', 86, 6).book(90, 6, 5, -2, 2).at('T', 93, 6)
  .ground(98, 111, 3).at('R', 99, 3).at('T', 101, 3).row('~', 103, 104, 3).at('T', 103, 6).at('T', 106, 3).at('X', 107, 3).at('K', 109, 3).at('T', 110, 3)
  .plat(100, 101, 6).at('T', 100, 6).plat(104, 106, 9).at('Z', 105, 9)
  .out());

// Ruiny 4. Podniebne Zegary – obracające się koła zębate
levels.push(L(110)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3).wheel(17, 4, 2.5, 4, 7).at('T', 17, 7)
  .ground(22, 34, 3).at('R', 23, 3).at('T', 25, 3).at('T', 28, 3).at('X', 30, 3).at('K', 33, 3).at('W', 28, 6)
  .wheel(38, 6, 3, 4, 7).at('T', 38, 9).plat(41, 43, 11).at('Z', 42, 11)
  .ground(43, 55, 6).at('R', 44, 6).at('T', 46, 6).row('^', 48, 49, 6).at('T', 48, 9).at('T', 51, 6).at('M', 53, 6).at('T', 55, 6)
  .wheel(61, 6, 3, 4, 7).at('T', 61, 9)
  .ground(67, 80, 4).at('R', 68, 4).at('T', 70, 4).at('X', 72, 4).at('K', 75, 4).at('T', 77, 4).at('T', 79, 4)
  .plat(70, 72, 7).at('T', 71, 7).plat(74, 76, 10).at('Z', 75, 10)
  .wheel(84, 5, 2.5, 4, 7).at('T', 84, 8).wheel(91, 5, 2.5, 4, 7).at('T', 91, 8).plat(87, 88, 10).at('Z', 87, 10)
  .ground(96, 109, 3).at('R', 97, 3).at('T', 99, 3).row('^', 101, 102, 3).at('T', 101, 6).at('X', 104, 3).at('T', 105, 3).at('K', 107, 3).at('T', 108, 3)
  .out());

// Ruiny 5. Ucieczka przy Pełni – bramy, książki i koła w pośpiechu
levels.push(L(152)
  .ground(0, 18, 3).at('P', 5, 3).at('T', 8, 3).at('T', 10, 3).gate(15, 3, 11, 3, 3)
  .ground(22, 36, 3).at('T', 24, 3).row('^', 27, 27, 3).at('T', 27, 6).at('M', 31, 3).at('T', 34, 3)
  .book(37, 3, 5, 0, 1.3).at('T', 40, 4)
  .ground(45, 61, 3).at('R', 46, 3).at('T', 48, 3).at('T', 52, 3).row('^', 54, 54, 3).at('T', 54, 6).gate(58, 3, 50, 3, 4)
  .wheel(66, 4, 2.5, 4, 6).at('T', 66, 7)
  .ground(71, 85, 4).at('R', 72, 4).at('T', 74, 4).at('T', 77, 4).at('M', 80, 4).at('T', 83, 4).crumble(87, 90, 5).at('T', 88, 6)
  .ground(93, 105, 3).at('R', 94, 3).at('T', 96, 3).row('^', 99, 100, 3).at('T', 99, 6).at('T', 103, 3).book(106, 3, 5, 0, 1.3).at('T', 109, 4)
  .ground(114, 151, 3).at('R', 115, 3).at('T', 117, 3).at('T', 122, 3).row('^', 125, 125, 3).at('T', 125, 6).gate(129, 3, 119, 3, 4)
  .at('T', 133, 3).at('T', 136, 3).at('T', 139, 3).at('G', 145, 3)
  .out());

// 4. Zamek w Chmurach
levels.push(L(110)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3)
  .plat(16, 19, 4).at('T', 17, 4).wind(20, 22, 10).plat(24, 26, 10).at('Z', 25, 10)
  .ground(23, 34, 3).at('R', 24, 3).row('^', 28, 29, 3).at('T', 28, 6).at('T', 31, 3).at('W', 32, 5).at('X', 33, 3).at('K', 26, 3)
  .plat(36, 38, 5).at('T', 37, 5).plat(41, 43, 8).at('T', 42, 8).plat(46, 48, 6).at('T', 47, 6)
  .wind(44, 45, 11).at('Z', 45, 11)
  .ground(50, 62, 3).at('R', 51, 3).at('T', 53, 3).at('K', 55, 3).at('T', 57, 3).at('M', 59, 3)
  .ground(66, 80, 4).at('R', 67, 4).row('^', 70, 71, 4).at('T', 70, 7).at('W', 73, 6).at('T', 79, 4)
  .plat(75, 77, 7).at('X', 76, 7).at('T', 77, 4).at('K', 80, 4)
  .plat(82, 83, 5).at('T', 83, 5).wind(84, 84, 10).plat(86, 88, 10).at('Z', 87, 10)
  .ground(85, 109, 3).at('R', 86, 3).at('T', 88, 3).row('~', 90, 91, 3).at('T', 94, 3).at('M', 96, 3)
  .at('T', 98, 3).at('M', 100, 3).at('T', 102, 3).at('K', 104, 3).at('T', 106, 3)
  .out());

// Chmury 2. Puszyste Ogrody – miękkie chmurki, w których kotek się zapada
levels.push(L(106)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3)
  .puff(14, 3, 3).at('T', 15, 5).puff(19, 3, 4).at('T', 20, 6)
  .ground(24, 36, 3).at('R', 25, 3).at('T', 27, 3).at('X', 29, 3).at('K', 33, 3).at('T', 35, 3)
  .plat(28, 30, 6).at('T', 29, 6).puff(32, 3, 8).plat(36, 38, 10).at('Z', 37, 10)
  .puff(38, 3, 4).at('T', 39, 5).puff(43, 3, 6).at('T', 44, 7).puff(48, 3, 5).at('T', 49, 6).at('W', 46, 9)
  .ground(53, 66, 4).at('R', 54, 4).row('^', 57, 58, 4).at('T', 57, 7).at('T', 60, 4).at('X', 62, 4).at('M', 64, 4).at('K', 65, 4)
  .plat(60, 62, 7).at('T', 61, 7)
  .puff(67, 3, 5).at('T', 68, 6).puff(72, 3, 7).at('T', 73, 8).puff(76, 3, 10).at('Z', 77, 11)
  .ground(80, 92, 4).at('R', 81, 4).at('T', 83, 4).row('^', 85, 86, 4).at('T', 85, 7).at('T', 88, 4).at('W', 89, 6).at('X', 90, 4).at('T', 92, 4).at('K', 91, 4)
  .puff(94, 3, 4).at('T', 95, 5)
  .ground(98, 105, 3).at('R', 99, 3).at('T', 101, 3).at('T', 104, 3).puff(99, 3, 6).plat(103, 105, 9).at('Z', 104, 9)
  .out());

// Chmury 3. Tęczowe Mosty – dzwoneczki i znikające tęcze
levels.push(L(112)
  .ground(0, 13, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).rainbow(14, 3, 8, 1.2, 0, 4, [[11, 3], [25, 3]]).at('T', 18, 5)
  .ground(22, 36, 3).at('R', 23, 3).at('T', 27, 3).at('M', 29, 3).at('X', 31, 3).at('T', 33, 3).at('K', 35, 3)
  .plat(29, 32, 6).at('T', 30, 6).rainbow(33, 6, 8, 1.2, 3, 4, [[32, 6], [42, 9]]).plat(41, 44, 9).at('Z', 44, 9)
  .rainbow(37, 3, 9, 1.4, 1, 4, [[36, 3], [49, 4]]).at('T', 41, 6)
  .ground(46, 60, 4).at('R', 47, 4).row('^', 51, 52, 4).at('T', 51, 7).at('T', 55, 4).at('W', 56, 6).at('T', 58, 4)
  .rainbow(61, 4, 8, 1.2, 0, 3.5, [[60, 4], [70, 4]]).at('T', 65, 6)
  .ground(69, 72, 4).at('T', 71, 4).plat(69, 71, 8).at('Z', 70, 8).rainbow(73, 4, 8, 1.2, 0, 3.5, [[72, 6], [82, 4]]).at('T', 77, 6)
  .ground(81, 95, 4).at('R', 83, 4).at('T', 84, 4).at('X', 86, 4).at('T', 88, 4).at('K', 90, 4).at('T', 92, 4).at('M', 93, 4)
  .plat(85, 88, 7).at('T', 86, 7).rainbow(89, 7, 6, 1, 2, 4, [[88, 7], [96, 9]]).plat(95, 97, 9).at('Z', 97, 9)
  .rainbow(96, 4, 7, 1.2, -1, 3.5, [[95, 4], [104, 3]]).at('T', 99, 6)
  .ground(103, 111, 3).at('R', 105, 3).at('T', 107, 3).at('T', 109, 3)
  .out());

// Chmury 4. Balonowy Port – balony, które pękają u celu
levels.push(L(112)
  .ground(0, 13, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3).balloon(15, 3, 5, 3, 2).at('T', 18, 6)
  .ground(24, 36, 6).at('R', 25, 6).at('T', 27, 6).at('X', 29, 6).at('K', 32, 6).at('T', 34, 6).at('W', 30, 8)
  .plat(26, 28, 9).at('T', 27, 9).balloon(30, 9, 0, 3, 1.6).plat(33, 35, 12).at('Z', 34, 12)
  .balloon(38, 6, 6, 0, 2).at('T', 41, 7)
  .ground(49, 62, 4).at('R', 50, 4).at('T', 52, 4).row('^', 54, 55, 4).at('T', 54, 7).at('X', 57, 4).at('T', 59, 4).at('K', 61, 4)
  .balloon(64, 4, 4, 3, 1.8).at('T', 66, 7).at('T', 70, 8).plat(70, 72, 10).at('Z', 71, 10).balloon(73, 7, 3, -2, 1.6).at('T', 75, 8)
  .ground(80, 92, 4).at('R', 81, 4).at('T', 83, 4).at('T', 85, 4).at('M', 87, 4).at('X', 88, 4).at('T', 90, 4).at('K', 91, 4)
  .plat(84, 86, 7).at('T', 85, 7).balloon(88, 7, 0, 4, 1.8).plat(91, 93, 11).at('Z', 92, 11)
  .balloon(94, 4, 5, 1, 1.8).at('T', 97, 7)
  .ground(103, 111, 3).at('R', 104, 3).at('T', 106, 3).at('T', 108, 3).at('T', 110, 3)
  .out());

// Chmury 5. Ucieczka przez Śnieżycę – chmurki, tęcze i balon w pośpiechu
levels.push(L(152)
  .ground(0, 18, 3).at('P', 5, 3).at('T', 8, 3).at('T', 10, 3).at('T', 13, 3).rainbow(19, 3, 8, 1.2, 0, 3, [[16, 3], [29, 3]]).at('T', 23, 5)
  .ground(27, 40, 3).at('T', 31, 3).row('^', 34, 34, 3).at('T', 34, 6).at('M', 37, 3).at('T', 39, 3)
  .puff(42, 3, 3).at('T', 43, 4).puff(47, 3, 4).at('T', 48, 5).puff(52, 3, 4).at('T', 53, 5)
  .ground(57, 70, 3).at('R', 58, 3).at('T', 60, 3).row('^', 63, 64, 3).at('T', 63, 6).at('T', 68, 3)
  .balloon(72, 3, 5, 2, 1.2).at('T', 75, 6)
  .ground(81, 95, 4).at('R', 82, 4).at('T', 84, 4).at('T', 87, 4).at('M', 90, 4).at('T', 92, 4)
  .rainbow(96, 4, 8, 1.2, 0, 3, [[94, 4], [105, 4]]).at('T', 100, 6)
  .ground(104, 112, 4).at('R', 106, 4).at('T', 108, 4).at('T', 111, 4)
  .puff(114, 3, 4).at('T', 115, 5).puff(119, 3, 4).at('T', 120, 5)
  .ground(124, 151, 3).at('R', 125, 3).at('T', 128, 3).row('^', 131, 131, 3).at('T', 131, 6).at('T', 135, 3).at('T', 138, 3).at('G', 144, 3)
  .out());

// 5. Kraina Zachodzącego Słońca (finał; kot 1,75 kafelka – pod platformami min. 3 wolne rzędy)
levels.push(L(116)
  .ground(0, 12, 2).at('P', 2, 2).at('T', 5, 2).at('T', 8, 2).at('M', 10, 2)
  .plat(15, 17, 5).at('T', 16, 5).at('S', 12, 2).plat(18, 20, 9).at('Z', 19, 9)
  .ground(21, 33, 3).at('R', 22, 3).at('K', 23, 3).row('^', 25, 27, 3).at('T', 26, 6).at('W', 29, 5).at('X', 31, 3).at('T', 33, 3)
  .ground(36, 40, 5).at('T', 38, 5).ground(41, 44, 7).at('T', 43, 7)
  .ground(47, 60, 4).at('R', 48, 4).row('~', 50, 51, 4).plat(49, 52, 8).at('T', 50, 8).at('T', 51, 8)
  .at('K', 54, 4).at('M', 56, 4).at('T', 58, 4).at('X', 59, 4)
  .move(45, 2, 7, 0, 3, 5).crumble(54, 55, 11).at('Z', 55, 11)
  .plat(63, 64, 6).at('T', 63, 6)
  .ground(66, 80, 3).at('R', 67, 3).row('^', 70, 71, 3).at('T', 70, 6).at('W', 74, 5).at('T', 75, 3)
  .at('X', 77, 3).at('M', 78, 3).at('K', 80, 3)
  .wind(81, 83, 10).plat(85, 87, 10).at('Z', 86, 10)
  .ground(84, 97, 2).at('R', 85, 2).at('T', 87, 2).row('~', 89, 90, 2).plat(88, 91, 6).at('T', 89, 6).at('X', 90, 6)
  .at('T', 92, 2).at('M', 94, 2).at('K', 96, 2)
  .ground(100, 115, 3).at('R', 101, 3).row('^', 104, 105, 3).at('T', 104, 6).at('T', 107, 3).at('W', 108, 5)
  .at('M', 110, 3).at('T', 112, 3).at('T', 114, 3)
  .out());

// Zachód 2. Huśtawki o Zmierzchu
levels.push(L(114)
  .ground(0, 13, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3).swing(17, 4, 5, 0.6, 3.2).at('T', 17, 6)
  .ground(22, 36, 3).at('R', 23, 3).at('T', 26, 3).at('X', 28, 3).at('W', 30, 5).at('K', 32, 3).at('T', 34, 3)
  .plat(27, 30, 7).at('T', 28, 7).swing(34, 8, 4, 0.6, 3.2).plat(38, 40, 11).at('Z', 39, 11)
  .swing(40, 4, 5, 0.6, 3.2).at('T', 40, 6).swing(47, 5, 5, 0.6, 3.2, 0.5).at('T', 47, 7)
  .ground(51, 64, 4).at('R', 52, 4).row('^', 55, 56, 4).at('T', 55, 7).at('T', 59, 4).at('X', 61, 4).at('M', 62, 4).at('K', 64, 4)
  .plat(58, 61, 8).at('T', 59, 8)
  .swing(68, 5, 5, 0.6, 3.2).at('T', 68, 7).plat(72, 74, 9).at('Z', 73, 9)
  .ground(73, 87, 4).at('R', 74, 4).at('T', 76, 4).row('^', 79, 80, 4).at('T', 79, 7).at('X', 82, 4).at('K', 84, 4).at('T', 86, 4).at('M', 87, 4)
  .swing(91, 5, 6, 0.55, 3.2).at('T', 91, 7).swing(98, 5, 5, 0.6, 3.2, 0.5).at('T', 98, 7)
  .ground(102, 113, 3).at('R', 103, 3).at('T', 105, 3).at('T', 108, 3).at('T', 111, 3).plat(105, 107, 7).plat(110, 112, 11).at('Z', 111, 11)
  .out());

// Zachód 3. Deszcz Gwiazd
levels.push(L(114)
  .ground(0, 13, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3)
  .star(16, 4, 0).at('T', 16, 6).star(20, 5, 0.8).at('T', 21, 7)
  .ground(25, 37, 3).at('R', 26, 3).at('T', 29, 3).at('X', 31, 3).at('K', 34, 3).at('T', 36, 3).star(28, 4, 0.5)
  .plat(29, 31, 7).at('T', 30, 7).star(33, 9, 0.2).plat(37, 39, 12).at('Z', 38, 12)
  .star(39, 4, 0).at('T', 40, 6).star(44, 5, 0.8).at('T', 45, 7).star(49, 6, 0.6).at('T', 50, 8)
  .ground(54, 67, 5).at('R', 55, 5).row('^', 58, 59, 5).at('T', 58, 8).at('T', 61, 5).at('X', 63, 5).at('K', 65, 5).at('T', 67, 5).star(61, 6, 0.4)
  .plat(62, 64, 9).at('T', 63, 9)
  .star(70, 6, 0).at('T', 70, 8).star(74, 5, 0.8).at('T', 75, 7).star(73, 10, 0.4).plat(78, 80, 12).at('Z', 79, 12)
  .ground(79, 92, 4).at('R', 80, 4).at('T', 82, 4).star(84, 5, 0.5).at('X', 86, 4).at('W', 87, 7).at('K', 88, 4).at('T', 90, 4).at('M', 91, 4)
  .star(95, 5, 0).at('T', 95, 7).star(99, 5, 0.8).at('T', 100, 7)
  .ground(104, 113, 3).at('R', 105, 3).at('T', 107, 3).at('T', 109, 3).at('T', 112, 3).plat(106, 108, 7).plat(111, 113, 11).at('Z', 112, 11)
  .out());

// Zachód 4. Słońce i Księżyc – kula zamienia dzień w noc, a platformy pojawiają się i znikają
levels.push(L(120)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).orb(10, 6).moon(14, 3, 4).at('T', 15, 5).moon(19, 3, 5).at('T', 20, 6)
  .ground(24, 36, 4).at('R', 25, 4).orb(27, 7).at('M', 32, 4).at('T', 29, 4).at('X', 30, 4).at('K', 33, 4).at('T', 35, 4)
  .moon(29, 3, 8).at('T', 30, 8).moon(33, 3, 11).at('Z', 34, 11)
  .sun(38, 3, 4).at('T', 39, 5).orb(43, 8).moon(45, 3, 5).at('T', 46, 6)
  .ground(50, 63, 4).at('R', 51, 4).row('^', 54, 55, 4).at('T', 54, 7).at('T', 58, 4).at('X', 59, 4).at('K', 61, 4).orb(63, 7)
  .sun(57, 3, 8).at('T', 58, 8).plat(61, 63, 12).at('Z', 62, 12)
  .moon(66, 3, 5).at('T', 67, 6).orb(70, 8).sun(72, 3, 5).at('T', 73, 6).orb(76, 8).moon(78, 3, 5).at('T', 79, 6)
  .ground(83, 97, 4).at('R', 84, 4).at('T', 86, 4).orb(88, 7).at('T', 90, 4).at('X', 91, 4).at('K', 93, 4).at('T', 95, 4).at('M', 96, 4)
  .sun(90, 3, 8).at('T', 91, 8)
  .sun(99, 3, 5).at('T', 100, 6).orb(103, 8).moon(105, 3, 5).at('T', 106, 6)
  .ground(110, 119, 3).at('R', 111, 3).at('T', 113, 3).at('T', 115, 3).at('T', 118, 3).plat(112, 114, 7).orb(112, 10).moon(116, 3, 11).at('Z', 117, 11)
  .out());

// Zachód 5. Ucieczka przed Nocą – goni Wielki Cień Kota
levels.push(L(152)
  .ground(0, 18, 3).at('P', 5, 3).at('T', 8, 3).at('T', 11, 3).at('T', 14, 3).swing(22, 4, 5, 0.35, 2.4).at('T', 22, 6)
  .ground(26, 40, 3).at('T', 28, 3).row('^', 31, 31, 3).at('T', 31, 6).at('M', 35, 3).at('T', 38, 3).star(42, 4, 0.4).at('T', 43, 6)
  .ground(46, 58, 3).at('R', 47, 3).at('T', 49, 3).at('T', 53, 3).star(53, 4, 0.1).orb(57, 6)
  .moon(60, 4, 4).at('T', 61, 5).moon(66, 4, 5).at('T', 67, 6)
  .ground(72, 86, 4).at('R', 73, 4).at('T', 75, 4).row('^', 78, 79, 4).at('T', 78, 7).at('T', 83, 4)
  .swing(90, 5, 5, 0.35, 2.4).at('T', 90, 7).swing(96, 5, 5, 0.35, 2.4, 0.5).at('T', 96, 7)
  .ground(100, 112, 4).at('R', 101, 4).at('T', 103, 4).at('M', 106, 4).at('T', 109, 4).orb(110, 7).sun(114, 4, 4).at('T', 115, 5)
  .ground(119, 151, 3).at('R', 120, 3).at('T', 123, 3).star(126, 4, 0).at('T', 129, 3).row('^', 133, 133, 3).at('T', 133, 6).at('T', 137, 3).at('T', 139, 3).at('G', 144, 3)
  .out());

// Sekcje (krainy). Każda ma 4 poziomy i ucieczkę.
const SECTIONS = ['Zaczarowany Las', 'Kryształowe Jaskinie', 'Ruiny Zamku', 'Zamek w Chmurach', 'Kraina Zachodzącego Słońca'];
const ID = ['las', 'jaskinie', 'ruiny', 'chmury', 'zachod'];
// Opisy poziomów. goni = co ściga w ucieczce ('lawina', 'smok', 'sniezyca', 'cien'; bez pola: zielona chmura); sekcja = numer krainy (od 0; wielkość kota), land = zestaw grafiki (bgN, tileN; od 0);
// poscig = prędkość chmury [początek, przyrost] jako część prędkości kota; hints = podpowiedzi pokazywane od kolumny c.
// W podpowiedziach {umiejetnosc} zamienia się na opis zdolności wybranego kota.
const META = [
  { sekcja: 0, land: 0, name: 'Zielona Polana', subtitle: 'Świetliki szepczą, że gdzieś tu pachnie smaczkami…', required: 12, par: 60, muzyka: 'las',
    grzybki: [5, 4, 9], hints: [
      { c: 0, t: '← →  bieg     Spacja  skok (dłużej = wyżej)' },
      { c: 6, t: 'Zbieraj rybki w kulach. Uważaj na grzybka: skocz mu na głowę, a zaśnie' },
      { c: 13, t: '{umiejetnosc}' },
      { c: 17, t: 'Skocz z góry na sprężynkę. Wysoko coś się złoci…' },
      { c: 22, t: 'Kamień runiczny pamięta drogę: po wpadce wracasz właśnie tutaj' },
      { c: 27, t: 'Zielona rybka jest zepsuta! Po niej biegnij prosto do kuwety' }, { c: 38, t: '' }] },
  { sekcja: 0, land: 5, name: 'Stare Korzenie', subtitle: 'Tu drzewa pamiętają wszystko. Nawet to, kto nie zdążył do kuwety.', required: 13, par: 65, muzyka: 'las2',
    grzybki: [4, 9, 5], hints: [{ c: 0, t: '' }, { c: 10, t: 'Kłody toną pod łapkami. Skacz dalej, zanim się zanurzą!' }, { c: 21, t: '' }] },
  { sekcja: 0, land: 6, name: 'Jesienne Ruiny', subtitle: 'Liście spadają powoli. Akurat tyle, żeby się na nich przejechać.', required: 13, par: 70, muzyka: 'las3',
    grzybki: [5, 9, 1, 4], hints: [{ c: 0, t: '' }, { c: 9, t: 'Wskocz na spadający liść, a potem z niego dalej' }, { c: 20, t: '' }] },
  { sekcja: 0, land: 7, name: 'Fioletowa Gęstwina', subtitle: 'Grzyby urosły tu na schwał i są bardzo sprężyste.', required: 14, par: 70, muzyka: 'las4',
    grzybki: [3, 8, 6, 2], hints: [{ c: 0, t: '' }, { c: 5, t: 'Trampolina: przytrzymaj skok, a odbijesz się dużo wyżej' }, { c: 13, t: '' },
      { c: 22, t: 'Trzymaj skok podczas odbicia, żeby wskoczyć na mur' }, { c: 32, t: '' }] },
  { sekcja: 0, land: 8, name: 'Ucieczka przez Noc', subtitle: 'O jeden smaczek za dużo… Do Złotej Kuwety, biegiem!', required: 0, par: 36, muzyka: 'las5',
    escape: true, poscig: [0.54, 0.14], grzybki: [2, 9], hints: [{ c: 0, t: 'Biegnij! Zielona chmura jest tuż za tobą' }, { c: 14, t: '' }] },
  { sekcja: 1, land: 1, name: 'Kryształowa Grota', subtitle: 'Kryształy lśnią w ciemności. Coś tu chrupie…', required: 13, par: 65, muzyka: 'jaskinie',
    grzybki: [2, 10, 8], hints: [{ c: 0, t: '' }, { c: 16, t: 'Popękane kamienie kruszą się pod łapkami. Nie stój na nich długo!' }, { c: 27, t: '' }] },
  { sekcja: 1, land: 9, name: 'Lodowa Komora', subtitle: 'Kto tu zostawił mokrą podłogę? I to taką zimną?', required: 13, par: 65, muzyka: 'jaskinie2',
    grzybki: [10], hints: [{ c: 0, t: '' }, { c: 5, t: 'Lód jest śliski! Zwolnij wcześniej, bo łapki pojadą dalej' }, { c: 16, t: '' }] },
  { sekcja: 1, land: 10, name: 'Świecące Ogrody', subtitle: 'Kryształy mrugają do kotka. Czasem trochę za długo.', required: 14, par: 75, muzyka: 'jaskinie3',
    grzybki: [8, 2], hints: [{ c: 0, t: '' }, { c: 9, t: 'Kryształy znikają na chwilę. Gdy zaczną mrugać, skacz dalej!' }, { c: 22, t: '' }] },
  { sekcja: 1, land: 11, name: 'Bursztynowa Kopalnia', subtitle: 'Prosimy nie miauczeć za głośno. Strop tego nie lubi.', required: 15, par: 75, muzyka: 'jaskinie4',
    grzybki: [10, 2], hints: [{ c: 0, t: '' }, { c: 3, t: 'Drżący stalaktyt zaraz spadnie, nie stój pod nim! Na leżący można wskoczyć' }, { c: 16, t: '' }] },
  { sekcja: 1, land: 12, name: 'Ucieczka z Głębin', subtitle: 'Jedno burczenie w brzuszku i runęła cała jaskinia. Biegiem!', required: 0, par: 38, muzyka: 'jaskinie5',
    escape: true, goni: 'lawina', poscig: [0.55, 0.15], grzybki: [8, 2], hints: [{ c: 0, t: 'Biegnij! Lawina kryształów jest tuż za tobą' }, { c: 14, t: '' }] },
  { sekcja: 2, land: 2, name: 'Złote Ruiny', subtitle: 'Stare mury pamiętają kocie łapki sprzed wieków.', required: 15, par: 65, muzyka: 'ruiny',
    grzybki: [1, 7, 6], hints: [{ c: 0, t: '' }, { c: 10, t: 'Latające płyty zabiorą cię wyżej' }, { c: 20, t: '' }] },
  { sekcja: 2, land: 13, name: 'Zarośnięty Dziedziniec', subtitle: 'Kto ostatni przy bramie, ten zostaje bez kolacji.', required: 14, par: 75, muzyka: 'ruiny2',
    grzybki: [1], hints: [{ c: 0, t: '' }, { c: 6, t: 'Stań na przycisku z łapką, a potem biegnij, zanim brama opadnie!' }, { c: 18, t: '' }] },
  { sekcja: 2, land: 14, name: 'Ogrody Czarodzieja', subtitle: 'Te książki uciekły z biblioteki. Nie znoszą kar za przetrzymanie.', required: 14, par: 85, muzyka: 'ruiny3',
    grzybki: [7, 6], hints: [{ c: 0, t: '' }, { c: 9, t: 'Wskocz na książkę, a poleci z tobą na drugą stronę' }, { c: 22, t: '' }] },
  { sekcja: 2, land: 15, name: 'Podniebne Zegary', subtitle: 'Zegar bije dwunastą. Od trzystu lat.', required: 15, par: 90, muzyka: 'ruiny4',
    grzybki: [6, 1], hints: [{ c: 0, t: '' }, { c: 9, t: 'Podesty krążą razem z kołem. Zeskocz w dobrym momencie!' }, { c: 22, t: '' }] },
  { sekcja: 2, land: 16, name: 'Ucieczka przy Pełni', subtitle: 'Księżyc świeci, brzuszek burczy. W nogi!', required: 0, par: 40, muzyka: 'ruiny5',
    escape: true, goni: 'smok', poscig: [0.54, 0.14], grzybki: [7, 1], hints: [{ c: 0, t: 'Smok leci! Biegnij, a łapki otworzą ci bramy' }, { c: 14, t: '' }] },
  { sekcja: 3, land: 3, name: 'Zamek w Chmurach', subtitle: 'Smaczki czekają wysoko, wśród obłoków.', required: 15, par: 70, muzyka: 'chmury',
    grzybki: [3, 8, 5, 6], hints: [{ c: 0, t: '' }, { c: 14, t: 'Wskocz w podmuch wiatru, a uniesie cię do góry' }, { c: 26, t: '' }] },
  { sekcja: 3, land: 17, name: 'Puszyste Ogrody', subtitle: 'Chmurki są mięciutkie. Wręcz podejrzanie mięciutkie.', required: 14, par: 75, muzyka: 'chmury2',
    grzybki: [3, 6], hints: [{ c: 0, t: '' }, { c: 10, t: 'Łapki zapadają się w chmurkach. Skacz dalej, zanim się rozwieją!' }, { c: 24, t: '' }] },
  { sekcja: 3, land: 18, name: 'Tęczowe Mosty', subtitle: 'Kto zadzwoni dzwoneczkiem, temu niebo rozwinie dywan.', required: 14, par: 80, muzyka: 'chmury3',
    grzybki: [5, 1], hints: [{ c: 0, t: '' }, { c: 6, t: 'Dotknij dzwoneczka, a pojawi się tęcza. Nie zwlekaj, zaraz zniknie!' }, { c: 23, t: '' }] },
  { sekcja: 3, land: 19, name: 'Balonowy Port', subtitle: 'Prosimy schować pazurki. Naprawdę prosimy.', required: 14, par: 85, muzyka: 'chmury4',
    grzybki: [9, 4], hints: [{ c: 0, t: '' }, { c: 9, t: 'Wskocz do kosza. U celu wyskakuj szybko, bo balon pęknie!' }, { c: 24, t: '' }] },
  { sekcja: 3, land: 20, name: 'Ucieczka przez Śnieżycę', subtitle: 'Zimno w łapki, gorąco w brzuszku. Do kuwety!', required: 0, par: 40, muzyka: 'chmury5',
    escape: true, goni: 'sniezyca', snieg: true, poscig: [0.54, 0.14], grzybki: [10, 8], hints: [{ c: 0, t: 'Biegnij! Śnieżyca jest tuż za tobą, a dzwoneczek otworzy most' }, { c: 16, t: '' }] },
  { sekcja: 4, land: 4, name: 'Kraina Zachodzącego Słońca', subtitle: 'Słońce chowa się za horyzont. Ostatnie smaczki czekają…', required: 16, par: 75, muzyka: 'zachod',
    grzybki: [2, 9, 10, 1], hints: [] },
  { sekcja: 4, land: 21, name: 'Huśtawki o Zmierzchu', subtitle: 'Kto pierwszy, ten się buja. Kotki mają pierwszeństwo.', required: 15, par: 80, muzyka: 'zachod2',
    grzybki: [9, 2], hints: [{ c: 0, t: '' }, { c: 9, t: 'Wskocz na huśtawkę i skacz dalej, gdy wychyli się do przodu' }, { c: 22, t: '' }] },
  { sekcja: 4, land: 22, name: 'Deszcz Gwiazd', subtitle: 'Pomyśl życzenie. Byle nie o dokładce.', required: 15, par: 85, muzyka: 'zachod3',
    grzybki: [10, 4], hints: [{ c: 0, t: '' }, { c: 9, t: 'Błysk ostrzega: tu spadnie gwiazda! Gdy wyląduje, wskocz na nią' }, { c: 25, t: '' }] },
  { sekcja: 4, land: 23, name: 'Słońce i Księżyc', subtitle: 'Dzień czy noc? Dla kotka każda pora jest dobra na drzemkę.', required: 15, par: 95, muzyka: 'zachod4',
    grzybki: [1, 9], hints: [{ c: 0, t: '' }, { c: 6, t: 'Podskocz i trąć kulę: dzień zamieni się w noc i pojawią się inne platformy' }, { c: 24, t: '' }] },
  { sekcja: 4, land: 24, name: 'Ucieczka przed Nocą', subtitle: 'Ktoś zjadł gwiazdy. I nadal jest głodny.', required: 0, par: 40, muzyka: 'zachod5',
    escape: true, goni: 'cien', poscig: [0.54, 0.14], grzybki: [2, 10], hints: [{ c: 0, t: 'Biegnij! Wielki Cień jest tuż za tobą' }, { c: 16, t: '' }, { c: 52, t: 'Trąć kulę, a księżyc zapali platformy!' }, { c: 60, t: '' }] },
];

const HEAD = `// Poziomy gry. WYGENEROWANE przez narzedzia/generuj_mapy.js – zmiany wprowadzaj tam.
// Legenda (kafelek = 32×32 px):
//   #  ziemia / ściana          .  puste miejsce
//   T  smaczek                  X  zepsuty smaczek (sraczka!)
//   K  kuweta                   R  kamień runiczny (punkt kontrolny)
//   W  duszek                   M  grzybek
//   ^  ciernie                  ~  bagno
//   S  sprężynka                =  kruszące się kamienie
//   Z  złota rybka (sekret)     G  Złota Kuweta (meta ucieczki)
//   B  grzyb-trampolina          I  lód (śliska ziemia)
//   V  stalaktyt pod stropem
//   P  start kotka
// required = ile smaczków zebrać, par = czas (s) na gwiazdkę, grzybki = numery grafik mushroomN.png od lewej,
// movers = ruchome płyty, winds = słupy wiatru, logs = pływające kłody, leaves = spadające liście, blinks = migoczące kryształy, gates = bramy z przyciskami, books = latające książki, wheels = koła zębate, puffs = miękkie chmurki, rainbows = tęcze z dzwoneczkami, balloons = balony, swings = huśtawki, stars = spadające gwiazdy, dusks = platformy dnia i nocy, orbs = kule zmieniające porę, hints = podpowiedzi,
// sekcja = kraina (indeks w SECTIONS), land = zestaw grafiki (bgN, tileN; od 0).
`;
let out = HEAD + `\nconst SECTIONS = ${JSON.stringify(SECTIONS)};\n` + '\nconst LEVELS = [\n';
levels.forEach((lv, i) => {
  const s = lv.map.join('');
  const cnt = ch => s.split(ch).length - 1;
  const n = { T: cnt('T'), X: cnt('X'), K: cnt('K'), R: cnt('R'), M: cnt('M'), W: cnt('W'), Z: cnt('Z') };
  console.log(`L${i + 1} ${META[i].name}: ${lv.map[0].length}x${lv.map.length} ${JSON.stringify(n)}`);
  const m = { id: ID[META[i].sekcja] + META.slice(0, i + 1).filter(q => q.sekcja === META[i].sekcja).length, ...META[i] };   // id: stały klucz w zapisie gry
  if (n.T < m.required) throw new Error('za mało smaczków');
  if (!m.escape && n.Z !== 3) throw new Error('mają być 3 złote rybki');
  out += '  {\n';
  for (const [k, v] of Object.entries(m)) out += `    ${k}: ${JSON.stringify(v)},\n`;
  for (const k of ['movers', 'winds', 'logs', 'leaves', 'blinks', 'gates', 'books', 'wheels', 'puffs', 'rainbows', 'balloons', 'swings', 'stars', 'dusks', 'orbs']) out += `    ${k}: ${JSON.stringify(lv[k])},\n`;
  out += '    map: [\n';
  out += lv.map.map(r => `      '${r}',`).join('\n') + '\n    ],\n  },\n';
});
fs.writeFileSync(path.join(__dirname, '..', 'js', 'levels.js'), out + '];\n');
