'use strict';
// Keyboard, gamepad and touch input mapped to game actions.

const Input = {
  held_: {},
  latched: {},
  prevPad: {},
  usingTouch: false,
  lastDevice: 'keyboard',
  KEYMAP: {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
    ShiftLeft: 'run', ShiftRight: 'run', KeyX: 'run', KeyJ: 'run',
    Enter: 'confirm', Escape: 'pause', KeyP: 'pause', Backspace: 'back',
    KeyM: 'mute',
  },

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      const a = this.KEYMAP[e.code];
      if (!a) return;
      e.preventDefault();
      this.lastDevice = 'keyboard';
      if (!e.repeat) this.press(a);
      if (a === 'jump' && !e.repeat) this.press('confirm');
      if (a === 'pause' && !e.repeat) this.press('back');
    });
    window.addEventListener('keyup', (e) => {
      const a = this.KEYMAP[e.code];
      if (!a) return;
      this.release(a);
      if (a === 'jump') this.release('confirm');
    });
    window.addEventListener('blur', () => { this.held_ = {}; });

    // Touch buttons
    const touchRoot = document.getElementById('touch');
    if (touchRoot) {
      const btns = touchRoot.querySelectorAll('.tbtn');
      const pointerAct = new Map();
      const set = (btn, on) => {
        const a = btn.dataset.act;
        btn.classList.toggle('active', on);
        if (on) {
          this.press(a);
          if (a === 'jump') this.press('confirm');
          if (a === 'pause') this.press('back');
        } else {
          this.release(a);
          if (a === 'jump') this.release('confirm');
        }
      };
      const btnAt = (x, y) => {
        const el = document.elementFromPoint(x, y);
        return el && el.classList && el.classList.contains('tbtn') ? el : null;
      };
      const onDown = (e) => {
        e.preventDefault();
        const b = btnAt(e.clientX, e.clientY);
        if (b) { pointerAct.set(e.pointerId, b); set(b, true); }
      };
      const onMove = (e) => {
        if (!pointerAct.has(e.pointerId)) return;
        const prev = pointerAct.get(e.pointerId);
        const b = btnAt(e.clientX, e.clientY);
        // allow sliding between left/right
        if (b !== prev && b && (b.dataset.act === 'left' || b.dataset.act === 'right') &&
            (prev.dataset.act === 'left' || prev.dataset.act === 'right')) {
          set(prev, false); set(b, true); pointerAct.set(e.pointerId, b);
        }
      };
      const onUp = (e) => {
        const b = pointerAct.get(e.pointerId);
        if (b) { set(b, false); pointerAct.delete(e.pointerId); }
      };
      btns.forEach(b => b.addEventListener('pointerdown', onDown));
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }
    const enableTouch = () => {
      if (!this.usingTouch) { this.usingTouch = true; document.body.classList.add('touch'); }
      this.lastDevice = 'touch';
    };
    window.addEventListener('touchstart', enableTouch, { passive: true });
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enableTouch();

    // Taps on the canvas count as "confirm" (menus) and pointer position for menus
    this.pointer = { x: 0, y: 0, down: false, clicked: false, moved: false };
    canvas.addEventListener('pointerdown', (e) => {
      this.pointer.x = e.clientX; this.pointer.y = e.clientY;
      this.pointer.down = true; this.pointer.clicked = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.moved = true;
    });
    canvas.addEventListener('pointerup', () => { this.pointer.down = false; });
  },

  press(a) {
    if (!this.held_[a]) this.latched[a] = true;
    this.held_[a] = true;
  },
  release(a) { this.held_[a] = false; },

  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    if (!pad) return;
    const b = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    const state = {
      left: b(14) || ax < -0.4,
      right: b(15) || ax > 0.4,
      up: b(12) || ay < -0.5,
      down: b(13) || ay > 0.5,
      jump: b(0) || b(1),
      run: b(2) || b(3) || b(7) || b(6),
      pause: b(9),
      back: b(8) || b(1),
      confirm: b(0) || b(9),
    };
    for (const k in state) {
      if (state[k] && !this.prevPad[k]) { this.press(k); this.lastDevice = 'gamepad'; }
      if (!state[k] && this.prevPad[k]) this.release(k);
    }
    this.prevPad = state;
  },

  held(a) { return !!this.held_[a]; },
  pressed(a) { return !!this.latched[a]; },
  // Called once per simulation step after the game consumed presses
  endStep() { this.latched = {}; },
  consume(a) { const v = !!this.latched[a]; this.latched[a] = false; return v; },
  takeClick() { const c = this.pointer.clicked; this.pointer.clicked = false; return c; },
};
