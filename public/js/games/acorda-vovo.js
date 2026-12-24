import { contorna } from './apoio/palco.js';

// Reflexo com alarme falso: aperte só quando o vovô abrir os DOIS olhos.
const RODADAS = 6; const JANELA = 1.5;
const FALSOS = ['ronco', 'olho', 'esquilo', 'relogio', 'sonho'];

export default {
  id: 'acorda-vovo', name: 'Acorda, Vovô!', emoji: '👴',
  desc: 'Aperte quando ele abrir os DOIS olhos. Cuidado!', howto: 'Um botão, na hora certa',
  category: 'reflexo', win: 'score', duration: 58, minPlayers: 1,
  controls: { kind: 'button', a: 'BOM DIA, VOVÔ!' },
  create(ctx) {
    const { art, fx, sfx, W, players } = ctx; const n = players.length; const VX = W / 2; const VY = 800;
    const js = players.map((p, i) => ({ p, i, x: VX + (i - (n - 1) / 2) * Math.min(300, 1760 / n), r: -1, cedo: false, pulo: 9, bot: 0, txt: '' }));
    let rodada = -1; let fase = 'pausa'; let t = 0; let fila = []; let falso = null; let ft = 0; let primeiro = null; let ultimo = ''; let mult = 1; const LUGAR_ESQ = 1500;
    const poltrona = contorna(art, 620, 560, (g) => {
      g.fillStyle = '#6b3b22'; g.fillRect(110, 490, 34, 44); g.fillRect(476, 490, 34, 44);
      const l = g.createLinearGradient(0, 0, 0, 500); l.addColorStop(0, '#3f9a72'); l.addColorStop(1, '#246349'); g.fillStyle = l;
      g.beginPath(); g.roundRect(110, 20, 400, 460, 110); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(142, 48, 336, 300, 80); g.fill();
      g.fillStyle = '#2f7d5b'; g.beginPath(); g.roundRect(90, 380, 440, 130, 40); g.fill(); g.fillStyle = '#48a981'; g.beginPath(); g.roundRect(56, 270, 104, 236, 50); g.roundRect(460, 270, 104, 236, 50); g.fill();
      g.fillStyle = '#ffd35c'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(80 + (i % 2) * 460, 330 + Math.floor(i / 2) * 60, 7, 0, 7); g.fill(); }
    });
    // vovô pré-desenhado: [dormindo, acordado]
    const corpo = [0, 1].map((ac) => contorna(art, 440, 330, (g) => {
      g.translate(220, 246);
      if (ac) { g.strokeStyle = '#6f86c9'; g.lineWidth = 44; g.lineCap = 'round'; g.beginPath(); g.moveTo(-84, -156); g.lineTo(-150, -190); g.moveTo(84, -156); g.lineTo(150, -190); g.stroke(); g.fillStyle = '#f3c8a4'; g.beginPath(); g.arc(-168, -204, 27, 0, 7); g.arc(168, -204, 27, 0, 7); g.fill(); }
      g.fillStyle = '#6f86c9'; g.beginPath(); g.roundRect(-104, -210, 208, 230, 84); g.fill(); g.fillStyle = '#8fa4e0'; for (let i = -1; i <= 1; i++) g.fillRect(i * 52 - 6, -170, 12, 176);
      g.fillStyle = '#4c62a5'; g.beginPath(); g.ellipse(-74, 24, 50, 25, 0, 0, 7); g.ellipse(74, 24, 50, 25, 0, 0, 7); g.fill();
      if (!ac) { g.fillStyle = '#f3c8a4'; g.beginPath(); g.arc(-30, -72, 26, 0, 7); g.arc(30, -72, 26, 0, 7); g.fill(); g.strokeStyle = '#43285a'; g.lineWidth = 4; g.stroke(); }
    }));
    const cabeca = [0, 1].map((ac) => contorna(art, 360, 360, (g) => {
      g.translate(180, 200); const T4 = (c) => { g.strokeStyle = c; g.lineWidth = 4; g.stroke(); };
      g.fillStyle = '#f3c8a4'; g.beginPath(); g.arc(-94, 4, 21, 0, 7); g.arc(94, 4, 21, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0, 96, 92, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-92, 22); g.quadraticCurveTo(-104, 126, 0, 134); g.quadraticCurveTo(104, 126, 92, 22); g.quadraticCurveTo(0, 60, -92, 22); g.fill();
      g.fillStyle = 'rgba(255,120,120,.4)'; g.beginPath(); g.arc(-66, 20, 14, 0, 7); g.arc(66, 20, 14, 0, 7); g.fill();
      for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * 32, 44, 38, 17, s * 0.2, 0, 7); g.fill(); T4('#cfc6dd'); }
      g.fillStyle = '#e99a86'; g.beginPath(); g.ellipse(0, 27, 20, 16, 0, 0, 7); g.fill();
      const so = ac ? -44 : -32; g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(-56, so + 6); g.lineTo(-18, so); g.moveTo(56, so + 6); g.lineTo(18, so); g.stroke();
      const pt = ac ? -56 : 8; g.fillStyle = '#e5484d'; g.beginPath(); g.moveTo(-90, -46); g.quadraticCurveTo(-40, -178, 70, -146); g.quadraticCurveTo(142, -122, 134, pt); g.quadraticCurveTo(108, -86, 90, -46); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-102, -70, 204, 36, 18); g.fill(); T4('#cfc6dd'); g.beginPath(); g.arc(134, pt + 6, 24, 0, 7); g.fill();
    }));
    const nova = () => {
      rodada++; fase = 'dorme'; t = 0; falso = null; primeiro = null; mult = rodada === RODADAS - 1 ? 2 : 1; fila = [];
      if (mult === 2) ctx.say('Última! Vale o dobro!', 1100);
      let q = ctx.rand(1.1, 2.4); const nf = rodada === 0 ? 0 : rodada === 1 ? 1 : ctx.pick([0, 1, 1, 2]);
      for (let i = 0; i < nf; i++) { let f; do { f = ctx.pick(FALSOS); } while (f === ultimo); ultimo = f; fila.push({ q, f }); q += 1.15 + ctx.rand(0.3, 1.1); }
      fila.push({ q, f: 'acorda' });
      for (const j of js) { j.r = -1; j.cedo = false; j.txt = ''; j.bot = ctx.rand(0.32, 0.62) + ctx.rand(0.3) * ctx.rand(); j.cai = Math.random() < 0.14 ? ctx.rand(0.3, 0.7) : 9; }
    };
    const olhos = (g, x, y, esq, dir) => { for (const [s, ab] of [[-1, esq], [1, dir]]) { if (ab > 0) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + s * 34, y, 22, 26 * ab, 0, 0, 7); g.fill(); g.strokeStyle = '#3b2a35'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#3b2a35'; g.beginPath(); g.arc(x + s * 34, y + 3, 10 * ab, 0, 7); g.fill(); } else { g.strokeStyle = '#3b2a35'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(x + s * 34, y - 4, 17, 0.35, 2.8); g.stroke(); } } };
    const balao = (g, x, y, w, h, k = 1) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, (w / 2) * k, (h / 2) * k, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x - w * 0.42, y + h * 0.5, 15 * k, 0, 7); g.arc(x - w * 0.52, y + h * 0.72, 9 * k, 0, 7); g.fill(); };
    return {
      update(dt) {
        t += dt; ft += dt; for (const j of js) j.pulo += dt;
        if (fase === 'pausa') { if (t > (rodada < 0 ? 0.6 : 1.5)) { if (rodada === RODADAS - 1) ctx.end('fim'); else nova(); } return; }
        if (fase === 'dorme') {
          if (falso && ft > 1.1) falso = null;
          if (fila.length && t >= fila[0].q) {
            const e = fila.shift(); ft = 0;
            if (e.f === 'acorda') { fase = 'acordou'; t = 0; falso = null; sfx('vai'); fx.shake(5, 0.2); } else { falso = e.f; sfx({ ronco: 'tambor', olho: 'pulo', esquilo: 'whoosh', relogio: 'sino', sonho: 'pega' }[e.f]); }
          }
        }
        let faltam = 0; let algum = false;
        for (const j of js) {
          if (j.cedo) continue; if (j.r >= 0) continue;
          if (j.p.input.aPressed) {
            j.pulo = 0;
            if (fase === 'dorme') { if (t < 0.35) { j.pulo = 9; faltam++; continue; } j.cedo = true; j.txt = 'Cedo demais!'; const perde = Math.min(30, ctx.score(j.p)); if (perde) ctx.addScore(j.p, -perde, j.x, 775); sfx('erro'); ctx.vibrate(j.p, 180); } else {
              j.r = t; algum = true; let v = Math.max(20, 100 - Math.max(0, t - 0.25) * 90); if (!primeiro) { primeiro = j; v += 20; }
              v = Math.round(v / 5) * 5 * mult; ctx.addScore(j.p, v, j.x, 775); j.txt = `${t.toFixed(2).replace('.', ',')}s`; fx.burst(j.x, 960, { colors: [j.p.color, '#ffe066'], count: 14, type: 'estrela' }); ctx.vibrate(j.p, 50);
            }
          } else faltam++;
        }
        if (algum) sfx('certo');
        if (fase === 'acordou' && (t > JANELA || (!faltam && t > 0.5))) { fase = 'pausa'; t = 0; for (const j of js) if (j.r < 0 && !j.cedo) j.txt = 'Cochilou!'; } else if (fase === 'dorme' && !faltam) { fase = 'pausa'; t = 0; falso = null; ctx.say('Shhh... ele ainda dorme!', 1200); }
      },
      bot(p, inp) {
        const j = js[players.indexOf(p)]; inp.a = false; if (j.cedo || j.r >= 0) return;
        if (fase === 'acordou' && t >= j.bot) inp.a = true;
        if (fase === 'dorme' && falso && ft >= j.cai) { inp.a = true; j.cai = 9; }
      },
      draw(g) {
        const T = ctx.time; art.background(g, 'sala', T);
        const acordado = fase === 'acordou' || (fase === 'pausa' && rodada >= 0 && js.some((j) => !j.cedo)); const ressona = Math.sin(T * 2.2); const ronca = falso === 'ronco' ? Math.sin(ft * 9) : 0;
        if (acordado) { const e = fase === 'acordou' ? Math.min(1, t * 5) : 1; g.fillStyle = 'rgba(255,226,120,.5)'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + T * 0.3; const r = (i % 2 ? 300 : 470) * e; g.lineTo(VX + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.8); } g.fill(); }
        const dy = acordado && fase === 'acordou' ? -Math.sin(Math.min(1, t * 4) * Math.PI) * 50 : ressona * 3 + ronca * 8;
        g.drawImage(poltrona, VX - 310, VY - 540);
        const respira = 1 + (acordado ? 0 : ressona * 0.012); const v = acordado ? 1 : 0;
        g.save(); g.translate(VX, VY - 6 + dy); g.save(); g.scale(1, respira); g.drawImage(corpo[v], -220, -300); g.restore(); // vovô
        g.translate(0, -316); g.rotate(acordado ? 0 : 0.1 + ressona * 0.02); g.drawImage(cabeca[v], -180, -200);
        g.fillStyle = '#c95058'; g.beginPath(); g.ellipse(0, 74, acordado ? 28 : 13 + ronca * 6, acordado ? 21 : 9 + Math.max(0, ressona) * 6 + Math.max(0, ronca) * 11, 0, 0, 7); g.fill();
        const espia = falso === 'olho' ? Math.min(1, Math.sin(Math.min(1, ft / 1.05) * Math.PI) * 2) : 0; olhos(g, 0, -8, acordado ? 1 : espia > 0.08 ? espia : 0, acordado ? 1 : 0);
        g.restore();
        if (acordado) { const k = fx.ease.back(fase === 'acordou' ? Math.min(1, t * 6) : 1); art.panel(g, VX + 200, 236, 440 * k, 116, 50, '#fff', '#e5484d'); if (k > 0.8) art.text(g, 'ACORDEI!', VX + 200 + 220 * k, 296, 72, { color: '#e5484d', stroke: null }); } else if (rodada >= 0) {
          for (let i = 0; i < 3; i++) { const z = (T * 0.45 + i / 3) % 1; const s = falso === 'ronco' ? 88 : 52; art.text(g, falso === 'ronco' ? 'RONC' : 'Z', VX - 180 - z * 190, 420 - z * 180, s, { color: '#cfe3ff', alpha: Math.sin(z * Math.PI) }); }
          if (falso === 'sonho') { const k = Math.max(0, fx.ease.back(Math.min(1, ft * 4))); balao(g, VX + 380, 300, 290, 170, k); art.prop(g, 'peru', VX + 380, 300, 120 * Math.max(0.01, k), { angle: Math.sin(ft * 6) * 0.1 }); }
          if (falso === 'olho') art.text(g, 'Hmm?', VX + 230, 330, 64, { color: '#ffe9b0' });
          if (falso === 'esquilo') { const x = 260 + (ft / 1.1) * (LUGAR_ESQ - 260); art.prop(g, 'esquilo', x, 740 - Math.abs(Math.sin(ft * 13)) * 60, 130); }
        }
        const rel = falso === 'relogio'; art.prop(g, 'relogio', 250, 498, rel ? 190 : 150, { angle: rel ? Math.sin(ft * 36) * 0.18 : 0 }); if (rel) art.text(g, 'TRIIIM!', 260, 370, 66, { color: '#ffe066' });
        const q = Math.max(0, rodada) + 1; g.fillStyle = mult === 2 ? '#ffc53d' : '#e5484d'; g.beginPath(); g.roundRect(60, 150, mult === 2 ? 400 : 250, 60, 30); g.fill(); art.text(g, mult === 2 ? 'ÚLTIMA! Em dobro' : `Rodada ${q} de ${RODADAS}`, mult === 2 ? 260 : 185, 181, mult === 2 ? 42 : 33, { color: mult === 2 ? '#3b1d4a' : '#fff', stroke: null });
        for (const j of js) {
          const k = Math.min(1, j.pulo / 0.4); const pu = Math.sin(k * Math.PI) * (j.cedo ? 14 : 60); const tr = falso && !j.cedo ? Math.sin(T * 50 + j.i) * 1.5 : 0;
          if (pu > 0) art.shadow(g, j.x, 1045, 70);
          art.player(g, j.p, j.x + tr, 1045 - pu, { size: 130, face: j.x < VX ? 1 : -1, anim: j.cedo ? 'sad' : j.r >= 0 ? 'win' : 'idle', t: T + j.i * 0.3, sy: 1 + pu * 0.002, shadow: pu <= 0 });
          art.nameTag(g, j.p, j.x, 915 - pu);
          if (j.txt) art.text(g, j.txt, j.x, 846 - pu, j === primeiro ? 46 : 36, { color: j.cedo ? '#ffc9c9' : j === primeiro ? '#ffe066' : '#fff' });
        }
      },
    };
  },
};
