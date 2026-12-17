'use strict';
// Abilities, ability sections in the levels, locked secret-room alcoves,
// trophies (achievements) and the level-time speedrun clock. Loaded from index.html after coop.js (web and console).
//
// Beating a world's boss teaches Kristie (and Zeb) a new move, kept for good:
//   1 Frosting Float  (after 1-4)  press and hold Jump in the air to float down
//   2 Cocoa Crush     (after 2-4)  press Down in the air to slam down; breaks cracked blocks
//   3 Puff Jump       (after 3-4)  press Jump again in the air for a second jump
//   4 Sorbet Grip     (after 4-4)  hold toward a wall to slide; Jump to kick off it
//   5 Taffy Swing     (after 5-4)  press Run near a peppermint hook to swing; Jump lets go
//   6 Sugar Rush      (after 6-4)  press Run in the air to dash; bursts through gruel walls
// New tiles: C cracked candy block, W gruel wall, Q peppermint hook.
(function () {
  const __log = typeof globalThis.__log === 'function' ? globalThis.__log : (m) => console.log(m);
  const ABIL = [null,
    { name: 'Frosting Float', how: 'In the air, press and hold Jump to float down.' },
    { name: 'Cocoa Crush', how: 'Press Down in the air to slam down. Breaks cracked blocks.' },
    { name: 'Puff Jump', how: 'Press Jump again in the air for a second jump.' },
    { name: 'Sorbet Grip', how: 'Hold toward a wall to slide down it. Press Jump to kick off.' },
    { name: 'Taffy Swing', how: 'Press Run near a peppermint hook to swing. Jump lets go.' },
    { name: 'Sugar Rush', how: 'Press Run in the air to dash. Bursts through gruel walls.' },
  ];
  const WORLD_NAMES = ['', 'Frosting Fields', 'Chocolate Caverns', 'Cotton Candy Skies', 'Sorbet Summit', 'Caramel Canyon', 'the Factory'];
  const SPEEDRUN_SECONDS = 20 * 60;

  // ---------------------------------------------------------------- which moves are learned
  const castleIdx = [];
  for (let w = 1; w <= 6; w++) castleIdx[w] = LEVELS.findIndex(L => L.id === w + '-4');
  function abilityLevel() {
    if (globalThis.__abilityOverride != null) return globalThis.__abilityOverride;
    const s = typeof App !== 'undefined' && App.save;
    if (!s || !s.cleared) return 0;
    let n = 0;
    for (let w = 1; w <= 6; w++) if (castleIdx[w] >= 0 && s.cleared[castleIdx[w]]) n = w;
    return n;
  }
  const has = (k) => abilityLevel() >= k;

  // ---------------------------------------------------------------- new tiles
  TILES.C = { solid: true, cracked: true };
  TILES.W = { solid: true, gruel: true };
  TILES.Q = { hook: true };
  const PAINT = {
    C: (g) => {
      g.fillStyle = '#b8783e'; Art.rr(g, 0, 0, 32, 32, 5); g.fill();
      g.fillStyle = '#e0a868'; Art.rr(g, 2, 2, 28, 26, 4); g.fill();
      g.fillStyle = '#6b3b22';
      for (const [x, y, w, h] of [[7, 3, 3, 7], [9, 9, 3, 5], [11, 13, 7, 3], [17, 15, 3, 7], [19, 21, 3, 6], [20, 6, 7, 3], [24, 8, 3, 5], [4, 18, 6, 3]]) g.fillRect(x, y, w, h);
    },
    W: (g) => {
      g.fillStyle = '#6f7a62'; Art.rr(g, 0, 0, 32, 32, 4); g.fill();
      g.fillStyle = '#9aa88a'; Art.rr(g, 2, 2, 28, 28, 4); g.fill();
      Art.circle(g, 10, 10, 4, '#c3cfb0'); Art.circle(g, 22, 19, 5, '#c3cfb0'); Art.circle(g, 12, 25, 3, '#5d684f');
      Art.circle(g, 24, 7, 2, '#5d684f'); g.fillStyle = '#5d684f'; g.fillRect(6, 16, 3, 9); g.fillRect(27, 24, 2, 6);
    },
    Q: (g) => {
      g.fillStyle = '#d9d9e0'; g.fillRect(14, 0, 4, 10);
      Art.circle(g, 16, 17, 9, '#ffffff'); Art.circle(g, 16, 17, 6, '#e8304a'); Art.circle(g, 16, 17, 2.5, '#ffffff');
    },
  };
  {
    const render = Tiles.render;
    Tiles.render = function (ctx, level, cam, S, time) {
      render.apply(this, arguments);
      const T = this.T;
      const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1), x1 = Math.min(level.w - 1, Math.floor((cam.x + cam.w) / TILE) + 1);
      const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1), y1 = Math.min(level.h - 1, Math.floor((cam.y + cam.h) / TILE) + 1);
      const ox = Math.round(-cam.x * S), oy = Math.round(-cam.y * S);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const ch = level.grid[ty][tx];
        const p = PAINT[ch];
        if (!p) continue;
        const c = this.cached('kcl_tile_' + ch, p);
        if (c) ctx.drawImage(c, ox + tx * T, oy + ty * T);
      }
    };
  }
  function hooksOf(lv) {
    if (!lv._hooks) {
      lv._hooks = [];
      for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) if (lv.grid[y][x] === 'Q') lv._hooks.push({ x: (x + 0.5) * TILE, y: (y + 0.65) * TILE });
    }
    return lv._hooks;
  }
  // break a block and every touching block of the same kind
  function breakFlood(g, lv, tx, ty, ch) {
    const todo = [[tx, ty]], seen = new Set();
    let n = 0;
    while (todo.length && n < 80) {
      const [x, y] = todo.pop(), k = x + ',' + y;
      if (seen.has(k) || lv.get(x, y) !== ch || x < 0 || x >= lv.w) continue;
      seen.add(k); lv.set(x, y, '.'); n++;
      const col = ch === 'W' ? ['#9aa88a', '#c3cfb0', '#6f7a62'] : ['#e0a868', '#b8783e', '#6b3b22'];
      for (let i = 0; i < 3; i++) g.particle((x + Math.random()) * TILE, (y + Math.random()) * TILE, (Math.random() - 0.5) * 260, -Math.random() * 260, 0.7, col[i], 5);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    if (n) { g.sfx('break'); g.shake = Math.max(g.shake, 0.2); }
    return n;
  }

  // ---------------------------------------------------------------- the moves
  function tick(p, dt) {
    if (p.starT > 0) p.starT -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.throwT > 0) p.throwT -= dt;
  }
  function hazards(p, g, lv) {
    const hz = Phys.hazardAt(lv, p);
    if (hz.liquid) g.killPlayer('liquid');
    else if (hz.spike) g.hurtPlayer();
    if (p.y > lv.pxH + 40) g.killPlayer('fall');
  }
  function wallSide(p, lv) {
    const y0 = Math.floor((p.y + 4) / TILE), y1 = Math.floor((p.y + p.h - 6) / TILE);
    for (const s of [-1, 1]) {
      const tx = s < 0 ? Math.floor((p.x - 2) / TILE) : Math.floor((p.x + p.w + 1) / TILE);
      if (tx < 0 || tx >= lv.w) continue;   // not the invisible level edges
      for (let ty = y0; ty <= y1; ty++) if (lv.isSolid(tx, ty)) return s;
    }
    return 0;
  }
  function nearHook(p, lv, except) {
    let best = null, bd = 160;
    const hx = p.cx, hy = p.y + 6;
    for (const h of hooksOf(lv)) {
      if (h === except || h.y > hy - 8) continue;
      if (h === p.lastHook && p.game.t - p.lastHookT < 0.5) continue;   // just let go of this one
      const d = Math.hypot(h.x - hx, h.y - hy);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }
  function startSwing(p, h) {
    const dx = p.cx - h.x, dy = (p.y + 6) - h.y;
    const L = U.clamp(Math.hypot(dx, dy), 48, 140);
    const a = Math.atan2(dx, dy);
    p.swing = { h, L, a, w: (p.vx * Math.cos(a) - p.vy * Math.sin(a)) / L, t: 0 };
    p.puffUsed = false; p.dashUsed = false; p.pounding = false; p.dashT = 0;
    p.game.sfx('throw');
  }
  function swingStep(p, dt, input) {
    const g = p.game, lv = g.level, s = p.swing;
    tick(p, dt);
    s.t += dt;
    const dir = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    s.w += (-(1700 / s.L) * Math.sin(s.a) + dir * 3.2 * Math.cos(s.a)) * dt;
    s.w *= 1 - 0.2 * dt;
    s.a += s.w * dt;
    if (Math.abs(s.a) > 1.5) { s.a = Math.sign(s.a) * 1.5; s.w = 0; }
    const nx = s.h.x + s.L * Math.sin(s.a) - p.w / 2, ny = s.h.y + s.L * Math.cos(s.a) - 6;
    const vx = s.L * s.w * Math.cos(s.a), vy = -s.L * s.w * Math.sin(s.a);
    p.prevX = p.x; p.prevY = p.y;
    if (Phys.blockedAt(lv, nx, ny, p.w, p.h)) { p.swing = null; p.vx = 0; p.vy = 0; return; }
    p.x = nx; p.y = ny; p.vx = vx; p.vy = vy; p.onGround = false; p.platform = null;
    p.facing = dir || (Math.abs(vx) > 20 ? Math.sign(vx) : p.facing);
    p.runPhase += dt * 6;
    if (s.t > 0.12) {
      if (input.pressed('run')) {
        const other = nearHook(p, lv, s.h);
        if (other) { startSwing(p, other); return; }
      }
      if (input.pressed('jump') || input.pressed('down')) {
        p.lastHook = s.h; p.lastHookT = g.t;
        p.swing = null;
        p.vx = vx * 1.1;
        if (input.pressed('jump')) { p.vy = Math.min(vy, 0) - 300; p.jumping = true; p.floatArmed = true; g.sfx('jump'); }
        p.jumpBuf = 0;
      }
    }
    hazards(p, g, lv);
  }
  function dashStep(p, dt) {
    const g = p.game, lv = g.level;
    tick(p, dt);
    p.dashT -= dt;
    p.prevX = p.x; p.prevY = p.y;
    const sp = 560;
    const lead = p.dashDir > 0 ? p.x + p.w + sp * dt + 1 : p.x - sp * dt - 1;
    const tx = Math.floor(lead / TILE);
    for (let ty = Math.floor(p.y / TILE); ty <= Math.floor((p.y + p.h - 1) / TILE); ty++) if (lv.get(tx, ty) === 'W') breakFlood(g, lv, tx, ty, 'W');
    p.vx = p.dashDir * sp; p.vy = 0;
    const res = Phys.move(p, lv, dt, { platforms: g.platforms });
    if (res.left || res.right) p.dashT = 0;
    if (res.floor) { p.onGround = true; p.dashT = 0; }
    for (const e of g.enemies) {
      if (!e.active || e.dead || e.starProof || !U.overlap(p, e)) continue;
      e.kill({ dir: p.dashDir }); g.addScore(200, e.cx, e.y); g.sfx('kick');
    }
    if (Math.random() < 0.8) g.particle(p.cx - p.dashDir * 10, p.y + Math.random() * p.h, -p.dashDir * 60, 0, 0.3, ['#ff9cc8', '#fff6b0', '#ffffff'][Math.floor(Math.random() * 3)], 4, { grav: 0, shape: 'circle' });
    if (p.dashT <= 0) { p.dashT = 0; p.vx = p.dashDir * PHYS.runMax; }
    hazards(p, g, lv);
  }
  function poundLand(p, g, lv) {
    const ty = Math.floor((p.y + p.h + 1) / TILE);
    let broke = 0;
    for (let tx = Math.floor(p.x / TILE); tx <= Math.floor((p.x + p.w - 1) / TILE); tx++) if (lv.get(tx, ty) === 'C') broke += breakFlood(g, lv, tx, ty, 'C');
    if (broke) { p.onGround = false; p.vy = 400; return; }   // keep slamming through
    p.pounding = false;
    g.shake = Math.max(g.shake, 0.25);
    g.sfx('bump');
    for (let i = 0; i < 8; i++) g.particle(p.cx, p.y + p.h, (i - 3.5) * 50, -60 - Math.random() * 80, 0.45, '#fff6e8', 4, { grav: 400, shape: 'circle' });
    for (const e of g.enemies) {
      if (!e.active || e.dead || e.starProof) continue;
      if (Math.abs(e.cx - p.cx) < 72 && Math.abs(e.y + e.h - (p.y + p.h)) < 26) { e.kill({ dir: e.cx < p.cx ? -1 : 1 }); g.addScore(200, e.cx, e.y); }
    }
  }

  const PU = Player.prototype;
  const pupd = PU.update;
  PU.update = function (dt, input) {
    const g = this.game, lv = g && g.level;
    if (!lv || this.dead || this.frozen || this.inWater || !g.state || g.state !== 'play') {
      this.swing = null; this.dashT = 0; this.pounding = false; this.floating = false; this.gripping = 0;
      return pupd.call(this, dt, input);
    }
    const A = abilityLevel();
    if (this.swing) return swingStep(this, dt, input);
    if (this.dashT > 0) return dashStep(this, dt);
    if (this.onGround) { this.puffUsed = false; this.dashUsed = false; this.floatArmed = false; }
    const air = !this.onGround && this.coyote <= 0;
    let usedJump = false;
    if (air) {
      if (input.pressed('jump')) {
        this.floatArmed = true;
        const wall = A >= 4 ? wallSide(this, lv) : 0;
        if (wall) {
          this.vy = -PHYS.jumpV * 0.95; this.wallDir = -wall; this.wallLock = 0.16; this.facing = -wall;
          this.jumping = true; this.puffUsed = false; this.pounding = false; usedJump = true;
          g.sfx('jump');
          for (let i = 0; i < 5; i++) g.particle(wall > 0 ? this.x + this.w : this.x, this.y + this.h * 0.6, -wall * 60, (Math.random() - 0.5) * 80, 0.3, '#ffffff', 3, { grav: 0, shape: 'circle' });
        } else if (A >= 3 && !this.puffUsed) {
          this.puffUsed = true; usedJump = true; this.pounding = false;
          this.vy = -PHYS.jumpV * 0.92; this.jumping = true;
          g.sfx('spring');
          for (let i = 0; i < 8; i++) g.particle(this.cx, this.y + this.h, Math.cos(i * 0.8) * 90, Math.abs(Math.sin(i * 0.8)) * 50, 0.45, '#ffd6ee', 6, { grav: 0, shape: 'circle' });
        }
      }
      if (input.pressed('run')) {
        const hook = A >= 5 ? nearHook(this, lv) : null;
        if (hook) { startSwing(this, hook); return; }
        if (A >= 6 && !this.dashUsed) {
          this.dashUsed = true; this.dashT = 0.2; this.dashDir = this.facing || 1; this.pounding = false;
          g.sfx('throw');
          if (this.power === 'cookie') { if (g.throwCookie(this)) this.throwT = 0.18; }
          return dashStep(this, dt);
        }
      }
      if (A >= 2 && !this.pounding && input.pressed('down')) {
        this.pounding = true; this.poundHang = 0.12; this.vx = 0; this.vy = 0;
        g.sfx('swoop');
      }
    }
    if (this.pounding) {
      if (this.poundHang > 0) { this.poundHang -= dt; this.vy = -PHYS.gravUp * dt; } else this.vy = Math.max(this.vy, 700);
      this.vx = 0;
    }
    pupd.call(this, dt, input);
    if (usedJump) this.jumpBuf = 0;
    if (this.dead) return;
    if (this.pounding) {
      this.vx = 0;
      if (this.vy < 0 && this.poundHang <= 0) this.pounding = false;          // bounced off an enemy
      else if (this.onGround) poundLand(this, g, lv);
    }
    if (this.wallLock > 0) { this.wallLock -= dt; this.vx = this.wallDir * 260; }
    // float
    this.floating = A >= 1 && !this.onGround && !this.pounding && this.floatArmed && this.vy > 0 && input.held('jump');
    if (this.floating) this.vy = Math.min(this.vy, 180);
    // grip
    this.gripping = 0;
    if (A >= 4 && !this.onGround && !this.pounding && this.vy > 0) {
      const wall = wallSide(this, lv);
      if (wall && input.held(wall < 0 ? 'left' : 'right')) { this.gripping = wall; this.vy = Math.min(this.vy, 90); this.puffUsed = false; this.facing = wall; }
    }
  };
  // poses while using a move
  {
    const pose = PU.pose;
    PU.pose = function () {
      const p = pose.call(this);
      if (p === 'dead' || p === 'cheer' || p === 'throw') return p;
      if (this.swing || this.gripping) return 'jump';
      if (this.pounding || this.dashT > 0) return 'fall';
      return p;
    };
  }
  // rope, parasol, slam streaks
  {
    const dp = Game.prototype.drawPlayer;
    Game.prototype.drawPlayer = function (ctx, p) {
      if (p.swing && !p.dead) {
        const h = p.swing.h, hx = p.cx, hy = p.y + 6, n = Math.ceil(Math.hypot(hx - h.x, hy - h.y) / 7);
        for (let i = 0; i <= n; i++) {
          ctx.fillStyle = i % 2 ? '#ffffff' : '#ff5fa2';
          ctx.fillRect(h.x + (hx - h.x) * i / n - 2, h.y + (hy - h.y) * i / n - 2, 4, 4);
        }
      }
      dp.call(this, ctx, p);
      if (p.dead) return;
      if (p.floating) {
        const cx = p.cx, top = p.y - 10;
        ctx.fillStyle = '#c2407e'; ctx.fillRect(cx - 1, top, 2, 12);
        ctx.fillStyle = '#ff9cc8'; ctx.beginPath(); ctx.arc(cx, top, 15, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff6f8'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(cx + i * 6, top, 3, 0, Math.PI); ctx.fill(); }
      }
      if (p.pounding && p.poundHang <= 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = -1; i <= 1; i++) ctx.fillRect(p.cx + i * 8 - 1, p.y - 22 + Math.abs(i) * 6, 2, 16);
      }
    };
  }

  // ---------------------------------------------------------------- level sections
  // Each is one 20-column segment slotted between two existing segments (where the ground
  // is flat), so nothing else in the level moves except the secret door columns.
  const SECTIONS = {
    F: { ab: 1, hint: 'A wide gap! Run, jump, then press and hold Jump to float across.', rows: [
      '....................', '....................', '....................', '....................',
      '....................', '....................', '....................', '.......o.o.o.o......',
      '.....o.........o....', '....................', '....................', '....................',
      '#####.........######', '#####.........######'] },
    P: { ab: 2, hint: 'Cracked blocks! Jump on them and press Down to slam through.', rows: [
      '..........H.........', '..........H.........', '..........H.........', '..........H.........',
      '..........H.........', '..........H.........', '..........H.........', '..........H.........',
      '..........H..o.o....', '..........H.........', '...####CCC..........', '...####CCC..........',
      '####################', '####################'] },
    D: { ab: 3, hint: 'Too high? Jump, then press Jump again in the air for a Puff Jump!', rows: [
      '....................', '....................', '..........o.o.o.....', '....................',
      '....................', '....................', '........#########...', '........#########...',
      '........#########...', '........#########...', '........#########...', '........#########...',
      '####################', '####################'] },
    G: { ab: 4, hint: 'Hold toward a wall to slide, then press Jump to kick off. Climb the shaft!', rows: [
      '....................', '.........#..........', '.........#...ooo....', '.........#...#####..',
      '.........#...#####..', '.........#...#####..', '.........#...#####..', '.........#...#####..',
      '.........#...#####..', '.........#...#####..', '.............#####..', '.............#####..',
      '####################', '####################'] },
    S: { ab: 5, hint: 'Peppermint hooks! Jump, press Run near one to swing, Jump to let go.', rows: [
      '..HHHHHHHHHHHHHHHH..', '..HHHHHHHHHHHHHHHH..', '..HHHHHHHHHHHHHHHH..', '..HHHHHHHHHHHHHHHH..',
      '....Q....Q....Q.....', '....................', '....................', '....................',
      '....................', '....................', '....................', '....................',
      '#..................#', '#..................#'] },
    X: { ab: 6, hint: 'A gruel wall! Jump, then press Run to dash right through it.', rows: [
      '..........WW........', '..........WW........', '..........WW........', '..........WW........',
      '..........WW........', '..........WW........', '..........WW........', '..........WW........',
      '..........WW........', '..........WW..o.o...', '..........WW........', '..........WW........',
      '####################', '####################'] },
  };
  // level id: [segment slot, section]. Each world brings in the move from the boss before it.
  const PLACE = {
    '2-1': [2, 'F'], '2-3': [3, 'F'], '3-1': [4, 'P'], '3-3': [7, 'P'], '4-1': [4, 'D'], '4-3': [3, 'D'],
    '5-1': [2, 'G'], '5-2': [3, 'G'], '6-1': [2, 'S'], '6-2': [3, 'S'], '7-1': [2, 'X'], '7-2': [3, 'X'],
  };
  for (const L of LEVELS) {
    const pl = PLACE[L.id];
    if (!pl || L._kclSection) continue;
    const [slot, kind] = pl, sec = SECTIONS[kind];
    if (sec.rows.some(r => r.length !== 20) || sec.rows.length !== 14) { __log('section ' + kind + ' is malformed'); continue; }
    // cave and factory levels have a solid ceiling on the top row: carry it across
    const before = Level.joinSegments(L.segments.slice(0, slot));
    const rows = sec.rows.slice();
    if (before[0] && before[0][before[0].length - 1] === '#') rows[0] = rows[0].replace(/[.HW]/g, '#');
    L.segments.splice(slot, 0, rows.join('\n'));
    const x0 = slot * 20;
    const s = typeof SECRETS !== 'undefined' && SECRETS[L.id];
    if (s) { if (s.at >= x0) s.at += 20; if (s.back >= x0) s.back += 20; }
    L.time = (L.time || 400) + 30;
    L._kclSection = { x0, kind, ab: sec.ab, hint: sec.hint };
  }

  // ---------------------------------------------------------------- locked secret-room alcoves
  // The room's right wall gets an opening at floor level that leads to an alcove past a
  // barrier only a later move gets through, so it pays to come back.
  const ALCOVE = {
    1: { rows: [
      '################', '...............#', '...............#', '...............#', '...............#',
      '...............#', '...............#', '...............#', '...........U$..#', '...............#',
      '...........ooo.#', '...............#', '##.........#####', '##.........#####'], inside: (p) => p.cx > 31 * TILE },
    2: { rows: [
      '##########', '.........#', '.........#', '.........#', '.........#', '.........#', '.........#',
      '..CCCCCCC#', '..CCCCCCC#', '==#oooooo#', '..#oooooo#', '..#......#', '##########', '##########'],
      inside: (p) => p.cx > 23 * TILE && p.y > 8 * TILE },
    3: { rows: [
      '##########', '....$....#', '.........#', '...ooooo.#', '.........#', '..########', '..########',
      '..########', '..########', '..########', '..########', '..########', '##########', '##########'],
      inside: (p) => p.cx > 22 * TILE && p.y + p.h <= 5 * TILE + 2 },
    4: { rows: [
      '########', '...oooo#', '...oooo#', '..######', '..######', '..######', '..######',
      '..######', '..######', '..######', '..######', '..######', '########', '########'],
      inside: (p) => p.cx > 22 * TILE && p.y + p.h <= 3 * TILE + 2 },
    5: { rows: [
      '#########################', '#########################', '#########################', '#########################',
      '.....Q....Q....Q........#', '........................#', '........................#', '........................#',
      '.....................U..#', '........................#', '....................oooo#', '........................#',
      '##..................#####', '##..................#####'], inside: (p) => p.cx > 40 * TILE },
    6: { rows: [
      '######', '.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '.....#', '...$.#', '.....#',
      'Woooo#', 'W.oo.#', '######', '######'], inside: (p) => p.cx > 21 * TILE },
  };
  const LOCKS = { '1-1': 1, '1-2': 2, '1-3': 3, '2-1': 2, '2-2': 3, '3-1': 4, '3-2': 5, '4-1': 4, '4-3': 5, '5-1': 6, '5-2': 6, '6-2': 6 };
  function roomFor(id, key) {
    const base = SECRET_ROOMS[key].split('\n');
    const lock = LOCKS[id], al = lock && ALCOVE[lock];
    if (!al) return null;
    const rows = base.map((r, y) => {
      let row = r;
      if (y === 10 || y === 11) row = row.slice(0, 19) + (lock === 6 ? 'W' : '.');
      return row + al.rows[y];
    });
    return rows.join('\n');
  }
  {
    const enter = Game.prototype.enterSecret;
    Game.prototype.enterSecret = function () {
      const sec = this.def.secret;
      const saved = SECRET_ROOMS[sec.room];
      let custom = null;
      if (!this.room) { custom = roomFor(this.def.id, sec.room); if (custom) SECRET_ROOMS[sec.room] = custom; }
      try { enter.apply(this, arguments); } finally { SECRET_ROOMS[sec.room] = saved; }
      // the way out stays at the room's own right-hand corner
      if (this.warp && this.warp.kind === 'exit') { this.warp.x = 17 * TILE; this.warp.y = this.standRow(17) * TILE; }
      this._lockHintT = 0;
      Trophies.secret(this.def.id);
    };
  }

  // ---------------------------------------------------------------- trophies
  const STORE = 'kcl_trophies_v1';
  let T;
  try { T = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { T = null; }
  if (!T || typeof T !== 'object') T = {};
  T.got = T.got || {}; T.counts = T.counts || {}; T.secrets = T.secrets || {}; T.alcoves = T.alcoves || {};
  const nonBonus = LEVELS.map((L, i) => i).filter(i => !LEVELS[i].bonus);
  const bonus = LEVELS.map((L, i) => i).filter(i => LEVELS[i].bonus);
  const fmtTime = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const LIST = [
    ['w1', 'Fields Frosted', 'Beat World 1: Frosting Fields.'],
    ['w2', 'Caverns Cleared', 'Beat World 2: Chocolate Caverns.'],
    ['w3', 'Head in the Clouds', 'Beat World 3: Cotton Candy Skies.'],
    ['w4', 'Summit Sorbet', 'Beat World 4: Sorbet Summit.'],
    ['w5', 'Canyon Crossed', 'Beat World 5: Caramel Canyon.'],
    ['baron', 'Bland No More', 'Defeat Baron Von Bland and save Candy Land.'],
    ['stars_open', 'Starry Door', 'Open the Secret Sugar Stars.'],
    ['stars_clear', 'Sugar Superstar', 'Clear every Secret Sugar Stars level.'],
    ['nohit', 'Not a Scratch', 'Finish a level without getting hit.'],
    ['chain8', 'Bounce House', 'Stomp 8 enemies in a row without landing.'],
    ['speedy', 'Speedy Baker', 'Clear a level (not a castle) in under 20 seconds.'],
    ['boss_clean', 'Flawless Frosting', 'Beat a boss without losing a life.'],
    ['boss_stomp', 'Hat Trick', 'Beat a boss using only stomps, no cookies.'],
    ['speedrun', 'Sugar Rush Run', 'Beat the Baron in under ' + (SPEEDRUN_SECONDS / 60) + ' minutes of level time on one save file.'],
    ['secret1', 'Psst!', 'Find a secret room.'],
    ['secret_all', 'Secret Keeper', 'Find all 12 secret rooms.'],
    ['alcove1', 'Come Back Later', 'Open a locked alcove in a secret room.'],
    ['alcove_all', 'Master Key', 'Open all 12 locked alcoves.'],
    ['ingredients', 'Golden Touch', 'Find all golden ingredients.'],
    ['cookbook', 'Cookbook Complete', 'Recover every recipe page in the main worlds.'],
    ['candy1000', 'Sweet Tooth', 'Collect 1,000 peppermints in total.'],
    ['hat', 'Hat Hop', 'Co-op: Zeb bounces off Kristie\'s hat.'],
    ['coop_world', 'Better Together', 'Co-op: beat a world\'s boss with Zeb.'],
    ['zeb_final', 'Gingerbread Hero', 'Co-op: Zeb lands the final stomp on a boss.'],
    ['fudge10', 'Sticky Situation', 'Fall into fudge, caramel or gruel 10 times.'],
    ['bland_play', 'Living Blandly', 'Play a level on Extra Bland.'],
    ['bland_finish', 'Blandest of All', 'Beat the Baron on Extra Bland.'],
  ];
  const BY = {}; for (const r of LIST) BY[r[0]] = r;
  const queue = [];
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(T)); } catch (e) {} };
  const Trophies = {
    list: LIST, data: T,
    earn(id) {
      if (T.got[id] || !BY[id]) return;
      T.got[id] = Date.now(); persist();
      queue.push({ kind: 'trophy', title: 'Trophy: ' + BY[id][1], text: BY[id][2], t: 4 });
      __log('trophy earned: ' + id);
      try { AudioSys.sfx('ingredient'); } catch (e) {}
    },
    count(k, n) { T.counts[k] = (T.counts[k] || 0) + (n || 1); return T.counts[k]; },
    secret(id) {
      T.secrets[id] = 1; persist();
      this.earn('secret1');
      if (Object.keys(T.secrets).length >= Object.keys(LOCKS).length) this.earn('secret_all');
    },
    alcove(id) {
      if (T.alcoves[id]) return;
      T.alcoves[id] = 1; persist();
      this.earn('alcove1');
      if (Object.keys(T.alcoves).length >= Object.keys(LOCKS).length) this.earn('alcove_all');
    },
    toast(title, text, t) { queue.push({ kind: 'ability', title, text, t: t || 6 }); },
  };
  globalThis.Trophies = Trophies;

  // level time on this save file, for the speedrun trophy. Only time inside levels counts
  // (not menus, maps or story scenes). Saves made before this existed aren't timed.
  function ensureClock() {
    const s = App.save;
    if (!s || s.playTime !== undefined) return;
    const fresh = !s.unlocked && !Object.keys(s.cleared || {}).length;
    s.playTime = fresh ? 0 : null;
  }

  const G = Game.prototype;
  {
    const upd = G.update;
    G.update = function (dt, input) {
      const r0 = this.runTime || 0;
      upd.call(this, dt, input);
      const s = App.save;
      if (s && typeof s.playTime === 'number' && App.slot >= 0 && !this.inRoomPaused) s.playTime += Math.max(0, (this.runTime || 0) - r0);
      const p = this.player;
      if (!p || p.dead) return;
      if (p.stompChain >= 8) Trophies.earn('chain8');
      // section hint, once per visit
      const sec = this.def._kclSection;
      if (sec && !this.inRoom && !this._secHinted && p.cx > (sec.x0 - 4) * TILE && p.cx < (sec.x0 + 20) * TILE) {
        this._secHinted = true;
        const fresh = !T.counts['hint' + sec.ab];
        if (fresh || abilityLevel() < sec.ab) this.message = { text: abilityLevel() >= sec.ab ? sec.hint : 'You need ' + ABIL[sec.ab].name + ' here.', t: fresh ? 5 : 3 };
        Trophies.count('hint' + sec.ab);
      }
      // secret room alcove: reached it? or say what opens it
      if (this.inRoom) {
        const lock = LOCKS[this.def.id], al = lock && ALCOVE[lock];
        if (al && al.inside(p)) Trophies.alcove(this.def.id);
        else if (lock && p.cx > 15 * TILE && p.cx < 20 * TILE && !this._lockHinted) {
          this._lockHinted = true;
          this.message = { text: has(lock) ? ABIL[lock].name + ' opens the way!' : 'Locked. Come back with ' + ABIL[lock].name + ' (beat World ' + lock + ').', t: 3.5 };
        }
      }
    };
  }
  {
    const hurt = G.hurtPlayer;
    G.hurtPlayer = function () {
      const p = this.player, before = p.hurtT, big = p.big, pow = p.power;
      hurt.apply(this, arguments);
      if (!p.isZeb && (p.dead || p.hurtT > before || p.big !== big || p.power !== pow)) this._wasHit = true;
    };
    const kill = G.killPlayer;
    G.killPlayer = function (why) {
      const p = this.player, was = p.dead;
      kill.apply(this, arguments);
      if (!was && p.dead && !p.isZeb) {
        this._wasHit = true;
        App._attemptDeaths = (App._attemptDeaths || 0) + 1;
        if (why === 'liquid' && Trophies.count('liquid') >= 10) Trophies.earn('fudge10');
        persist();
      }
    };
    const candy = G.getCandy;
    G.getCandy = function (n) {
      candy.apply(this, arguments);
      if (Trophies.count('candy', n || 1) >= 1000) Trophies.earn('candy1000');
    };
  }
  // bosses: cookies used? who landed the last stomp?
  for (const C of [Boss, typeof MachineBoss !== 'undefined' ? MachineBoss : null]) {
    if (!C) continue;
    if (Object.prototype.hasOwnProperty.call(C.prototype, 'hitByCookie')) {
      const hc = C.prototype.hitByCookie;
      C.prototype.hitByCookie = function (c) { const r = hc.call(this, c); if (r && this.game) this.game._cookieBoss = true; return r; };
    }
    if (Object.prototype.hasOwnProperty.call(C.prototype, 'damage')) {
      const dmg = C.prototype.damage;
      C.prototype.damage = function (n) {
        const hp = this.hp, r = dmg.apply(this, arguments);
        const g = this.game;
        if (r && hp > 0 && this.hp <= 0 && g && g.player && g.player.isZeb) Trophies.earn('zeb_final');
        return r;
      };
    }
  }
  {
    const start = App.startLevel;
    App.startLevel = function (index, checkpoint) {
      if (checkpoint === undefined) App._attemptDeaths = 0;
      ensureClock();
      if (this.hardcore) Trophies.earn('bland_play');
      return start.apply(this, arguments);
    };
    const done = App.levelComplete;
    App.levelComplete = function (game) {
      const before = abilityLevel();
      const s = this.save, i = game.levelIndex, L = game.def;
      const castle = /-4$/.test(L.id) && !L.bonus, w = parseInt(L.id, 10);
      const clean = !App._attemptDeaths;
      done.apply(this, arguments);
      if (clean && !game._wasHit) Trophies.earn('nohit');
      if (!castle && !L.bonus && game.clearTime && game.clearTime < 20) Trophies.earn('speedy');
      if (castle) {
        if (w >= 1 && w <= 5) Trophies.earn('w' + w);
        if (w === 6) {
          Trophies.earn('baron');
          if (this.hardcore) Trophies.earn('bland_finish');
          if (s && typeof s.playTime === 'number' && s.playTime < SPEEDRUN_SECONDS) Trophies.earn('speedrun');
        }
        if (clean) Trophies.earn('boss_clean');
        if (!game._cookieBoss) Trophies.earn('boss_stomp');
        if (typeof Coop !== 'undefined' && Coop.joined) Trophies.earn('coop_world');
      }
      if (s) {
        if (Progress.ingredients(s) >= Progress.maxIngredients()) Trophies.earn('ingredients');
        if (nonBonus.every(k => s.cleared[k])) Trophies.earn('cookbook');
        if (Progress.bonusUnlocked(s)) Trophies.earn('stars_open');
        if (bonus.length && bonus.every(k => s.cleared[k])) Trophies.earn('stars_clear');
      }
      const after = abilityLevel();
      if (after > before && ABIL[after]) Trophies.toast('New move: ' + ABIL[after].name + '!', ABIL[after].how, 7);
      persist();
    };
  }

  // ---------------------------------------------------------------- screens
  class KclListScreen {
    constructor(app, back, title, rows, footer) { this.app = app; this.back = back; this.title = title; this.rowsFn = rows; this.footer = footer; this.sel = 0; this.top = 0; this.t = 0; }
    enter() {}
    update(dt) {
      this.t += dt;
      const n = this.rowsFn().length;
      if (Input.pressed('down')) { this.sel = Math.min(n - 1, this.sel + 1); AudioSys.sfx('select'); }
      if (Input.pressed('up')) { this.sel = Math.max(0, this.sel - 1); AudioSys.sfx('select'); }
      if (Input.pressed('back') || Input.pressed('pause') || Input.pressed('confirm') || Input.takeClick()) { AudioSys.sfx('back'); this.app.go(this.back, { fast: true }); }
    }
    render(ctx) {
      const app = this.app;
      Backdrop.render(ctx, app, 'title');
      ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
      const W = app.viewW, H = app.viewH;
      const pw = Math.min(W - 40, 700), ph = H - 30, x = W / 2 - pw / 2, y = 15;
      Art.panel(ctx, x, y, pw, ph);
      const rows = this.rowsFn();
      const done = rows.filter(r => r.done).length;
      Art.text(ctx, this.title + "  " + done + "/" + rows.length, W / 2, y + 48, 24, { color: '#c2407e', shadow: false });
      const rh = 24, vis = Math.max(3, Math.floor((ph - 190) / rh));
      if (this.sel < this.top) this.top = this.sel;
      if (this.sel >= this.top + vis) this.top = this.sel - vis + 1;
      for (let k = 0; k < vis && this.top + k < rows.length; k++) {
        const i = this.top + k, r = rows[i], yy = y + 86 + k * rh;
        if (i === this.sel) { ctx.fillStyle = 'rgba(255,143,195,0.28)'; Art.rr(ctx, x + 44, yy - 11, pw - 88, rh - 2, 8); ctx.fill(); }
        Art.text(ctx, r.done ? '★' : '☆', x + 62, yy + 1, 16, { color: r.done ? '#f0a000' : '#c8a8b8', shadow: false });
        Art.text(ctx, r.name, x + 80, yy + 1, 15, { align: 'left', color: r.done ? '#c2407e' : '#a08898', shadow: false, weight: 700 });
        if (r.right) Art.text(ctx, r.right, x + pw - 60, yy + 1, 13, { align: 'right', color: '#a0607e', shadow: false, weight: 600 });
      }
      if (this.top > 0) Art.text(ctx, '▲', W / 2, y + 68, 12, { color: '#c2407e', shadow: false });
      if (this.top + vis < rows.length) Art.text(ctx, '▼', W / 2, y + 86 + vis * rh - 8, 12, { color: '#c2407e', shadow: false });
      const r = rows[this.sel];
      if (r) Art.text(ctx, r.desc, W / 2, y + ph - 76, 14, { color: '#7a3e5b', shadow: false, weight: 600 });
      const f = this.footer && this.footer();
      if (f) Art.text(ctx, f, W / 2, y + ph - 54, 13, { color: '#a0607e', shadow: false, weight: 600 });
      ctx.restore();
    }
  }
  const trophyRows = () => LIST.map(([id, name, desc]) => ({ name, desc, done: !!T.got[id] }));
  const clockLine = () => {
    const s = App.save;
    if (!s || App.slot < 0) return 'D-pad: scroll   B: back';
    if (typeof s.playTime !== 'number') return 'This save file isn\'t timed (it was started before the clock existed).';
    return 'Level time on this file: ' + fmtTime(s.playTime) + '  (Sugar Rush Run: under ' + fmtTime(SPEEDRUN_SECONDS) + ')';
  };
  const abilityRows = () => ABIL.slice(1).map((a, k) => ({ name: a.name, desc: has(k + 1) ? a.how : 'Beat the boss of World ' + (k + 1) + ' (' + WORLD_NAMES[k + 1] + ') to learn this.', done: has(k + 1), right: 'World ' + (k + 1) }));
  function addMenuItems(m, back) {
    if (!(m instanceof OverlayMenu) || !m.menu) return;
    const items = m.menu.items, i = items.findIndex(it => it.label === 'Options');
    const add = [
      { label: 'Moves', action: () => App.go(new KclListScreen(App, m, 'Moves', abilityRows, () => 'Moves work for Zeb too.'), { fast: true }) },
      { label: 'Trophies', action: () => App.go(new KclListScreen(App, m, 'Trophies', trophyRows, clockLine), { fast: true }) },
    ];
    items.splice(i >= 0 ? i : items.length, 0, ...add);
  }
  {
    const pause = App.pause;
    App.pause = function () { pause.call(this); addMenuItems(this.screen); };
    const mm = App.openMapMenu;
    App.openMapMenu = function (map) { mm.call(this, map); addMenuItems(this.screen); };
  }
  // toasts (trophies, new moves), drawn over everything
  {
    const render = App.render, update = App.update;
    App.update = function (dt) {
      update.call(this, dt);
      if (queue.length) { queue[0].t -= dt; if (queue[0].t <= 0) queue.shift(); }
    };
    App.render = function () {
      render.apply(this, arguments);
      const q = queue[0];
      if (!q) return;
      const ctx = this.ctx || (this.canvas && this.canvas.getContext('2d'));
      if (!ctx) return;
      ctx.save(); ctx.setTransform(this.S, 0, 0, this.S, 0, 0);
      const W = this.viewW, w = Math.min(W - 40, 520), x = W / 2 - w / 2, h = 52, y = this.viewH - h - 10;
      ctx.globalAlpha = Math.min(1, q.t * 3, (q.kind === 'ability' ? 7 : 4) - q.t + 0.3);
      ctx.fillStyle = q.kind === 'ability' ? '#fff3c4' : '#fff0f7'; Art.rr(ctx, x, y, w, h, 12); ctx.fill();
      ctx.fillStyle = '#ff8fc3'; Art.rr(ctx, x, y, 6, h, 3); ctx.fill();
      Art.text(ctx, (q.kind === 'ability' ? '✦ ' : '★ ') + q.title, W / 2, y + 17, 16, { color: '#c2407e', shadow: false });
      Art.text(ctx, q.text, W / 2, y + 37, 12, { color: '#7a3e5b', shadow: false, weight: 600 });
      ctx.restore();
    };
  }
  globalThis.Abilities = { level: abilityLevel, names: ABIL, sections: SECTIONS, place: PLACE, locks: LOCKS };
})();
