'use strict';
// Kristie the baker: movement, jumping, power states.

const PLAYER_SMALL = { w: 20, h: 28 };
const PLAYER_BIG = { w: 22, h: 54 };

class Player {
  constructor(x, y, game) {
    this.game = game;
    this.w = PLAYER_SMALL.w;
    this.h = PLAYER_SMALL.h;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.big = false;
    this.power = 'none';   // 'none' | 'cookie'
    this.facing = 1;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumping = false;
    this.starT = 0;        // rainbow lollipop invincibility
    this.hurtT = 0;        // post-hit invulnerability
    this.dead = false;
    this.deadT = 0;
    this.platform = null;
    this.onIce = false;
    this.skidding = false;
    this.throwT = 0;
    this.runPhase = 0;
    this.stompChain = 0;
    this.prevY = y;
    this.prevX = x;
    this.frozen = false;   // during cutscenes / goal
  }

  setBig(big) {
    if (big === this.big) return;
    const bottom = this.y + this.h;
    const cx = this.x + this.w / 2;
    this.big = big;
    const s = big ? PLAYER_BIG : PLAYER_SMALL;
    this.w = s.w; this.h = s.h;
    this.x = cx - this.w / 2;
    this.y = bottom - this.h;
  }

  get cx() { return this.x + this.w / 2; }
  get bottom() { return this.y + this.h; }

  update(dt, input) {
    this.prevY = this.y;
    this.prevX = this.x;
    if (this.dead) {
      this.deadT += dt;
      if (this.deadT > 0.45) {
        this.vy = Math.min(this.vy + PHYS.grav * 0.6 * dt, PHYS.maxFall);
        this.y += this.vy * dt;
      }
      return;
    }
    if (this.starT > 0) this.starT -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.throwT > 0) this.throwT -= dt;
    if (this.frozen) { this.vx = 0; }

    const level = this.game.level;

    // Ride moving platform from last frame
    if (this.platform) {
      this.x += this.platform.dx;
      this.y = this.platform.y - this.h;
    }

    const L = !this.frozen && input.held('left');
    const R = !this.frozen && input.held('right');
    const run = !this.frozen && input.held('run');
    const dir = (R ? 1 : 0) - (L ? 1 : 0);
    const max = run ? PHYS.runMax : PHYS.walkMax;

    // ---- Swimming in soda water
    const wasWater = this.inWater;
    this.inWater = !!tileDef(level.get(Math.floor(this.cx / TILE), Math.floor((this.y + this.h * 0.45) / TILE))).water;
    if (this.inWater) {
      this.swimT = (this.swimT || 0) + dt;
      const wmax = run ? 165 : 120;
      if (dir !== 0) { this.vx = U.approach(this.vx, dir * wmax, 520 * dt); this.facing = dir; }
      else this.vx = U.approach(this.vx, 0, 260 * dt);
      if (!this.frozen && input.pressed('jump')) {
        // near the surface, a stroke lets Kristie hop out
        const surface = !tileDef(level.get(Math.floor(this.cx / TILE), Math.floor((this.y - 2) / TILE))).water;
        this.vy = surface ? -560 : -250;
        this.game.sfx('swim');
        this.swimStroke = 0.3;
      }
      if (this.swimStroke > 0) this.swimStroke -= dt;
      this.vy = Math.min(this.vy + 520 * dt, 150);
      this.onGround = false;
      this.jumping = false;
      const res = Phys.move(this, level, dt, { platforms: this.game.platforms });
      if (res.ceil) this.game.bumpBlock(res.ceil.tx, res.ceil.ty, this);
      if (res.floor) { this.onGround = true; this.vy = 0; }
      if (this.power === 'cookie' && !this.frozen && input.pressed('run')) {
        if (this.game.throwCookie(this)) this.throwT = 0.18;
      }
      const hz = Phys.hazardAt(level, this);
      if (hz.liquid) this.game.killPlayer('liquid');
      else if (hz.spike) this.game.hurtPlayer();
      if (this.y > level.pxH + 40) this.game.killPlayer('fall');
      this.runPhase += dt * 2;
      return;
    }
    if (wasWater && this.vy < 0) this.jumping = true;

