// Sumô de Boneco de Neve: cada um rola na sua bola; empurre os outros para fora do gelo que encolhe.
import { topdown, separate, steer, damp } from '../core/kit.js';

const CX = 960; const CY = 660; const RX = 720; const RY = 372; const R = 50;
const STEPS = [[8, 0.84], [15, 0.69], [22, 0.55], [28, 0.42], [33, 0.3], [37, 0.16]];

export default {
  id: 'sumo-de-neve',
  name: 'Sumô de Boneco de Neve',
  emoji: '⛄',
  desc: 'Empurre todo mundo para fora do gelo!',
  howto: 'Joystick rola, A dá uma investida',
  category: 'arena',
  win: 'survival',
  duration: 42,
  minPlayers: 2,
  controls: { kind: 'stick', a: 'Investida' },
  create(ctx) {
    const { art, fx, sfx } = ctx; let k = 1; let goal = 1; let step = 0; let warn = 0; const n = ctx.players.length; const spin = ctx.rand(6);
    const all = ctx.players.map((p, i) => {
      const a = spin + (i / n) * Math.PI * 2; const x = CX + Math.cos(a) * RX * 0.62;
      return { p, x, y: CY + Math.sin(a) * RY * 0.62, vx: 0, vy: 0, face: x > CX ? -1 : 1, cd: 0.4, dash: 0, roll: 0, sq: 0, fall: 0, think: 0, tgt: null, err: 0, tap: 0, by: null, byT: 0 };
    });
    const live = all.slice(); const order = all.slice();
    const water = art.layer(1920, 1080, (g) => {
      const l = g.createRadialGradient(CX, CY, 200, CX, CY, 1100); l.addColorStop(0, '#3f9fd1'); l.addColorStop(1, '#174a86'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
      g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 6; g.lineCap = 'round';
      for (let i = 0; i < 60; i++) { const x = (i * 397) % 1920; const y = 140 + (i * 211) % 920; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 25, y - 12, x + 50, y); g.quadraticCurveTo(x + 75, y + 12, x + 100, y); g.stroke(); }
      for (const [x, y, w] of [[110, 250, 80], [1790, 330, 95], [180, 930, 100], [1740, 950, 75], [90, 600, 55], [1850, 660, 60]]) { g.fillStyle = '#9ed6ee'; g.beginPath(); g.ellipse(x, y + 12, w, w * 0.45, 0, 0, 7); g.fill(); g.fillStyle = '#f2fcff'; g.beginPath(); g.ellipse(x, y, w, w * 0.42, 0, 0, 7); g.fill(); }
    });
    const ball = art.layer(120, 120, (g) => {
      const l = g.createRadialGradient(44, 38, 8, 60, 60, 58); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#bcd8f2'); g.fillStyle = l; g.beginPath(); g.arc(60, 60, 57, 0, 7); g.fill();
      g.fillStyle = 'rgba(125,165,215,.5)'; for (const [x, y, r] of [[30, 45, 7], [78, 30, 9], [85, 78, 8], [45, 88, 10], [60, 58, 5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    });
    const el = (g, r, dy, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(CX, CY + dy, RX * r, RY * r, 0, 0, 7); g.fill(); };
    const rad = (s) => Math.hypot((s.x - CX) / RX, (s.y - CY) / RY);
    return {
      update(dt) {
        const st = STEPS[step];
        if (st) { warn = ctx.time > st[0] - 2.2 ? warn + dt : 0; if (ctx.time > st[0]) { goal = st[1]; step++; warn = 0; sfx('gelo'); fx.shake(9, 0.3); for (let i = 0; i < 10; i++) { const a = i * 0.628; fx.burst(CX + Math.cos(a) * RX * k, CY + Math.sin(a) * RY * k, { type: 'neve', color: '#dff6ff', count: 6 }); } } }
        k = damp(k, goal, 5, dt); live.length = 0;
        for (const s of all) {
          s.cd -= dt; s.dash -= dt; s.sq = Math.max(0, s.sq - dt); s.byT -= dt;
          if (ctx.isOut(s.p)) { s.fall += dt; s.x += s.vx * dt * 0.4; s.y += s.vy * dt * 0.4; continue; }
          const i = s.p.input; topdown(s, i, dt, { speed: 470, ice: true });
          if (i.aPressed && s.cd <= 0) {
            let dx = i.x; let dy = i.y; const m = Math.hypot(dx, dy); if (m < 0.2) { dx = s.face; dy = 0; } else { dx /= m; dy /= m; }
            s.vx = s.vx * 0.4 + dx * 860; s.vy = s.vy * 0.4 + dy * 860; s.cd = 1.15; s.dash = 0.32; s.sq = 0.2; sfx('whoosh');
          }
          if (s.dash > 0) fx.trail(s.x, s.y + 20, '#ffffff');
          s.roll += (s.vx * dt) / R; live.push(s);
        }
        separate(live, R, 1.0, (a, b, f) => {
          a.sq = b.sq = 0.18; a.by = b; b.by = a; a.byT = b.byT = 2;
          if (a.dash > 0 && b.dash <= 0) { a.vx *= 0.6; a.vy *= 0.6; b.vx *= 1.2; b.vy *= 1.2; } else if (b.dash > 0 && a.dash <= 0) { b.vx *= 0.6; b.vy *= 0.6; a.vx *= 1.2; a.vy *= 1.2; }
          if (f > 200) { sfx('bate'); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { type: 'neve', count: Math.min(18, f / 50) }); if (f > 650) { fx.shake(6, 0.15); ctx.vibrate(a.p, 50); ctx.vibrate(b.p, 50); } }
        });
        for (const s of live) if (rad(s) > k + 0.02) {
          ctx.eliminate(s.p); sfx('splash'); fx.burst(s.x, s.y + 20, { type: 'neve', color: '#9fe4ff', count: 26 }); fx.ring(s.x, s.y + 20, '#dff6ff', 110);
          if (s.byT > 0 && ctx.active(s.by.p)) { ctx.addScore(s.by.p, 1); fx.float('Tchibum!', s.by.x, s.by.y - 150, s.by.p.color); }
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; s.tap -= dt; inp.a = s.tap > 0;
        if (s.think <= 0) { s.think = ctx.rand(0.25, 0.6); s.err = ctx.rand(-90, 90); let b = 1e9; s.tgt = null; for (const o of all) if (o !== s && ctx.active(o.p)) { const d = Math.hypot(o.x - s.x, o.y - s.y) + ctx.rand(160); if (d < b) { b = d; s.tgt = o; } } }
        const safe = warn > 0.7 && STEPS[step] ? STEPS[step][1] : goal; const r = rad({ x: s.x + s.vx * 0.35, y: s.y + s.vy * 0.35 });
        if (r > safe * 0.8 || !s.tgt) { steer(inp, s, CX, CY); if (r > safe * 1.0 && s.cd <= 0 && s.tap < -0.3) s.tap = 0.08; return; }
        const o = s.tgt; const d = Math.hypot(o.x - s.x, o.y - s.y); steer(inp, s, o.x + o.vx * 0.2 + s.err * 0.4, o.y + o.vy * 0.2 + s.err * 0.3);
        if (d < 260 && s.cd <= -0.15 && s.tap < -0.2 && Math.random() < dt * 5 && r < safe * 0.66) s.tap = 0.08;
      },
      draw(g) {
        g.drawImage(water, 0, 0);
        const w = warn > 0 && STEPS[step];
        el(g, k * 1.02, 34, '#5fa9cd'); el(g, k * 1.02, 20, '#8fd0ea'); el(g, k * 1.01, 0, w ? '#ffc4a3' : '#e3f7ff');
        if (w) { const m = STEPS[step][1]; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 22; i++) { const a = i * 0.2856; const j = Math.sin(i * 9) * 0.06; g.moveTo(CX + Math.cos(a) * RX * k, CY + Math.sin(a) * RY * k); g.lineTo(CX + Math.cos(a + j) * RX * (m + k) / 2, CY + Math.sin(a + j) * RY * (m + k) / 2); g.lineTo(CX + Math.cos(a) * RX * m, CY + Math.sin(a) * RY * m); } g.stroke(); el(g, m, 0, '#e3f7ff'); }
        el(g, k * 0.72 * (w ? STEPS[step][1] / k : 1), 0, '#f3fcff');
        g.strokeStyle = '#bfe6f7'; g.lineWidth = 8; g.beginPath(); g.ellipse(CX, CY, RX * k * 0.4, RY * k * 0.4, 0, 0, 7); g.stroke();
        order.sort((a, b) => a.y - b.y);
        for (const s of order) {
          const f = s.fall ? Math.max(0, 1 - s.fall * 1.9) : 1; if (f <= 0) continue;
          const q = s.sq; const by = s.y - 18 * f + s.fall * 60;
          if (!s.fall) art.shadow(g, s.x, s.y + 32, 110);
          g.save(); g.globalAlpha = f; g.translate(s.x, by); g.scale(f * (1 + q), f * (1 - q)); g.strokeStyle = s.p.color; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, R + 1, 0, 7); g.stroke(); g.rotate(s.roll); g.drawImage(ball, -R - 2, -R - 2, R * 2 + 4, R * 2 + 4); g.restore();
          art.player(g, s.p, s.x, by - 34 * f, { size: 105 * f, face: s.face, anim: s.fall ? 'hit' : s.dash > 0 ? 'push' : s.moving ? 'run' : 'idle', t: ctx.time, shadow: false, angle: s.fall ? s.fall * 7 : s.vx * 0.00022, alpha: f });
        }
        for (const s of order) if (!s.fall) {
          art.nameTag(g, s.p, s.x, Math.max(168, s.y - 155));
          if (s.cd <= 0) { g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(s.x, s.y + 48, 8, 0, 7); g.fill(); }
        }
      },
    };
  },
};
