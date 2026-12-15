'use strict';
// Code-drawn placeholder sprites. Each function draws with (0,0) at the bottom-centre of a
// w x h box. Replace any of them by adding the PNGs listed in ASSETS.md.

const PH = {};

// Happy face used by cured ("un-soured") sweets
PH.smile = function (ctx, x, y, r) {
  ctx.strokeStyle = '#7a1f4f'; ctx.lineWidth = Math.max(1.4, r * 0.35); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.globalAlpha *= 0.55;
  Art.ellipse(ctx, x - r * 2.1, y - r * 0.4, r * 0.7, r * 0.45, '#ff7aa8');
  Art.ellipse(ctx, x + r * 2.1, y - r * 0.4, r * 0.7, r * 0.45, '#ff7aa8');
  ctx.globalAlpha /= 0.55;
};

// ---------------------------------------------------------------- Kristie
PH.kristie = function (ctx, w, h, frame, o) {
  const pose = o.pose || 'idle';
  const big = !!o.big;
  const s = big ? 1.25 : 1;              // overall scale
  const legLen = big ? 16 : 7;
  const bodyH = big ? 20 : 11;
  const headR = big ? 9.5 : 8.5;
  const dress = o.rainbow ? `hsl(${(o.t * 600) % 360},90%,65%)` : (o.power ? '#a259ff' : '#ff5fa2');
  const dressDark = o.rainbow ? `hsl(${(o.t * 600 + 30) % 360},80%,50%)` : (o.power ? '#7a35d6' : '#e03d84');
  const skin = '#ffd9c2', hair = '#7a3e2b';
  const ph = o.phase || 0;

  let legA = 0, legB = 0, armA = 0, armB = 0, bob = 0, lean = 0;
  if (pose === 'run') {
    legA = Math.sin(ph * Math.PI * 2) * 0.7; legB = -legA;
    armA = -legA * 0.8; armB = legA * 0.8; bob = Math.abs(Math.sin(ph * Math.PI * 2)) * 1.5;
    lean = 0.06;
  } else if (pose === 'jump') { legA = -0.6; legB = 0.5; armA = -2.4; armB = 0.6; }
  else if (pose === 'fall') { legA = 0.35; legB = -0.35; armA = -1.2; armB = 1.2; }
  else if (pose === 'skid') { legA = 0.6; legB = 0.4; armA = -0.9; armB = -0.6; lean = -0.15; }
  else if (pose === 'throw') { armA = -1.6; armB = 0.6; legA = 0.25; legB = -0.25; }
  else if (pose === 'cheer') { armA = -2.7; armB = -2.7; bob = Math.abs(Math.sin((o.t || 0) * 8)) * 3; }
  else if (pose === 'swim') { legA = Math.sin(ph * 6) * 0.5; legB = -legA; armA = -1.2 + Math.sin(ph * 6) * 0.8; armB = -armA; }
  else if (pose === 'dead') { armA = -2.6; armB = -2.6; }
  else { bob = Math.sin((o.t || 0) * 3) * 0.6; }

  ctx.save();
  ctx.translate(0, -bob);
  ctx.rotate(lean);
  const hipY = -legLen - 1;
  // legs
  const leg = (ang, dx) => {
    ctx.save(); ctx.translate(dx, hipY); ctx.rotate(ang);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-2.2, 0, 4.4, legLen - 2);
    ctx.fillStyle = '#c2185b'; Art.rr(ctx, -3.2, legLen - 3.5, 7, 4, 2); ctx.fill();
    ctx.restore();
  };
  leg(legB, 2.5); leg(legA, -2.5);
  // back arm
  const arm = (ang, dx, front) => {
    ctx.save(); ctx.translate(dx, hipY - bodyH + 3); ctx.rotate(ang);
    ctx.fillStyle = front ? dress : dressDark; Art.rr(ctx, -2.4, -1, 4.8, big ? 11 : 8, 2.4); ctx.fill();
    if (o.power) Art.circle(ctx, 0, big ? 11 : 8, 3.6, '#ff3d3d');
    else Art.circle(ctx, 0, big ? 11 : 8, 2.8, skin);
    ctx.restore();
  };
  arm(armB, 5.5, false);
  // body / dress
  ctx.fillStyle = dress;
  ctx.beginPath();
  ctx.moveTo(-5.5 * s, hipY - bodyH);
  ctx.lineTo(5.5 * s, hipY - bodyH);
  ctx.lineTo(9 * s, hipY + 2);
  ctx.lineTo(-9 * s, hipY + 2);
  ctx.closePath(); ctx.fill();
  // apron
  ctx.fillStyle = '#ffffff';
  Art.rr(ctx, -4.5 * s, hipY - bodyH + 3, 9 * s, bodyH - 1, 3); ctx.fill();
  // heart on apron
  ctx.fillStyle = '#ff5fa2';
  const hy = hipY - bodyH / 2 + 1;
  ctx.beginPath();
  ctx.moveTo(0, hy + 2.5);
  ctx.bezierCurveTo(-4, hy - 1, -2, hy - 3.5, 0, hy - 1.2);
  ctx.bezierCurveTo(2, hy - 3.5, 4, hy - 1, 0, hy + 2.5);
  ctx.fill();
  // head
  const headY = hipY - bodyH - headR + 2;
  ctx.save();
  ctx.translate(0, headY);
  if (pose === 'dead') ctx.rotate(0);
  // ponytail
  ctx.fillStyle = hair;
  Art.ellipse(ctx, -headR * 0.95, headR * 0.1, headR * 0.45, headR * 0.75, hair);
  Art.circle(ctx, 0, 0, headR, skin);
  // hair bangs
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0, -1, headR, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(headR * 0.3, -headR * 0.35, -headR * 0.1, -headR * 0.15);
  ctx.quadraticCurveTo(-headR * 0.6, -headR * 0.3, -headR, -1);
  ctx.fill();
  // face
  if (pose === 'dead') {
    ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 1.4;
    for (const ex of [1.5, 5.5]) {
      ctx.beginPath(); ctx.moveTo(ex - 1.6, -1.6); ctx.lineTo(ex + 1.6, 1.6);
      ctx.moveTo(ex + 1.6, -1.6); ctx.lineTo(ex - 1.6, 1.6); ctx.stroke();
    }
    Art.circle(ctx, 3.5, 4.5, 1.6, '#7a2a2a');
  } else {
    Art.ellipse(ctx, 1.8, 0.5, 1.3, 1.8, '#3a1a10');
    Art.ellipse(ctx, 5.8, 0.5, 1.3, 1.8, '#3a1a10');
    Art.circle(ctx, 1.4, -0.2, 0.5, '#ffffff');
    Art.circle(ctx, 5.4, -0.2, 0.5, '#ffffff');
    ctx.globalAlpha = 0.6;
    Art.ellipse(ctx, 0, 3.6, 1.8, 1, '#ff8fb0');
    Art.ellipse(ctx, 7.4, 3.6, 1.6, 1, '#ff8fb0');
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#a0303a'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(4, 3.4, pose === 'cheer' ? 2.2 : 1.6, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  // chef hat
  ctx.fillStyle = '#ffffff';
  Art.rr(ctx, -headR * 0.8, -headR - 3.5, headR * 1.6, 4.5, 1.5); ctx.fill();
  ctx.fillStyle = '#ff5fa2'; ctx.fillRect(-headR * 0.8, -headR - 1.5, headR * 1.6, 1.5);
  Art.circle(ctx, -headR * 0.45, -headR - 6, 4.2, '#ffffff');
  Art.circle(ctx, headR * 0.45, -headR - 6, 4.2, '#ffffff');
  Art.circle(ctx, 0, -headR - 8.5, 4.8, '#ffffff');
  ctx.strokeStyle = 'rgba(200,170,190,0.8)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.arc(0, -headR - 8.5, 4.8, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
  ctx.restore();
  // front arm
  arm(armA, -5.5, true);
  ctx.restore();
};

