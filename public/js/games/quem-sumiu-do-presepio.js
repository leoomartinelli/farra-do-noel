// Memória visual: decore o presépio; a cortina fecha e uma figura sai para passear.
import { contorna, criaPalco, CORES } from './apoio/palco.js';

const gente = (g, manto, pele, extra) => { // corpo simples de boneco de barro, 200x240
  g.fillStyle = manto; g.beginPath(); g.moveTo(66, 100); g.quadraticCurveTo(100, 78, 134, 100); g.lineTo(156, 222); g.quadraticCurveTo(100, 240, 44, 222); g.closePath(); g.fill();
  g.fillStyle = pele; g.beginPath(); g.arc(100, 72, 34, 0, 7); g.fill();
  if (extra) extra();
  g.fillStyle = '#3a2430'; g.beginPath(); g.arc(88, 74, 4.5, 0, 7); g.arc(112, 74, 4.5, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,110,110,.45)'; g.beginPath(); g.arc(79, 84, 6, 0, 7); g.arc(121, 84, 6, 0, 7); g.fill();
};
const maos = (g, pele) => { g.fillStyle = pele; g.beginPath(); g.ellipse(100, 138, 17, 12, 0, 0, 7); g.fill(); };
const barba = (g, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(68, 78); g.quadraticCurveTo(100, 92, 132, 78); g.quadraticCurveTo(130, 122, 100, 126); g.quadraticCurveTo(70, 122, 68, 78); g.fill(); };
const veu = (g, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(54, 128); g.quadraticCurveTo(48, 24, 100, 26); g.quadraticCurveTo(152, 24, 146, 128); g.lineTo(130, 116); g.quadraticCurveTo(142, 46, 100, 48); g.quadraticCurveTo(58, 46, 70, 116); g.closePath(); g.fill(); };
const rei = (manto, pele, cabelo, caixa) => (g) => gente(g, manto, pele, () => {
  if (cabelo) barba(g, cabelo);
  g.fillStyle = '#ffc53d'; g.beginPath(); g.moveTo(66, 52); g.lineTo(62, 14); g.lineTo(82, 32); g.lineTo(100, 8); g.lineTo(118, 32); g.lineTo(138, 14); g.lineTo(134, 52); g.quadraticCurveTo(100, 42, 66, 52); g.fill();
  g.fillStyle = '#e5484d'; g.beginPath(); g.arc(100, 34, 6, 0, 7); g.fill();
  g.fillStyle = caixa; g.beginPath(); g.roundRect(76, 142, 48, 36, 8); g.fill(); g.fillStyle = '#fff3c4'; g.fillRect(76, 154, 48, 6); g.fillStyle = pele; g.beginPath(); g.arc(74, 162, 10, 0, 7); g.arc(126, 162, 10, 0, 7); g.fill();
});
const bicho = (g, cor, focinho, o = {}) => { // quatro patas, olhando para a direita
  g.fillStyle = o.pata || cor; for (const x of [44, 68, 112, 134]) { g.beginPath(); g.roundRect(x, 172, 17, 54, 7); g.fill(); }
  g.fillStyle = cor; g.beginPath(); g.ellipse(94, 152, 62, 40, 0, 0, 7); g.fill();
  if (o.meio) o.meio();
  g.fillStyle = cor; g.beginPath(); g.moveTo(118, 150); g.lineTo(132, 78); g.lineTo(168, 84); g.lineTo(152, 158); g.closePath(); g.fill(); g.beginPath(); g.ellipse(150, 86, 30, 27, 0, 0, 7); g.fill();
  g.fillStyle = focinho; g.beginPath(); g.ellipse(172, 98, 20, 15, 0.1, 0, 7); g.fill();
  g.fillStyle = '#3a2430'; g.beginPath(); g.arc(154, 80, 5, 0, 7); g.arc(180, 94, 3, 0, 7); g.fill();
};
const FIGURAS = [
  ['Maria', '👩', (g) => gente(g, '#f3f0ff', '#f0c39c', () => { veu(g, '#4c8df0'); maos(g, '#f0c39c'); })],
  ['José', '🧔', (g) => gente(g, '#8a5a34', '#dba67c', () => { g.fillStyle = '#5b3a24'; g.beginPath(); g.arc(100, 62, 35, Math.PI, 0); g.fill(); barba(g, '#5b3a24'); g.strokeStyle = '#c98f4e'; g.lineWidth = 8; g.beginPath(); g.moveTo(160, 226); g.lineTo(160, 70); g.stroke(); maos(g, '#dba67c'); })],
  ['Menino Jesus', '👶', (g) => { g.strokeStyle = '#9a6234'; g.lineWidth = 13; g.beginPath(); g.moveTo(52, 226); g.lineTo(140, 170); g.moveTo(148, 226); g.lineTo(60, 170); g.stroke(); g.fillStyle = '#c98f4e'; g.beginPath(); g.moveTo(22, 142); g.lineTo(178, 142); g.lineTo(154, 190); g.lineTo(46, 190); g.fill(); g.fillStyle = '#ffd35c'; g.beginPath(); g.ellipse(100, 142, 80, 19, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(114, 128, 54, 23, 0, 0, 7); g.fill(); g.fillStyle = '#f0c39c'; g.beginPath(); g.arc(58, 116, 25, 0, 7); g.fill(); g.strokeStyle = '#3a2430'; g.lineWidth = 3.5; g.beginPath(); g.arc(50, 116, 5, 0.2, 2.9); g.moveTo(71, 117); g.arc(66, 116, 5, 0.2, 2.9); g.stroke(); g.strokeStyle = '#ffc53d'; g.lineWidth = 6; g.beginPath(); g.ellipse(56, 78, 27, 9, 0, 0, 7); g.stroke(); }],
  ['Rei Baltazar', '👑', rei('#8a4fd0', '#7a4a2e', null, '#e39a00')],
  ['Rei Gaspar', '🤴', rei('#2fa35a', '#e8b58c', '#7a4526', '#b0382f')],
  ['Rei Belchior', '👴', rei('#d9434a', '#f3cdaa', '#f4f1ec', '#3f78c9')],
  ['Pastor', '🧑‍🌾', (g) => gente(g, '#c9a26b', '#d79c70', () => { veu(g, '#e8dcc0'); g.strokeStyle = '#7a4c28'; g.lineWidth = 8; g.beginPath(); g.moveTo(160, 226); g.lineTo(160, 70); g.arc(146, 64, 14, 0, Math.PI, true); g.stroke(); maos(g, '#d79c70'); })],
  ['Anjo', '👼', (g) => { g.fillStyle = '#fff'; g.strokeStyle = '#bcd4f2'; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(100 + s * 62, 122, 24, 52, s * 0.5, 0, 7); g.fill(); g.stroke(); } gente(g, '#fdf3c8', '#f3cdaa', () => { g.fillStyle = '#f0b63a'; g.beginPath(); g.arc(100, 60, 36, Math.PI, 0); g.fill(); g.strokeStyle = '#ffc53d'; g.lineWidth = 7; g.beginPath(); g.ellipse(100, 16, 30, 9, 0, 0, 7); g.stroke(); maos(g, '#f3cdaa'); }); }],
  ['Ovelha', '🐑', (g) => { g.fillStyle = '#4a3b46'; for (const x of [56, 78, 112, 132]) g.fillRect(x, 180, 13, 44); g.fillStyle = '#fff'; for (const [x, y, r] of [[60, 150, 32], [92, 134, 36], [124, 150, 32], [92, 168, 36], [62, 172, 24], [124, 172, 24]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#4a3b46'; g.beginPath(); g.ellipse(152, 128, 25, 30, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 116, 15, 8, -0.4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(148, 100, 17, 0, 7); g.arc(146, 124, 6, 0, 7); g.arc(163, 124, 6, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(147, 125, 3, 0, 7); g.arc(164, 125, 3, 0, 7); g.fill(); }],
  ['Burrinho', '🐴', (g) => { g.fillStyle = '#8d8698'; for (const x of [130, 154]) { g.beginPath(); g.ellipse(x, 44, 10, 31, x === 130 ? -0.25 : 0.15, 0, 7); g.fill(); } bicho(g, '#a39cae', '#e7e2ec'); g.fillStyle = '#5b5366'; g.beginPath(); g.moveTo(136, 60); g.quadraticCurveTo(108, 88, 112, 132); g.lineTo(126, 128); g.quadraticCurveTo(122, 92, 144, 66); g.fill(); }],
  ['Vaquinha', '🐮', (g) => { g.fillStyle = '#f2e3c0'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(150 + s * 24, 56, 8, 18, s * 0.5, 0, 7); g.fill(); } bicho(g, '#fffaf2', '#ffb3b8', { meio: () => { g.fillStyle = '#5a4038'; g.beginPath(); g.ellipse(70, 142, 23, 18, 0.4, 0, 7); g.ellipse(112, 168, 17, 12, 0, 0, 7); g.fill(); } }); g.fillStyle = '#5a4038'; g.beginPath(); g.ellipse(134, 72, 14, 11, 0.5, 0, 7); g.fill(); }],
  ['Camelo', '🐫', (g) => { bicho(g, '#dba75e', '#f0cd92', { meio: () => { g.fillStyle = '#dba75e'; g.beginPath(); g.arc(66, 116, 27, 0, 7); g.arc(108, 116, 25, 0, 7); g.fill(); g.fillStyle = '#d9434a'; g.beginPath(); g.roundRect(60, 128, 56, 30, 8); g.fill(); g.fillStyle = '#ffd35c'; g.fillRect(60, 148, 56, 7); } }); }],
  ['Estrela', '⭐', (g) => { g.fillStyle = '#ffe38a'; g.beginPath(); g.moveTo(72, 118); g.lineTo(18, 218); g.lineTo(62, 196); g.lineTo(84, 226); g.lineTo(118, 130); g.fill(); g.fillStyle = '#ffc53d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 32 : 70; g.lineTo(112 + Math.cos(a) * r, 92 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#7a4a10'; g.beginPath(); g.arc(98, 90, 6, 0, 7); g.arc(126, 90, 6, 0, 7); g.fill(); g.strokeStyle = '#7a4a10'; g.lineWidth = 4; g.beginPath(); g.arc(112, 98, 11, 0.3, 2.8); g.stroke(); }],
  ['Galo', '🐓', (g) => { g.fillStyle = '#2f8f7a'; g.beginPath(); g.ellipse(48, 124, 18, 46, -0.5, 0, 7); g.fill(); g.fillStyle = '#3f78c9'; g.beginPath(); g.ellipse(36, 146, 14, 40, -0.9, 0, 7); g.fill(); g.strokeStyle = '#e39a00'; g.lineWidth = 8; g.beginPath(); g.moveTo(88, 190); g.lineTo(88, 226); g.moveTo(112, 190); g.lineTo(112, 226); g.stroke(); g.fillStyle = '#c2592e'; g.beginPath(); g.ellipse(98, 154, 50, 44, 0, 0, 7); g.fill(); g.fillStyle = '#f0a23c'; g.beginPath(); g.moveTo(100, 150); g.lineTo(116, 74); g.lineTo(152, 80); g.lineTo(144, 160); g.fill(); g.beginPath(); g.arc(134, 78, 24, 0, 7); g.fill(); g.fillStyle = '#e5484d'; g.beginPath(); g.arc(118, 50, 11, 0, 7); g.arc(134, 44, 12, 0, 7); g.arc(150, 52, 10, 0, 7); g.arc(150, 108, 10, 0, 7); g.fill(); g.fillStyle = '#ffd35c'; g.beginPath(); g.moveTo(154, 72); g.lineTo(182, 84); g.lineTo(154, 94); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(140, 74, 5, 0, 7); g.fill(); }],
];
const CENA = { x: 200, y: 280, w: 1520, h: 335 };
const NIVEIS = [{ n: 5, fora: 0, ver: 3.2 }, { n: 6, fora: 1, ver: 3.4 }, { n: 7, fora: 1, ver: 3.6 }, { n: 8, fora: 2, ver: 3.8 }];

export default {
  id: 'quem-sumiu-do-presepio', name: 'Quem Sumiu do Presépio?', emoji: '🐑',
  desc: 'Decore a cena. Alguém vai sair de fininho!', howto: 'Toque em quem sumiu',
  category: 'mente', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'choice', prompt: 'Quem sumiu?', options: FIGURAS.slice(8, 12).map(([label, emoji]) => ({ label, emoji })) },
  create(ctx) {
    const { art, fx, sfx } = ctx;
    const figs = FIGURAS.map(([nome, emoji, desenha]) => ({ nome, emoji, img: contorna(art, 200, 240, desenha, 4) }));
    const fundo = art.layer(CENA.w, CENA.h, (g) => { // estábulo
      const l = g.createLinearGradient(0, 0, 0, CENA.h); l.addColorStop(0, '#26336f'); l.addColorStop(1, '#6a6bb5'); g.beginPath(); g.roundRect(0, 0, CENA.w, CENA.h, 30); g.clip(); g.fillStyle = l; g.fillRect(0, 0, CENA.w, CENA.h);
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 397) % CENA.w, (i * 71) % 170, 1.5 + (i % 3), 0, 7); g.fill(); }
      g.fillStyle = '#7a4c2c'; g.beginPath(); g.moveTo(420, 86); g.lineTo(760, 8); g.lineTo(1100, 86); g.lineTo(1100, 112); g.lineTo(420, 112); g.fill(); g.fillStyle = '#5d3820'; g.fillRect(450, 112, 620, 160); g.fillStyle = '#8f5d38'; g.fillRect(450, 112, 30, 170); g.fillRect(1040, 112, 30, 170);
      g.fillStyle = '#e8bf6a'; g.beginPath(); g.ellipse(CENA.w / 2, CENA.h + 20, CENA.w * 0.62, 120, 0, 0, 7); g.fill(); g.strokeStyle = '#d3a04a'; g.lineWidth = 4; for (let i = 0; i < 60; i++) { const x = (i * 263) % CENA.w; const y = 262 + (i * 37) % 66; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y - 8); g.stroke(); }
    });
    const pano = art.layer(CENA.w / 2 + 20, CENA.h, (g) => { const w = CENA.w / 2 + 20; for (let i = 0; i < 12; i++) { const l = g.createLinearGradient((i * w) / 12, 0, ((i + 1) * w) / 12, 0); l.addColorStop(0, '#a62a3c'); l.addColorStop(0.5, '#e5485a'); l.addColorStop(1, '#a62a3c'); g.fillStyle = l; g.fillRect((i * w) / 12, 0, w / 12 + 1, CENA.h); } g.fillStyle = '#ffd35c'; g.fillRect(0, CENA.h - 22, w, 22); });
    let cena = []; let sumida = null; let trocou = false; let nivel = NIVEIS[0]; let fechou = false; let recentes = [];
    const lugar = (i, n) => CENA.x + CENA.w / 2 + (i - (n - 1) / 2) * Math.min(230, (CENA.w - 100) / n);
    const palco = criaPalco(ctx, {
      rodadas: 4, suspense: 1.3, revela: 2, pergunta: { y: 140, h: 112 }, cartas: { y: 638, h: 104, maxW: 430 },
      proxima(i) {
        nivel = NIVEIS[i]; trocou = false; fechou = false;
        const todos = ctx.shuffle(figs); cena = todos.slice(0, nivel.n); sumida = ctx.pick(cena.filter((f) => !recentes.includes(f))); recentes.push(sumida);
        const ops = ctx.shuffle([sumida, ...todos.slice(nivel.n, nivel.n + nivel.fora), ...cena.filter((f) => f !== sumida).slice(0, 3 - nivel.fora)]);
        cena.forEach((f, k) => { f.x = lugar(k, cena.length); });
        return { titulo: 'Quem sumiu?', prompt: 'Quem sumiu?', msgAssiste: 'Decore a cena na TV!', assiste: nivel.ver + 1, pensa: 6.2, certa: ops.indexOf(sumida), chanceBot: 0.62 - i * 0.05, options: ops.map((f, k) => ({ label: f.nome, emoji: f.emoji, rotulo: f.nome, color: CORES[k] })) };
      },
      julga(q, atores) { for (const a of atores) { a.ok = a.pick === q.certa; if (a.ok) palco.pontos(a, 100, 30); } const m = cena.length; cena.push(sumida); cena.forEach((f, k) => { f.alvo = lugar(k, m + 1); }); sumida.x = lugar(m, m + 1); fx.burst(sumida.x, 480, { colors: ['#ffd84d', '#fff'], count: 24, type: 'estrela' }); },
    });
    return {
      update(dt) {
        palco.update(dt);
        if (palco.fase === 'assiste') {
          if (!fechou && palco.t > nivel.ver) { fechou = true; sfx('whoosh'); }
          if (!trocou && palco.t > nivel.ver + 0.6) { trocou = true; cena = cena.filter((f) => f !== sumida); if (palco.rodada > 0) cena = ctx.shuffle(cena); cena.forEach((f, k) => { f.x = lugar(k, cena.length); f.alvo = f.x; }); }
        } else if (palco.fase === 'revela') for (const f of cena) f.x = ctx.kit.damp(f.x, f.alvo, 9, dt);
      },
      bot: palco.bot,
      draw(g) {
        const { fase, t, q } = palco; art.background(g, 'noite', ctx.time);
        g.drawImage(fundo, CENA.x, CENA.y);
        let aberta = 1; if (fase === 'intro') aberta = 0; else if (fase === 'assiste') aberta = t < 0.35 ? t / 0.35 : t < nivel.ver ? 1 : Math.max(0, 1 - (t - nivel.ver) / 0.4); else if (fase === 'pergunta') aberta = Math.min(1, t / 0.4);
        if (aberta > 0) for (let k = 0; k < cena.length; k++) {
          const f = cena[k]; const volta = fase === 'revela' && f === sumida; const s = volta ? fx.ease.back(Math.min(1, t * 3)) : 1; const pula = volta ? Math.abs(Math.sin(t * 6)) * 22 : Math.sin(ctx.time * 2.4 + k) * 3;
          const w = 190 * s; const h = 228 * s; const y = CENA.y + CENA.h - 20 - (k % 2) * 14;
          art.shadow(g, f.x, y - 6, 120); g.drawImage(f.img, f.x - w / 2, y - h - Math.max(0, pula), w, h);
        }
        if (aberta < 1) { // cortina
          const w = (CENA.w / 2) * (1 - fx.ease.inOut(aberta)); g.drawImage(pano, CENA.x, CENA.y, w, CENA.h); g.drawImage(pano, CENA.x + CENA.w - w, CENA.y, w, CENA.h);
        }
        g.strokeStyle = '#ffd35c'; g.lineWidth = 12; g.beginPath(); g.roundRect(CENA.x, CENA.y, CENA.w, CENA.h, 30); g.stroke();
        const boa = q && q.options[q.certa].label;
        palco.desenhaPergunta(g, fase === 'assiste' ? (t < nivel.ver ? 'Decore quem está aqui!' : 'Ih, alguém saiu...') : fase === 'revela' ? `Voltou: ${boa}!` : ''); cartasSimples(g); palco.desenhaAtores(g);
      },
    };
    function cartasSimples(g) { const q = palco.q; if (!q) return; for (const o of q.options) { o.em = o.em || o.emoji; o.emoji = undefined; } palco.desenhaCartas(g); for (const o of q.options) o.emoji = o.em; }
  },
};
