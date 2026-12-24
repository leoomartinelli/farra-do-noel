// Copos e bolinha versão Natal: siga a caixa que esconde o presente.
import { contorna, criaPalco, CORES } from './apoio/palco.js';

const TROCAS = [[3, 5, 0.5], [3, 7, 0.4], [4, 8, 0.36], [5, 10, 0.31]]; // caixas, trocas, segundos por troca
const MOSTRA = 1.5; const BY = 640; // base das caixas

export default {
  id: 'cade-o-presente', name: 'Cadê o Presente?', emoji: '📦',
  desc: 'Siga a caixa certa com os olhos e ache o presente.', howto: 'Toque no número da caixa',
  category: 'reflexo', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'choice', prompt: 'Onde está o presente?', options: ['1', '2', '3'].map((label, i) => ({ label, emoji: '📦', color: CORES[i] })) },
  create(ctx) {
    const { art, fx, sfx, W } = ctx;
    const TW = 230; const TH = 220;
    const tampa = contorna(art, TW, TH, (g) => { // caixa virada de boca para baixo
      const l = g.createLinearGradient(0, 0, TW, 0); l.addColorStop(0, '#ff6b6f'); l.addColorStop(0.5, '#e5484d'); l.addColorStop(1, '#b52f3d');
      g.fillStyle = l; g.beginPath(); g.moveTo(34, 26); g.lineTo(TW - 34, 26); g.lineTo(TW - 10, TH - 4); g.lineTo(10, TH - 4); g.closePath(); g.fill();
      g.fillStyle = '#ffd35c'; g.beginPath(); g.moveTo(TW / 2 - 17, 26); g.lineTo(TW / 2 + 17, 26); g.lineTo(TW / 2 + 22, TH - 4); g.lineTo(TW / 2 - 22, TH - 4); g.fill();
      g.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y] of [[62, 80], [48, 150], [84, 180], [172, 84], [186, 150], [150, 184]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(2, TH - 34, TW - 4, 32, 16); g.fill();
      g.fillStyle = '#ffd35c'; g.beginPath(); g.ellipse(TW / 2 - 26, 18, 28, 15, 0.3, 0, 7); g.ellipse(TW / 2 + 26, 18, 28, 15, -0.3, 0, 7); g.fill(); g.fillStyle = '#e39a00'; g.beginPath(); g.arc(TW / 2, 20, 12, 0, 7); g.fill();
    });
    let caixas = []; let certaId = 0; let trocas = []; let tTroca = 0.4; let feitas = 0;
    const xDe = (pos) => W / 2 + (pos - (caixas.length - 1) / 2) * Math.min(420, 1720 / caixas.length);
    const palco = criaPalco(ctx, {
      rodadas: 4, suspense: 1.4, revela: 1.8, pergunta: { y: 140, h: 120 },
      proxima(i) {
        const [k, nt, d] = TROCAS[i]; tTroca = d; feitas = 0;
        caixas = Array.from({ length: k }, (_, id) => ({ id, pos: id, x: 0, y: 0, z: 0 })); certaId = ctx.randInt(0, k - 1);
        trocas = []; const pos = caixas.map((c) => c.id); let ult = -1; // pos[id] = lugar
        for (let j = 0; j < nt; j++) {
          let a; let b; do { a = ctx.randInt(0, k - 1); b = ctx.randInt(0, k - 1); } while (a === b || a * 10 + b === ult || b * 10 + a === ult || (j === 0 && a !== pos[certaId] && b !== pos[certaId]));
          ult = a * 10 + b; const ia = pos.indexOf(a); const ib = pos.indexOf(b); trocas.push({ ia, ib, a, b }); pos[ia] = b; pos[ib] = a;
        }
        caixas.forEach((c) => { c.x = xDe(c.pos); });
        return {
          titulo: 'Onde está o presente?', msgAssiste: 'Siga a caixa na TV!', assiste: MOSTRA + nt * d + 0.35, pensa: 5, certa: pos[certaId], chanceBot: 0.72 - i * 0.1,
          xs: caixas.map((_, j) => xDe(j)), largura: 400, options: caixas.map((_, j) => ({ label: String(j + 1), emoji: '📦', color: CORES[j] })),
        };
      },
      julga(q, atores) {
        for (const a of atores) { a.ok = a.pick === q.certa; if (a.ok) palco.pontos(a, 100, 20); }
        fx.burst(q.xs[q.certa], BY - 90, { colors: ['#ffd84d', '#fff'], count: 24, type: 'estrela' });
      },
    });
    return {
      update(dt) {
        palco.update(dt); if (palco.fase !== 'assiste') return;
        const t = palco.t - MOSTRA; const j = Math.floor(t / tTroca);
        while (feitas < trocas.length && j > feitas) { const s = trocas[feitas++]; caixas[s.ia].pos = s.b; caixas[s.ib].pos = s.a; }
        if (t >= 0 && j < trocas.length && j >= feitas) { if (trocas[j].som === undefined) { trocas[j].som = 1; sfx('whoosh'); } }
        for (const c of caixas) { c.x = xDe(c.pos); c.y = 0; c.z = 0; }
        if (t >= 0 && feitas < trocas.length) {
          const s = trocas[feitas]; const k = fx.ease.inOut(Math.min(1, Math.max(0, t / tTroca - feitas))); const alto = Math.sin(k * Math.PI);
          const A = caixas[s.ia]; const B = caixas[s.ib]; A.x = xDe(s.a) + (xDe(s.b) - xDe(s.a)) * k; B.x = xDe(s.b) + (xDe(s.a) - xDe(s.b)) * k;
          A.y = alto * 46; A.z = 1; B.y = -alto * 70; B.z = -1;
        }
      },
      bot: palco.bot,
      draw(g) {
        const { fase, t, q } = palco; art.background(g, 'oficina', ctx.time);
        g.fillStyle = 'rgba(40,20,20,.3)'; g.beginPath(); g.roundRect(90, BY - 20, W - 180, 110, 40); g.fill();
        art.platform(g, 100, BY - 30, W - 200, 90, 'madeira');
        if (q) {
          let abre = 0; // quanto as caixas estão levantadas (0..1)
          if (fase === 'assiste') abre = t < MOSTRA - 0.45 ? 1 : Math.max(0, 1 - (t - MOSTRA + 0.45) / 0.3);
          const rev = fase === 'revela'; const sobe = rev ? fx.ease.back(Math.min(1, t * 3)) : 0;
          const mostra = abre > 0 || rev;
          for (let z = -1; z <= 1; z++) for (const c of caixas) {
            if (c.z !== z) continue;
            const certa = c.id === certaId; const up = rev ? (certa ? sobe * 156 : sobe * 30) : abre * 156;
            art.shadow(g, c.x, BY + 8 + c.y * 0.4, 210);
            if (mostra && certa) art.prop(g, 'presente', c.x, BY - 42 - (rev ? Math.abs(Math.sin(t * 5)) * 8 : 0), 108);
            const treme = fase === 'anda' ? Math.sin(t * 38 + c.id * 2) * 3 : 0;
            g.save(); g.translate(c.x + treme, BY + 14 + c.y - up); g.rotate(rev && !certa ? 0.12 * sobe : 0); g.drawImage(tampa, -TW / 2, -TH); g.restore();
          }
          if (fase === 'pergunta' || fase === 'anda' || rev) q.xs.forEach((x, i) => { // plaquinhas com número
            const boa = rev && i === q.certa; const k = fase === 'pergunta' ? Math.max(0, fx.ease.back(Math.min(1, t * 4))) : 1;
            g.fillStyle = q.options[i].color; g.beginPath(); g.arc(x, BY + 52, 40 * k, 0, 7); g.fill(); g.strokeStyle = boa ? '#ffe066' : '#fff'; g.lineWidth = boa ? 12 : 6; g.stroke();
            art.text(g, i + 1, x, BY + 52, 50);
          });
        }
        palco.desenhaPergunta(g, fase === 'assiste' ? (t < MOSTRA ? 'Olho no presente!' : 'Siga a caixa...') : ''); palco.desenhaAtores(g);
      },
    };
  },
};
