'use strict';
// Drawing helpers + optional image assets.
//
// Every sprite in the game is drawn through Art.sprite(). If a PNG for that sprite exists in
// assets/ (see ASSETS.md and ASSET_LIST below) it is drawn; otherwise a code-drawn
// placeholder is used. So final art can be dropped in without touching game code.

const FONT = "'Fredoka', 'Trebuchet MS', 'Arial Rounded MT Bold', sans-serif";

// key -> number of frames. Files: assets/<folder>/<key>_<frame>.png  (frame 0..n-1)
// Single-frame sprites use <key>_0.png as well, to keep the rule simple.
const ASSET_LIST = {
  // ---- Kristie (bottom-centre anchored)
  sprites: {
    kristie_small_idle: 2, kristie_small_walk: 8, kristie_small_run: 8, kristie_small_jump: 1, kristie_small_fall: 1,
    kristie_small_skid: 1, kristie_small_cheer: 1, kristie_small_dead: 1, kristie_small_swim: 2,
    kristie_big_idle: 2, kristie_big_walk: 8, kristie_big_run: 8, kristie_big_jump: 1, kristie_big_fall: 1,
    kristie_big_skid: 1, kristie_big_cheer: 1, kristie_big_swim: 2,
    kristie_power_idle: 2, kristie_power_walk: 8, kristie_power_run: 8, kristie_power_jump: 1, kristie_power_fall: 1,
    kristie_power_skid: 1, kristie_power_cheer: 1, kristie_power_swim: 2, kristie_power_throw: 1,
    // enemies
    sourball_walk: 2, sourball_squash: 1,
    gruel_walk: 2, gruel_squash: 1,
    donut_roll: 1, donut_squash: 1,
    jellybean_idle: 1, jellybean_hop: 1, jellybean_squash: 1,
    jawbreaker_walk: 2, jawbreaker_ball: 1,
    taffybat_fly: 2,
    urchin_walk: 2,
    fudgeblob: 2,
    gumball: 1,
    gummyfish_swim: 2,
    icicle: 1,
    // cured ("un-soured") sweets, shown when Kristie defeats them
    sourball_happy: 1, donut_happy: 1, jellybean_happy: 1, jawbreaker_happy: 1, taffybat_happy: 1,
    urchin_happy: 1, fudgeblob_happy: 1, gumball_happy: 1, gummyfish_happy: 1,
    // boss + cutscene characters
    baron_copter: 2, baron_copter_hurt: 1, baron_copter_defeated: 1,
    baron_stand: 1, baron_sad: 1, baron_happy: 1,
    kristie_portrait: 1, baron_portrait: 1,
    // items
    candy: 1, cupcake: 1, whisk: 1, lollipop: 1, cherry: 1,
    ingredient_1: 1, ingredient_2: 1, ingredient_3: 1,
    recipe_page: 1, cookbook: 1, cookie: 1,
    checkpoint_off: 1, checkpoint_on: 1,
    platform: 1,
    secret_door: 1, secret_exit: 1,
    // unique castle bosses (frames 0-1 moving, plus hurt and stunned)
    boss_tank: 2, boss_tank_hurt: 1, boss_tank_stunned: 1, boss_blimp: 2, boss_blimp_hurt: 1, boss_blimp_stunned: 1,
    boss_walker: 2, boss_walker_hurt: 1, boss_walker_stunned: 1, boss_cannon: 2, boss_cannon_hurt: 1, boss_cannon_stunned: 1,
    // attack animations: windup, charge, release, recovery
    boss_tank_attack: 4, boss_blimp_attack: 4, boss_walker_attack: 4, boss_cannon_attack: 4,
    // Cookbook illustrations, one per recipe (recipe_1_1 ... recipe_7_3)
    recipe_1_1: 1, recipe_1_2: 1, recipe_1_3: 1, recipe_1_4: 1, recipe_2_1: 1, recipe_2_2: 1, recipe_2_3: 1, recipe_2_4: 1, recipe_3_1: 1, recipe_3_2: 1, recipe_3_3: 1, recipe_3_4: 1, recipe_4_1: 1, recipe_4_2: 1, recipe_4_3: 1, recipe_4_4: 1, recipe_5_1: 1, recipe_5_2: 1, recipe_5_3: 1, recipe_5_4: 1, recipe_6_1: 1, recipe_6_2: 1, recipe_6_3: 1, recipe_6_4: 1, recipe_7_1: 1, recipe_7_2: 1, recipe_7_3: 1,
  },
  // ---- 32x32 tiles (drawn at tile size). Theme-specific ones are prefixed with the theme key.
  tiles: {
    brick: 1, block: 2, block_used: 1, hard: 1, spikes: 1, ice: 1, spring: 2, crumble: 1,
    cannon: 1, conveyor: 4, water_top: 2, water_fill: 1,
    cake_top: 1, cake_fill: 1, cake_oneway: 1, cake_liquid_top: 2, cake_liquid_fill: 1,
    choco_top: 1, choco_fill: 1, choco_oneway: 1, choco_liquid_top: 2, choco_liquid_fill: 1,
    cloud_top: 1, cloud_fill: 1, cloud_oneway: 1, cloud_liquid_top: 2, cloud_liquid_fill: 1,
    ice_top: 1, ice_fill: 1, ice_oneway: 1, ice_liquid_top: 2, ice_liquid_fill: 1,
    caramel_top: 1, caramel_fill: 1, caramel_oneway: 1, caramel_liquid_top: 2, caramel_liquid_fill: 1,
    factory_top: 1, factory_fill: 1, factory_oneway: 1, factory_liquid_top: 2, factory_liquid_fill: 1,
  },
  // ---- Backgrounds: sky fills the screen; far/near repeat horizontally (parallax)
  backgrounds: {
    cake_sky: 1, cake_far: 1, cake_near: 1,
    choco_sky: 1, choco_far: 1, choco_near: 1,
    cloud_sky: 1, cloud_far: 1, cloud_near: 1,
    ice_sky: 1, ice_far: 1, ice_near: 1,
    caramel_sky: 1, caramel_far: 1, caramel_near: 1,
    factory_sky: 1, factory_far: 1, factory_near: 1,
    title_bg: 1, map_bg: 1,
    // story stills (used in the cinematics until the wide cine_* panoramas exist)
    story_1: 1, story_2: 1, story_3: 1, story_4: 1, ending_1: 1, ending_2: 1,
    // wide cinematic scenes the camera pans across (see ASSETS.md for sizes)
    cine_kingdom: 1, cine_bakery: 1, cine_storm: 1, cine_theft: 1, cine_blandify: 1, cine_hero: 1,
    cine_world1: 1, cine_world2: 1, cine_world3: 1, cine_world4: 1, cine_world5: 1, cine_world6: 1, cine_world7: 1,
    cine_switchoff: 1, cine_celebrate: 1, cine_baking: 1,
  },
  ui: {
    logo: 1, hud_life: 1, hud_candy: 1, hud_ingredient_empty: 1, map_node: 1, map_node_locked: 1,
    map_node_castle: 1, panel: 1, button: 1, button_selected: 1,
  },
};

