// Contagem rápida: uma multidão atravessa a praça; quantos gorros vermelhos passaram?
import { contorna, criaPalco } from './apoio/palco.js';

const NIVEIS = [{ alvo: [3, 5], total: 9, t: 4.6 }, { alvo: [5, 8], total: 15, t: 4.8 }, { alvo: [7, 11], total: 21, t: 5 }, { alvo: [9, 14], total: 27, t: 5.2 }];

export default {
  id: 'quantos-gorros', name: 'Quantos Gorros?', emoji: '🎅',
  desc: 'Conte só os gorros vermelhos que passarem!', howto: 'Toque no número certo',
  category: 'mente', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'choice', prompt: 'Quantos gorros vermelhos?', options: ['4', '5', '6', '7'].map((label) => ({ label })) },
  create(ctx) {
    const { art, fx, sfx, W } = ctx;
    const chapeu = { // cada chapéu tem forma própria, não só cor (daltonismo)
      vermelho(g) { g.fillStyle = '#e5333f'; g.beginPath(); g.moveTo(24, 56); g.quadraticCurveTo(40, 2, 92, 18); g.quadraticCurveTo(112, 26, 112, 46); g.quadraticCurveTo(96, 30, 88, 56); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(16, 48, 82, 20, 10); g.fill(); g.beginPath(); g.arc(112, 50, 13, 0, 7); g.fill(); },
      azul(g) { g.fillStyle = '#2f7fe0'; g.beginPath(); g.arc(58, 56, 36, Math.PI, 0); g.fill(); g.fillStyle = '#bcdcff'; g.beginPath(); g.roundRect(18, 50, 80, 16, 8); g.fill(); g.beginPath(); g.arc(58, 16, 9, 0, 7); g.fill(); },
      cartola(g) { g.fillStyle = '#43385c'; g.fillRect(32, 10, 52, 46); g.beginPath(); g.roundRect(12, 50, 92, 14, 7); g.fill(); g.fillStyle = '#ffc53d'; g.fillRect(32, 40, 52, 10); },
      verde(g) { g.fillStyle = '#2fa35a'; g.beginPath(); g.moveTo(20, 60); g.lineTo(58, 2); g.lineTo(96, 60); g.fill(); g.fillStyle = '#ffe066'; g.beginPath(); g.arc(58, 6, 8, 0, 7); g.fill(); },
      nada(g) { g.fillStyle = '#7a4a2e'; g.beginPath(); g.arc(58, 66, 37, Math.PI, 0); g.fill(); },
    };
    const PELES = ['#f3cdaa', '#dba67c', '#a86b45', '#7a4a2e']; const ROUPAS = ['#c77dff', '#3fa7ff', '#ffc93c', '#4cd97b', '#ff9f45', '#ff8fb0'];
    const sprites = {};
    for (const k in chapeu) sprites[k] = PELES.map((pele, v) => contorna(art, 130, 180, (g) => {
      g.fillStyle = '#4b3b55'; g.fillRect(40, 146, 13, 26); g.fillRect(64, 146, 13, 26);
      g.fillStyle = ROUPAS[(v + k.length * 2 + (k === 'verde' ? 3 : 0)) % 6]; g.beginPath(); g.roundRect(26, 94, 64, 62, 24); g.fill();
      g.fillStyle = pele; g.beginPath(); g.arc(58, 74, 35, 0, 7); g.fill();
      g.fillStyle = '#2b1b2e'; g.beginPath(); g.arc(56, 76, 4.5, 0, 7); g.arc(78, 76, 4.5, 0, 7); g.fill(); g.strokeStyle = '#2b1b2e'; g.lineWidth = 3; g.beginPath(); g.arc(67, 82, 8, 0.3, 2.8); g.stroke();
      chapeu[k](g);
    }, 4));
    const outros = ['azul', 'cartola', 'verde', 'nada'];
    let povo = []; let conta = 0; let nivel = NIVEIS[0]; let certo = 0;
    const palco = criaPalco(ctx, {
      rodadas: 4, suspense: 2.1, revela: 2, pergunta: { y: 140, h: 130 }, cartas: { y: 330, h: 190, maxW: 330 },
      proxima(i) {
        nivel = NIVEIS[i]; certo = ctx.randInt(...nivel.alvo); conta = 0;
        const tipos = ctx.shuffle(Array.from({ length: nivel.total }, (_, k) => (k < certo ? 'vermelho' : ctx.pick(outros)))); const lados = i > 1; // rodadas finais: gente dos dois lados
        const faixas = [0, 1, 2]; const vel = 760; const dentro = nivel.t - 0.3 - (W + 200) / vel;
        povo = tipos.map((tipo, k) => { const f = faixas[k % 3]; const dir = lados && f === 1 ? -1 : 1; return { tipo, v: ctx.randInt(0, 3), dir, y: 500 + f * 130, sai: (k / nivel.total) * dentro + ctx.rand(0.05), vel, fase: ctx.rand(6) }; }).sort((a, b) => a.y - b.y);
        const desl = ctx.pick([[-2, -1, 1], [-1, 1, 2], [-1, 1, 3], [-3, -1, 1]]); const ops = [certo, ...desl.map((d) => certo + d)].sort((a, b) => a - b);
        return { titulo: 'Quantos gorros vermelhos?', msgAssiste: 'Conte os gorros vermelhos na TV!', assiste: nivel.t, pensa: 5, certa: ops.indexOf(certo), chanceBot: 0.55, options: ops.map((v) => ({ label: String(v) })) };
      },
      julga(q, atores) {
        for (const a of atores) { a.ok = a.pick < 0 ? false : a.pick === q.certa; if (a.ok) palco.pontos(a, 100, 20); else if (a.pick >= 0 && Math.abs(Number(q.options[a.pick].label) - certo) === 1) { a.ok = null; palco.pontos(a, 40); } }
      },
    });
    return {
      update(dt) {
        palco.update(dt);
        if (palco.fase === 'anda') { const c = Math.min(certo, Math.floor((Math.max(0, palco.t - 0.4) / 1.4) * certo)); if (c > conta) { conta = c; sfx('ponto'); } }
        if (palco.fase === 'revela') conta = certo;
      },
      bot: palco.bot,
      draw(g) {
        const { fase, t } = palco; art.background(g, 'vila', ctx.time);
        g.fillStyle = '#cfdff5'; g.beginPath(); g.ellipse(W / 2, 1000, 1500, 590, 0, 0, 7); g.fill();
        if (fase === 'assiste') {
          for (const m of povo) {
            const d = (t - 0.25 - m.sai) * m.vel; if (d < 0 || d > W + 200) continue;
            const x = m.dir > 0 ? d - 100 : W + 100 - d; const pulo = Math.abs(Math.sin(t * 11 + m.fase)) * 12;
            art.shadow(g, x, m.y + 2, 70); const img = sprites[m.tipo][m.v];
            if (m.dir > 0) g.drawImage(img, x - 58, m.y - 172 - pulo); else { g.save(); g.translate(x, m.y - 172 - pulo); g.scale(-1, 1); g.drawImage(img, -58, 0); g.restore(); }
          }
        }
        palco.desenhaPergunta(g, fase === 'assiste' ? 'Conte só os gorros vermelhos!' : fase === 'anda' ? `Contando... ${conta}` : fase === 'revela' ? `Eram ${certo} gorros!` : '');
        if (fase === 'anda' || fase === 'revela') { // desfile dos gorros contados
          const passo = Math.min(120, 1700 / certo);
          art.panel(g, W / 2 - (certo * passo) / 2 - 30, 556, certo * passo + 60, 116, 40, 'rgba(255,250,240,.9)');
          for (let i = 0; i < conta; i++) g.drawImage(sprites.vermelho[0], 0, 0, 130, 72, W / 2 + (i - (certo - 1) / 2) * passo - 58, 582 - (fase === 'revela' ? Math.max(0, Math.sin(t * 7 - i * 0.6)) * 12 : 0), 117, 65);
        }
        palco.desenhaCartas(g); palco.desenhaAtores(g);
      },
    };
  },
};
