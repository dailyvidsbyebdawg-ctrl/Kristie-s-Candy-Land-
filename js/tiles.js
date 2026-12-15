'use strict';
// Tile rendering with a per-size cache. Tiles are drawn in device pixels to avoid seams.

const Tiles = {
  cache: new Map(),
  T: 32,

  reset(T) { this.T = T; this.cache.clear(); },

  cached(key, draw) {
    let c = this.cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = this.T; c.height = this.T;
      const g = c.getContext('2d');
      g.scale(this.T / TILE, this.T / TILE);
      draw(g);
      this.cache.set(key, c);
    }
    return c;
  },

  // Draw one 32x32 tile image (asset if available, else placeholder) into the cache
  tileCanvas(key, frame, placeholder, cacheExtra) {
    const im = Art.img(key, frame);
    if (!im && !Art.placeholders) return null;
    const ck = key + ':' + frame + ':' + (im ? 'img' : 'ph') + ':' + (cacheExtra || '');
    return this.cached(ck, (g) => {
      if (im) g.drawImage(im, 0, 0, TILE, TILE);
      else placeholder(g);
    });
  },

  // ---- placeholder tile painters (logical 32x32)
  ground(g, th, top, mask, seed) {
    const t = THEMES[th];
    const r = U.rng(seed * 977 + 13);
    if (th === 'cloud') {
      g.fillStyle = t.ground; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) Art.circle(g, r() * 32, r() * 32, 5 + r() * 5, 'rgba(255,255,255,0.55)');
      if (top) {
        g.fillStyle = t.groundTop;
        for (let x = 0; x <= 32; x += 8) Art.circle(g, x + 4, 6, 7, '#ffffff');
        g.fillStyle = 'rgba(255,182,220,0.6)'; g.fillRect(0, 10, 32, 2);
      }
      return;
    }
    if (th === 'factory') {
      g.fillStyle = t.ground; g.fillRect(0, 0, 32, 32);
      g.strokeStyle = '#6a6a72'; g.lineWidth = 2; g.strokeRect(1, 1, 30, 30);
      for (const [x, y] of [[5, 5], [27, 5], [5, 27], [27, 27]]) Art.circle(g, x, y, 1.6, '#c0c0c8');
      if (top) { g.fillStyle = '#b8b8c0'; g.fillRect(0, 0, 32, 5); g.fillStyle = '#e0c020'; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 4, 3); }
      return;
    }
    // layered sponge / brownie / sorbet / caramel body
    const body = t.ground;
    g.fillStyle = body; g.fillRect(0, 0, 32, 32);
    // texture dots
    for (let i = 0; i < 6; i++) {
      g.fillStyle = th === 'choco' ? 'rgba(40,15,5,0.5)' : 'rgba(255,255,255,0.25)';
      g.fillRect(r() * 30, r() * 30, 2 + r() * 2, 2);
    }
    if (th === 'cake' && !top && seed % 2 === 0) { g.fillStyle = '#ff9cc8'; g.fillRect(0, 14, 32, 4); }
    if (th === 'caramel') { g.fillStyle = 'rgba(160,80,20,0.35)'; g.fillRect(0, 10 + (seed % 3) * 6, 32, 3); }
    if (mask & 1) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, 3, 32); }
    if (mask & 2) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(29, 0, 3, 32); }
    if (top) {
      // frosting / ganache / snow / crust with drips
      g.fillStyle = t.groundTop;
      g.fillRect(0, 0, 32, 9);
      const drips = th === 'caramel' ? 0 : 3;
      for (let i = 0; i < drips; i++) {
        const x = 3 + r() * 26, len = 4 + r() * 8;
        Art.rr(g, x - 2.5, 4, 5, len + 4, 2.5); g.fill();
      }
      if (th === 'caramel') {
        for (let x = 0; x < 32; x += 5) Art.circle(g, x + 2, 9, 2.4, '#e8a84a');
      }
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 1.5, 32, 2);
      if (th === 'cake') {
        const sp = ['#ffe27a', '#7fe0ff', '#b6ff9a', '#ffffff', '#c9a6ff'];
        for (let i = 0; i < 5; i++) { g.fillStyle = sp[i]; g.save(); g.translate(3 + r() * 26, 3 + r() * 4); g.rotate(r() * 3); g.fillRect(-2, -0.7, 4, 1.4); g.restore(); }
      }
    }
  },

  brick(g, th) {
    const base = THEMES[th].brick;
    g.fillStyle = base; g.fillRect(0, 0, 32, 32);
    g.strokeStyle = 'rgba(120,70,20,0.5)'; g.lineWidth = 1;
    // wafer cross-hatch
    for (let i = 4; i < 32; i += 6) {
      g.beginPath(); g.moveTo(i, 1); g.lineTo(i, 31); g.stroke();
      g.beginPath(); g.moveTo(1, i); g.lineTo(31, i); g.stroke();
    }
    g.strokeStyle = 'rgba(90,50,10,0.6)'; g.lineWidth = 2; g.strokeRect(1, 1, 30, 30);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(2, 2, 28, 3);
  },

  block(g, frame) {
    const grd = g.createLinearGradient(0, 0, 0, 32);
    grd.addColorStop(0, '#ff9cc8'); grd.addColorStop(1, '#ff5fa2');
    g.fillStyle = grd; Art.rr(g, 1, 1, 30, 30, 5); g.fill();
    g.strokeStyle = '#c2407e'; g.lineWidth = 2; g.stroke();
    // frosting top
    g.fillStyle = '#ffffff'; Art.rr(g, 3, 3, 26, 7, 3); g.fill();
    const sp = ['#ffe27a', '#7fe0ff', '#b6ff9a', '#c9a6ff', '#ffffff'];
    const r = U.rng(5 + frame);
    for (let i = 0; i < 9; i++) { g.fillStyle = sp[i % 5]; g.save(); g.translate(5 + r() * 22, 13 + r() * 14); g.rotate(r() * 3); g.fillRect(-2.5, -0.8, 5, 1.6); g.restore(); }
    // star sparkle in the middle (pulses between frames)
    Art.text(g, '✦', 16, 20, frame ? 14 : 11, { color: '#fff6b0', shadow: false, stroke: '#e0307a', strokeWidth: 2 });
  },

  usedBlock(g) {
    g.fillStyle = '#d8b088'; Art.rr(g, 1, 1, 30, 30, 4); g.fill();
    g.strokeStyle = '#a07850'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#b08860';
    for (const [x, y] of [[8, 8], [24, 8], [8, 24], [24, 24], [16, 16]]) Art.circle(g, x, y, 1.6, '#b08860');
  },

  hard(g, th) {
    // rock candy crystal block
    const c = th === 'factory' ? ['#c8c8d0', '#8a8a92'] : th === 'choco' ? ['#ffb3e0', '#c25a9a'] : ['#ffd0ec', '#e07ab8'];
    const grd = g.createLinearGradient(0, 0, 32, 32);
    grd.addColorStop(0, c[0]); grd.addColorStop(1, c[1]);
    g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 0); g.lineTo(26, 6); g.lineTo(6, 6); g.lineTo(6, 26); g.lineTo(0, 32); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 0); g.lineTo(26, 6); g.lineTo(26, 26); g.lineTo(6, 26); g.lineTo(0, 32); g.fill();
  },

  oneway(g, th) {
    if (th === 'cloud') {
      for (let x = 0; x <= 32; x += 8) Art.circle(g, x + 4, 7, 7, '#ffffff');
      Art.ellipse(g, 16, 12, 16, 4, '#ffe3f1');
      return;
    }
    if (th === 'factory') {
      g.fillStyle = '#9a9aa2'; g.fillRect(0, 0, 32, 10);
      g.fillStyle = '#5a5a62'; for (let x = 2; x < 32; x += 6) g.fillRect(x, 2, 3, 6);
      return;
    }
    if (th === 'caramel') {
      // pretzel rod
      g.fillStyle = '#b5713a'; Art.rr(g, 0, 1, 32, 9, 4); g.fill();
      g.fillStyle = '#ffffff'; for (let x = 3; x < 32; x += 7) g.fillRect(x, 3, 2, 2);
      return;
    }
    // candy-cane plank
    g.fillStyle = '#ffffff'; Art.rr(g, 0, 1, 32, 10, 4); g.fill();
    g.fillStyle = THEMES[th].oneway;
    for (let x = -8; x < 40; x += 10) {
      g.beginPath(); g.moveTo(x, 11); g.lineTo(x + 5, 11); g.lineTo(x + 11, 1); g.lineTo(x + 6, 1); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(1, 2, 30, 2);
  },

  spikes(g, th) {
    for (let i = 0; i < 4; i++) {
      const x = i * 8;
      const grd = g.createLinearGradient(x, 12, x + 8, 32);
      if (th === 'factory') { grd.addColorStop(0, '#f0f0f0'); grd.addColorStop(1, '#7a7a82'); }
      else { grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#8fd8ff'); }
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 4, 12); g.lineTo(x + 8, 32); g.fill();
    }
  },

  liquid(g, th, top, frame) {
    const t = THEMES[th];
    const body = g.createLinearGradient(0, 0, 0, 32);
    body.addColorStop(0, t.liquidTop); body.addColorStop(1, t.liquid);
    if (!top) {
      g.fillStyle = t.liquid; g.fillRect(0, 0, 32, 32);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(0, (frame * 4) % 32, 32, 3);
      return;
    }
    const wave = (x) => 9 + Math.sin((x / 32) * Math.PI * 2 + frame * Math.PI / 4) * 3;
    g.fillStyle = body;
    g.beginPath(); g.moveTo(0, 32);
    for (let x = 0; x <= 32; x += 2) g.lineTo(x, wave(x));
    g.lineTo(32, 32); g.closePath(); g.fill();
    // glossy highlight along the surface
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x <= 32; x += 2) { const y = wave(x) + 2; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    // popping bubbles
    const bx = (frame * 7) % 28 + 2, by = 20 - (frame % 4) * 2;
    Art.circle(g, bx, by, 2.5, 'rgba(255,255,255,0.45)');
    Art.circle(g, (bx + 15) % 30, 26 - (frame % 3), 1.8, 'rgba(255,255,255,0.35)');
  },

  water(g, top, frame) {
    g.fillStyle = 'rgba(120,200,255,0.45)'; g.fillRect(0, 0, 32, 32);
    if (top) {
      g.fillStyle = 'rgba(255,255,255,0.65)';
      for (let x = 0; x < 32; x += 2) g.fillRect(x, 2 + Math.sin(x / 5 + frame * 1.6) * 1.5, 2, 2);
    }
    g.fillStyle = 'rgba(255,255,255,0.25)';
    Art.circle(g, 8 + frame * 4, 20 - frame * 3, 1.5, 'rgba(255,255,255,0.4)');
  },

  ice(g) {
    const grd = g.createLinearGradient(0, 0, 32, 32);
    grd.addColorStop(0, '#e8fbff'); grd.addColorStop(1, '#8fd8ff');
    g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(5, 25); g.lineTo(13, 8); g.moveTo(16, 27); g.lineTo(22, 15); g.stroke();
    g.strokeStyle = 'rgba(70,150,200,0.5)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 31, 31);
  },

  spring(g, frame) {
    const sq = frame ? 6 : 0;
    g.fillStyle = '#ffd6ea'; Art.rr(g, 3, 8 + sq, 26, 24 - sq, 8); g.fill();
    g.fillStyle = '#ffffff'; Art.rr(g, 3, 6 + sq, 26, 10, 6); g.fill();
    g.strokeStyle = '#ff8fc3'; g.lineWidth = 2; Art.rr(g, 3, 6 + sq, 26, 26 - sq, 8); g.stroke();
    g.fillStyle = 'rgba(255,143,195,0.6)'; for (let i = 0; i < 3; i++) g.fillRect(7 + i * 7, 20, 4, 8 - sq / 2);
  },

  crumble(g) {
    g.fillStyle = '#d8a060'; Art.rr(g, 1, 1, 30, 30, 8); g.fill();
    g.strokeStyle = '#a06a30'; g.lineWidth = 2; g.stroke();
    for (const [x, y] of [[9, 9], [21, 8], [15, 17], [8, 23], [23, 22]]) Art.circle(g, x, y, 2.4, '#4a2410');
    g.strokeStyle = 'rgba(90,50,20,0.6)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(16, 1); g.lineTo(13, 12); g.lineTo(18, 20); g.stroke();
  },

  cannon(g) {
    // gumball machine
    g.fillStyle = '#e8304a'; Art.rr(g, 4, 18, 24, 14, 3); g.fill();
    g.fillStyle = '#2a1020'; g.fillRect(0, 22, 6, 6); g.fillRect(26, 22, 6, 6);
    Art.circle(g, 16, 11, 11, 'rgba(220,240,255,0.85)');
    const cols = ['#ff9ad5', '#8fe0ff', '#ffe27a', '#b6ff9a'];
    for (let i = 0; i < 7; i++) Art.circle(g, 10 + (i % 4) * 4, 10 + Math.floor(i / 4) * 5 + (i % 2), 2.6, cols[i % 4]);
    Art.ellipse(g, 12, 5, 3, 2, 'rgba(255,255,255,0.8)');
    g.fillStyle = '#c0c0c8'; g.fillRect(13, 22, 6, 6);
  },

  conveyor(g, frame, dir) {
    g.fillStyle = '#5a5a62'; Art.rr(g, 0, 0, 32, 32, 6); g.fill();
    g.fillStyle = '#8a8a92'; g.fillRect(0, 0, 32, 8);
    g.fillStyle = '#e0c020';
    const off = ((frame * 4 * dir) % 8 + 8) % 8;
    for (let x = -8 + off; x < 32; x += 8) g.fillRect(x, 2, 4, 4);
    Art.circle(g, 8, 20, 5, '#3a3a42'); Art.circle(g, 24, 20, 5, '#3a3a42');
  },

  // ---- main render pass
  render(ctx, level, cam, S, time) {
    const T = this.T;
    const th = level.themeKey;
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
    const x1 = Math.min(level.w - 1, Math.floor((cam.x + cam.w) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const y1 = Math.min(level.h - 1, Math.floor((cam.y + cam.h) / TILE) + 1);
    const ox = Math.round(-cam.x * S), oy = Math.round(-cam.y * S);
    const liquidFrame = Math.floor(time * 6) % 8;
    const blockFrame = Math.floor(time * 2.5) % 2;
    const conveyorFrame = Math.floor(time * 12) % 8;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const ch = level.grid[ty][tx];
        if (ch === '.' || ch === 'U') continue;
        let c = null;
        const above = ty > 0 ? level.grid[ty - 1][tx] : '.';
        switch (ch) {
          case '#': {
            const top = above !== '#' && above !== 'i';
            const l = tx > 0 && level.grid[ty][tx - 1] !== '#' ? 1 : 0;
            const r = tx < level.w - 1 && level.grid[ty][tx + 1] !== '#' ? 2 : 0;
            const seed = (tx * 7 + ty * 13) % 4;
            c = this.tileCanvas(th + (top ? '_top' : '_fill'), 0, (g) => this.ground(g, th, top, l | r, seed), (l | r) + '_' + seed);
            break;
          }
          case 'B': c = this.tileCanvas('brick', 0, (g) => this.brick(g, th), th); break;
          case '$': c = this.tileCanvas('brick', 0, (g) => this.brick(g, th), th); break;
          case '?': case 'M': case 'L':
            c = this.tileCanvas('block', blockFrame, (g) => this.block(g, blockFrame)); break;
          case 'E': c = this.tileCanvas('block_used', 0, (g) => this.usedBlock(g)); break;
          case 'H': c = this.tileCanvas('hard', 0, (g) => this.hard(g, th), th); break;
          case '=': c = this.tileCanvas(th + '_oneway', 0, (g) => this.oneway(g, th)); break;
          case '^': c = this.tileCanvas('spikes', 0, (g) => this.spikes(g, th), th); break;
          case '~': {
            const top = above !== '~';
            c = top ? this.tileCanvas(th + '_liquid_top', liquidFrame >> 2, (g) => this.liquid(g, th, true, liquidFrame), liquidFrame)
                    : this.tileCanvas(th + '_liquid_fill', 0, (g) => this.liquid(g, th, false, 0));
            break;
          }
          case 'w': {
            const top = above !== 'w';
            const f = Math.floor(time * 3) % 4;
            c = top ? this.tileCanvas('water_top', f >> 1, (g) => this.water(g, true, f), f)
                    : this.tileCanvas('water_fill', 0, (g) => this.water(g, false, f), f);
            break;
          }
          case 'i': c = this.tileCanvas('ice', 0, (g) => this.ice(g)); break;
          case 'T': {
            const sq = level.springs && level.springs.get(tx + ',' + ty) > 0 ? 1 : 0;
            c = this.tileCanvas('spring', sq, (g) => this.spring(g, sq));
            break;
          }
          case 'x': {
            const cr = level.crumbles.get(tx + ',' + ty);
            if (cr && cr.state === 'gone') continue;
            c = this.tileCanvas('crumble', 0, (g) => this.crumble(g));
            if (cr && cr.state === 'shake' && c) {
              const jx = Math.round(Math.sin(time * 80) * 1.5 * S);
              ctx.drawImage(c, ox + tx * T + jx, oy + ty * T);
              continue;
            }
            break;
          }
          case 'g': c = this.tileCanvas('cannon', 0, (g) => this.cannon(g)); break;
          case '(': c = this.tileCanvas('conveyor', 3 - ((conveyorFrame >> 1) % 4), (g) => this.conveyor(g, conveyorFrame, -1), 'L' + conveyorFrame); break;
          case ')': c = this.tileCanvas('conveyor', (conveyorFrame >> 1) % 4, (g) => this.conveyor(g, conveyorFrame, 1), 'R' + conveyorFrame); break;
        }
        if (!c) continue;
        let by = 0;
        if (level.bumps.length) by = Math.round(level.bumpOffset(tx, ty) * S);
        ctx.drawImage(c, ox + tx * T, oy + ty * T + by);
      }
    }
  },
};
