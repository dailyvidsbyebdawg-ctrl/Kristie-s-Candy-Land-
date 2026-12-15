'use strict';
// Baron Von Bland in his flying Bland-O-Copter.

class Boss {
  constructor(game, tx, ty, opts) {
    opts = opts || {};
    this.game = game;
    this.final = !!opts.final;
    this.world = opts.world || 1;
    this.w = 84; this.h = 70;
    this.homeY = 3 * TILE;
    this.x = tx * TILE - this.w / 2;
    this.y = this.homeY;
    this.maxHp = this.final ? 12 : this.world >= 4 ? 9 : 6;
    this.hp = this.maxHp;
    this.state = 'wait';   // wait | intro | hover | windup | swoop | rise | hurt | defeated | gone
    this.t = 0;
    this.stateT = 0;
    this.dir = -1;
    this.hurtT = 0;
    this.dropT = 2.5;
    this.arenaL = 0; this.arenaR = 0;
    this.swoopFrom = 0; this.swoopTo = 0;
    this.lowY = 0;
    this.active = false;
    this.shake = 0;
    this.talk = '';
    this.talkT = 0;
  }
  get cx() { return this.x + this.w / 2; }
  get phase() {
    const f = this.hp / this.maxHp;
    const p = f > 0.67 ? 1 : f > 0.34 ? 2 : 3;
    return p;
  }

  setArena(l, r, groundY) {
    this.arenaL = l; this.arenaR = r;
    this.lowY = groundY - this.h - 40; // low enough to stomp on
  }

  say(text, t) { this.talk = text; this.talkT = t || 2.2; }

