'use strict';
// App: boot, main loop, resizing, screen transitions, saving and session flow.

const SAVE_KEY = 'kcl_saves_v1';
const OPT_KEY = 'kcl_options_v1';

const App = {
  canvas: null, ctx: null,
  S: 1, viewW: 768, viewH: VIEW_H, dpr: 1,
  screen: null, next: null,
  fade: 0, fadeDir: 0, fadeSpeed: 3,
  dt: 0, acc: 0, last: 0,
  saves: [null, null, null],
  slot: -1, save: null,
  session: null,
  options: { music: 0.7, sfx: 0.8, shake: true, touch: 'auto', assist: true, timer: false },

  boot() {
    finalizeLevels();
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    Input.init(this.canvas);
    this.loadSaves();
    this.loadOptions();
    const assetsReady = Art.loadAssets();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.resize();
    const unlock = () => AudioSys.resume();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.screen instanceof PlayScreen) this.pause();
    });
    const start = () => {
      this.screen = new TitleScreen(this);
      this.screen.enter();
      // Practice / testing shortcut: index.html?level=3-2 jumps straight into a level (nothing is saved)
      const q = new URLSearchParams(location.search).get('level');
      const qi = q ? LEVELS.findIndex(l => l.id === q) : -1;
      if (qi >= 0) {
        this.slot = -1;
        this.save = this.newSave();
        this.save.unlocked = LEVELS.length - 1;
        this.session = { lives: 5, score: 0, candies: 0, power: new URLSearchParams(location.search).get('power') || 'small' };
        this.startLevel(qi);
      }
      this.last = performance.now();
      requestAnimationFrame((t) => this.frame(t));
    };
    // Loading screen: show progress until the font and every image are ready,
    // so the game opens with its real art (never placeholders popping in).
    let loading = true;
    const t0 = performance.now();
    const drawLoading = () => {
      if (!loading) return;
      this.renderLoading((performance.now() - t0) / 1000);
      requestAnimationFrame(drawLoading);
    };
    requestAnimationFrame(drawLoading);
    const fontReady = document.fonts && document.fonts.load
      ? Promise.race([document.fonts.load(`700 20px ${FONT}`), new Promise(r => setTimeout(r, 2500))]).catch(() => {})
      : Promise.resolve();
    Promise.all([assetsReady, fontReady]).then(() => {
      // hold the full bar for a moment so it doesn't flash
      setTimeout(() => { loading = false; start(); }, 250);
    });
  },

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    const w = Math.floor(window.innerWidth * dpr), h = Math.floor(window.innerHeight * dpr);
    this.canvas.width = w; this.canvas.height = h;
    // tile size in device pixels is an integer so tiles never show seams
    let T = Math.max(8, Math.floor(h / VIEW_ROWS));
    // keep the visible width sensible on very wide or narrow screens
    if (w * TILE / T > 1150) T = Math.ceil(w * TILE / 1150);
    while (w / (T / TILE) < 600 && T > 8) T--;
    this.S = T / TILE;
    this.viewW = w / this.S;
    this.viewH = h / this.S;
    Tiles.reset(T);
    BG.reset();
    this.applyOptions();
  },

  renderLoading(t) {
    const ctx = this.ctx;
    const W = this.viewW, H = this.viewH;
    ctx.setTransform(this.S, 0, 0, this.S, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ff9cc8'); g.addColorStop(1, '#ff5fa2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const f = Art.total ? Art.done / Art.total : 0;
    const bw = Math.min(420, W - 80), bh = 22, bx = W / 2 - bw / 2, by = H / 2 + 10;
    ctx.font = `700 34px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(120,20,70,0.35)'; ctx.fillText("Kristie's Candy Land", W / 2, H / 2 - 44 + 3);
    ctx.fillStyle = '#ffffff'; ctx.fillText("Kristie's Candy Land", W / 2, H / 2 - 44);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    Art.rr(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
    ctx.save(); Art.rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, bw * f, bh);
    // candy-cane stripes sliding along the filled part
    ctx.fillStyle = '#ff7eb6';
    for (let x = bx - 40 + ((t * 40) % 20); x < bx + bw * f; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, by + bh); ctx.lineTo(x + 8, by + bh); ctx.lineTo(x + 18, by); ctx.lineTo(x + 10, by); ctx.fill();
    }
    ctx.restore();
    ctx.font = `600 15px ${FONT}`; ctx.fillStyle = '#ffffff';
    ctx.fillText('Baking... ' + Math.round(f * 100) + '%', W / 2, by + bh + 24);
  },

  pointerLogical() {
    return { x: Input.pointer.x * this.dpr / this.S, y: Input.pointer.y * this.dpr / this.S };
  },

  frame(now) {
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.1) dt = 0.1;
    this.dt = dt;
    Input.pollGamepad();
    if (Input.consume('mute')) {
      this.options.music = this.options.music > 0 ? 0 : 0.7;
      this.applyOptions(); this.saveOptions();
    }
    // fixed-step simulation
    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < 12) {
      this.update(STEP);
      Input.endStep();
      Input.pointer.clicked = false;
      this.acc -= STEP;
      steps++;
    }
    if (steps >= 12) this.acc = 0;
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  },

  update(dt) {
    if (this.fadeDir !== 0) {
      this.fade += this.fadeDir * dt * this.fadeSpeed;
      if (this.fadeDir > 0 && this.fade >= 1) {
        this.fade = 1;
        this.screen = this.next; this.next = null;
        if (this.screen.enter) this.screen.enter();
        this.fadeDir = -1;
      } else if (this.fadeDir < 0 && this.fade <= 0) { this.fade = 0; this.fadeDir = 0; }
      if (this.fadeDir > 0) return;
    }
    if (this.screen) this.screen.update(dt);
    const playing = this.screen instanceof PlayScreen && !this.screen.tutorial;
    if (playing !== Input.playing) {
      Input.playing = playing;
      document.body.classList.toggle('assist', playing && Input.assist && Input.usingTouch);
    }
  },

  render() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if (this.screen) this.screen.render(ctx);
    if (this.fade > 0) {
      // candy iris wipe
      const W = this.canvas.width, H = this.canvas.height;
      const maxR = Math.hypot(W, H) / 2;
      const r = maxR * (1 - U.easeInOut(Math.min(1, this.fade)));
      ctx.save();
      ctx.fillStyle = '#ff7eb6';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W / 2, H / 2, Math.max(0, r), 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * this.S;
      if (r > 1) { ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
  },

  // switch screens with a transition
  go(screen, opts) {
    if (opts && opts.fast) {
      this.screen = screen;
      if (screen.enter) screen.enter();
      return;
    }
    this.next = screen;
    this.fadeDir = 1;
    this.fade = Math.max(this.fade, 0.0001);
  },

  // ---------------- options
  loadOptions() {
    try { Object.assign(this.options, JSON.parse(localStorage.getItem(OPT_KEY) || '{}')); } catch (e) {}
  },
  saveOptions() {
    try { localStorage.setItem(OPT_KEY, JSON.stringify(this.options)); } catch (e) {}
  },
  applyOptions() {
    AudioSys.setVolumes(this.options.music, this.options.sfx);
    const t = this.options.touch;
    const show = t === 'on' || (t === 'auto' && Input.usingTouch);
    document.body.classList.toggle('touch', show);
    Input.assist = this.options.assist !== false;
    document.body.classList.toggle('assist', Input.playing && Input.assist && Input.usingTouch);
  },
  toggleFullscreen() {
    const d = document;
    if (!d.fullscreenElement) { (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen || (() => {})).call(d.documentElement); }
    else (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  },

  // ---------------- saves
  loadSaves() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (Array.isArray(raw)) this.saves = [raw[0] || null, raw[1] || null, raw[2] || null];
    } catch (e) {}
  },
  writeSaves() {
    if (this.slot >= 0 && this.save) this.saves[this.slot] = this.save;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.saves)); } catch (e) {}
  },
  deleteSlot(i) {
    this.saves[i] = null;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.saves)); } catch (e) {}
  },
  // mode: 'normal' (5 lives, game over = back to the start of the world)
  //       'hardcore' (6 lives for the whole run, no extra lives, game over = back to 1-1)
  newSave(mode) {
    const hard = mode === 'hardcore';
    return { mode: hard ? 'hardcore' : 'normal', run: 1, lives: hard ? 6 : 5, score: 0, candies: 0, power: 'small', unlocked: 0, cleared: {}, ingredients: {}, best: {}, storySeen: false, finished: false };
  },
  get hardcore() { return !!(this.save && this.save.mode === 'hardcore'); },

  startSlot(i, mode) {
    this.slot = i;
    const fresh = !this.saves[i];
    this.save = this.saves[i] || this.newSave(mode);
    this.saves[i] = this.save;
    this.session = { lives: this.save.lives, score: this.save.score, candies: this.save.candies, power: this.save.power };
    this.writeSaves();
    if (fresh || !this.save.storySeen) {
      this.save.storySeen = true;
      this.writeSaves();
      this.go(new CinematicScreen(this, INTRO_SHOTS, () => new MapScreen(this)));
    } else {
      this.go(new MapScreen(this));
    }
  },

  syncSession() {
    this.save.lives = this.session.lives;
    this.save.score = this.session.score;
    this.save.candies = this.session.candies;
    this.save.power = this.session.power;
    this.writeSaves();
  },

  // ---------------- level flow
  startLevel(index, checkpoint) {
    this.currentLevel = index;
    if (checkpoint === undefined) {
      this.levelAttempt = { index, checkpoint: null, ingredients: [false, false, false], scoreAtStart: this.session.score };
    }
    const begin = () => {
      const game = new Game(this, index, { checkpoint: this.levelAttempt.checkpoint, ingredients: this.levelAttempt.ingredients });
      const ps = new PlayScreen(this, game);
      this.go(ps, { fast: true });
      game.snapCamera();
    };
    // the first time Kristie reaches a world, play its short intro cinematic
    const w = LEVELS[index].world;
    const seen = this.save.worldsSeen || (this.save.worldsSeen = {});
    if (checkpoint === undefined && !seen[w] && this.slot >= 0) {
      seen[w] = true;
      if (this.slot >= 0) this.writeSaves();
      this.go(new CinematicScreen(this, WORLD_SHOTS[w - 1], () => new LevelIntroScreen(this, index, begin)));
      return;
    }
    this.go(new LevelIntroScreen(this, index, begin));
  },

  playerDied(game) {
    this.session.lives--;
    this.session.power = 'small';
    // remember progress inside this attempt
    this.levelAttempt.checkpoint = game.activeCheckpoint !== undefined ? game.activeCheckpoint : null;
    this.levelAttempt.ingredients = game.ingredients.slice();
    this.syncSession();
    if (this.session.lives <= 0) {
      const info = this.applyGameOver();
      this.go(new GameOverScreen(this, info));
    } else {
      this.startLevel(this.currentLevel, this.levelAttempt.checkpoint);
    }
  },

  // Out of lives: apply the penalty straight away (so closing the tab can't dodge it).
  applyGameOver() {
    const s = this.save;
    const L = LEVELS[this.currentLevel];
    const info = { hard: this.hardcore, to: this.currentLevel, lostWorld: false };
    if (this.hardcore) {
      // the whole run starts over from 1-1 (golden ingredients and best scores are kept)
      s.unlocked = 0; s.cleared = {}; s.run = (s.run || 1) + 1;
      info.to = 0;
      this.session.lives = 6;
    } else {
      // back to the first level of the world you were pushing through
      const frontier = LEVELS[Math.min(s.unlocked, LEVELS.length - 1)].world;
      if (L.world === frontier) {
        const start = LEVELS.findIndex(l => l.world === L.world);
        LEVELS.forEach((l, i) => { if (l.world === L.world && i > start) delete s.cleared[i]; });
        delete s.cleared[start];
        s.unlocked = start;
        info.to = start;
      }
      this.session.lives = 5;
    }
    this.session.score = 0;
    this.session.candies = 0;
    this.session.power = 'small';
    this.levelAttempt = null;
    this.gameOverTo = info.to;
    this.syncSession();
    return info;
  },

  continueAfterGameOver(toTitle) {
    if (toTitle) { const t = new TitleScreen(this); t.started = true; this.go(t); }
    else this.go(new MapScreen(this, this.gameOverTo !== undefined ? this.gameOverTo : this.currentLevel));
  },

  levelComplete(game) {
    const i = game.levelIndex;
    const p = game.player;
    this.session.power = p.power === 'cookie' ? 'power' : p.big ? 'big' : 'small';
    const s = this.save;
    s.cleared[i] = true;
    const prev = s.ingredients[i] || [false, false, false];
    s.ingredients[i] = prev.map((v, k) => v || game.ingredients[k]);
    const gained = this.session.score - this.levelAttempt.scoreAtStart;
    s.best[i] = Math.max(s.best[i] || 0, gained);
    s.bestTime = s.bestTime || {};
    if (game.clearTime && (!s.bestTime[i] || game.clearTime < s.bestTime[i])) s.bestTime[i] = Math.round(game.clearTime * 100) / 100;
    s.unlocked = Math.max(s.unlocked, Math.min(LEVELS.length - 1, i + 1));
    if (game.def.final) s.finished = true;
    this.syncSession();
    if (game.def.final) this.go(new EndingScreen(this));
    else this.go(new MapScreen(this, Math.min(LEVELS.length - 1, i + 1)));
  },

  pause() {
    if (!(this.screen instanceof PlayScreen)) return;
    const play = this.screen;
    AudioSys.sfx('pause');
    if (AudioSys.musicGain) AudioSys.musicGain.gain.value = this.options.music * 0.2;
    const resume = () => { this.applyOptions(); this.go(play, { fast: true }); };
    const menu = new OverlayMenu(this, play, 'Paused', [
      { label: 'Resume', action: resume },
      ...(this.hardcore ? [] : [{ label: 'Restart Level', action: () => { this.applyOptions(); this.levelAttempt.checkpoint = null; this.startLevel(this.currentLevel, null); } }]),
      { label: 'Options', action: () => this.go(new OptionsScreen(this, menu), { fast: true }) },
      { label: 'Quit to Map', action: () => { this.applyOptions(); this.session.power = 'small'; this.syncSession(); this.go(new MapScreen(this, this.currentLevel)); } },
    ], resume);
    this.go(menu, { fast: true });
  },

  openMapMenu(map) {
    const back = () => this.go(map, { fast: true });
    const menu = new OverlayMenu(this, map, 'Menu', [
      { label: 'Back to Map', action: back },
      { label: 'Cookbook', action: () => this.go(new CookbookScreen(this, map), { fast: true }) },
      { label: 'Watch Story', action: () => this.go(new CinematicScreen(this, INTRO_SHOTS, () => new MapScreen(this, map.sel))) },
      { label: 'How to Play', action: () => this.go(new HelpScreen(this, map), { fast: true }) },
      { label: 'Options', action: () => this.go(new OptionsScreen(this, menu), { fast: true }) },
      { label: 'Save & Quit', action: () => { this.syncSession(); const t = new TitleScreen(this); t.started = true; this.go(t); } },
    ], back);
    this.go(menu, { fast: true });
  },
};

// The in-level screen wraps a Game
class PlayScreen {
  constructor(app, game) {
    this.app = app; this.game = game;
    // first time in the first level: a short controls tutorial
    this.tutorial = game.levelIndex === 0 && app.save && !app.save.tutorialSeen ? { t: 0 } : null;
  }
  enter() {}
  update(dt) {
    if (this.tutorial) { this.updateTutorial(dt); return; }
    if (Input.pressed('pause') && this.game.state === 'play') { this.app.pause(); return; }
    this.game.update(dt, Input);
  }
  updateTutorial(dt) {
    const tu = this.tutorial;
    tu.t += dt;
    document.body.classList.add('tut');
    if (tu.t < 0.9) { Input.pointer.clicked = false; return; }   // so a held button doesn't skip it instantly
    if (Input.pressed('confirm') || Input.pressed('jump') || Input.pressed('pause') || Input.takeClick()) {
      AudioSys.sfx('confirm');
      this.tutorial = null;
      document.body.classList.remove('tut');
      this.app.save.tutorialSeen = true;
      if (this.app.slot >= 0) this.app.writeSaves();
    }
  }
  render(ctx) {
    const app = this.app;
    this.game.render(ctx, app.S, app.viewW, app.viewH);
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    HUD.render(ctx, this.game, app.viewW);
    if (this.tutorial) this.renderTutorial(ctx, app.viewW, app.viewH);
    ctx.restore();
  }
  renderTutorial(ctx, W, H) {
    const t = this.tutorial.t;
    const a = Math.min(1, t / 0.3);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(60,10,40,0.55)'; ctx.fillRect(0, 0, W, H);
    const dev = Input.usingTouch ? 'touch' : Input.lastDevice === 'gamepad' ? 'gamepad' : 'keyboard';
    const rows = {
      touch: [['◀  ▶', 'Move left and right'], ['A', 'Jump. Hold it to jump higher (and to swim)'], ['B', 'Hold to run. With the Magic Whisk, tap to throw cookies'], ['II', 'Pause']],
      keyboard: [['← →', 'Move left and right (or A / D)'], ['Space', 'Jump. Hold it to jump higher (also Z / W)'], ['Shift', 'Hold to run. With the Magic Whisk, tap to throw cookies (also X)'], ['Esc', 'Pause']],
      gamepad: [['D-pad', 'Move left and right'], ['A', 'Jump. Hold it to jump higher'], ['X', 'Hold to run. With the Magic Whisk, tap to throw cookies'], ['Start', 'Pause']],
    }[dev];
    const pw = Math.min(W - 30, 640), ph = 170 + rows.length * 46;
    const px = W / 2 - pw / 2, py = Math.max(8, H / 2 - ph / 2 - (Input.usingTouch ? 40 : 0));
    const k = U.easeOutBack(Math.min(1, t / 0.4));
    ctx.save(); ctx.translate(W / 2, py + ph / 2); ctx.scale(k, k); ctx.translate(-W / 2, -(py + ph / 2));
    Art.panel(ctx, px, py, pw, ph);
    Art.text(ctx, 'How to play', W / 2, py + 56, 26, { color: '#c2407e', shadow: false });
    rows.forEach(([key, what], i) => {
      const y = py + 100 + i * 46;
      const bw = Math.max(54, Art.textWidth(ctx, key, 16) + 22);
      ctx.fillStyle = key === 'A' ? '#ff4f9a' : key === 'B' || key === 'X' ? '#a259ff' : '#ff8fc3';
      Art.rr(ctx, px + 58, y - 16, bw, 32, 16); ctx.fill();
      Art.text(ctx, key, px + 58 + bw / 2, y, 16, { shadow: false });
      const lines = Art.wrap(ctx, what, pw - bw - 140, 15, 600);
      lines.slice(0, 2).forEach((l, j) => Art.text(ctx, l, px + 74 + bw, y + (j - (lines.length - 1) / 2) * 18, 15, { align: 'left', color: '#7a3e5b', shadow: false, weight: 600 }));
    });
    Art.text(ctx, 'Stomp the soured sweets to cure them, and bop sprinkle blocks from below!', W / 2, py + ph - 70, 13, { color: '#a0607e', shadow: false, weight: 600 });
    if (t > 0.9) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 6);
      ctx.globalAlpha = a * pulse;
      Art.text(ctx, dev === 'touch' ? 'Tap to start!' : dev === 'gamepad' ? 'Press A to start!' : 'Press Space to start!', W / 2, py + ph - 46, 17, { color: '#ff4f9a', shadow: false });
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// iPhone/iPad: block pinch-zoom, double-tap zoom, the long-press magnifier and context menus.
(function blockZoom() {
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) {
    document.addEventListener(ev, stop, { passive: false });
  }
  // Cancelling every touchstart/touchmove stops iOS from starting its long-press loupe, text
  // selection or zoom while a button is held. The game itself listens to pointer events,
  // which still fire, so buttons, menus and taps keep working.
  document.addEventListener('touchstart', stop, { passive: false });
  document.addEventListener('touchmove', stop, { passive: false });
  let lastEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastEnd < 350) stop(e);
    lastEnd = now;
  }, { passive: false });
})();

window.addEventListener('load', () => App.boot());
