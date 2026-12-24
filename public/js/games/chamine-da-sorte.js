// Escolha secreta: presente só cai na chaminé escolhida por UMA pessoa.
import { contorna, criaPalco, CORES } from './apoio/palco.js';

const TOPO = 385; const BASE = 720; const LW = 220; // chaminé

export default {
  id: 'chamine-da-sorte', name: 'Chaminé da Sorte', emoji: '🏠',
  desc: 'Escolha uma chaminé só sua. Repetiu, só fuligem!', howto: 'Escolha em segredo no celular',
  category: 'mente', win: 'score', duration: 60, minPlayers: 2,
  controls: { kind: 'choice', prompt: 'Qual chaminé?', options: [20, 40, 60].map((v, i) => ({ label: `Vale ${v}`, emoji: '🏠', color: CORES[i] })) },
  create(ctx) {
    const { art, fx, sfx, W, players } = ctx;
    const k = Math.max(3, Math.min(6, players.length + 1)); const VALORES = [20, 30, 40, 60, 80, 100].slice(0, k); if (k === 3) VALORES[2] = 50;
    const sprite = contorna(art, LW + 40, BASE - TOPO + 30, (g) => {
      const x = 20; const h = BASE - TOPO + 30; g.fillStyle = '#b5533f'; g.fillRect(x + 14, 44, LW - 28, h); g.fillStyle = 'rgba(90,30,30,.35)'; g.fillRect(x + LW - 60, 44, 46, h);
      g.strokeStyle = '#e59a80'; g.lineWidth = 5; for (let r = 0; r * 38 < h; r++) { const y = 82 + r * 38; g.beginPath(); g.moveTo(x + 14, y); g.lineTo(x + LW - 14, y); for (let c = 0; c < 4; c++) { const bx = x + 40 + c * 52 + (r % 2) * 26; if (bx < x + LW - 18) { g.moveTo(bx, y); g.lineTo(bx, y - 38); } } g.stroke(); }
      g.fillStyle = '#8f3b2c'; g.beginPath(); g.roundRect(x, 24, LW, 40, 10); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 8, 8, LW + 16, 30, 15); g.fill(); g.beginPath(); g.arc(x + 40, 34, 16, 0, 7); g.arc(x + 80, 36, 11, 0, 7); g.arc(x + 172, 35, 18, 0, 7); g.fill();
    });
    const esta = Array(6).fill(0); // quantos em cada chaminé
    const presentes = [];
    const palco = criaPalco(ctx, {
      rodadas: 5, suspense: 1.7, revela: 2.4, pergunta: { y: 140, h: 116 },
      proxima() {
        const v = ctx.shuffle(VALORES); presentes.length = 0; const larg = Math.min(420, 1800 / k);
        return { valores: v, titulo: 'Escolha uma chaminé só sua!', prompt: 'Qual chaminé? Repetida não ganha!', certa: -1, pensa: 6.2, largura: larg - 20, xs: v.map((_, i) => W / 2 + (i - (k - 1) / 2) * larg), pesos: v.map((n) => n ** 0.55), options: v.map((n, i) => ({ label: `${i + 1}: vale ${n * palco.mult}`, emoji: '🏠', color: CORES[i] })) };
      },
      julga(q, atores) {
        esta.fill(0); for (const a of atores) if (a.pick >= 0) esta[a.pick]++;
        for (const a of atores) {
          if (a.pick < 0) { a.ok = false; continue; }
          a.ok = esta[a.pick] === 1;
          if (a.ok) { palco.pontos(a, q.valores[a.pick]); presentes.push({ a, x: q.xs[a.pick], y: TOPO }); } else { a.fuma = 1; ctx.vibrate(a.p, 150); }
        }
        for (let i = 0; i < k; i++) if (esta[i] > 1) { fx.burst(q.xs[i], TOPO + 10, { colors: ['#5a5266', '#7d7489', '#3f394a'], count: 26, type: 'fumaca', speed: 380 }); sfx('explode'); fx.shake(6, 0.2); }
      },
    });
    return {
      update: palco.update, bot: palco.bot,
      draw(g) {
        const { fase, t, q } = palco; art.background(g, 'telhados', ctx.time);
        art.platform(g, -20, BASE, W + 40, 400, 'telhado');
        g.fillStyle = 'rgba(255,255,255,.82)'; g.beginPath(); g.ellipse(W / 2, 1100, W * 0.62, 330, 0, 0, 7); g.fill();
        if (q) for (let i = 0; i < k; i++) {
          const x = q.xs[i]; const rev = fase === 'revela'; const boa = rev && esta[i] === 1; const ruim = rev && esta[i] > 1; const treme = fase === 'anda' ? Math.sin(t * 40 + i) * 3 : ruim && t < 0.5 ? Math.sin(t * 60) * 6 : 0;
          g.drawImage(sprite, x - LW / 2 - 20 + treme, TOPO - 20);
          g.fillStyle = q.options[i].color; g.beginPath(); g.roundRect(x - 78 + treme, TOPO + 96, 156, 136, 28); g.fill(); g.strokeStyle = boa ? '#ffe066' : '#fff'; g.lineWidth = boa ? 14 : 7; g.stroke();
          art.text(g, `vale`, x + treme, TOPO + 128, 32); art.text(g, q.valores[i] * palco.mult, x + treme, TOPO + 178, 64);
          art.text(g, i + 1, x + treme, TOPO + 66, 44, { color: '#ffe9b0' });
          if (ruim) art.text(g, 'Repetiu!', x, TOPO + 268, 42, { color: '#ffd0c0' });
          if (rev && !esta[i]) art.text(g, 'Ninguém', x, TOPO + 268, 36, { color: '#e8ecff' });
        }
        for (const p of presentes) { const e = Math.min(1, t / 0.7); const x = p.x + (p.a.x + 62 - p.x) * e; const y = TOPO + (p.a.y - 40 - TOPO) * e - Math.sin(e * Math.PI) * 140; if (fase === 'revela') art.prop(g, 'presente', x, y, 78, { angle: e * 6.28 }); }
        palco.desenhaPergunta(g, fase === 'anda' ? 'Quem ficou sozinho?' : ''); 
        palco.desenhaAtores(g, (a, dy) => { // fuligem fofinha
          if (!a.fuma || fase !== 'revela') return; g.fillStyle = 'rgba(60,54,72,.6)'; for (let d = 0; d < 4; d++) { g.beginPath(); g.arc(a.x - 28 + d * 19, a.y - 44 - dy - (d % 2) * 34, 9 + (d % 3) * 4, 0, 7); g.fill(); }
        });
      },
    };
  },
};