// ---------------------------------------------------------------- Enemies
PH.sourball = function (ctx, w, h, frame, o) {
  const squash = o.squash;
  const r = w / 2;
  if (squash) {
    Art.ellipse(ctx, 0, -5, r * 1.1, 5, o.gruel ? '#8f9488' : '#9cd84a');
    return;
  }
  const step = frame % 2 ? 1 : -1;
  const foot = o.gruel ? '#555a50' : o.happy ? '#e09a1a' : '#3f7a18';
  Art.ellipse(ctx, -6 + step * 2, -2.5, 5.5, 3, foot);
  Art.ellipse(ctx, 6 - step * 2, -2.5, 5.5, 3, foot);
  if (o.gruel) {
    ctx.fillStyle = '#9aa092';
    ctx.beginPath();
    ctx.moveTo(-r, -3);
    ctx.quadraticCurveTo(-r, -h, 0, -h);
    ctx.quadraticCurveTo(r, -h, r, -3);
    ctx.closePath(); ctx.fill();
    Art.ellipse(ctx, -5, -h + 7, 3, 2, 'rgba(255,255,255,0.4)');
    Art.eyes(ctx, 0, -h * 0.55, 5, 3, false);
    ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-4, -h * 0.28); ctx.lineTo(4, -h * 0.28); ctx.stroke();
    // droopy eyelids
    ctx.fillStyle = '#9aa092';
    ctx.fillRect(-9, -h * 0.55 - 5, 18, 4);
    return;
  }
  if (o.happy) Art.glossBall(ctx, 0, -h / 2 - 1, r, '#fff6b0', '#ffc22e');
  else Art.glossBall(ctx, 0, -h / 2 - 1, r, '#e6ff8a', '#6fbf2e');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, rr = r * 0.75;
    ctx.fillRect(Math.cos(a) * rr - 1, -h / 2 - 1 + Math.sin(a) * rr - 1, 2, 2);
  }
  Art.eyes(ctx, 0, -h / 2 - 3, 5, 3, !o.happy, o.happy ? 0 : -1);
  if (o.happy) PH.smile(ctx, 0, -h / 2 + 3, 3.5);
  else { ctx.strokeStyle = '#2a1020'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -h / 2 + 7, 4, Math.PI + 0.4, -0.4); ctx.stroke(); }
};

