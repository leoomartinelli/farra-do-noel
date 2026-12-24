// Apoio dos jogos de escolha: perguntas, respostas secretas, personagens que andam até a opção e suspense.
// Não é um minijogo (fica em subpasta para não ser carregado como tal).
export const CORES = ['#e5484d', '#2f7fe0', '#e39a00', '#2fa35a', '#9a55d6', '#e0662a'];
const TINTA = '#3b1d4a';

let medidor = null;
/** Pré-desenha com contorno escuro, no mesmo traço dos personagens. Só no create(). */
export function contorna(art, w, h, desenha, r = 5) {
  const k = Math.min((w - 2 * r) / w, (h - 2 * r) / h);
  const cor = art.layer(w, h, (g) => { g.translate((w - w * k) / 2, h - h * k - r); g.scale(k, k); desenha(g); });
  const sombra = art.layer(w, h, (g) => { g.drawImage(cor, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43285a'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(sombra, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(cor, 0, 0); });
}
/** Quebra e encolhe o texto até caber. Chame uma vez por pergunta, nunca por quadro. */
export function encaixa(art, texto, maxW, maxLinhas, size, min = 30) {
  if (!medidor) art.layer(8, 8, (q) => { medidor = q; });
  const palavras = String(texto).split(' ');
  for (let s = size; ; s -= 4) {
    medidor.font = `800 ${s}px ${art.FONT}`;
    const linhas = []; let atual = ''; let larga = false;
    for (const p of palavras) {
      const teste = atual ? atual + ' ' + p : p;
      if (atual && medidor.measureText(teste).width * 1.05 > maxW) { linhas.push(atual); atual = p; } else atual = teste;
      if (medidor.measureText(atual).width * 1.05 > maxW) larga = true;
    }
    linhas.push(atual);
    if ((!larga && linhas.length <= maxLinhas) || s - 4 < min) return { size: s, linhas };
  }
}
export function escreve(g, art, bloco, x, y, o) {
  const h = bloco.size * 1.12; const y0 = y - ((bloco.linhas.length - 1) * h) / 2;
  for (let i = 0; i < bloco.linhas.length; i++) art.text(g, bloco.linhas[i], x, y0 + i * h, bloco.size, o);
}

/**
 * o: { rodadas, intro, suspense, revela, cartas:{y,h,maxW}, pergunta:{y,h}, nomeRodada,
 *      proxima(i, ultima) -> q, julga(q, atores, mult), aoAssistir(q), aoPerguntar(q) }
 * q: { titulo, options:[{label, emoji, color, rotulo?}], certa?, pensa, assiste?, prompt?, chanceBot?, pesos?, xs?, largura? }
 * fases: 'intro' → 'assiste' → 'pergunta' → 'anda' → 'revela'
 */
export function criaPalco(ctx, o) {
  const { art, fx, sfx, W, players } = ctx;
  const n = players.length; const TAM = 122;
  const cartas = { y: 380, h: 260, maxW: 430, ...o.cartas }; const perg = { y: 140, h: 170, ...o.pergunta };
  const chao = o.chao || 1040;
  const atores = players.map((p, i) => {
    const x = W / 2 + (i - (n - 1) / 2) * Math.min(300, 1760 / n);
    return { p, i, x, y: chao, casaX: x, casaY: chao, tx: x, ty: chao, vel: 0, face: x < W / 2 ? 1 : -1, pick: -1, em: 0, ok: null, pulo: 9, fuma: 0, botT: 0, botPick: 0, andando: false, nome: 0 };
  });
  const S = {
    atores, fase: 'intro', t: 0, rodada: -1, q: null, ultima: false, mult: 1, TAM,
  };
  let tambor = 0; let txtPerg = null; let txtCartas = []; let restante = 1; let discos = []; const ordem = atores.slice();
  const casa = (a) => vaiPara(a, a.casaX, a.casaY);
  function vaiPara(a, x, y) { a.tx = x; a.ty = y; a.vel = Math.max(420, Math.hypot(x - a.x, y - a.y) / 0.75); }
  const fase = (f) => { S.fase = f; S.t = 0; };
  const larg = (q) => q.largura || Math.min(cartas.maxW, 1840 / q.options.length - 26);
  function proxima() {
    S.rodada++; S.ultima = S.rodada === o.rodadas - 1; S.mult = S.ultima ? 2 : 1;
    const q = S.q = o.proxima(S.rodada, S.ultima);
    const w = larg(q); const k = q.options.length;
    q.xs = q.xs || q.options.map((_, i) => W / 2 + (i - (k - 1) / 2) * (w + 26));
    q.options.forEach((op, i) => { op.color = op.color || CORES[i % 6]; });
    txtPerg = encaixa(art, q.titulo, 1500, 1, 66, 50); if (txtPerg.linhas.length > 1) txtPerg = encaixa(art, q.titulo, 1480, 2, 66, 40);
    txtCartas = q.options.map((op) => encaixa(art, op.rotulo ?? op.label, w - 44, op.emoji ? 2 : 3, String(op.label).length < 4 ? 100 : 54, 30));
    for (const a of atores) { a.pick = -1; a.ok = null; a.pulo = 9; a.fuma = 0; a.nome = 0; casa(a); }
    discos = [];
    if (q.assiste) { fase('assiste'); ctx.setLayout(null, { kind: 'espera', msg: q.msgAssiste || 'Olhe para a TV!' }); o.aoAssistir && o.aoAssistir(q); } else pergunta();
    if (S.ultima) sfx('sino');
  }
  function pergunta() {
    const q = S.q; fase('pergunta'); restante = 1;
    ctx.setLayout(null, { kind: 'choice', prompt: q.prompt || q.titulo, options: q.options.map(({ label, emoji, color }) => ({ label, emoji, color })) });
    for (const a of atores) { // robô: já decide o que e quando vai responder
      a.botT = q.pensa * ctx.rand(0.18, 0.78) + (Math.random() < 0.05 ? q.pensa : 0);
      if (q.pesos) { let r = Math.random() * q.pesos.reduce((x, y) => x + y, 0); a.botPick = q.pesos.findIndex((v) => (r -= v) <= 0); if (a.botPick < 0) a.botPick = 0; } else if (q.certa >= 0 && Math.random() < (q.chanceBot ?? 0.5)) a.botPick = q.certa; else a.botPick = ctx.randInt(0, q.options.length - 1);
    }
    sfx('whoosh'); o.aoPerguntar && o.aoPerguntar(q);
  }
  function anda() {
    fase('anda'); tambor = 0; ctx.setLayout(null, { kind: 'espera', msg: 'Olhe para a TV!' });
    // todos numa fila só, agrupados embaixo da própria opção: ninguém fica escondido
    const q = S.q; const grupos = q.options.map((_, c) => ({ c, x: q.xs[c], g: atores.filter((a) => a.pick === c) })).filter((k) => k.g.length);
    for (const a of atores) if (a.pick < 0) grupos.push({ c: -1, x: a.casaX, g: [a] });
    grupos.sort((a, b) => a.x - b.x);
    let borda = -60;
    for (const k of grupos) { k.passo = k.g.length > 3 ? 116 : 134; k.meia = ((k.g.length - 1) * k.passo) / 2; k.x = Math.max(k.x, borda + 158 + k.meia); borda = k.x + k.meia; }
    borda = W + 60;
    for (let i = grupos.length - 1; i >= 0; i--) { const k = grupos[i]; k.x = Math.min(k.x, borda - 158 - k.meia); borda = k.x - k.meia; }
    let ant = -999; let alto = false; discos = grupos.filter((k) => k.c >= 0);
    for (const k of grupos) k.g.forEach((a, m) => { const x = k.x - k.meia + m * k.passo; alto = x - ant < 250 && !alto; ant = x; a.nome = alto ? 44 : 0; vaiPara(a, x, chao); });
  }
  S.update = (dt) => {
    S.t += dt; const q = S.q;
    for (const a of atores) {
      const dx = a.tx - a.x; const dy = a.ty - a.y; const d = Math.hypot(dx, dy); const passo = a.vel * dt;
      a.pulo += dt;
      if (d <= passo || d < 1) { if (a.andando) { a.andando = false; a.face = a.x < W / 2 ? 1 : -1; } a.x = a.tx; a.y = a.ty; } else { a.x += (dx / d) * passo; a.y += (dy / d) * passo; a.andando = true; if (Math.abs(dx) > 4) a.face = dx < 0 ? -1 : 1; }
    }
    if (S.fase === 'intro') { if (S.t > (o.intro ?? 0.5)) proxima(); return; }
    if (S.fase === 'assiste') { if (S.t >= q.assiste) pergunta(); return; }
    if (S.fase === 'pergunta') {
      let todos = true; restante = Math.max(0, 1 - S.t / q.pensa);
      for (const a of atores) {
        const c = a.p.input.choice;
        if (a.pick < 0 && c >= 0 && c < q.options.length) {
          a.pick = c; a.em = S.t; a.pulo = 0; sfx('pega'); ctx.vibrate(a.p, 40);
          fx.burst(a.x, a.y - 80, { color: a.p.color, count: 8, type: 'estrela' });
          ctx.setLayout(a.p, { kind: 'espera', msg: 'Anotado! Olhe a TV' });
        }
        if (a.pick < 0) todos = false;
      }
      if (S.t >= q.pensa || (todos && S.t > 0.6 && atores.every((a) => a.pulo > 0.35))) anda();
      return;
    }
    if (S.fase === 'anda') {
      tambor -= dt; if (tambor <= 0) { tambor = 0.22; sfx('tambor'); }
      if (S.t >= (o.suspense ?? 1.5)) {
        fase('revela'); o.julga(q, atores, S.mult);
        let algum = false;
        for (const a of atores) if (a.ok) { algum = true; a.pulo = 0; ctx.vibrate(a.p, 80); fx.burst(a.x, a.y - 70, { colors: [a.p.color, '#ffd84d', '#ffffff'], count: 14, type: 'confete' }); }
        sfx(algum ? 'certo' : 'erro');
      }
      return;
    }
    if (S.t >= (q.revela || o.revela || 2.5)) { if (S.ultima) ctx.end('fim'); else proxima(); }
  };
  S.bot = (p, inp) => { const a = atores.find((k) => k.p === p); if (S.fase === 'pergunta' && a.pick < 0 && S.t >= a.botT) inp.choice = a.botPick; };
  /** pontos certos: valor cheio + bônus de rapidez */
  S.pontos = (a, base, bonus = 0) => {
    const v = Math.round((base + bonus * Math.max(0, 1 - a.em / S.q.pensa)) * S.mult / 5) * 5;
    ctx.addScore(a.p, v, a.x, a.y - 200 - a.nome * 1.5); return v;
  };
  S.desenhaPergunta = (g, texto) => {
    const cx = W / 2; const w = 1620; const { y, h } = perg;
    const nova = S.fase === 'assiste' || S.fase === 'pergunta' ? Math.min(1, S.t * 5) : 1; const e = S.fase === 'pergunta' && S.q.assiste ? 1 : fx.ease.back(nova);
    g.save(); g.translate(cx, y + h / 2); g.scale(0.9 + 0.1 * e, 0.9 + 0.1 * e);
    g.fillStyle = 'rgba(30,14,50,.25)'; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 10, w, h, 40); g.fill();
    art.panel(g, -w / 2, -h / 2, w, h, 40, '#fffaf0', S.ultima ? '#ffc53d' : '#e5484d');
    if (texto || !txtPerg) art.text(g, texto || 'Preparados?', 0, 6, 62, { color: TINTA, stroke: null });
    else escreve(g, art, txtPerg, 0, 6, { color: TINTA, stroke: null });
    g.restore();
    if (S.rodada >= 0) { // etiqueta da rodada
      const ult = S.ultima; const tw = ult ? 420 : 210;
      g.fillStyle = ult ? '#ffc53d' : '#e5484d'; g.beginPath(); g.roundRect(cx + w / 2 - tw - 24, y + h - 20, tw, 50, 25); g.fill();
      art.text(g, ult ? 'ÚLTIMA! Vale o dobro' : `${S.rodada + 1} de ${o.rodadas}`, cx + w / 2 - tw / 2 - 24, y + h + 5, 32, { color: ult ? TINTA : '#fff', stroke: null });
    }
    if (S.fase === 'pergunta') { // tempo da pergunta
      const bw = w - 520; const x = cx - w / 2 + 40; const by = y + h - 8;
      g.fillStyle = '#3b1d4a'; g.beginPath(); g.roundRect(x, by, bw, 26, 13); g.fill();
      if (restante > 0.02) { g.fillStyle = restante > 0.5 ? '#4cd97b' : restante > 0.22 ? '#ffc93c' : '#ff6b5e'; g.beginPath(); g.roundRect(x + 5, by + 5, Math.max(16, (bw - 10) * restante), 16, 8); g.fill(); }
    }
  };
  S.desenhaCartas = (g, certas) => { // certas: função(i) usada na revelação
    const q = S.q; if (!q || S.fase === 'intro' || S.fase === 'assiste') return;
    const w = larg(q); const { y, h } = cartas;
    for (let i = 0; i < q.options.length; i++) {
      const op = q.options[i]; let k = S.fase === 'pergunta' ? fx.ease.back(Math.max(0, Math.min(1, (S.t - i * 0.06) * 4.5))) : 1; let al = 1; let boa = false;
      if (S.fase === 'anda') k = 1 + Math.sin(S.t * 14 + i * 1.6) * 0.015;
      if (S.fase === 'revela') { boa = certas ? certas(i) : i === q.certa; if (boa) k = 1.05 + Math.sin(S.t * 8) * 0.02; else { k = 0.93; al = 0.42; } }
      if (k <= 0.01) continue;
      g.save(); g.globalAlpha = al; g.translate(q.xs[i], y + h / 2); g.scale(k, k);
      g.fillStyle = 'rgba(30,14,50,.3)'; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 12, w, h, 34); g.fill();
      g.fillStyle = op.color; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 34); g.fill();
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(-w / 2 + 10, -h / 2 + 10, w - 20, h * 0.36, 26); g.fill();
      g.strokeStyle = boa ? '#ffe066' : '#ffffff'; g.lineWidth = boa ? 14 : 7; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 34); g.stroke();
      if (op.emoji) { art.text(g, op.emoji, 0, -h * 0.2, Math.round(h * 0.36), { stroke: null }); escreve(g, art, txtCartas[i], 0, h * 0.24); } else escreve(g, art, txtCartas[i], 0, 4);
      if (boa) { selo(g, w / 2 - 16, -h / 2 + 10, 34, '#2fa35a'); }
      g.restore();
    }
  };
  function selo(g, x, y, r, cor) {
    g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.moveTo(x - r * 0.42, y); g.lineTo(x - r * 0.08, y + r * 0.36); g.lineTo(x + r * 0.46, y - r * 0.32); g.stroke();
  }
  S.selo = selo;
  S.desenhaAtores = (g, extra) => {
    ordem.sort((a, b) => a.y - b.y || a.i - b.i);
    if (S.fase === 'anda' || S.fase === 'revela') for (const k of discos) { // tapete da cor da opção
      const e = S.fase === 'anda' ? Math.min(1, S.t * 2) : 1; g.fillStyle = S.q.options[k.c].color; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(k.x, chao - 4, (k.meia + 74) * e, 27 * e, 0, 0, 7); g.fill(); g.stroke();
    }
    for (const a of ordem) {
      const t = S.t; const rev = S.fase === 'revela'; let dy = 0; let sx = 1; let sy = 1; let anim = a.andando ? 'run' : 'idle';
      if (a.pulo < 0.4) { const k = a.pulo / 0.4; dy = Math.sin(k * Math.PI) * 46; sy = 1 + Math.sin(k * Math.PI) * 0.1; sx = 2 - sy; }
      if (rev && a.ok) { anim = 'win'; dy = Math.abs(Math.sin(t * 6 + a.i)) * 34; } else if (rev && a.ok === false) { anim = 'sad'; sy = 0.95; sx = 1.05; }
      if (dy > 0) art.shadow(g, a.x, a.y, TAM * 0.55);
      art.player(g, a.p, a.x, a.y - dy, { size: TAM, face: a.face, anim, t: ctx.time + a.i * 0.37, sx, sy, shadow: dy <= 0 });
      if (extra) extra(a, dy);
      art.nameTag(g, a.p, a.x, a.y - dy - TAM - (S.fase === 'pergunta' ? 0 : a.nome || 0));
      if (S.fase === 'pergunta' && !a.andando) { // já respondeu? (sem mostrar o quê)
        const by = a.y - TAM - 74 - dy;
        if (a.pick >= 0) selo(g, a.x, by, 26, '#2fa35a');
        else {
          g.fillStyle = '#fff'; g.beginPath(); g.roundRect(a.x - 42, by - 22, 84, 44, 22); g.fill();
          g.fillStyle = '#7a6a8c'; for (let d = 0; d < 3; d++) { g.beginPath(); g.arc(a.x - 20 + d * 20, by + Math.sin(ctx.time * 7 - d * 0.8 + a.i) * 5, 6, 0, 7); g.fill(); }
        }
      } else if ((S.fase === 'anda' || rev) && a.pick < 0) art.text(g, 'Zzz...', a.x, a.y - TAM - 74 - a.nome, 44, {});
    }
  };
  ctx.setLayout(null, { kind: 'espera', msg: 'Prepare-se! Olhe para a TV' });
  return S;
}
