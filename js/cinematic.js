'use strict';
/*
  Cinematics: each shot is a wide illustrated scene that the camera slowly pans/zooms across
  while captions (and optional voice clips) tell the story.

  - Final art: put a wide PNG at assets/backgrounds/cine_<id>_0.png (see ASSETS.md); it replaces
    the code-drawn placeholder scene.
  - Voice: put clips at assets/voice/<voice id>.mp3 (see VOICE.md). Missing clips are skipped.
*/

// ---------------------------------------------------------------- scene painting helpers
const Cine = {
  ground(ctx, w, top, body, y, theme) {
    y = y || 380;
    const tt = theme && Art.img(theme + '_top', 0), tf = theme && Art.img(theme + '_fill', 0);
    if (tt) {
      // real ground tiles
      for (let x = 0; x < w; x += 32) {
        ctx.drawImage(tt, x, y, 32, 32);
        for (let yy = y + 32; yy < 448; yy += 32) if (tf) ctx.drawImage(tf, x, yy, 32, 32);
      }
      return;
    }
    if (!Art.placeholders) return;
    ctx.fillStyle = body; ctx.fillRect(0, y, w, 448 - y);
    ctx.fillStyle = top; ctx.fillRect(0, y, w, 14);
    for (let x = 0; x < w; x += 26) { Art.rr(ctx, x + 6, y + 6, 9, 12 + ((x * 7) % 11), 4); ctx.fill(); }
  },
  layers(ctx, theme, w, skyOverride) {
    const t = THEMES[theme];
    const skyIm = !skyOverride && Art.img(theme + '_sky', 0);
    if (skyIm) ctx.drawImage(skyIm, 0, 0, w, 448);
    else {
      const g = ctx.createLinearGradient(0, 0, 0, 448);
      const sky = skyOverride || t.sky;
      g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, 448);
    }
    const S = App.S;
    for (const [layer, off] of [['far', 0], ['near', 300]]) {
      const c = BG.strip(theme, layer, S);
      if (!c) continue;
      for (let x = -off; x < w; x += BG.STRIP_W) ctx.drawImage(c, x, 0, BG.STRIP_W, 448);
    }
  },
  sun(ctx, x, y, r, col) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, col || 'rgba(255,255,225,1)'); g.addColorStop(1, 'rgba(255,255,225,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  },
  bakery(ctx, x, gy, s, night) {
    ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
    const bw = 220;
    ctx.fillStyle = night ? '#c8a8c0' : '#fff0f6'; ctx.fillRect(-bw / 2, -150, bw, 150);
    ctx.fillStyle = night ? '#a04a7a' : '#ff5fa2';
    ctx.fillRect(-bw / 2 - 14, -178, bw + 28, 28);
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(-bw / 2 + (i + 0.5) * bw / 8, -150, bw / 16, 0, Math.PI); ctx.fill(); }
    // roof
    ctx.fillStyle = night ? '#8a3a6a' : '#ff8fc3';
    ctx.beginPath(); ctx.moveTo(-bw / 2 - 24, -178); ctx.lineTo(0, -250); ctx.lineTo(bw / 2 + 24, -178); ctx.fill();
    // giant cupcake sign on the roof
    ctx.save(); ctx.translate(0, -214); ctx.scale(1.4, 1.4); PH.cupcake(ctx, 28, 30); ctx.restore();
    Art.text(ctx, "KRISTIE'S BAKERY", 0, -164, 15, { shadow: false });
    ctx.fillStyle = '#c98b4e'; Art.rr(ctx, -20, -66, 40, 66, 18); ctx.fill();
    ctx.fillStyle = night ? '#ffe9a0' : '#bfe8ff';
    Art.rr(ctx, -bw / 2 + 16, -120, 56, 44, 8); ctx.fill(); Art.rr(ctx, bw / 2 - 72, -120, 56, 44, 8); ctx.fill();
    ctx.restore();
  },
  copter(ctx, x, y, s, t, opts) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    Art.sprite(ctx, 'baron_copter', Math.floor(t * 20) % 2, 0, 0, 100, 84, false, PH.baronCopter, Object.assign({ t }, opts || {}));
    ctx.restore();
  },
  kristie(ctx, x, gy, s, pose, t) {
    ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
    const key = 'kristie_big_' + (pose === 'cheer' ? 'cheer' : 'idle');
    Art.sprite(ctx, key, Math.floor(t * 2) % 2, 0, 0, 40, 66, false, PH.kristie, { pose: pose || 'idle', big: true, t, phase: t * 2 });
    ctx.restore();
  },
  crowd(ctx, x0, x1, gy, t, happyFn, seed) {
    const kinds = ['sourball', 'jellybean', 'donut', 'gumball', 'jawbreaker', 'urchin'];
    const r = U.rng(seed || 3);
    for (let x = x0; x < x1; x += 46 + r() * 30) {
      const k = kinds[Math.floor(r() * kinds.length)];
      const hop = Math.abs(Math.sin(t * 4 + x)) * 8;
      ctx.save(); ctx.translate(x, gy - hop); ctx.scale(1.4, 1.4);
      drawSweet(ctx, k, 0, 0, Math.floor(t * 4 + x) % 2, { happy: happyFn(x), variant: Math.floor(r() * 3), flip: r() > 0.5 });
      ctx.restore();
    }
  },
  rain(ctx, w, t) {
    ctx.strokeStyle = 'rgba(200,190,255,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 140; i++) {
      const x = (i * 97 + t * 300) % (w + 100) - 50, y = (i * 53 + t * 700) % 470 - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  },
  pages(ctx, t, x0, y0, spread, n) {
    for (let i = 0; i < n; i++) {
      const px = x0 + ((i * 137 + t * 90) % spread), py = y0 + Math.sin(t * 2 + i) * 40 + (i * 29) % 120;
      ctx.save(); ctx.translate(px, py); ctx.rotate(t * 2 + i); PH.recipePage(ctx, 20, 26, 0, { t: t + i }); ctx.restore();
    }
  },
  blandifier(ctx, x, gy, s, t, on) {
    ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
    ctx.fillStyle = '#6a6a72'; Art.rr(ctx, -70, -120, 140, 120, 10); ctx.fill();
    ctx.fillStyle = '#8a8a92'; Art.rr(ctx, -56, -106, 112, 50, 8); ctx.fill();
    for (let i = 0; i < 5; i++) Art.circle(ctx, -40 + i * 20, -82, 6, on ? (Math.floor(t * 6 + i) % 2 ? '#ff4040' : '#ffd040') : '#444448');
    // dish
    ctx.fillStyle = '#a0a0a8';
    ctx.beginPath(); ctx.ellipse(40, -150, 50, 22, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#55555d'; ctx.fillRect(10, -150, 14, 34);
    Art.text(ctx, 'BLAND-IFIER', 0, -30, 14, { color: '#e8e8ee', shadow: false });
    // lever
    ctx.strokeStyle = '#3a3a42'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(-90, on ? -80 : -10); ctx.stroke();
    Art.circle(ctx, -90, on ? -80 : -10, 8, '#d02020');
    ctx.restore();
  },
};