PH.donut = function (ctx, w, h, frame, o) {
  const r = w / 2;
  if (o.squash) { Art.ellipse(ctx, 0, -5, r * 1.1, 5, '#d79a5a'); return; }
  ctx.save();
  ctx.translate(0, -h / 2);
  ctx.rotate(o.spin || 0);
  Art.circle(ctx, 0, 0, r, '#d79a5a');
  // stale greyish-green icing
  ctx.fillStyle = o.happy ? '#ff8fc3' : '#a8b68a';
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = r * (0.82 + (i % 2) * 0.08);
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.fill();
  Art.circle(ctx, 0, 0, r * 0.32, '#5a3020');
  const spr = o.happy ? ['#ffe27a', '#7fe0ff', '#ffffff', '#b6ff9a', '#c9a6ff'] : ['#6b7a50'];
  for (let i = 0; i < 5; i++) { const a = i * 1.3; ctx.fillStyle = spr[i % spr.length]; ctx.fillRect(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 3, 1.5); }
  ctx.restore();
  Art.eyes(ctx, 0, -h / 2 - 4, 6, 3, !o.happy);
  if (o.happy) PH.smile(ctx, 0, -h / 2 + 4, 3);
};

PH.jellybean = function (ctx, w, h, frame, o) {
  const colors = [['#ff9ad5', '#d83a8a'], ['#ffd27a', '#e08a1a'], ['#b69bff', '#6a3ad8']][o.variant || 0];
  let sy = 1, sx = 1;
  if (o.squash) { Art.ellipse(ctx, 0, -4, w * 0.6, 4, colors[1]); return; }
  if (o.hop) { sy = 1.12; sx = 0.9; }
  ctx.save(); ctx.scale(sx, sy);
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -h / 2, w / 2, h / 2, 0.25, 0, Math.PI * 2);
  ctx.fill();
  Art.ellipse(ctx, -3, -h + 8, 2.5, 5, 'rgba(255,255,255,0.6)');
  Art.eyes(ctx, 1, -h * 0.6, 4, 2.6, !o.happy);
  if (o.happy) PH.smile(ctx, 1, -h * 0.38, 2.6);
  else { ctx.strokeStyle = '#2a1020'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-2, -h * 0.3); ctx.lineTo(4, -h * 0.33); ctx.stroke(); }
  ctx.restore();
};

PH.jawbreaker = function (ctx, w, h, frame, o) {
  const r = w / 2;
  if (!o.ball) {
    const step = frame % 2 ? 1 : -1;
    Art.ellipse(ctx, -6 + step * 2, -2.5, 5, 3, '#7a1020');
    Art.ellipse(ctx, 6 - step * 2, -2.5, 5, 3, '#7a1020');
  }
  ctx.save();
  ctx.translate(0, -h / 2 - (o.ball ? 0 : 2));
  ctx.rotate(o.roll || 0);
  if (o.happy) Art.glossBall(ctx, 0, 0, r, '#ffc4e0', '#ff5fa2');
  else Art.glossBall(ctx, 0, 0, r, '#ff8a8a', '#c8102e');
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  for (const k of [0.45, 0.75]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0.3, 2.4); ctx.stroke(); }
  ctx.restore();
  if (!o.ball) { Art.eyes(ctx, 0, -h / 2 - 4, 5, 3, !o.happy); if (o.happy) PH.smile(ctx, 0, -h / 2 + 3, 3); }
  else {
    ctx.strokeStyle = '#4a0a14'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-7, -h / 2); ctx.lineTo(-2, -h / 2); ctx.moveTo(2, -h / 2); ctx.lineTo(7, -h / 2); ctx.stroke();
  }
};

