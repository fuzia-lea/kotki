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
    ShiftLeft: ['ability'], ShiftRight: ['ability'], KeyX: ['ability'], KeyK: ['ability'],
    KeyF: ['fullscreen'],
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
  window.addEventListener('blur', () => { for (const k in held) held[k] = false; pressed.blur = true; });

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
  bindButton('tDash', 'ability');

  // --- Dotknięcie / kliknięcie w obraz gry (menu, wybór kota) ---
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch');
    if (e.target.id !== 'game') return;
    Sfx.unlock();
    const r = e.target.getBoundingClientRect();
    taps.push({ x: (e.clientX - r.left) / r.width * 640, y: (e.clientY - r.top) / r.height * 360 });
  });

  // --- Pad (Gamepad API): krzyżak / gałka, A = skok i zatwierdź, B = wróć, X / RB = zryw, Start = pauza ---
  const PAD = { 0: ['jump', 'confirm'], 1: ['quit'], 2: ['ability'], 5: ['ability'], 9: ['pause'], 12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'] };
  let padWas = {};
  function pollPad() {
    if (!navigator.getGamepads) return;
    const gp = Array.from(navigator.getGamepads() || []).find(g => g && g.connected);
    if (!gp) { if (Object.keys(padWas).length) { for (const a in padWas) release(a); padWas = {}; } return; }
    const now = {};
    for (const i in PAD) if (gp.buttons[i] && gp.buttons[i].pressed) PAD[i].forEach(a => { now[a] = true; });
    if (gp.axes[0] < -0.4) now.left = true;
    if (gp.axes[0] > 0.4) now.right = true;
    if (gp.axes[1] < -0.6) now.up = true;
    if (gp.axes[1] > 0.6) now.down = true;
    for (const a in now) if (!padWas[a]) { Sfx.unlock(); press(a); }
    for (const a in padWas) if (!now[a]) release(a);
    padWas = now;
  }

  return {
    held, pollPad,
    pressed,
    taps,
    endFrame() {
      for (const k in pressed) pressed[k] = false;
      taps.length = 0;
    },
  };
})();
