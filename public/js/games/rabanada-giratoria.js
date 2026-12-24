// Rabanada Giratória: todos em cima de um rolo gigante visto de lado. Ande contra o giro e pule os canudos de canela.
import { damp, clamp, sweep } from '../core/kit.js';

const RR = 1000; const CX = 960; const CY = 1480; const EDGE = 0.8; const RUN = 410; const G = 3600; const V = 1180; const HALF = 31;

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'rabanada-giratoria',
  name: 'Rabanada Giratória',
  emoji: '🥖',
  desc: 'Ande contra o giro, pule a canela e não caia na calda!',
  howto: 'Setas ◀ ▶ andam, A pula',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 48,
  minPlayers: 1,
  controls: { kind: 'lr', a: 'Pular' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const all = ctx.players.map((p, i) => ({ p, a: (i - (n - 1) / 2) * 0.17, v: 0, h: 0, vh: 0, buf: 0, coy: 0, face: 1, sq: 0, fall: 0, fx: 0, fy: 0, fvx: 0, slot: (i - (n - 1) / 2) * 0.1, home: (i - (n - 1) / 2) * 0.12, react: 0, dirSeen: 1, tap: 0, seen: null, will: 0.25, cut: false, bump: 0 }));
    const order = all.slice(); const sticks = []; let rot = 0; let dir = Math.random() < 0.5 ? -1 : 1; let w = 0; let flip = ctx.rand(7, 9); let warn = 0; let gap = 700;
    for (const s of all) s.dirSeen = dir;
    const roll = art.layer(1010, 1010, (g) => { // meia resolução; gira inteira
      g.translate(505, 505); g.scale(0.5, 0.5); const l = g.createRadialGradient(0, 0, 500, 0, 0, RR); l.addColorStop(0, '#fbe3ae'); l.addColorStop(0.86, '#f3c878'); l.addColorStop(0.93, '#d8923f'); l.addColorStop(1, '#b56a27'); g.fillStyle = l; g.beginPath(); g.arc(0, 0, RR, 0, 7); g.fill();
      g.strokeStyle = '#a65f28'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); for (let a = 0; a < 6.283 * 6; a += 0.05) { const r = 120 + a * 20.5; if (a) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(r, 0); } g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 150; i++) { const a = i * 2.399; const r = 830 + (i * 53) % 150; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(i); g.fillRect(-7, -7, 14, 14); g.restore(); }
      g.fillStyle = 'rgba(140,70,25,.35)'; for (let i = 0; i < 60; i++) { const a = i * 1.7; const r = 640 + (i * 71) % 330; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 8 + i % 9, 0, 7); g.fill(); }
    });
    const stick = inked(art, 90, 110, (g) => { for (const [x, r] of [[28, -0.1], [62, 0.1], [45, 0]]) { g.save(); g.translate(x, 60); g.rotate(r); const l = g.createLinearGradient(-15, 0, 15, 0); l.addColorStop(0, '#7a3b17'); l.addColorStop(0.5, '#b9652c'); l.addColorStop(1, '#6b3212'); g.fillStyle = l; g.beginPath(); g.roundRect(-14, -48, 28, 100, 10); g.fill(); g.fillStyle = '#4a210c'; g.beginPath(); g.arc(0, -42, 7, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#e8453c'; g.beginPath(); g.roundRect(6, 58, 78, 16, 7); g.fill(); });
    const syrup = art.layer(2100, 210, (g) => { const l = g.createLinearGradient(0, 0, 0, 210); l.addColorStop(0, '#f0a63a'); l.addColorStop(1, '#a85a14'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 210); g.lineTo(0, 30); for (let x = 0; x < 2100; x += 150) { g.quadraticCurveTo(x + 37, 6, x + 75, 28); g.quadraticCurveTo(x + 112, 50, x + 150, 28); } g.lineTo(2100, 210); g.fill(); g.strokeStyle = 'rgba(255,240,190,.7)'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 30); for (let x = 0; x < 2100; x += 150) { g.quadraticCurveTo(x + 37, 6, x + 75, 28); g.quadraticCurveTo(x + 112, 50, x + 150, 28); } g.stroke(); });
    return {
      update(dt) {
        const T = ctx.time; const top = 135 + T * 9 + Math.max(0, T - 14) * 11; flip -= dt;
        if (warn > 0) { warn -= dt; if (warn <= 0) { dir = -dir; sfx('whoosh'); flip = ctx.rand(6, 9); } } else if (flip <= 0) { warn = 1.4; sfx('sino'); }
        w = damp(w, dir * top * (warn > 0 ? 0.55 : 1), 2.4, dt); const dr = (w / RR) * dt; rot += dr;
        gap -= Math.abs(w) * dt; if (gap <= 0 && warn <= 0) { sticks.push({ a: -dir * 1.12 }); gap = ctx.rand(500, 740) - T * 2; }
        for (const o of sticks) o.a += dr; sweep(sticks, (o) => Math.abs(o.a) > 1.2);
        for (const s of all) {
          if (ctx.isOut(s.p)) { if (s.fall < 0) continue; s.fall += dt; s.fvy += 2600 * dt; s.fx += s.fvx * dt; s.fy += s.fvy * dt; if (s.fy > 985) { s.fall = -1; sfx('splash'); fx.burst(s.fx, 965, { colors: ['#f0a63a', '#ffd98a', '#c9741f'], count: 26, speed: 420 }); } continue; }
          const i = s.p.input; s.sq = Math.max(0, s.sq - dt); s.bump -= dt; const on = s.h <= 0; if (Math.abs(i.x) > 0.15) s.face = i.x < 0 ? -1 : 1;
          s.v = damp(s.v, i.x * RUN + w * (on ? 1 : 0.62), on ? 14 : 7, dt); s.a += (s.v / RR) * dt;
          s.buf = i.aPressed ? 0.12 : s.buf - dt; s.coy = on ? 0.08 : s.coy - dt;
          if (s.buf > 0 && s.coy > 0) { s.vh = V; s.h = 1; s.buf = s.coy = 0; s.cut = true; sfx('pulo'); }
          if (s.h > 0) { if (s.cut && !i.a && s.vh < V * 0.72) { s.vh *= 0.65; s.cut = false; } s.vh -= G * dt; s.h += s.vh * dt; if (s.h <= 0) { s.h = 0; s.vh = 0; s.sq = 0.13; } }
          for (const o of sticks) { const d = (s.a - o.a) * RR; if (Math.abs(d) < HALF + 24 && s.h < 74) { const side = d < 0 ? -1 : 1; s.a = o.a + side * (HALF + 24) / RR; if (Math.sign(w) === side || s.v * side < 0) { s.v = w; if (s.bump <= 0) { sfx('bate'); fx.burst(CX + Math.sin(o.a) * RR, CY - Math.cos(o.a) * RR - 40, { color: '#c9743a', count: 6 }); } s.bump = 0.25; } } }
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { // esbarrão ao longo do rolo
          const a = all[i]; const b = all[j]; if (!ctx.active(a.p) || !ctx.active(b.p) || Math.abs(a.h - b.h) > 70) continue; const d = (b.a - a.a) * RR; const m = 82; if (Math.abs(d) >= m) continue;
          const side = d < 0 ? -1 : 1; const q = (m - Math.abs(d)) / 2 / RR; a.a -= side * q; b.a += side * q; const rel = (a.v - b.v) * side; if (rel > 0) { a.v -= side * rel * 0.75; b.v += side * rel * 0.75; if (rel > 250) sfx('bate'); }
        }
        for (const s of all) if (ctx.active(s.p) && Math.abs(s.a) > EDGE) { const r = RR + s.h; s.fx = CX + Math.sin(s.a) * r; s.fy = CY - Math.cos(s.a) * r; s.fvx = Math.sign(s.a) * 260; s.fvy = -650; s.fall = 0.001; ctx.eliminate(s.p); fx.float('Tchibum!', s.fx, s.fy - 130, s.p.color); }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.tap -= dt; inp.a = s.tap > 0; inp.y = 0;
        if (s.dirSeen !== dir) { s.react += dt; if (s.react > s.will * 1.6) { s.dirSeen = dir; s.react = 0; s.will = ctx.rand(0.12, 0.42); s.home = s.slot + ctx.rand(-0.12, 0.12); } }
        const goal = s.home - s.dirSeen * 0.16; const d = goal - s.a; const drift = Math.abs(w) / RUN;
        inp.x = Math.abs(d) < 0.035 ? (Math.abs(w) > 150 && Math.random() < drift ? -s.dirSeen : inp.x * 0.9) : Math.sign(d); inp.x = clamp(Math.round(inp.x), -1, 1);
        for (const o of sticks) { const q = (s.a - o.a) * Math.sign(w || 1) * RR; if (q > 0 && q < 170 + Math.abs(w) * 0.12 && s.seen !== o) { s.seen = o; s.lag = ctx.rand(0, 0.16) + (Math.random() < 0.12 ? 0.35 : 0); } if (s.seen === o && q > -30 && q < 260) { s.lag -= dt; if (s.lag <= 0 && s.h <= 0 && s.tap < -0.1) s.tap = 0.26; if (s.h > 0 && q < 150) inp.x = -Math.sign(w); } }
      },
      draw(g) {
        art.background(g, 'cozinha', ctx.time);
        g.fillStyle = 'rgba(60,25,15,.25)'; g.beginPath(); g.arc(CX, CY, RR + 16, 0, 7); g.fill();
        g.save(); g.translate(CX, CY); g.rotate(rot); g.drawImage(roll, -RR - 10, -RR - 10, RR * 2 + 20, RR * 2 + 20); g.restore();
        for (const o of sticks) { g.save(); g.translate(CX, CY); g.rotate(o.a); g.drawImage(stick, -45, -RR - 88, 90, 110); g.restore(); }
        // limites: bandeirinhas
        for (const d of [-1, 1]) { const x = CX + Math.sin(EDGE + 0.03) * RR * d; const y = CY - Math.cos(EDGE + 0.03) * RR; g.fillStyle = 'rgba(232,69,60,.9)'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); }
        if (warn > 0 || ctx.time < 2.5) { const k = warn > 0 ? -dir : dir; const p = 1 + Math.sin(ctx.time * 12) * 0.06; g.save(); g.translate(CX, 730); g.scale(k * p, p); g.fillStyle = '#ffffff'; g.strokeStyle = '#c0392b'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-120, -32); g.lineTo(30, -32); g.lineTo(30, -80); g.lineTo(130, 0); g.lineTo(30, 80); g.lineTo(30, 32); g.lineTo(-120, 32); g.closePath(); g.stroke(); g.fill(); g.restore(); if (warn > 0) art.text(g, 'VAI VIRAR!', CX, 850, 60); }
        for (const s of order) {
          if (s.fall < 0) continue; if (s.fall > 0) { art.player(g, s.p, s.fx, s.fy, { size: 116, anim: 'fall', t: ctx.time, angle: s.fall * 7, shadow: false }); continue; }
          const r = RR + s.h - 3; art.player(g, s.p, CX + Math.sin(s.a) * r, CY - Math.cos(s.a) * r, { size: 116, face: s.face, anim: s.h > 0 ? (s.vh > 0 ? 'jump' : 'fall') : s.bump > 0 ? 'hit' : Math.abs(s.v - w) > 80 || Math.abs(w) > 80 ? 'run' : 'idle', t: ctx.time, angle: s.a * 0.75, sx: 1 + s.sq, sy: 1 - s.sq, shadow: false });
        }
        g.drawImage(syrup, -((ctx.time * 40) % 150), 930);
        for (const s of order) if (s.fall === 0) { const r = RR + s.h + 122 + (all.indexOf(s) % 2) * 50; art.nameTag(g, s.p, CX + Math.sin(s.a) * r, Math.max(168, CY - Math.cos(s.a) * r - 6)); }
      },
    };
  },
};
