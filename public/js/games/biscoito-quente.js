// Biscoito Quente: batata quente. Quem está com o biscoito corre atrás; quando o pavio acaba, vira farelo.
import { topdown, separate, keepIn, steer, damp, clamp } from '../core/kit.js';

const CX = 960; const CY = 645; const FUSE = [6.5, 6, 5.5, 5, 5]; const R = 42;

export default {
  id: 'biscoito-quente',
  name: 'Biscoito Quente',
  emoji: '🍪',
  desc: 'Encoste em alguém para passar o biscoito antes do PUF!',
  howto: 'Joystick para correr',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 50,
  minPlayers: 2,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const lives = n === 2 ? 3 : n === 3 ? 2 : 1; // pouca gente: mais chances
    const all = ctx.players.map((p, i) => {
      const a = (i / n) * Math.PI * 2 + 0.5;
      return { p, x: CX + Math.cos(a) * 520, y: CY + Math.sin(a) * 270, vx: 0, vy: 0, face: 1, stun: 0, imm: 0, out: 0, sq: 0, back: 0, lives, think: 0, tx: CX, ty: CY, lag: ctx.rand(0.12, 0.35) };
    });
    const live = all.slice(); const order = all.slice(); const cookie = { x: CX, y: CY, k: 0, fx: CX, fy: CY };
    let holder = null; let next = null; let fuse = 0; let total = 1; let wait = 0.6; let round = Math.max(0, 5 - (n - 1)); const first = round; let grace = true; let beat = 0; const half = { w: 820, h: 395 };
    const turn = ctx.rand(6.28);
    const pots = [0, 1, 2].map((i) => ({ x: CX + Math.cos(turn + i * 2.094) * 330, y: CY + Math.sin(turn + i * 2.094) * 185, r: 62, kind: ['panetone', 'pudim', 'chocolate'][i], sq: 0 })).sort((a, b) => a.y - b.y);
    const cloth = art.layer(1640, 840, (g) => {
      g.beginPath(); g.roundRect(0, 0, 1640, 840, 60); g.clip(); g.fillStyle = '#fff6ea'; g.fillRect(0, 0, 1640, 840); g.fillStyle = 'rgba(226,62,72,.2)';
      for (let x = 0; x < 1640; x += 164) g.fillRect(x, 0, 82, 840); for (let y = 0; y < 840; y += 168) g.fillRect(0, y, 1640, 84);
      g.strokeStyle = '#d9414e'; g.lineWidth = 26; g.beginPath(); g.roundRect(0, 0, 1640, 840, 60); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([18, 16]); g.beginPath(); g.roundRect(24, 24, 1592, 792, 44); g.stroke();
    });
    function pass(to, from) {
      holder = to; to.stun = 0.45; to.sq = 0.25; if (from) { from.imm = 0.8; }
      if (fuse < 1 && grace) { fuse = 1; grace = false; } sfx('pega'); ctx.vibrate(to.p, 160); fx.ring(to.x, to.y - 20, '#ff9f45', 90);
    }
    return {
      update(dt) {
        live.length = 0; const j = clamp(round, 0, 4); half.w = damp(half.w, 820 - j * 85, 2, dt); half.h = damp(half.h, 395 - j * 32, 2, dt);
        for (const s of all) {
          s.stun -= dt; s.imm -= dt; s.back = Math.max(0, s.back - dt); s.sq = Math.max(0, s.sq - dt); if (ctx.isOut(s.p)) { s.out += dt; continue; }
          if (s.back > 0 || (s.stun > 0 && holder === s)) { s.vx *= 0.8; s.vy *= 0.8; s.moving = false; } else topdown(s, s.p.input, dt, { speed: s === holder ? 560 : 440 });
          live.push(s);
        }
        separate(live, R, 0.7, (a, b, f) => { if (f > 250) sfx('bate'); });
        for (const s of live) {
          for (const o of pots) { const dx = s.x - o.x; const dy = s.y - o.y; const d = Math.hypot(dx, dy) || 1; if (d < o.r + R) { s.x = o.x + dx / d * (o.r + R); s.y = o.y + dy / d * (o.r + R); if (s.vx * dx + s.vy * dy < -9000) o.sq = 0.2; } }
          keepIn(s, CX - half.w + 45, CY - half.h + 55, CX + half.w - 45, CY + half.h - 45);
        }
        for (const o of pots) { o.sq = Math.max(0, o.sq - dt); }
        if (!holder) { // o biscoito voa até alguém sorteado
          wait -= dt; if (!next || !ctx.active(next.p)) { next = ctx.pick(live); cookie.fx = CX; cookie.fy = CY - 60; if (!next) return; }
          const t = clamp(1 - wait / 0.9, 0, 1); cookie.x = cookie.fx + (next.x - cookie.fx) * t; cookie.y = cookie.fy + (next.y - 130 - cookie.fy) * t - Math.sin(t * Math.PI) * 120;
          if (wait <= 0) { total = fuse = FUSE[clamp(round, 0, 4)] * ctx.rand(0.9, 1.1); grace = true; pass(next); next = null; }
          return;
        }
        fuse -= dt; beat -= dt; cookie.x = damp(cookie.x, holder.x, 25, dt); cookie.y = damp(cookie.y, holder.y - 135, 25, dt);
        if (beat <= 0) { beat = clamp(fuse * 0.13, 0.1, 0.7); cookie.k = 1; sfx('tick'); fx.trail(cookie.x, cookie.y - 30, '#d9d3cc'); } cookie.k = Math.max(0, cookie.k - dt * 6);
        if (holder.stun <= 0) for (const o of live) if (o !== holder && o.imm <= 0 && Math.hypot(o.x - holder.x, o.y - holder.y) < R * 2 + 12) { pass(o, holder); break; }
        if (fuse <= 0) {
          const s = holder; holder = null; wait = 1.2; if (lives === 1 || s.lives === 1) round++; sfx('explode'); fx.shake(14, 0.35); fx.burst(s.x, s.y - 60, { type: 'fumaca', color: '#f3e3cf', count: 24 }); fx.burst(s.x, s.y - 60, { colors: ['#c98645', '#8a5427', '#ffd9a0'], count: 34, speed: 520 }); fx.float('PUF!', s.x, s.y - 160, '#ff7a2f');
          for (const o of live) if (o !== s) { const d = Math.hypot(o.x - s.x, o.y - s.y) || 1; if (d < 330) { o.vx += (o.x - s.x) / d * 600; o.vy += (o.y - s.y) / d * 600; } }
          if (--s.lives > 0) { s.back = 1; s.imm = 1; ctx.vibrate(s.p, 200); } else ctx.eliminate(s.p);
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt;
        if (s.think <= 0) {
          s.think = s.lag + ctx.rand(0.15);
          if (holder === s) { let b = 1e9; for (const o of all) if (o !== s && ctx.active(o.p)) { const d = Math.hypot(o.x - s.x, o.y - s.y) + (o.imm > 0 ? 300 : 0) + ctx.rand(120); if (d < b) { b = d; s.tx = o.x + o.vx * 0.25; s.ty = o.y + o.vy * 0.25; } } } else {
            const t = holder || next; let b = -1e9;
            for (let i = 0; i < 10; i++) { // escolhe a direção que mais foge, sem se encurralar
              const a = ctx.rand(6.28); const x = clamp(s.x + Math.cos(a) * 260, CX - half.w + 60, CX + half.w - 60); const y = clamp(s.y + Math.sin(a) * 260, CY - half.h + 60, CY + half.h - 60);
              let v = -Math.hypot(x - CX, (y - CY) * 1.6) * 0.45 + ctx.rand(130); if (t && t !== s) v += Math.min(600, Math.hypot(x - t.x, y - t.y)); for (const o of pots) if (Math.hypot(x - o.x, y - o.y) < 110) v -= 200;
              if (v > b) { b = v; s.tx = x; s.ty = y; }
            }
          }
        }
        steer(inp, s, s.tx, s.ty, 25);
      },
      draw(g) {
        art.background(g, 'cozinha', ctx.time);
        g.fillStyle = 'rgba(70,30,20,.35)'; g.beginPath(); g.roundRect(CX - half.w, CY - half.h + 16, half.w * 2, half.h * 2, 60); g.fill();
        g.drawImage(cloth, CX - half.w, CY - half.h, half.w * 2, half.h * 2);
        if (holder) { const a = Math.max(0, fuse / total); g.fillStyle = 'rgba(255,120,40,.2)'; g.beginPath(); g.ellipse(holder.x, holder.y + 14, 84, 46, 0, 0, 7); g.fill(); g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(90,40,30,.25)'; g.beginPath(); g.ellipse(holder.x, holder.y + 14, 84, 46, 0, 0, 7); g.stroke(); g.strokeStyle = a > 0.5 ? '#ffb52e' : a > 0.25 ? '#ff7a2f' : '#f0353f'; g.beginPath(); g.ellipse(holder.x, holder.y + 14, 84, 46, 0, -Math.PI / 2, -Math.PI / 2 + a * 6.283); g.stroke(); }
        order.sort((a, b) => a.y - b.y); let k = 0;
        const pot = (o) => { art.shadow(g, o.x, o.y + 44, 130); art.prop(g, o.kind, o.x, o.y - 14 + o.sq * 30, 150 + o.sq * 60); };
        const ps = pots;
        for (const s of order) {
          while (k < 3 && ps[k].y < s.y) pot(ps[k++]);
          if (s.out) { if (s.out < 1.3) art.player(g, s.p, s.x + s.out * 60 * s.face, s.y - s.out * 900 + s.out * s.out * 260, { size: 110, anim: 'hit', t: ctx.time, angle: s.out * 9, shadow: false }); continue; }
          if (s.back > 0) { const u = 1 - s.back; art.shadow(g, s.x, s.y + 24, 70); art.player(g, s.p, s.x, s.y + 24 - Math.sin(u * Math.PI) * 300, { size: 112, anim: 'hit', t: ctx.time, angle: u * 6.283, shadow: false }); continue; }
          const hot = s === holder; const dizzy = hot && s.stun > 0;
          art.player(g, s.p, s.x, s.y + 24, { size: 112, face: s.face, anim: dizzy ? 'hit' : s.moving ? 'run' : 'idle', t: ctx.time, sx: 1 + s.sq, sy: 1 - s.sq });
        }
        while (k < 3) pot(ps[k++]);
        for (const s of order) if (!s.out) { art.nameTag(g, s.p, s.x, Math.max(168, s.y - (s === holder ? 195 : 96))); if (lives > 1) for (let i = 0; i < s.lives; i++) art.prop(g, 'coracao', s.x + (i - (s.lives - 1) / 2) * 30, s.y + 48, 28); }
        if (holder || (next && round >= first)) { const w = 84 + cookie.k * 26; g.fillStyle = `rgba(255,110,40,${(0.25 + cookie.k * 0.35).toFixed(2)})`; g.beginPath(); g.arc(cookie.x, cookie.y, w * 0.68, 0, 7); g.fill(); art.prop(g, 'biscoito', cookie.x, cookie.y, w, { angle: Math.sin(ctx.time * 9) * 0.15 }); }
      },
    };
  },
};