// ---------------------------------------------------------------- scenes (code-drawn placeholders)
const SCENES = {
  kingdom: { w: 1600, draw(ctx, t) {
    Cine.layers(ctx, 'cake', 1600);
    Cine.sun(ctx, 1250, 90, 120);
    Cine.ground(ctx, 1600, '#ff7eb6', '#f6d28b');
    Cine.crowd(ctx, 80, 1550, 384, t, () => true, 7);
  } },
  bakery: { w: 1200, draw(ctx, t) {
    Cine.layers(ctx, 'cake', 1200);
    Cine.ground(ctx, 1200, '#ff7eb6', '#f6d28b');
    Cine.bakery(ctx, 520, 384, 1.25, false);
    Cine.kristie(ctx, 820, 384, 1.8, 'idle', t);
    ctx.save(); ctx.translate(900, 300 + Math.sin(t * 2) * 6); ctx.scale(1.6, 1.6); PH.cookbook(ctx, 34, 40, 0, { t }); ctx.restore();
    Cine.crowd(ctx, 980, 1180, 384, t, () => true, 2);
  } },
  storm: { w: 1400, draw(ctx, t, st) {
    Cine.layers(ctx, 'cake', 1400, ['#241a3a', '#5a3a6a']);
    ctx.fillStyle = 'rgba(30,10,40,0.45)'; ctx.fillRect(0, 0, 1400, 448);
    Cine.ground(ctx, 1400, '#8a3a6a', '#6a4a5a');
    Cine.bakery(ctx, 420, 384, 1.2, true);
    const cx = U.lerp(1500, 760, U.easeOutCubic(Math.min(1, st / 4)));
    Cine.copter(ctx, cx, 200 + Math.sin(t * 2) * 8, 1.7, t);
    Cine.rain(ctx, 1400, t);
    if (Math.floor(t * 1.7) % 4 === 0 && (t * 1.7) % 1 < 0.15) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 0, 1400, 448); }
  } },
  theft: { w: 1400, draw(ctx, t) {
    Cine.layers(ctx, 'cake', 1400, ['#2a1a40', '#6a4a80']);
    ctx.fillStyle = 'rgba(30,10,40,0.35)'; ctx.fillRect(0, 0, 1400, 448);
    Cine.ground(ctx, 1400, '#8a3a6a', '#6a4a5a');
    Cine.copter(ctx, 330, 210 + Math.sin(t * 2) * 6, 1.7, t);
    ctx.save(); ctx.translate(360, 250); ctx.scale(1.5, 1.5); PH.cookbook(ctx, 34, 40, 0, { t }); ctx.restore();
    Cine.pages(ctx, t, 420, 60, 960, 16);
    Cine.rain(ctx, 1400, t);
  } },
  blandify: { w: 1600, draw(ctx, t, st) {
    Cine.layers(ctx, 'cake', 1600);
    Cine.ground(ctx, 1600, '#ff7eb6', '#f6d28b');
    const beamX = U.lerp(260, 1650, Math.min(1, st / 7));
    // everything the beam has passed turns grey
    ctx.fillStyle = 'rgba(90,90,100,0.45)'; ctx.fillRect(0, 0, beamX, 448);
    Cine.copter(ctx, 170, 150 + Math.sin(t * 2) * 6, 1.6, t);
    // ray
    const g = ctx.createLinearGradient(220, 0, beamX, 0);
    g.addColorStop(0, 'rgba(200,200,210,0.9)'); g.addColorStop(1, 'rgba(160,160,170,0.2)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(230, 150); ctx.lineTo(beamX, 300); ctx.lineTo(beamX, 440); ctx.lineTo(230, 175); ctx.fill();
    Cine.crowd(ctx, 300, 1560, 384, t, (x) => x > beamX, 11);
  } },
  hero: { w: 1400, draw(ctx, t) {
    Cine.layers(ctx, 'cake', 1400, ['#ffb3a0', '#fff0e0']);
    Cine.sun(ctx, 1150, 260, 220, 'rgba(255,230,170,1)');
    ctx.fillStyle = '#ff9cc8';
    ctx.beginPath(); ctx.moveTo(0, 448); ctx.quadraticCurveTo(260, 250, 560, 448); ctx.fill();
    Cine.ground(ctx, 1400, '#ff7eb6', '#f6d28b', 400);
    Cine.kristie(ctx, 270, 330, 2.2, 'cheer', t);
    // the six worlds on the horizon
    const cols = ['#ff5fa2', '#a0522d', '#5ab0ff', '#8a6aff', '#e07a1a', '#6a6a72'];
    cols.forEach((c, i) => { Art.glossBall(ctx, 660 + i * 115, 360 - Math.sin(i) * 20, 26, '#ffffff', c); Art.text(ctx, String(i + 1), 660 + i * 115, 360 - Math.sin(i) * 20, 18, { shadow: false }); });
    Cine.pages(ctx, t, 640, 60, 720, 8);
  } },
  switchoff: { w: 1400, draw(ctx, t, st) {
    Cine.layers(ctx, 'factory', 1400);
    Cine.ground(ctx, 1400, '#a0a0a8', '#8a8a92', 384, 'factory');
    const on = st < 2.2;
    if (Art.placeholders) Cine.blandifier(ctx, 520, 384, 1.6, t, on);
    ctx.save(); ctx.translate(330, 384); ctx.scale(1.6, 1.6); Art.sprite(ctx, on ? 'baron_sad' : 'baron_happy', 0, 0, 0, 40, 100, false, PH.baronStand, { mood: on ? 'sad' : 'happy' }); ctx.restore();
    Cine.kristie(ctx, 200, 384, 1.7, on ? 'idle' : 'cheer', t);
    if (!on) {
      const r = (st - 2.2) * 420;
      const cols = ['#ff5fa2', '#ffb347', '#ffe27a', '#7fe0a0', '#7fd0ff', '#c99bff'];
      cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 22; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(560, 230, Math.max(1, r - i * 22), 0, Math.PI * 2); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
  } },
  celebrate: { w: 1600, draw(ctx, t) {
    Cine.layers(ctx, 'cake', 1600);
    Cine.sun(ctx, 400, 90, 140);
    Cine.ground(ctx, 1600, '#ff7eb6', '#f6d28b');
    Cine.crowd(ctx, 60, 1550, 384, t, () => true, 21);
    Cine.kristie(ctx, 800, 384, 2, 'cheer', t);
    ctx.save(); ctx.translate(800, 210 + Math.sin(t * 3) * 5); ctx.scale(1.6, 1.6); PH.cookbook(ctx, 34, 40, 0, { t }); ctx.restore();
    // pages flying home to the book
    for (let i = 0; i < 10; i++) {
      const k = ((t * 0.35 + i / 10) % 1);
      const sx = i % 2 ? 1650 : -50, sy = 40 + (i * 37) % 160;
      ctx.save(); ctx.translate(U.lerp(sx, 800, k), U.lerp(sy, 190, k)); ctx.rotate(t * 3 + i);
      PH.recipePage(ctx, 20, 26, 0, { t }); ctx.restore();
    }
  } },
  baking: { w: 1200, draw(ctx, t) {
    Cine.layers(ctx, 'cake', 1200, ['#ffd6a8', '#fff2f8']);
    Cine.ground(ctx, 1200, '#ff7eb6', '#f6d28b');
    Cine.bakery(ctx, 300, 384, 1.1, false);
    Cine.kristie(ctx, 620, 384, 1.9, 'cheer', t);
    ctx.save(); ctx.translate(860, 384); ctx.scale(1.7, 1.7); PH.baronStand(ctx, 40, 100, 0, { mood: 'happy', cake: true }); ctx.restore();
    // giant rainbow cake between them
    const cols = ['#ff5fa2', '#ffb347', '#ffe27a', '#7fe0a0', '#7fd0ff', '#c99bff'];
    cols.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(700, 370 - k * 14, 90, 14); });
    ctx.fillStyle = '#ffffff'; Art.rr(ctx, 694, 280, 102, 16, 8); ctx.fill();
    Art.circle(ctx, 745, 276, 7, '#e8102e');
    for (let i = 0; i < 6; i++) Art.text(ctx, '♥', 650 + i * 40, 150 - ((t * 30 + i * 40) % 120), 18, { color: '#ff5fa2', shadow: false });
  } },
};