PH.taffybat = function (ctx, w, h, frame, o) {
  const flap = frame % 2 ? -1 : 1;
  ctx.save(); ctx.translate(0, -h / 2);
  // twisted wrapper ends as wings
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#c9a6ff';
    ctx.beginPath();
    ctx.moveTo(s * 8, 0);
    ctx.lineTo(s * 18, -8 * flap);
    ctx.lineTo(s * 16, 0);
    ctx.lineTo(s * 18, 8 * flap * 0.5);
    ctx.closePath(); ctx.fill();
  }
  const g = ctx.createLinearGradient(0, -8, 0, 8);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e0ccff');
  ctx.fillStyle = g; Art.rr(ctx, -10, -8, 20, 16, 6); ctx.fill();
  ctx.fillStyle = '#9b6bff';
  for (let i = -8; i < 10; i += 6) ctx.fillRect(i, -8, 2.5, 16);
  Art.eyes(ctx, 0, -1, 4, 2.4, !o.happy);
  if (o.happy) PH.smile(ctx, 0, 3, 2.4);
  else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-1.5, 7); ctx.lineTo(0, 4); ctx.moveTo(1, 4); ctx.lineTo(2.5, 7); ctx.lineTo(4, 4); ctx.fill();
  }
  ctx.restore();
};

PH.urchin = function (ctx, w, h, frame, o) {
  const r = w / 2 - 4;
  const cy = -h / 2;
  const wob = frame % 2 ? 0.12 : 0;
  ctx.fillStyle = '#e8f7ff';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + wob;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.22) * r, cy + Math.sin(a - 0.22) * r);
    ctx.lineTo(Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8));
    ctx.lineTo(Math.cos(a + 0.22) * r, cy + Math.sin(a + 0.22) * r);
    ctx.fill();
  }
  Art.glossBall(ctx, 0, cy, r, o.happy ? '#c4f4ff' : '#7fe0ff', o.happy ? '#5ab8f0' : '#1f8fc8');
  Art.eyes(ctx, 0, cy - 1, 4, 2.6, !o.happy);
  if (o.happy) PH.smile(ctx, 0, cy + 5, 2.4);
};

PH.fudgeblob = function (ctx, w, h, frame, o) {
  const up = !o.falling;
  ctx.save(); ctx.translate(0, -h / 2);
  if (!up) ctx.scale(1, -1);
  const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, w / 2 + 2);
  g.addColorStop(0, '#a0602a'); g.addColorStop(1, '#4a2410');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -h / 2 - 2);
  ctx.quadraticCurveTo(w / 2 + 2, 0, w / 2 - 2, h / 2 - 4);
  ctx.quadraticCurveTo(0, h / 2 + 2, -w / 2 + 2, h / 2 - 4);
  ctx.quadraticCurveTo(-w / 2 - 2, 0, 0, -h / 2 - 2);
  ctx.fill();
  ctx.restore();
  Art.eyes(ctx, 0, -h / 2 + 2, 4, 2.6, !o.happy);
  if (o.happy) PH.smile(ctx, 0, -h / 2 + 8, 2.4);
};

PH.gumball = function (ctx, w, h, frame, o) {
  const cols = [['#ff9ad5', '#e0307a'], ['#8fe0ff', '#1f8fc8'], ['#ffe27a', '#e0a01a'], ['#b6ff9a', '#3aa01a']][o.color || 0];
  Art.glossBall(ctx, 0, -h / 2, w / 2, cols[0], cols[1]);
  Art.eyes(ctx, o.dir > 0 ? 2 : -2, -h / 2 - 1, 3.5, 2.2, !o.happy, o.happy ? 0 : (o.dir || 0));
  if (o.happy) PH.smile(ctx, 0, -h / 2 + 4, 2.2);
};

PH.gummyfish = function (ctx, w, h, frame, o) {
  const wag = frame % 2 ? 0.25 : -0.25;
  ctx.save(); ctx.translate(0, -h / 2);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#ff7a5a';
  ctx.save(); ctx.translate(w / 2 - 6, 0); ctx.rotate(wag);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -7); ctx.lineTo(9, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  Art.ellipse(ctx, -2, 0, w / 2 - 4, h / 2 - 1, '#ff9a6a');
  Art.ellipse(ctx, -5, -3, 4, 2, 'rgba(255,255,255,0.55)');
  ctx.globalAlpha = 1;
  Art.circle(ctx, -w / 2 + 8, -1, 3, '#ffffff');
  Art.circle(ctx, -w / 2 + 7.5, -1, 1.6, '#2a1020');
  if (o.happy) PH.smile(ctx, -w / 2 + 11, 3, 1.8);
  ctx.restore();
};

PH.icicle = function (ctx, w, h) {
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8fd8ff');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-w / 4, -h + 3); ctx.lineTo(-2, -h * 0.3); ctx.stroke();
};

