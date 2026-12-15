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