    this.skidding = false;
    if (this.onGround) {
      const iceA = this.onIce ? PHYS.iceAccelMul : 1;
      const iceD = this.onIce ? PHYS.iceDecelMul : 1;
      const acc = (run ? PHYS.runAccel : PHYS.accel) * iceA;
      if (dir !== 0) {
        if (this.vx * dir < 0) {
          this.vx = U.approach(this.vx, 0, PHYS.skid * iceD * dt);
          this.skidding = Math.abs(this.vx) > 60;
        } else if (Math.abs(this.vx) > max) {
          this.vx = U.approach(this.vx, dir * max, PHYS.decel * iceD * dt);
        } else {
          this.vx = U.approach(this.vx, dir * max, acc * dt);
        }
        this.facing = dir;
      } else {
        this.vx = U.approach(this.vx, 0, PHYS.decel * iceD * dt);
      }
    } else {
      if (dir !== 0) {
        if (this.vx * dir < 0 || Math.abs(this.vx) < max) {
          this.vx = U.approach(this.vx, dir * max, PHYS.airAccel * dt);
        }
        this.facing = dir;
      } else {
        this.vx = U.approach(this.vx, 0, PHYS.airDecel * dt);
      }
    }

    // Jump buffering + coyote time
    if (!this.frozen && input.pressed('jump')) this.jumpBuf = PHYS.jumpBuffer;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    const canJump = this.onGround || this.coyote > 0;
    if (this.jumpBuf > 0 && canJump) {
      this.vy = -(PHYS.jumpV + PHYS.jumpRunBonus * Math.abs(this.vx));
      this.jumping = true;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.platform = null;
      this.game.sfx(this.big ? 'jumpBig' : 'jump');
    }
    const jumpHeld = !this.frozen && input.held('jump');
    if (!jumpHeld || this.vy >= 0) this.jumping = false;

    const g = (this.vy < 0 && this.jumping) ? PHYS.gravUp : PHYS.grav;
    this.vy = Math.min(this.vy + g * dt, PHYS.maxFall);

    const res = Phys.move(this, level, dt, {
      platforms: this.game.platforms,
      cornerNudge: true,
      canHitHidden: true,
    });

    if (res.ceil) {
      this.jumping = false;
      this.game.bumpBlock(res.ceil.tx, res.ceil.ty, this);
    }

    const wasGround = this.onGround;
    this.platform = res.platform || null;
    if (res.floor) {
      this.onGround = true;
      this.coyote = PHYS.coyote;
      this.stompChain = 0;
      this.onIce = res.floorTiles.some(t => t.ch === 'i');
      for (const t of res.floorTiles) {
        if (t.ch === 'x') level.touchCrumble(t.tx, t.ty);
      }
      const conv = res.floorTiles.find(t => tileDef(t.ch).conveyor);
      if (conv) {
        const nx = this.x + tileDef(conv.ch).conveyor * 75 * dt;
        if (!Phys.blockedAt(level, nx, this.y, this.w, this.h)) this.x = nx;
      }
      // Marshmallow springs only bounce if the middle of Kristie is over one
      const springHit = res.floorTiles.find(t => t.ch === 'T' &&
        this.cx > t.tx * TILE - 4 && this.cx < (t.tx + 1) * TILE + 4);
      if (springHit) {
        this.vy = -(jumpHeld ? PHYS.springVHeld : PHYS.springV);
        this.jumping = true;
        this.onGround = false;
        this.game.springBounce(springHit.tx, springHit.ty);
      } else if (!wasGround) {
        this.game.landed(this);
      }
    } else {
      if (wasGround && this.vy >= 0) {
        // walked off a ledge: keep coyote time
      }
      this.onGround = false;
      this.coyote = Math.max(0, this.coyote - dt);
    }

    // Cookie throwing
    if (!this.frozen && this.power === 'cookie' && input.pressed('run')) {
      if (this.game.throwCookie(this)) this.throwT = 0.18;
    }

    // Hazards
    const hz = Phys.hazardAt(level, this);
    if (hz.liquid) this.game.killPlayer('liquid');
    else if (hz.spike) this.game.hurtPlayer();

    if (this.y > level.pxH + 40) this.game.killPlayer('fall');

    // animation
    // walk ≈ 8 fps at walking speed, run ≈ 12 fps at full sprint (matches the 8-frame cycles)
    const sp = Math.abs(this.vx);
    if (this.onGround && sp > 12) this.runPhase += dt * (sp < 235 ? 4 + sp / PHYS.walkMax * 4 : 6 + sp / PHYS.runMax * 6);
  }

  pose() {
    if (this.dead) return 'dead';
    if (this.game && this.game.celebrate) return 'cheer';
    if (this.throwT > 0) return 'throw';
    if (this.inWater) return 'swim';
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (this.skidding) return 'skid';
    if (Math.abs(this.vx) > 12) return 'run';
    return 'idle';
  }
}

if (typeof module !== 'undefined') module.exports = { Player, PLAYER_SMALL, PLAYER_BIG };
