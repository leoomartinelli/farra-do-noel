// Ritmo com um botão: toque quando o sininho passa na argola da sua raia.
const ARO = 430; const VEL = 640; const BOM = 0.13; const OTIMO = 0.06; const ATRASO = 0.04; // compensa Wi-Fi

function partitura(ctx) { // compassos de 4 tempos; 1 = nota, 'd' = duas rápidas
  const FACIL = [[1, 0, 1, 0], [1, 0, 1, 1], [1, 1, 1, 0]]; const MEDIO = [[1, 1, 1, 1], [1, 'd', 1, 0], [1, 1, 'd', 1], ['d', 1, 0, 1]]; const DIFICIL = [['d', 1, 'd', 1], [1, 'd', 'd', 1], ['d', 'd', 1, 1], [1, 'd', 1, 'd']];
  const plano = [FACIL, FACIL, FACIL, MEDIO, MEDIO, MEDIO, MEDIO, DIFICIL, DIFICIL, DIFICIL, DIFICIL, MEDIO, DIFICIL, MEDIO];
  const notas = []; const batidas = []; let t = 2.6;
  plano.forEach((nivel, c) => {
    const tempo = 0.62 - c * 0.008; const comp = ctx.pick(nivel); const ouro = c >= plano.length - 3;
    comp.forEach((v, i) => { batidas.push(t); if (v) notas.push({ t, ouro }); if (v === 'd') notas.push({ t: t + tempo / 2, ouro }); t += tempo; });
  });
  notas.push({ t, ouro: true, fim: true }); batidas.push(t);
  return { notas, batidas, fim: t + 1 };
}

