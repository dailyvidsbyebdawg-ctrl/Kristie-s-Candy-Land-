'use strict';
// Game extras shared by the web and console versions:
//  * "Hardcore" is shown as "Extra Bland" (save files still say 'hardcore')
//  * a roomier Normal / Extra Bland chooser
//  * a boss hint banner, and a camera that only turns around after a real change of direction
//  * secret rooms where everything is reachable, raised secret doors and exits
//  * a slower World 1 boss swoop, and boss-head bounces that throw you clear
(function () {
  // ---- "Hardcore" is called "Extra Bland" on the console (the save files still say 'hardcore')
  {
    const text = Art.text;
    Art.text = function (ctx, str, x, y, size, opts) {
      if (typeof str === 'string' && /hardcore/i.test(str)) {
        const badge = /^HARDCORE · Run \d+$/.test(str);
        str = str.replace(/HARDCORE/g, 'EXTRA BLAND').replace(/Hardcore/g, 'Extra Bland');
        if (badge) size = size * 0.82;   // the file-select badge is a fixed width
      }
      return text.call(this, ctx, str, x, y, size, opts);
    };
  }

  // ---- the Normal / Extra Bland chooser: its panel was a little small, so the hint line sat on
  // the frame and the cards touched it. Draw that one panel taller and wider.
  {
    const fsRender = FileSelectScreen.prototype.render;
    FileSelectScreen.prototype.render = function (ctx) {
      const panel = Art.panel;
      if (this.choosing !== undefined && this.choosing >= 0) {
        Art.panel = function (c, x, y, w, h) {
          if (h === 300) return panel.call(this, c, x - 14, y - 16, w + 28, h + 44);
          return panel.apply(this, arguments);
        };
      }
      try { fsRender.call(this, ctx); } finally { Art.panel = panel; }
    };
  }

  // ---- boss hint: the game never says how to hurt the bosses. Show a banner for the first
  // seconds of each fight, and again whenever the boss can be stomped.
  {
    const psRender = PlayScreen.prototype.render;
    PlayScreen.prototype.render = function (ctx) {
      psRender.call(this, ctx);
      const g = this.game, b = g && g.boss;
      if (!b || !b.active || this.tutorial || g.state !== 'play') return;
      if (b.state === 'wait' || b.state === 'intro' || b.state === 'gone' || b.state === 'defeated' || b.state === 'flee') { this._bossT = 0; return; }
      this._bossT = (this._bossT || 0) + this.app.dt;
      const machine = typeof MachineBoss !== 'undefined' && b instanceof MachineBoss;
      let text, now;
      if (machine) {
        text = b.type === 'blimp' ? 'When it dives low, jump on it!' : 'When it\'s dizzy (stars), jump on it!';
        now = b.vulnerable();
      } else {
        text = 'When he swoops down low, jump on his head!';
        now = b.state === 'windup' || b.state === 'swoop';
      }
      if (!now && this._bossT > 10) return;
      const app = this.app, W = app.viewW;
      ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
      const pulse = now ? 1 + Math.sin(this._bossT * 10) * 0.04 : 1;
      const w = Art.textWidth(ctx, text, 15, 700) + 32;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = now ? '#fff6b0' : '#ffffff';
      Art.rr(ctx, W / 2 - w / 2, 58, w, 30, 14); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#c2407e'; ctx.lineWidth = 2; ctx.stroke();
      Art.text(ctx, text, W / 2, 73, 15 * pulse, { color: '#7a1f4f', shadow: false, weight: 700 });
      ctx.restore();
    };
  }

  // ---- camera: turn around only after Kristie has really changed direction.
  // The game leads the camera toward where she faces, so it swung to the other side on every
  // quick back-step (dodging an enemy), back and forth, which can be nauseating. Now the
  // camera only switches sides after she has travelled ~3.5 tiles the new way, and then
  // glides over instead of snapping.
  Game.prototype.updateCamera = function (dt) {
    const p = this.player, cam = this.cam;
    if (this.camDir === undefined) { this.camDir = p.facing; this.camLead = p.facing * 40; this.camTurn = 0; }
    if (p.facing !== this.camDir) {
      if (p.vx * p.facing > 40) this.camTurn += Math.abs(p.vx) * dt;   // distance covered the new way
      if (this.camTurn > 110) { this.camDir = p.facing; this.camTurn = 0; }
    } else this.camTurn = 0;
    const speedLead = p.vx * this.camDir > 0 ? p.vx * 0.15 : 0;      // back-steps don't tug the view
    const want = this.camDir * 40 + speedLead;
    this.camLead += (want - this.camLead) * Math.min(1, dt * 2.5);
    let tx = p.cx - cam.w * 0.42 + this.camLead;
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
  };
  // after a warp the camera snaps; start the lead fresh on her current facing
  {
    const snap = Game.prototype.snapCamera;
    Game.prototype.snapCamera = function () { snap.call(this); this.camDir = undefined; };
  }

  // ---- secret rooms: every treat and block can be reached. Steps of one-way platforms,
  // each 3 tiles above the last (a standing jump clears ~3.7), lead to the top row.
  if (typeof SECRET_ROOMS !== 'undefined') {
    SECRET_ROOMS.vault = [
      '####################',
      '#..................#',
      '#...o.o.o..o.o.o...#',
      '#..=======.=======.#',
      '#..................#',
      '#.o.o..........o.o.#',
      '#.=====......=====.#',
      '#..................#',
      '#.......$..?.......#',
      '#...==........==...#',
      '#..................#',
      '#.P..oooooooooo....#',
      '####################',
      '####################'].join('\n');
    SECRET_ROOMS.garden = [
      '####################',
      '#..................#',
      '#..U...o.o.o.o.....#',
      '#......=======.....#',
      '#..................#',
      '#.ooo..........ooo.#',
      '#.====........====.#',
      '#..................#',
      '#.....?M?..?$?.....#',
      '#..==..........==..#',
      '#..................#',
      '#.P.ooooo..ooooo...#',
      '####################',
      '####################'].join('\n');
  }

  // ---- secret doors sit on a raised block, and so does the spot where Kristie comes back
  // out. Enemies walking along the floor bump into the block and turn around instead of
  // walking into her, and she gets a short blink of safety when she pops out.
  function raiseSecretSpots(g) {
    g._raised = true;
    const sec = g.def.secret, lv = g.level;
    if (!sec || g.inRoom) return;
    for (const x of [sec.at, sec.back]) {
      const top = g.standRow(x);                 // the open tile just above the ground
      if (top < 3 || top >= lv.h - 1) continue;  // no ground under it: leave it alone
      if (lv.get(x, top) !== '.' || lv.get(x, top - 1) !== '.' || lv.get(x, top - 2) !== '.') continue;
      lv.set(x, top, 'H');
    }
    if (g.warp && g.warp.kind === 'enter') g.warp.y = g.standRow(sec.at) * TILE;
    // anyone standing where a block just appeared steps up onto it
    for (const p of [g.player, g.p2]) {
      if (!p) continue;
      const tx = Math.floor(p.cx / TILE), ty = Math.floor((p.bottom - 1) / TILE);
      if (lv.isSolid(tx, ty)) p.y = ty * TILE - p.h;
    }
  }
  {
    const upd = Game.prototype.update;
    Game.prototype.update = function (dt, input) {
      if (!this._raised) raiseSecretSpots(this);
      return upd.call(this, dt, input);
    };
    const exit = Game.prototype.exitSecret;
    Game.prototype.exitSecret = function () {
      exit.apply(this, arguments);
      const p = this.player;
      p.hurtT = Math.max(p.hurtT, 1.5);
      // walkers right next to the exit turn and head away
      for (const e of this.enemies) {
        if (e.dead || e.dir === undefined) continue;
        const d = e.cx - p.cx;
        if (Math.abs(d) < 4 * TILE) { e.dir = d < 0 ? -1 : 1; if (e.vx !== undefined) e.vx = Math.abs(e.vx) * e.dir; }
      }
    };
  }

  // ---- World 1 boss: the swoop takes longer and lingers a moment at the bottom, so there's
  // time to line up the stomp.
  {
    const upd = Boss.prototype.update;
    Boss.prototype.update = function (dt) {
      const machine = typeof MachineBoss !== 'undefined' && this instanceof MachineBoss;
      if (this.state !== 'swoop' || this.world !== 1 || this.final || machine) return upd.call(this, dt);
      this.t += dt; this.stateT += dt;
      if (this.hurtT > 0) this.hurtT -= dt;
      if (this.talkT > 0) this.talkT -= dt;
      const dur = [0, 3.0, 2.6, 2.2][this.phase];
      const k = Math.min(1, this.stateT / dur);
      this.x = U.lerp(this.swoopFrom, this.swoopTo, U.easeInOut(k));
      this.y = U.lerp(this.homeY, this.lowY, Math.min(1, Math.sin(k * Math.PI) * 1.2));
      if (k >= 1) this.setState('hover');
    };
  }

  // ---- bouncing off a boss's head always throws you clear to the side. Before, a bounce
  // while he was still blinking from the last stomp sent you straight up and back down onto
  // him, over and over, and you could get stuck riding his hat.
  for (const C of [Boss, typeof MachineBoss !== 'undefined' ? MachineBoss : null]) {
    if (!C || !Object.prototype.hasOwnProperty.call(C.prototype, 'touchPlayer')) continue;
    const tp = C.prototype.touchPlayer;
    C.prototype.touchPlayer = function (p) {
      const falling = p.vy > 0;
      tp.call(this, p);
      if (!falling || p.vy >= 0 || p.dead) return;
      const hb = this.hitbox;
      if (!U.overlap(p, hb) && p.bottom > hb.y + 2) return;
      p.y = Math.min(p.y, hb.y - p.h);
      const side = p.cx < this.cx ? -1 : 1;
      p.vx = side * Math.max(Math.abs(p.vx), 230);
    };
  }
})();
