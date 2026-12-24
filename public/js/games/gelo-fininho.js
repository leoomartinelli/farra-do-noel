// EXEMPLO de minijogo: o piso de gelo racha e some depois de pisado.
import { topdown, separate, keepIn, steer, dist } from '../core/kit.js';

const COLS = 14; const ROWS = 8; const S = 110; const X0 = (1920 - COLS * S) / 2; const Y0 = 150;

export default {
  id: 'gelo-fininho',
  name: 'Gelo Fininho',
  emoji: '🧊',
  desc: 'O gelo racha na 1ª pisada e some na 2ª. Não pare!',
  howto: 'Joystick para andar',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 45,
  minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx, W, H } = ctx;
    const tiles = Array.from({ length: COLS * ROWS }, () => ({ t: -1, hp: 2, gone: false })); // t = tempo desde a pisada; hp = quantas pisadas aguenta
    const all = ctx.players.map((p, i) => {
      const a = (i / ctx.players.length) * Math.PI * 2;
      return { p, x: W / 2 + Math.cos(a) * 420, y: Y0 + (ROWS * S) / 2 + Math.sin(a) * 260, vx: 0, vy: 0, face: 1, fall: 0, think: 0, tx: 0, ty: 0 };
    });
    const at = (x, y) => { const c = Math.floor((x - X0) / S); const r = Math.floor((y - Y0) / S); return c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : tiles[r * COLS + c]; };
    const live = [];
    return {
      update(dt) {
        const crack = Math.max(0.45, 1.0 - ctx.time * 0.012) * (1 + Math.max(0, all.length - 6) * 0.35); // muita gente pisa mais: racha mais devagar
        live.length = 0;
        for (const s of all) {
          if (ctx.isOut(s.p)) { s.fall += dt; continue; }
          topdown(s, s.p.input, dt, { speed: 430 });
          live.push(s);
        }
        separate(live, 34, 0.8, (a, b) => fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { type: 'neve', count: 5 }));
        for (const s of live) {
          keepIn(s, X0 + 5, Y0 + 5, X0 + COLS * S - 5, Y0 + ROWS * S - 5);
          const tile = at(s.x, s.y);
          if (tile.gone) { ctx.eliminate(s.p); sfx('splash'); fx.burst(s.x, s.y, { color: '#8fe3ff', count: 24, type: 'neve' }); } else if (tile.t < 0) tile.t = 0;
        }
        for (const q of tiles) if (q.t >= 0 && !q.gone) { q.t += dt; if (q.t > crack) { q.t = -1; if (--q.hp <= 0) q.gone = true; } }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt;
        if (s.think <= 0 || dist(s, { x: s.tx, y: s.ty }) < 20) { // procura um piso inteiro por perto, com um pouco de erro
          s.think = ctx.rand(0.25, 0.6); let best = -1e9;
          tiles.forEach((q, i) => {
            if (q.t >= 0 || q.gone) return;
            const x = X0 + (i % COLS + 0.5) * S; const y = Y0 + (Math.floor(i / COLS) + 0.5) * S;
            const v = -Math.hypot(x - s.x, y - s.y) + ctx.rand(160) + q.hp * 60; if (v > best) { best = v; s.tx = x; s.ty = y; }
          });
        }
        steer(inp, s, s.tx, s.ty);
      },
      draw(g) {
        art.background(g, 'gelo', ctx.time);
        g.fillStyle = '#1f6f9f'; g.beginPath(); g.roundRect(X0 - 20, Y0 - 20, COLS * S + 40, ROWS * S + 40, 40); g.fill();
        tiles.forEach((q, i) => {
          if (q.gone) return;
          const j = q.t >= 0 ? Math.sin(q.t * 60) * 3 : 0;
          g.fillStyle = q.hp < 2 ? (q.t >= 0 ? '#6fb4d2' : '#9fd3e8') : q.t >= 0 ? '#cdeefa' : '#f2fcff';
          g.beginPath(); g.roundRect(X0 + (i % COLS) * S + 4 + j, Y0 + Math.floor(i / COLS) * S + 4, S - 8, S - 8, 18); g.fill();
          if (q.hp < 2) { // rachadura
            const x = X0 + (i % COLS) * S + j; const y = Y0 + Math.floor(i / COLS) * S;
            g.strokeStyle = '#3d86ab'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 22, y + 30); g.lineTo(x + 48, y + 52); g.lineTo(x + 40, y + 84); g.moveTo(x + 48, y + 52); g.lineTo(x + 88, y + 40); g.stroke();
          }
        });
        for (const s of all.sort((a, b) => a.y - b.y)) {
          const k = Math.max(0, 1 - s.fall * 2.5); if (k <= 0) continue;
          art.player(g, s.p, s.x, s.y + 20, { size: 100 * k, face: s.face, anim: s.fall ? 'hit' : s.moving ? 'run' : 'idle', t: ctx.time, angle: s.fall * 8 });
          if (!s.fall) art.nameTag(g, s.p, s.x, s.y - 80);
        }
      },
    };
  },
};