  update(dt) {
    this.t += dt; this.stateT += dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.talkT > 0) this.talkT -= dt;
    const p = this.game.player;
    const speed = [0, 120, 160, 210][this.phase] * (1 + (this.world - 1) * 0.06);
    switch (this.state) {
      case 'wait':
        return;
      case 'intro':
        this.y = U.lerp(-120, this.homeY, U.easeOutCubic(Math.min(1, this.stateT / 1.6)));
        if (this.stateT > 2.6) this.setState('hover');
        break;
      case 'hover': {
        this.x += this.dir * speed * dt;
        if (this.x < this.arenaL + 10) this.dir = 1;
        if (this.x + this.w > this.arenaR - 10) this.dir = -1;
        this.y = this.homeY + Math.sin(this.t * 2.2) * 10;
        this.dropT -= dt;
        if (this.dropT <= 0) {
          this.dropT = [0, 2.6, 2.0, 1.6][this.phase];
          const blobs = this.game.enemies.filter(e => e.kind === 'gruel' && !e.dead).length;
          if (blobs < 2 + this.phase) {
            this.game.spawnGruel(this.cx - 13, this.y + this.h - 10);
          } else if (this.phase >= 2) {
            this.game.bossShot(this.cx, this.y + this.h - 10, p.cx);
          }
        }
        // final battle: from phase 2 the Bland-O-Matic also sends a gruel wave along the floor
        if (this.final && this.phase >= 2) {
          this.waveT = (this.waveT === undefined ? 2 : this.waveT) - dt;
          if (this.waveT <= 0) { this.waveT = this.phase >= 3 ? 3.6 : 5; this.game.gruelWave(this.cx < (this.arenaL + this.arenaR) / 2 ? 1 : -1, this.cx); }
        }
        if (this.stateT > [0, 5.5, 4.5, 3.6][this.phase]) this.setState('windup');
        break;
      }
      case 'windup':
        this.shake = 3;
        if (this.stateT > 0.8) {
          this.shake = 0;
          this.swoopFrom = this.x;
          this.swoopTo = p.cx < (this.arenaL + this.arenaR) / 2 ? this.arenaL + 20 : this.arenaR - this.w - 20;
          if (Math.abs(this.swoopTo - this.x) < 160) {
            this.swoopTo = this.swoopTo === this.arenaL + 20 ? this.arenaR - this.w - 20 : this.arenaL + 20;
          }
          this.setState('swoop');
          this.game.sfx('swoop');
        }
        break;
      case 'swoop': {
        const dur = [0, 2.4, 2.0, 1.7][this.phase];
        const k = Math.min(1, this.stateT / dur);
        this.x = U.lerp(this.swoopFrom, this.swoopTo, U.easeInOut(k));
        this.y = U.lerp(this.homeY, this.lowY, Math.sin(k * Math.PI));
        if (k >= 1) this.setState('hover');
        break;
      }
      case 'hurt':
        this.y -= 120 * dt;
        if (this.y < this.homeY) this.y = this.homeY;
        if (this.stateT > 1.2) this.setState('hover');
        break;
      case 'flee':
        this.y -= 220 * dt;
        this.x += 120 * dt;
        if (this.stateT > 2.4) { this.state = 'gone'; this.game.bossFled(); }
        break;
      case 'defeated':
        this.y += 160 * dt;
        this.x += Math.sin(this.t * 20) * 1.5;
        if (Math.random() < 0.3) this.game.puff(this.x + Math.random() * this.w, this.y + Math.random() * this.h, '#bbbbbb');
        if (this.y > this.lowY + 60) {
          this.y = this.lowY + 60;
          if (this.stateT > 2.5) { this.state = 'gone'; this.game.bossDefeated(); }
        }
        break;
    }
  }

  setState(s) { this.state = s; this.stateT = 0; }

  // Head (Baron's hat area) is the weak spot from above
  get hitbox() { return { x: this.x + 8, y: this.y + 10, w: this.w - 16, h: this.h - 10 }; }

  damage(n) {
    if (this.hurtT > 0 || this.state === 'defeated' || this.state === 'flee' || this.state === 'gone' || this.state === 'intro') return false;
    this.hp -= n;
    this.hurtT = n >= 3 ? 1.4 : 0.35;
    this.game.sfx('bossHit');
    if (this.hp <= 0) {
      this.hp = 0;
      if (this.final) {
        this.setState('defeated');
        this.say('Nooo! My beautiful bland machine!', 3);
        this.game.bossFalling();
      } else {
        this.setState('flee');
        const flee = ['Bah! You haven\'t seen the last of me!', 'Keep your silly page! I have plenty more!', 'This isn\'t over, baker!', 'Next time, everything will be BLAND!', 'Grr! Retreat! Retreat!'];
        this.say(flee[(this.world - 1) % flee.length], 3);
        this.game.bossFalling();
      }
    } else if (n >= 3) {
      this.setState('hurt');
      const lines = ['Ouch! My suit is wrinkled!', 'Stop that, you sugary nuisance!', 'Grr... why won\'t you quit?!'];
      this.say(lines[Math.max(0, Math.round((this.maxHp - this.hp) / 3) - 1) % 3]);
    }
    return true;
  }

  hitByCookie(c) {
    if (!this.active || this.state === 'wait' || this.state === 'gone' || this.state === 'flee' || this.state === 'defeated') return false;
    if (!U.overlap(c, this.hitbox)) return false;
    if (this.damage(1)) this.game.addScore(100, c.x, c.y);
    return true;
  }

  // Called by game for player contact
  touchPlayer(p) {
    if (!this.active || this.state === 'wait' || this.state === 'defeated' || this.state === 'flee' || this.state === 'gone' || this.state === 'intro') return;
    const hb = this.hitbox;
    if (!U.overlap(p, hb)) return;
    const fromAbove = p.vy > 0 && p.prevY + p.h <= hb.y + 22;
    if (fromAbove && this.hurtT <= 0) {
      this.damage(3);
      p.vy = -PHYS.stompBounceHeld;
      this.game.addScore(1000, this.cx, this.y);
    } else if (fromAbove) {
      p.vy = -PHYS.stompBounce;
    } else if (p.starT > 0) {
      if (this.damage(1)) p.vx = p.cx < this.cx ? -200 : 200;
    } else {
      this.game.hurtPlayer();
    }
  }
}

if (typeof module !== 'undefined') module.exports = { Boss };

