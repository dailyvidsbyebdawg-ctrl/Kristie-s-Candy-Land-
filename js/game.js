'use strict';
// Gameplay for one level: entities, interactions, camera and rendering.

class Game {
  constructor(app, levelIndex, opts) {
    opts = opts || {};
    this.app = app;
    this.session = app.session;
    this.levelIndex = levelIndex;
    this.def = LEVELS[levelIndex];
    this.level = new Level(this.def, levelIndex);
    this.enemies = [];
    this.items = [];
    this.cookies = [];
    this.platforms = [];
    this.particles = [];
    this.popups = [];
    this.cured = [];
    this.hazards = [];
    this.checkpoints = [];
    this.goal = null;
    this.boss = null;
    this.t = 0;
    this.runTime = 0;      // speedrun clock: time actually spent playing this attempt
    this.timeLeft = this.def.time || 400;
    this.state = 'play';
    this.stateT = 0;
    this.freezeT = 0;
    this.celebrate = false;
    this.shake = 0;
    this.flash = 0;
    this.ingredients = (opts.ingredients || [false, false, false]).slice();
    this.cam = { x: 0, y: 0, w: 768, h: VIEW_H };
    this.camLock = null;
    this.message = null;  // { text, t }

    // spawns
    for (const s of this.level.spawns) {
      const px = s.x * TILE, py = s.y * TILE;
      switch (s.ch) {
        case 'o': case 'O': this.items.push(new Item(this, 'candy', px + 4, py + 4)); break;
        case '1': case '2': case '3': {
          const n = +s.ch;
          if (!this.ingredients[n - 1]) {
            const it = new Item(this, 'ingredient', px + 2, py + 2); it.n = n; it.w = 28; it.h = 28;
            this.items.push(it);
          }
          break;
        }
        case 'K': this.checkpoints.push({ x: px, y: py + TILE, tx: s.x, on: false }); break;
        case 'G': this.goal = { x: px + 4, y: py - 2 * TILE, w: 24, h: 3 * TILE, kind: 'page' }; break;
        case 'X': {
          // every castle has its own machine; the final battle is the copter with extra attacks
          const type = this.def.bossType || ['copter', 'tank', 'blimp', 'walker', 'cannon', 'copter'][(this.def.world - 1) % 6];
          const o = { final: !!this.def.final, world: this.def.world, type };
          this.boss = type === 'copter' ? new Boss(this, s.x, s.y, o) : new MachineBoss(this, s.x, s.y, o);
          this.bossTile = s;
          break;
        }
        case '>': case '<': case 'v': case 'A': this.platforms.push(new MovingPlatform(this, s.ch, s.x, s.y)); break;
        default: {
          const e = makeEnemy(this, s.ch, s.x, s.y);
          if (e) this.enemies.push(e);
        }
      }
    }
    // hidden door to a secret room
    if (this.def.secret) {
      const x = this.def.secret.at;
      this.warp = { x: x * TILE, y: this.standRow(x) * TILE, w: TILE, h: TILE, kind: 'enter' };
    }
    if (this.boss) {
      // arena: from 16 tiles left of the boss to the right wall
      const bx = this.bossTile.x;
      this.arena = { l: (bx - 16) * TILE, r: (bx + 16) * TILE, tx: bx - 16 };
      this.boss.setArena(this.arena.l + TILE, this.arena.r - TILE, (this.level.h - 2) * TILE);
    }

    // player
    let sx = this.level.start.x, sy = this.level.start.y;
    const cp = opts.checkpoint;
    if (cp !== undefined && cp !== null && this.checkpoints[cp]) {
      const c = this.checkpoints[cp];
      sx = c.tx; sy = Math.floor(c.y / TILE) - 1;
      for (let i = 0; i <= cp; i++) this.checkpoints[i].on = true;
      this.activeCheckpoint = cp;
    }
    this.player = new Player(sx * TILE + 6, 0, this);
    const ps = this.session.power || 'small';
    if (ps !== 'small') this.player.setBig(true);
    if (ps === 'power') this.player.power = 'cookie';
    this.player.y = (sy + 1) * TILE - this.player.h;
    this.player.x = sx * TILE + (TILE - this.player.w) / 2;
    this.music = this.def.music || THEMES[this.def.theme].music;
    AudioSys.play(this.music);
  }

  // first open row above the ground in column x (skipping a ceiling)
  standRow(x) {
    const lv = this.level;
    let y = lv.grid[0][x] === '#' ? 2 : 0;
    while (y < lv.h && !lv.isSolid(x, y)) y++;
    return y - 1;
  }

  // ------------------------------------------------------------ secret rooms
  enterSecret() {
    const sec = this.def.secret;
    this.sfx('page');
    this.flash = 0.6;
    this.freezeT = 0.25;
    if (!this.room) {
      const roomDef = { segments: [SECRET_ROOMS[sec.room]], theme: this.def.theme, time: 999 };
      const level = new Level(roomDef, this.levelIndex);
      const items = [];
      for (const s of level.spawns) if (s.ch === 'o') items.push(new Item(this, 'candy', s.x * TILE + 4, s.y * TILE + 4));
      this.room = { level, items, start: level.start };
    }
    this.main = { level: this.level, items: this.items, enemies: this.enemies, platforms: this.platforms, warp: this.warp };
    this.level = this.room.level;
    this.items = this.room.items;
    this.enemies = []; this.platforms = []; this.cookies = []; this.cured = [];
    const ex = this.level.w - 3;
    this.warp = { x: ex * TILE, y: (this.level.h - 3) * TILE, w: TILE, h: TILE, kind: 'exit' };
    const p = this.player;
    p.x = this.room.start.x * TILE + (TILE - p.w) / 2; p.y = (this.room.start.y + 1) * TILE - p.h; p.vx = 0; p.vy = 0; p.platform = null;
    this.inRoom = true;
    this.message = { text: 'Secret room!', t: 1.5 };
    this.snapCamera();
  }
  exitSecret() {
    this.room.items = this.items;
    this.level = this.main.level; this.items = this.main.items; this.enemies = this.main.enemies;
    this.platforms = this.main.platforms; this.warp = this.main.warp;
    this.cookies = []; this.cured = [];
    this.inRoom = false;
    const p = this.player, bx = this.def.secret.back;
    p.x = bx * TILE + (TILE - p.w) / 2; p.y = (this.standRow(bx) + 1) * TILE - p.h; p.vx = 0; p.vy = 0; p.platform = null;
    this.sfx('page');
    this.flash = 0.6;
    this.freezeT = 0.25;
    this.snapCamera();
  }
  nearWarp() {
    const w = this.warp, p = this.player;
    return w && p.onGround && !p.dead && p.cx > w.x - 4 && p.cx < w.x + w.w + 4 && p.bottom > w.y && p.bottom <= w.y + w.h + 2;
  }

