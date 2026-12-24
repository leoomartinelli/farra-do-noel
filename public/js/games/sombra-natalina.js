// Adivinhe a silhueta: a janela embaçada vai limpando aos poucos; quem responde cedo ganha mais.
import { criaPalco } from './apoio/palco.js';

const NOMES = { presente: 'Presente', bola: 'Bola da árvore', estrela: 'Estrela', bengala: 'Bengala doce', arvore: 'Árvore de Natal', sino: 'Sino', biscoito: 'Biscoito', meia: 'Meia', vela: 'Vela', treno: 'Trenó', peru: 'Peru assado', panetone: 'Panetone', peixe: 'Peixe', bota: 'Bota', coroa: 'Coroa', chave: 'Chave', bau: 'Baú', gorro: 'Gorro', boneco: 'Boneco de neve', esquilo: 'Esquilo', passaro: 'Passarinho', chamine: 'Chaminé', luz: 'Luzinha', coracao: 'Coração', relogio: 'Relógio', laco: 'Laço', pudim: 'Pudim', chocolate: 'Chocolate quente', casa: 'Casa', noel: 'Papai Noel', rena: 'Rena', anjo: 'Anjo' };
const J = { x: 700, y: 268, w: 520, h: 350, cols: 8, lin: 5 };

export default {
  id: 'sombra-natalina', name: 'Sombra Natalina', emoji: '🔦',
  desc: 'Descubra que sombra é aquela na janela!', howto: 'Toque no nome da sombra',
  category: 'mente', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'choice', prompt: 'Que sombra é esta?', options: ['Sino', 'Estrela', 'Bota', 'Vela'].map((label) => ({ label })) },
  create(ctx) {
    const { art, fx } = ctx;
    const janela = art.layer(J.w, J.h, (g) => { const l = g.createRadialGradient(J.w / 2, J.h / 2, 30, J.w / 2, J.h / 2, J.w * 0.6); l.addColorStop(0, '#fff3c0'); l.addColorStop(1, '#ffc85a'); g.fillStyle = l; g.fillRect(0, 0, J.w, J.h); });
    const gelo = art.layer(J.w / J.cols + 2, J.h / J.lin + 2, (g) => { const w = J.w / J.cols + 2; const h = J.h / J.lin + 2; g.fillStyle = '#d5ecfb'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef8ff'; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 14); g.fill(); g.strokeStyle = '#b9dcf2'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(w / 2 - Math.cos(a) * 16, h / 2 - Math.sin(a) * 16); g.lineTo(w / 2 + Math.cos(a) * 16, h / 2 + Math.sin(a) * 16); } g.stroke(); });
    const nomes = ctx.shuffle(Object.keys(NOMES).filter((k) => art.PROPS.includes(k)));
    const certos = nomes.slice(0, 5);
    const sombras = certos.map((nome) => art.layer(340, 340, (g) => { art.prop(g, nome, 170, 170, 270); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3b1d4a'; g.fillRect(0, 0, 340, 340); }));
    let ordem = []; let giro = 0;
    const palco = criaPalco(ctx, {
      rodadas: 5, suspense: 1.2, revela: 1.8, pergunta: { y: 140, h: 104 }, cartas: { y: 640, h: 104, maxW: 440 },
      proxima(i) {
        const c = certos[i]; const ops = ctx.shuffle([c, ...ctx.shuffle(nomes.filter((n) => n !== c)).slice(0, 3)]);
        const total = J.cols * J.lin; ordem = ctx.shuffle(Array.from({ length: total }, (_, k) => k)); // ordem[k] = vez em que o ladrilho some
        giro = i < 2 ? 0 : ctx.pick([-1, 1]) * (0.5 + i * 0.35);
        return { titulo: 'Que sombra é esta?', certa: ops.indexOf(c), pensa: 7.6, chanceBot: 0.6, options: ops.map((n) => ({ label: NOMES[n] })) };
      },
      julga(q, atores) { for (const a of atores) { a.ok = a.pick === q.certa; if (a.ok) palco.pontos(a, 80, 80); } fx.burst(960, J.y + J.h / 2, { colors: ['#ffd84d', '#fff'], count: 26, type: 'estrela' }); },
    });
    return {
      update: palco.update, bot: palco.bot,
      draw(g) {
        const { fase, t, q, rodada } = palco; art.background(g, 'noite', ctx.time);
        const cx = J.x + J.w / 2; const cy = J.y + J.h / 2;
        g.drawImage(janela, J.x, J.y);
        let some = 0; const total = J.cols * J.lin;
        if (q) {
          const rev = fase === 'revela'; some = fase === 'pergunta' ? (t / q.pensa) * total * 1.25 : total + 1;
          const vira = rev ? Math.min(1, t * 3.5) : 0; const ang = giro * (1 - vira) + Math.sin(ctx.time * 1.6) * 0.05;
          if (vira < 1) { g.save(); g.globalAlpha = 1 - vira; g.translate(cx, cy); g.rotate(ang); g.drawImage(sombras[rodada], -170, -170); g.restore(); }
          if (vira > 0) art.prop(g, certos[rodada], cx, cy, 270 * (0.7 + 0.3 * fx.ease.back(vira)), { angle: ang, alpha: vira });
        }
        const w = J.w / J.cols; const h = J.h / J.lin;
        for (let k = 0; k < total; k++) {
          const s = q ? Math.max(0, Math.min(1, ordem[k] + 1 - some)) : 1; if (s <= 0) continue;
          const x = J.x + (k % J.cols + 0.5) * w; const y = J.y + (Math.floor(k / J.cols) + 0.5) * h; g.drawImage(gelo, x - (w * s) / 2, y - (h * s) / 2, w * s + 1, h * s + 1);
        }
        g.strokeStyle = '#8a4a2a'; g.lineWidth = 22; g.beginPath(); g.roundRect(J.x - 8, J.y - 6, J.w + 16, J.h + 12, 20); g.stroke();
        g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(J.x - 26, J.y + J.h + 10); g.lineTo(J.x + J.w + 26, J.y + J.h + 10); g.stroke();
        palco.desenhaPergunta(g); palco.desenhaCartas(g); palco.desenhaAtores(g);
      },
    };
  },
};