const Art = {
  images: {},   // key -> [Image|null per frame]
  loadedCount: 0,
  total: 0,
  done: 0,
  // Code-drawn placeholder art is only used when testing with ?placeholders=1.
  // Normally the game shows real art or nothing.
  placeholders: typeof location !== 'undefined' && new URLSearchParams(location.search).get('placeholders') === '1',

  // Loads every image; resolves when all have loaded or failed (missing files are fine).
  loadAssets() {
    const jobs = [];
    for (const folder in ASSET_LIST) {
      for (const key in ASSET_LIST[folder]) {
        const n = ASSET_LIST[folder][key];
        this.images[key] = new Array(n).fill(null);
        for (let i = 0; i < n; i++) {
          this.total++;
          jobs.push(new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              const fin = () => { this.images[key][i] = img; this.loadedCount++; this.done++; resolve(); };
              // decode up front so the first frame that uses it doesn't stutter
              if (img.decode) img.decode().then(fin, fin); else fin();
            };
            img.onerror = () => { this.done++; resolve(); };
            img.src = `assets/${folder}/${key}_${i}.png`;
          }));
        }
      }
    }
    return Promise.all(jobs);
  },

  // Number of frames that actually loaded, counting from frame 0 (an animation can ship with
  // fewer frames than ASSET_LIST allows, e.g. the old 4-frame run while the 8-frame one is made).
  frameCount(key) {
    const arr = this.images[key];
    if (!arr) return 0;
    let n = 0;
    while (n < arr.length && arr[n]) n++;
    return n;
  },

  img(key, frame) {
    const arr = this.images[key];
    if (!arr) return null;
    const f = arr.length ? ((frame | 0) % arr.length + arr.length) % arr.length : 0;
    return arr[f] || null;
  },

  // Draw a sprite into a box whose bottom-centre is (cx, bottom). Returns true if an image was used.
  sprite(ctx, key, frame, cx, bottom, w, h, flip, placeholder, opts) {
    const im = this.img(key, frame);
    ctx.save();
    ctx.translate(cx, bottom);
    if (flip) ctx.scale(-1, 1);
    if (im) {
      ctx.drawImage(im, -w / 2, -h, w, h);
    } else if (placeholder && this.placeholders) {
      placeholder(ctx, w, h, frame, opts || {});
    }
    ctx.restore();
    return !!im;
  },

  // ---- primitive helpers
  rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
  circle(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  },
  ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  },
  glossBall(ctx, x, y, r, c1, c2) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    this.circle(ctx, x, y, r, g);
    ctx.globalAlpha *= 0.7;
    this.ellipse(ctx, x - r * 0.35, y - r * 0.45, r * 0.32, r * 0.2, '#ffffff');
    ctx.globalAlpha /= 0.7;
  },
  eyes(ctx, x, y, gap, r, angry, look) {
    look = look || 0;
    for (const s of [-1, 1]) {
      this.ellipse(ctx, x + s * gap, y, r, r * 1.25, '#ffffff');
      this.circle(ctx, x + s * gap + look * r * 0.35, y + r * 0.15, r * 0.6, '#2a1020');
      this.circle(ctx, x + s * gap + look * r * 0.35 - r * 0.2, y - r * 0.15, r * 0.2, '#ffffff');
      if (angry) {
        ctx.strokeStyle = '#2a1020'; ctx.lineWidth = Math.max(1.5, r * 0.45); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + s * gap - s * r * 1.1, y - r * 1.7);
        ctx.lineTo(x + s * gap + s * r * 0.9, y - r * 1.1);
        ctx.stroke();
      }
    }
  },
  // Outlined bubbly text
  text(ctx, str, x, y, size, opts) {
    opts = opts || {};
    ctx.save();
    ctx.font = `${opts.weight || 700} ${size}px ${FONT}`;
    ctx.textAlign = opts.align || 'center';
    ctx.textBaseline = opts.baseline || 'middle';
    if (opts.shadow !== false) {
      ctx.fillStyle = opts.shadowColor || 'rgba(90,20,60,0.55)';
      ctx.fillText(str, x, y + Math.max(2, size * 0.09));
    }
    if (opts.stroke) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = opts.strokeWidth || Math.max(3, size * 0.18);
      ctx.strokeStyle = opts.stroke;
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = opts.color || '#ffffff';
    ctx.fillText(str, x, y);
    ctx.restore();
  },
  textWidth(ctx, str, size, weight) {
    ctx.save();
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    const w = ctx.measureText(str).width;
    ctx.restore();
    return w;
  },
  wrap(ctx, str, maxW, size, weight) {
    ctx.save();
    ctx.font = `${weight || 600} ${size}px ${FONT}`;
    const words = str.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    ctx.restore();
    return lines;
  },
  // Candy-striped panel used by menus
  panel(ctx, x, y, w, h, opts) {
    opts = opts || {};
    const im = this.img('panel', 0);
    if (im) { ctx.drawImage(im, x, y, w, h); return; }
    ctx.save();
    ctx.fillStyle = 'rgba(80,10,50,0.35)';
    this.rr(ctx, x + 4, y + 6, w, h, 22); ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, opts.top || '#fff6fb'); g.addColorStop(1, opts.bottom || '#ffe0ef');
    ctx.fillStyle = g;
    this.rr(ctx, x, y, w, h, 22); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = opts.border || '#ff6fae';
    ctx.stroke();
    // inner dashed candy-stripe border
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2.5; ctx.strokeStyle = opts.inner || '#ffb3d6';
    this.rr(ctx, x + 9, y + 9, w - 18, h - 18, 15); ctx.stroke();
    ctx.restore();
  },
  button(ctx, x, y, w, h, label, selected, opts) {
    opts = opts || {};
    const im = this.img(selected ? 'button_selected' : 'button', 0);
    ctx.save();
    if (im) ctx.drawImage(im, x, y, w, h);
    else {
      ctx.fillStyle = 'rgba(90,20,60,0.35)';
      this.rr(ctx, x, y + 5, w, h, h / 2); ctx.fill();
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      if (selected) { g.addColorStop(0, '#ff9ccc'); g.addColorStop(1, '#ff4f9a'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffd6ea'); }
      ctx.fillStyle = g;
      this.rr(ctx, x, y, w, h, h / 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = selected ? '#ffffff' : '#ff8fc3'; ctx.stroke();
      ctx.globalAlpha = 0.5;
      this.rr(ctx, x + 10, y + 4, w - 20, h * 0.3, h * 0.15);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // painted buttons get white outlined text so labels stay readable on any colour
    this.text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || Math.round(h * 0.48), im ? {
      color: '#ffffff', stroke: '#7a1f4f', strokeWidth: Math.max(3, h * 0.12), shadow: false,
    } : {
      color: selected ? '#ffffff' : '#c2407e',
      shadow: selected, shadowColor: 'rgba(120,20,70,0.5)',
    });
  },
};
