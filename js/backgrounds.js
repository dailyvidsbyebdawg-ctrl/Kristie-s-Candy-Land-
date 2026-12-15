'use strict';
// Parallax backgrounds. Each theme has: sky (fills screen), far + near layers (repeating strips).

const BG = {
  STRIP_W: 1024,
  cache: new Map(),

  reset() { this.cache.clear(); },

  strip(theme, layer, S) {
    const im = Art.img(theme + '_' + layer, 0);
    // the key includes whether the image has loaded, so art that finishes loading late replaces the placeholder
    if (!im && !Art.placeholders) return null;
    const key = theme + layer + (im ? ':img' : ':ph');
    let c = this.cache.get(key);
    if (c) return c;
    const rs = Math.min(S, 1.5);
    c = document.createElement('canvas');
    c.width = Math.round(this.STRIP_W * rs);
    c.height = Math.round(VIEW_H * rs);
    const g = c.getContext('2d');
    if (im) g.drawImage(im, 0, 0, c.width, c.height);
    else { g.scale(rs, rs); this.paint(g, theme, layer); }
    this.cache.set(key, c);
    return c;
  },

  render(ctx, theme, camX, camY, viewW, viewH, S, time) {
    const t = THEMES[theme];
    const sky = Art.img(theme + '_sky', 0);
    if (sky) ctx.drawImage(sky, 0, 0, viewW * S, viewH * S);
    else {
      const g = ctx.createLinearGradient(0, 0, 0, viewH * S);
      g.addColorStop(0, t.sky[0]); g.addColorStop(1, t.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, viewW * S, viewH * S);
      if (Art.placeholders) this.skyExtras(ctx, theme, viewW, viewH, S, time, camX);
    }
    const vy = (viewH - VIEW_H) * S; // anchor strips to bottom of view
    for (const [layer, factor] of [['far', 0.15], ['near', 0.4]]) {
      const c = this.strip(theme, layer, S);
      if (!c) continue;
      const w = this.STRIP_W * S, h = VIEW_H * S;
      let off = -((camX * factor * S) % w);
      if (off > 0) off -= w;
      const yoff = vy - camY * factor * 0.5 * S;
      for (let x = off; x < viewW * S; x += w) ctx.drawImage(c, Math.round(x), Math.round(yoff), Math.ceil(w) + 1, Math.ceil(h));
    }
  },

  skyExtras(ctx, theme, viewW, viewH, S, time, camX) {
    ctx.save();
    ctx.scale(S, S);
    if (theme === 'cake' || theme === 'cloud' || theme === 'caramel') {
      // soft sun
      const sx = viewW * 0.78, sy = theme === 'caramel' ? 150 : 80;
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 90);
      g.addColorStop(0, theme === 'caramel' ? 'rgba(255,240,180,0.95)' : 'rgba(255,255,230,0.95)');
      g.addColorStop(1, 'rgba(255,255,230,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - 90, sy - 90, 180, 180);
      // drifting cotton-candy clouds
      for (let i = 0; i < 5; i++) {
        const x = ((i * 260 - camX * 0.05 + time * 6) % (viewW + 300) + viewW + 300) % (viewW + 300) - 150;
        const y = 50 + (i * 37) % 120;
        ctx.globalAlpha = 0.8;
        for (const [dx, dy, r] of [[0, 0, 22], [24, -8, 26], [50, 0, 20], [25, 8, 22]]) Art.circle(ctx, x + dx, y + dy, r, i % 2 ? '#ffffff' : '#ffe3f1');
        ctx.globalAlpha = 1;
      }
    } else if (theme === 'choco') {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 25; i++) {
        const x = ((i * 97 - camX * 0.1) % viewW + viewW) % viewW;
        const y = (i * 53) % viewH;
        Art.circle(ctx, x, y, 1.5 + (i % 3), `hsl(${320 + (i % 4) * 10},80%,${70 + Math.sin(time * 2 + i) * 15}%)`);
      }
      ctx.globalAlpha = 1;
    } else if (theme === 'ice') {
      // falling sugar snow
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 50; i++) {
        const x = ((i * 73 + Math.sin(time + i) * 20 - camX * 0.3) % viewW + viewW) % viewW;
        const y = ((i * 41 + time * (20 + (i % 5) * 8)) % viewH);
        ctx.fillRect(x, y, 2.5, 2.5);
      }
    } else if (theme === 'factory') {
      ctx.fillStyle = 'rgba(40,40,45,0.25)';
      for (let i = 0; i < 6; i++) {
        const x = ((i * 190 - camX * 0.05 + time * 10) % (viewW + 200) + viewW + 200) % (viewW + 200) - 100;
        Art.ellipse(ctx, x, 60 + (i % 3) * 25, 70, 18);
        ctx.fill();
      }
    }
    ctx.restore();
  },

  paint(g, theme, layer) {
    const W = this.STRIP_W, H = VIEW_H;
    const r = U.rng(theme.length * 31 + (layer === 'far' ? 1 : 2));
    const t = THEMES[theme];
    if (layer === 'far') {
      switch (theme) {
        case 'cake': {
          // frosting mountains with icing caps
          for (let i = 0; i < 6; i++) {
            const x = i * 190 + r() * 40, w = 220 + r() * 80, top = 140 + r() * 70;
            g.fillStyle = i % 2 ? '#e6a6ff' : '#d9a0f5';
            g.beginPath(); g.moveTo(x - w / 2, H); g.quadraticCurveTo(x, top - 80, x + w / 2, H); g.fill();
            g.fillStyle = '#ffffff';
            g.beginPath(); g.moveTo(x - w * 0.22, top + 18); g.quadraticCurveTo(x, top - 50, x + w * 0.22, top + 18);
            for (let k = 0; k < 5; k++) { const dx = x + w * 0.22 - k * w * 0.11; g.quadraticCurveTo(dx - w * 0.03, top + 30 + (k % 2) * 10, dx - w * 0.06, top + 18); }
            g.fill();
          }
          break;
        }
        case 'choco': {
          g.fillStyle = '#3a1e12';
          for (let x = 0; x < W; x += 60) {
            const h = 60 + r() * 120;
            g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, h); g.lineTo(x + 60, 0); g.fill();
            const h2 = 50 + r() * 100;
            g.beginPath(); g.moveTo(x + 10, H); g.lineTo(x + 35, H - h2); g.lineTo(x + 60, H); g.fill();
          }
          break;
        }
        case 'cloud': {
          for (let i = 0; i < 8; i++) {
            const x = i * 130 + r() * 40, y = 260 + r() * 100;
            for (let k = 0; k < 5; k++) Art.circle(g, x + k * 26, y - Math.sin(k) * 18, 34 + r() * 10, i % 2 ? '#ffffff' : '#fff0f8');
          }
          // floating cake islands
          for (let i = 0; i < 3; i++) {
            const x = 150 + i * 330, y = 150 + r() * 60;
            g.fillStyle = '#f6d28b'; Art.rr(g, x, y, 90, 30, 10); g.fill();
            g.fillStyle = '#ff9cc8'; Art.rr(g, x - 4, y - 6, 98, 14, 7); g.fill();
          }
          break;
        }
        case 'ice': {
          // stacked ice-cream scoop mountains
          const cols = ['#ffffff', '#ffd6ea', '#d6fff0', '#e9dcff'];
          for (let i = 0; i < 6; i++) {
            const x = i * 180 + r() * 40, w = 260;
            g.fillStyle = cols[i % 4];
            g.beginPath(); g.moveTo(x - w / 2, H); g.lineTo(x, 120 + r() * 60); g.lineTo(x + w / 2, H); g.fill();
            Art.circle(g, x, 150 + r() * 30, 38, cols[(i + 1) % 4]);
          }
          break;
        }
        case 'caramel': {
          for (let i = 0; i < 5; i++) {
            const x = i * 220 + r() * 50, w = 140 + r() * 80, top = 170 + r() * 80;
            g.fillStyle = '#e07a3a'; g.fillRect(x, top, w, H - top);
            g.fillStyle = '#f0a050'; g.fillRect(x, top, w, 12);
            for (let k = 0; k < 4; k++) { const dx = x + 10 + r() * (w - 20); Art.rr(g, dx, top + 8, 8, 20 + r() * 30, 4); g.fill(); }
          }
          break;
        }
        case 'factory': {
          g.fillStyle = '#55555d';
          for (let i = 0; i < 6; i++) {
            const x = i * 180 + r() * 30, w = 120, top = 160 + r() * 80;
            g.fillRect(x, top, w, H - top);
            g.fillRect(x + 20, top - 90, 22, 90);
            g.fillStyle = '#ffe27a';
            for (let k = 0; k < 6; k++) g.fillRect(x + 12 + (k % 3) * 36, top + 30 + Math.floor(k / 3) * 50, 14, 18);
            g.fillStyle = '#55555d';
          }
          break;
        }
      }
    } else {
      switch (theme) {
        case 'cake': {
          // pink rolling hills with lollipop trees and candy canes
          g.fillStyle = '#ff9cc8';
          g.beginPath(); g.moveTo(0, H);
          for (let x = 0; x <= W; x += 16) g.lineTo(x, 330 + Math.sin(x / 90) * 30 + Math.sin(x / 37) * 8);
          g.lineTo(W, H); g.fill();
          for (let i = 0; i < 40; i++) { g.fillStyle = ['#ffffff', '#ffe27a', '#7fe0ff'][i % 3]; g.fillRect(r() * W, 360 + r() * 80, 4, 2); }
          for (let i = 0; i < 7; i++) {
            const x = 60 + i * 140 + r() * 40, y = 330 + Math.sin(x / 90) * 30;
            g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 70, 4, 70);
            const cols = ['#ff5fa2', '#7fe0ff', '#ffe27a', '#b6ff9a'];
            Art.circle(g, x, y - 80, 20, cols[i % 4]);
            g.strokeStyle = '#ffffff'; g.lineWidth = 3;
            g.beginPath(); for (let a = 0; a < 12; a += 0.2) g.lineTo(x + Math.cos(a) * a * 1.5, y - 80 + Math.sin(a) * a * 1.5); g.stroke();
          }
          break;
        }
        case 'choco': {
          g.fillStyle = '#5a3020';
          g.beginPath(); g.moveTo(0, 0);
          for (let x = 0; x <= W; x += 32) g.lineTo(x, 50 + r() * 40);
          g.lineTo(W, 0); g.fill();
          // glowing rock-candy crystals
          for (let i = 0; i < 8; i++) {
            const x = r() * W, y = 330 + r() * 60;
            for (let k = 0; k < 3; k++) {
              g.fillStyle = ['#ff7ac8', '#c99bff', '#7fe0ff'][(i + k) % 3];
              g.globalAlpha = 0.75;
              g.beginPath(); g.moveTo(x + k * 10 - 6, y + 60); g.lineTo(x + k * 10, y - 10 - r() * 30); g.lineTo(x + k * 10 + 6, y + 60); g.fill();
            }
            g.globalAlpha = 1;
          }
          break;
        }
        case 'cloud': {
          for (let i = 0; i < 10; i++) {
            const x = i * 105 + r() * 30, y = 400 + r() * 30;
            for (let k = 0; k < 4; k++) Art.circle(g, x + k * 22, y - Math.sin(k + 1) * 10, 28, '#ffd6ee');
          }
          // gumball hot-air balloons
          for (let i = 0; i < 3; i++) {
            const x = 120 + i * 350 + r() * 50, y = 120 + r() * 120;
            Art.glossBall(g, x, y, 26, ['#ffb3d6', '#b3e6ff', '#fff0a0'][i], ['#ff5fa2', '#3aa0e0', '#e0b020'][i]);
            g.strokeStyle = '#a07850'; g.lineWidth = 1;
            g.beginPath(); g.moveTo(x - 14, y + 20); g.lineTo(x - 6, y + 46); g.moveTo(x + 14, y + 20); g.lineTo(x + 6, y + 46); g.stroke();
            g.fillStyle = '#c48a4a'; g.fillRect(x - 8, y + 44, 16, 10);
          }
          break;
        }
        case 'ice': {
          g.fillStyle = '#b8f0dc';
          g.beginPath(); g.moveTo(0, H);
          for (let x = 0; x <= W; x += 16) g.lineTo(x, 340 + Math.sin(x / 70) * 25);
          g.lineTo(W, H); g.fill();
          // waffle-cone trees
          for (let i = 0; i < 8; i++) {
            const x = 50 + i * 125 + r() * 30, y = 345 + Math.sin(x / 70) * 25;
            g.fillStyle = '#e8b46a';
            g.beginPath(); g.moveTo(x - 14, y - 40); g.lineTo(x + 14, y - 40); g.lineTo(x, y + 5); g.fill();
            Art.circle(g, x, y - 46, 16, ['#ffffff', '#ffc4e0', '#c4ffe0'][i % 3]);
          }
          break;
        }
        case 'caramel': {
          g.fillStyle = '#c8622a';
          g.beginPath(); g.moveTo(0, H);
          for (let x = 0; x <= W; x += 16) g.lineTo(x, 350 + Math.sin(x / 60) * 20);
          g.lineTo(W, H); g.fill();
          // pretzel cacti
          for (let i = 0; i < 6; i++) {
            const x = 80 + i * 170 + r() * 40, y = 350;
            g.strokeStyle = '#8a4a1a'; g.lineWidth = 9; g.lineCap = 'round';
            g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 70); g.moveTo(x, y - 40); g.quadraticCurveTo(x - 25, y - 40, x - 22, y - 60); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 22, y - 30, x + 20, y - 55); g.stroke();
            g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) g.fillRect(x - 2, y - 65 + k * 12, 3, 2);
          }
          break;
        }
        case 'factory': {
          // pipes, gears and "NO SWEETS" signs
          g.fillStyle = '#6a6a72'; g.fillRect(0, 90, W, 18);
          for (let i = 0; i < 5; i++) {
            const x = 80 + i * 200;
            g.fillStyle = '#5a5a62'; g.fillRect(x, 108, 18, 200);
            const gx = x + 100, gy = 250;
            g.fillStyle = '#7a7a82';
            for (let k = 0; k < 8; k++) { g.save(); g.translate(gx, gy); g.rotate(k * Math.PI / 4); g.fillRect(-6, -40, 12, 14); g.restore(); }
            Art.circle(g, gx, gy, 30, '#7a7a82'); Art.circle(g, gx, gy, 10, '#55555d');
            if (i % 2 === 0) {
              g.fillStyle = '#e8e8ee'; g.fillRect(x + 40, 140, 90, 44);
              g.fillStyle = '#d02020'; g.font = `700 13px ${FONT}`; g.textAlign = 'center';
              g.fillText(i === 2 ? 'BLAND IS' : 'NO SWEETS', x + 85, 158);
              g.fillText(i === 2 ? 'BEAUTIFUL' : 'ALLOWED', x + 85, 175);
            }
          }
          break;
        }
      }
    }
  },
};
