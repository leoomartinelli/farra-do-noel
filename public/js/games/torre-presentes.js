// Empilhar presentes que balançam no guindaste. O que sobra para fora é cortado; perfeito alarga.
import { damp, sweep } from '../core/kit.js';

const BH = 44; const GROUND = 985; const TOPMIN = 560; const HOOK = 322; const W0 = 164; const PAPER = ['#ff5a6e', '#3fa7ff', '#ffc93c', '#4cd97b', '#c77dff', '#ff9f45'];

export default {
  id: 'torre-presentes', name: 'Torre de Presentes', emoji: '🎁',
  desc: 'Solte o presente bem em cima da pilha!', howto: 'Aperte na hora certa para soltar',
  category: 'habilidade', win: 'score', duration: 40, minPlayers: 1,
  controls: { kind: 'button', a: 'Soltar' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const gap = Math.min(300, 1640 / Math.max(1, n - 1)); const K = Math.min(1, gap / 280); // muita gente: cada pista é desenhada mais estreita
    const all = ctx.players.map((p, i) => ({ p, cx: 960 + (i - (n - 1) / 2) * gap, stack: [{ x: 0, w: W0, c: '#8a5a35' }], junk: [], fall: null, ready: 0, ph: ctx.rand(6), off: 0, w: W0, cam: 0, combo: 0, sq: 0, c: i, stun: 0, happy: 0, wait: ctx.rand(0.5, 1), err: ctx.rand(-14, 14), wob: 0, prev: 0 }));
    let gold = false; let lead = null;
    const topY = (s) => GROUND - s.stack.length * BH; // y do topo da pilha, sem câmera
    const box = {}; const mk = (c) => box[c] || (box[c] = art.layer(W0, BH, (g) => { g.fillStyle = c; g.fillRect(0, 0, W0, BH); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, 0, W0, 10); g.fillStyle = 'rgba(60,20,60,.18)'; g.fillRect(0, BH - 8, W0, 8); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(12 + i * 18, i % 2 ? 17 : 30, 4, 0, 7); g.fill(); } }));
    for (const c of [...PAPER, '#ffd23f', '#8a5a35']) mk(c);
    const shed = art.layer(1920, 1080, (g) => {
      for (const s of all) { const w = Math.min(276, gap - 14); g.fillStyle = 'rgba(255,255,255,.82)'; g.beginPath(); g.roundRect(s.cx - w / 2, 150, w, GROUND - 130, 30); g.fill(); g.strokeStyle = s.p.color; g.lineWidth = 8; g.stroke(); }
      g.fillStyle = '#9a6234'; g.fillRect(0, GROUND, 1920, 100); g.fillStyle = '#d99a5b'; g.fillRect(0, GROUND, 1920, 18);
    });
    const gift = (g, x, y, w, c, h = BH) => { if (w < 2) return; g.drawImage(box[c], 0, 0, w, BH, x - w / 2, y, w, h); g.fillStyle = '#fff'; const r = Math.min(16, w * 0.2); g.fillRect(x - r / 2, y, r, h); };
    function land(s) {
      const f = s.fall; s.fall = null; const top = s.stack[s.stack.length - 1]; let d = f.x - top.x; const over = Math.min(f.w, top.w) - Math.max(0, Math.abs(d) - Math.abs(f.w - top.w) / 2); const yy = topY(s) + s.cam; s.ready = 0.22; const mul = gold ? 2 : 1;
      if (over <= 10) { s.junk.push({ x: f.x, y: yy - BH, w: f.w, c: f.c, vx: Math.sign(d) * 160, vy: -150, a: 0, va: Math.sign(d) * 4 }); s.combo = 0; s.stun = 0.75; s.w = Math.max(s.w, 80); s.stack[s.stack.length - 1].w = Math.max(top.w, 80); sfx('cai'); fx.float('Ops!', s.cx, yy - 60, '#ff5a5f'); ctx.vibrate(s.p, 200); return; }
      if (Math.abs(d) < 13) { s.combo++; s.w = Math.min(W0, top.w + (s.combo > 1 ? 18 : 6)); s.stack.push({ x: top.x, w: s.w, c: f.c }); ctx.addScore(s.p, 2 * mul); s.happy = 0.5; sfx('certo'); fx.float(s.combo > 1 ? `Uau! x${s.combo}` : 'Perfeito!', s.cx, yy - 40, '#ffb400'); fx.burst(s.cx + top.x, yy, { type: 'estrela', color: '#ffd84d', count: 10 + Math.min(12, s.combo * 2) }); ctx.vibrate(s.p, 50); } else {
        s.combo = 0; const l = Math.max(f.x - f.w / 2, top.x - top.w / 2); const r = Math.min(f.x + f.w / 2, top.x + top.w / 2); const w = Math.max(46, r - l); const x = (l + r) / 2; s.stack.push({ x, w, c: f.c }); const cut = f.w - (r - l); if (cut > 4) s.junk.push({ x: d > 0 ? r + cut / 2 : l - cut / 2, y: yy - BH, w: cut, c: f.c, vx: Math.sign(d) * 140, vy: -120, a: 0, va: Math.sign(d) * 5 }); s.w = w; ctx.addScore(s.p, mul); sfx('bate'); fx.burst(s.cx + x, yy, { type: 'fumaca', count: 5 });
      }
      s.wob = 1; s.sq = 1; d = Math.floor((s.stack.length - 1) / 10); if (d > Math.floor((s.stack.length - 2) / 10)) { fx.burst(s.cx, yy - 40, { type: 'confete', count: 24, colors: [s.p.color, '#fff', '#ffd84d'] }); }
    }
    return {
      update(dt) {
        if (!gold && ctx.timeLeft < 10) { gold = true; ctx.say('Presentes de ouro: dobro!'); sfx('sino'); }
        lead = null; let tie = false;
        for (const s of all) {
          s.ready -= dt; s.stun -= dt; s.happy -= dt; s.sq = damp(s.sq, 0, 8, dt); s.wob = damp(s.wob, 0, 3, dt);
          const h = s.stack.length; s.ph += dt * Math.min(3.3, 1.9 + h * 0.055); s.prev = s.off; s.off = Math.sin(s.ph) * 92;
          s.cam = damp(s.cam, Math.max(0, TOPMIN - topY(s)), 7, dt);
          if (!s.fall && s.ready <= 0 && s.stun <= 0 && s.p.input.aPressed) { s.fall = { x: s.off, y: HOOK, v: 300, w: s.w, c: gold ? '#ffd23f' : PAPER[(s.c + h) % 6] }; sfx('clique'); }
          if (s.fall) { s.fall.v += 5200 * dt; s.fall.y += s.fall.v * dt; if (s.fall.y + BH >= topY(s) + s.cam) land(s); }
          for (const j of s.junk) { j.vy += 1800 * dt; j.y += j.vy * dt; j.x += j.vx * dt; j.a += j.va * dt; } sweep(s.junk, (j) => j.y > 1150);
          const v = ctx.score(s.p); if (v > 0) { if (!lead || v > ctx.score(lead.p)) { lead = s; tie = false; } else if (v === ctx.score(lead.p)) tie = true; }
        }
        if (tie) lead = null;
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); inp.a = false; s.wait -= dt; if (s.wait > 0 || s.fall || s.ready > 0 || s.stun > 0) return; const goal = s.stack[s.stack.length - 1].x + s.err; if ((s.prev - goal) * (s.off - goal) <= 0) { inp.a = true; s.wait = ctx.rand(0.25, 0.8); s.err = (ctx.rand(-1, 1) + ctx.rand(-1, 1)) * 21; }
      },
      draw(g) {
        art.background(g, 'oficina', ctx.time); g.drawImage(shed, 0, 0);
        for (const s of all) {
          g.save(); g.translate(s.cx, 0); g.scale(K, 1); g.translate(-s.cx, 0);
          const cam = s.cam; const from = Math.max(0, Math.floor((cam - 20) / BH)); // só o que aparece
          for (let i = from; i < s.stack.length; i++) { const b = s.stack[i]; const y = GROUND - (i + 1) * BH + cam; if (y > GROUND - 6) continue; const k = i / s.stack.length; const x = s.cx + b.x + Math.sin(ctx.time * 9) * s.wob * 5 * k; const last = i === s.stack.length - 1; const q = last ? s.sq * 9 : 0; gift(g, x, y + q, b.w, b.c, Math.min(BH - q, GROUND - y)); if (i && i % 10 === 0) { g.fillStyle = 'rgba(59,29,74,.8)'; g.fillRect(s.cx - 126, y - 2, 252, 4); art.text(g, i, s.cx - 104, y - 20, 32, { color: '#fff' }); } }
          for (const j of s.junk) { g.save(); g.translate(s.cx + j.x, j.y + BH / 2); g.rotate(j.a); gift(g, 0, -BH / 2, j.w, j.c); g.restore(); }
          const x = s.cx + s.off; g.strokeStyle = '#6b4a7a'; g.lineWidth = 6; g.beginPath(); g.moveTo(s.cx - 100, 168); g.lineTo(s.cx + 100, 168); g.moveTo(x, 168); g.lineTo(x, 200); g.stroke();
          art.player(g, s.p, x, HOOK - 14, { size: 112, face: Math.cos(s.ph) < 0 ? -1 : 1, anim: s.stun > 0 ? 'sad' : s.happy > 0 ? 'win' : 'idle', t: ctx.time + s.cx, shadow: false, sx: 1 / K });
          g.fillStyle = '#6b4a7a'; g.beginPath(); g.roundRect(x - 52, HOOK - 16, 104, 14, 7); g.fill();
          if (!s.fall && s.ready <= 0 && s.stun <= 0) { const b = s.stack[s.stack.length - 1]; gift(g, x, HOOK, s.w, gold ? '#ffd23f' : PAPER[(s.c + s.stack.length) % 6]); g.fillStyle = 'rgba(107,74,122,.13)'; g.fillRect(s.cx + b.x - b.w / 2, HOOK + BH + 14, b.w, Math.max(0, topY(s) + cam - HOOK - BH - 14)); } // faixa-guia
          if (s.fall) gift(g, s.cx + s.fall.x, s.fall.y, s.fall.w, s.fall.c);
          g.restore();
          art.text(g, s.p.name, s.cx, GROUND + 34, n > 6 ? 27 : 34, { color: s.p.color }); art.text(g, ctx.score(s.p), s.cx, GROUND + 74, 44, { color: '#fff' }); if (s === lead) art.prop(g, 'coroa', s.cx + 84, GROUND + 68, 54);
        }
      },
    };
  },
};
