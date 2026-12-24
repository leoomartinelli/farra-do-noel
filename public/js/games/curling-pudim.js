// Curling: todos dosam a força juntos, os pudins saem ao mesmo tempo e se empurram.
import { clamp, damp } from '../core/kit.js';

const R = 38; const ACC = 430; const RINGS = [[300, '#5aa9e6', 1], [215, '#ffffff', 2], [130, '#ff5a6e', 3], [58, '#ffe066', 5]]; const ROUNDS = 5; const MAXR = 12.2; // rodada mais longa possível
const Y0 = 175; const Y1 = 1045; const EDGE = 1870;

export default {
  id: 'curling-pudim', name: 'Curling do Pudim', emoji: '🍮',
  desc: 'Dose a força e pare o pudim no centro do alvo!', howto: 'Segure para dar força, solte para travar',
  category: 'habilidade', win: 'score', duration: 55, minPlayers: 1,
  controls: { kind: 'button', a: 'Segure a força' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const gap = n > 1 ? Math.min(155, 725 / (n - 1)) : 0;
    const all = ctx.players.map((p) => ({ p, x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, pw: 0, dir: 1, state: 'mira', dead: false, sq: 0, got: 0, near: false, aim: 0, wait: 0, skill: ctx.rand(0.05, 0.13), r: R, bias: ctx.rand(-0.05, 0.05) }));
    const target = { x: 1450, y: 610 }; const guards = []; const bodies = []; let round = 0; let last = false; let phase = 'mira'; let t = 0; const zones = ctx.shuffle([[1500, 610], [1250, 500], [1420, 730], [1130, 640], [1540, 470]]);
    function start() {
      round++; last = round >= ROUNDS || ctx.timeLeft < MAXR * 2; phase = 'mira'; t = 0; const z = zones[round - 1]; const order = ctx.shuffle(all); fx.tween(target, { x: z[0], y: z[1] }, 0.5, 'back');
      order.forEach((s, i) => { s.sx = 215; s.sy = 612 + (i - (n - 1) / 2) * gap; s.off = (i - (n - 1) / 2) * 26; s.x = s.sx; s.y = s.sy; s.vx = s.vy = 0; s.pw = 0; s.dir = 1; s.state = 'mira'; s.dead = false; s.got = 0; s.near = false; s.wait = ctx.rand(0.5, 1.6); const d = Math.hypot(z[0] - s.sx, z[1] - s.sy); s.aim = clamp(inv(d + ctx.rand(-60, 60)) * (1 + ctx.rand(-1, 1) * s.skill + s.bias), 0.1, 0.98); });
      guards.length = 0; if (round >= 3 || n === 1) for (let i = 0; i < (n === 1 ? round : 2); i++) guards.push({ guard: true, r: 40, x: z[0] - ctx.rand(170, 300), y: z[1] + (i % 2 ? 1 : -1) * ctx.rand(70, 190), vx: 0, vy: 0, dead: false, sq: 0 });
      bodies.length = 0; bodies.push(...all, ...guards); if (round > 1) { sfx('whoosh'); } if (last) ctx.say('Última: vale o dobro!');
    }
    const reach = (pw) => 420 + pw * 1430; const inv = (d) => (d - 420) / 1430; // força -> distância
    start(); all.forEach((s) => { s.got = 0; }); target.x = zones[0][0]; target.y = zones[0][1];
    const ring = (s) => { const d = Math.hypot(s.x - target.x, s.y - target.y); let v = 0; for (const [r, , k] of RINGS) if (d < r + R * 0.4) v = k; return v; };
    const ice = art.layer(1920, 1080, (g) => {
      g.fillStyle = '#6f4aa0'; g.beginPath(); g.roundRect(24, Y0 - 34, 1872, Y1 - Y0 + 62, 60); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(36, Y0 - 24, 1848, Y1 - Y0 + 42, 52); g.fill();
      const l = g.createLinearGradient(0, Y0, 0, Y1); l.addColorStop(0, '#d9f3ff'); l.addColorStop(1, '#bfe6fb'); g.fillStyle = l; g.beginPath(); g.roundRect(50, Y0 - 10, 1820, Y1 - Y0 + 14, 42); g.fill();
      g.fillStyle = '#f7d9e6'; g.beginPath(); g.roundRect(50, Y0 - 10, 230, Y1 - Y0 + 14, [42, 0, 0, 42]); g.fill(); g.fillStyle = '#e98bb0'; g.fillRect(276, Y0 - 10, 10, Y1 - Y0 + 14);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; for (let i = 0; i < 42; i++) { const x = ctx.rand(320, 1800); const y = ctx.rand(Y0, Y1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ctx.rand(30, 110), y + ctx.rand(-14, 14)); g.stroke(); }
    });
    const house = art.layer(620, 620, (g) => { for (const [r, c] of RINGS) { g.fillStyle = c; g.beginPath(); g.arc(310, 310, r, 0, 7); g.fill(); } });
    const pud = new Map(); const pudim = (c) => art.layer(130, 130, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(65, 65, 58, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(65, 65, 52, 0, 7); g.fill(); g.fillStyle = '#f6c667'; g.beginPath(); g.arc(65, 65, 40, 0, 7); g.fill(); g.fillStyle = '#a4531f'; g.beginPath(); g.arc(65, 62, 31, 0, 7); g.fill(); g.fillStyle = '#c87332'; g.beginPath(); g.ellipse(58, 54, 18, 11, -0.5, 0, 7); g.fill(); g.fillStyle = '#e23e57'; g.beginPath(); g.arc(68, 64, 10, 0, 7); g.fill(); });
    for (const s of all) pud.set(s, pudim(s.p.color));
    return {
      update(dt) {
        t += dt; for (const s of bodies) s.sq = damp(s.sq, 0, 8, dt);
        if (phase === 'mira') {
          let ready = true;
          for (const s of all) {
            const inp = s.p.input;
            if (s.state === 'mira' && t > 0.4 && inp.aPressed) { s.state = 'carga'; sfx('clique'); } else if (s.state === 'carga') {
              s.pw += (s.dir * dt) / 1.5; if (s.pw > 1) { s.pw = 1; s.dir = -1; } else if (s.pw < 0) { s.pw = 0; s.dir = 1; }
              if (!inp.a) { s.state = 'pronto'; s.sq = 1; sfx('certo'); }
            }
            if (s.state !== 'pronto') ready = false;
          }
          if (t > 5.5 || (ready && t > 1)) { phase = 'vai'; t = 0; sfx('vai'); ctx.say('Lá vai!', 700); for (const s of all) { if (s.state === 'carga') s.state = 'pronto'; if (s.state !== 'pronto') continue; const v = Math.sqrt(2 * ACC * reach(s.pw)); const a = Math.atan2(target.y + s.off - s.y, target.x - s.x); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; } }
        } else if (phase === 'vai') {
          let moving = false;
          for (const s of bodies) {
            if (s.dead) continue; const v = Math.hypot(s.vx, s.vy); if (v > 0) { const k = Math.max(0, v - ACC * dt) / v; s.vx *= k; s.vy *= k; s.x += s.vx * dt; s.y += s.vy * dt; if (v > 12) moving = true; if (v > 300 && ctx.rand() < dt * 25) fx.trail(s.x, s.y, '#ffffff'); }
            if (s.y < Y0 + s.r) { s.y = Y0 + s.r; s.vy = Math.abs(s.vy) * 0.7; } else if (s.y > Y1 - s.r) { s.y = Y1 - s.r; s.vy = -Math.abs(s.vy) * 0.7; }
            if (s.x > EDGE) { s.dead = true; s.vx = s.vy = 0; sfx('splash'); fx.burst(EDGE, s.y, { type: 'neve', count: 24 }); fx.float('Passou!', EDGE - 90, s.y - 40, '#ff5a5f'); }
          }
          for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i]; const b = bodies[j]; if (a.dead || b.dead || a.state === 'mira' || b.state === 'mira') continue; const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; const m = a.r + b.r; if (d >= m) continue; const nx = dx / d; const ny = dy / d; const q = (m - d) / 2; a.x -= nx * q; a.y -= ny * q; b.x += nx * q; b.y += ny * q;
            const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel > 0) { const f = rel * 0.95; a.vx -= nx * f; a.vy -= ny * f; b.vx += nx * f; b.vy += ny * f; a.sq = b.sq = Math.min(1, rel / 300); if (rel > 60) { sfx('bate'); fx.burst(a.x + nx * a.r, a.y + ny * a.r, { type: 'estrela', color: '#fff', count: 8 }); } }
          }
          if ((!moving && t > 0.5) || t > 6) {
            phase = 'conta'; t = 0; let best = null; let bd = 1e9; const mul = last ? 2 : 1;
            for (const s of all) { if (s.dead || s.state !== 'pronto') continue; s.got = ring(s); const d = Math.hypot(s.x - target.x, s.y - target.y); if (s.got && d < bd) { bd = d; best = s; } }
            if (best && n > 1) { best.near = true; best.got += 2; }
            for (const s of all) { s.got *= mul; if (s.got) { ctx.addScore(s.p, s.got, s.x, s.y - 50); fx.burst(s.x, s.y, { type: 'confete', count: 10 + s.got * 2, colors: [s.p.color, '#fff', '#ffd84d'] }); ctx.vibrate(s.p, 100); } }
            sfx(best ? 'ponto' : 'erro');
          }
        } else if (t > 2.1) { if (last) ctx.end('rodadas'); else start(); }
      },
      bot(p, inp, dt) { const s = all.find((o) => o.p === p); inp.a = false; if (phase !== 'mira') return; s.wait -= dt; if (s.state === 'mira') { if (s.wait <= 0) inp.a = true; } else if (s.state === 'carga') inp.a = s.pw < s.aim; },
      draw(g) {
        art.background(g, 'gelo', ctx.time); g.drawImage(ice, 0, 0); g.drawImage(house, target.x - 310, target.y - 310);
        const mul = last ? 2 : 1; art.text(g, 5 * mul, target.x, target.y, 60, { color: '#a4531f', stroke: null }); [[94, 3], [172, 2], [257, 1]].forEach(([d, v]) => art.text(g, v * mul, target.x, target.y - d, 46, { color: v === 2 ? '#ff5a6e' : '#ffffff', stroke: null }));
        for (const s of all) {
          if (phase === 'mira') {
            const a = Math.atan2(target.y + s.off - s.y, target.x - s.x); const ca = Math.cos(a); const sa = Math.sin(a); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.setLineDash([10, 22]); g.beginPath(); g.moveTo(s.x + ca * 60, s.y + sa * 60); g.lineTo(target.x, target.y + s.off); g.stroke(); g.setLineDash([]);
            if (s.state !== 'mira') { const L = 70 + s.pw * 400; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 34; g.beginPath(); g.moveTo(s.x + ca * 66, s.y + sa * 66); g.lineTo(s.x + ca * L, s.y + sa * L); g.stroke(); g.strokeStyle = s.p.color; g.lineWidth = 22; g.stroke(); art.text(g, s.state === 'pronto' ? 'Pronto!' : `${Math.round(s.pw * 20) * 5}%`, s.x + ca * (L + 78), s.y + sa * (L + 78), 40, { color: s.p.color }); }
          }
          const an = phase === 'conta' ? (s.got ? 'win' : 'sad') : s.state === 'carga' ? 'push' : phase === 'vai' && t < 0.4 ? 'push' : 'idle';
          art.player(g, s.p, 116, s.sy + (n > 6 ? 34 : 44), { size: n > 6 ? 72 : 104, face: 1, anim: an, t: ctx.time + s.sy, sx: s.state === 'carga' ? 1.08 : 1 });
        }
        for (const s of bodies) {
          if (s.dead) continue; g.save(); art.shadow(g, s.x, s.y + 28, 86); g.translate(s.x, s.y); g.scale(1 + s.sq * 0.16, 1 - s.sq * 0.16);
          if (s.guard) { art.prop(g, 'bolaneve', 0, 0, 86); g.restore(); } else { g.drawImage(pud.get(s), -49, -49, 98, 98); g.restore(); }
        }
        for (const s of all) { art.text(g, s.p.name, 116, n > 6 ? s.sy + 34 : s.sy - 74, n > 6 ? 22 : 30, { color: s.p.color }); if (!s.dead && phase === 'conta') art.nameTag(g, s.p, s.x, s.y - 38); if (phase === 'conta' && s.state === 'pronto') art.text(g, `+${s.got}`, 218, s.sy, 60, { color: s.got ? '#ffd84d' : '#c9c3d6' }); if (phase === 'conta' && s.near) art.prop(g, 'coroa', s.x, s.y - 108, 58); }
        art.text(g, last ? 'Última: vale o dobro!' : `Rodada ${round}`, 620, Y1 - 30, 42, { color: '#6f4aa0', stroke: '#ffffff' });
      },
    };
  },
};
