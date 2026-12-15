'use strict';
// The Baron's soured sweets. Each enemy exposes `kind` so the renderer can pick its sprite.

class Enemy {
  constructor(game, tx, ty, w, h) {
    this.game = game;
    this.w = w; this.h = h;
    this.x = tx * TILE + (TILE - w) / 2;
    this.y = (ty + 1) * TILE - h;
    this.vx = 0; this.vy = 0;
    this.dir = -1;
    this.active = false;
    this.dead = false;      // flipped / squashed, no longer interacts
    this.remove = false;
    this.squashT = 0;
    this.flipped = false;
    this.stompable = true;
    this.cookieProof = false;
    this.starProof = false;
    this.t = 0;
    this.onGround = false;
    this.score = 100;
  }
  get cx() { return this.x + this.w / 2; }

  update(dt) {
    this.t += dt;
    if (this.flipped) {
      this.vy += PHYS.grav * 0.6 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.y > this.game.level.pxH + 64) this.remove = true;
      return;
    }
    if (this.squashT > 0) {
      this.squashT -= dt;
      if (this.squashT <= 0) this.remove = true;
      return;
    }
    this.think(dt);
  }

  think(dt) {}

  // Basic walker. ledgeTurn: turn around at ledges instead of falling.
  walk(dt, speed, ledgeTurn) {
    const level = this.game.level;
    this.vx = this.dir * speed;
    this.vy = Math.min(this.vy + PHYS.grav * dt, PHYS.maxFall);
    if (ledgeTurn && this.onGround) {
      const fx = this.dir > 0 ? this.x + this.w + 2 : this.x - 2;
      if (!Phys.groundAt(level, fx, this.y + this.h)) this.dir *= -1, this.vx = this.dir * speed;
    }
    const res = Phys.move(this, level, dt, {});
    if (res.left) this.dir = 1;
    if (res.right) this.dir = -1;
    this.onGround = res.floor;
    if (this.y > level.pxH + 64) this.remove = true;
    return res;
  }

  squash() {
    this.dead = true;
    this.squashT = 0.5;
  }
  kill(how) {
    if (this.dead) return;
    this.dead = true;
    this.flipped = true;
    this.vy = -380;
    this.vx = (how && how.dir) ? how.dir * 90 : 0;
  }

  // Default reactions
  onStomp(player) {
    this.squash();
    return true; // bounce
  }
  onTouch(player) { this.game.hurtPlayer(); }
}

class Sourball extends Enemy {
  constructor(game, tx, ty, variant) {
    super(game, tx, ty, 26, 26);
    this.kind = variant === 'gruel' ? 'gruel' : 'sourball';
  }
  think(dt) { this.walk(dt, this.kind === 'gruel' ? 70 : 55, false); }
}

class Donut extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 28, 28);
    this.kind = 'donut';
    this.spin = 0;
  }
  think(dt) {
    this.walk(dt, 115, false);
    this.spin += this.vx * dt / 14;
  }
}

class JellyBean extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 20, 28);
    this.kind = 'jellybean';
    this.hopT = 0.8 + Math.random() * 0.8;
    this.variant = Math.floor(Math.random() * 3);
  }
  think(dt) {
    const level = this.game.level;
    const p = this.game.player;
    if (this.onGround) {
      this.vx = 0;
      this.hopT -= dt;
      if (this.hopT <= 0) {
        this.dir = p && p.cx < this.cx ? -1 : 1;
        this.vx = this.dir * 110;
        this.vy = -500;
        this.onGround = false;
        this.hopT = 1.3;
      }
    }
    this.vy = Math.min(this.vy + PHYS.grav * 0.8 * dt, PHYS.maxFall);
    const res = Phys.move(this, level, dt, {});
    if (res.left || res.right) this.vx = -this.vx;
    this.onGround = res.floor;
    if (this.y > level.pxH + 64) this.remove = true;
  }
}

class Jawbreaker extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 26, 26);
    this.kind = 'jawbreaker';
    this.state = 'walk';  // walk | ball | roll
    this.ballT = 0;
    this.kickGrace = 0;
    this.roll = 0;
  }
  think(dt) {
    if (this.kickGrace > 0) this.kickGrace -= dt;
    if (this.state === 'walk') {
      this.walk(dt, 45, true);
    } else if (this.state === 'ball') {
      this.ballT += dt;
      this.vx = 0;
      this.walk(dt, 0, false);
      if (this.ballT > 7) { this.state = 'walk'; this.ballT = 0; }
    } else {
      const res = this.walk(dt, 430, false);
      this.roll += this.vx * dt / 13;
      if (res.left || res.right) {
        this.game.sfx('bump');
        this.game.knockBlock(res.left ? this.x - 4 : this.x + this.w + 4, this.y + this.h / 2);
      }
      // knock out other enemies
      for (const e of this.game.enemies) {
        if (e !== this && e.active && !e.dead && U.overlap(this, e)) {
          e.kill({ dir: this.dir });
          this.game.addScore(200, e.cx, e.y);
          this.game.sfx('kick');
        }
      }
    }
  }
  onStomp(player) {
    if (this.state === 'walk') {
      this.state = 'ball'; this.ballT = 0; this.vx = 0;
      this.game.sfx('stomp');
      return true;
    }
    if (this.state === 'roll') {
      this.state = 'ball'; this.ballT = 0;
      this.game.sfx('stomp');
      return true;
    }
    this.kick(player);
    return true;
  }
  kick(player) {
    this.state = 'roll';
    this.dir = player.cx < this.cx ? 1 : -1;
    this.kickGrace = 0.3;
    this.ballT = 0;
    this.game.sfx('kick');
    this.game.addScore(100, this.cx, this.y);
  }
  onTouch(player) {
    if (this.state === 'ball') { this.kick(player); return; }
    if (this.state === 'roll' && this.kickGrace > 0) return;
    this.game.hurtPlayer();
  }
}

