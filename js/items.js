'use strict';
// Pickups, projectiles, moving platforms, particles and score popups.

class Item {
  constructor(game, kind, x, y) {
    this.game = game;
    this.kind = kind;     // candy | cupcake | whisk | lollipop | cherry | ingredient | popcandy
    this.w = 24; this.h = 24;
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.t = 0;
    this.remove = false;
    this.emerging = 0;    // seconds left rising out of a block
    this.emergeFromY = 0;
    this.onGround = false;
  }
  get cx() { return this.x + this.w / 2; }

  update(dt) {
    this.t += dt;
    const level = this.game.level;
    if (this.kind === 'popcandy') {
      this.vy += 1600 * dt;
      this.y += this.vy * dt;
      if (this.t > 0.45) {
        this.remove = true;
        this.game.addScore(50, this.cx, this.y, true);
      }
      return;
    }
    if (this.emerging > 0) {
      this.emerging -= dt;
      const p = 1 - Math.max(0, this.emerging) / 0.55;
      this.y = this.emergeFromY - p * (TILE - 2);
      if (this.emerging <= 0) this.startMoving();
      return;
    }
    if (this.kind === 'candy' || this.kind === 'ingredient') return;
    if (this.kind === 'whisk') {
      this.vy = Math.min(this.vy + PHYS.grav * dt, PHYS.maxFall);
      Phys.move(this, level, dt, {});
      return;
    }
    // moving power-ups
    this.vy = Math.min(this.vy + PHYS.grav * 0.8 * dt, PHYS.maxFall);
    const res = Phys.move(this, level, dt, { platforms: this.game.platforms });
    if (res.left || res.right) this.dir = -this.dir;
    this.vx = this.dir * this.speed;
    if (res.floor && this.kind === 'lollipop') this.vy = -460;
    if (this.y > level.pxH + 64) this.remove = true;
  }

  startMoving() {
    const p = this.game.player;
    this.dir = p && p.cx > this.cx ? -1 : 1;
    if (this.kind === 'cupcake') this.speed = 95;
    else if (this.kind === 'cherry') this.speed = 115;
    else if (this.kind === 'lollipop') { this.speed = 120; this.vy = -400; }
    else this.speed = 0;
    this.vx = this.dir * this.speed;
  }
}

class Cookie {
  constructor(game, x, y, dir) {
    this.game = game;
    this.w = 14; this.h = 14;
    this.x = x; this.y = y;
    this.vx = dir * 360; this.vy = 150;
    this.dir = dir;
    this.t = 0;
    this.remove = false;
  }
  update(dt) {
    this.t += dt;
    const level = this.game.level;
    this.vy = Math.min(this.vy + 1900 * dt, 600);
    const res = Phys.move(this, level, dt, { platforms: this.game.platforms });
    if (res.floor) this.vy = -300;
    if (res.left || res.right || res.ceil || this.t > 2.2) { this.pop(); return; }
    this.vx = this.dir * 360;
    for (const e of this.game.enemies) {
      if (e.active && !e.dead && U.overlap(this, e)) {
        if (!e.cookieProof) {
          e.kill({ dir: this.dir });
          this.game.addScore(e.score || 100, e.cx, e.y);
          this.game.sfx('kick');
        }
        this.pop();
        return;
      }
    }
    if (this.game.boss && this.game.boss.hitByCookie(this)) { this.pop(); return; }
    const cam = this.game.cam;
    if (this.x < cam.x - 40 || this.x > cam.x + cam.w + 40 || this.y > level.pxH) this.remove = true;
  }
  pop() {
    this.remove = true;
    this.game.puff(this.x + 7, this.y + 7, '#c98b4e');
  }
}

class MovingPlatform {
  constructor(game, kind, tx, ty) {
    this.game = game;
    this.kind = kind;
    this.w = 96; this.h = 14;
    this.x0 = tx * TILE; this.y0 = ty * TILE;
    this.x = this.x0; this.y = this.y0;
    this.prevY = this.y;
    this.dx = 0; this.dy = 0;
    this.range = 4 * TILE;
    this.period = 4.2;
    this.setTime(0);
  }
  offset(t) {
    return this.range * (1 - Math.cos((t / this.period) * Math.PI * 2)) / 2;
  }
  setTime(t) {
    const o = this.offset(t);
    let nx = this.x0, ny = this.y0;
    if (this.kind === '>') nx += o;
    else if (this.kind === '<') nx -= o;
    else if (this.kind === 'v') ny += o;
    else if (this.kind === 'A') ny -= o;
    this.prevY = this.y;
    this.dx = nx - this.x; this.dy = ny - this.y;
    this.x = nx; this.y = ny;
  }
}

class Particle {
  constructor(x, y, vx, vy, life, color, size, opts) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.max = life;
    this.color = color; this.size = size;
    this.grav = opts && opts.grav !== undefined ? opts.grav : 900;
    this.shape = (opts && opts.shape) || 'rect';
    this.rot = Math.random() * 6; this.vr = (Math.random() - 0.5) * 12;
    this.remove = false;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.remove = true; return; }
    this.vy += this.grav * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.rot += this.vr * dt;
  }
}

// A soured sweet that has been cured: it turns happy, hops for joy and skips away.
class Cured {
  constructor(kind, cx, bottom, dir, variant) {
    this.kind = kind; this.x = cx; this.floor = bottom; this.y = bottom;
    this.vx = dir * (60 + Math.random() * 40); this.vy = -380;
    this.variant = variant || 0;
    this.t = 0; this.remove = false;
  }
  update(dt) {
    this.t += dt;
    this.vy += 1400 * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.y >= this.floor && this.vy > 0) { this.y = this.floor; this.vy = this.t < 1.2 ? -300 : 0; }
    if (this.t > 1.8) this.remove = true;
  }
}

class Popup {
  constructor(text, x, y, color) {
    this.text = text; this.x = x; this.y = y; this.t = 0; this.remove = false;
    this.color = color || '#ffffff';
  }
  update(dt) { this.t += dt; this.y -= 40 * dt; if (this.t > 0.9) this.remove = true; }
}

if (typeof module !== 'undefined') module.exports = { Item, Cookie, MovingPlatform, Particle, Popup, Cured };
