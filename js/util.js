'use strict';
// Small math + helper utilities shared by every module.

const U = {
  clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },
  lerp(a, b, t) { return a + (b - a) * t; },
  sign(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; },
  approach(v, target, amt) {
    if (v < target) return Math.min(v + amt, target);
    if (v > target) return Math.max(v - amt, target);
    return v;
  },
  overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },
  // Deterministic pseudo random (mulberry32)
  rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  hash2(x, y) {
    let h = (x * 374761393 + y * 668265263) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  },
  easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); },
  easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
  // triangle wave 0..1..0 over period
  tri(t) { t = t - Math.floor(t); return t < 0.5 ? t * 2 : 2 - t * 2; },
  // 83.456 -> "1:23.45"
  fmtTime(t) {
    const m = Math.floor(t / 60), sec = t - m * 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(2);
  },
  pick(arr, r) { return arr[Math.floor(r * arr.length) % arr.length]; },
};

if (typeof module !== 'undefined') module.exports = { U };
