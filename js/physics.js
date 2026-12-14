'use strict';
// Axis-separated AABB vs tile-grid collision, plus one-way and moving platforms.

const Phys = {
  // Moves entity e by its velocity, resolving collisions against the level.
  // opts: { platforms, ignoreOneWay, canHitHidden }
  move(e, level, dt, opts) {
    opts = opts || {};
    const res = { left: false, right: false, floor: false, ceil: null, floorTiles: [], platform: null };
    const eps = 0.001;

    // ---- X axis
    const dx = e.vx * dt;
    if (dx !== 0) {
      e.x += dx;
      const top = Math.floor(e.y / TILE);
      const bot = Math.floor((e.y + e.h - eps) / TILE);
      if (dx > 0) {
        const tx = Math.floor((e.x + e.w - eps) / TILE);
        for (let ty = top; ty <= bot; ty++) {
          if (level.isSolid(tx, ty)) { e.x = tx * TILE - e.w; res.right = true; break; }
        }
      } else {
        const tx = Math.floor(e.x / TILE);
        for (let ty = top; ty <= bot; ty++) {
          if (level.isSolid(tx, ty)) { e.x = (tx + 1) * TILE; res.left = true; break; }
        }
      }
      if (res.left || res.right) e.vx = 0;
    }

    // ---- Y axis
    const prevBottom = e.y + e.h;
    const dy = e.vy * dt;
    e.y += dy;
    const left = Math.floor(e.x / TILE);
    const right = Math.floor((e.x + e.w - eps) / TILE);
    if (dy > 0) {
      const ty = Math.floor((e.y + e.h - eps) / TILE);
      const tileTop = ty * TILE;
      for (let tx = left; tx <= right; tx++) {
        const solid = level.isSolid(tx, ty);
        const one = !opts.ignoreOneWay && level.isOneWay(tx, ty) && prevBottom <= tileTop + 0.5;
        if (solid || one) {
          res.floor = true;
          res.floorTiles.push({ tx, ty, ch: level.get(tx, ty) });
        }
      }
      if (res.floor) { e.y = tileTop - e.h; e.vy = 0; }
    } else if (dy < 0) {
      const ty = Math.floor(e.y / TILE);
      let best = null, bestDist = 1e9;
      const cx = e.x + e.w / 2;
      for (let tx = left; tx <= right; tx++) {
        const ch = level.get(tx, ty);
        const d = tileDef(ch);
        const hit = level.isSolid(tx, ty) ||
          (opts.canHitHidden && d.hidden && (e.y - dy) >= (ty + 1) * TILE - 1);
        if (hit) {
          const dist = Math.abs((tx + 0.5) * TILE - cx);
          if (dist < bestDist) { bestDist = dist; best = { tx, ty, ch }; }
        }
      }
      if (best) {
        // Corner forgiveness: if barely clipping a corner, nudge sideways instead.
        const overlapL = (best.tx + 1) * TILE - e.x;
        const overlapR = e.x + e.w - best.tx * TILE;
        const nudge = 7;
        const onlyOne = left !== right ? true : false;
        let nudged = false;
        if (opts.cornerNudge && onlyOne) {
          if (overlapL > 0 && overlapL <= nudge && best.tx === left && !Phys.blockedAt(level, e.x + overlapL, e.y, e.w, e.h)) {
            e.x += overlapL; nudged = true;
          } else if (overlapR > 0 && overlapR <= nudge && best.tx === right && !Phys.blockedAt(level, e.x - overlapR, e.y, e.w, e.h)) {
            e.x -= overlapR; nudged = true;
          }
        }
        if (!nudged) {
          e.y = (best.ty + 1) * TILE;
          e.vy = 0;
          res.ceil = best;
        }
      }
    }

    // ---- Moving platforms (one-way from above)
    if (opts.platforms && e.vy >= 0 && !res.floor) {
      for (const p of opts.platforms) {
        if (e.x + e.w <= p.x + 1 || e.x >= p.x + p.w - 1) continue;
        const pTopPrev = p.prevY !== undefined ? p.prevY : p.y;
        if (prevBottom <= Math.max(p.y, pTopPrev) + 3 && e.y + e.h >= p.y - 0.5) {
          e.y = p.y - e.h;
          e.vy = 0;
          res.floor = true;
          res.platform = p;
          break;
        }
      }
    }
    return res;
  },

  blockedAt(level, x, y, w, h) {
    const eps = 0.001;
    const l = Math.floor(x / TILE), r = Math.floor((x + w - eps) / TILE);
    const t = Math.floor(y / TILE), b = Math.floor((y + h - eps) / TILE);
    for (let ty = t; ty <= b; ty++) for (let tx = l; tx <= r; tx++) if (level.isSolid(tx, ty)) return true;
    return false;
  },

  // Is there solid ground directly below point (x, y)?
  groundAt(level, x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor((y + 1) / TILE);
    return level.isSolid(tx, ty) || level.isOneWay(tx, ty);
  },

  // Returns true if the box touches a hazard tile (spikes) or liquid.
  hazardAt(level, e) {
    const l = Math.floor((e.x + 3) / TILE), r = Math.floor((e.x + e.w - 3) / TILE);
    const t = Math.floor((e.y + 4) / TILE), b = Math.floor((e.y + e.h - 1) / TILE);
    let spike = false, liquid = false;
    for (let ty = t; ty <= b; ty++) {
      for (let tx = l; tx <= r; tx++) {
        const d = level.def_(tx, ty);
        if (d.hazard) {
          // spikes occupy the lower ~60% of the tile
          if (e.y + e.h > ty * TILE + 12) spike = true;
        }
        if (d.liquid) {
          if (e.y + e.h > ty * TILE + 10) liquid = true;
        }
      }
    }
    return { spike, liquid };
  },
};

if (typeof module !== 'undefined') module.exports = { Phys };