// World intro scenes reuse each world's own backdrop and its soured locals
const WORLD_SWEETS = [
  ['sourball', 'jellybean', 'jawbreaker'], ['urchin', 'fudgeblob', 'jawbreaker'], ['taffybat', 'jellybean', 'sourball'],
  ['urchin', 'gummyfish', 'donut'], ['donut', 'gumball', 'jellybean'], ['gruel', 'urchin', 'jawbreaker'],
  ['jellybean', 'gumball', 'sourball'],
];
WORLDS.forEach((W, i) => {
  SCENES['world' + (i + 1)] = { w: 1400, draw(ctx, t) {
    Cine.layers(ctx, W.theme, 1400);
    const th = THEMES[W.theme];
    Cine.ground(ctx, 1400, th.groundTop, th.ground, 384, W.theme);
    const kinds = WORLD_SWEETS[i];
    for (let k = 0; k < 9; k++) {
      const x = 260 + k * 120, kind = kinds[k % kinds.length];
      const fly = kind === 'taffybat' || kind === 'gummyfish';
      ctx.save(); ctx.translate(x, (fly ? 250 + Math.sin(t * 3 + k) * 20 : 384 - Math.abs(Math.sin(t * 3 + k)) * 5)); ctx.scale(1.5, 1.5);
      drawSweet(ctx, kind, 0, 0, Math.floor(t * 4 + k) % 2, { variant: k % 3 });
      ctx.restore();
    }
    if (!Art.placeholders) return;
    if (i === 5) Cine.blandifier(ctx, 1250, 384, 1.3, t, true);
    else { ctx.save(); ctx.translate(1290, 384); ctx.fillStyle = '#5a5a62'; ctx.fillRect(-3, -120, 6, 120); ctx.fillStyle = '#8a8a92'; ctx.fillRect(3, -118, 60, 38); Art.text(ctx, 'BLAND', 33, -99, 12, { shadow: false }); ctx.restore(); }
  } };
});

