'use strict';
// Menus and story screens: title, save files, story, world map, pause, options, help,
// credits, game over and the ending.

// ---------------------------------------------------------------- small menu helper
class Menu {
  constructor(items, opts) {
    this.items = items;       // [{label, action, disabled, value()}]
    this.sel = 0;
    this.opts = opts || {};
    this.rects = [];
    this.pulse = 0;
  }
  update(dt, app) {
    this.pulse += dt;
    const n = this.items.length;
    const vert = !this.opts.horizontal;
    if (Input.pressed(vert ? 'up' : 'left')) { this.move(-1); AudioSys.sfx('select'); }
    if (Input.pressed(vert ? 'down' : 'right')) { this.move(1); AudioSys.sfx('select'); }
    const it = this.items[this.sel];
    if (it && it.adjust) {
      if (Input.pressed('left')) { it.adjust(-1); AudioSys.sfx('select'); }
      if (Input.pressed('right')) { it.adjust(1); AudioSys.sfx('select'); }
    }
    // pointer
    const pt = app.pointerLogical();
    if (Input.pointer.moved) {
      for (let i = 0; i < this.rects.length; i++) {
        const r = this.rects[i];
        if (r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h && i !== this.sel && !this.items[i].disabled) {
          this.sel = i; AudioSys.sfx('select');
        }
      }
      Input.pointer.moved = false;
    }
    if (Input.pointer.clicked) {
      for (let i = 0; i < this.rects.length; i++) {
        const r = this.rects[i];
        if (r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
          Input.pointer.clicked = false;
          this.sel = i;
          const item = this.items[i];
          if (item.adjust) {
            item.adjust(pt.x > r.x + r.w / 2 ? 1 : -1); AudioSys.sfx('select');
          } else if (!item.disabled && item.action) { AudioSys.sfx('confirm'); item.action(); }
          return;
        }
      }
    }
    if (Input.pressed('confirm') && it && !it.disabled && it.action) {
      AudioSys.sfx('confirm'); it.action();
    }
    void n;
  }
  move(d) {
    const n = this.items.length;
    for (let k = 0; k < n; k++) {
      this.sel = (this.sel + d + n) % n;
      if (!this.items[this.sel].disabled) break;
    }
  }
  render(ctx, cx, y, w, h, gap) {
    this.rects = [];
    this.items.forEach((it, i) => {
      const sel = i === this.sel;
      const bw = w * (sel ? 1 + Math.sin(this.pulse * 6) * 0.015 : 1);
      const x = cx - bw / 2, yy = y + i * (h + gap);
      let label = it.label;
      if (it.value) label += '   ' + it.value();
      ctx.globalAlpha = it.disabled ? 0.45 : 1;
      Art.button(ctx, x, yy, bw, h, label, sel, { size: Math.round(h * 0.44) });
      if (sel && it.adjust) {
        Art.text(ctx, '◀', x + 22, yy + h / 2, 16, { color: '#ffffff', shadow: false });
        Art.text(ctx, '▶', x + bw - 22, yy + h / 2, 16, { color: '#ffffff', shadow: false });
      }
      ctx.globalAlpha = 1;
      this.rects.push({ x: cx - w / 2, y: yy, w, h });
    });
  }
}

// Decorative backdrop used by most menus: theme parallax + floating candy.
const Backdrop = {
  t: 0,
  render(ctx, app, theme) {
    this.t += app.dt;
    const S = app.S;
    const bgIm = theme === 'title' && Art.img('title_bg', 0);
    if (bgIm) ctx.drawImage(bgIm, 0, 0, app.viewW * S, app.viewH * S);
    else BG.render(ctx, theme === 'title' ? 'cake' : theme, this.t * 40, 0, app.viewW, app.viewH, S, this.t);
    ctx.save();
    ctx.setTransform(S, 0, 0, S, 0, 0);
    // floating candies
    for (let i = 0; i < 14; i++) {
      const x = (i * 137 + this.t * (12 + (i % 4) * 5)) % (app.viewW + 60) - 30;
      const y = app.viewH - ((i * 89 + this.t * (18 + (i % 3) * 6)) % (app.viewH + 60)) + 30;
      ctx.globalAlpha = 0.5;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(this.t + i) * 0.4);
      if (i % 2 === 0) Art.sprite(ctx, 'candy', 0, 0, 0, 26, 20, false, PH.candy, { t: this.t + i });
      else Art.sprite(ctx, 'cupcake', 0, 0, 0, 22, 24, false, PH.cupcake, {});
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  },
};

