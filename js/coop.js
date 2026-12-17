'use strict';
// Two-player co-op. Loaded from index.html after the game scripts
// (web and console); a second controller is needed to play.
//
// A second controller plays Zeb, Kristie's gingerbread helper:
//  * press A (or Start) on controller 2 to join, any time; Pause > "Drop Player 2" to leave
//  * the camera follows Kristie; Zeb is kept on screen (the screen edge pushes him along, and
//    if that would push him into a wall, or he drops out of view, he pops back next to Kristie)
//  * if Zeb is defeated he crumbles and pops back in next to Kristie after 3 s; no life lost
//  * Zeb has his own power-ups (cupcake, whisk, lollipop), kept between levels until he crumbles
//  * the two can bounce off each other's heads
//  * short voiced banter (level start, clear, defeats, boss) with speech bubbles; any missing
//    voice clip is skipped and the bubble still shows
// Zeb's art: assets/sprites/zeb_<form>_<pose>_<n>.png like Kristie's; until those exist he is
// drawn in code.
(function () {
  if (typeof Game === 'undefined') return;
  // controller 2: the console runtime hands it over directly; in a browser it is the second
  // connected gamepad (the game itself only reads the first one)
  const pad2State = typeof __pad2State === 'function' ? __pad2State : function () {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let n = 0;
    for (const p of pads) {
      if (!p || !p.connected) continue;
      if (n++ === 0) continue;
      const s = [];
      for (let i = 0; i < 16; i++) s[i] = p.buttons[i] && p.buttons[i].pressed ? 1 : 0;
      s[17] = p.axes[0] || 0; s[18] = p.axes[1] || 0;
      return s;
    }
    return null;
  };
  const now = typeof __now === 'function' ? __now : () => performance.now();

  const Coop = { present: false, joined: false, power: 'small', goneT: 0, toast: null };
  globalThis.Coop = Coop;

  // Zeb's own lives, kept in the save file next to Kristie's. Extra lives are shared: every
  // 1UP either of them earns gives one to each. At 0 Zeb sits out until the next 1UP.
  const freshLives = () => (App.hardcore ? 6 : 5);
  Coop.lives = function () {
    const s = App.save;
    if (!s) return freshLives();
    if (typeof s.zebLives !== 'number') s.zebLives = freshLives();
    return s.zebLives;
  };
  Coop.setLives = function (n) {
    if (!App.save) return;
    App.save.zebLives = Math.max(0, Math.min(99, n));
    if (App.slot >= 0) App.writeSaves();
  };

  // Zeb's art, same layout as Kristie's (see ZEB-ASSETS-ASTRA.md). This file runs before the
  // game loads its images, so adding the names here is enough; missing files are skipped.
  {
    const S = ASSET_LIST.sprites;
    for (const form of ['small', 'big', 'power']) {
      Object.assign(S, { [`zeb_${form}_idle`]: 2, [`zeb_${form}_walk`]: 8, [`zeb_${form}_run`]: 8, [`zeb_${form}_jump`]: 1,
        [`zeb_${form}_fall`]: 1, [`zeb_${form}_skid`]: 1, [`zeb_${form}_cheer`]: 1, [`zeb_${form}_swim`]: 2 });
    }
    S.zeb_small_dead = 1; S.zeb_power_throw = 1; S.zeb_portrait = 1;
  }

  // ---------------------------------------------------------------- player 2 input
  // Same shape as the game's Input (held / pressed / consume), fed by the second controller.
  const P2In = {
    held_: {}, latched: {}, prev: {},
    poll() {
      const s = pad2State();
      Coop.present = !!s;
      if (!s) { this.held_ = {}; this.prev = {}; return; }
      const b = (i) => !!s[i];
      const ax = s[17] || 0, ay = s[18] || 0;
      const st = {
        left: b(14) || ax < -0.4, right: b(15) || ax > 0.4, up: b(12) || ay < -0.5, down: b(13) || ay > 0.5,
        jump: b(0) || b(1), run: b(2) || b(3) || b(6) || b(7), pause: b(9), back: b(8), confirm: b(0) || b(9),
      };
      for (const k in st) {
        if (st[k] && !this.prev[k]) this.latched[k] = true;
        this.held_[k] = st[k];
      }
      this.prev = st;
    },
    held(a) { return !!this.held_[a]; },
    pressed(a) { return !!this.latched[a]; },
    consume(a) { const v = !!this.latched[a]; this.latched[a] = false; return v; },
    endStep() { this.latched = {}; },
  };
  Coop.input = P2In;
  {
    const poll = Input.pollGamepad, end = Input.endStep;
    Input.pollGamepad = function () { P2In.poll(); return poll.apply(this, arguments); };
    Input.endStep = function () { P2In.endStep(); return end.apply(this, arguments); };
  }

  // ---------------------------------------------------------------- voice lines + bubbles
  // who: 'k' Kristie, 'z' Zeb. Files: assets/voice/<id>.mp3 (.wav on the console).
  const LINES = {
    join: [[['z_join_1', 'z', 'Zeb, reporting for duty! This is gonna be fun!']], [['z_join_2', 'z', 'Did somebody order a gingerbread sidekick?']]],
    start: [
      [['k_start_1', 'k', 'Ready, Zeb? Stick close to me!'], ['z_start_1', 'z', 'Like icing on a cookie!']],
      [['k_start_2', 'k', 'There\'s a page out there somewhere. Let\'s go find it!'], ['z_start_2', 'z', 'Race you there!']],
      [['z_start_3', 'z', 'My gumdrop buttons are tingling. Adventure time!'], ['k_start_3', 'k', 'Lead the way, little buddy!']],
      [['k_start_4', 'k', 'Remember: stomp the sour ones, not the spiky ones!'], ['z_start_4', 'z', 'Got it! Spiky bad, stompy good!']],
    ],
    win: [
      [['k_win_1', 'k', 'We did it, Zeb!'], ['z_win_1', 'z', 'Best team in all of Candy Land!']],
      [['z_win_2', 'z', 'High five! Gently... I\'m crunchy.'], ['k_win_2', 'k', 'Gentle high five, I promise!']],
      [['k_win_3', 'k', 'That was sweet teamwork!'], ['z_win_3', 'z', 'The sweetest!']],
    ],
    zdown: [
      [['z_down_1', 'z', 'Oh, crumbs!'], ['k_zdown_1', 'k', 'Zeb! Hang in there!']],
      [['z_down_2', 'z', 'I\'m crumbling!'], ['k_zdown_2', 'k', 'Don\'t worry, you\'ll bounce back!']],
      [['z_down_3', 'z', 'Not my gumdrops!']],
    ],
    zback: [[['z_back_1', 'z', 'Fresh out of the oven!']], [['z_back_2', 'z', 'Did you miss me?']], [['z_back_3', 'z', 'I\'m back, and extra crispy!']]],
    kdown: [[['z_kdown_1', 'z', 'Kristie, no!']], [['z_kdown_2', 'z', 'Hold on, Kristie! We\'ll try again!']]],
    boss: [
      [['k_boss_1', 'k', 'There\'s the Baron! Ready, Zeb?'], ['z_boss_1', 'z', 'Let\'s un-bland this guy!']],
      [['z_boss_2', 'z', 'Jump on his head! I\'m right behind you!']],
    ],
    bounce: [[['z_bounce_1', 'z', 'Thanks for the lift!']], [['k_bounce_1', 'k', 'Hey! Watch the hat!']]],
    zpower: [[['z_power_1', 'z', 'Ooh, I feel extra frosted!']]],
  };
  Coop.LINES = LINES;
  const talk = { queue: [], cur: null, handle: null, t: 0, lastBounce: -99 };
  function say(kind, force) {
    const set = LINES[kind];
    if (!set || !Coop.joined) return;
    if (!force && (talk.cur || talk.queue.length)) return;   // don't talk over each other
    if (force) { if (talk.handle) talk.handle.stop(); talk.queue = []; talk.cur = null; }
    talk.queue = set[Math.floor(Math.random() * set.length)].slice();
  }
  Coop.say = say;
  function talkUpdate(dt) {
    if (talk.cur) {
      talk.t += dt;
      const minT = Math.max(1.4, talk.cur[2].length * 0.055);
      if (talk.t > minT && !(talk.handle && talk.handle.playing())) { talk.cur = null; talk.handle = null; }
      else if (talk.t > 8) { if (talk.handle) talk.handle.stop(); talk.cur = null; talk.handle = null; }
    }
    if (!talk.cur && talk.queue.length) {
      talk.cur = talk.queue.shift(); talk.t = 0;
      talk.handle = AudioSys.voice(talk.cur[0]);
    }
  }

  // ---------------------------------------------------------------- Zeb in a level
  function spawnZeb(g, nearX, nearY) {
    const k = g.kristie;
    const z = new Player(0, 0, g);
    z.isZeb = true;
    if (Coop.power !== 'small') z.setBig(true);
    if (Coop.power === 'power') z.power = 'cookie';
    const x = nearX !== undefined ? nearX : k.cx - 28 * k.facing;
    const y = nearY !== undefined ? nearY : k.bottom;
    z.x = x - z.w / 2; z.y = y - z.h;
    if (Phys.blockedAt(g.level, z.x, z.y, z.w, z.h)) { z.x = k.cx - z.w / 2; z.y = k.bottom - z.h; }
    z.facing = k.facing;
    z.showT = 3;
    g.p2 = z;
    return z;
  }
  function popToKristie(g, z) {
    const k = g.kristie, s = g.safeSpot || { x: k.cx, y: k.bottom };
    g.puff(z.cx, z.y + z.h / 2, '#e3b27a');
    const n = spawnZeb(g, s.x - 26 * k.facing, s.y);   // just behind her, not hidden under her
    n.hurtT = 1.5;
    g.puff(n.cx, n.y + n.h / 2, '#ffffff');
    g.sfx('sprout');
    return n;
  }

  // run fn with Zeb as "the player" (the game's code all talks to game.player) and controller 2
  // as the input, then put Kristie and controller 1 back
  function asZeb(g, fn) {
    const k = g.player, h = Input.held_, l = Input.latched;
    g.player = g.p2; Input.held_ = P2In.held_; Input.latched = P2In.latched;
    try { fn(); } finally { g.player = k; Input.held_ = h; Input.latched = l; }
  }

  function zebDefeated(g, z) {
    z.dead = true; z.deadT = 0; z.vy = -520; z.vx = 0;
    z.power = 'none'; Coop.power = 'small';
    Coop.setLives(Coop.lives() - 1);
    g.zebRespawnT = 3;
    g.sfx('powerdown');
    for (let i = 0; i < 10; i++) g.particle(z.cx, z.y + z.h / 2, (Math.random() - 0.5) * 260, -Math.random() * 300, 0.9, i % 3 ? '#c98a4b' : '#ffffff', 5, { grav: 1200 });
    say('zdown', true);
    if (Coop.lives() <= 0) Coop.toast = { text: 'Zeb is out of lives! Any extra life brings him back.', t: 4 };
  }

  // hazards update once a step (for Kristie); this only checks whether they hit Zeb
  function zebHazards(g, z) {
    for (const h of g.hazards) {
      if (h.kind === 'shock') {
        const d = Math.abs(z.cx - h.x);
        if (d > h.r - 24 && d < h.r + 8 && z.onGround && !z.dead) g.hurtPlayer();
      } else if (h.kind === 'wave') {
        if (U.overlap(z, { x: h.x - 18, y: h.y - 34, w: 36, h: 34 }) && !z.dead) g.hurtPlayer();
      }
    }
  }

  // keep Zeb inside the view, Mario style
  function keepOnScreen(g, z) {
    const cam = g.cam, L = cam.x, R = cam.x + cam.w - z.w;
    let nx = z.x;
    if (nx < L) nx = L; else if (nx > R) nx = R;
    if (nx !== z.x) {
      if (Phys.blockedAt(g.level, nx, z.y, z.w, z.h)) return popToKristie(g, z);   // squeezed
      z.x = nx; if ((z.vx < 0 && nx === L) || (z.vx > 0 && nx === R)) z.vx = 0;
    }
    // dropped below the view (but not off the level: that's a fall)
    if (z.y > cam.y + cam.h + 40 && z.y < g.level.pxH) return popToKristie(g, z);
    return z;
  }

  // landing on the other player's head gives a bounce
  function headBounce(g, k, z) {
    if (k.dead || z.dead || k.frozen) return;
    for (const [a, b] of [[z, k], [k, z]]) {
      if (a.vy > 0 && a.prevY + a.h <= b.y + 6 && U.overlap(a, b)) {
        a.y = b.y - a.h;
        a.vy = -(PHYS.stompBounce * 1.05);
        a.jumping = false;
        g.sfx('spring');
        if (a === z && globalThis.Trophies) Trophies.earn('hat');
        if (a === z && g.t - talk.lastBounce > 40 && Math.random() < 0.5) { talk.lastBounce = g.t; say('bounce'); }   // Zeb landing on Kristie's hat
      }
    }
  }

  function coopStep(g, dt) {
    if (!g.kristie) g.kristie = g.player;
    const k = g.kristie;
    if (!g.p2 && Coop.lives() <= 0) return;   // out of lives: sits out until a 1UP
    if (!g.p2) {
      spawnZeb(g);
      if (g.t < 2 && !g.startTalked) { g.startTalked = true; say('start'); }
    }
    let z = g.p2;
    if (g.freezeT > 0) return;
    if (g.state === 'dying') {   // Kristie is down: Zeb stops where he is (but doesn't hang in the air)
      z.frozen = true;
      if (z.dead) z.update(dt, P2In); else asZeb(g, () => z.update(dt, P2In));
      return;
    }
    if (k.onGround && !k.dead && !k.inWater) g.safeSpot = { x: k.cx, y: k.bottom };
    if (g.state === 'clear') { asZeb(g, () => z.update(dt, P2In)); return; }
    if (g.state !== 'play') return;
    if (z.dead) {
      z.update(dt, P2In);
      g.zebRespawnT -= dt;
      if (g.zebRespawnT <= 0 && Coop.lives() > 0) { popToKristie(g, z); say('zback'); }
      return;
    }
    if (z.showT > 0) z.showT -= dt;
    const wasPower = z.power, wasBig = z.big;
    asZeb(g, () => {
      z.update(dt, P2In);
      if (g.p2 !== z || z.dead) return;
      const gy = g.goal && g.goal.drop !== undefined ? g.goal.y : undefined;
      g.interact();
      if (gy !== undefined && g.goal) g.goal.y = gy;   // the dropping page falls once a step, not twice
      zebHazards(g, z);
      const b = g.boss;
      if (b && b.state !== 'wait' && b.state !== 'gone' && !z.dead) b.touchPlayer(z);
    });
    z = g.p2;
    if (z.dead) return;
    if ((z.power === 'cookie' && wasPower !== 'cookie') || (z.big && !wasBig)) say('zpower');
    Coop.power = z.power === 'cookie' ? 'power' : z.big ? 'big' : 'small';
    if (g.state === 'play') { z = keepOnScreen(g, z); headBounce(g, k, z); }
    // controller 2's Start pauses too
    if (P2In.pressed('pause') && g.state === 'play' && g.app.screen instanceof PlayScreen) g.app.pause();
  }

  const P = Game.prototype;
  {
    const update = P.update;
    P.update = function (dt, input) {
      if (!this.kristie) this.kristie = this.player;
      update.call(this, dt, input);
      if (Coop.joined) coopStep(this, dt);
      else if (this.p2) { this.puff(this.p2.cx, this.p2.y + this.p2.h / 2, '#e3b27a'); this.p2 = null; }
    };
    // Zeb being defeated never ends the level
    const kill = P.killPlayer;
    P.killPlayer = function (why) {
      if (this.player && this.player.isZeb) { if (!this.player.dead && this.state === 'play') zebDefeated(this, this.player); return; }
      const was = this.state;
      kill.call(this, why);
      if (Coop.joined && was === 'play' && this.state === 'dying') say('kdown', true);
    };
    const clear = P.levelClear;
    P.levelClear = function () {
      const was = this.state;
      const k = this.kristie || this.player;
      clear.call(this);
      if (was === 'play' && this.state === 'clear' && this.p2) {
        k.frozen = true; k.starT = 0;
        if (this.p2.dead && Coop.lives() > 0) popToKristie(this, this.p2);
        this.p2.frozen = true; this.p2.starT = 0;
        say('win', true);
      }
    };
    // extra lives are shared: a 1UP from either player gives Zeb one too (and brings him back
    // if he was out). Hardcore has no extra lives, for either of them.
    const oneUp = P.oneUp;
    P.oneUp = function (x, y) {
      oneUp.call(this, x, y);
      if (!Coop.joined || this.app.hardcore) return;
      const was = Coop.lives();
      Coop.setLives(was + 1);
      const z = this.p2;
      if (z && !z.dead) this.popups.push(new Popup('1UP', z.cx, z.y - 8, '#b6ff9a'));
      if (was <= 0 && z && z.dead && this.state === 'play') { popToKristie(this, z); say('zback'); }
    };
    // each player can have two cookies in the air
    P.throwCookie = function (p) {
      if (this.cookies.filter(c => c.owner === p).length >= 2) return false;
      const c = new Cookie(this, p.cx - 7 + p.facing * 10, p.y + (p.big ? 18 : 8), p.facing);
      c.owner = p;
      this.cookies.push(c);
      this.sfx('throw');
      return true;
    };
    // secret rooms: Zeb comes along
    for (const m of ['enterSecret', 'exitSecret']) {
      const f = P[m];
      P[m] = function () { f.apply(this, arguments); if (this.p2) { const k = this.kristie || this.player; spawnZeb(this, k.cx, k.bottom).hurtT = 1; } };
    }
    // the boss shows up
    const ub = P.updateBoss;
    P.updateBoss = function (dt) {
      const before = this.bossActive;
      ub.call(this, dt);
      if (!before && this.bossActive && Coop.joined) say('boss', true);
    };
    // draw Zeb just behind Kristie, plus the speech bubble
    const dp = P.drawPlayer;
    P.drawPlayer = function (ctx, p) {
      const z = this.p2;
      if (z && p === (this.kristie || p) && !p.isZeb) {
        if (!(z.dead && z.y > this.cam.y + this.cam.h + 50)) drawZeb(this, ctx, z);
      }
      dp.call(this, ctx, p);
      if (z && !p.isZeb) drawBubble(this, ctx);
    };
  }

  // ---------------------------------------------------------------- drawing Zeb
  function drawZeb(g, ctx, z) {
    if (z.hurtT > 0 && Math.floor(z.hurtT * 20) % 2 === 0) return;
    const pose = z.pose();
    const form = z.power === 'cookie' ? 'power' : z.big ? 'big' : 'small';
    let key = `zeb_${form}_${pose === 'dead' && form !== 'small' ? 'fall' : pose}`;
    if (pose === 'run' && Math.abs(z.vx) < 235 && Art.frameCount(`zeb_${form}_walk`) > 0) key = `zeb_${form}_walk`;
    const frames = Math.max(1, Art.frameCount(key));
    let frame = 0;
    if (pose === 'run') frame = Math.floor(z.runPhase) % frames;
    else if (pose === 'idle') frame = Math.floor(g.t * 2) % 2;
    else if (pose === 'swim') frame = z.swimStroke > 0 ? 1 : 0;
    const w = z.big ? 40 : 32, h = z.big ? 66 : 42;
    const o = { pose, big: z.big, power: z.power === 'cookie', phase: z.runPhase / 8, t: g.t, rainbow: z.starT > 0 };
    if (!Art.sprite(ctx, key, frame % frames, z.cx, z.bottom + 1, w, h, z.facing < 0, null)) {
      ctx.save(); ctx.translate(z.cx, z.bottom + 1); if (z.facing < 0) ctx.scale(-1, 1);
      zebFigure(ctx, o);
      ctx.restore();
    }
    if (z.starT > 0 && Math.random() < 0.5) g.particle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 0, -40, 0.4, `hsl(${Math.random() * 360},90%,70%)`, 3, { grav: 0 });
    // "2" marker over his head for a moment after he (re)appears
    if (z.showT > 0 && !z.dead) {
      const y = z.y - 14 + Math.sin(g.t * 6) * 2;
      ctx.globalAlpha = Math.min(1, z.showT);
      ctx.fillStyle = '#4caf50';
      ctx.beginPath(); ctx.moveTo(z.cx - 6, y - 6); ctx.lineTo(z.cx + 6, y - 6); ctx.lineTo(z.cx, y + 2); ctx.closePath(); ctx.fill();
      Art.text(ctx, 'P2', z.cx, y - 14, 11, { color: '#ffffff', stroke: '#2e7d32', strokeWidth: 3, shadow: false });
      ctx.globalAlpha = 1;
    }
  }

  // Zeb, drawn in code (used until zeb_* art exists). Bottom-centre at (0,0), facing right.
  function zebFigure(ctx, o) {
    const pose = o.pose || 'idle', s = o.big ? 1.6 : 1, ph = o.phase || 0, t = o.t || 0;
    const dough = o.rainbow ? `hsl(${(t * 600) % 360},80%,62%)` : '#c98a4b';
    const doughDark = o.rainbow ? `hsl(${(t * 600 + 30) % 360},70%,48%)` : '#a5683a';
    const icing = o.power ? '#8ff0cf' : '#ffffff';
    let legA = 0, legB = 0, armA = 0, armB = 0, bob = 0, lean = 0;
    if (pose === 'run') { legA = Math.sin(ph * Math.PI * 2) * 0.7; legB = -legA; armA = -legA * 0.8; armB = legA * 0.8; bob = Math.abs(Math.sin(ph * Math.PI * 2)) * 1.2; lean = 0.06; }
    else if (pose === 'jump') { legA = -0.6; legB = 0.5; armA = -2.4; armB = 0.6; }
    else if (pose === 'fall') { legA = 0.35; legB = -0.35; armA = -1.2; armB = 1.2; }
    else if (pose === 'skid') { legA = 0.6; legB = 0.4; armA = -0.9; armB = -0.6; lean = -0.15; }
    else if (pose === 'throw') { armA = -1.6; armB = 0.6; }
    else if (pose === 'cheer') { armA = -2.7; armB = -2.7; bob = Math.abs(Math.sin(t * 9)) * 3; }
    else if (pose === 'swim') { legA = Math.sin(ph * 6) * 0.5; legB = -legA; armA = -1.2 + Math.sin(ph * 6) * 0.8; armB = -armA; }
    else if (pose === 'dead') { armA = -2.6; armB = -2.6; }
    else bob = Math.sin(t * 3) * 0.6;
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(0, -bob);
    ctx.rotate(lean);
    const legLen = 8, hipY = -legLen, bodyH = 12, headR = 8;
    const limb = (x, y, ang, len, col) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.fillStyle = col; Art.rr(ctx, -3, -1, 6, len + 2, 3); ctx.fill();
      ctx.strokeStyle = icing; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-2.4, len - 1.5); ctx.lineTo(-0.8, len - 3); ctx.lineTo(0.8, len - 1.5); ctx.lineTo(2.4, len - 3); ctx.stroke();
      if (o.power && len < 9) Art.circle(ctx, 0, len + 0.5, 3.2, '#ff3d3d');   // oven mitts
      ctx.restore();
    };
    limb(2.8, hipY, legB, legLen - 1, doughDark);
    limb(-2.8, hipY, legA, legLen - 1, dough);
    limb(6, hipY - bodyH + 3, armB, 8, doughDark);
    // body
    ctx.fillStyle = dough; Art.rr(ctx, -7, hipY - bodyH, 14, bodyH + 2, 6); ctx.fill();
    Art.circle(ctx, 0, hipY - bodyH + 4, 2.1, '#ff5fa2');   // gumdrop buttons
    Art.circle(ctx, 0, hipY - 3, 2.1, '#7ed957');
    // mint scarf
    ctx.fillStyle = '#3fbf8f'; Art.rr(ctx, -7, hipY - bodyH - 1.5, 14, 3.6, 1.8); ctx.fill();
    ctx.save(); ctx.translate(-5, hipY - bodyH + 1); ctx.rotate(0.5 + Math.sin(t * 8) * 0.15);
    Art.rr(ctx, -1.6, 0, 3.4, 6, 1.5); ctx.fill(); ctx.restore();
    limb(-6, hipY - bodyH + 3, armA, 8, dough);
    // head
    const hy = hipY - bodyH - headR + 1.5;
    Art.circle(ctx, 0, hy, headR, dough);
    ctx.strokeStyle = icing; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(0, hy, headR - 1.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();   // icing trim
    if (pose === 'dead') {
      ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 1.3;
      for (const ex of [1.2, 5.2]) { ctx.beginPath(); ctx.moveTo(ex - 1.5, hy - 1.5); ctx.lineTo(ex + 1.5, hy + 1.5); ctx.moveTo(ex + 1.5, hy - 1.5); ctx.lineTo(ex - 1.5, hy + 1.5); ctx.stroke(); }
      Art.circle(ctx, 3.2, hy + 4.2, 1.5, '#5a2a1a');
    } else {
      Art.circle(ctx, 1.4, hy - 0.5, 1.5, '#3a1a10'); Art.circle(ctx, 5.4, hy - 0.5, 1.5, '#3a1a10');
      Art.circle(ctx, 1.9, hy - 1, 0.5, '#ffffff'); Art.circle(ctx, 5.9, hy - 1, 0.5, '#ffffff');
      ctx.globalAlpha = 0.55; Art.circle(ctx, -0.8, hy + 2.4, 1.6, '#ff7eb6'); Art.circle(ctx, 7.2, hy + 2.4, 1.4, '#ff7eb6'); ctx.globalAlpha = 1;
      ctx.strokeStyle = icing; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(3.4, hy + 2, 2.6, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    ctx.restore();
  }
  Coop.zebFigure = zebFigure;

  function drawBubble(g, ctx) {
    const c = talk.cur;
    if (!c) return;
    const who = c[1] === 'z' ? g.p2 : (g.kristie || g.player);
    if (!who) return;
    const text = c[2];
    const w = Math.min(g.cam.w - 12, Art.textWidth(ctx, text, 12, 600) + 22);
    const x = U.clamp(who.cx - w / 2, g.cam.x + 6, g.cam.x + g.cam.w - w - 6);
    const y = Math.max(g.cam.y + 56, who.y - 40);
    ctx.globalAlpha = Math.min(1, talk.t * 6);
    ctx.fillStyle = c[1] === 'z' ? '#fff3df' : '#ffffff';
    Art.rr(ctx, x, y, w, 24, 11); ctx.fill();
    ctx.strokeStyle = c[1] === 'z' ? '#a5683a' : '#c2407e'; ctx.lineWidth = 2; ctx.stroke();
    const tx = U.clamp(who.cx, x + 12, x + w - 12);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath(); ctx.moveTo(tx - 5, y + 24); ctx.lineTo(tx + 5, y + 24); ctx.lineTo(tx, y + 31); ctx.closePath(); ctx.fill();
    Art.text(ctx, text, x + w / 2, y + 12, 12, { color: '#5a2a3a', shadow: false, weight: 600 });
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- joining, HUD, menus
  function join() {
    Coop.joined = true; Coop.goneT = 0;
    AudioSys.sfx('oneup');
    Coop.toast = { text: 'Zeb joined the game!', t: 2.5 };
    say('join', true);
  }
  function leave(msg) {
    Coop.joined = false;
    talk.queue = []; if (talk.handle) talk.handle.stop(); talk.cur = null;
    Coop.toast = { text: msg || 'Zeb left the game', t: 2.5 };
  }
  Coop.join = join; Coop.leave = leave;

  {
    const upd = App.update;
    App.update = function (dt) {
      if (!Coop.joined && Coop.present && (P2In.pressed('confirm') || P2In.pressed('jump') || P2In.pressed('pause'))) {
        const s = this.screen;
        // join from any screen except while a level is fading or a menu is open over the level
        if (!(s instanceof OverlayMenu)) { join(); P2In.latched = {}; }
      }
      if (Coop.joined) {
        if (!Coop.present) { Coop.goneT += dt; if (Coop.goneT > 2) leave('Controller 2 disconnected'); } else Coop.goneT = 0;
      }
      talkUpdate(dt);
      if (Coop.toast) { Coop.toast.t -= dt; if (Coop.toast.t <= 0) Coop.toast = null; }
      return upd.call(this, dt);
    };
    const ren = App.render;
    App.render = function () {
      ren.call(this);
      const ctx = this.ctx, W = this.viewW, H = this.viewH;
      let text = null, alpha = 1;
      if (Coop.toast) { text = Coop.toast.text; alpha = Math.min(1, Coop.toast.t * 3); }
      else if (Coop.present && !Coop.joined && (this.screen instanceof MapScreen || this.screen instanceof TitleScreen ||
               (this.screen instanceof PlayScreen && this.screen.game.t < 6))) {
        text = 'Controller 2: press A to play as Zeb!'; alpha = 0.75 + Math.sin(now() / 300) * 0.25;
      }
      if (!text) return;
      ctx.save(); ctx.setTransform(this.S, 0, 0, this.S, 0, 0);
      ctx.globalAlpha = alpha;
      const w = Art.textWidth(ctx, text, 14, 700) + 30, y = this.screen instanceof MapScreen ? 84 : H - 44;
      ctx.fillStyle = '#fff3df'; Art.rr(ctx, W / 2 - w / 2, y, w, 28, 13); ctx.fill();
      ctx.strokeStyle = '#a5683a'; ctx.lineWidth = 2; ctx.stroke();
      Art.text(ctx, text, W / 2, y + 14, 14, { color: '#6b3a1e', shadow: false, weight: 700 });
      ctx.restore();
    };
    // Kristie's game over: Zeb's lives start fresh along with hers
    const gameOver = App.applyGameOver;
    App.applyGameOver = function () {
      const info = gameOver.apply(this, arguments);
      Coop.setLives(freshLives());
      return info;
    };
    // level intro card: Zeb's lives next to Kristie's
    const intro = LevelIntroScreen.prototype.render;
    LevelIntroScreen.prototype.render = function (ctx) {
      intro.call(this, ctx);
      if (!Coop.joined) return;
      const app = this.app, W = app.viewW, H = app.viewH;
      ctx.save(); ctx.setTransform(app.S, 0, 0, app.S, 0, 0);
      ctx.save(); ctx.translate(W / 2 + 120, H * 0.68); ctx.scale(1.6, 1.6);
      if (!Art.sprite(ctx, 'zeb_small_idle', Math.floor(this.t * 2) % 2, 0, 0, 32, 42, false, null)) zebFigure(ctx, { pose: 'idle', t: this.t });
      ctx.restore();
      Art.text(ctx, '×  ' + Coop.lives(), W / 2 + 180, H * 0.62, 30, { stroke: Coop.lives() > 0 ? '#2e7d32' : '#7a1f4f', strokeWidth: 6 });
      ctx.restore();
    };
    // Pause menu: drop player 2
    const pause = App.pause;
    App.pause = function () {
      pause.call(this);
      const m = this.screen;
      if (Coop.joined && m instanceof OverlayMenu && m.menu) {
        const items = m.menu.items, i = items.findIndex(it => it.label === 'Options');
        items.splice(i >= 0 ? i : items.length - 1, 0, { label: 'Drop Player 2', action: () => { leave(); m.onBack(); } });
      }
    };
    // HUD: little Zeb head next to the candy count
    const hud = HUD.render;
    HUD.render = function (ctx, game, viewW) {
      hud.call(this, ctx, game, viewW);
      if (!Coop.joined) return;
      const z = game.p2;
      ctx.save();
      ctx.translate(196, 33); ctx.scale(0.8, 0.8);
      if (!Art.sprite(ctx, 'zeb_portrait', 0, 0, 0, 30, 30, false, null)) zebFigure(ctx, { pose: 'idle', t: 0 });
      ctx.restore();
      Art.text(ctx, '×' + Coop.lives(), 214, 23, 20, { align: 'left', stroke: '#2e7d32', strokeWidth: 4 });
    };
  }
})();
