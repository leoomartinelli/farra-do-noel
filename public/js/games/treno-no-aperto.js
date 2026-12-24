// Aperta-aperta com fôlego: mantenha a rena na faixa dourada, descanse na descida, não exagere.
import { clamp, damp } from '../core/kit.js';
import { criaRena } from './apoio/corridas.js';

const LEN = 5600; const Z0 = 0.52; const Z1 = 0.84;

export default {
  id: 'treno-no-aperto', name: 'Trenó no Aperto', emoji: '🛷',
  desc: 'Aperte rápido, mas não canse a rena!', howto: 'Aperte sem parar. Barra cheia cansa!',
  category: 'corrida', win: 'race', duration: 40, minPlayers: 1,
  controls: { kind: 'button', a: 'Puxar!' },
  create(ctx) {
    const { art, fx, sfx, W } = ctx; const n = ctx.players.length;
    const LH = Math.min(178, 858 / n); const top = 180 + (870 - LH * n) / 2;
    const zones = []; let zx = 1000; let last = ''; // trechos sorteados
    while (zx < LEN - 700) { const k = last === 'fofa' ? 'gelo' : last === 'gelo' ? 'fofa' : ctx.pick(['fofa', 'gelo']); last = k; const w = ctx.rand(420, 640); zones.push({ x: zx, w, k }); zx += w + ctx.rand(250, 520); }
    const at = (x) => { for (const z of zones) if (x > z.x && x < z.x + z.w) return z.k; return ''; };
    const list = ctx.players.map((p, i) => ({ p, i, x: 0, y: top + (i + 1) * LH - 24, v: 0, heat: 0, tired: 0, gold: false, sx: 420, tap: 0, rate: ctx.rand(5.2, 7), bt: 0, on: false, aim: ctx.rand(0.68, 0.95), slack: false, pull: 0, rena: criaRena(art, p.color) }));
    const by = new Map(list.map((s) => [s.p, s])); let cam = 0;
    const trees = art.layer(2200, 1080, (g) => { for (let r = 0; r < 11; r++) for (const o of [0, 2200]) art.prop(g, r % 3 === 1 ? 'casa' : 'pinheiro', r * 200 + 40 + (r ? 0 : o), 205 + (r % 2) * 20, 150); });
    const START = 420;
    return {
      update(dt) {
        let lead = 0; for (const s of list) lead = Math.max(lead, s.x);
        for (const s of list) {
          s.pull = damp(s.pull, 0, 12, dt);
          if (ctx.isDone(s.p)) { s.v = damp(s.v, 0, 2, dt); s.x += s.v * dt; continue; }
          const z = at(s.x); s.tired -= dt;
          if (s.p.input.aPressed && s.tired <= 0) {
            s.v += (s.gold ? 74 : 56); s.heat += z === 'fofa' ? 0.118 : 0.088; s.pull = 1; s.tap++; if (s.tap % 3 === 0) sfx('passo'); fx.burst(s.sx + 60, s.y, { type: 'neve', color: '#fff', count: 2, speed: 130 });
            if (s.heat >= 1) { s.heat = 1; s.tired = 1.5; sfx('erro'); ctx.vibrate(s.p, 200); fx.float('Cansou!', s.sx + 60, s.y - 110, '#ff5a5a'); }
          }
          s.heat = Math.max(0, s.heat - (s.tired > 0 ? 0.62 : z === 'gelo' ? 0.52 : 0.37) * dt);
          const gold = s.tired <= 0 && s.heat > Z0 && s.heat < Z1; if (gold && !s.gold) sfx('certo'); s.gold = gold;
          s.v = damp(s.v, z === 'gelo' ? 130 : 0, s.tired > 0 ? 2.4 : z === 'gelo' ? 0.75 : z === 'fofa' ? 1.5 : 1.15, dt); s.x += s.v * dt;
          if (gold && Math.random() < dt * 14) fx.trail(s.sx - 60, s.y - 20, '#ffd84d');
          ctx.setProgress(s.p, s.x);
          if (s.x >= LEN) { ctx.finish(s.p); fx.burst(s.sx, s.y - 60, { type: 'confete', colors: art.COLORS, count: 44 }); }
        }
        cam = damp(cam, Math.max(0, lead - 640), 4, dt); if (lead - cam > 1100) cam = lead - 1100;
        for (const s of list) s.sx = Math.max(START, START + s.x - cam);
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.bt -= dt; if (s.heat > s.aim) s.slack = true; else if (s.heat < s.aim - 0.26) { if (s.slack) s.aim = Math.random() < 0.15 ? 1.1 : ctx.rand(0.66, 0.93); s.slack = false; }
        if (s.bt <= 0) { s.on = !s.on; s.bt = (s.on ? 0.06 : 1 / s.rate - 0.06) * ctx.rand(0.8, 1.35) * (s.slack && !s.on ? 2.6 : 1); }
        inp.a = s.on && s.tired <= 0;
      },
      draw(g) {
        art.background(g, 'vila', ctx.time); const hy = Math.round(top - 272); g.fillStyle = '#dbe8f6'; g.fillRect(0, top - 16, W, 1100 - top); const hx = -Math.round((cam * 0.3) % 2200); g.drawImage(trees, hx, hy); if (hx < -280) g.drawImage(trees, hx + 2200, hy);
        for (const s of list) {
          const y1 = s.y + 24; const y0 = y1 - LH; const off = s.sx - START > 0.5 ? cam : s.x; const X = (wx) => wx - off + START;
          g.fillStyle = s.i % 2 ? '#d7e7f6' : '#e9f4ff'; g.fillRect(0, y0, W, LH);
          for (const z of zones) {
            const a = Math.max(0, X(z.x)); const b = Math.min(W, X(z.x + z.w)); if (b <= a) continue;
            g.fillStyle = z.k === 'gelo' ? '#8fdcf5' : '#fff'; g.fillRect(a, y0, b - a, LH);
            if (z.k === 'gelo') { g.fillStyle = '#c8f2ff'; for (let q = z.x + 40; q < z.x + z.w - 60; q += 110) { const x = X(q); if (x > 0 && x < W) { g.beginPath(); g.moveTo(x, y0 + 26); g.lineTo(x + 34, y0 + LH / 2); g.lineTo(x, y0 + LH - 30); g.lineTo(x + 20, y0 + LH - 30); g.lineTo(x + 54, y0 + LH / 2); g.lineTo(x + 20, y0 + 26); g.fill(); } } } else { g.fillStyle = '#c9d9ea'; for (let q = z.x + 34; q < z.x + z.w - 20; q += 68) { const x = X(q); if (x > 0 && x < W) { g.beginPath(); g.arc(x, y1 - 14 - ((q / 68 | 0) % 3) * 36, 17, Math.PI, 0); g.fill(); } } }
          }
          g.fillStyle = '#9fc0df'; g.fillRect(0, y1 - 8, W, 8);
          for (let k = 0; k < 8; k++) { const x = ((k * 290 - off) % 2320 + 2320) % 2320 - 100; g.fillStyle = k % 2 ? '#e23e57' : '#2f9e6e'; g.fillRect(x, y1 - 26, 9, 20); }
          const f = X(LEN) + 130; if (f < W + 40) for (let k = 0; k < LH / 18; k++) { g.fillStyle = k % 2 ? '#fff' : '#e23e57'; g.fillRect(f, y0 + k * 18, 34, 18); }
        }
        for (const s of list) {
          const done = ctx.isDone(s.p); const k = Math.min(1, LH / 160); const y = s.y; const x = s.sx; const rx = x + 128 * k + s.pull * 8;
          g.strokeStyle = '#7a3f1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 40 * k, y - 32 * k); g.quadraticCurveTo(x + 80 * k, y - (30 - (1 - s.pull) * 8) * k, rx - 20, y - 48 * k); g.stroke();
          art.shadow(g, x, y + 2, 130 * k); art.player(g, s.p, x - 8 * k, y - 18 * k, { size: 98 * k, face: 1, anim: done ? 'win' : s.tired > 0 ? 'sad' : s.pull > 0.3 ? 'push' : 'idle', t: ctx.time + s.i, shadow: false, angle: s.gold ? -0.08 : 0 });
          g.fillStyle = s.p.color; g.beginPath(); g.moveTo(x - 62 * k, y - 48 * k); g.quadraticCurveTo(x - 50 * k, y - 10 * k, x - 30 * k, y - 12 * k); g.lineTo(x + 42 * k, y - 12 * k); g.quadraticCurveTo(x + 62 * k, y - 18 * k, x + 56 * k, y - 46 * k); g.quadraticCurveTo(x + 30 * k, y - 26 * k, x - 10 * k, y - 30 * k); g.closePath(); g.fill(); g.strokeStyle = '#3b1d4a'; g.lineWidth = 5; g.stroke();
          g.strokeStyle = '#ffd84d'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 58 * k, y - 2); g.lineTo(x + 58 * k, y - 2); g.quadraticCurveTo(x + 78 * k, y - 6, x + 74 * k, y - 24 * k); g.stroke();
          s.rena(g, rx, y, 88 * k, s.v > 30 ? ctx.time * clamp(s.v / 260, 0.4, 1.5) : ctx.time, { run: s.v > 30 ? 1 : 0, angle: s.tired > 0 ? 0.08 : 0 });
          if (s.tired > 0) for (let q = 0; q < 2; q++) { const a = ctx.time * 3 + q * 3.1; g.fillStyle = '#8fd3ff'; g.beginPath(); g.arc(rx + 60 * k + Math.cos(a) * 26, y - 118 * k + Math.sin(a) * 9, 7, 0, 7); g.fill(); }
          // fôlego
          if (!done) { const bw = 190; const bx = x - 120 - bw < 236 ? rx + 110 * k : x - 100 * k - bw; const byy = y - LH * 0.42; g.fillStyle = '#3b2a4a'; g.beginPath(); g.roundRect(bx - 5, byy - 5, bw + 10, 36, 18); g.fill(); g.fillStyle = '#ffd84d'; g.fillRect(bx + bw * Z0, byy, bw * (Z1 - Z0), 26); g.fillStyle = s.tired > 0 ? '#ff5a5f' : s.gold ? '#ff9f1c' : s.heat >= Z1 ? '#ff5a5f' : '#5fc9ff'; g.beginPath(); g.roundRect(bx, byy + 4, Math.max(14, bw * s.heat), 18, 9); g.fill(); }
          g.fillStyle = s.p.color; g.beginPath(); g.roundRect(-20, s.y + 24 - LH + 10, 232, LH - 24, 22); g.fill(); art.text(g, s.p.name, 104, s.y + 24 - LH / 2 - 12, 34); g.fillStyle = 'rgba(40,20,60,.35)'; g.beginPath(); g.roundRect(20, s.y - 14, 170, 12, 6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, s.y - 14, 12 + 158 * clamp(s.x / LEN, 0, 1), 12, 6); g.fill();
        }
      },
    };
  },
};