// ---------------------------------------------------------------- Baron Von Bland
PH.baronFace = function (ctx, x, y, mood) {
  // thin pale face
  Art.ellipse(ctx, x, y, 9, 11, '#efe6dc');
  // monocle
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 1.5;
  Art.circle(ctx, x + 4, y - 2, 3.6); ctx.stroke();
  Art.circle(ctx, x - 3.5, y - 2, 1.4, '#222222');
  Art.circle(ctx, x + 4, y - 2, 1.4, '#222222');
  // brows
  ctx.strokeStyle = '#555555'; ctx.lineWidth = 2;
  ctx.beginPath();
  if (mood === 'angry') { ctx.moveTo(-7 + x, y - 7); ctx.lineTo(-1 + x, y - 5); ctx.moveTo(8 + x, y - 7); ctx.lineTo(2 + x, y - 5); }
  else if (mood === 'sad') { ctx.moveTo(-7 + x, y - 5); ctx.lineTo(-1 + x, y - 7); ctx.moveTo(8 + x, y - 5); ctx.lineTo(2 + x, y - 7); }
  else { ctx.moveTo(-7 + x, y - 6); ctx.lineTo(-1 + x, y - 6); ctx.moveTo(8 + x, y - 6); ctx.lineTo(2 + x, y - 6); }
  ctx.stroke();
  // curly grey moustache
  ctx.strokeStyle = '#6a6a6a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 4); ctx.quadraticCurveTo(x - 5, y + 2, x - 8, y + 5); ctx.quadraticCurveTo(x - 10, y + 2, x - 8, y);
  ctx.moveTo(x, y + 4); ctx.quadraticCurveTo(x + 5, y + 2, x + 8, y + 5); ctx.quadraticCurveTo(x + 10, y + 2, x + 8, y);
  ctx.stroke();
  ctx.strokeStyle = '#7a3030'; ctx.lineWidth = 1.3;
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + 6, 2.5, 0.2, Math.PI - 0.2);
  else if (mood === 'sad') ctx.arc(x, y + 9, 2.5, Math.PI + 0.3, -0.3);
  else { ctx.moveTo(x - 2.5, y + 7.5); ctx.lineTo(x + 2.5, y + 7.5); }
  ctx.stroke();
  // top hat
  ctx.fillStyle = '#2b2b30';
  ctx.fillRect(x - 11, y - 12, 22, 3);
  ctx.fillRect(x - 7, y - 26, 14, 15);
  ctx.fillStyle = '#7a7a84'; ctx.fillRect(x - 7, y - 15, 14, 3);
};

PH.baronCopter = function (ctx, w, h, frame, o) {
  const hurt = o.hurt, defeated = o.defeated;
  // propeller
  ctx.fillStyle = '#5a5a62';
  ctx.fillRect(-2, -h - 4, 4, 14);
  const pw = (frame % 2 ? 0.35 : 1) * 46;
  Art.ellipse(ctx, 0, -h - 6, pw, 3.5, defeated ? '#777777' : '#9a9aa4');
  // Baron sticking out of the pod
  ctx.save();
  if (hurt) ctx.translate(Math.sin((o.t || 0) * 60) * 2, 0);
  ctx.fillStyle = '#5c5c66';
  ctx.fillRect(-11, -h + 24, 22, 18);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -h + 24, 6, 10);
  ctx.fillStyle = '#2b2b30';
  ctx.beginPath(); ctx.moveTo(-5, -h + 24); ctx.lineTo(0, -h + 27); ctx.lineTo(5, -h + 24); ctx.lineTo(5, -h + 30); ctx.lineTo(0, -h + 27); ctx.lineTo(-5, -h + 30); ctx.fill();
  PH.baronFace(ctx, 0, -h + 14, hurt || defeated ? 'sad' : 'angry');
  ctx.restore();
  // pod (grey cauldron)
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, '#6a6a72'); g.addColorStop(0.45, '#c4c4cc'); g.addColorStop(1, '#55555d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h + 36);
  ctx.lineTo(w / 2, -h + 36);
  ctx.quadraticCurveTo(w / 2 - 4, -4, 0, -2);
  ctx.quadraticCurveTo(-w / 2 + 4, -4, -w / 2, -h + 36);
  ctx.fill();
  ctx.fillStyle = '#44444c'; ctx.fillRect(-w / 2 - 2, -h + 33, w + 4, 6);
  ctx.fillStyle = '#d0d0d8';
  for (let i = -3; i <= 3; i++) Art.circle(ctx, i * 10, -h + 36, 1.6, '#d0d0d8');
  // "NO SWEETS" sign on pod
  ctx.fillStyle = '#ffffff'; Art.circle(ctx, 0, -18, 9, '#ffffff');
  ctx.strokeStyle = '#d02020'; ctx.lineWidth = 2.4;
  Art.circle(ctx, 0, -18, 8); ctx.stroke();
  Art.circle(ctx, 0, -18, 3.5, '#ff8fc8');
  ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(6, -12); ctx.stroke();
  if (defeated) {
    for (let i = 0; i < 3; i++) {
      const a = (o.t || 0) * 5 + i * 2.1;
      Art.text(ctx, '★', Math.cos(a) * 16, -h - 2 + Math.sin(a) * 4, 10, { color: '#ffe27a', shadow: false });
    }
  }
};