export default {
  id: 'coral-dos-sininhos', name: 'Coral dos Sininhos', emoji: '🔔',
  desc: 'Toque quando o sininho entrar na argola!', howto: 'Um botão, no ritmo',
  category: 'reflexo', win: 'score', duration: 40, minPlayers: 1,
  controls: { kind: 'button', a: 'TOCAR!' },
  create(ctx) {
    const { art, fx, sfx, W, players } = ctx; const n = players.length;
    const { notas, batidas, fim } = partitura(ctx);
    const LH = Math.min(190, 900 / n); const Y0 = 600 - (n * LH) / 2; const TAM = Math.min(125, LH * 0.64); const R = Math.min(48, LH * 0.32);
    const rs = players.map((p, i) => ({ p, i, y: Y0 + (i + 0.5) * LH, prox: 0, res: new Array(notas.length).fill(0), combo: 0, aro: 9, cor: '#fff', pulo: 9, triste: 0, txt: '', txtCor: '#fff', txtT: 9 }));
    const raias = art.layer(W, 1080, (g) => {
      for (const r of rs) {
        const y = r.y - LH / 2 + 5; g.fillStyle = 'rgba(28,18,58,.62)'; g.beginPath(); g.roundRect(24, y, W - 48, LH - 10, 30); g.fill();
        g.fillStyle = r.p.color; g.globalAlpha = 0.28; g.beginPath(); g.roundRect(24, y, 226, LH - 10, 30); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 6; g.beginPath(); g.moveTo(ARO + R + 14, r.y); g.lineTo(W - 40, r.y); g.stroke();
      }
    });
    let bat = 0; let dourado = false; let pulsa = 1; let somT = 0;
    const ouroT = notas.find((q) => q.ouro).t;
    const diz = (r, txt, cor) => { r.txt = txt; r.txtCor = cor; r.txtT = 0; };
    const passou = (r) => { r.res[r.prox] = -1; r.prox++; if (r.combo > 4) diz(r, 'Perdeu!', '#ffd0d0'); r.combo = 0; };
    return {
      update(dt) {
        const t = ctx.time; pulsa += dt; somT -= dt;
        while (bat < batidas.length && t >= batidas[bat]) { sfx('tambor'); bat++; pulsa = 0; }
        if (!dourado && t > ouroT - 1.6) { dourado = true; ctx.say('Grande final! Vale o dobro!', 1300); }
        const tj = t - ATRASO;
        for (const r of rs) {
          r.aro += dt; r.txtT += dt; r.pulo += dt; r.triste -= dt;
          while (r.prox < notas.length && tj > notas[r.prox].t + BOM) passou(r);
          if (!r.p.input.aPressed) continue;
          r.aro = 0; const nt = notas[r.prox]; const e = nt ? Math.abs(tj - nt.t) : 9;
          if (e <= BOM) {
            const oti = e <= OTIMO; r.combo++; r.res[r.prox] = 1; r.prox++; r.pulo = 0; r.cor = oti ? '#ffe066' : '#8ff0b0';
            const v = ((oti ? 10 : 6) + Math.min(5, Math.floor(r.combo / 5))) * (nt.ouro ? 2 : 1); ctx.addScore(r.p, v);
            diz(r, oti ? 'Perfeito!' : 'Bom!', oti ? '#ffe066' : '#8ff0b0'); fx.burst(ARO, r.y, { colors: [r.p.color, '#ffe066', '#fff'], count: oti ? 12 : 6, type: 'estrela', speed: 260 });
            if (somT <= 0) { sfx('sino'); somT = 0.04; } ctx.vibrate(r.p, 25);
          } else if (t > 1) { r.combo = 0; r.cor = '#ff7a7a'; r.triste = 0.35; if (ctx.score(r.p) >= 5) ctx.addScore(r.p, -5); diz(r, 'Ops!', '#ffb0b0'); }
        }
        if (t > fim) ctx.end('fim');
      },
      bot(p, inp) {
        const r = rs[players.indexOf(p)]; inp.a = false; const nt = notas[r.prox]; if (!nt) return;
        if (r.alvo !== r.prox) { r.alvo = r.prox; r.mira = Math.random() < 0.13 ? 9 : (ctx.rand() + ctx.rand() + ctx.rand() - 1.5) * (0.13 + (r.i % 3) * 0.03); }
        if (r.mira < 5 && ctx.time - ATRASO >= nt.t + r.mira) { inp.a = true; r.mira = 9; }
      },
      draw(g) {
        const t = ctx.time; art.background(g, 'palco', t); g.drawImage(raias, 0, 0);
        const bate = Math.max(0, 1 - pulsa * 4);
        for (const r of rs) {
          const ac = Math.max(0, 1 - r.aro * 5); // argola
          g.fillStyle = r.p.color; g.globalAlpha = 0.35 + ac * 0.4; g.beginPath(); g.arc(ARO, r.y, R + 10 + bate * 5, 0, 7); g.fill(); g.globalAlpha = 1;
          g.strokeStyle = ac > 0 ? r.cor : '#fff'; g.lineWidth = 9 + ac * 6; g.beginPath(); g.arc(ARO, r.y, R + 10 + bate * 5 + ac * 10, 0, 7); g.stroke();
          for (let k = r.prox; k < notas.length; k++) {
            const nt = notas[k]; const x = ARO + (nt.t + ATRASO * 0.5 - t) * VEL; if (x > W + 60) break; if (r.res[k]) continue;
            const s = nt.fim ? 1.25 : 1; g.fillStyle = nt.ouro ? '#ffcf3f' : r.p.color; g.beginPath(); g.arc(x, r.y, R * s, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
            art.prop(g, 'sino', x, r.y, R * 1.35 * s, { angle: Math.sin(t * 9 + k) * 0.18 });
          }
          const k = Math.min(1, r.pulo / 0.28); const dy = Math.sin(k * Math.PI) * LH * 0.1; const pe = r.y + LH / 2 - 14;
          art.player(g, r.p, 138, pe - dy, { size: TAM, face: 1, anim: r.triste > 0 ? 'hit' : r.combo >= 8 ? 'win' : 'idle', t: t + r.i * 0.2, sy: 1 + bate * 0.05 + (1 - k) * 0.08, sx: 1 - bate * 0.03 });
          art.nameTag(g, r.p, 138, pe - dy - TAM);
          if (r.combo > 2) art.text(g, 'x' + r.combo, 290, r.y, 42, { color: '#ffe066' });
          if (r.txtT < 0.4) art.text(g, r.txt, ARO, r.y - Math.min(1, r.txtT * 8) * 10, 36, { color: r.txtCor });
        }
      },
    };
  },
};
