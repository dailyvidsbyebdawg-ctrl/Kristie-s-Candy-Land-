'use strict';
// Global constants, tile definitions, themes and physics tuning.

const TILE = 32;            // logical pixels per tile
const VIEW_ROWS = 14;       // logical view height in tiles
const VIEW_H = TILE * VIEW_ROWS; // 448 logical px
const STEP = 1 / 120;       // fixed simulation step (seconds)

const PHYS = {
  walkMax: 190,
  runMax: 300,
  accel: 1000,
  runAccel: 1150,
  decel: 1400,
  skid: 2600,
  airAccel: 850,
  airDecel: 220,
  iceAccelMul: 0.35,
  iceDecelMul: 0.12,
  gravUp: 1300,       // while rising and holding jump
  grav: 2600,         // falling or jump released
  maxFall: 760,
  jumpV: 560,
  jumpRunBonus: 0.3,  // extra jump speed per px/s of horizontal speed
  stompBounce: 430,
  stompBounceHeld: 640,
  springV: 980,
  springVHeld: 1180,
  coyote: 0.09,
  jumpBuffer: 0.12,
};

// Tile behaviour flags. Grid stores these characters directly.
const TILES = {
  '.': {},
  '#': { solid: true, ground: true },
  'B': { solid: true, brick: true },
  '$': { solid: true, brick: true, block: true, contents: 'multicandy' },
  '?': { solid: true, block: true, contents: 'candy' },
  'M': { solid: true, block: true, contents: 'power' },
  'L': { solid: true, block: true, contents: 'lollipop' },
  'U': { hidden: true, contents: 'oneup' },          // invisible until bumped from below
  'E': { solid: true, used: true },                   // used (empty) block
  'H': { solid: true, hard: true },
  '=': { oneway: true },
  '^': { hazard: true },
  '~': { liquid: true },
  'i': { solid: true, ice: true, ground: true },
  'T': { solid: true, spring: true },
  'x': { solid: true, crumble: true },
  'g': { solid: true, cannon: true },
  'w': { water: true },
  '(': { solid: true, conveyor: -1 },
  ')': { solid: true, conveyor: 1 },
};

function tileDef(ch) { return TILES[ch] || TILES['.']; }

// Visual + audio themes per world.
const THEMES = {
  cake: {
    name: 'Frosting Fields', music: 'fields',
    sky: ['#ffc9e3', '#fff2f8'], far: '#e6a6ff', mid: '#ff9cc8',
    ground: '#f6d28b', groundTop: '#ff7eb6', liquid: '#5a2d1a', liquidTop: '#8a4a2a',
    brick: '#e8b46a', oneway: '#ff5a8a', deco: ['lollipop', 'cupcake', 'candycane', 'bush'],
  },
  choco: {
    name: 'Chocolate Caverns', music: 'caverns',
    sky: ['#2a140c', '#47261a'], far: '#3a1e12', mid: '#5a3020',
    ground: '#6b3b22', groundTop: '#4a2412', liquid: '#5c2a12', liquidTop: '#a0522d',
    brick: '#c48a4a', oneway: '#d9a066', deco: ['crystal', 'chocodrip', 'mushroom'],
  },
  cloud: {
    name: 'Cotton Candy Skies', music: 'skies',
    sky: ['#9fd8ff', '#ffd0ea'], far: '#ffffff', mid: '#ffd6ee',
    ground: '#ffe3f1', groundTop: '#ffb6dc', liquid: '#9fd8ff', liquidTop: '#c8ecff',
    brick: '#f0c27a', oneway: '#ffffff', deco: ['balloon', 'star'],
  },
  ice: {
    name: 'Sorbet Summit', music: 'summit',
    sky: ['#c4b5ff', '#dcfff1'], far: '#f3ecff', mid: '#b8f0dc',
    ground: '#c9b4ff', groundTop: '#ffffff', liquid: '#7fc8ff', liquidTop: '#c8ecff',
    brick: '#f2c98a', oneway: '#9ee6ff', deco: ['cone', 'scoop', 'snowcookie'],
  },
  caramel: {
    name: 'Caramel Canyon', music: 'canyon',
    sky: ['#ff9a5a', '#ffd1a8'], far: '#e07a3a', mid: '#c8622a',
    ground: '#d9883a', groundTop: '#f2c063', liquid: '#c8661c', liquidTop: '#ffb347',
    brick: '#e8b46a', oneway: '#b5713a', deco: ['pretzel', 'pie', 'donut'],
  },
  factory: {
    name: "Baron Von Bland's Factory", music: 'factory',
    sky: ['#4a4a52', '#77777f'], far: '#5a5a62', mid: '#6a6a72',
    ground: '#8a8a92', groundTop: '#a0a0a8', liquid: '#6f7560', liquidTop: '#9aa184',
    brick: '#9a9aa2', oneway: '#b0b0b8', deco: ['gear', 'sign', 'pipe'],
  },
};

// Enemy / object characters pulled out of level grids at load time.
const SPAWN_CHARS = new Set(['P', 'o', '1', '2', '3', 'K', 'G', 's', 'j', 'k', 'b', 'u', 'f', 'r', 'X', '>', '<', 'v', 'A', 'd', 'q', 'I', 'O']);
// Characters inside water that should leave water behind when the spawn is removed.
const WATER_SPAWN = new Set(['q', 'O']);

if (typeof module !== 'undefined') module.exports = { TILE, VIEW_ROWS, VIEW_H, STEP, PHYS, TILES, tileDef, THEMES, SPAWN_CHARS, WATER_SPAWN };
