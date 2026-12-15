'use strict';
// In-level heads-up display.

const HUD = {
  render(ctx, game, viewW) {
    const s = game.session;
    const p = game.player;
    ctx.save();
    // soft top bar
    const g = ctx.createLinearGradient(0, 0, 0, 52);
    g.addColorStop(0, 'rgba(90,20,60,0.45)'); g.addColorStop(1, 'rgba(90,20,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, 52);

    // lives
    this.icon(ctx, 'hud_life', 24, 24, 26, () => {
      ctx.save(); ctx.translate(24, 36); ctx.scale(0.75, 0.75);
      PH.kristie(ctx, 32, 42, 0, { pose: 'idle', t: 0 });
      ctx.restore();
    });
    Art.text(ctx, '×' + s.lives, 44, 23, 20, { align: 'left', stroke: '#c2407e', strokeWidth: 4 });
    // candies
    this.icon(ctx, 'hud_candy', 108, 24, 22, () => { ctx.save(); ctx.translate(108, 33); PH.candy(ctx, 26, 20, 0, { t: 0 }); ctx.restore(); });
    Art.text(ctx, '×' + String(s.candies).padStart(2, '0'), 124, 23, 20, { align: 'left', stroke: '#c2407e', strokeWidth: 4 });
    // score
    Art.text(ctx, String(s.score).padStart(7, '0'), viewW / 2, 23, 22, { stroke: '#c2407e', strokeWidth: 4 });
    // speedrun timer (option)
    if (App.options.timer) {
      const bt = App.save && App.save.bestTime && App.save.bestTime[game.levelIndex];
      Art.text(ctx, U.fmtTime(game.state === 'clear' ? game.clearTime : game.runTime), viewW - 56, 50, 15, { color: '#fff6b0', stroke: '#7a1f4f', strokeWidth: 4 });
      if (bt) Art.text(ctx, 'Best ' + U.fmtTime(bt), viewW - 56, 67, 11, { color: '#ffffff', stroke: '#7a1f4f', strokeWidth: 3 });
    }
    // ingredients
    const ix = viewW - 210;
    for (let i = 0; i < 3; i++) {
      const x = ix + i * 30;
      if (game.ingredients[i]) {
        ctx.save(); ctx.translate(x, 38);
        Art.sprite(ctx, 'ingredient_' + (i + 1), 0, 0, -2, 24, 24, false, PH.ingredient, { n: i + 1, t: game.t });
        ctx.restore();
      } else {
        const im = Art.img('hud_ingredient_empty', 0);
        if (im) ctx.drawImage(im, x - 11, 12, 22, 22);
        else {
          ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
          Art.circle(ctx, x, 24, 10); ctx.stroke(); ctx.setLineDash([]);
        }
      }
    }
    // time
    const tl = Math.ceil(game.timeLeft);
    Art.text(ctx, '⏱' + tl, viewW - 56, 23, 20, { stroke: tl <= 100 ? '#d02040' : '#c2407e', strokeWidth: 4, color: tl <= 100 && Math.floor(game.t * 4) % 2 ? '#ffe27a' : '#ffffff' });

    // boss health
    const b = game.boss;
    if (b && game.bossActive && b.state !== 'gone') {
      const w = 220, x = viewW / 2 - w / 2, y = 46;
      ctx.fillStyle = 'rgba(40,40,50,0.6)'; Art.rr(ctx, x - 4, y - 4, w + 8, 22, 10); ctx.fill();
      ctx.fillStyle = '#6a6a72'; Art.rr(ctx, x, y, w, 14, 7); ctx.fill();
      const f = b.hp / b.maxHp;
      ctx.fillStyle = '#c8c8d0'; Art.rr(ctx, x, y, Math.max(0, w * f), 14, 7); ctx.fill();
      Art.text(ctx, 'BARON VON BLAND', viewW / 2, y + 7, 10, { color: '#2b2b30', shadow: false });
    }

    // centre message
    if (game.message) {
      const a = Math.min(1, game.message.t * 3);
      ctx.globalAlpha = a;
      Art.text(ctx, game.message.text, viewW / 2, 96, 24, { stroke: '#c2407e', strokeWidth: 5 });
      ctx.globalAlpha = 1;
    }

    // level clear banner
    if (game.state === 'clear') {
      const k = Math.min(1, game.stateT / 0.5);
      const y = U.lerp(-60, 150, U.easeOutBack(k));
      const last = game.def.final;
      Art.text(ctx, last ? 'COOKBOOK RESCUED!' : 'RECIPE RECOVERED!', viewW / 2, y, 38, { stroke: '#ff4f9a', strokeWidth: 8 });
      if (game.stateT > 0.6) {
        Art.text(ctx, game.def.recipe || '', viewW / 2, y + 42, 20, { color: '#fff6b0', stroke: '#c2407e', strokeWidth: 5 });
      }
      if (game.stateT > 1.4) {
        Art.text(ctx, 'Time bonus  ' + game.tally.time * 10, viewW / 2, y + 80, 18, { stroke: '#c2407e', strokeWidth: 4 });
        if (App.options.timer) {
          Art.text(ctx, 'Clear time  ' + U.fmtTime(game.clearTime) + (game.newBest ? '   NEW BEST!' : ''), viewW / 2, y + 108, 18,
            { color: game.newBest ? '#fff6b0' : '#ffffff', stroke: '#c2407e', strokeWidth: 4 });
        }
      }
    }
    ctx.restore();
  },

  icon(ctx, key, x, y, size, fallback) {
    const im = Art.img(key, 0);
    if (im) ctx.drawImage(im, x - size / 2, y - size / 2, size, size);
    else if (Art.placeholders) fallback();
  },
};