// ---------------------------------------------------------------- unique castle machines
// Each castle has its own Bland machine with its own attack pattern and weak moment.
//   tank   (2-4) Fudge-Pump Tank: drives and lobs fudge; charges, crashes into a wall -> stunned
//   blimp  (3-4) Meringue Blimp: floats high dropping taffy bats; dives low -> stompable
//   walker (4-4) Freeze Walker: leaps, lands with a shockwave + icicle rain -> stunned
//   cannon (5-4) Gumball Cannon: fires bouncing gumball volleys, overheats -> stompable
// The final battle (6-4) is the copter with an extra gruel-wave attack.
const MACHINE = {
  tank:   { w: 116, h: 66, hp: 6, intro: 'Behold my Fudge-Pump Tank! Try not to get sticky!' },
  blimp:  { w: 124, h: 72, hp: 6, intro: 'From my Meringue Blimp, I rule the skies! Bats, attack!' },
  walker: { w: 92, h: 98, hp: 9, intro: 'My Freeze Walker will put your sweets on ice!' },
  cannon: { w: 104, h: 74, hp: 9, intro: 'Gumballs! Thousands of them! Fire!' },
};

class MachineBoss extends Boss {
  constructor(game, tx, ty, opts) {
    super(game, tx, ty, opts);
    this.type = opts.type;
    const m = MACHINE[this.type];
    this.w = m.w; this.h = m.h;
    this.maxHp = this.hp = m.hp;
    this.introLine = m.intro;
    this.vy = 0;
    this.actT = 0;
    this.shots = 0;
    this.side = 1;
  }
  setArena(l, r, groundY) {
    super.setArena(l, r, groundY);
    this.groundY = groundY;
    this.lowY = groundY - this.h - 36;
  }
  get speedMul() { return [0, 1, 1.25, 1.5][this.phase]; }

  // ---- attack animation: windup 0.18s, charge 0.20s, release 0.13s, recovery 0.19s.
  // The projectile appears as recovery begins (0.51s), from the spot where the art shows it.
  startAttack(release) { this.anim = { t: 0, release, fired: false }; }
  updateAnim(dt) {
    const a = this.anim;
    if (!a) return;
    a.t += dt;
    if (!a.fired && a.t >= 0.51) { a.fired = true; if (a.release) a.release(); }
    if (a.t >= 0.7) this.anim = null;
  }
  attackFrame() { const t = this.anim ? this.anim.t : 0; return t < 0.18 ? 0 : t < 0.38 ? 1 : t < 0.51 ? 2 : 3; }
  // a point given in the left-facing art's own units (draw size = hitbox + 12) -> world position
  releasePoint(px, py) {
    const dw = this.w + 12, dh = this.h + 12;
    const left = this.cx - dw / 2, top = this.y + this.h - dh;
    return { x: this.dir > 0 ? left + dw - px : left + px, y: top + py };
  }
  damage(n) {
    const hit = super.damage(n);
    if (hit) this.anim = null;   // an interrupted attack never fires
    return hit;
  }
  // can she hurt it by stomping right now?
  vulnerable() {
    if (this.type === 'tank' || this.type === 'walker' || this.type === 'cannon') return this.state === 'stunned';
    if (this.type === 'blimp') return this.state === 'dive';
    return true;
  }
  get hitbox() { return { x: this.x + 6, y: this.y + 6, w: this.w - 12, h: this.h - 6 }; }