// Story stills from the first art pack, used when a scene's wide panorama isn't there yet
const CINE_STILLS = {
  bakery: 'story_1', storm: 'story_2', theft: 'story_2', blandify: 'story_3', hero: 'story_4',
  celebrate: 'ending_2', baking: 'ending_1', kingdom: 'title_bg',
};

// ---------------------------------------------------------------- the shot lists
// who: 'narrator' | 'kristie' | 'baron'.  voice: clip id in assets/voice/
const INTRO_SHOTS = [
  { scene: 'kingdom', cam: [{ x: 420, z: 1.15 }, { x: 1180, z: 1.15 }], lines: [
    { who: 'narrator', voice: 'n_intro_1', text: 'Far away lies Candy Land — a kingdom of frosting hills and lollipop trees, where every sweet lives happily.' },
  ] },
  { scene: 'bakery', cam: [{ x: 600, z: 1.0 }, { x: 820, z: 1.6, y: 260 }], lines: [
    { who: 'narrator', voice: 'n_intro_2', text: 'In a little pink bakery lives Kristie, the kindest baker of all, keeper of the Secret Candy Cookbook.' },
    { who: 'narrator', voice: 'n_intro_3', text: 'Every recipe for every treat ever made is written inside its pages.' },
  ] },
  { scene: 'storm', cam: [{ x: 420, z: 1.2 }, { x: 760, z: 1.3, y: 220 }], lines: [
    { who: 'narrator', voice: 'n_intro_4', text: 'But one sour, stormy night, a shadow fell over the bakery...' },
    { who: 'baron', voice: 'b_intro_1', text: 'Ha! At last, the Secret Candy Cookbook is MINE!' },
  ] },
  { scene: 'theft', cam: [{ x: 360, z: 1.35, y: 230 }, { x: 1050, z: 1.1 }], lines: [
    { who: 'narrator', voice: 'n_intro_5', text: 'Baron Von Bland snatched the cookbook, tore out its pages, and scattered them to every corner of the land.' },
  ] },
  { scene: 'blandify', cam: [{ x: 360, z: 1.3 }, { x: 1200, z: 1.1 }], lines: [
    { who: 'baron', voice: 'b_intro_2', text: 'No more cupcakes! No more candy! From this day on, everything shall be BLAND!' },
    { who: 'narrator', voice: 'n_intro_6', text: 'Then he fired his terrible Bland-ifier. Friendly sweets turned sour, stale and grumpy — and marched off to serve him.' },
  ] },
  { scene: 'hero', cam: [{ x: 300, z: 1.5, y: 260 }, { x: 900, z: 1.05 }], lines: [
    { who: 'kristie', voice: 'k_intro_1', text: 'Not on my watch! Hang on, Candy Land — I\'m coming!' },
    { who: 'narrator', voice: 'n_intro_7', text: 'Kristie tied her apron, grabbed her whisk, and set off to win back every recipe... and cure every soured sweet.' },
  ] },
];

