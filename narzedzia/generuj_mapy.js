// Generator map ASCII dla levels.js. Uruchom: node genlevels.js > out.txt
function L(w, h = 14) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const api = {
    ground(c0, c1, y) { for (let c = c0; c <= c1; c++) for (let r = h - y; r < h; r++) g[r][c] = '#'; return api; },
    plat(c0, c1, y) { for (let c = c0; c <= c1; c++) g[h - y][c] = '#'; return api; },
    ceil(c0, c1, rows) { for (let c = c0; c <= c1; c++) for (let r = 0; r < rows; r++) g[r][c] = '#'; return api; },
    at(ch, c, y) { if (g[h - 1 - y][c] !== '.') throw new Error(`zajete ${ch} c${c} y${y}`); g[h - 1 - y][c] = ch; return api; },
    row(ch, c0, c1, y) { for (let c = c0; c <= c1; c++) api.at(ch, c, y); return api; },
    out() { return g.map(r => r.join('')); },
  };
  return api;
}

const levels = [];

// 1. Zaczarowany Las
levels.push(L(96)
  .ground(0, 14, 2).at('P', 2, 2).at('T', 5, 2).at('T', 7, 2).at('M', 12, 2)
  .plat(8, 10, 4).at('T', 9, 4)
  .ground(17, 26, 2).row('^', 20, 21, 2).at('T', 20, 4).at('R', 24, 2)
  .ground(27, 45, 3).at('X', 29, 3).at('T', 31, 3).at('T', 33, 3).at('W', 35, 5).at('K', 37, 3)
  .row('~', 40, 41, 3).at('R', 44, 3)
  .plat(47, 48, 3).at('T', 47, 3)
  .ground(50, 62, 3).at('T', 52, 3).at('M', 54, 3).at('T', 56, 3).at('M', 59, 3).at('R', 61, 3).at('K', 51, 3)
  .plat(55, 57, 5).at('X', 55, 5)
  .ground(65, 80, 2).row('^', 68, 69, 2).at('T', 68, 4).at('K', 71, 2).at('T', 72, 2).at('T', 74, 2)
  .plat(75, 77, 4).at('T', 76, 4).at('W', 79, 4)
  .ground(83, 95, 3).at('R', 84, 3).at('T', 85, 3).at('T', 87, 3).at('T', 89, 3).at('T', 91, 3)
  .out());

// 2. Kryształowe Jaskinie
levels.push(L(100)
  .ceil(0, 99, 2)
  .ground(0, 12, 2).at('P', 2, 2).at('T', 5, 2).at('T', 8, 2).at('M', 10, 2)
  .ground(13, 16, 3).at('T', 15, 3).ground(17, 20, 4).at('T', 19, 4)
  .ground(24, 34, 4).at('R', 25, 4).row('^', 28, 29, 4).at('T', 28, 6).at('X', 32, 4).at('W', 33, 6).at('K', 26, 4)
  .ground(35, 44, 2).plat(35, 44, 5).at('T', 37, 2).at('K', 39, 2).at('T', 40, 2).at('T', 43, 2).at('X', 42, 5)
  .ground(45, 56, 2).at('R', 46, 2).row('~', 48, 49, 2).at('T', 51, 2).at('M', 53, 2).at('T', 55, 2)
  .plat(58, 59, 3).at('T', 58, 5)
  .ground(61, 75, 3).at('R', 62, 3).plat(64, 66, 6).at('T', 65, 6).at('X', 66, 6)
  .plat(69, 71, 8).at('T', 70, 8).at('W', 68, 5).at('M', 73, 3).at('K', 70, 3)
  .ground(78, 99, 2).at('R', 79, 2).row('^', 82, 83, 2).at('T', 82, 4).at('K', 86, 2).at('T', 89, 2)
  .at('W', 90, 4).at('T', 92, 2).at('T', 95, 2)
  .out());