class TaffyBat extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 28, 20);
    this.kind = 'taffybat';
    this.baseX = this.x; this.baseY = this.y - 6;
    this.range = 110;
    this.dir = -1;
  }
  think(dt) {
    this.x += this.dir * 65 * dt;
    if (this.x < this.baseX - this.range) this.dir = 1;
    if (this.x > this.baseX + this.range) this.dir = -1;
    this.y = this.baseY + Math.sin(this.t * 3) * 22;
  }
  onStomp() { this.kill(); return true; }
}

class Urchin extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 26, 24);
    this.kind = 'urchin';
    this.stompable = false;
    this.score = 200;
  }
  think(dt) { this.walk(dt, 35, true); }
}

class FudgeBlob extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 22, 24);
    this.kind = 'fudgeblob';
    this.stompable = false;
    this.cookieProof = true;
    this.baseY = (ty + 1) * TILE + 6;
    this.y = this.baseY;
    this.waitT = 0.5 + Math.random() * 1.5;
    this.jumping = false;
  }
  think(dt) {
    if (!this.jumping) {
      this.y = this.baseY;
      this.waitT -= dt;
      if (this.waitT <= 0) { this.jumping = true; this.vy = -720; }
      return;
    }
    this.vy += PHYS.grav * 0.55 * dt;
    this.y += this.vy * dt;
    if (this.y >= this.baseY && this.vy > 0) {
      this.jumping = false;
      this.waitT = 1.6 + Math.random();
      this.y = this.baseY;
    }
  }
}

class Gumball extends Enemy {
  constructor(game, x, y, dir) {
    super(game, 0, 0, 18, 18);
    this.kind = 'gumball';
    this.x = x; this.y = y;
    this.dir = dir;
    this.active = true;
    this.color = Math.floor(Math.random() * 4);
    this.score = 200;
  }
  think(dt) {
    this.x += this.dir * 150 * dt;
    const level = this.game.level;
    const tx = Math.floor((this.dir > 0 ? this.x + this.w : this.x) / TILE);
    const ty = Math.floor((this.y + this.h / 2) / TILE);
    if (this.t > 0.25 && level.isSolid(tx, ty)) { this.remove = true; this.game.puff(this.cx, this.y + 9, '#ff8fc8'); }
    const cam = this.game.cam;
    if (this.x < cam.x - 200 || this.x > cam.x + cam.w + 200) this.remove = true;
  }
  onStomp() { this.kill(); return true; }
}

class GummyFish extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 30, 18);
    this.kind = 'gummyfish';
    this.y = ty * TILE + 7;
    this.baseY = this.y;
    this.dir = -1;
  }
  think(dt) {
    const level = this.game.level;
    const nx = this.x + this.dir * 55 * dt;
    const fx = Math.floor((this.dir > 0 ? nx + this.w : nx) / TILE);
    const ty = Math.floor((this.y + this.h / 2) / TILE);
    if (!tileDef(level.get(fx, ty)).water || level.isSolid(fx, ty)) this.dir *= -1;
    else this.x = nx;
    this.y = this.baseY + Math.sin(this.t * 2.2) * 10;
  }
}

class Icicle extends Enemy {
  constructor(game, tx, ty) {
    super(game, tx, ty, 18, 30);
    this.kind = 'icicle';
    this.y = ty * TILE;
    this.stompable = false;
    this.cookieProof = true;
    this.state = 'hang';
    this.shakeT = 0;
  }
  think(dt) {
    const p = this.game.player;
    if (this.state === 'hang') {
      if (p && !p.dead && Math.abs(p.cx - this.cx) < 56 && p.y > this.y) { this.state = 'shake'; this.game.sfx('crack'); }
    } else if (this.state === 'shake') {
      this.shakeT += dt;
      if (this.shakeT > 0.45) this.state = 'fall';
    } else {
      this.vy = Math.min(this.vy + PHYS.grav * dt, PHYS.maxFall);
      const res = Phys.move(this, this.game.level, dt, {});
      if (res.floor) {
        this.remove = true;
        for (let i = 0; i < 8; i++) this.game.particle(this.cx, this.y + this.h, (Math.random() - 0.5) * 200, -Math.random() * 250, 0.6, '#c8ecff', 3);
        this.game.sfx('crack');
      }
      if (this.y > this.game.level.pxH) this.remove = true;
    }
  }
}

function makeEnemy(game, ch, tx, ty) {
  switch (ch) {
    case 's': return new Sourball(game, tx, ty);
    case 'r': return new Sourball(game, tx, ty, 'gruel');
    case 'd': return new Donut(game, tx, ty);
    case 'j': return new JellyBean(game, tx, ty);
    case 'k': return new Jawbreaker(game, tx, ty);
    case 'b': return new TaffyBat(game, tx, ty);
    case 'u': return new Urchin(game, tx, ty);
    case 'f': return new FudgeBlob(game, tx, ty);
    case 'q': return new GummyFish(game, tx, ty);
    case 'I': return new Icicle(game, tx, ty);
  }
  return null;
}

if (typeof module !== 'undefined') module.exports = { Enemy, makeEnemy, Gumball };