const WORLD_INTRO_TEXT = [
  'The Bland-ifier\'s first blast soured the sunny Frosting Fields. Sourballs and jelly beans now guard the meadows. Let\'s set them free!',
  'Deep in the Chocolate Caverns, the fudge folk have gone grumpy. The hot fudge is bubbling and the cookie bridges are crumbling!',
  'Pages fluttered up into the Cotton Candy Skies, where soured taffy bats now flap between the clouds.',
  'Brrr! The Baron froze Sorbet Summit solid. Watch your step on the ice, and look out for falling icicles!',
  'Gumball cannons line Caramel Canyon. The stale donuts are rolling and the caramel is molten hot!',
  'At last: Baron Von Bland\'s Factory, where the Bland-ifier itself hums away. Everything here is grey... for now.',
  'You found every golden ingredient! A secret door swings open to the Sugar Stars, where only the boldest bakers dare to go.',
];
const WORLD_SHOTS = WORLD_INTRO_TEXT.map((text, i) => [
  { scene: 'world' + (i + 1), title: `World ${i + 1}: ${WORLDS[i].name}`, cam: [{ x: 420, z: 1.2 }, { x: 1000, z: 1.1 }], lines: [
    { who: 'narrator', voice: 'n_world_' + (i + 1), text },
  ] },
]);

