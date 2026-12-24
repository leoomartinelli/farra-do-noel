// Siga o mestre: o duende dança uma sequência de setas e todos repetem juntos.
const DIRS = [{ x: 0, y: -1, cor: '#2f7fe0', nome: 'Cima' }, { x: 1, y: 0, cor: '#2fa35a', nome: 'Direita' }, { x: 0, y: 1, cor: '#e5484d', nome: 'Baixo' }, { x: -1, y: 0, cor: '#e39a00', nome: 'Esquerda' }];
const TAMS = [3, 4, 5, 6, 7]; const PASSO = 0.6;

export default {
  id: 'danca-do-duende', name: 'Dança do Duende', emoji: '🕺',
  desc: 'Decore os passos do duende e repita!', howto: 'Setas na mesma ordem',
  category: 'mente', win: 'score', duration: 60, minPlayers: 1,
  controls: { kind: 'dpad' },
  create(ctx) {
    const { art, fx, sfx, W, players } = ctx; const n = players.length; const CX = W / 2;
    const mestre = { slot: 9, name: 'Duende', color: '#37b26c', char: 'duende' };
    const js = players.map((p, i) => ({ p, i, x: CX + (i - (n - 1) / 2) * Math.min(310, 1800 / n), k: 0, erros: 0, erroAqui: false, preso: 0, ult: -1, dir: -1, dt: 9, fim: false, txt: '', esp: 0, solta: 0, botDir: 0 }));
    const seta = [150, 96].map((s) => DIRS.map((d, i) => art.layer(s, s, (g) => {
      g.fillStyle = 'rgba(30,14,50,.35)'; g.beginPath(); g.roundRect(4, 10, s - 8, s - 12, s * 0.24); g.fill(); g.fillStyle = d.cor; g.beginPath(); g.roundRect(4, 2, s - 8, s - 12, s * 0.24); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = s * 0.045; g.stroke();
      g.translate(s / 2, s / 2 - 4); g.rotate((i * Math.PI) / 2); g.fillStyle = '#fff'; const u = s * 0.3; g.beginPath(); g.moveTo(0, -u); g.lineTo(u, 0.05 * u); g.lineTo(u * 0.42, 0.05 * u); g.lineTo(u * 0.42, u * 0.9); g.lineTo(-u * 0.42, u * 0.9); g.lineTo(-u * 0.42, 0.05 * u); g.lineTo(-u, 0.05 * u); g.fill();
    })));
    let rodada = -1; let fase = 'pausa'; let t = 0; let seq = []; let mostrada = -1; let limite = 1; let mult = 1; let acabaram = 0;
    const lerDir = (inp) => { const ax = Math.abs(inp.x); const ay = Math.abs(inp.y); if (Math.max(ax, ay) < 0.4) return -1; return ax > ay ? (inp.x > 0 ? 1 : 3) : inp.y > 0 ? 2 : 0; };
    const nova = () => {
      rodada++; const tam = TAMS[rodada]; mult = rodada === TAMS.length - 1 ? 2 : 1; seq = []; acabaram = 0;
      for (let i = 0; i < tam; i++) { let d; do { d = ctx.randInt(0, 3); } while (i > 1 && d === seq[i - 1] && d === seq[i - 2]); seq.push(d); }
      fase = 'mostra'; t = 0; mostrada = -1; limite = tam * 0.75 + 2.2; if (mult === 2) ctx.say('Último passo! Vale o dobro!', 1200);
      for (const j of js) { j.k = 0; j.erros = 0; j.erroAqui = false; j.preso = 0; j.fim = false; j.txt = ''; j.dir = -1; j.dt = 9; j.esp = ctx.rand(0.3, 0.9); j.solta = 0; }
    };
    return {
      update(dt) {
        t += dt;
        for (const j of js) j.dt += dt;
        if (fase === 'pausa') { if (t > (rodada < 0 ? 0.5 : 1.7)) { if (rodada === TAMS.length - 1) ctx.end('fim'); else nova(); } }
        else if (fase === 'mostra') { const k = Math.floor((t - 0.5) / PASSO); if (k !== mostrada && k >= 0 && k < seq.length) { mostrada = k; sfx('pulo'); } if (t > 0.5 + seq.length * PASSO + 0.1) { fase = 'repete'; t = 0; sfx('vai'); } }
        for (const j of js) {
          const d = lerDir(j.p.input); const nova2 = d >= 0 && d !== j.ult; j.ult = d; j.preso -= dt;
          if (!nova2 || fase !== 'repete' || j.fim || j.preso > 0) continue;
          j.dir = d; j.dt = 0;
          if (d === seq[j.k]) {
            ctx.addScore(j.p, (j.erroAqui ? 4 : 10) * mult); j.k++; j.erroAqui = false; sfx('pega'); fx.burst(j.x, 930, { color: DIRS[d].cor, count: 6, type: 'estrela' });
            if (j.k === seq.length) { j.fim = true; acabaram++; const bonus = Math.round(((j.erros ? 0 : 20) + 20 * Math.max(0, 1 - t / limite)) / 2) * 2 * mult; ctx.addScore(j.p, bonus, j.x, 790); j.txt = j.erros ? 'Conseguiu!' : 'Perfeito!'; sfx('certo'); ctx.vibrate(j.p, 60); fx.burst(j.x, 940, { colors: art.COLORS, count: 20, type: 'confete' }); }
          } else { j.erros++; j.erroAqui = true; j.preso = 0.65; sfx('erro'); ctx.vibrate(j.p, 160); fx.float('Ops!', j.x, 800, '#ff5a5a'); }
        }
        if (fase === 'repete' && (t > limite || (acabaram === n && t > 0.6))) { fase = 'pausa'; t = 0; for (const j of js) if (!j.fim) j.txt = 'Tempo!'; }
      },
      bot(p, inp, dt) {
        const j = js[players.indexOf(p)]; if (j.solta > 0) { j.solta -= dt; if (j.solta <= 0) { inp.x = 0; inp.y = 0; } return; }
        inp.x = 0; inp.y = 0; if (fase !== 'repete' || j.fim || j.preso > 0) return;
        j.esp -= dt; if (j.esp > 0) return;
        const sabe = 0.95 - j.k * 0.035 - (j.i % 3) * 0.02; const d = DIRS[Math.random() < sabe || j.erroAqui && Math.random() < 0.7 ? seq[j.k] : ctx.randInt(0, 3)];
        inp.x = d.x; inp.y = d.y; j.solta = 0.12; j.esp = ctx.rand(0.18, 0.55);
      },
      draw(g) {
        const T = ctx.time; art.background(g, 'palco', T);
        const vez = fase === 'mostra' && mostrada >= 0 && t < 0.5 + seq.length * PASSO; const kk = vez ? ((t - 0.5) % PASSO) / PASSO : 1; const d = vez ? DIRS[seq[mostrada]] : null; const f = vez ? Math.sin(Math.min(1, kk * 1.25) * Math.PI) : 0;
        // faixa de passos: durante a dança só pontinhos; no fim, a resposta
        const m = seq.length; const revela = fase === 'pausa' && rodada >= 0; const lar = Math.min(130, 1100 / Math.max(1, m)); const YF = 210;
        art.panel(g, CX - Math.max(440, (m * lar) / 2 + 60), 144, Math.max(880, m * lar + 120), 132, 44, 'rgba(255,250,240,.95)', mult === 2 ? '#ffc53d' : '#e5484d');
        if (!m) art.text(g, 'Olho no duende!', CX, YF, 62, { color: '#3b1d4a', stroke: null });
        else for (let i = 0; i < m; i++) { const x = CX + (i - (m - 1) / 2) * lar; if (revela) { const e = fx.ease.back(Math.max(0, Math.min(1, t * 5 - i * 0.25))); if (e > 0) g.drawImage(seta[1][seq[i]], x - 48 * e, YF - 46 * e, 96 * e, 96 * e); } else { g.fillStyle = fase === 'mostra' && i <= mostrada ? '#e5484d' : '#d9cfe2'; g.beginPath(); g.arc(x, YF, fase === 'mostra' && i === mostrada ? 26 : 19, 0, 7); g.fill(); art.text(g, i + 1, x, YF + 1, 28, { stroke: null }); } }
        // mestre no tablado
        const px = CX + (d ? d.x * 74 * f : 0); const py = 716 + (d ? (d.y < 0 ? -78 : d.y > 0 ? 0 : -20) * f : Math.sin(T * 5) * 4 - 4); const agacha = d && d.y > 0 ? f * 0.24 : 0;
        g.fillStyle = 'rgba(30,14,50,.35)'; g.beginPath(); g.ellipse(CX, 742, 250, 42, 0, 0, 7); g.fill(); g.fillStyle = '#ffd35c'; g.beginPath(); g.ellipse(CX, 726, 240, 38, 0, 0, 7); g.fill(); g.fillStyle = '#e5484d'; g.beginPath(); g.ellipse(CX, 720, 222, 32, 0, 0, 7); g.fill();
        art.player(g, mestre, px, py, { size: 270, face: d && d.x ? d.x : 1, anim: fase === 'mostra' ? 'idle' : 'win', t: T, angle: d ? d.x * 0.22 * f : 0, sy: 1 - agacha, sx: 1 + agacha * 0.7, shadow: false });
        if (d) { const s = 220 * (0.75 + 0.25 * fx.ease.back(Math.min(1, kk * 4))) * (kk > 0.85 ? (1 - kk) / 0.15 : 1); if (s > 2) for (const l of [-1, 1]) g.drawImage(seta[0][seq[mostrada]], CX + l * 370 - s / 2, 520 - s / 2, s, s); }
        if (fase === 'repete') {
          art.text(g, 'Sua vez!', CX - 420, 470, 84, { color: '#ffe066' }); art.text(g, 'Repita!', CX + 420, 470, 84, { color: '#ffe066' });
          g.fillStyle = '#3b1d4a'; g.beginPath(); g.roundRect(CX - 400, 288, 800, 26, 13); g.fill(); const r = Math.max(0, 1 - t / limite); if (r > 0.02) { g.fillStyle = r > 0.4 ? '#4cd97b' : r > 0.2 ? '#ffc93c' : '#ff6b5e'; g.beginPath(); g.roundRect(CX - 395, 293, 790 * r, 16, 8); g.fill(); }
        } else if (fase === 'mostra') { art.text(g, 'Decore...', CX - 640, 352, 64); art.text(g, `Dança ${rodada + 1} de ${TAMS.length}`, CX + 640, 352, 52); }
        for (const j of js) {
          const e = Math.max(0, 1 - j.dt / 0.28); const s = Math.sin(e * Math.PI); const dj = j.dir >= 0 ? DIRS[j.dir] : null; const tonto = j.preso > 0; const x = j.x + (dj ? dj.x * 40 * s : 0) + (tonto ? Math.sin(T * 45) * 5 : 0); const y = 1050 - (dj && dj.y < 0 ? 46 * s : 0) - (j.fim ? Math.abs(Math.sin(T * 6 + j.i)) * 22 : 0); const ag = dj && dj.y > 0 ? s * 0.22 : 0;
          art.player(g, j.p, x, y, { size: 128, face: dj && dj.x ? dj.x : 1, anim: tonto ? 'hit' : j.fim ? 'win' : fase === 'pausa' && rodada >= 0 ? 'sad' : 'idle', t: T + j.i * 0.2, sy: 1 - ag, sx: 1 + ag * 0.6, angle: dj ? dj.x * 0.18 * s : 0 });
          art.nameTag(g, j.p, j.x, 920);
          if (m && fase !== 'mostra') { const pas = Math.min(34, 270 / m); for (let i = 0; i < m; i++) { g.fillStyle = i < j.k ? '#4cd97b' : 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(j.x + (i - (m - 1) / 2) * pas, 850, i < j.k ? 13 : 10, 0, 7); g.fill(); if (i < j.k) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); } } }
          if (j.txt) art.text(g, j.txt, j.x, 804, 38, { color: j.fim ? '#ffe066' : '#ffd0d0' });
        }
      },
    };
  },
};
