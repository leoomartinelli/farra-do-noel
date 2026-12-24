// Arriscar ou parar: a bola de todos estoura no mesmo tamanho secreto, sorteado a cada rodada.
import { damp } from '../core/kit.js';

const ROUNDS = 5; const MAXR = 12; const BASE = 985; const value = (t) => 3 * t ** 1.45; // pontos crescem cada vez mais rápido

export default {
  id: 'bolha-de-neve', name: 'Estoura Bolha de Neve', emoji: '❄️',
  desc: 'Encha a bola e solte antes que ela estoure!', howto: 'Segure para encher, solte para guardar',
  category: 'reflexo', win: 'score', duration: 52, minPlayers: 1,
  controls: { kind: 'button', a: 'Encher' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const gap = Math.min(330, 1590 / Math.max(1, n - 1));
    const all = ctx.players.map((p, i) => ({ p, x: 960 + (i - (n - 1) / 2) * gap, t: 0, v: 0, r: 0, st: 'espera', sq: 0, warn: 0, plan: 0, wait: 0, nerve: ctx.rand(0.75, 1.15), best: false, shown: 0, wob: ctx.rand(6), won: 0, popT: 0 }));
    let round = 0; let last = false; let phase = 'prepara'; let t = 0; let limit = 0;
    function start() { round++; last = round >= ROUNDS || ctx.timeLeft < MAXR * 2; phase = 'prepara'; t = 0; limit = ctx.rand() < 0.2 ? ctx.rand(1.5, 2.4) : ctx.rand(2.4, 5.6); for (const s of all) { s.t = s.v = s.r = 0; s.st = 'espera'; s.best = false; s.won = 0; s.warn = limit * ctx.rand(0.62, 0.86); s.plan = ctx.rand(1.7, 4.4) * s.nerve; s.wait = ctx.rand(0.1, 0.8); } if (last) ctx.say('Última: vale o dobro!'); }
    start();
    const ball = art.layer(320, 320, (g) => { const l = g.createRadialGradient(120, 105, 15, 160, 160, 152); l.addColorStop(0, '#ffffff'); l.addColorStop(0.6, '#e4f5ff'); l.addColorStop(1, '#9fcdf0'); g.fillStyle = l; g.beginPath(); g.arc(160, 160, 150, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 8; g.beginPath(); g.arc(160, 160, 128, 3.5, 4.4); g.stroke(); g.fillStyle = 'rgba(140,190,230,.3)'; for (const [x, y, r] of [[200, 210, 20], [120, 220, 12], [225, 140, 13], [90, 150, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
    const yard = art.layer(1920, 1080, (g) => { g.fillStyle = '#d5ecfb'; g.beginPath(); g.ellipse(960, 1075, 1300, 170, 0, 0, 7); g.fill(); g.fillStyle = '#fbfeff'; g.beginPath(); g.ellipse(960, 1095, 1300, 170, 0, 0, 7); g.fill(); for (const s of all) { g.fillStyle = s.p.color; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(s.x, BASE + 4, 96, 22, 0, 0, 7); g.fill(); g.globalAlpha = 1; } });
    const mul = () => (last ? 2 : 1);
    return {
      update(dt) {
        t += dt; for (const s of all) { s.sq = damp(s.sq, 0, 8, dt); s.popT -= dt; s.shown = damp(s.shown, ctx.score(s.p), 6, dt); }
        if (phase === 'prepara') { if (t > 0.9) { phase = 'enche'; t = 0; sfx('vai'); } } else if (phase === 'enche') {
          let busy = false;
          for (const s of all) {
            const inp = s.p.input;
            if (s.st === 'espera') { if (inp.aPressed || (inp.a && t < 0.1)) s.st = 'enche'; else if (t > 3) s.st = 'dormiu'; else busy = true; }
            if (s.st === 'enche') {
              busy = true;
              if (!inp.a) { s.st = 'guardou'; s.sq = 1; sfx('certo'); fx.ring(s.x, BASE - 190, s.p.color, 130); ctx.vibrate(s.p, 50); continue; }
              const b = s.t; s.t += dt; s.v = Math.max(1, Math.round(value(s.t))); s.r = 26 + Math.min(118, 26 * s.t ** 0.92);
              if (b < s.warn && s.t >= s.warn) { ctx.vibrate(s.p, 90); sfx('gelo'); }
              if (Math.floor(b * 3) !== Math.floor(s.t * 3)) { fx.trail(s.x + 30, BASE - 120, '#fff'); s.sq = 0.25; }
              if (s.t >= limit) { s.st = 'estourou'; s.v = 0; s.popT = 0.6; sfx('explode'); fx.shake(10, 0.25); fx.burst(s.x, BASE - 140 - s.r, { type: 'neve', count: 44, speed: 650 }); fx.float('PUF!', s.x, BASE - 260, '#ff5a5f'); ctx.vibrate(s.p, 300); }
            }
          }
          if (!busy) { phase = 'conta'; t = 0; let top = 0; for (const s of all) if (s.st === 'guardou') top = Math.max(top, s.v); for (const s of all) if (s.st === 'guardou') { s.best = n > 1 && s.v === top; s.won = (s.v + (s.best ? 5 : 0)) * mul(); ctx.addScore(s.p, s.won); if (s.best) fx.burst(s.x, BASE - 250, { type: 'confete', count: 30, colors: [s.p.color, '#fff', '#ffd84d'] }); } sfx(top ? 'ponto' : 'erro'); }
        } else if (t > 2.3) { if (last) ctx.end('rodadas'); else start(); }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); if (phase !== 'enche') { inp.a = false; return; } if (s.st === 'espera') { s.wait -= dt; inp.a = s.wait <= 0; } else if (s.st === 'enche') { if (s.t > s.warn && !s.saw) { s.saw = true; if (ctx.rand() < 0.6) s.plan = Math.min(s.plan, s.t + ctx.rand(0.25, 0.9)); } inp.a = s.t < s.plan; } else { inp.a = false; s.saw = false; }
      },
      draw(g) {
        art.background(g, 'vila', ctx.time); g.drawImage(yard, 0, 0);
        art.panel(g, 700, 148, 520, 74, 37, 'rgba(255,255,255,.94)'); art.text(g, phase === 'prepara' ? (last ? 'Valendo o dobro!' : `Rodada ${round}`) : phase === 'enche' ? 'Encha... e solte!' : 'Guardado!', 960, 187, 44, { color: '#3b5bb5', stroke: null });
        for (const s of all) {
          const pop = s.st === 'estourou'; const danger = s.st === 'enche' && s.t > s.warn;
          art.player(g, s.p, s.x, BASE, { size: 138, face: 1, anim: phase === 'conta' ? (s.won ? 'win' : 'sad') : pop ? 'frozen' : s.st === 'guardou' ? 'win' : s.st === 'enche' ? 'push' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.12, sy: 1 - s.sq * 0.1 });
          if (pop) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s.x, BASE - 122, 52, 24, 0, 0, 7); g.arc(s.x - 26, BASE - 134, 18, 0, 7); g.arc(s.x + 18, BASE - 140, 22, 0, 7); g.fill(); } else if (s.r > 0) {
            const j = danger ? 4 + (s.t - s.warn) * 6 : 0; const r = s.r * (1 + Math.sin(ctx.time * 8 + s.wob) * 0.012); const cx = s.x + Math.sin(ctx.time * 41 + s.wob) * j; const cy = BASE - 176 - r + Math.cos(ctx.time * 37) * j * 0.6;
            g.drawImage(ball, cx - r * 1.067, cy - r * 1.067 * (1 - s.sq * 0.06), r * 2.133, r * 2.133 * (1 - s.sq * 0.06));
            if (danger) { g.strokeStyle = '#6fa9dc'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + r * 0.35, cy - r * 0.8); g.lineTo(cx + r * 0.2, cy - r * 0.5); g.lineTo(cx + r * 0.42, cy - r * 0.32); g.moveTo(cx - r * 0.75, cy + r * 0.1); g.lineTo(cx - r * 0.5, cy + r * 0.2); g.lineTo(cx - r * 0.52, cy + r * 0.45); g.stroke(); }
            art.text(g, s.v, cx, cy + 4, r > 62 ? 76 : 48, { color: s.p.color });
            if (s.st === 'guardou' && phase !== 'conta') art.text(g, 'Guardou!', s.x, cy - r - 34, 36, { color: '#27b36a', stroke: '#ffffff' });
            if (phase === 'conta' && s.won) { art.text(g, `+${s.won}`, s.x, cy - r - 44, 62, { color: '#ffd84d' }); if (s.best) art.prop(g, 'coroa', s.x, cy - r - 118, 76); }
          }
          if (s.st === 'dormiu') art.text(g, 'Zzz', s.x + 50, BASE - 190, 48, { color: '#cfe3ff' });
          art.text(g, n > 6 ? s.p.name : `${s.p.name}  ${Math.round(s.shown)}`, s.x, BASE + 52, n > 6 ? 28 : 38, { color: s.p.color });
        }
      },
    };
  },
};