PH.baronStand = function (ctx, w, h, frame, o) {
  const mood = o.mood || 'angry';
  // legs
  ctx.fillStyle = '#3e3e46';
  ctx.fillRect(-7, -28, 5, 28); ctx.fillRect(2, -28, 5, 28);
  ctx.fillStyle = '#1e1e22'; Art.rr(ctx, -9, -3, 9, 4, 2); ctx.fill(); Art.rr(ctx, 1, -3, 9, 4, 2); ctx.fill();
  // coat
  ctx.fillStyle = '#5c5c66';
  ctx.beginPath(); ctx.moveTo(-10, -58); ctx.lineTo(10, -58); ctx.lineTo(12, -24); ctx.lineTo(-12, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -58, 6, 16);
  ctx.fillStyle = '#2b2b30'; ctx.fillRect(-1, -56, 2, 2); ctx.fillRect(-1, -50, 2, 2);
  // arms
  ctx.fillStyle = '#4c4c56';
  if (mood === 'happy' && o.cake) {
    ctx.fillRect(-15, -56, 5, 16); ctx.fillRect(10, -56, 5, 14);
    // slice of cake in hand
    ctx.fillStyle = '#f6d28b'; ctx.beginPath(); ctx.moveTo(10, -44); ctx.lineTo(24, -44); ctx.lineTo(10, -36); ctx.fill();
    ctx.fillStyle = '#ff7eb6'; ctx.fillRect(10, -46, 14, 3);
  } else {
    ctx.fillRect(-15, -56, 5, 24); ctx.fillRect(10, -56, 5, 24);
    Art.circle(ctx, -12.5, -31, 3, '#efe6dc'); Art.circle(ctx, 12.5, -31, 3, '#efe6dc');
  }
  PH.baronFace(ctx, 0, -70, mood);
};

// ---------------------------------------------------------------- Items
PH.candy = function (ctx, w, h, frame, o) {
  const sx = Math.cos((o.t || 0) * 4);
  ctx.save(); ctx.translate(0, -h / 2); ctx.scale(Math.max(0.15, Math.abs(sx)), 1);
  // wrapper twists
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-12, -5); ctx.lineTo(-12, 5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.fill();
  Art.circle(ctx, 0, 0, 8, '#ffffff');
  ctx.fillStyle = '#ff2f6d';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, 8, i * Math.PI / 2, i * Math.PI / 2 + Math.PI / 4); ctx.fill();
  }
  Art.circle(ctx, 0, 0, 2, '#ffffff');
  ctx.strokeStyle = '#d02050'; ctx.lineWidth = 1; Art.circle(ctx, 0, 0, 8); ctx.stroke();
  ctx.restore();
};

PH.cupcake = function (ctx, w, h) {
  // wrapper
  ctx.fillStyle = '#ffc46b';
  ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(10, -12); ctx.lineTo(7, 0); ctx.lineTo(-7, 0); ctx.fill();
  ctx.strokeStyle = '#e09a3a'; ctx.lineWidth = 1;
  for (let i = -6; i <= 6; i += 4) { ctx.beginPath(); ctx.moveTo(i, -12); ctx.lineTo(i * 0.75, 0); ctx.stroke(); }
  // frosting swirl
  Art.ellipse(ctx, 0, -14, 12, 5, '#ff7eb6');
  Art.ellipse(ctx, 0, -18, 9, 4.5, '#ff9cc8');
  Art.ellipse(ctx, 0, -21.5, 5.5, 3.5, '#ffb8d8');
  Art.circle(ctx, 0, -25, 3, '#e8102e');
  Art.circle(ctx, -1, -26, 1, '#ffffff');
  const sp = ['#ffe27a', '#7fe0ff', '#b6ff9a', '#ffffff'];
  for (let i = 0; i < 6; i++) { ctx.fillStyle = sp[i % 4]; ctx.fillRect(-8 + i * 3, -16 + (i % 2) * 3, 2, 1.2); }
};