  // ------------------------------------------------------------ hooks used by entities
  sfx(n) { AudioSys.sfx(n); }

  addScore(points, x, y, silent) {
    this.session.score += points;
    if (!silent && x !== undefined) this.popups.push(new Popup(String(points), x, y));
  }
  particle(x, y, vx, vy, life, color, size, opts) {
    if (this.particles.length > 400) return;
    this.particles.push(new Particle(x, y, vx, vy, life, color, size, opts));
  }
  puff(x, y, color) {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.particle(x, y, Math.cos(a) * 90, Math.sin(a) * 90, 0.35, color || '#ffffff', 4, { grav: 0, shape: 'circle' });
    }
  }
  sprinkles(x, y, n) {
    const cols = ['#ff5fa2', '#ffe27a', '#7fe0ff', '#b6ff9a', '#c9a6ff', '#ffffff'];
    for (let i = 0; i < (n || 10); i++) {
      this.particle(x, y, (Math.random() - 0.5) * 300, -Math.random() * 320 - 60, 0.8, cols[i % cols.length], 4);
    }
  }

  getCandy(n) {
    n = n || 1;
    this.session.candies += n;
    this.addScore(50 * n, 0, 0, true);
    if (this.session.candies >= 100) {
      this.session.candies -= 100;
      this.oneUp();
    }
  }
  oneUp(x, y) {
    const px = x !== undefined ? x : this.player.cx, py = y !== undefined ? y : this.player.y;
    if (this.app.hardcore) {
      // hardcore: a fixed number of lives for the whole run, so extra lives become points
      this.addScore(5000, px, py);
      this.sfx('oneup');
      return;
    }
    this.session.lives = Math.min(99, this.session.lives + 1);
    this.sfx('oneup');
    this.popups.push(new Popup('1UP', px, py, '#b6ff9a'));
  }

  bumpBlock(tx, ty, who) {
    const level = this.level;
    const ch = level.get(tx, ty);
    const big = who && (who.big || who.forceBreak);
    const px = tx * TILE, py = ty * TILE;
    const bump = () => level.bumps.push({ x: tx, y: ty, t: 0 });
    let used = false;
    switch (ch) {
      case '?': {
        const it = new Item(this, 'popcandy', px + 4, py - 24); it.vy = -520;
        this.items.push(it);
        this.getCandy(1); this.sfx('candy');
        used = true;
        break;
      }
      case '$': {
        const n = (level.multi.get(tx + ',' + ty) || 0) + 1;
        level.multi.set(tx + ',' + ty, n);
        const it = new Item(this, 'popcandy', px + 4, py - 24); it.vy = -520;
        this.items.push(it);
        this.getCandy(1); this.sfx('candy');
        bump();
        if (n >= 8) level.set(tx, ty, 'E');
        break;
      }
      case 'M': case 'L': case 'U': {
        let kind = 'cherry';
        if (ch === 'M') kind = this.player.big ? 'whisk' : 'cupcake';
        if (ch === 'L') kind = 'lollipop';
        const it = new Item(this, kind, px + 4, py + 4);
        it.emerging = 0.55; it.emergeFromY = py + 4;
        this.items.push(it);
        this.sfx('sprout');
        used = true;
        break;
      }
      case 'B':
        if (big) {
          level.set(tx, ty, '.');
          this.sfx('break');
          this.addScore(50, 0, 0, true);
          for (let i = 0; i < 4; i++) {
            this.particle(px + 8 + (i % 2) * 16, py + 8 + (i >> 1) * 16, (i % 2 ? 1 : -1) * (80 + Math.random() * 60), -380 + (i >> 1) * 140, 1.2, THEMES[level.themeKey].brick, 10, { grav: 1600 });
          }
        } else { bump(); this.sfx('bump'); }
        break;
      default:
        this.sfx('bump');
    }
    if (used) { level.set(tx, ty, 'E'); bump(); }
    // things standing on the bumped block get knocked
    const zone = { x: px, y: py - 6, w: TILE, h: 6 };
    for (const e of this.enemies) {
      if (e.active && !e.dead && U.overlap(zone, e)) { e.kill({ dir: e.cx < px + 16 ? -1 : 1 }); this.addScore(100, e.cx, e.y); }
    }
    for (const it of this.items) {
      if (it.kind === 'candy' && U.overlap(zone, it)) { it.remove = true; this.getCandy(1); this.sfx('candy'); }
    }
  }

  knockBlock(x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    const ch = this.level.get(tx, ty);
    if ('?$MLB'.includes(ch)) this.bumpBlock(tx, ty, { big: true });
  }

  springBounce(tx, ty) {
    this.level.springs.set(tx + ',' + ty, 0.15);
    this.sfx('spring');
  }
  landed() {}

  throwCookie(p) {
    if (this.cookies.length >= 2) return false;
    this.cookies.push(new Cookie(this, p.cx - 7 + p.facing * 10, p.y + (p.big ? 18 : 8), p.facing));
    this.sfx('throw');
    return true;
  }

  hurtPlayer() {
    const p = this.player;
    if (p.dead || p.starT > 0 || p.hurtT > 0 || this.state !== 'play') return;
    if (p.power === 'cookie') {
      p.power = 'none'; p.hurtT = 2; this.sfx('powerdown'); this.freezeT = 0.4;
    } else if (p.big) {
      p.setBig(false); p.hurtT = 2; this.sfx('powerdown'); this.freezeT = 0.4;
    } else {
      this.killPlayer('hit');
    }
  }

  killPlayer() {
    const p = this.player;
    if (p.dead || this.state !== 'play') return;
    p.dead = true; p.deadT = 0; p.vy = -620; p.vx = 0;
    p.power = 'none';
    this.state = 'dying'; this.stateT = 0;
    AudioSys.stopMusic();
    this.sfx('die');
  }

  spawnGruel(x, y) {
    const e = makeEnemy(this, 'r', 0, 0);
    e.x = x; e.y = y; e.active = true; e.dir = this.player.cx < x ? -1 : 1;
    this.enemies.push(e);
    this.puff(x + 13, y + 13, '#9aa092');
  }
  bossShot(x, y, targetX) {
    const g = new Gumball(this, x - 9, y, targetX < x ? -1 : 1);
    g.vy = 0;
    // lobbed gruel ball
    g.kind = 'gumball';
    g.lob = true; g.vy = -200; g.vx = (targetX - x) * 0.9;
    g.think = function (dt) {
      this.vy += 900 * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      const lv = this.game.level;
      if (lv.isSolid(Math.floor((this.x + 9) / TILE), Math.floor((this.y + 18) / TILE))) { this.remove = true; this.game.puff(this.x + 9, this.y + 9, '#9aa092'); }
      if (this.y > lv.pxH) this.remove = true;
    };
    this.enemies.push(g);
    this.sfx('shoot');
  }
  // ---- boss attack helpers
  // a lobbed projectile (fudge blob or gumball) that can bounce a few times before popping
  bossLob(x, y, targetX, kind, bounces) {
    const e = new Gumball(this, x - 9, y, targetX < x ? -1 : 1);
    e.kind = kind === 'fudge' ? 'fudgeshot' : 'gumball';
    e.bounces = bounces || 0;
    e.vy = -520; e.vx = (targetX - x) / 1.1;
    e.stompable = kind !== 'fudge';
    e.think = function (dt) {
      this.vy += 1000 * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      const lv = this.game.level;
      const hitFloor = lv.isSolid(Math.floor((this.x + 9) / TILE), Math.floor((this.y + 18) / TILE));
      if (hitFloor && this.vy > 0) {
        if (this.bounces > 0) { this.bounces--; this.vy = -380; this.y = Math.floor((this.y + 18) / TILE) * TILE - 18; }
        else { this.remove = true; this.game.puff(this.x + 9, this.y + 9, this.kind === 'fudgeshot' ? '#7a3a1a' : '#ff9ad5'); }
      }
      if (lv.isSolid(Math.floor((this.vx > 0 ? this.x + 18 : this.x) / TILE), Math.floor((this.y + 9) / TILE))) this.vx = -this.vx;
      if (this.y > lv.pxH) this.remove = true;
    };
    this.enemies.push(e);
    this.sfx('shoot');
  }
  spawnBat(x, y) {
    const e = makeEnemy(this, 'b', 0, 0);
    e.x = x - e.w / 2; e.y = y; e.baseX = e.x; e.baseY = y + 30; e.range = 220; e.active = true;
    this.enemies.push(e);
    this.puff(x, y, '#ffffff');
  }
  icicleRain(x) {
    const e = makeEnemy(this, 'I', 0, 0);
    e.x = x; e.y = 2 * TILE; e.state = 'fall'; e.active = true;
    this.enemies.push(e);
  }
  shockwave(x, groundY) {
    this.hazards.push({ kind: 'shock', x, y: groundY, t: 0, r: 0 });
  }
  gruelWave(dir, fromX) {
    this.hazards.push({ kind: 'wave', x: fromX, y: (this.level.h - 2) * TILE, dir, t: 0 });
    this.sfx('swoop');
  }
  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) {
      h.t += dt;
      if (h.kind === 'shock') {
        // a ring of force along the ground: jump over it
        h.r = h.t * 420;
        const hitX = Math.abs(p.cx - h.x) > h.r - 24 && Math.abs(p.cx - h.x) < h.r + 8;
        if (hitX && p.onGround && !p.dead) this.hurtPlayer();
        if (h.t > 1.2) h.done = true;
      } else if (h.kind === 'wave') {
        h.x += h.dir * 300 * dt;
        const box = { x: h.x - 18, y: h.y - 34, w: 36, h: 34 };
        if (U.overlap(p, box) && !p.dead) this.hurtPlayer();
        if (h.x < this.cam.x - 100 || h.x > this.cam.x + this.cam.w + 100 || h.t > 6) h.done = true;
      }
    }
    this.hazards = this.hazards.filter(h => !h.done);
  }

  bossFalling() {
    this.shake = 0.6;
    for (const e of this.enemies) if (!e.dead && e.kind === 'gruel') e.kill();
  }
  bossFled() {
    // the escaping Baron drops a recipe page in the middle of the arena
    const cx = (this.arena.l + this.arena.r) / 2;
    this.goal = { x: cx - 12, y: (this.level.h - 6) * TILE, w: 24, h: 4 * TILE, kind: 'page', drop: 0 };
    this.sfx('page');
    this.message = { text: 'The Baron dropped a recipe page!', t: 3 };
  }
  bossDefeated() {
    const cx = (this.arena.l + this.arena.r) / 2;
    this.goal = { x: cx - 16, y: (this.level.h - 6) * TILE, w: 32, h: 4 * TILE, kind: 'cookbook', drop: 0 };
    this.sfx('page');
    this.message = { text: 'The Secret Candy Cookbook!', t: 3 };
  }

  // ------------------------------------------------------------ update
  update(dt, input) {
    this.t += dt;
    this.stateT += dt;
    if (this.message) { this.message.t -= dt; if (this.message.t <= 0) this.message = null; }
    if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.freezeT > 0) { this.freezeT -= dt; return; }

    if (this.state === 'dying') {
      this.player.update(dt, input);
      if (this.stateT > 2.8) this.app.playerDied(this);
      return;
    }
    if (this.state === 'clear') {
      this.updateClear(dt);
      for (const p of this.particles) p.update(dt);
      this.particles = this.particles.filter(p => !p.remove);
      for (const p of this.popups) p.update(dt);
      this.popups = this.popups.filter(p => !p.remove);
      this.player.update(dt, input);
      return;
    }

    this.runTime += dt;
    const lv = this.level;
    lv.update(dt);
    for (const p of this.platforms) p.setTime(this.t);

    // timer
    if (!this.bossActive || this.boss.state !== 'gone') {
      const before = Math.ceil(this.timeLeft);
      this.timeLeft -= dt;
      if (before > 100 && Math.ceil(this.timeLeft) <= 100) { this.message = { text: 'Hurry up!', t: 2 }; this.sfx('pause'); }
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.killPlayer('time'); }
    }

    const p = this.player;
    const wasStar = p.starT > 0;
    p.update(dt, input);
    if (wasStar && p.starT <= 0 && this.state === 'play') AudioSys.play(this.bossActive ? 'boss' : this.music);

    this.updateCamera(dt);

    // activate enemies near the view
    const actR = this.cam.x + this.cam.w + 64, actL = this.cam.x - 64;
    for (const e of this.enemies) {
      if (!e.active && e.x < actR && e.x + e.w > actL - 200) e.active = true;
      if (!e.active) continue;
      // freeze enemies far away
      if (e.x > this.cam.x + this.cam.w + 400 || e.x + e.w < this.cam.x - 600) continue;
      e.update(dt);
    }
    // walkers turn around when bumping into each other
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (!a.active || a.dead || !a.onGround || a.kind === 'taffybat') continue;
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j];
        if (!b.active || b.dead || !b.onGround || b.kind === 'taffybat') continue;
        if ((a.state === 'roll') || (b.state === 'roll')) continue;
        if (U.overlap(a, b)) {
          if (a.cx < b.cx) { a.dir = -1; b.dir = 1; } else { a.dir = 1; b.dir = -1; }
        }
      }
    }
    // Defeated sweets are cured by Kristie and skip away happy (gruel and icicles just vanish)
    for (const e of this.enemies) {
      if (e.dead && !e.cureDone) {
        e.cureDone = true;
        if (e.kind !== 'gruel' && e.kind !== 'icicle' && e.kind !== 'fudgeshot') {
          this.cured.push(new Cured(e.kind, e.cx, Math.min(e.y + e.h, this.level.pxH - 8), e.cx < this.player.cx ? -1 : 1, e.variant));
          this.sprinkles(e.cx, e.y + e.h / 2, 10);
          this.particle(e.cx, e.y, 0, -60, 0.9, '#ff5fa2', 10, { grav: 0, shape: 'heart' });
          e.remove = true;
        }
      }
    }
    this.enemies = this.enemies.filter(e => !e.remove);
    for (const c of this.cured) c.update(dt);
    this.cured = this.cured.filter(c => !c.remove);

    // gumball cannons
    for (const c of lv.cannons) {
      const cx = c.x * TILE + 16;
      if (cx < this.cam.x - 32 || cx > this.cam.x + this.cam.w + 32) continue;
      c.t -= dt;
      if (c.t <= 0) {
        c.t = 3.2;
        if (Math.abs(p.cx - cx) > 56 && !p.dead) {
          const dir = p.cx < cx ? -1 : 1;
          const side = lv.isSolid(c.x + dir, c.y);
          if (!side) {
            this.enemies.push(new Gumball(this, cx - 9 + dir * 20, c.y * TILE + 7, dir));
            this.sfx('shoot');
            this.puff(cx + dir * 18, c.y * TILE + 16, '#ffffff');
          }
        }
      }
    }

    for (const it of this.items) it.update(dt);
    for (const c of this.cookies) c.update(dt);
    this.cookies = this.cookies.filter(c => !c.remove);
    for (const pa of this.particles) pa.update(dt);
    this.particles = this.particles.filter(x => !x.remove);
    for (const pp of this.popups) pp.update(dt);
    this.popups = this.popups.filter(x => !x.remove);

    if (p.starT > 0 && Math.random() < 0.5) {
      this.particle(p.x + Math.random() * p.w, p.y + Math.random() * p.h, 0, -40, 0.4, `hsl(${Math.random() * 360},90%,70%)`, 3, { grav: 0 });
    }

    this.interact();
    // secret doors: press Down (or B on touch) while standing on one
    if (this.warp) {
      if (Math.random() < dt * 6) this.particle(this.warp.x + 4 + Math.random() * 24, this.warp.y + 30, 0, -40 - Math.random() * 30, 0.8, ['#fff6b0', '#ffffff', '#ff9cc8'][Math.floor(Math.random() * 3)], 3, { grav: 0, shape: 'circle' });
      if (this.nearWarp() && Math.abs(p.vx) < 80 && (input.pressed('down') || (Input.usingTouch && input.pressed('run')))) {
        if (this.warp.kind === 'enter') this.enterSecret(); else this.exitSecret();
        return;
      }
    }
    this.updateBoss(dt);
    this.items = this.items.filter(i => !i.remove);
  }

  interact() {
    const p = this.player;
    if (p.dead) return;
    // enemies
    for (const e of this.enemies) {
      if (!e.active || e.dead || !U.overlap(p, e)) continue;
      if (p.starT > 0 && !e.starProof) {
        e.kill({ dir: p.facing });
        this.addScore(200, e.cx, e.y);
        this.sfx('kick');
        continue;
      }
      const fromAbove = p.vy > 0 && (p.prevY + p.h) <= e.y + Math.max(10, e.h * 0.55);
      if (fromAbove && e.stompable) {
        const bounce = e.onStomp(p);
        if (bounce) {
          p.vy = -(Input.held('jump') ? PHYS.stompBounceHeld : PHYS.stompBounce);
          p.jumping = Input.held('jump');
          p.y = e.y - p.h;
          p.stompChain++;
          const pts = [100, 200, 400, 800, 1000, 2000, 4000, 8000][Math.min(7, p.stompChain - 1)];
          if (p.stompChain >= 9) this.oneUp(e.cx, e.y); else this.addScore(pts, e.cx, e.y);
          this.sfx('stomp');
          this.sprinkles(e.cx, e.y + e.h / 2, 6);
        }
      } else {
        e.onTouch(p);
      }
    }
    // items
    for (const it of this.items) {
      if (it.remove || it.emerging > 0 || it.kind === 'popcandy' || !U.overlap(p, it)) continue;
      it.remove = true;
      switch (it.kind) {
        case 'candy': this.getCandy(1); this.sfx('candy'); break;
        case 'cupcake':
          if (!p.big) { p.setBig(true); this.freezeT = 0.5; this.flash = 0.5; }
          this.sfx('powerup'); this.addScore(1000, it.cx, it.y); break;
        case 'whisk':
          if (!p.big) p.setBig(true);
          p.power = 'cookie'; this.freezeT = 0.5; this.flash = 0.5;
          this.sfx('powerup'); this.addScore(1000, it.cx, it.y); break;
        case 'lollipop':
          p.starT = 10; AudioSys.play('star'); this.addScore(1000, it.cx, it.y); break;
        case 'cherry': this.oneUp(it.cx, it.y); break;
        case 'ingredient':
          this.ingredients[it.n - 1] = true;
          this.sfx('ingredient');
          this.addScore(2000, it.cx, it.y);
          this.sprinkles(it.cx, it.y + 12, 16);
          this.message = { text: ['Golden Egg', 'Golden Butter', 'Golden Sugar'][it.n - 1] + ' found!', t: 2 };
          break;
      }
    }
    if (this.inRoom) return;   // no checkpoints or goal inside a secret room
    // checkpoints
    this.checkpoints.forEach((c, i) => {
      if (!c.on && p.cx > c.x && p.cx < c.x + TILE * 2 && p.y < c.y && p.bottom > c.y - TILE * 3) {
        c.on = true;
        this.activeCheckpoint = i;
        this.sfx('checkpoint');
        this.sprinkles(c.x + 16, c.y - 40, 12);
        this.message = { text: 'Checkpoint!', t: 1.5 };
      }
    });
    // goal
    if (this.goal && this.goal.drop === undefined && U.overlap(p, this.goal)) this.levelClear();
    if (this.goal && this.goal.drop !== undefined) {
      // dropped page floats down to the floor
      const floorY = (this.level.h - 2) * TILE - this.goal.h;
      this.goal.y = Math.min(floorY, this.goal.y + 60 * STEP);
      if (U.overlap(p, this.goal)) this.levelClear();
    }
  }

  updateBoss(dt) {
    if (!this.boss) return;
    const b = this.boss;
    const p = this.player;
    if (b.state === 'wait' && p.x > this.arena.l + 3 * TILE) {
      // close the arena
      for (let y = 2; y < this.level.h - 2; y++) this.level.set(this.arena.tx, y, 'H');
      this.camLock = { l: this.arena.l, r: this.arena.r };
      b.active = true;
      b.setState('intro');
      b.say(this.def.final ? 'You\'ll never get the cookbook back, baker!' : b.introLine || 'So, the little baker wants her recipes back? Ha!', 3);
      this.bossActive = true;
      AudioSys.play('boss');
    }
    this.updateHazards(dt);
    if (b.state !== 'wait' && b.state !== 'gone') {
      b.update(dt);
      if (!p.dead) b.touchPlayer(p);
    }
  }

  levelClear() {
    if (this.state !== 'play') return;
    this.state = 'clear'; this.stateT = 0;
    this.celebrate = true;
    this.player.frozen = true;
    this.player.starT = 0;
    this.tally = { time: Math.ceil(this.timeLeft), done: false };
    const best = this.app.save && this.app.save.bestTime && this.app.save.bestTime[this.levelIndex];
    this.clearTime = this.runTime;
    this.newBest = !best || this.runTime < best;
    AudioSys.play('clear', true);
    this.sfx('page');
    this.sprinkles(this.player.cx, this.player.y, 30);
    this.goalTaken = true;
  }

  updateClear(dt) {
    if (this.stateT > 1.6 && this.tally.time > 0) {
      const n = Math.min(this.tally.time, 5);
      this.tally.time -= n;
      this.session.score += n * 10;
      if (Math.floor(this.stateT * 30) % 2 === 0) this.sfx('tally');
    }
    if (this.stateT > 1.6 && this.tally.time <= 0 && !this.tally.done) { this.tally.done = true; this.tally.doneT = this.stateT; }
    if (this.tally.done && this.stateT - this.tally.doneT > 2.2) {
      this.app.levelComplete(this);
    }
    if (Math.random() < 0.15) this.sprinkles(this.cam.x + Math.random() * this.cam.w, this.cam.y + 20, 3);
  }

  updateCamera(dt) {
    const p = this.player;
    const cam = this.cam;
    const lead = p.facing * 40 + p.vx * 0.15;
    let tx = p.cx - cam.w * 0.42 + lead;
    let lo = 0, hi = this.level.pxW - cam.w;
    if (this.camLock) {
      lo = this.camLock.l; hi = this.camLock.r - cam.w;
      if (hi < lo) { const mid = (this.camLock.l + this.camLock.r) / 2 - cam.w / 2; lo = hi = mid; }
    }
    tx = U.clamp(tx, lo, Math.max(lo, hi));
    cam.x += (tx - cam.x) * Math.min(1, dt * 7);
    cam.x = U.clamp(cam.x, lo, Math.max(lo, hi));
    if (this.level.pxH <= cam.h) cam.y = this.level.pxH - cam.h;
    else {
      const ty = U.clamp(p.y - cam.h * 0.45, 0, this.level.pxH - cam.h);
      cam.y += (ty - cam.y) * Math.min(1, dt * 5);
    }
  }

  snapCamera() {
    const p = this.player;
    this.cam.x = U.clamp(p.cx - this.cam.w * 0.42, 0, Math.max(0, this.level.pxW - this.cam.w));
    this.cam.y = this.level.pxH <= this.cam.h ? this.level.pxH - this.cam.h : U.clamp(p.y - this.cam.h * 0.45, 0, this.level.pxH - this.cam.h);
  }

  // ------------------------------------------------------------ render
  render(ctx, S, viewW, viewH) {
    const cam = this.cam;
    cam.w = viewW; cam.h = viewH;
    let sx = 0, sy = 0;
    if (this.shake > 0 && this.app.options.shake) { sx = (Math.random() - 0.5) * 8; sy = (Math.random() - 0.5) * 8; }
    const camX = Math.round((cam.x + sx) * S) / S, camY = Math.round((cam.y + sy) * S) / S;
    const rc = { x: camX, y: camY, w: cam.w, h: cam.h };

    BG.render(ctx, this.level.themeKey, camX, camY, viewW, viewH, S, this.t);
    Tiles.render(ctx, this.level, rc, S, this.t);

    ctx.save();
    ctx.setTransform(S, 0, 0, S, Math.round(-camX * S), Math.round(-camY * S));
    this.drawWorld(ctx);
    ctx.restore();

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.6})`;
      ctx.fillRect(0, 0, viewW * S, viewH * S);
    }
  }

  drawWorld(ctx) {
    const t = this.t;
    // checkpoints
    for (const c of (this.inRoom ? [] : this.checkpoints)) {
      Art.sprite(ctx, c.on ? 'checkpoint_on' : 'checkpoint_off', 0, c.x + 16, c.y, 40, 52, false, PH.checkpoint, { on: c.on, t });
    }
    // goal
    if (this.goal && !this.goalTaken && !this.inRoom) {
      const g = this.goal;
      if (g.kind === 'cookbook') Art.sprite(ctx, 'cookbook', 0, g.x + g.w / 2, g.y + 40 + Math.sin(t * 3) * 4, 34, 40, false, PH.cookbook, { t });
      else {
        // cake stand pedestal under a floating page
        if (g.drop === undefined && Art.placeholders) {
          ctx.fillStyle = '#ffffff';
          Art.rr(ctx, g.x - 14, g.y + g.h - 10, g.w + 28, 8, 4); ctx.fill();
          ctx.fillStyle = '#ffd6ea'; ctx.fillRect(g.x + g.w / 2 - 4, g.y + g.h - 4, 8, 4);
        }
        Art.sprite(ctx, 'recipe_page', 0, g.x + g.w / 2, g.y + 52 + Math.sin(t * 3) * 5, 28, 36, false, PH.recipePage, { t });
      }
    }
    // platforms
    for (const p of this.platforms) Art.sprite(ctx, 'platform', 0, p.x + p.w / 2, p.y + p.h, p.w, p.h, false, PH.platform);
    // items
    for (const it of this.items) this.drawItem(ctx, it);
    // enemies
    for (const e of this.enemies) if (e.active) this.drawEnemy(ctx, e);
    // boss
    if (this.boss && this.boss.state !== 'wait' && this.boss.state !== 'gone') this.drawBoss(ctx, this.boss);
    // secret door (art if provided) and its prompt
    if (this.warp) {
      const w = this.warp;
      Art.sprite(ctx, this.warp.kind === 'enter' ? 'secret_door' : 'secret_exit', 0, w.x + 16, w.y + w.h, 32, 32, false, null);
      if (this.nearWarp()) Art.text(ctx, Input.usingTouch ? 'B: enter' : '▼ enter', w.x + 16, w.y - 34 + Math.sin(t * 5) * 3, 12, { stroke: '#c2407e', strokeWidth: 3 });
    }
    // boss hazards: shockwave rings and the gruel wave
    for (const h of this.hazards) {
      if (h.kind === 'shock') {
        ctx.globalAlpha = Math.max(0, 1 - h.t / 1.2);
        ctx.strokeStyle = '#c8ecff'; ctx.lineWidth = 6;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(h.x + s * h.r, h.y - 8, 10, 16, 0, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (h.kind === 'wave') {
        const gr = ctx.createLinearGradient(0, h.y - 36, 0, h.y);
        gr.addColorStop(0, '#c8d0b0'); gr.addColorStop(1, '#6f7560');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(h.x - 22, h.y);
        ctx.quadraticCurveTo(h.x - 10, h.y - 44, h.x + h.dir * 18, h.y - 30); ctx.lineTo(h.x + h.dir * 22, h.y); ctx.closePath(); ctx.fill();
      }
    }
    // cured sweets skipping away
    for (const c of this.cured) {
      ctx.globalAlpha = Math.min(1, (1.8 - c.t) * 2.5);
      drawSweet(ctx, c.kind, c.x, c.y, Math.floor(c.t * 8) % 2, { happy: true, flip: c.vx > 0, variant: c.variant });
      ctx.globalAlpha = 1;
    }
    // player
    this.drawPlayer(ctx, this.player);
    // cookies
    for (const c of this.cookies) Art.sprite(ctx, 'cookie', 0, c.x + 7, c.y + 14, 14, 14, false, PH.cookie, { t: c.t });
    // particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, p.life / p.max * 2);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') Art.circle(ctx, p.x, p.y, p.size * (p.life / p.max), p.color);
      else if (p.shape === 'heart') Art.text(ctx, '♥', p.x, p.y, p.size * 1.6, { color: p.color, shadow: false, stroke: '#ffffff', strokeWidth: 3 });
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    for (const p of this.popups) {
      ctx.globalAlpha = Math.min(1, (0.9 - p.t) * 3);
      Art.text(ctx, p.text, p.x, p.y, 14, { color: p.color, stroke: '#c2407e', strokeWidth: 3, shadow: false });
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(ctx, p) {
    if (p.hurtT > 0 && Math.floor(p.hurtT * 20) % 2 === 0) return;
    const pose = p.pose();
    const form = p.power === 'cookie' ? 'power' : p.big ? 'big' : 'small';
    let key = `kristie_${form}_${pose === 'dead' && form !== 'small' ? 'fall' : pose}`;
    // a separate walk cycle is used below running speed when its frames exist
    if (pose === 'run' && Math.abs(p.vx) < 235 && Art.frameCount(`kristie_${form}_walk`) > 0) key = `kristie_${form}_walk`;
    const frames = Math.max(1, Art.frameCount(key));
    let frame = 0;
    if (pose === 'run') frame = Math.floor(p.runPhase) % frames;
    else if (pose === 'idle') frame = Math.floor(this.t * 2) % 2;
    else if (pose === 'swim') frame = p.swimStroke > 0 ? 1 : 0;
    const w = p.big ? 40 : 32, h = p.big ? 66 : 42;
    const flip = p.facing < 0;
    Art.sprite(ctx, key, frame % frames, p.cx, p.bottom + 1, w, h, flip, PH.kristie, {
      pose, big: p.big, power: p.power === 'cookie', phase: p.runPhase / 8, t: this.t, rainbow: p.starT > 0,
    });
  }

  drawEnemy(ctx, e) {
    const t = this.t;
    const flip = e.dir > 0;
    const frame2 = Math.floor(t * 6) % 2;
    if (e.flipped) {
      ctx.save(); ctx.translate(e.cx, e.y + e.h / 2); ctx.scale(1, -1); ctx.translate(-e.cx, -(e.y + e.h / 2));
    }
    switch (e.kind) {
      case 'sourball': case 'gruel': {
        const sq = e.squashT > 0;
        Art.sprite(ctx, `${e.kind}_${sq ? 'squash' : 'walk'}`, frame2, e.cx, e.y + e.h + 1, 32, 32, flip, PH.sourball, { squash: sq, gruel: e.kind === 'gruel' });
        break;
      }
      case 'donut': {
        const sq = e.squashT > 0;
        if (!sq && Art.img('donut_roll', 0)) {
          // final art rolls: rotate the image around its centre
          ctx.save(); ctx.translate(e.cx, e.y + e.h / 2); ctx.rotate(e.spin);
          Art.sprite(ctx, 'donut_roll', 0, 0, 16, 32, 32, false, null);
          ctx.restore();
        } else Art.sprite(ctx, sq ? 'donut_squash' : 'donut_roll', 0, e.cx, e.y + e.h + 1, 32, 32, false, PH.donut, { squash: sq, spin: e.spin });
        break;
      }
      case 'jellybean': {
        const sq = e.squashT > 0;
        const hop = !e.onGround;
        Art.sprite(ctx, sq ? 'jellybean_squash' : hop ? 'jellybean_hop' : 'jellybean_idle', 0, e.cx, e.y + e.h + 1, 26, 32, flip, PH.jellybean, { squash: sq, hop, variant: e.variant });
        break;
      }
      case 'jawbreaker': {
        const ball = e.state !== 'walk';
        let shake = 0;
        if (e.state === 'ball' && e.ballT > 6) shake = Math.sin(t * 50) * 1.5;
        Art.sprite(ctx, ball ? 'jawbreaker_ball' : 'jawbreaker_walk', frame2, e.cx + shake, e.y + e.h + 1, 32, 32, flip, PH.jawbreaker, { ball, roll: e.roll });
        break;
      }
      case 'taffybat':
        Art.sprite(ctx, 'taffybat_fly', Math.floor(t * 8) % 2, e.cx, e.y + e.h + 4, 40, 28, flip, PH.taffybat, {});
        break;
      case 'urchin':
        Art.sprite(ctx, 'urchin_walk', frame2, e.cx, e.y + e.h + 1, 36, 34, flip, PH.urchin, {});
        break;
      case 'fudgeblob': {
        const falling = e.jumping && e.vy > 0;
        if (e.jumping || e.y < e.baseY - 1) Art.sprite(ctx, 'fudgeblob', falling ? 1 : 0, e.cx, e.y + e.h, 28, 30, false, PH.fudgeblob, { falling });
        break;
      }
      case 'gumball':
        Art.sprite(ctx, 'gumball', 0, e.cx, e.y + e.h, 22, 22, e.dir > 0, PH.gumball, { color: e.color, dir: e.dir });
        break;
      case 'fudgeshot':
        Art.sprite(ctx, 'fudgeblob', e.vy > 0 ? 1 : 0, e.cx, e.y + e.h + 4, 24, 26, false, PH.fudgeblob, { falling: e.vy > 0 });
        break;
      case 'gummyfish':
        Art.sprite(ctx, 'gummyfish_swim', frame2, e.cx, e.y + e.h + 2, 36, 22, flip, PH.gummyfish, {});
        break;
      case 'icicle': {
        const jx = e.state === 'shake' ? Math.sin(t * 60) * 1.5 : 0;
        Art.sprite(ctx, 'icicle', 0, e.cx + jx, e.y + e.h, 20, 32, false, PH.icicle, {});
        break;
      }
    }
    if (e.flipped) ctx.restore();
  }

  drawItem(ctx, it) {
    const t = this.t + it.x * 0.01;
    const bx = it.cx, by = it.y + it.h;
    if (it.emerging > 0) {
      // clip so the item appears to rise out of the block
      ctx.save();
      ctx.beginPath(); ctx.rect(it.x - 20, it.emergeFromY - 4 - 200, it.w + 40, 200); ctx.clip();
    }
    switch (it.kind) {
      case 'candy': case 'popcandy':
        Art.sprite(ctx, 'candy', 0, bx, by, 26, 20, false, PH.candy, { t: it.kind === 'popcandy' ? it.t * 3 : t }); break;
      case 'cupcake': Art.sprite(ctx, 'cupcake', 0, bx, by + 1, 28, 30, false, PH.cupcake, {}); break;
      case 'whisk': Art.sprite(ctx, 'whisk', 0, bx, by + 1, 26, 30, false, PH.whisk, { t }); break;
      case 'lollipop': Art.sprite(ctx, 'lollipop', 0, bx, by + 1, 24, 32, false, PH.lollipop, { t }); break;
      case 'cherry': Art.sprite(ctx, 'cherry', 0, bx, by + 1, 28, 28, false, PH.cherry, {}); break;
      case 'ingredient':
        Art.sprite(ctx, 'ingredient_' + it.n, 0, bx, by + Math.sin(t * 3) * 3, 28, 28, false, PH.ingredient, { n: it.n, t }); break;
    }
    if (it.emerging > 0) ctx.restore();
  }

  drawBoss(ctx, b) {
    const hurt = b.hurtT > 0 || b.state === 'hurt';
    if (b.hurtT > 0 && Math.floor(b.hurtT * 16) % 2 === 0 && b.state !== 'defeated') ctx.globalAlpha = 0.5;
    let key = b.state === 'defeated' ? 'baron_copter_defeated' : hurt ? 'baron_copter_hurt' : 'baron_copter';
    const shake = b.shake ? Math.sin(this.t * 60) * b.shake : 0;
    let frame = Math.floor(this.t * 20) % 2, dw = b.w + 16, dh = b.h + 14, flip = false;
    if (b.type && b.type !== 'copter') {
      // machine art if Astra's images exist, otherwise the Baron's copter art stands in
      const base = 'boss_' + b.type;
      if (Art.img(base, 0)) {
        // pick the machine's picture for what it's doing right now
        let k = base, f = Math.floor(this.t / 0.16) % 2;
        const atk = (n) => { if (Art.img(base + '_attack', n)) { k = base + '_attack'; f = n; } };
        if (b.state === 'hurt' || b.hurtT > 0) { k = base + '_hurt'; f = 0; }
        else if (b.type === 'walker' && b.state === 'crouch') atk(0);
        else if (b.type === 'walker' && b.state === 'leap') atk(1);
        else if (b.type === 'walker' && b.state === 'stunned' && b.stateT < 0.32) atk(b.stateT < 0.13 ? 2 : 3);
        else if (b.state === 'stunned' || (b.type === 'blimp' && b.state === 'dive')) { k = base + '_stunned'; f = 0; }
        else if (b.anim) atk(b.attackFrame());
        if (!Art.img(k, f)) { k = base; f = 0; }
        key = k; frame = f;
        dw = b.w + 12; dh = b.h + 12; flip = b.dir > 0;
      }
    }
    Art.sprite(ctx, key, frame, b.cx + shake, b.y + b.h, dw, dh, flip, PH.baronCopter, { hurt, defeated: b.state === 'defeated', t: this.t });
    if (b.state === 'stunned' || (b.type === 'blimp' && b.state === 'dive')) {
      for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; Art.text(ctx, '★', b.cx + Math.cos(a) * 26, b.y - 8 + Math.sin(a) * 5, 13, { color: '#ffe27a', shadow: false }); }
    }
    ctx.globalAlpha = 1;
    if (b.state === 'windup') Art.text(ctx, '!', b.cx, b.y - 24, 26, { color: '#ff3d6e', stroke: '#ffffff' });
    if (b.talkT > 0 && b.talk) {
      const w = Art.textWidth(ctx, b.talk, 13, 600) + 24;
      const x = U.clamp(b.cx - w / 2, this.cam.x + 8, this.cam.x + this.cam.w - w - 8), y = Math.max(this.cam.y + 50, b.y - 52);
      ctx.fillStyle = '#ffffff'; Art.rr(ctx, x, y, w, 28, 12); ctx.fill();
      ctx.strokeStyle = '#6a6a72'; ctx.lineWidth = 2; ctx.stroke();
      Art.text(ctx, b.talk, x + w / 2, y + 14, 13, { color: '#44444c', shadow: false, weight: 600 });
    }
  }
}