const OUTRO_SHOTS = [
  { scene: 'switchoff', cam: [{ x: 420, z: 1.3 }, { x: 620, z: 1.05 }], lines: [
    { who: 'narrator', voice: 'n_outro_1', text: 'Barty pulled the lever and switched off the Bland-ifier for good, and a wave of color rolled across Candy Land.' },
  ] },
  { scene: 'celebrate', cam: [{ x: 400, z: 1.2 }, { x: 1100, z: 1.2 }], lines: [
    { who: 'narrator', voice: 'n_outro_2', text: 'Every soured sweet became its sweet old self again, and every page flew home to the Secret Candy Cookbook.' },
  ] },
  { scene: 'baking', cam: [{ x: 500, z: 1.05 }, { x: 740, z: 1.45, y: 280 }], lines: [
    { who: 'narrator', voice: 'n_outro_3', text: 'And in a little pink bakery, two bakers began a brand-new recipe together: kindness. It\'s best when it\'s shared.' },
    { who: 'kristie', voice: 'k_outro_1', text: 'Welcome to the bakery, Barty!' },
    { who: 'baron', voice: 'b_outro_1', text: 'Thank you, Kristie. This is the sweetest day of my life.' },
  ] },
];

// ---------------------------------------------------------------- the player
class CinematicScreen {
  constructor(app, shots, next) {
    this.app = app; this.shots = shots; this.next = next;
    this.i = 0; this.li = 0; this.st = 0; this.lt = 0; this.chars = 0; this.t = 0;
    this.out = 0; this.voice = null; this.done = false;
  }
  enter() { AudioSys.play(this.shots === OUTRO_SHOTS ? 'ending' : 'map'); this.startLine(); }
  get shot() { return this.shots[this.i]; }
  get line() { return this.shot.lines[this.li]; }
  startLine() {
    this.lt = 0; this.chars = 0;
    if (this.voice) this.voice.stop();
    this.voice = AudioSys.voice(this.line.voice);
  }
  finish() {
    if (this.done) return;
    this.done = true;
    if (this.voice) this.voice.stop();
    this.app.go(this.next());
  }
  advance() {
    if (this.li < this.shot.lines.length - 1) { this.li++; this.startLine(); return; }
    if (this.i < this.shots.length - 1) { this.i++; this.li = 0; this.st = 0; this.startLine(); return; }
    this.finish();
  }
  update(dt) {
    this.t += dt; this.st += dt; this.lt += dt;
    const text = this.line.text;
    this.chars = Math.min(text.length, this.chars + dt * 42);
    if (Input.pressed('pause') || Input.pressed('back')) { AudioSys.sfx('back'); this.finish(); return; }
    let click = false;
    if (Input.pointer.clicked) {
      Input.pointer.clicked = false;
      const pt = this.app.pointerLogical();
      if (pt.x > this.app.viewW - 110 && pt.y < 50) { this.finish(); return; }
      click = true;
    }
    if (Input.pressed('confirm') || click) {
      if (this.chars < text.length) this.chars = text.length;
      else { AudioSys.sfx('select'); this.advance(); }
      return;
    }
    // auto-advance once the line is read (and its voice clip, if any, has finished)
    const readTime = 1.6 + text.length / 16;
    const voiceBusy = this.voice && this.voice.playing();
    if (this.chars >= text.length && !voiceBusy && this.lt > readTime) this.advance();
  }
  render(ctx) {
    const app = this.app;
    const W = app.viewW, H = app.viewH, S = app.S;
    const shot = this.shot;
    const scene = SCENES[shot.scene];
    const sw = scene.w;
    // camera: total shot length ≈ sum of line read times
    const total = shot.lines.reduce((a, l) => a + 1.6 + l.text.length / 16, 0);
    const k = U.easeInOut(Math.min(1, this.st / Math.max(3, total)));
    const a = shot.cam[0], b = shot.cam[1];
    let z = U.lerp(a.z || 1, b.z || 1, k);
    // the picture fills the area between the top bar and the caption strip
    const top = 34, B = 132, RH = H - top - B;
    const minZ = Math.max(1, (W / RH * 448) / sw);
    z = Math.max(z, minZ);
    const sc = (RH / 448) * z;
    const halfW = W / 2 / sc, halfH = RH / 2 / sc;
    const cx = U.clamp(U.lerp(a.x, b.x, k), halfW, sw - halfW);
    const cy = U.clamp(U.lerp(a.y || 224, b.y || 224, k), halfH, 448 - halfH);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, top * S, W * S, RH * S); ctx.clip();
    ctx.setTransform(S * sc, 0, 0, S * sc, (W / 2 - cx * sc) * S, (top + RH / 2 - cy * sc) * S);
    const im = Art.img('cine_' + shot.scene, 0);
    const still = !im && CINE_STILLS[shot.scene] && Art.img(CINE_STILLS[shot.scene], 0);
    if (im) ctx.drawImage(im, 0, 0, sw, 448);
    else if (still) {
      // a story still covers the wide scene (cropped to fit) until the panorama is made
      const k2 = Math.max(sw / still.width, 448 / still.height);
      const dw = still.width * k2, dh = still.height * k2;
      ctx.drawImage(still, (sw - dw) / 2, (448 - dh) / 2, dw, dh);
    } else scene.draw(ctx, this.t, this.st);
    ctx.restore();

