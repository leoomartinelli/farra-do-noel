// Pega-Pega do Picolé: cada um tem sua vez de congelar. Fugitivos juntam balas e salvam amigos.
import { topdown, separate, keepIn, steer, clamp } from '../core/kit.js';

const X0 = 90; const Y0 = 245; const X1 = 1830; const Y1 = 1025; const R = 43;

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'pega-picole',
  name: 'Pega-Pega do Picolé',
  emoji: '🍡',
  desc: 'Com o picolé, congele! Sem ele, fuja e junte balas.',
  howto: 'Joystick corre; encoste no amigo congelado para salvar',
  category: 'arena',
  win: 'score',
  duration: 45,
  minPlayers: 2,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const all = ctx.players.map((p, i) => { const a = (i / n) * 6.283; return { p, x: 960 + Math.cos(a) * 560, y: 610 + Math.sin(a) * 300, vx: 0, vy: 0, face: 1, ice: 0, imm: 0, it: false, sq: 0, think: 0, tx: 960, ty: 600, lag: ctx.rand(0.12, 0.35) }; });
    const order = all.slice(); const q = ctx.shuffle(all); const still = { x: 0, y: 0 }; // cada pessoa é pegador o mesmo tempo
    const turns = n === 6 ? [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]]] : n === 2 ? [[q[0]], [q[1]], [q[0]], [q[1]]] : q.map((s) => [s]);
    const len = 44 / turns.length; let turn = -1; let t = 0; let calm = 0; let mult = 1; const ang = ctx.rand(6);
    const trees = [0, 1, 2, 3, 4].map((i) => ({ x: 960 + Math.cos(ang + i * 1.257) * (i % 2 ? 560 : 330), y: 620 + Math.sin(ang + i * 1.257) * (i % 2 ? 240 : 190), r: 50, sq: 0 })).sort((a, b) => a.y - b.y);
    const candy = []; for (let i = 0; i < 7; i++) { candy.push({ x: 0, y: 0, k: 0 }); place(candy[i]); candy[i].k = 1; }
    function place(c) { for (let k = 0; k < 12; k++) { c.x = ctx.rand(X0 + 70, X1 - 70); c.y = ctx.rand(Y0 + 60, Y1 - 50); let ok = true; for (const o of trees) if (Math.hypot(o.x - c.x, o.y - c.y) < 120) ok = false; for (const s of all) if (Math.hypot(s.x - c.x, s.y - c.y) < 170) ok = false; if (ok) break; } c.k = 0; }
    const rink = art.layer(1920, 1080, (g) => {
      g.fillStyle = '#f4faff'; g.fillRect(0, 0, 1920, 1080); g.fillStyle = '#dbe9f8'; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse((i * 313) % 1920, (i * 197) % 1080, 60, 18, 0, 0, 7); g.fill(); }
      const l = g.createLinearGradient(0, Y0, 0, Y1); l.addColorStop(0, '#a5dff3'); l.addColorStop(1, '#7cc6ea'); g.fillStyle = '#6fb0da'; g.beginPath(); g.roundRect(X0 - 38, Y0 - 64, X1 - X0 + 76, Y1 - Y0 + 110, 130); g.fill(); g.fillStyle = l; g.beginPath(); g.roundRect(X0 - 38, Y0 - 74, X1 - X0 + 76, Y1 - Y0 + 106, 130); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; for (let i = 0; i < 34; i++) { const x = 180 + (i * 419) % 1560; const y = 230 + (i * 157) % 730; g.beginPath(); g.arc(x, y, 60 + (i * 31) % 90, i, i + 1.1); g.stroke(); }
      g.strokeStyle = 'rgba(255,120,150,.6)'; g.lineWidth = 12; g.beginPath(); g.ellipse(960, 610, 170, 100, 0, 0, 7); g.stroke();
    });
    const pop = inked(art, 80, 130, (g) => { g.fillStyle = '#e5b877'; g.beginPath(); g.roundRect(32, 84, 16, 44, 8); g.fill(); g.fillStyle = '#ff6fa3'; g.beginPath(); g.roundRect(10, 4, 60, 88, 28); g.fill(); g.fillStyle = '#6fd0ff'; g.beginPath(); g.roundRect(10, 52, 60, 40, [0, 0, 12, 12]); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.roundRect(20, 16, 10, 54, 5); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.roundRect(10, 4, 60, 88, 28); g.stroke(); });
    function nextTurn() {
      turn++; if (turn >= turns.length) { ctx.end(); return; } t = len; calm = 1.3; if (turn === turns.length - 1 && n > 2) { mult = 2; } for (const s of all) { s.it = turns[turn].includes(s); s.ice = 0; s.imm = 0; if (s.it) { s.sq = 0.3; ctx.vibrate(s.p, 200); fx.ring(s.x, s.y - 40, '#ff6fa3', 130); } }
      sfx('sino'); ctx.say(turns[turn].map((s) => s.p.name).join(' e ') + (turns[turn].length > 1 ? ' pegam!' : ' pega!') + (mult > 1 ? ' Vale o dobro!' : ''), 1300);
    }
    return {
      update(dt) {
        t -= dt; calm -= dt; if (t <= 0) { nextTurn(); if (ctx.over) return; }
        for (const s of all) {
          s.imm -= dt; s.sq = Math.max(0, s.sq - dt); if (s.ice > 0) { s.ice -= dt; if (s.ice <= 0) { s.imm = 1.2; fx.burst(s.x, s.y - 40, { color: '#c9f3ff', count: 10 }); sfx('gelo'); } }
          topdown(s, s.ice > 0 ? still : s.p.input, dt, { speed: s.it ? 545 : 465, accel: s.ice > 0 ? 5 : 8 });
        }
        separate(all, R, 0.6, (a, b, f) => { if (f > 300) sfx('bate'); });
        for (const s of all) {
          for (const o of trees) { const dx = s.x - o.x; const dy = s.y - o.y; const d = Math.hypot(dx, dy) || 1; if (d < o.r + R) { s.x = o.x + dx / d * (o.r + R); s.y = o.y + dy / d * (o.r + R); if (s.vx * dx + s.vy * dy < -9000) { o.sq = 0.25; } } }
          keepIn(s, X0, Y0, X1, Y1); if (s.ice > 0) continue;
          if (s.it) { if (calm > 0) continue; for (const o of all) if (!o.it && o.ice <= 0 && o.imm <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < R * 2 + 14) { o.ice = 2; o.sq = 0.2; ctx.addScore(s.p, 2 * mult, o.x, o.y - 130); sfx('gelo'); ctx.vibrate(o.p, 160); fx.burst(o.x, o.y - 40, { type: 'neve', color: '#bdf0ff', count: 20 }); } } else {
            for (const c of candy) if (c.k > 0.7 && Math.hypot(c.x - s.x, c.y - s.y) < 70) { ctx.addScore(s.p, mult, c.x, c.y - 60); sfx('pega'); fx.burst(c.x, c.y, { type: 'estrela', color: '#ffb3d1', count: 7 }); place(c); }
            for (const o of all) if (o.ice > 0 && o.ice < 1.8 && Math.hypot(o.x - s.x, o.y - s.y) < R * 2 + 16) { o.ice = 0; o.imm = 1.2; ctx.addScore(s.p, mult, s.x, s.y - 130); sfx('certo'); fx.burst(o.x, o.y - 40, { color: '#e9fbff', count: 16 }); }
          }
        }
        for (const c of candy) c.k = Math.min(1, c.k + dt * 1.6); for (const o of trees) o.sq = Math.max(0, o.sq - dt);
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt;
        if (s.think <= 0) {
          s.think = s.lag + ctx.rand(0.15); let b = -1e9;
          if (s.it) { for (const o of all) if (!o.it && o.ice <= 0) { const v = -Math.hypot(o.x - s.x, o.y - s.y) - (o.imm > 0 ? 300 : 0) + ctx.rand(140); if (v > b) { b = v; s.tx = o.x + o.vx * 0.3; s.ty = o.y + o.vy * 0.3; } } } else {
            let th = null; let td = 1e9; for (const o of all) if (o.it) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < td) { td = d; th = o; } }
            if (th && td < 300) { for (let i = 0; i < 8; i++) { const a = ctx.rand(6.28); const x = clamp(s.x + Math.cos(a) * 260, X0 + 40, X1 - 40); const y = clamp(s.y + Math.sin(a) * 260, Y0 + 40, Y1 - 40); const v = Math.hypot(x - th.x, y - th.y) - Math.hypot(x - 960, y - 610) * 0.25 + ctx.rand(80); if (v > b) { b = v; s.tx = x; s.ty = y; } } } else {
              for (const c of candy) { const v = -Math.hypot(c.x - s.x, c.y - s.y) + (th ? Math.min(400, Math.hypot(c.x - th.x, c.y - th.y)) : 0) + ctx.rand(120); if (v > b) { b = v; s.tx = c.x; s.ty = c.y; } } for (const o of all) if (o.ice > 0.7 && o !== s) { const v = -Math.hypot(o.x - s.x, o.y - s.y) + 250; if (v > b) { b = v; s.tx = o.x; s.ty = o.y; } }
            }
          }
        }
        steer(inp, s, s.tx, s.ty, 18);
        for (const o of trees) if (Math.hypot(o.x - s.x, o.y - s.y) < 115) { const dx = o.x - s.x; const dy = o.y - s.y; if (inp.x * dx + inp.y * dy > 0) { const k = inp.x * dy - inp.y * dx > 0 ? 1 : -1; const m = Math.hypot(dx, dy); inp.x = dy / m * k; inp.y = -dx / m * k; } }
      },
      draw(g) {
        g.drawImage(rink, 0, 0);
        for (const c of candy) { const k = fx.ease.back(c.k); art.shadow(g, c.x, c.y + 28, 50 * k); art.prop(g, 'bengala', c.x, c.y - 4 + Math.sin(ctx.time * 4 + c.x) * 6, 74 * Math.max(0.05, k)); }
        order.sort((a, b) => a.y - b.y); let k = 0; const tree = (o) => { art.shadow(g, o.x, o.y + 40, 130); let a = 1; for (const s of all) if (s.y < o.y && s.y > o.y - 150 && Math.abs(s.x - o.x) < 95) a = 0.5; art.prop(g, 'pinheiro', o.x, o.y - 32, 165, { angle: Math.sin(o.sq * 40) * o.sq * 0.4, alpha: a }); };
        for (const s of order) {
          while (k < trees.length && trees[k].y < s.y) tree(trees[k++]);
          if (s.it) { const u = 1 + Math.sin(ctx.time * 7) * 0.06; g.fillStyle = 'rgba(255,80,140,.35)'; g.strokeStyle = '#ff4d8d'; g.lineWidth = 8; g.beginPath(); g.ellipse(s.x, s.y + 20, 66 * u, 30 * u, 0, 0, 7); g.fill(); g.stroke(); }
          art.player(g, s.p, s.x, s.y + 24, { size: s.it ? 125 : 112, face: s.face, anim: s.ice > 0 ? 'frozen' : s.moving ? 'run' : 'idle', t: ctx.time, sx: 1 + s.sq, sy: 1 - s.sq, alpha: s.imm > 0 && Math.sin(ctx.time * 24) > 0 ? 0.6 : 1 });
          if (s.ice > 0) { const j = s.ice < 0.5 ? Math.sin(ctx.time * 60) * 4 : 0; g.fillStyle = 'rgba(150,225,255,.5)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 6; g.beginPath(); g.roundRect(s.x - 54 + j, s.y - 100, 108, 132, 22); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.roundRect(s.x - 40 + j, s.y - 86, 14, 60, 7); g.fill(); }
          if (s.it) { g.save(); g.translate(s.x + s.face * 50, s.y - 40); g.rotate(s.face * (0.35 + Math.sin(ctx.time * 10) * 0.12)); g.drawImage(pop, -34, -92, 70, 113); g.restore(); }
        }
        while (k < trees.length) tree(trees[k++]);
        for (const s of order) art.nameTag(g, s.p, s.x, Math.max(168, s.y - (s.it ? 116 : 96)));
      },
    };
  },
};
