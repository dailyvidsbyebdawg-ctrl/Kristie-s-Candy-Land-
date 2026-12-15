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
  options: { music: 0.7, sfx: 0.8, shake: true, touch: 'auto' },

  boot() {
    finalizeLevels();
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    Input.init(this.canvas);
    this.loadSaves();
    this.loadOptions();
    Art.loadAssets();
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
    // wait for the font so text is crisp from the first frame
    if (document.fonts && document.fonts.load) {
      Promise.race([document.fonts.load(`700 20px ${FONT}`), new Promise(r => setTimeout(r, 1500))]).then(start, start);
    } else start();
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
  newSave() {
    return { lives: 5, score: 0, candies: 0, power: 'small', unlocked: 0, cleared: {}, ingredients: {}, best: {}, storySeen: false, finished: false };
  },

  startSlot(i) {
    this.slot = i;
    const fresh = !this.saves[i];
    this.save = this.saves[i] || this.newSave();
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
      this.go(new GameOverScreen(this));
    } else {
      this.startLevel(this.currentLevel, this.levelAttempt.checkpoint);
    }
  },

  continueAfterGameOver(toTitle) {
    this.session.lives = 5;
    this.session.score = 0;
    this.session.candies = 0;
    this.session.power = 'small';
    this.syncSession();
    if (toTitle) { const t = new TitleScreen(this); t.started = true; this.go(t); }
    else this.go(new MapScreen(this, this.currentLevel));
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
      { label: 'Restart Level', action: () => { this.applyOptions(); this.levelAttempt.checkpoint = null; this.startLevel(this.currentLevel, null); } },
      { label: 'Options', action: () => this.go(new OptionsScreen(this, menu), { fast: true }) },
      { label: 'Quit to Map', action: () => { this.applyOptions(); this.session.power = 'small'; this.syncSession(); this.go(new MapScreen(this, this.currentLevel)); } },
    ], resume);
    this.go(menu, { fast: true });
  },

  openMapMenu(map) {
    const back = () => this.go(map, { fast: true });
    const menu = new OverlayMenu(this, map, 'Menu', [
      { label: 'Back to Map', action: back },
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
  constructor(app, game) { this.app = app; this.game = game; }
  enter() {}
  update(dt) {
    if (Input.pressed('pause') && this.game.state === 'play') { this.app.pause(); return; }
    this.game.update(dt, Input);
  }
  render(ctx) {
    const app = this.app;
    this.game.render(ctx, app.S, app.viewW, app.viewH);
    ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
    HUD.render(ctx, this.game, app.viewW);
    ctx.restore();
  }
}

window.addEventListener('load', () => App.boot());
