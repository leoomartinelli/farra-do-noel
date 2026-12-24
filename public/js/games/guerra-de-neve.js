// Guerra de Bola de Neve: mire com o joystick, arremesse, proteja-se nos fortes. Bolão dourado vale 3.
import { topdown, separate, keepIn, steer, circleRect, sweep, clamp } from '../core/kit.js';

const X0 = 80; const Y0 = 195; const X1 = 1840; const Y1 = 1025; const R = 37; const MAXB = 3;

export default {
  id: 'guerra-de-neve',
  name: 'Guerra de Bola de Neve',
  emoji: '❄️',
  desc: 'Acerte os outros com bolas de neve. Cada acerto vale ponto!',
  howto: 'Joystick anda e mira, A arremessa',
  category: 'arena',
  win: 'score',
  duration: 40,
  minPlayers: 2,
  controls: { kind: 'stick', a: 'Arremessar' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const still = { x: 0, y: 0 };
    const all = ctx.players.map((p, i) => { const a = (i / n) * 6.283 + 0.26; const x = 960 + Math.cos(a) * 640; return { p, x, y: 610 + Math.sin(a) * 320, vx: 0, vy: 0, face: x > 960 ? -1 : 1, ax: x > 960 ? -1 : 1, ay: 0, ammo: MAXB, load: 0, cd: 0, stun: 0, inv: 0, big: false, arm: 0, think: 0, tx: 960, ty: 610, tgt: null, tap: 0, wait: 0.5, sq: 0 }; });
    const order = all.slice(); const balls = []; let final = false; let goldT = 6; const gold = { on: false, x: 0, y: 0, k: 0 };
    const flip = Math.random() < 0.5; const base = flip ? [[560, 400, 190, 62], [1170, 400, 190, 62], [560, 790, 190, 62], [1170, 790, 190, 62], [929, 560, 62, 150]] : [[420, 520, 62, 200], [1438, 520, 62, 200], [830, 380, 260, 62], [830, 800, 260, 62]];
    const forts = base.map(([x, y, w, h]) => ({ x, y, w, h, sq: 0 })).sort((a, b) => a.y + a.h - b.y - b.h);
    const field = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 1080); l.addColorStop(0, '#c7d3f7'); l.addColorStop(1, '#eef3ff'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
      g.fillStyle = 'rgba(140,160,220,.2)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse((i * 379) % 1920, 150 + (i * 233) % 920, 24, 9, 0, 0, 7); g.ellipse((i * 379) % 1920 + 46, 166 + (i * 233) % 920, 24, 9, 0, 0, 7); g.fill(); }
      for (let x = 20; x < 1960; x += 96) { g.fillStyle = 'rgba(80,90,150,.25)'; g.beginPath(); g.ellipse(x, 172, 50, 14, 0, 0, 7); g.fill(); g.fillStyle = '#2c7a55'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, 58 + k * 26); g.lineTo(x + 34 + k * 9, 116 + k * 26); g.lineTo(x - 34 - k * 9, 116 + k * 26); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 19, 90); g.lineTo(x - 19, 90); g.fill(); }
    });
    const fort = (g, o) => { const z = 34; g.fillStyle = 'rgba(70,80,150,.25)'; g.beginPath(); g.roundRect(o.x - 6, o.y + 10, o.w + 12, o.h + 12, 20); g.fill(); g.fillStyle = '#9fbbe6'; g.beginPath(); g.roundRect(o.x, o.y - z + 24, o.w, o.h + z - 18, 18); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(o.x, o.y - z + o.sq * 30, o.w, o.h, 18); g.fill(); g.strokeStyle = '#cfdff5'; g.lineWidth = 5; g.beginPath(); if (o.w > o.h) for (let x = o.x + 62; x < o.x + o.w - 20; x += 64) { g.moveTo(x, o.y - z + 10); g.lineTo(x, o.y - z + o.h - 10); } else for (let y = o.y + 50; y < o.y + o.h - 20; y += 50) { g.moveTo(o.x + 10, y - z); g.lineTo(o.x + o.w - 10, y - z); } g.stroke(); };
    function throwBall(s) {
      let a = Math.atan2(s.ay, s.ax); let best = 0.42; let aim = a; // ajuda leve: puxa a mira para quem está perto da direção
      for (const o of all) { if (o === s || o.inv > 0) continue; const d = Math.hypot(o.x - s.x, o.y - s.y); if (d > 1000) continue; const lead = d / 1050 * 0.6; const b = Math.atan2(o.y + o.vy * lead - s.y, o.x + o.vx * lead - s.x); let e = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); e += d / 9000; if (e < best) { best = e; aim = b; } }
      const e = Math.atan2(Math.sin(aim - a), Math.cos(aim - a)); a += e * 0.75; const big = s.big; s.big = false;
      if (balls.length < 40) balls.push({ s, x: s.x + Math.cos(a) * 45, y: s.y + Math.sin(a) * 45, vx: Math.cos(a) * (big ? 850 : 1050), vy: Math.sin(a) * (big ? 850 : 1050), r: big ? 52 : 19, big, l: 1.15, dead: false });
      s.arm = 0.2; s.cd = 0.24; s.sq = 0.1; s.face = Math.cos(a) < 0 ? -1 : 1; s.vx -= Math.cos(a) * 120; s.vy -= Math.sin(a) * 120; sfx('whoosh');
    }
    return {
      update(dt) {
        if (!final && ctx.timeLeft < 10) { final = true; ctx.say('NEVASCA! Tudo em dobro!', 1400); sfx('sino'); }
        goldT -= dt; if (!gold.on && goldT <= 0) { gold.on = true; gold.k = 0; for (let k = 0; k < 20; k++) { gold.x = ctx.rand(X0 + 250, X1 - 250); gold.y = ctx.rand(Y0 + 120, Y1 - 120); if (!forts.some((o) => circleRect(gold.x, gold.y, 80, o.x, o.y, o.w, o.h)) && all.every((s) => Math.hypot(s.x - gold.x, s.y - gold.y) > 200)) break; } sfx('entra'); fx.ring(gold.x, gold.y, '#ffd23f', 110); } gold.k = Math.min(1, gold.k + dt * 3);
        for (const s of all) {
          s.stun -= dt; s.inv -= dt; s.cd -= dt; s.arm -= dt; s.sq = Math.max(0, s.sq - dt); const i = s.p.input;
          if (s.ammo < MAXB) { s.load += dt * (final ? 1.8 : 1.25); if (s.load >= 1) { s.load = 0; s.ammo++; } }
          topdown(s, s.stun > 0 ? still : i, dt, { speed: 430, accel: s.stun > 0 ? 4 : 11 }); const m = Math.hypot(i.x, i.y); if (m > 0.25) { s.ax = i.x / m; s.ay = i.y / m; }
          if (i.aPressed && s.stun <= 0 && s.cd <= 0) { if (s.ammo > 0 || s.big) { if (!s.big) s.ammo--; throwBall(s); } else fx.float('Recarregando…', s.x, s.y - 130, '#7f8fc9'); }
          if (gold.on && Math.hypot(gold.x - s.x, gold.y - s.y) < 75) { gold.on = false; goldT = 6; s.big = true; sfx('pega'); ctx.vibrate(s.p, 80); fx.float('BOLÃO!', s.x, s.y - 130, '#e8a200'); }
        }
        separate(all, R, 0.6);
        for (const s of all) { for (const o of forts) if (circleRect(s.x, s.y, R, o.x, o.y, o.w, o.h)) { const px = clamp(s.x, o.x, o.x + o.w); const py = clamp(s.y, o.y, o.y + o.h); let dx = s.x - px; let dy = s.y - py; let d = Math.hypot(dx, dy); if (d < 0.01) { dx = 0; dy = s.y < o.y + o.h / 2 ? -1 : 1; d = 1; s.y = dy < 0 ? o.y : o.y + o.h; s.y += dy * R; } else { s.x = px + dx / d * R; s.y = py + dy / d * R; } } keepIn(s, X0, Y0 + 52, X1, Y1); }
        for (const b of balls) {
          b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt; if (b.l <= 0 || b.x < 0 || b.x > 1920 || b.y < 150 || b.y > 1090) { b.dead = true; fx.burst(b.x, b.y - 20, { type: 'neve', count: 4 }); continue; }
          for (const o of forts) if (circleRect(b.x, b.y, b.r * 0.6, o.x, o.y, o.w, o.h)) { b.dead = true; o.sq = 0.2; fx.burst(b.x, b.y - 30, { type: 'neve', count: b.big ? 24 : 9 }); }
          if (b.dead) continue;
          for (const s of all) if (s !== b.s && s.inv <= 0 && Math.hypot(s.x - b.x, s.y - b.y) < R + b.r) {
            const m = Math.hypot(b.vx, b.vy); s.vx = b.vx / m * (b.big ? 950 : 620); s.vy = b.vy / m * (b.big ? 950 : 620); s.stun = 0.65; s.inv = 1.5; s.sq = 0.25; ctx.addScore(b.s.p, (b.big ? 3 : 1) * (final ? 2 : 1), s.x, s.y - 130); sfx('bate'); ctx.vibrate(s.p, 120); fx.burst(s.x, s.y - 45, { type: 'neve', count: b.big ? 34 : 18 }); if (b.big) fx.shake(8, 0.2); else b.dead = true; if (b.dead) break;
          }
        }
        sweep(balls, (b) => b.dead); for (const o of forts) o.sq = Math.max(0, o.sq - dt);
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; s.tap -= dt; s.wait -= dt; inp.a = s.tap > 0;
        if (s.think <= 0) { s.think = ctx.rand(0.4, 1); let b = 1e9; s.tgt = null; for (const o of all) if (o !== s) { const d = Math.hypot(o.x - s.x, o.y - s.y) + ctx.rand(350) + (o.inv > 0 ? 300 : 0); if (d < b) { b = d; s.tgt = o; } } if (gold.on && Math.random() < 0.5) { s.tx = gold.x; s.ty = gold.y; } else { s.tx = clamp(s.x + ctx.rand(-420, 420), X0 + 80, X1 - 80); s.ty = clamp(s.y + ctx.rand(-300, 300), Y0 + 80, Y1 - 60); } }
        steer(inp, s, s.tx, s.ty, 25); const o = s.tgt; if (o && s.wait <= 0 && (s.ammo > 0 || s.big)) { const e = ctx.rand(-0.27, 0.27); const a = Math.atan2(o.y - s.y, o.x - s.x) + e; inp.x = Math.cos(a) * 0.8; inp.y = Math.sin(a) * 0.8; if (s.wait < -0.12) { s.tap = 0.07; s.wait = ctx.rand(0.4, 1.2); } }
      },
      draw(g) {
        g.drawImage(field, 0, 0); if (gold.on) { const k = fx.ease.back(gold.k); g.fillStyle = 'rgba(255,214,70,.35)'; g.beginPath(); g.arc(gold.x, gold.y - 10, (58 + Math.sin(ctx.time * 6) * 6) * k, 0, 7); g.fill(); art.shadow(g, gold.x, gold.y + 34, 80); g.fillStyle = '#ffd23f'; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(gold.x, gold.y - 10, 38 * k, 0, 7); g.fill(); g.stroke(); art.prop(g, 'floco', gold.x, gold.y - 10, 44 * Math.max(0.1, k)); }
        order.sort((a, b) => a.y - b.y); let k = 0;
        for (const s of order) {
          while (k < forts.length && forts[k].y + forts[k].h < s.y + 20) fort(g, forts[k++]);
          if (s.stun <= 0) { g.save(); g.translate(s.x, s.y + 16); g.scale(1, 0.75); g.rotate(Math.atan2(s.ay, s.ax)); g.fillStyle = s.p.color; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(62, -20); g.lineTo(98, 0); g.lineTo(62, 20); g.closePath(); g.stroke(); g.fill(); g.restore(); }
          art.player(g, s.p, s.x, s.y + 24, { size: 112, face: s.face, anim: s.stun > 0 ? 'hit' : s.arm > 0 ? 'push' : s.moving ? 'run' : 'idle', t: ctx.time, sx: 1 + s.sq, sy: 1 - s.sq, alpha: s.inv > 0 && s.stun <= 0 && Math.sin(ctx.time * 24) > 0 ? 0.6 : 1 });
          if (s.big) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(s.x, s.y - 128, 34, 0, 7); g.fill(); g.stroke(); }
        }
        while (k < forts.length) fort(g, forts[k++]);
        for (const b of balls) { art.shadow(g, b.x, b.y + 20, b.r * 2); g.fillStyle = b.big ? '#ffd23f' : '#fff'; g.strokeStyle = b.s.p.color; g.lineWidth = 6; g.beginPath(); g.arc(b.x, b.y - 32, b.r, 0, 7); g.fill(); g.stroke(); }
        for (const s of order) { art.nameTag(g, s.p, s.x, Math.max(168, s.y - (s.big ? 160 : 92))); for (let i = 0; i < MAXB; i++) { g.fillStyle = i < s.ammo ? '#fff' : 'rgba(60,70,130,.25)'; g.strokeStyle = '#6d7fc4'; g.lineWidth = 4; g.beginPath(); g.arc(s.x - 26 + i * 26, s.y + 50, 9, 0, 7); g.fill(); g.stroke(); } }
      },
    };
  },
};
