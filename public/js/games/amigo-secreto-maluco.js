// Certo ou duvidoso? Presente aberto (valor garantido), pacote misterioso ou pacote maluco.
import { contorna, criaPalco } from './apoio/palco.js';

const BASES = [20, 25, 30, 40, 40];
const Y = 445; // centro dos pacotes

export default {
  id: 'amigo-secreto-maluco', name: 'Amigo Secreto Maluco', emoji: '🎁',
  desc: 'Pegue o presente certo ou arrisque o misterioso!', howto: 'Escolha um pacote no celular',
  category: 'mente', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'choice', prompt: 'Qual pacote?', options: [{ label: 'Aberto', emoji: '🎁' }, { label: 'Misterioso', emoji: '❓' }, { label: 'Maluco', emoji: '🤪' }] },
  create(ctx) {
    const { art, fx, sfx, W } = ctx; const XS = [400, 960, 1520]; const CORES3 = ['#2fa35a', '#2f7fe0', '#9a55d6'];
    let saiu = []; const caidas = [0, 0, 0];
    const caixa = CORES3.map((cor, i) => contorna(art, 250, 250, (g) => { // pacotes grandes; o primeiro está aberto
      if (!i) art.prop(g, 'panetone', 125, 66, 124);
      g.fillStyle = cor; g.beginPath(); g.roundRect(30, 84, 190, 150, 20); g.fill(); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(30, 100, 190, 16);
      g.fillStyle = i === 2 ? '#ffe066' : '#ffffff'; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(52 + ((k * 61) % 150), 132 + ((k * 37) % 88), 7, 0, 7); g.fill(); }
      g.fillStyle = ['#ffd35c', '#ffffff', '#ff8fb0'][i]; g.fillRect(110, 84, 30, 150);
      if (!i) return;
      g.fillStyle = cor; g.beginPath(); g.roundRect(18, 62, 214, 44, 14); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(18, 62, 214, 18, 9); g.fill();
      g.fillStyle = ['#ffd35c', '#ffffff', '#ff8fb0'][i]; g.fillRect(110, 62, 30, 44); g.beginPath(); g.ellipse(92, 42, 36, 21, 0.45, 0, 7); g.ellipse(158, 42, 36, 21, -0.45, 0, 7); g.fill(); g.beginPath(); g.arc(125, 54, 16, 0, 7); g.fill();
    }));
    const palco = criaPalco(ctx, {
      rodadas: 5, suspense: 1.7, revela: 2.4, pergunta: { y: 140, h: 116 },
      proxima(i) {
        const v = BASES[i]; const m = palco.mult; saiu = [];
        return {
          v, titulo: 'Qual pacote você leva?', certa: -1, pensa: 6.2, pesos: [1, 1.1, 0.8], xs: XS, largura: 500,
          textos: [['Presente aberto', `+${v * m} garantido`, 'Sem susto'], ['Misterioso', `Metade: +${v * 2 * m + 10 * m}`, 'Metade: meia velha'], ['Maluco', `1 em 4: +${v * 5 * m}`, `Ou perde ${10 * m}`]],
          options: [{ label: `Certo: +${v * m}`, emoji: '🎁', color: CORES3[0] }, { label: `Misterioso: +${(v * 2 + 10) * m} ou 0`, emoji: '❓', color: CORES3[1] }, { label: `Maluco: +${v * 5 * m} ou -${10 * m}`, emoji: '🤪', color: CORES3[2] }],
        };
      },
      julga(q, atores, m) {
        const b = Math.random() < 0.5; const c = Math.random() < 0.25;
        saiu = [{ prop: 'panetone', n: q.v * m, msg: 'Panetone!' }, b ? { prop: 'estrela', n: (q.v * 2 + 10) * m, msg: 'Que sorte!' } : { prop: 'meia', n: 0, msg: 'Meia velha!' }, c ? { prop: 'coroa', n: q.v * 5 * m, msg: 'UAU! Tesouro!' } : { prop: 'carvao', n: -10 * m, msg: 'Carvão!' }];
        for (const a of atores) {
          if (a.pick < 0) { a.ok = false; continue; }
          const n = saiu[a.pick].n; a.ok = n > 0;
          if (n > 0) ctx.addScore(a.p, n, a.x, a.y - 200 - a.nome * 1.5); else if (n < 0) { const perde = Math.min(-n, ctx.score(a.p)); if (perde > 0) ctx.addScore(a.p, -perde, a.x, a.y - 200 - a.nome * 1.5); }
        }
        saiu.forEach((s, i) => fx.burst(XS[i], Y - 40, s.n > 0 ? { colors: ['#ffd84d', '#fff', CORES3[i]], count: 26, type: 'confete', speed: 500 } : { color: '#8b8296', count: 16, type: 'fumaca' }));
        if (c && atores.some((a) => a.pick === 2)) { sfx('vence'); fx.shake(8, 0.3); }
      },
    });
    return {
      update: palco.update, bot: palco.bot,
      draw(g) {
        const { fase, t, q } = palco; art.background(g, 'sala', ctx.time);
        const rev = fase === 'revela';
        for (let i = 0; i < 3; i++) {
          const x = XS[i]; let ang = 0; let dy = Math.sin(ctx.time * 3 + i * 1.7) * 6; let s = 1;
          if (fase === 'anda') { ang = Math.sin(t * 34 + i) * 0.05 * Math.min(1, t); s = 1 + t * 0.05; dy = 0; }
          if (q && !rev) { const e = fase === 'pergunta' ? fx.ease.back(Math.min(1, Math.max(0, t * 3 - i * 0.2))) : 1; s *= Math.max(0.01, e); }
          if (rev) s = 1.05 - Math.min(0.2, t);
          g.save(); g.translate(x, Y + 105 + dy); g.rotate(ang); g.scale(s, s); g.globalAlpha = rev ? Math.max(0, 1 - t * 4) : 1; if (g.globalAlpha > 0) g.drawImage(caixa[i], -125, -236); g.restore();
          if (!rev && i > 0) art.text(g, '?', x, Y + 32 + dy, 96);
          if (rev && saiu[i]) {
            const e = fx.ease.back(Math.min(1, t * 3)); const r = saiu[i];
            art.prop(g, r.prop, x, Y + 10 - Math.abs(Math.sin(t * 4)) * (r.n > 0 ? 18 : 0), 190 * e, { angle: r.n > 0 ? Math.sin(t * 5) * 0.1 : 0 });
          }
          if (!q) continue;
          const r = rev ? saiu[i] : null;
          art.panel(g, x - 250, 562, 500, r ? 128 : 182, 30, '#fffaf0', CORES3[i]);
          if (r) { art.text(g, r.msg, x, 598, 46, { color: '#3b1d4a', stroke: null }); art.text(g, r.n > 0 ? `+${r.n}` : r.n, x, 652, 56, { color: r.n > 0 ? '#2f9b55' : r.n < 0 ? '#d63d45' : '#7a6a8c', stroke: null }); } else {
            art.text(g, q.textos[i][0], x, 597, 44, { color: CORES3[i], stroke: null }); art.text(g, q.textos[i][1], x, 652, 48, { color: '#3b1d4a', stroke: null }); art.text(g, q.textos[i][2], x, 706, 38, { color: '#6a5878', stroke: null });
          }
        }
        palco.desenhaPergunta(g, fase === 'anda' ? 'Abrindo os pacotes...' : ''); palco.desenhaAtores(g);
      },
    };
  },
};
