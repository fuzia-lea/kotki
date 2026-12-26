// Klawiatura + dotyk. Akcje: left, right, up, down, jump, confirm, pause, mute, quit.
// held[akcja]    – przycisk jest trzymany
// pressed[akcja] – przycisk wciśnięto w tej klatce (kasowane po każdym kroku gry)
// taps           – dotknięcia/kliknięcia ekranu w współrzędnych gry (640×360)
//
// Jeden klawisz może dawać kilka akcji: ↑ to w grze skok, a w menu „w górę”;
// Spacja to w grze skok, a w menu „zatwierdź”. ↑ niczego w menu nie zatwierdza.

const Input = (() => {
  const KEYS = {
    ArrowLeft: ['left'], KeyA: ['left'],
    ArrowRight: ['right'], KeyD: ['right'],
    ArrowUp: ['jump', 'up'], KeyW: ['jump', 'up'],
    ArrowDown: ['down'], KeyS: ['down'],
    Space: ['jump', 'confirm'],
    Enter: ['confirm'], NumpadEnter: ['confirm'],
    KeyP: ['pause'], Escape: ['pause'],
    KeyM: ['mute'],
    KeyQ: ['quit'],
  };

  const held = {};
  const pressed = {};
  const taps = [];

  function press(action) {
    if (!held[action]) pressed[action] = true;
    held[action] = true;
  }
  function release(action) { held[action] = false; }

  window.addEventListener('keydown', (e) => {
    const acts = KEYS[e.code];
    if (!acts) return;
    e.preventDefault();
    Sfx.unlock();
    if (e.repeat) return;
    acts.forEach(press);
  });
  window.addEventListener('keyup', (e) => {
    const acts = KEYS[e.code];
    if (acts) acts.forEach(release);
  });
  window.addEventListener('blur', () => { for (const k in held) held[k] = false; });

  // --- Dotyk: przyciski na ekranie ---
  function bindButton(id, action) {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e) => { e.preventDefault(); Sfx.unlock(); press(action); el.classList.add('on'); };
    const up = (e) => { e.preventDefault(); release(action); el.classList.remove('on'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindButton('tLeft', 'left');
  bindButton('tRight', 'right');
  bindButton('tJump', 'jump');
  bindButton('tPause', 'pause');

  // --- Dotknięcie / kliknięcie w obraz gry (menu, wybór kota) ---
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch');
    if (e.target.id !== 'game') return;
    Sfx.unlock();
    const r = e.target.getBoundingClientRect();
    taps.push({ x: (e.clientX - r.left) / r.width * 640, y: (e.clientY - r.top) / r.height * 360 });
  });

  return {
    held,
    pressed,
    taps,
    endFrame() {
      for (const k in pressed) pressed[k] = false;
      taps.length = 0;
    },
  };
})();