    ctx.save(); ctx.setTransform(S, 0, 0, S, 0, 0);
    // fade in at the start of each shot
    if (this.st < 0.6) { ctx.fillStyle = `rgba(43,15,31,${1 - this.st / 0.6})`; ctx.fillRect(0, top, W, RH); }
    // letterbox bars
    ctx.fillStyle = '#2b0f1f';
    ctx.fillRect(0, 0, W, top); ctx.fillRect(0, H - B, W, B);
    ctx.fillStyle = '#ff7eb6'; ctx.fillRect(0, H - B, W, 3);
    if (shot.title) Art.text(ctx, shot.title, W / 2, top + 36, 30, { stroke: '#c2407e', strokeWidth: 7 });
    // caption
    const line = this.line;
    const cw = Math.min(W - 40, 760);
    const lines = Art.wrap(ctx, line.text.slice(0, Math.floor(this.chars)), cw - 20, 18, 600);
    const bx = W / 2 - cw / 2;
    let ty = H - B + 26;
    if (line.who !== 'narrator') {
      Art.text(ctx, line.who === 'baron' ? 'Baron Von Bland' : 'Kristie', bx + 10, ty, 15, { align: 'left', color: line.who === 'baron' ? '#c8c8d0' : '#ff9cc8', shadow: false });
      ty += 22;
    }
    lines.slice(0, 3).forEach((l, i) => Art.text(ctx, l, bx + 10, ty + i * 24, 18, { align: 'left', color: '#ffffff', shadow: false, weight: 600 }));
    // skip button
    Art.text(ctx, 'Skip ▶▶', W - 18, 17, 13, { align: 'right', color: 'rgba(255,255,255,0.8)', shadow: false });
    Art.text(ctx, Input.usingTouch ? 'Tap to continue' : 'Space: next   Esc: skip', 18, H - 17, 12, { align: 'left', color: 'rgba(255,255,255,0.6)', shadow: false });
    // shot progress dots
    for (let i = 0; i < this.shots.length && this.shots.length > 1; i++) Art.circle(ctx, W / 2 - (this.shots.length - 1) * 8 + i * 16, H - 17, 4, i === this.i ? '#ff7eb6' : 'rgba(255,255,255,0.35)');
    ctx.restore();
  }
}