  update(dt) {
    this.t += dt; this.stateT += dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.talkT > 0) this.talkT -= dt;
    if (this.state === 'wait') return;
    this.updateAnim(dt);
    if (this.state === 'flee' || this.state === 'defeated') {
      // leave the screen like the copter does
      if (this.state === 'flee') {
        this.y -= 260 * dt; this.x += 140 * dt;
        if (this.stateT > 2.4) { this.state = 'gone'; this.game.bossFled(); }
      }
      return;
    }
    const g = this.game, p = g.player;
    const ground = this.groundY - this.h;
    const L = this.arenaL + 6, R = this.arenaR - this.w - 6;
    if (this.state === 'intro') {
      // drops in from the sky
      const k = Math.min(1, this.stateT / 1.4);
      const restY = this.type === 'blimp' ? this.homeY : ground;
      this.y = U.lerp(-140, restY, U.easeOutCubic(k));
      if (this.stateT > 2.6) { this.setState(this.type === 'cannon' ? 'volley' : 'move'); g.shake = this.type === 'blimp' ? 0 : 0.3; }
      return;
    }
    if (this.state === 'hurt') {
      // short flinch, then straight back to it
      if (this.type === 'blimp') this.y = Math.max(this.homeY, this.y - 160 * dt);
      if (this.stateT > 1.0) this.setState(this.type === 'cannon' ? 'move' : 'move');
      return;
    }
    switch (this.type) {
      case 'tank': this.tank(dt, p, ground, L, R); break;
      case 'blimp': this.blimp(dt, p, L, R); break;
      case 'walker': this.walker(dt, p, ground, L, R); break;
      case 'cannon': this.cannon(dt, p, ground, L, R); break;
    }
  }

  tank(dt, p, ground, L, R) {
    const g = this.game;
    this.y = ground;
    if (this.state === 'move') {
      this.x += this.dir * 110 * this.speedMul * dt;
      if (this.x < L) { this.x = L; this.dir = 1; }
      if (this.x > R) { this.x = R; this.dir = -1; }
      this.actT -= dt;
      if (this.actT <= 0 && !this.anim) {
        this.actT = 1.9 / this.speedMul;
        this.startAttack(() => { const r = this.releasePoint(9, 27); g.bossLob(r.x, r.y, g.player.cx, 'fudge', 0); });
      }
      if (this.stateT > 3.6) { this.setState('windup'); this.dir = p.cx < this.cx ? -1 : 1; }
    } else if (this.state === 'windup') {
      this.shake = 2;
      if (this.stateT > 0.7) { this.shake = 0; this.setState('charge'); g.sfx('swoop'); }
    } else if (this.state === 'charge') {
      this.x += this.dir * 330 * this.speedMul * dt;
      if (this.x < L || this.x > R) {
        this.x = U.clamp(this.x, L, R);
        this.setState('stunned'); g.shake = 0.5; g.sfx('bump');
        g.puff(this.dir > 0 ? this.x + this.w : this.x, this.y + 20, '#ffffff');
      }
    } else if (this.state === 'stunned') {
      if (Math.random() < 0.2) g.puff(this.x + Math.random() * this.w, this.y, '#cccccc');
      if (this.stateT > 2.4) { this.dir = -this.dir; this.setState('move'); }
    }
  }

  blimp(dt, p, L, R) {
    const g = this.game;
    if (this.state === 'move') {
      this.x += this.dir * 90 * this.speedMul * dt;
      if (this.x < L) this.dir = 1;
      if (this.x > R) this.dir = -1;
      this.y = this.homeY + Math.sin(this.t * 1.6) * 12;
      this.actT -= dt;
      if (this.actT <= 0) {
        this.actT = 2.8 / this.speedMul;
        const bats = g.enemies.filter(e => e.kind === 'taffybat' && !e.dead).length;
        if (bats < 2 + this.phase) this.startAttack(() => { const r = this.releasePoint(49, 79); g.spawnBat(r.x, r.y - 10); });
      }
      if (this.stateT > 5.2 / this.speedMul) { this.setState('descend'); g.sfx('swoop'); }
    } else if (this.state === 'descend') {
      this.y = U.lerp(this.homeY, this.lowY, U.easeInOut(Math.min(1, this.stateT / 1.1)));
      if (this.stateT > 1.1) this.setState('dive');
    } else if (this.state === 'dive') {
      // hangs low, puffing: this is the moment to stomp it
      this.y = this.lowY + Math.sin(this.t * 5) * 4;
      if (this.stateT > 0.4 && this.shots < 2 && this.stateT > 0.4 + this.shots * 0.7) { this.shots++; g.bossLob(this.cx, this.y + this.h - 10, this.shots % 2 ? this.cx - 220 : this.cx + 220, 'gumball', 1); }
      if (this.stateT > 2.6) { this.shots = 0; this.setState('ascend'); }
    } else if (this.state === 'ascend') {
      this.y = U.lerp(this.lowY, this.homeY, U.easeInOut(Math.min(1, this.stateT / 1.0)));
      if (this.stateT > 1.0) this.setState('move');
    }
  }

  walker(dt, p, ground, L, R) {
    const g = this.game;
    if (this.state === 'move') {
      this.y = ground;
      this.dir = p.cx < this.cx ? -1 : 1;
      this.x = U.clamp(this.x + this.dir * 60 * this.speedMul * dt, L, R);
      if (this.stateT > 2.6 / this.speedMul) { this.setState('crouch'); this.leapDir = this.dir; }
    } else if (this.state === 'crouch') {
      this.y = ground;
      if (this.stateT > 0.18) { this.setState('leap'); this.vy = -760; g.sfx('jumpBig'); }
    } else if (this.state === 'leap') {
      this.vy += 1500 * dt;
      this.y += this.vy * dt;
      this.x = U.clamp(this.x + this.leapDir * 150 * dt, L, R);
      if (this.y >= ground && this.vy > 0) {
        this.y = ground;
        this.setState('stunned');
        g.shake = 0.6; g.sfx('break');
        g.shockwave(this.cx, this.groundY);
        for (let i = 0; i < 1 + this.phase; i++) g.icicleRain(this.arenaL + 40 + Math.random() * (this.arenaR - this.arenaL - 80));
      }
    } else if (this.state === 'stunned') {
      this.y = ground;
      if (this.stateT > 1.6) this.setState('move');
    }
  }

  cannon(dt, p, ground, L, R) {
    const g = this.game;
    this.y = ground;
    if (this.state === 'volley') {
      this.dir = p.cx < this.cx ? -1 : 1;
      if (!this.anim && this.stateT > 0.4 + this.shots * 0.8 && this.shots < 3 + this.phase) {
        this.shots++;
        this.startAttack(() => { const r = this.releasePoint(8, 47); g.bossLob(r.x, r.y, g.player.cx + (Math.random() - 0.5) * 120, 'gumball', 2); });
      }
      if (this.shots >= 3 + this.phase && !this.anim) { this.shots = 0; this.setState('stunned'); g.sfx('crack'); }
    } else if (this.state === 'stunned') {
      // overheated: steam pours out, stomp it now!
      if (Math.random() < 0.4) g.puff(this.x + 20 + Math.random() * (this.w - 40), this.y, '#ffffff');
      if (this.stateT > 2.3) { this.setState('move'); this.target = this.x < (L + R) / 2 ? R : L; }
    } else if (this.state === 'move') {
      const to = this.target !== undefined ? this.target : R;
      this.dir = to > this.x ? 1 : -1;
      this.x += this.dir * 170 * this.speedMul * dt;
      if ((this.dir > 0 && this.x >= to) || (this.dir < 0 && this.x <= to)) { this.x = to; this.setState('volley'); }
    }
  }

  touchPlayer(p) {
    if (!this.active || ['wait', 'defeated', 'flee', 'gone', 'intro'].includes(this.state)) return;
    const hb = this.hitbox;
    if (!U.overlap(p, hb)) return;
    const fromAbove = p.vy > 0 && p.prevY + p.h <= hb.y + 24;
    if (fromAbove) {
      if (this.vulnerable() && this.hurtT <= 0) {
        this.damage(3);
        this.game.addScore(1000, this.cx, this.y);
        p.vy = -PHYS.stompBounceHeld;
      } else {
        // armoured right now: just bounce off
        p.vy = -PHYS.stompBounce; this.game.sfx('bump');
      }
      p.y = hb.y - p.h;
    } else if (p.starT > 0) {
      if (this.vulnerable() && this.damage(1)) p.vx = p.cx < this.cx ? -200 : 200;
    } else {
      this.game.hurtPlayer();
    }
  }
  hitByCookie(c) {
    if (!this.active || ['wait', 'gone', 'flee', 'defeated', 'intro'].includes(this.state)) return false;
    if (!U.overlap(c, this.hitbox)) return false;
    if (this.vulnerable() && this.damage(1)) this.game.addScore(100, c.x, c.y);
    else this.game.sfx('bump');
    return true;
  }
}