PH.whisk = function (ctx, w, h, frame, o) {
  ctx.save(); ctx.translate(0, -h / 2); ctx.rotate(-0.5 + Math.sin((o.t || 0) * 3) * 0.1);
  ctx.fillStyle = '#ff5fa2'; Art.rr(ctx, -3, 4, 6, 10, 3); ctx.fill();
  ctx.strokeStyle = '#d8d8e8'; ctx.lineWidth = 1.6;
  for (const k of [-6, -3, 0, 3, 6]) {
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(k * 1.4, -2, k * 1.4, -12, 0, -13); ctx.stroke();
  }
  ctx.restore();
  // sparkle
  const t = (o.t || 0) * 4;
  ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t);
  Art.text(ctx, '✦', 9, -h + 4, 9, { color: '#ffe27a', shadow: false });
  ctx.globalAlpha = 1;
};

PH.lollipop = function (ctx, w, h, frame, o) {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.5, -12, 3, 12);
  const t = o.t || 0;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `hsl(${(i * 60 + t * 300) % 360},90%,62%)`;
    ctx.beginPath(); ctx.moveTo(0, -21);
    ctx.arc(0, -21, 10, i * Math.PI / 3, (i + 1) * Math.PI / 3); ctx.fill();
  }
  Art.circle(ctx, 0, -21, 3, '#ffffff');
  Art.ellipse(ctx, -4, -25, 3, 2, 'rgba(255,255,255,0.6)');
};

PH.cherry = function (ctx, w, h) {
  ctx.strokeStyle = '#3f7a18'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-5, -10); ctx.quadraticCurveTo(-2, -22, 3, -24); ctx.moveTo(5, -9); ctx.quadraticCurveTo(4, -20, 3, -24); ctx.stroke();
  Art.ellipse(ctx, 6, -23, 4, 2, '#6fbf2e');
  Art.glossBall(ctx, -5, -7, 7, '#ff7a8a', '#c8102e');
  Art.glossBall(ctx, 6, -7, 7, '#ff7a8a', '#c8102e');
  Art.text(ctx, '1UP', 0, -7, 7, { color: '#ffffff', shadow: false });
};

PH.ingredient = function (ctx, w, h, frame, o) {
  const n = o.n || 1;
  const t = o.t || 0;
  // golden glow
  ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4);
  Art.circle(ctx, 0, -h / 2, w / 2 + 4, '#fff2a0');
  ctx.globalAlpha = 1;
  const gold = (y) => { const g = ctx.createLinearGradient(0, y - 12, 0, y + 12); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#e0a010'); return g; };
  if (n === 1) { // golden egg
    ctx.fillStyle = gold(-h / 2);
    ctx.beginPath(); ctx.ellipse(0, -h / 2, 8.5, 11, 0, 0, Math.PI * 2); ctx.fill();
  } else if (n === 2) { // golden butter stick
    ctx.fillStyle = gold(-h / 2);
    Art.rr(ctx, -11, -h / 2 - 6, 22, 12, 3); ctx.fill();
    ctx.strokeStyle = '#c08000'; ctx.lineWidth = 1; ctx.strokeRect(-6, -h / 2 - 6, 0.1, 12);
  } else { // golden sugar cube
    ctx.fillStyle = gold(-h / 2);
    Art.rr(ctx, -9, -h / 2 - 9, 18, 18, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-5 + (i % 2) * 7, -h / 2 - 5 + (i >> 1) * 7, 2, 2);
  }
  Art.ellipse(ctx, -3, -h / 2 - 5, 3, 2, 'rgba(255,255,255,0.8)');
};

PH.recipePage = function (ctx, w, h, frame, o) {
  const t = o.t || 0;
  ctx.save(); ctx.translate(0, -h / 2); ctx.rotate(Math.sin(t * 2) * 0.08);
  ctx.globalAlpha = 0.4 + 0.2 * Math.sin(t * 5);
  Art.circle(ctx, 0, 0, w * 0.75, '#fff6c0');
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fffaf0';
  Art.rr(ctx, -w / 2, -h / 2, w, h, 3); ctx.fill();
  ctx.strokeStyle = '#e0b080'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = '#c8a0b8'; ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 5, -h / 2 + 14 + i * 5); ctx.lineTo(w / 2 - 5, -h / 2 + 14 + i * 5); ctx.stroke(); }
  ctx.fillStyle = '#ff5fa2';
  ctx.beginPath(); const hy = -h / 2 + 7;
  ctx.moveTo(0, hy + 3); ctx.bezierCurveTo(-5, hy - 1, -2.5, hy - 4.5, 0, hy - 1.5); ctx.bezierCurveTo(2.5, hy - 4.5, 5, hy - 1, 0, hy + 3); ctx.fill();
  ctx.restore();
};

