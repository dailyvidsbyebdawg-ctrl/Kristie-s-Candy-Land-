#!/usr/bin/env node
'use strict';
/*
  Level verifier: a search-based bot that uses the real game physics to check every
  level can be finished by a small Kristie (no power-ups, enemies ignored).

  Usage:  node tools/verify-levels.js [levelIndex]
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ctx = { console, Math, Map, Set, Object, Array, JSON };
vm.createContext(ctx);
for (const f of ['util', 'config', 'levels', 'worlds', 'level', 'physics', 'player', 'items']) {
  let src = fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8');
  src = src.replace(/^if \(typeof module.*$/m, '');
  // expose top-level const/class declarations on the context
  vm.runInContext(src + '\n;' + exportsFor(src), ctx, { filename: f + '.js' });
}
function exportsFor(src) {
  const names = [];
  const re = /^(?:const|class|function)\s+([A-Za-z_$][\w$]*)/gm;
  let m;
  while ((m = re.exec(src))) names.push(m[1]);
  return names.map(n => `this.${n} = ${n};`).join('\n');
}

const { Level, Player, MovingPlatform, LEVELS, STEP, TILE } = ctx;
ctx.finalizeLevels();

function verify(index) {
  const def = LEVELS[index];
  const level = new Level(def, index);
  level.touchCrumble = () => {};
  const game = {
    level,
    platforms: [],
    celebrate: false,
    sfx() {}, bumpBlock() {}, springBounce() {}, landed() {},
    throwCookie() { return false; },
    killPlayer() { this.dead = true; },
    hurtPlayer() { this.dead = true; },
  };
  for (const s of level.spawns) {
    if ('><vA'.includes(s.ch)) game.platforms.push(new MovingPlatform(game, s.ch, s.x, s.y));
  }
  const goalSpawn = level.spawns.find(s => s.ch === 'G');
  const goalX = def.boss ? (level.w - 30) * TILE : goalSpawn.x * TILE;

  function setPlatforms(t) {
    for (const p of game.platforms) { p.setTime(Math.max(0, t - STEP)); p.setTime(t); }
  }

  const FIELDS = ['x', 'y', 'vx', 'vy', 'w', 'h', 'onGround', 'coyote', 'jumpBuf', 'jumping', 'facing', 'onIce'];
  function snapshot(p, t, jumpHeld) {
    const s = { t, jumpHeld, platformIdx: p.platform ? game.platforms.indexOf(p.platform) : -1 };
    for (const f of FIELDS) s[f] = p[f];
    return s;
  }
  const player = new Player(0, 0, game);
  function restore(s) {
    for (const f of FIELDS) player[f] = s[f];
    player.platform = s.platformIdx >= 0 ? game.platforms[s.platformIdx] : null;
    player.dead = false; player.hurtT = 0; player.starT = 0; player.throwT = 0;
  }

  const start = level.start;
  player.x = start.x * TILE + (TILE - player.w) / 2;
  player.y = (start.y + 1) * TILE - player.h;
  let root = snapshot(player, 0, false);

  const ACTIONS = [];
  for (const dir of [1, 0, -1]) for (const jump of [1, 0]) for (const run of [1, 0]) ACTIONS.push({ dir, jump, run });
  const MACRO = 8;
  const hasPlatforms = game.platforms.length > 0;

  const visited = new Set();
  const heap = [];
  const push = (node) => {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const pi = (i - 1) >> 1;
      if (heap[pi].pri >= heap[i].pri) break;
      [heap[pi], heap[i]] = [heap[i], heap[pi]]; i = pi;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l].pri > heap[m].pri) m = l;
        if (r < heap.length && heap[r].pri > heap[m].pri) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
      }
    }
    return top;
  };
  const key = (s) => [
    Math.floor(s.x / 8), Math.floor(s.y / 8), Math.round(s.vx / 60), Math.round(s.vy / 120),
    s.onGround ? 1 : 0, s.jumpHeld ? 1 : 0,
    hasPlatforms ? Math.floor((s.t % 4.2) / 0.3) : 0,
  ].join(',');

  push({ s: root, pri: 0 });
  let expanded = 0, best = root;
  const LIMIT = 600000;
  while (heap.length && expanded < LIMIT) {
    const { s } = pop();
    expanded++;
    for (const a of ACTIONS) {
      restore(s);
      game.dead = false;
      let t = s.t;
      let prevHeld = s.jumpHeld;
      let ok = true;
      for (let i = 0; i < MACRO; i++) {
        t += STEP;
        setPlatforms(t);
        const held = !!a.jump;
        const input = {
          held: (n) => n === 'left' ? a.dir < 0 : n === 'right' ? a.dir > 0 : n === 'jump' ? held : n === 'run' ? !!a.run : false,
          pressed: (n) => n === 'jump' && held && !prevHeld,
        };
        player.update(STEP, input);
        prevHeld = held;
        if (game.dead) { ok = false; break; }
      }
      if (!ok) continue;
      const ns = snapshot(player, t, prevHeld);
      const k = key(ns);
      if (visited.has(k)) continue;
      visited.add(k);
      if (ns.x > best.x) best = ns;
      if (ns.x + player.w >= goalX) {
        return { ok: true, time: t.toFixed(1), expanded };
      }
      push({ s: ns, pri: ns.x - t * 40 });
    }
  }
  return { ok: false, reachedCol: Math.floor(best.x / TILE), reachedRow: Math.floor(best.y / TILE), expanded };
}

const only = process.argv[2] !== undefined ? [Number(process.argv[2])] : LEVELS.map((_, i) => i);
let fail = 0;
for (const i of only) {
  const r = verify(i);
  console.log(`${LEVELS[i].id} ${LEVELS[i].name}: ${r.ok ? 'OK' : 'STUCK'} ${JSON.stringify(r)}`);
  if (!r.ok) fail++;
}
process.exit(fail ? 1 : 0);
