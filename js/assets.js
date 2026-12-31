// Ładowanie własnych grafik PNG z folderu assets/.
// Jeśli pliku nie ma, Assets.get() zwraca null i gra rysuje kształt zastępczy.

const Assets = (() => {
  const FILES = [
    'cat_szprotek', 'cat_fuzia', 'cat_klaczek',
    'tile1', 'tile2', 'tile3', 'tile4', 'tile5', 'tile1_top', 'tile2_top', 'tile3_top', 'tile4_top', 'tile5_top',
    'tile6', 'tile7', 'tile8', 'tile9', 'tile6_top', 'tile7_top', 'tile8_top', 'tile9_top',
    'tile10', 'tile11', 'tile12', 'tile13', 'tile10_top', 'tile11_top', 'tile12_top', 'tile13_top',
    'tile14', 'tile15', 'tile16', 'tile17', 'tile14_top', 'tile15_top', 'tile16_top', 'tile17_top',
    'tile18', 'tile19', 'tile20', 'tile21', 'tile18_top', 'tile19_top', 'tile20_top', 'tile21_top',
    'tile22', 'tile23', 'tile24', 'tile25', 'tile22_top', 'tile23_top', 'tile24_top', 'tile25_top',
    'treat', 'rotten', 'litter_front', 'treat_fish', 'rotten_fish',
    'shard1', 'shard2', 'shard3', 'shard4', 'shard5', 'litter', 'poop', 
    'rune1_off', 'rune1_on', 'rune2_off', 'rune2_on', 'rune3_off', 'rune3_on', 'rune4_off', 'rune4_on', 'rune5_off', 'rune5_on',
    'wisp', 'thorns', 'puddle', 'dragon',
    'mushroom1', 'mushroom2', 'mushroom3', 'mushroom4', 'mushroom5',
    'mushroom6', 'mushroom7', 'mushroom8', 'mushroom9', 'mushroom10',
    'bg1', 'bg2', 'bg3', 'bg4', 'bg5', 'bg6', 'bg7', 'bg8', 'bg9',
    'bg10', 'bg11', 'bg12', 'bg13', 'bg14', 'bg15', 'bg16', 'bg17', 'bg18', 'bg19', 'bg20', 'bg21', 'bg22', 'bg23', 'bg24', 'bg25', 'bg_menu',
  ];
  // Tła w paczce konkursowej są w lżejszym formacie (narzedzia/paczka.py podmienia tę linię).
  const BG_EXT = 'png';
  const images = {};
  let done = 0;

  for (const name of FILES) {
    const img = new Image();
    img.onload = () => { done++; };
    img.onerror = () => { images[name] = null; done++; };
    img.src = 'assets/' + name + '.' + (name.startsWith('bg') ? BG_EXT : 'png');
    images[name] = img;
  }

  return {
    get progress() { return done / FILES.length; },   // 0..1 – ekran wczytywania
    get(name) {
      const img = images[name];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    },
  };
})();