PH.cookbook = function (ctx, w, h, frame, o) {
  const t = o.t || 0;
  ctx.globalAlpha = 0.4 + 0.2 * Math.sin(t * 5);
  Art.circle(ctx, 0, -h / 2, w * 0.8, '#fff6c0');
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#d83a7a'; Art.rr(ctx, -w / 2, -h, w, h, 4); ctx.fill();
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(w / 2 - 5, -h + 3, 3, h - 6);
  ctx.fillStyle = '#ffd34d'; Art.rr(ctx, -w / 2 + 5, -h + 8, w - 14, h - 16, 3); ctx.fill();
  PH.cupcake(ctx, 0, 0);
};

PH.cookie = function (ctx, w, h, frame, o) {
  ctx.save(); ctx.translate(0, -h / 2); ctx.rotate((o.t || 0) * 14);
  Art.circle(ctx, 0, 0, w / 2, '#d8a060');
  ctx.fillStyle = '#4a2410';
  for (const [x, y] of [[-3, -2], [2, -3], [0, 2], [3, 2], [-3, 3]]) Art.circle(ctx, x, y, 1.3, '#4a2410');
  ctx.restore();
};

PH.checkpoint = function (ctx, w, h, frame, o) {
  // big cupcake with candle
  ctx.fillStyle = '#ffc46b';
  ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(14, -18); ctx.lineTo(10, 0); ctx.lineTo(-10, 0); ctx.fill();
  ctx.strokeStyle = '#e09a3a'; ctx.lineWidth = 1.2;
  for (let i = -9; i <= 9; i += 4.5) { ctx.beginPath(); ctx.moveTo(i, -18); ctx.lineTo(i * 0.75, 0); ctx.stroke(); }
  Art.ellipse(ctx, 0, -20, 16, 6, o.on ? '#ff7eb6' : '#e8d8e0');
  Art.ellipse(ctx, 0, -25, 11, 5, o.on ? '#ff9cc8' : '#f0e4ea');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, -42, 4, 15);
  ctx.fillStyle = '#ff5fa2'; for (let i = 0; i < 3; i++) ctx.fillRect(-2, -40 + i * 5, 4, 2);
  if (o.on) {
    const f = 1 + Math.sin((o.t || 0) * 18) * 0.15;
    Art.ellipse(ctx, 0, -47, 3.5 * f, 6 * f, '#ffb020');
    Art.ellipse(ctx, 0, -46, 1.8, 3.5, '#fff2a0');
  }
};

PH.platform = function (ctx, w, h) {
  // wafer biscuit plank
  ctx.fillStyle = '#e8b46a'; Art.rr(ctx, -w / 2, -h, w, h, 4); ctx.fill();
  ctx.fillStyle = '#ff9cc8'; ctx.fillRect(-w / 2 + 2, -h + 5, w - 4, 3);
  ctx.strokeStyle = '#c48a3a'; ctx.lineWidth = 1;
  for (let x = -w / 2 + 8; x < w / 2; x += 8) { ctx.beginPath(); ctx.moveTo(x, -h + 1); ctx.lineTo(x, -h + 5); ctx.stroke(); }
};

// ---------------------------------------------------------------- shared sweet drawing
// Draws any enemy kind (sour or happy) with its bottom-centre at (cx, bottom).
const SWEET_SIZE = {
  sourball: [32, 32], gruel: [32, 32], donut: [32, 32], jellybean: [26, 32], jawbreaker: [32, 32],
  taffybat: [40, 28], urchin: [36, 34], fudgeblob: [28, 30], gumball: [22, 22], gummyfish: [36, 22],
};
function drawSweet(ctx, kind, cx, bottom, frame, opts) {
  opts = opts || {};
  const [w, h] = SWEET_SIZE[kind] || [32, 32];
  const ph = { sourball: PH.sourball, gruel: PH.sourball, donut: PH.donut, jellybean: PH.jellybean, jawbreaker: PH.jawbreaker,
    taffybat: PH.taffybat, urchin: PH.urchin, fudgeblob: PH.fudgeblob, gumball: PH.gumball, gummyfish: PH.gummyfish }[kind];
  const key = opts.happy ? kind + '_happy' : ({ sourball: 'sourball_walk', gruel: 'gruel_walk', donut: 'donut_roll', jellybean: 'jellybean_idle',
    jawbreaker: 'jawbreaker_walk', taffybat: 'taffybat_fly', urchin: 'urchin_walk', fudgeblob: 'fudgeblob', gumball: 'gumball', gummyfish: 'gummyfish_swim' })[kind];
  const o = Object.assign({ gruel: kind === 'gruel' }, opts);
  Art.sprite(ctx, key, frame || 0, cx, bottom, w, h, !!opts.flip, ph, o);
}