// 3. Ruiny Zamku
levels.push(L(104)
  .ground(0, 14, 2).ground(9, 9, 5).at('P', 2, 2).at('T', 5, 2).at('T', 7, 2).at('T', 9, 5)
  .ground(18, 30, 3).at('R', 19, 3).at('M', 22, 3).at('T', 24, 3).at('M', 26, 3).at('T', 28, 3)
  .plat(23, 25, 6).at('X', 24, 6).at('K', 29, 3)
  .ground(31, 46, 3).row('^', 31, 33, 3).at('T', 32, 6).at('R', 35, 3).at('T', 38, 3).at('K', 40, 3)
  .at('T', 43, 3).at('W', 44, 5)
  .ground(47, 49, 5).at('T', 48, 5).ground(50, 52, 7).at('T', 51, 7)
  .ground(56, 62, 6).at('R', 57, 6).at('X', 60, 6).at('T', 62, 6)
  .ground(63, 75, 2).row('~', 66, 67, 2).at('K', 64, 2).at('T', 66, 5).at('T', 69, 2).at('M', 72, 2).at('T', 74, 2)
  .ground(79, 103, 3).at('R', 80, 3).at('T', 84, 3).at('W', 86, 5).at('T', 88, 3).row('^', 90, 91, 3)
  .at('T', 92, 3).at('K', 94, 3).at('T', 96, 3).at('X', 98, 3).at('T', 100, 3)
  .out());

// 4. Zamek w Chmurach
levels.push(L(110)
  .ground(0, 12, 3).at('P', 2, 3).at('T', 5, 3).at('T', 8, 3).at('M', 10, 3)
  .plat(16, 19, 4).at('T', 17, 4)
  .ground(23, 34, 3).at('R', 24, 3).row('^', 28, 29, 3).at('T', 28, 6).at('T', 31, 3).at('W', 32, 5).at('X', 33, 3).at('K', 26, 3)
  .plat(36, 38, 5).at('T', 37, 5).plat(41, 43, 8).at('T', 42, 8).plat(46, 48, 6).at('T', 47, 6)
  .ground(50, 62, 3).at('R', 51, 3).at('T', 53, 3).at('K', 55, 3).at('T', 57, 3).at('M', 59, 3)
  .ground(66, 80, 4).at('R', 67, 4).row('^', 70, 71, 4).at('T', 70, 7).at('W', 73, 6).at('T', 79, 4)
  .plat(75, 77, 7).at('X', 76, 7).at('T', 77, 4).at('K', 80, 4)
  .plat(82, 83, 5).at('T', 83, 5)
  .ground(85, 109, 3).at('R', 86, 3).at('T', 88, 3).row('~', 90, 91, 3).at('T', 94, 3).at('M', 96, 3)
  .at('T', 98, 3).at('M', 100, 3).at('T', 102, 3).at('K', 104, 3).at('T', 106, 3)
  .out());

// 5. Kraina Zachodzącego Słońca (finał; kot 1,75 kafelka – pod platformami min. 3 wolne rzędy)
levels.push(L(116)
  .ground(0, 12, 2).at('P', 2, 2).at('T', 5, 2).at('T', 8, 2).at('M', 10, 2)
  .plat(15, 17, 5).at('T', 16, 5)
  .ground(21, 33, 3).at('R', 22, 3).at('K', 23, 3).row('^', 25, 27, 3).at('T', 26, 6).at('W', 29, 5).at('X', 31, 3).at('T', 33, 3)
  .ground(36, 40, 5).at('T', 38, 5).ground(41, 44, 7).at('T', 43, 7)
  .ground(47, 60, 4).at('R', 48, 4).row('~', 50, 51, 4).plat(49, 52, 8).at('T', 50, 8).at('T', 51, 8)
  .at('K', 54, 4).at('M', 56, 4).at('T', 58, 4).at('X', 59, 4)
  .plat(63, 64, 6).at('T', 63, 6)
  .ground(66, 80, 3).at('R', 67, 3).row('^', 70, 71, 3).at('T', 70, 6).at('W', 74, 5).at('T', 75, 3)
  .at('X', 77, 3).at('M', 78, 3).at('K', 80, 3)
  .ground(84, 97, 2).at('R', 85, 2).at('T', 87, 2).row('~', 89, 90, 2).plat(88, 91, 6).at('T', 89, 6).at('X', 90, 6)
  .at('T', 92, 2).at('M', 94, 2).at('K', 96, 2)
  .ground(100, 115, 3).at('R', 101, 3).row('^', 104, 105, 3).at('T', 104, 6).at('T', 107, 3).at('W', 108, 5)
  .at('M', 110, 3).at('T', 112, 3).at('T', 114, 3)
  .out());

for (const [i, m] of levels.entries()) {
  const s = m.join('');
  const cnt = ch => s.split(ch).length - 1;
  console.error(`L${i + 1}: ${m[0].length}x${m.length} T=${cnt('T')} X=${cnt('X')} K=${cnt('K')} R=${cnt('R')} M=${cnt('M')} W=${cnt('W')}`);
  console.log(`// --- poziom ${i + 1}`);
  console.log(m.map(r => `      '${r}',`).join('\n'));
}
