'use strict';
// Level: parses ASCII level data into a tile grid + spawn list and answers tile queries.

class Level {
  constructor(def, index) {
    this.def = def;
    this.index = index;
    this.theme = THEMES[def.theme];
    this.themeKey = def.theme;
    this.time = def.time || 400;
    const rows = Level.joinSegments(def.segments);
    this.h = rows.length;
    this.w = Math.max(...rows.map(r => r.length));
    this.grid = [];
    this.spawns = [];
    this.start = { x: 2, y: this.h - 3 };
    for (let y = 0; y < this.h; y++) {
      const row = [];
      const src = rows[y].padEnd(this.w, '.');
      for (let x = 0; x < this.w; x++) {
        let ch = src[x];
        if (SPAWN_CHARS.has(ch)) {
          if (ch === 'P') this.start = { x, y };
          else this.spawns.push({ ch, x, y });
          ch = ch === 'f' ? '~' : '.';
        }
        if (!TILES[ch]) ch = '.';
        row.push(ch);
      }
      this.grid.push(row);
    }
    // Spawns placed inside water leave water behind (so fish/candy don't punch air holes)
    for (const s of this.spawns) {
      if (s.ch === 'f') continue;
      const n = [this.get(s.x - 1, s.y), this.get(s.x + 1, s.y), this.get(s.x, s.y - 1), this.get(s.x, s.y + 1)];
      const wet = n.filter(c => c === 'w').length;
      if (WATER_SPAWN.has(s.ch) || wet >= 2 || (def.water && wet >= 1)) this.grid[s.y][s.x] = 'w';
    }
    this.springs = new Map();
    this.multi = new Map();
    // cannons: only the top tile of a stack fires
    this.cannons = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.grid[y][x] === 'g' && (y === 0 || this.grid[y - 1][x] !== 'g')) this.cannons.push({ x, y, t: 1 + ((x * 7) % 10) / 5 });
    }
    this.pxW = this.w * TILE;
    this.pxH = this.h * TILE;
    this.bumps = [];        // block bump animations {x,y,t}
    this.crumbles = new Map(); // key -> {t, state}
  }

  // Each segment is a block of text rows; segments are concatenated left to right.
  static joinSegments(segments) {
    let rows = null;
    for (const seg of segments) {
      const lines = seg.split('\n').filter(l => l.trim().length > 0).map(l => l.trim());
      const w = Math.max(...lines.map(l => l.length));
      const padded = lines.map(l => l.padEnd(w, '.'));
      if (!rows) rows = padded.slice();
      else {
        if (padded.length !== rows.length) {
          console.warn('Segment row count mismatch', padded.length, rows.length);
        }
        for (let i = 0; i < rows.length; i++) rows[i] += (padded[i] || '.'.repeat(w));
      }
    }
    return rows;
  }

  get(tx, ty) {
    if (tx < 0) return '#';                // invisible wall on the left edge
    if (tx >= this.w) return '#';          // and right edge
    if (ty < 0 || ty >= this.h) return '.';
    return this.grid[ty][tx];
  }
  set(tx, ty, ch) {
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return;
    this.grid[ty][tx] = ch;
  }
  def_(tx, ty) { return tileDef(this.get(tx, ty)); }

  isSolid(tx, ty) {
    const ch = this.get(tx, ty);
    if (ch === 'x') {
      const c = this.crumbles.get(tx + ',' + ty);
      if (c && c.state === 'gone') return false;
    }
    return !!tileDef(ch).solid;
  }
  isOneWay(tx, ty) { return !!tileDef(this.get(tx, ty)).oneway; }

  // Called every step to advance crumbling cookie tiles
  update(dt) {
    for (const b of this.bumps) b.t += dt;
    for (const [k, v] of this.springs) { if (v - dt <= 0) this.springs.delete(k); else this.springs.set(k, v - dt); }
    this.bumps = this.bumps.filter(b => b.t < 0.2);
    for (const [k, c] of this.crumbles) {
      c.t += dt;
      if (c.state === 'shake' && c.t > 0.45) { c.state = 'gone'; c.t = 0; c.fell = true; }
      else if (c.state === 'gone' && c.t > 4) { this.crumbles.delete(k); }
    }
  }
  touchCrumble(tx, ty) {
    const k = tx + ',' + ty;
    if (!this.crumbles.has(k)) this.crumbles.set(k, { t: 0, state: 'shake' });
  }
  bumpOffset(tx, ty) {
    for (const b of this.bumps) {
      if (b.x === tx && b.y === ty) return -Math.sin(Math.PI * Math.min(1, b.t / 0.2)) * 10;
    }
    return 0;
  }
}

if (typeof module !== 'undefined') module.exports = { Level };