function drawLogo(ctx, cx, cy, scale, t) {
  const im = Art.img('logo', 0);
  if (im) {
    const w = 520 * scale, h = w * im.height / im.width;
    ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // "Kristie's"
  ctx.save(); ctx.rotate(-0.06);
  Art.text(ctx, "Kristie's", -40, -46, 46, { color: '#ffffff', stroke: '#c2407e', strokeWidth: 10, shadowColor: 'rgba(90,20,60,0.5)' });
  ctx.restore();
  // "CANDY LAND" with bouncing letters
  const word = 'CANDY LAND';
  const size = 78;
  ctx.font = `700 ${size}px ${FONT}`;
  const total = ctx.measureText(word).width + (word.length - 1) * 2;
  let x = -total / 2;
  const cols = ['#ff5fa2', '#ffb347', '#ffe27a', '#7fe0a0', '#7fd0ff', '', '#c99bff', '#ff7eb6', '#ff8f6b', '#ffcf4d'];
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const w = ctx.measureText(ch).width;
    if (ch !== ' ') {
      const by = Math.sin(t * 3 + i * 0.6) * 5;
      ctx.save();
      ctx.translate(x + w / 2, 24 + by);
      ctx.rotate(Math.sin(t * 2 + i) * 0.04);
      ctx.font = `700 ${size}px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.fillStyle = 'rgba(90,20,60,0.45)'; ctx.fillText(ch, 0, 7);
      ctx.lineWidth = 14; ctx.strokeStyle = '#ffffff'; ctx.strokeText(ch, 0, 0);
      ctx.lineWidth = 5; ctx.strokeStyle = '#7a1f4f'; ctx.strokeText(ch, 0, 0);
      const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, cols[i]); g.addColorStop(1, cols[i]);
      ctx.fillStyle = g; ctx.fillText(ch, 0, 0);
      // glossy highlight
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(-w * 0.12, -size * 0.22, w * 0.18, size * 0.08, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    x += w + 2;
  }
  Art.text(ctx, '~ The Secret Candy Cookbook ~', 0, 82, 20, { color: '#fff6b0', stroke: '#c2407e', strokeWidth: 5 });
  ctx.restore();
}

// Fancy portrait draw helpers (use art assets if present)
function drawKristieBig(ctx, x, y, scale, pose, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const key = 'kristie_big_' + (pose === 'cheer' ? 'cheer' : 'idle');
  Art.sprite(ctx, key, Math.floor(t * 2) % 2, 0, 0, 40, 66, false, PH.kristie, { pose, big: true, t });
  ctx.restore();
}
function drawBaron(ctx, x, y, scale, mood, t, cake) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const key = mood === 'sad' ? 'baron_sad' : mood === 'happy' ? 'baron_happy' : 'baron_stand';
  Art.sprite(ctx, key, 0, 0, 0, 40, 100, false, PH.baronStand, { mood, cake, t });
  ctx.restore();
}

// ---------------------------------------------------------------- Title
class TitleScreen {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.started = false;
    this.menu = new Menu([
      { label: 'Play', action: () => app.go(new FileSelectScreen(app)) },
      { label: 'Options', action: () => app.go(new OptionsScreen(app, this), { fast: true }) },
      { label: 'How to Play', action: () => app.go(new HelpScreen(app, this), { fast: true }) },
      { label: 'Credits', action: () => app.go(new CreditsScreen(app, this)) },
    ]);
  }
  enter() { AudioSys.play('title'); }
  update(dt) {
    this.t += dt;
    if (!this.started) {
      if (Input.pressed('confirm') || Input.pressed('jump') || Input.pointer.clicked) {
        Input.pointer.clicked = false;
        this.started = true; AudioSys.resume(); AudioSys.play('title'); AudioSys.sfx('confirm');
      }
      return;
    }
    this.menu.update(dt, this.app);
  }
  render(ctx) {
    const app = this.app;
    Backdrop.render(ctx, app, 'title');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    const ls = Math.min(1, W / 700);
    drawLogo(ctx, W / 2, H * 0.24, ls, this.t);
    // Kristie on a cake stand
    const kx = W * 0.17, ky = H - 70;
    if (W > 640 && !Art.img('title_bg', 0)) {
      ctx.fillStyle = '#ffffff'; Art.rr(ctx, kx - 60, ky, 120, 12, 6); ctx.fill();
      ctx.fillStyle = '#ffd6ea'; ctx.fillRect(kx - 8, ky + 12, 16, 40);
      Art.rr(ctx, kx - 34, ky + 48, 68, 10, 5); ctx.fill();
      drawKristieBig(ctx, kx, ky, 2.2, Math.floor(this.t / 3) % 2 ? 'cheer' : 'idle', this.t);
      // Baron lurking on the right
      const bx = W * 0.86, by = H - 40 + Math.sin(this.t * 1.5) * 4;
      ctx.globalAlpha = 0.95;
      ctx.save(); ctx.translate(bx, by - 30 + Math.sin(this.t * 2) * 6); ctx.scale(1.3, 1.3);
      PH.baronCopter(ctx, 84, 70, Math.floor(this.t * 20), { t: this.t });
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (!this.started) {
      const a = 0.6 + 0.4 * Math.sin(this.t * 4);
      ctx.globalAlpha = a;
      Art.text(ctx, Input.usingTouch ? 'Tap to start!' : 'Press Enter or Space to start!', W / 2, H * 0.68, 26, { stroke: '#c2407e', strokeWidth: 6 });
      ctx.globalAlpha = 1;
    } else {
      this.menu.render(ctx, W / 2, Math.max(H * 0.5, 215), 240, 38, 9);
    }
    Art.text(ctx, 'v1.0  •  A sweet adventure', W / 2, H - 14, 12, { color: 'rgba(255,255,255,0.85)', shadow: false });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Save files
class FileSelectScreen {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.sel = 0;          // 0..2 = files, 3 = back
    this.confirmDelete = -1;
    this.rects = [];       // {x,y,w,h,kind,i}
  }
  enter() { AudioSys.play('title'); }
  hit(pt) {
    // delete buttons first (they sit on top of the slot panels)
    const order = this.rects.slice().sort((a, b) => (a.kind === 'del' ? -1 : 0) - (b.kind === 'del' ? -1 : 0));
    return order.find(r => pt.x > r.x && pt.x < r.x + r.w && pt.y > r.y && pt.y < r.y + r.h);
  }
  update(dt) {
    this.t += dt;
    const app = this.app;
    if (this.choosing !== undefined && this.choosing >= 0) { this.updateChooser(); return; }
    if (this.confirmDelete >= 0) {
      if (Input.pressed('confirm')) { app.deleteSlot(this.confirmDelete); this.confirmDelete = -1; AudioSys.sfx('break'); }
      else if (Input.pressed('back') || Input.pressed('run')) { this.confirmDelete = -1; AudioSys.sfx('back'); }
      if (Input.pointer.clicked) {
        Input.pointer.clicked = false;
        const pt = app.pointerLogical();
        const W = app.viewW, H = app.viewH;
        if (pt.x > W / 2 - 170 && pt.x < W / 2 - 10 && pt.y > H / 2 + 10 && pt.y < H / 2 + 50) { app.deleteSlot(this.confirmDelete); AudioSys.sfx('break'); }
        else AudioSys.sfx('back');
        this.confirmDelete = -1;
      }
      return;
    }
    if (Input.pressed('up') || Input.pressed('left')) { this.sel = (this.sel + 3) % 4; AudioSys.sfx('select'); }
    if (Input.pressed('down') || Input.pressed('right')) { this.sel = (this.sel + 1) % 4; AudioSys.sfx('select'); }
    const pt = app.pointerLogical();
    if (Input.pointer.moved) {
      const r = this.hit(pt);
      if (r) { const i = r.kind === 'back' ? 3 : r.i; if (i !== this.sel) { this.sel = i; AudioSys.sfx('select'); } }
      Input.pointer.moved = false;
    }
    let activate = Input.pressed('confirm');
    if (Input.pointer.clicked) {
      Input.pointer.clicked = false;
      const r = this.hit(pt);
      if (r) {
        if (r.kind === 'del') { this.sel = r.i; this.confirmDelete = r.i; AudioSys.sfx('select'); }
        else { this.sel = r.kind === 'back' ? 3 : r.i; activate = true; }
      }
    }
    if (Input.pressed('run') && this.sel < 3 && app.saves[this.sel]) { this.confirmDelete = this.sel; AudioSys.sfx('select'); }
    if (Input.pressed('back')) { activate = false; this.sel = 3; AudioSys.sfx('back'); this.toTitle(); return; }
    if (activate) {
      AudioSys.sfx('confirm');
      if (this.sel === 3) { this.toTitle(); return; }
      if (!app.saves[this.sel]) { this.choosing = this.sel; this.mode = 0; return; }   // new file: pick a mode
      app.startSlot(this.sel);
    }
  }
  updateChooser() {
    const app = this.app;
    if (Input.pressed('left') || Input.pressed('up')) { this.mode = 0; AudioSys.sfx('select'); }
    if (Input.pressed('right') || Input.pressed('down')) { this.mode = 1; AudioSys.sfx('select'); }
    if (Input.pressed('back') || Input.pressed('run')) { this.choosing = -1; AudioSys.sfx('back'); return; }
    let go = Input.pressed('confirm');
    if (Input.pointer.clicked) {
      Input.pointer.clicked = false;
      const pt = app.pointerLogical();
      const r = (this.modeRects || []).findIndex(m => pt.x > m.x && pt.x < m.x + m.w && pt.y > m.y && pt.y < m.y + m.h);
      if (r >= 0) { this.mode = r; go = true; } else { this.choosing = -1; AudioSys.sfx('back'); return; }
    }
    if (go) {
      AudioSys.sfx('confirm');
      const slot = this.choosing; this.choosing = -1;
      app.startSlot(slot, this.mode === 1 ? 'hardcore' : 'normal');
    }
  }
  toTitle() { const ts = new TitleScreen(this.app); ts.started = true; this.app.go(ts); }
  render(ctx) {
    const app = this.app;
    Backdrop.render(ctx, app, 'title');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    Art.text(ctx, 'Choose a Recipe Box', W / 2, 46, 34, { stroke: '#c2407e', strokeWidth: 8 });
    this.rects = [];
    const pw = Math.min(580, W - 60), ph = 86;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - pw / 2, y = 82 + i * (ph + 14);
      const sel = this.sel === i;
      if (sel) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; Art.rr(ctx, x - 6, y - 6, pw + 12, ph + 12, 26); ctx.fill(); }
      Art.panel(ctx, x, y, pw, ph, sel ? { border: '#ff2f86', top: '#ffffff', bottom: '#ffd0e6' } : {});
      this.rects.push({ x, y, w: pw, h: ph, kind: 'slot', i });
      const s = app.saves[i];
      Art.sprite(ctx, 'cupcake', 0, x + 46, y + 72, 40, 44, false, PH.cupcake, {});
      Art.text(ctx, 'File ' + (i + 1), x + 90, y + 26, 22, { align: 'left', color: '#c2407e', shadow: false });
      if (!s) {
        Art.text(ctx, 'New Game — start a fresh adventure!', x + 90, y + 56, 16, { align: 'left', color: '#a0607e', shadow: false, weight: 600 });
        continue;
      }
      const cleared = Object.keys(s.cleared || {}).length;
      const ing = Object.values(s.ingredients || {}).reduce((a, v) => a + v.filter(Boolean).length, 0);
      const lv = LEVELS[Math.min(s.unlocked, LEVELS.length - 1)];
      if (s.mode === 'hardcore') {
        const bx2 = x + 90 + Art.textWidth(ctx, 'File ' + (i + 1), 22) + 12;
        ctx.fillStyle = '#7a1f4f'; Art.rr(ctx, bx2, y + 14, 128, 24, 12); ctx.fill();
        Art.text(ctx, `HARDCORE · Run ${s.run || 1}`, bx2 + 64, y + 26, 12, { shadow: false });
      }
      Art.text(ctx, s.finished ? '★ Cookbook rescued! ★' : `Next: ${lv.id} ${lv.name}`, x + 90, y + 52, 15, { align: 'left', color: '#7a3e5b', shadow: false, weight: 600 });
      Art.text(ctx, `Recipes ${cleared}/${LEVELS.length}   •   Golden ingredients ${Progress.ingredients(s)}/${Progress.maxIngredients()}   •   Lives ${s.lives}`, x + 90, y + 72, 12, { align: 'left', color: '#a0607e', shadow: false, weight: 600 });
      const dx = x + pw - 46, dy = y + 14;
      Art.circle(ctx, dx + 15, dy + 15, 15, '#ffe0ee');
      ctx.strokeStyle = '#ff8fc3'; ctx.lineWidth = 2; ctx.stroke();
      Art.text(ctx, '✕', dx + 15, dy + 15, 15, { color: '#d02060', shadow: false });
      this.rects.push({ x: dx, y: dy, w: 30, h: 30, kind: 'del', i });
    }
    const by = 82 + 3 * (ph + 14) + 4;
    Art.button(ctx, W / 2 - 90, by, 180, 40, 'Back', this.sel === 3, { size: 18 });
    this.rects.push({ x: W / 2 - 90, y: by, w: 180, h: 40, kind: 'back' });
    const hint = Input.usingTouch ? 'Tap a file to play  •  ✕ to erase' : 'Enter: play  •  X / Shift: erase file  •  Esc: back';
    Art.text(ctx, hint, W / 2, H - 16, 13, { color: '#ffffff' });

    if (this.choosing !== undefined && this.choosing >= 0) {
      ctx.fillStyle = 'rgba(60,10,40,0.6)'; ctx.fillRect(0, 0, W, H);
      const cw = Math.min(W - 40, 640), ch = 300, cx = W / 2 - cw / 2, cy = H / 2 - ch / 2;
      Art.panel(ctx, cx, cy, cw, ch);
      Art.text(ctx, `File ${this.choosing + 1}: choose a mode`, W / 2, cy + 50, 24, { color: '#c2407e', shadow: false });
      const modes = [
        ['Normal', ['5 lives, plus extra lives from', 'cherries and 100 peppermints.', 'Out of lives? Back to the', 'start of that world.']],
        ['Hardcore', ['Only 6 lives for the WHOLE game.', 'No extra lives.', 'Out of lives? Back to 1-1', 'and the run starts over!']],
      ];
      this.modeRects = [];
      const bw = (cw - 130) / 2;
      modes.forEach(([name, lines], k) => {
        const bx = cx + 50 + k * (bw + 30), by = cy + 80, bh = 170, sel = this.mode === k;
        ctx.fillStyle = sel ? (k ? '#7a1f4f' : '#ff5fa2') : 'rgba(255,255,255,0.75)';
        Art.rr(ctx, bx, by, bw, bh, 18); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = k ? '#7a1f4f' : '#ff5fa2'; ctx.stroke();
        Art.text(ctx, name, bx + bw / 2, by + 28, 22, { color: sel ? '#ffffff' : (k ? '#7a1f4f' : '#c2407e'), shadow: false });
        lines.forEach((l, j) => Art.text(ctx, l, bx + bw / 2, by + 62 + j * 22, 13, { color: sel ? '#ffffff' : '#7a3e5b', shadow: false, weight: 600 }));
        this.modeRects.push({ x: bx, y: by, w: bw, h: bh });
      });
      Art.text(ctx, Input.usingTouch ? 'Tap a mode to start' : '← → choose   •   Enter: start   •   Esc: back', W / 2, cy + ch - 30, 12, { color: '#a0607e', shadow: false });
    }
    if (this.confirmDelete >= 0) {
      ctx.fillStyle = 'rgba(60,10,40,0.6)'; ctx.fillRect(0, 0, W, H);
      Art.panel(ctx, W / 2 - 200, H / 2 - 70, 400, 140);
      Art.text(ctx, `Erase File ${this.confirmDelete + 1}?`, W / 2, H / 2 - 30, 24, { color: '#c2407e', shadow: false });
      Art.button(ctx, W / 2 - 170, H / 2 + 10, 160, 40, 'Erase', false, { size: 16 });
      Art.button(ctx, W / 2 + 10, H / 2 + 10, 160, 40, 'Keep', true, { size: 16 });
      Art.text(ctx, Input.usingTouch ? '' : 'Enter: erase  •  Esc: keep', W / 2, H / 2 + 62, 12, { color: '#a0607e', shadow: false });
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- World map
const MAP_LAYOUT = [[0.14, 0.62], [0.36, 0.44], [0.6, 0.66], [0.84, 0.42]];

class MapScreen {
  constructor(app, focusIndex) {
    this.app = app;
    this.t = 0;
    const save = app.save;
    this.sel = focusIndex !== undefined ? focusIndex : Math.min(save.unlocked, LEVELS.length - 1);
    this.world = LEVELS[this.sel].world;
    this.walk = null;       // walking animation between nodes
    this.kx = null;
    this.rects = [];
  }
  enter() { AudioSys.play('map'); }
  worldLevels(w) { return LEVELS.map((l, i) => ({ l, i })).filter(o => o.l.world === w); }
  nodePos(i) {
    const app = this.app;
    const L = LEVELS[i];
    const p = MAP_LAYOUT[(L.num - 1) % 4];
    return { x: app.viewW * p[0], y: 70 + (app.viewH - 150) * p[1] };
  }
  unlocked(i) {
    const s = this.app.save, L = LEVELS[i];
    if (L.bonus) {
      // the secret world opens once all 72 golden ingredients are found
      if (!Progress.bonusUnlocked(s)) return false;
      const first = LEVELS.findIndex(l => l.bonus);
      return i === first || !!(s.cleared && s.cleared[i - 1]);
    }
    return i <= s.unlocked;
  }
  update(dt) {
    this.t += dt;
    const app = this.app;
    if (this.walk) {
      this.walk.t += dt * 3;
      if (this.walk.t >= 1) { this.sel = this.walk.to; this.world = LEVELS[this.sel].world; this.walk = null; }
      return;
    }
    const go = (d) => {
      const to = this.sel + d;
      if (to < 0 || to >= LEVELS.length) return;
      if (d > 0 && !this.unlocked(to)) { AudioSys.sfx('bump'); return; }
      if (LEVELS[to].world !== this.world) { this.sel = to; this.world = LEVELS[to].world; AudioSys.sfx('map'); return; }
      this.walk = { from: this.sel, to, t: 0 };
      AudioSys.sfx('map');
    };
    if (Input.pressed('right')) go(1);
    if (Input.pressed('left')) go(-1);
    if (Input.pressed('down')) { const n = this.worldLevels(this.world + 1); if (n.length && this.unlocked(n[0].i)) { this.sel = n[0].i; this.world++; AudioSys.sfx('map'); } }
    if (Input.pressed('up')) { const n = this.worldLevels(this.world - 1); if (n.length) { this.sel = n[n.length - 1].i; this.world--; AudioSys.sfx('map'); } }
    const pt = app.pointerLogical();
    if (Input.pointer.clicked) {
      Input.pointer.clicked = false;
      for (const r of this.rects) {
        if (pt.x > r.x && pt.x < r.x + r.w && pt.y > r.y && pt.y < r.y + r.h) {
          if (r.action) { r.action(); return; }
          if (r.i !== undefined && this.unlocked(r.i)) {
            if (r.i === this.sel) { this.play(); return; }
            this.sel = r.i; AudioSys.sfx('map');
          }
        }
      }
    }
    if (Input.pressed('confirm')) this.play();
    if (Input.pressed('pause') || Input.pressed('back')) { AudioSys.sfx('pause'); app.openMapMenu(this); }
  }
  play() {
    if (!this.unlocked(this.sel)) return;
    AudioSys.sfx('confirm');
    this.app.startLevel(this.sel);
  }
  render(ctx) {
    const app = this.app;
    const W = app.viewW, H = app.viewH;
    const wdef = WORLDS[this.world - 1];
    const mapIm = Art.img('map_bg', 0);
    if (mapIm) ctx.drawImage(mapIm, 0, 0, W * app.S, H * app.S);
    else BG.render(ctx, wdef.theme, this.t * 15, 0, W, H, app.S, this.t);
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    this.rects = [];
    // world banner
    Art.panel(ctx, W / 2 - 220, 8, 440, 56, { border: wdef.color });
    Art.text(ctx, `World ${this.world}`, W / 2, 26, 14, { color: '#a0607e', shadow: false });
    Art.text(ctx, wdef.name, W / 2, 46, 22, { color: '#c2407e', shadow: false });
    // world arrows
    if (this.world > 1) {
      Art.text(ctx, '◀', W / 2 - 250, 36, 26, { stroke: '#c2407e' });
      this.rects.push({ x: W / 2 - 270, y: 14, w: 40, h: 44, action: () => { const n = this.worldLevels(this.world - 1); this.sel = n[n.length - 1].i; this.world--; AudioSys.sfx('map'); } });
    }
    const nextW = this.worldLevels(this.world + 1);
    if (nextW.length && this.unlocked(nextW[0].i)) {
      Art.text(ctx, '▶', W / 2 + 250, 36, 26, { stroke: '#c2407e' });
      this.rects.push({ x: W / 2 + 230, y: 14, w: 40, h: 44, action: () => { this.sel = nextW[0].i; this.world++; AudioSys.sfx('map'); } });
    }
    const lv = this.worldLevels(this.world);
    // dotted candy path
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let k = 0; k < lv.length - 1; k++) {
      const a = this.nodePos(lv[k].i), b = this.nodePos(lv[k + 1].i);
      const open = this.unlocked(lv[k + 1].i);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.setLineDash([2, 16]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 40, b.x, b.y); ctx.stroke();
      if (open) {
        ctx.strokeStyle = wdef.color; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 40, b.x, b.y); ctx.stroke();
        ctx.lineWidth = 8;
      }
    }
    ctx.setLineDash([]);
    // nodes
    for (const { l, i } of lv) {
      const p = this.nodePos(i);
      const open = this.unlocked(i);
      const cleared = app.save.cleared && app.save.cleared[i];
      const castle = l.castle;
      const sel = i === this.sel;
      const r = sel ? 30 + Math.sin(this.t * 5) * 2 : 26;
      const key = !open ? 'map_node_locked' : castle ? 'map_node_castle' : 'map_node';
      const im = Art.img(key, 0);
      if (im) ctx.drawImage(im, p.x - r, p.y - r, r * 2, r * 2);
      else {
        ctx.fillStyle = 'rgba(80,20,50,0.35)'; Art.ellipse(ctx, p.x, p.y + r * 0.8, r, r * 0.35); ctx.fill();
        Art.glossBall(ctx, p.x, p.y, r, !open ? '#e0d0d8' : castle ? '#d0c0ff' : '#ffd0e6', !open ? '#a090a0' : castle ? '#7a5ad8' : wdef.color);
        if (!open) Art.text(ctx, '🔒', p.x, p.y + 1, 18, { shadow: false });
        else if (castle) Art.text(ctx, '♜', p.x, p.y + 1, 24, { color: '#ffffff', shadow: false });
        else Art.text(ctx, String(l.num), p.x, p.y + 1, 22, { color: '#ffffff', stroke: '#7a1f4f', strokeWidth: 4, shadow: false });
      }
      if (cleared) Art.text(ctx, '✓', p.x + r * 0.75, p.y - r * 0.75, 18, { color: '#b6ff9a', stroke: '#2a7a1a', strokeWidth: 4 });
      // ingredients collected
      const got = (app.save.ingredients && app.save.ingredients[i]) || [false, false, false];
      if (got.every(Boolean)) Art.text(ctx, '★', p.x, p.y + r + 13, 20, { color: '#ffd34d', stroke: '#a06a00', strokeWidth: 3 });
      else if (!l.bonus) for (let k = 0; k < 3; k++) Art.circle(ctx, p.x - 14 + k * 14, p.y + r + 12, 5, got[k] ? '#ffd34d' : 'rgba(255,255,255,0.6)');
      this.rects.push({ x: p.x - r, y: p.y - r, w: r * 2, h: r * 2, i });
    }
    // Kristie marker
    let kp = this.nodePos(this.sel);
    if (this.walk) {
      const a = this.nodePos(this.walk.from), b = this.nodePos(this.walk.to);
      const k = U.easeInOut(this.walk.t);
      const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 40;
      kp = { x: (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * mx + k * k * b.x, y: (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * my + k * k * b.y };
    }
    ctx.save(); ctx.translate(kp.x, kp.y - 30 - Math.abs(Math.sin(this.t * 6)) * 4);
    Art.sprite(ctx, 'kristie_small_idle', 0, 0, 0, 32, 42, this.walk && this.walk.to < this.walk.from, PH.kristie, { pose: this.walk ? 'run' : 'idle', phase: this.t * 2, t: this.t });
    ctx.restore();

    // info panel
    const L = LEVELS[this.sel];
    const pw = Math.min(520, W - 40), ph = 76, px = W / 2 - pw / 2, py = H - ph - 12;
    Art.panel(ctx, px, py, pw, ph);
    Art.text(ctx, `${L.id}  ${L.name}`, px + 24, py + 26, 20, { align: 'left', color: '#c2407e', shadow: false });
    const best = (app.save.best && app.save.best[this.sel]) || 0;
    const sub = L.castle ? 'Boss: Baron Von Bland!' : `Recipe: ${L.recipe}`;
    Art.text(ctx, sub, px + 24, py + 52, 14, { align: 'left', color: '#a0607e', shadow: false, weight: 600 });
    const bt = app.save.bestTime && app.save.bestTime[this.sel];
    Art.text(ctx, (best ? `Best ${best}` : '') + (bt ? `   ⏱ ${U.fmtTime(bt)}` : ''), px + pw - 24, py + 26, 14, { align: 'right', color: '#a0607e', shadow: false });
    const playLabel = Input.usingTouch ? 'Tap to play ▶' : 'Enter to play ▶';
    Art.button(ctx, px + pw - 150, py + 38, 130, 30, playLabel, true, { size: 13 });
    this.rects.push({ x: px + pw - 150, y: py + 38, w: 130, h: 30, action: () => this.play() });
    // top-left stats
    Art.text(ctx, `♥ ${app.save.lives}` + (app.save.mode === 'hardcore' ? `   HARDCORE · Run ${app.save.run || 1}` : ''), 18, 22, 16, { align: 'left', stroke: app.save.mode === 'hardcore' ? '#7a1f4f' : '#c2407e', strokeWidth: 4 });
    const totalIng = Object.values(app.save.ingredients || {}).reduce((a, v) => a + v.filter(Boolean).length, 0);
    Art.text(ctx, `✦ ${Progress.ingredients(app.save)}/${Progress.maxIngredients()}`, 18, 44, 14, { align: 'left', color: '#fff6b0', stroke: '#c2407e', strokeWidth: 4 });
    // menu button
    Art.button(ctx, W - 70, 14, 56, 30, 'Menu', false, { size: 13 });
    this.rects.push({ x: W - 70, y: 14, w: 56, h: 30, action: () => this.app.openMapMenu(this) });
    Art.button(ctx, W - 160, 14, 82, 30, 'Cookbook', false, { size: 13 });
    this.rects.push({ x: W - 160, y: 14, w: 82, h: 30, action: () => { AudioSys.sfx('page'); this.app.go(new CookbookScreen(this.app, this), { fast: true }); } });
    ctx.restore();
  }
}

// Overlay with a menu (pause / map menu)
class OverlayMenu {
  constructor(app, under, title, items, onBack) {
    this.app = app; this.under = under; this.title = title;
    this.menu = new Menu(items);
    this.onBack = onBack;
    this.t = 0;
    this.overlay = true;
  }
  enter() {}
  update(dt) {
    this.t += dt;
    if (Input.pressed('pause') || Input.pressed('back')) { AudioSys.sfx('back'); this.onBack(); return; }
    this.menu.update(dt, this.app);
  }
  render(ctx) {
    const app = this.app;
    this.under.render(ctx);
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    ctx.fillStyle = 'rgba(60,10,40,0.55)'; ctx.fillRect(0, 0, W, H);
    const n = this.menu.items.length;
    const ph = 90 + n * 54, pw = 340;
    Art.panel(ctx, W / 2 - pw / 2, H / 2 - ph / 2, pw, ph);
    Art.text(ctx, this.title, W / 2, H / 2 - ph / 2 + 38, 28, { color: '#c2407e', shadow: false });
    this.menu.render(ctx, W / 2, H / 2 - ph / 2 + 70, 260, 42, 12);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Options
class OptionsScreen {
  constructor(app, back) {
    this.app = app; this.back = back; this.t = 0;
    const o = app.options;
    const pct = (v) => Math.round(v * 100) + '%';
    this.menu = new Menu([
      { label: 'Music', value: () => pct(o.music), adjust: (d) => { o.music = U.clamp(Math.round((o.music + d * 0.1) * 10) / 10, 0, 1); app.applyOptions(); } },
      { label: 'Sound FX', value: () => pct(o.sfx), adjust: (d) => { o.sfx = U.clamp(Math.round((o.sfx + d * 0.1) * 10) / 10, 0, 1); app.applyOptions(); AudioSys.sfx('candy'); } },
      { label: 'Screen Shake', value: () => o.shake ? 'On' : 'Off', adjust: () => { o.shake = !o.shake; app.applyOptions(); }, action: () => { o.shake = !o.shake; app.applyOptions(); } },
      { label: 'Touch Buttons', value: () => ({ auto: 'Auto', on: 'On', off: 'Off' })[o.touch], adjust: (d) => { const m = ['auto', 'on', 'off']; o.touch = m[(m.indexOf(o.touch) + d + 3) % 3]; app.applyOptions(); } },
      { label: 'Tap Assist', value: () => o.assist !== false ? 'On' : 'Off', adjust: () => { o.assist = o.assist === false; app.applyOptions(); }, action: () => { o.assist = o.assist === false; app.applyOptions(); } },
      { label: 'Speedrun Timer', value: () => o.timer ? 'On' : 'Off', adjust: () => { o.timer = !o.timer; }, action: () => { o.timer = !o.timer; } },
      { label: 'Fullscreen', action: () => app.toggleFullscreen() },
      { label: 'Back', action: () => this.close() },
    ]);
  }
  close() { this.app.saveOptions(); this.app.go(this.back, { fast: true }); }
  enter() {}
  update(dt) {
    this.t += dt;
    if (Input.pressed('pause') || Input.pressed('back')) { AudioSys.sfx('back'); this.close(); return; }
    this.menu.update(dt, this.app);
  }
  render(ctx) {
    const app = this.app;
    if (this.back.render && this.back.overlay !== false && !(this.back instanceof TitleScreen)) this.back.render(ctx);
    else Backdrop.render(ctx, app, 'title');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    ctx.fillStyle = 'rgba(60,10,40,0.45)'; ctx.fillRect(0, 0, W, H);
    const pw = 440, ph = Math.min(H - 10, 450);
    Art.panel(ctx, W / 2 - pw / 2, H / 2 - ph / 2, pw, ph);
    Art.text(ctx, 'Options', W / 2, H / 2 - ph / 2 + 44, 26, { color: '#c2407e', shadow: false });
    this.menu.render(ctx, W / 2, H / 2 - ph / 2 + 68, 330, 36, 6);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- How to play
class HelpScreen {
  constructor(app, back) { this.app = app; this.back = back; this.t = 0; }
  enter() {}
  update(dt) {
    this.t += dt;
    if (Input.pressed('pause') || Input.pressed('back') || Input.pressed('confirm') || Input.takeClick()) { AudioSys.sfx('back'); this.app.go(this.back, { fast: true }); }
  }
  render(ctx) {
    const app = this.app;
    Backdrop.render(ctx, app, 'title');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    const pw = Math.min(W - 40, 700), ph = H - 40;
    const x = W / 2 - pw / 2, y = 20;
    Art.panel(ctx, x, y, pw, ph);
    Art.text(ctx, 'How to Play', W / 2, y + 34, 28, { color: '#c2407e', shadow: false });
    const rows = [
      ['Move', 'Arrows / A D', 'D-pad / stick', '◀ ▶'],
      ['Jump (hold = higher)', 'Space / Z / W', 'A', 'A'],
      ['Run / Throw cookies', 'Shift / X', 'X / B', 'B'],
      ['Pause', 'Esc / P', 'Start', 'II'],
    ];
    const cx = [x + 30, x + pw * 0.42, x + pw * 0.66, x + pw * 0.86];
    ['Action', 'Keyboard', 'Gamepad', 'Touch'].forEach((h, i) => Art.text(ctx, h, cx[i], y + 70, 14, { align: i ? 'center' : 'left', color: '#ff5fa2', shadow: false }));
    rows.forEach((r, k) => r.forEach((c, i) => Art.text(ctx, c, cx[i], y + 96 + k * 24, 14, { align: i ? 'center' : 'left', color: '#7a3e5b', shadow: false, weight: 600 })));
    const iy = y + 210;
    const items = [
      ['cupcake', 'Cupcake', 'Grow big — break wafer bricks!'],
      ['whisk', 'Magic Whisk', 'Throw bouncing cookies'],
      ['lollipop', 'Rainbow Lollipop', 'Sugar rush! Invincible'],
      ['cherry', 'Cherry', 'Extra life'],
      ['candy', 'Peppermint', '100 = extra life'],
      ['ingredient', 'Golden Ingredients', '3 hidden in every level'],
    ];
    const colW = (pw - 60) / 2;
    items.forEach((it, i) => {
      const ix = x + 40 + (i % 2) * colW, yy = iy + Math.floor(i / 2) * 50;
      ctx.save(); ctx.translate(ix, yy + 14);
      if (it[0] === 'ingredient') { const n = 1 + (Math.floor(this.t) % 3); Art.sprite(ctx, 'ingredient_' + n, 0, 0, 0, 28, 28, false, PH.ingredient, { n, t: this.t }); }
      else if (it[0] === 'candy') Art.sprite(ctx, 'candy', 0, 0, 0, 26, 20, false, PH.candy, { t: this.t });
      else Art.sprite(ctx, it[0], 0, 0, 0, 28, 30, false, PH[it[0]], { t: this.t });
      ctx.restore();
      Art.text(ctx, it[1], ix + 24, yy - 2, 15, { align: 'left', color: '#c2407e', shadow: false });
      Art.text(ctx, it[2], ix + 24, yy + 16, 12, { align: 'left', color: '#a0607e', shadow: false, weight: 600 });
    });
    Art.text(ctx, 'Stomp the Baron\'s soured sweets — but never the spiky ones!', W / 2, y + ph - 44, 14, { color: '#7a3e5b', shadow: false, weight: 600 });
    Art.text(ctx, 'Press any button to go back', W / 2, y + ph - 20, 12, { color: '#c2407e', shadow: false });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Credits
const CREDITS = [
  ['KRISTIE\'S CANDY LAND', 'title'],
  ['', ''],
  ['Starring', 'head'], ['Kristie, master baker', ''],
  ['', ''],
  ['Villain', 'head'], ['Baron Von Bland', ''],
  ['', ''],
  ['Game design, code & music', 'head'], ['Made with Claude Code', ''],
  ['', ''],
  ['Font', 'head'], ['Fredoka (SIL Open Font License)', ''],
  ['', ''],
  ['Special thanks', 'head'], ['Every cupcake, cookie and candy', ''], ['in Candy Land', ''],
  ['', ''],
  ['Remember:', 'head'], ['Sweets are for sharing —', ''], ['and so is kindness.', ''],
];
class CreditsScreen {
  constructor(app, back) { this.app = app; this.back = back; this.t = 0; }
  enter() { AudioSys.play('ending'); }
  update(dt) {
    this.t += dt;
    const done = this.t * 40 > CREDITS.length * 34 + this.app.viewH;
    if (done || Input.pressed('pause') || Input.pressed('back') || Input.pressed('confirm') || Input.takeClick()) {
      AudioSys.sfx('back');
      const b = this.back || new TitleScreen(this.app);
      if (b instanceof TitleScreen) b.started = true;
      this.app.go(b);
    }
  }
  render(ctx) {
    const app = this.app;
    Backdrop.render(ctx, app, 'cloud');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    ctx.fillStyle = 'rgba(60,10,40,0.35)'; ctx.fillRect(0, 0, W, H);
    // parade of cured sweets (and two bakers) along the bottom
    const parade = ['kristie', 'baron', 'sourball', 'jellybean', 'donut', 'jawbreaker', 'gumball', 'urchin', 'taffybat', 'fudgeblob', 'gummyfish'];
    parade.forEach((k, i) => {
      const x = ((this.t * 60 + i * 80) % (W + 160)) - 80, gy = H - 12 - Math.abs(Math.sin(this.t * 5 + i)) * 6;
      ctx.save(); ctx.translate(x, gy);
      if (k === 'kristie') Art.sprite(ctx, 'kristie_small_run', Math.floor(this.t * 10) % Math.max(1, Art.frameCount('kristie_small_run')), 0, 0, 32, 42, false, PH.kristie, { pose: 'run', phase: this.t * 2, t: this.t });
      else if (k === 'baron') Art.sprite(ctx, 'baron_happy', 0, 0, 0, 24, 60, true, PH.baronStand, { mood: 'happy', cake: true });
      else drawSweet(ctx, k, 0, k === 'taffybat' ? -30 : 0, Math.floor(this.t * 6) % 2, { happy: true, flip: true, variant: i % 3 });
      ctx.restore();
    });
    let y = H + 20 - this.t * 40;
    for (const [txt, kind] of CREDITS) {
      if (kind === 'title') Art.text(ctx, txt, W / 2, y, 34, { stroke: '#c2407e', strokeWidth: 8 });
      else if (kind === 'head') Art.text(ctx, txt, W / 2, y, 16, { color: '#fff6b0', stroke: '#c2407e', strokeWidth: 4 });
      else if (txt) Art.text(ctx, txt, W / 2, y, 20, { stroke: '#c2407e', strokeWidth: 5 });
      y += 34;
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Level intro card
class LevelIntroScreen {
  constructor(app, index, start) { this.app = app; this.index = index; this.start = start; this.t = 0; }
  enter() { AudioSys.stopMusic(); }
  update(dt) {
    this.t += dt;
    if (this.t > 2.2 || (this.t > 0.5 && (Input.pressed('confirm') || Input.takeClick()))) this.start();
  }
  render(ctx) {
    const app = this.app;
    const L = LEVELS[this.index];
    const W = app.viewW, H = app.viewH;
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ff7eb6'); g.addColorStop(1, '#ffc0dc');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sprinkles pattern
    const r = U.rng(9);
    for (let i = 0; i < 80; i++) {
      ctx.save(); ctx.translate(r() * W, (r() * H + this.t * 20) % H); ctx.rotate(r() * 3);
      ctx.fillStyle = ['#ffffff', '#ffe27a', '#7fe0ff', '#b6ff9a', '#c9a6ff'][i % 5]; ctx.fillRect(-5, -1.5, 10, 3); ctx.restore();
    }
    const k = U.easeOutBack(Math.min(1, this.t / 0.5));
    Art.text(ctx, `WORLD ${L.id}`, W / 2, H * 0.32, 26 * k, { stroke: '#c2407e', strokeWidth: 6 });
    Art.text(ctx, L.name, W / 2, H * 0.44, 42 * k, { stroke: '#c2407e', strokeWidth: 9 });
    ctx.save(); ctx.translate(W / 2 - 40, H * 0.68); ctx.scale(1.6, 1.6);
    Art.sprite(ctx, 'kristie_small_idle', Math.floor(this.t * 2) % 2, 0, 0, 32, 42, false, PH.kristie, { pose: 'idle', t: this.t });
    ctx.restore();
    Art.text(ctx, '×  ' + app.session.lives, W / 2 + 20, H * 0.62, 30, { stroke: '#c2407e', strokeWidth: 6 });
    if (L.castle) Art.text(ctx, 'Watch out for the Baron!', W / 2, H * 0.82, 18, { color: '#fff6b0', stroke: '#c2407e', strokeWidth: 5 });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Game over
// The Baron gloats when Kristie runs out of lives (voice clips in assets/voice/)
const BARON_TAUNTS = [
  ['b_gameover_1', 'Ha-ha! Did the little baker trip over a sprinkle? How deliciously bland!'],
  ['b_gameover_2', 'Back to the kitchen with you! Everything shall be BLAND!'],
  ['b_gameover_3', 'Was that your best? My plain oatmeal puts up a better fight!'],
  ['b_gameover_4', 'Oh dear, oh dear... your cupcakes have crumbled! Ha ha ha!'],
  ['b_gameover_5', 'Give up, baker! Plain toast for everyone, forever!'],
  ['b_gameover_6', 'Splendid! Another glorious victory for beige!'],
];
const BARON_TAUNT_HARD = ['b_gameover_hard', 'All the way back to the very beginning? Delightful! Do try to keep up, baker.'];

class GameOverScreen {
  constructor(app, info) {
    this.app = app; this.t = 0; this.info = info || { to: app.currentLevel };
    // never the same taunt twice in a row
    let pick;
    if (this.info.hard && Math.random() < 0.6) pick = BARON_TAUNT_HARD;
    else {
      const opts = BARON_TAUNTS.filter(x => x[0] !== GameOverScreen.last);
      pick = opts[Math.floor(Math.random() * opts.length)];
    }
    GameOverScreen.last = pick[0];
    this.taunt = pick;
    this.voice = null;
    this.menu = new Menu([
      { label: 'Continue', action: () => app.continueAfterGameOver() },
      { label: 'Quit to Title', action: () => { app.continueAfterGameOver(true); } },
    ]);
  }
  enter() { AudioSys.play('gameover'); }
  update(dt) {
    this.t += dt;
    // the Baron speaks once the game-over jingle has had a moment
    if (!this.voice && this.t > 0.9) this.voice = AudioSys.voice(this.taunt[0]);
    if (this.t > 1.5) {
      const before = this.app.screen;
      this.menu.update(dt, this.app);
      if (this.app.next || this.app.screen !== before) { if (this.voice) this.voice.stop(); }
    }
  }
  render(ctx) {
    const app = this.app;
    const W = app.viewW, H = app.viewH;
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    ctx.fillStyle = '#3a1428'; ctx.fillRect(0, 0, W, H);
    Art.text(ctx, 'GAME OVER', W / 2, H * 0.13, 50, { stroke: '#7a1f4f', strokeWidth: 10, color: '#ffd0e6' });
    Art.sprite(ctx, 'baron_stand', 0, W / 2, H * 0.49, 44, 110, false, PH.baronStand, { mood: 'happy' });
    // speech bubble with the taunt
    const tw = Math.min(W - 60, Art.textWidth(ctx, '"' + this.taunt[1] + '"', 15, 600) + 40);
    const tl = Art.wrap(ctx, '"' + this.taunt[1] + '"', tw - 30, 15, 600);
    const bh = 14 + tl.length * 20, by = H * 0.505;
    ctx.globalAlpha = Math.min(1, Math.max(0, (this.t - 0.8) * 3));
    ctx.fillStyle = '#e8e8ee'; Art.rr(ctx, W / 2 - tw / 2, by, tw, bh, 12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W / 2 - 8, by); ctx.lineTo(W / 2, by - 9); ctx.lineTo(W / 2 + 8, by); ctx.fill();
    tl.forEach((l, i) => Art.text(ctx, l, W / 2, by + 17 + i * 20, 15, { color: '#44444c', shadow: false, weight: 600 }));
    ctx.globalAlpha = 1;
    const to = LEVELS[this.info.to];
    const msg = this.info.hard
      ? `Hardcore run over! Back to the very beginning: ${to.id} ${to.name}.`
      : this.info.to !== this.app.currentLevel
        ? `Back to the start of World ${to.world}: ${to.id} ${to.name}.`
        : `Try ${to.id} ${to.name} again!`;
    const sub = this.info.hard ? `Run #${this.app.save.run} starts with 6 lives. Your golden ingredients are safe.` : 'Your golden ingredients are safe, and you have 5 fresh lives.';
    // everything below flows after the bubble, so long taunts never overlap
    const my = by + bh + 22;
    Art.text(ctx, msg, W / 2, my, 18, { color: '#ffffff', stroke: '#7a1f4f', strokeWidth: 4 });
    Art.text(ctx, sub, W / 2, my + 26, 14, { color: '#ffd0e6', shadow: false, weight: 600 });
    if (this.t > 1.5) this.menu.render(ctx, W / 2, Math.min(my + 48, H - 100), 240, 40, 10);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Ending
const ENDING = [
  { voice: 'b_end_1', who: 'baron', mood: 'sad', text: 'My Bland-O-Matic... ruined! How could a little baker beat me?' },
  { voice: 'k_end_1', who: 'kristie', text: 'Why do you hate sweets so much, Baron? Candy Land never did anything to you.' },
  { voice: 'b_end_2', who: 'baron', mood: 'sad', text: '...When I was a boy, I loved sweets more than anything. I ate cupcakes every day, and I got round as a gumdrop.' },
  { voice: 'b_end_3', who: 'baron', mood: 'sad', text: 'The other kids called me "Butterball Barty". They laughed and laughed. I swore no child would ever be teased because of sweets again.' },
  { voice: 'k_end_2', who: 'kristie', text: 'Oh, Barty... I\'m so sorry they were cruel to you. But the sweets weren\'t the problem — the unkindness was.' },
  { voice: 'k_end_3', who: 'kristie', text: 'Every body is a good body. Treats are for sharing with friends, and nobody deserves to be laughed at. Ever.' },
  { voice: 'k_end_4', who: 'kristie', text: 'I baked this for you. A slice of my Rainbow Friendship Cake. Will you try it?' },
  { voice: 'b_end_4', who: 'baron', mood: 'happy', cake: true, text: '*munch* ...It\'s... it\'s delicious! Not bland at all! Perhaps... perhaps I could learn to bake?' },
  { voice: 'k_end_5', who: 'kristie', text: 'I\'d love that! There\'s always room for one more baker in Candy Land.' },
];

class EndingScreen {
  constructor(app, phase) { this.app = app; this.t = 0; this.i = 0; this.chars = 0; this.phase = phase || 'talk'; this.endT = 0; this.voice = null; }
  enter() {
    AudioSys.play('ending');
    if (this.phase === 'talk') this.voice = AudioSys.voice(ENDING[0].voice);
    else this.i = ENDING.length - 1;
  }
  update(dt) {
    this.t += dt;
    if (this.phase === 'talk') {
      const line = ENDING[this.i].text;
      this.chars = Math.min(line.length, this.chars + dt * 50);
      if (Input.pressed('confirm') || Input.pressed('jump') || Input.takeClick()) {
        if (this.chars < line.length) this.chars = line.length;
        else if (this.i < ENDING.length - 1) {
          this.i++; this.chars = 0; AudioSys.sfx('select');
          if (this.voice) this.voice.stop();
          this.voice = AudioSys.voice(ENDING[this.i].voice);
        } else {
          if (this.voice) this.voice.stop();
          AudioSys.sfx('page');
          this.app.go(new CinematicScreen(this.app, OUTRO_SHOTS, () => new EndingScreen(this.app, 'end')));
        }
      }
    } else {
      this.endT += dt;
      if (this.endT > 3 && (Input.pressed('confirm') || Input.takeClick())) this.app.go(new CreditsScreen(this.app, null));
    }
  }
  render(ctx) {
    const app = this.app;
    const W = app.viewW, H = app.viewH;
    Backdrop.render(ctx, app, 'cake');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const floor = H * 0.68;
    const e = ENDING[Math.min(this.i, ENDING.length - 1)];
    ctx.fillStyle = 'rgba(120,30,80,0.25)';
    Art.ellipse(ctx, W * 0.32, floor + 2, 40, 9); ctx.fill();
    Art.ellipse(ctx, W * 0.68, floor + 2, 40, 9); ctx.fill();
    drawKristieBig(ctx, W * 0.32, floor, 2.4, this.phase === 'end' ? 'cheer' : 'idle', this.t);
    drawBaron(ctx, W * 0.68, floor, 1.7, this.phase === 'end' ? 'happy' : e.who === 'baron' ? e.mood : 'sad', this.t, this.phase === 'end' || e.cake);
    if ((this.i >= 6 || this.phase === 'end') && Art.placeholders) {
      // the friendship cake
      ctx.save(); ctx.translate(W / 2, floor);
      const cols = ['#ff5fa2', '#ffb347', '#ffe27a', '#7fe0a0', '#7fd0ff', '#c99bff'];
      cols.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(-30, -10 - k * 8, 60, 8); });
      ctx.fillStyle = '#ffffff'; Art.rr(ctx, -34, -62, 68, 12, 6); ctx.fill();
      Art.circle(ctx, 0, -66, 5, '#e8102e');
      ctx.restore();
    }
    if (this.phase === 'talk') {
      const pw = Math.min(W - 40, 640), ph = 110, px = W / 2 - pw / 2, py = H - ph - 14;
      Art.panel(ctx, px, py, pw, ph, e.who === 'baron' ? { border: '#8a8a92', inner: '#c8c8d0' } : {});
      Art.text(ctx, e.who === 'baron' ? 'Baron Von Bland' : 'Kristie', px + 24, py + 22, 16, { align: 'left', color: e.who === 'baron' ? '#5a5a62' : '#ff4f9a', shadow: false });
      const lines = Art.wrap(ctx, e.text.slice(0, Math.floor(this.chars)), pw - 48, 16, 600);
      lines.forEach((l, k) => Art.text(ctx, l, px + 24, py + 48 + k * 22, 16, { align: 'left', color: '#5a3048', shadow: false, weight: 600 }));
      Art.text(ctx, '▼', px + pw - 24, py + ph - 18 + Math.sin(this.t * 6) * 2, 12, { color: '#ff5fa2', shadow: false });
    } else {
      const k = U.easeOutBack(Math.min(1, this.endT / 0.8));
      Art.text(ctx, 'THE END', W / 2, H * 0.18, 60 * k, { stroke: '#ff4f9a', strokeWidth: 10 });
      const s = app.save;
      const totalIng = Object.values(s.ingredients || {}).reduce((a, v) => a + v.filter(Boolean).length, 0);
      Art.text(ctx, `Candy Land is saved!   Score ${app.session.score}   Golden ingredients ${Progress.ingredients(s)}/${Progress.maxIngredients()}`, W / 2, H * 0.3, 16, { stroke: '#c2407e', strokeWidth: 4 });
      if (this.endT > 3) Art.text(ctx, Input.usingTouch ? 'Tap to continue' : 'Press Enter', W / 2, H - 30, 16, { stroke: '#c2407e', strokeWidth: 4 });
      if (Math.random() < 0.3) Backdrop.t += 0;
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- Cookbook
// Every recovered recipe page, with its real recipe. Finding all 3 golden ingredients in a
// level earns that page a gold star; all 72 open the secret world.
class CookbookScreen {
  constructor(app, back) {
    this.app = app; this.back = back; this.t = 0;
    const map = back && back.sel !== undefined ? back.sel : 0;
    this.page = Math.max(0, Math.min(LEVELS.length - 1, map));
    this.rects = [];
  }
  enter() {}
  found(i) { return !!(this.app.save.cleared && this.app.save.cleared[i]); }
  turn(d) {
    const n = this.page + d;
    if (n < 0 || n >= LEVELS.length) return;
    this.page = n; this.flip = 0.25; AudioSys.sfx('select');
  }
  update(dt) {
    this.t += dt;
    if (this.flip > 0) this.flip -= dt;
    if (Input.pressed('left')) this.turn(-1);
    if (Input.pressed('right')) this.turn(1);
    if (Input.pressed('pause') || Input.pressed('back') || Input.pressed('run')) { AudioSys.sfx('back'); this.app.go(this.back, { fast: true }); return; }
    if (Input.pointer.clicked) {
      Input.pointer.clicked = false;
      const pt = this.app.pointerLogical();
      const hit = this.rects.find(r => pt.x > r.x && pt.x < r.x + r.w && pt.y > r.y && pt.y < r.y + r.h);
      if (hit) hit.action();
      else this.turn(pt.x < this.app.viewW / 2 ? -1 : 1);
    }
  }
  render(ctx) {
    const app = this.app, s = app.save;
    Backdrop.render(ctx, app, 'title');
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    const W = app.viewW, H = app.viewH;
    ctx.fillStyle = 'rgba(60,10,40,0.45)'; ctx.fillRect(0, 0, W, H);
    this.rects = [];
    const L = LEVELS[this.page], R = RECIPES[L.id] || { title: L.recipe, ingredients: [], steps: [] };
    const found = this.found(this.page), gold = Progress.goldStar(s, this.page);
    const pages = LEVELS.filter((l, i) => this.found(i)).length;
    const stars = LEVELS.filter((l, i) => !l.bonus && Progress.goldStar(s, i)).length;
    // header
    Art.text(ctx, 'The Secret Candy Cookbook', W / 2, 24, 24, { stroke: '#c2407e', strokeWidth: 6 });
    Art.text(ctx, `Pages ${pages}/${LEVELS.length}   •   ★ ${stars}/${Progress.mainLevels().length}   •   Golden ingredients ${Progress.ingredients(s)}/${Progress.maxIngredients()}`, W / 2, 48, 13, { color: '#fff6b0', stroke: '#7a1f4f', strokeWidth: 3 });
    // open book
    const bw = Math.min(W - 24, 860), bh = H - 104, bx = W / 2 - bw / 2, by = 62;
    ctx.fillStyle = '#c2407e'; Art.rr(ctx, bx - 8, by - 6, bw + 16, bh + 14, 18); ctx.fill();
    const pg = '#fff8ee';
    ctx.fillStyle = pg; Art.rr(ctx, bx, by, bw / 2 - 2, bh, 12); ctx.fill(); Art.rr(ctx, bx + bw / 2 + 2, by, bw / 2 - 2, bh, 12); ctx.fill();
    const sh = ctx.createLinearGradient(bx + bw / 2 - 30, 0, bx + bw / 2 + 30, 0);
    sh.addColorStop(0, 'rgba(120,60,40,0)'); sh.addColorStop(0.5, 'rgba(120,60,40,0.25)'); sh.addColorStop(1, 'rgba(120,60,40,0)');
    ctx.fillStyle = sh; ctx.fillRect(bx + bw / 2 - 30, by, 60, bh);
    if (this.flip > 0) ctx.globalAlpha = 1 - this.flip * 3;
    const lx = bx + 22, lw = bw / 2 - 44, rx = bx + bw / 2 + 22, rw = bw / 2 - 44;
    Art.text(ctx, `${L.id}  ${L.name}`, lx, by + 20, 12, { align: 'left', color: '#a0607e', shadow: false, weight: 600 });
    Art.text(ctx, `Page ${this.page + 1}`, rx + rw, by + 20, 12, { align: 'right', color: '#a0607e', shadow: false, weight: 600 });
    if (!found) {
      // a missing page
      ctx.globalAlpha *= 0.5;
      Art.sprite(ctx, 'recipe_page', 0, lx + lw / 2, by + bh / 2 + 40, 70, 90, false, PH.recipePage, { t: 0 });
      ctx.globalAlpha = this.flip > 0 ? 1 - this.flip * 3 : 1;
      Art.text(ctx, 'This page is still missing!', lx + lw / 2, by + 60, 18, { color: '#c2407e', shadow: false });
      const hint = L.bonus ? 'Find all 72 golden ingredients to open the secret world.' : `Clear ${L.id} ${L.name} to recover it.`;
      Art.wrap(ctx, hint, rw - 10, 15, 600).forEach((l, i) => Art.text(ctx, l, rx + rw / 2, by + bh / 2 - 10 + i * 22, 15, { color: '#7a3e5b', shadow: false, weight: 600 }));
    } else {
      // left page: title, picture, stars, ingredients
      const tl = Art.wrap(ctx, R.title, lw, 20, 700);
      tl.forEach((l, i) => Art.text(ctx, l, lx + lw / 2, by + 46 + i * 24, 20, { color: '#c2407e', shadow: false }));
      let y = by + 46 + tl.length * 24;
      const pic = Art.img('recipe_' + L.id.replace('-', '_'), 0);
      const ph = Math.min(110, bh * 0.3);
      if (pic) ctx.drawImage(pic, lx + lw / 2 - ph * pic.width / pic.height / 2, y, ph * pic.width / pic.height, ph);
      else Art.sprite(ctx, 'recipe_page', 0, lx + lw / 2, y + ph, ph * 0.75, ph, false, PH.recipePage, { t: 0 });
      y += ph + 14;
      if (!L.bonus) {
        if (gold) Art.text(ctx, '★ Gold star! All 3 golden ingredients found', lx + lw / 2, y, 12, { color: '#d08a00', shadow: false });
        else {
          const got = (s.ingredients || {})[this.page] || [false, false, false];
          for (let k = 0; k < 3; k++) {
            ctx.globalAlpha = got[k] ? 1 : 0.25;
            Art.sprite(ctx, 'ingredient_' + (k + 1), 0, lx + lw / 2 - 30 + k * 30, y + 10, 22, 22, false, PH.ingredient, { n: k + 1 });
          }
          ctx.globalAlpha = 1;
        }
        y += 22;
      }
      Art.text(ctx, `You'll need (${R.makes || ''}):`, lx, y, 13, { align: 'left', color: '#7a1f4f', shadow: false });
      y += 18;
      // long lists go into two columns so they always fit on the page
      const cols = R.ingredients.length > 6 ? 2 : 1, cw = lw / cols, per = Math.ceil(R.ingredients.length / cols);
      R.ingredients.forEach((ing, k) => {
        const c = Math.floor(k / per), row = k % per;
        Art.text(ctx, '• ' + ing, lx + c * cw, y + row * 17, 12, { align: 'left', color: '#5a3048', shadow: false, weight: 600 });
      });
      // right page: method
      let ry = by + 46;
      Art.text(ctx, 'How to make it', rx + rw / 2, ry, 17, { color: '#c2407e', shadow: false });
      ry += 26;
      R.steps.forEach((st, i) => {
        const lines = Art.wrap(ctx, st, rw - 26, 13, 600);
        Art.circle(ctx, rx + 9, ry, 9, '#ff7eb6');
        Art.text(ctx, String(i + 1), rx + 9, ry + 1, 11, { shadow: false });
        lines.forEach((l, j) => Art.text(ctx, l, rx + 26, ry + j * 17, 13, { align: 'left', color: '#5a3048', shadow: false, weight: 600 }));
        ry += lines.length * 17 + 8;
      });
      Art.text(ctx, 'Ask a grown-up to help with the oven, stove and anything hot.', rx + rw / 2, by + bh - 16, 11, { color: '#a0607e', shadow: false, weight: 600 });
    }
    ctx.globalAlpha = 1;
    // arrows + back
    if (this.page > 0) { Art.text(ctx, '◀', bx + 2, by + bh / 2, 26, { color: '#ffffff', stroke: '#c2407e', strokeWidth: 5 }); }
    if (this.page < LEVELS.length - 1) { Art.text(ctx, '▶', bx + bw - 2, by + bh / 2, 26, { color: '#ffffff', stroke: '#c2407e', strokeWidth: 5 }); }
    Art.button(ctx, W / 2 - 60, H - 38, 120, 30, 'Close', false, { size: 14 });
    this.rects.push({ x: W / 2 - 60, y: H - 38, w: 120, h: 30, action: () => { AudioSys.sfx('back'); this.app.go(this.back, { fast: true }); } });
    const bonusMsg = Progress.bonusUnlocked(s) ? 'The secret world is open!' : `Find all ${Progress.maxIngredients()} golden ingredients to open a secret world.`;
    Art.text(ctx, bonusMsg, W / 2 + 70 + 4, H - 22, 11, { align: 'left', color: '#ffffff', stroke: '#7a1f4f', strokeWidth: 3 });
    Art.text(ctx, Input.usingTouch ? 'Tap the sides to turn pages' : '◀ ▶ turn pages  •  Esc close', W / 2 - 70 - 4, H - 22, 11, { align: 'right', color: '#ffffff', stroke: '#7a1f4f', strokeWidth: 3 });
    ctx.restore();
  }
}
