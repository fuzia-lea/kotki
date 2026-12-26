// Ładowanie własnych grafik PNG z folderu assets/.
// Jeśli pliku nie ma, Assets.get() zwraca null i gra rysuje kształt zastępczy.

const Assets = (() => {
  const FILES = [
    'cat_szprotek', 'cat_fuzia', 'cat_klaczek',
    'tile', 'tile1', 'tile2', 'tile3', 'tile4', 'tile5', 'tile1_top', 'tile2_top', 'tile3_top', 'tile4_top', 'tile5_top',
    'treat', 'rotten', 'litter_front', 'treat_fish', 'rotten_fish',
    'shard1', 'shard2', 'shard3', 'shard4', 'shard5', 'litter', 'poop', 'rune_off', 'rune_on',
    'rune1_off', 'rune1_on', 'rune2_off', 'rune2_on', 'rune3_off', 'rune3_on', 'rune4_off', 'rune4_on', 'rune5_off', 'rune5_on',
    'wisp', 'mushroom', 'thorns', 'puddle',
    'mushroom1', 'mushroom2', 'mushroom3', 'mushroom4', 'mushroom5',
    'mushroom6', 'mushroom7', 'mushroom8', 'mushroom9', 'mushroom10',
    'bg1', 'bg2', 'bg3', 'bg4', 'bg5',
  ];
  const images = {};

  for (const name of FILES) {
    const img = new Image();
    img.onerror = () => { images[name] = null; };
    img.src = 'assets/' + name + '.png';
    images[name] = img;
  }

  return {
    get(name) {
      const img = images[name];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    },
  };
})();
