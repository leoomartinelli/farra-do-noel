// Cronômetro cego: o relógio some e cada um aperta quando acha que chegou a hora pedida.
import { clamp, damp } from '../core/kit.js';

const ROUNDS = 3; const SHOW = 2.4;

export default {
  id: 'dez-segundos', name: 'Relógio Dorminhoco', emoji: '⏰',
  desc: 'O relógio some! Aperte no segundo pedido.', howto: 'Conte de cabeça e aperte uma vez',
  category: 'reflexo', win: 'score', duration: 52, minPlayers: 1,
  controls: { kind: 'button', a: 'Agora!' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const gap = Math.min(290, 1580 / Math.max(1, n - 1)); const goals = ctx.shuffle([5, 6, 7, 8, 9]).slice(0, ROUNDS).sort((a, b) => a - b);
    const all = ctx.players.map((p, i) => ({ p, i, x: 960 + (i - (n - 1) / 2) * gap, at: -1, label: '', pts: 0, best: false, sq: 0, plan: 0, feel: ctx.rand(0.88, 1.12), pos: 0, wob: ctx.rand(6), tapped: 0 }));
    let round = 0; let phase = 'pede'; let t = 0; let goal = 7; let closed = 0; let landed = 0; let tick = 0;
    function start() { round++; goal = goals[round - 1]; phase = 'pede'; t = 0; closed = 0; tick = 0; for (const s of all) { s.at = -1; s.label = ''; s.pts = 0; s.best = false; s.pos = 0; s.tapped = 0; s.plan = Math.max(SHOW + 0.3, goal * (1 + (s.feel - 1) * 0.6) + (ctx.rand(-1, 1) + ctx.rand(-1, 1)) * 0.65); } if (round === ROUNDS) ctx.say('Última: vale o dobro!'); }
    start(); const mul = () => (round === ROUNDS ? 2 : 1);
    const R = 235; const CY = 480;
    const clock = art.layer(620, 620, (g) => {
      g.translate(310, 330); g.fillStyle = '#c98b2b'; g.beginPath(); g.arc(-130, -235, 62, 0, 7); g.arc(130, -235, 62, 0, 7); g.fill(); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(-138, -243, 48, 0, 7); g.arc(122, -243, 48, 0, 7); g.fill();
      g.fillStyle = '#a52a3f'; g.beginPath(); g.arc(0, 0, R + 24, 0, 7); g.fill(); g.fillStyle = '#e23e57'; g.beginPath(); g.arc(0, -4, R + 16, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(0, 0, R - 8, 0, 7); g.fill();
      for (let i = 0; i < 50; i++) { const a = (i / 50) * 6.2832 - 1.5708; const big = i % 5 === 0; g.strokeStyle = big ? '#7a4a55' : '#d9c3b5'; g.lineWidth = big ? 9 : 4; g.beginPath(); g.moveTo(Math.cos(a) * (R - 22), Math.sin(a) * (R - 22)); g.lineTo(Math.cos(a) * (R - (big ? 48 : 36)), Math.sin(a) * (R - (big ? 48 : 36))); g.stroke(); }
    });
    const cap = art.layer(560, 560, (g) => { g.translate(280, 280); g.fillStyle = '#3a4a94'; g.beginPath(); g.arc(0, 0, R - 6, 0, 7); g.fill(); g.fillStyle = '#4c60b8'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(ctx.rand(-150, 150), ctx.rand(-150, 150), ctx.rand(4, 12), 0, 7); g.fill(); } g.strokeStyle = '#26203a'; g.lineWidth = 11; g.lineCap = 'round'; for (const x of [-76, 76]) { g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, -20, 34, 0.35, 2.8); g.stroke(); } g.beginPath(); g.arc(0, 72, 20, 0, 7); g.fillStyle = '#fff'; g.fill(); });
    const XL = 420; const XR = 1660; const MAXT = 11.5; const px = (v) => XL + (XR - XL) * (v / MAXT);
    const rowY = (i) => 640 + (i - (n - 1) / 2) * Math.min(126, 760 / n);
    return {
      update(dt) {
        t += dt; for (const s of all) { s.sq = damp(s.sq, 0, 7, dt); s.tapped -= dt; }
        if (phase === 'pede') { if (t > 2) { phase = 'conta'; t = 0; sfx('vai'); } } else if (phase === 'conta') {
          if (t < SHOW && Math.floor(t) !== tick) { tick = Math.floor(t); sfx('tick'); } if (t > SHOW) closed = damp(closed, 1, 9, dt); let left = 0;
          for (const s of all) { if (s.at < 0 && t > SHOW && s.p.input.aPressed) { s.at = t; s.sq = 1; s.tapped = 0.5; sfx('clique'); ctx.vibrate(s.p, 50); fx.burst(s.x, 900, { type: 'estrela', color: s.p.color, count: 8 }); } if (s.at < 0) left++; }
          if (!left || t > goal + 2.5) {
            phase = 'mostra'; t = 0; landed = 0; let bd = 99; for (const s of all) if (s.at >= 0) { const e = Math.abs(s.at - goal); s.label = `${s.at.toFixed(2).replace('.', ',')}s`; s.pts = Math.round(clamp(100 - e * 42, 0, 100)); bd = Math.min(bd, e); } else s.label = 'Não apertou';
            for (const s of all) if (s.at >= 0 && Math.abs(s.at - goal) === bd && (n > 1 || bd < 0.25)) { s.best = true; s.pts += 20; } for (const s of all) s.pts *= mul(); sfx('tambor');
          }
        } else {
          const k = Math.min(1, t / 1.5); for (const s of all) s.pos = Math.min(Math.max(0, s.at), k * MAXT * 1.02);
          for (const s of all) if (s.at >= 0 && !(landed & (1 << s.i)) && s.pos >= s.at) { landed |= 1 << s.i; s.sq = 1; sfx('passo'); }
          if (t >= 1.6 && !(landed & 64)) { landed |= 64; sfx('vence'); for (const s of all) { if (s.pts) ctx.addScore(s.p, s.pts); if (s.best) { fx.burst(px(s.at), rowY(s.i) - 30, { type: 'confete', count: 36, colors: [s.p.color, '#fff', '#ffd84d'] }); ctx.vibrate(s.p, 200); } } }
          if (t > 4.1) { if (round >= ROUNDS) ctx.end('rodadas'); else start(); }
        }
      },
      bot(p, inp) { const s = all.find((o) => o.p === p); inp.a = phase === 'conta' && s.at < 0 && t >= s.plan; },
      draw(g) {
        art.background(g, 'sala', ctx.time); const mostra = phase === 'mostra';
        if (!mostra) {
          const bob = phase === 'conta' && t > SHOW ? Math.sin(ctx.time * 1.3) * 7 : 0; g.drawImage(clock, 650, CY - 330 + bob);
          if (phase === 'conta' && t < SHOW + 0.6) { const a = (t / 10) * 6.2832 - 1.5708; g.lineCap = 'round'; g.strokeStyle = '#e23e57'; g.lineWidth = 13; g.beginPath(); g.moveTo(960, CY); g.lineTo(960 + Math.cos(a) * 168, CY + Math.sin(a) * 168); g.stroke(); if (t < SHOW) art.text(g, Math.floor(t), 960, CY + 88, 100, { color: '#e23e57', stroke: '#ffffff' }); }
          if (phase === 'pede') { art.text(g, `${goal} s`, 960, CY + 6, 150, { color: '#e23e57', stroke: '#ffffff' }); }
          if (closed > 0.02) { g.globalAlpha = closed; const z = 560 * (0.7 + closed * 0.3); g.drawImage(cap, 960 - z / 2, CY - z / 2 + bob, z, z); g.globalAlpha = 1; for (let i = 0; i < 3; i++) { const k = (ctx.time * 0.45 + i / 3) % 1; art.text(g, 'z', 1130 + k * 90, CY - 150 - k * 120 + bob, 64, { color: '#ffffff', alpha: Math.sin(k * Math.PI) }); } }
          art.panel(g, 1310, 330, 500, 230, 34, 'rgba(255,255,255,.94)'); art.text(g, `Rodada ${round} de ${ROUNDS}`, 1560, 378, 36, { color: '#8a5a75', stroke: null }); art.text(g, `Aperte em ${goal} s`, 1560, 452, 58, { color: '#e23e57', stroke: null }); art.text(g, mul() > 1 ? 'Vale o dobro!' : 'Conte de cabeça!', 1560, 518, 36, { color: '#8a5a75', stroke: null });
          for (const s of all) { const ok = s.at >= 0; art.shadow(g, s.x, 990, 110); art.player(g, s.p, s.x, 990, { size: 142, anim: ok ? 'win' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.15, sy: 1 - s.sq * 0.18 }); art.text(g, s.p.name, s.x, 1034, 38, { color: s.p.color }); if (ok) art.text(g, 'Apertou!', s.x, 822, 38, { color: '#27b36a', stroke: '#ffffff' }); }
          return;
        }
        const h = Math.min(126, 760 / n); const top = rowY(0) - h / 2 - 20; art.panel(g, 90, top - 66, 1740, h * n + 106, 44, 'rgba(255,255,255,.95)');
        for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fdf2f5' : '#eef5ff'; g.beginPath(); g.roundRect(112, rowY(i) - h / 2 + 4, 1696, h - 8, 24); g.fill(); }
        g.fillStyle = 'rgba(76,217,123,.28)'; g.fillRect(px(goal - 0.5), top + 16, px(goal + 0.5) - px(goal - 0.5), h * n + 8); g.fillStyle = '#27b36a'; g.fillRect(px(goal) - 4, top + 8, 8, h * n + 24); art.text(g, `${goal} s`, px(goal), top - 22, 56, { color: '#27b36a', stroke: '#ffffff' });
        for (const s of all) {
          const y = rowY(s.i); const x = px(s.pos); art.text(g, s.p.name, 136, y, 38, { color: s.p.color, align: 'left' }); g.strokeStyle = s.p.color; g.globalAlpha = 0.5; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(XL, y + 34); g.lineTo(x, y + 34); g.stroke(); g.globalAlpha = 1;
          const arrived = t > 0.1 && s.pos >= s.at; art.player(g, s.p, x, y + 44, { size: 98, anim: !arrived ? 'run' : t < 1.6 ? 'idle' : s.best ? 'win' : s.pts < 40 ? 'sad' : 'idle', t: ctx.time, sx: 1 + s.sq * 0.15, sy: 1 - s.sq * 0.15 });
          if (arrived) { const right = x < 1270; art.text(g, s.label, x + (right ? 64 : -64), y - 2, 42, { color: '#4a3558', stroke: '#ffffff', align: right ? 'left' : 'right' }); } if (t > 1.6) { art.text(g, `+${s.pts}`, 1784, y, 56, { color: s.pts ? '#ff9b1a' : '#a49aae', stroke: '#ffffff', align: 'right' }); if (s.best) art.prop(g, 'coroa', x, y - 66, 54); }
        }
      },
    };
  },
};
