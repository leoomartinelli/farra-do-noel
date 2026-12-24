// Folha de bingo no celular. A TV manda o estado; aqui a marca aparece na hora do toque e é confirmada depois.
const LETRAS = 'BINGO'.split('');
export function criaBingo({ h, botao, enviar, vibrar, souLider, confete }) {
  const raiz = h('div', 'bingo'); const alto = h('div', 'bg-alto'); const folha = h('div', 'bg-folha'); const pe = h('div', 'bg-pe'); const grito = h('div', 'bg-grito');
  const cab = h('div', 'bg-cab'); LETRAS.forEach((l, i) => cab.appendChild(h('b', 'bg-l' + i, l))); const grade = h('div', 'bg-grade'); folha.appendChild(cab); folha.appendChild(grade);
  [alto, folha, pe, grito].forEach((e) => raiz.appendChild(e));
  let s = null; let marcas = new Set(); let fid = null; let assina = ''; let pediuTroca = 0; let errou = 0;
  const pede = (q, c) => enviar({ t: 'ev', k: 'bingo', v: { q, c } });
  const casas = Array.from({ length: 25 }, (_, i) => {
    const b = h('div', 'bg-casa' + (i === 12 ? ' livre' : '')); b.setAttribute('role', 'button'); grade.appendChild(b);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (!s || i === 12 || marcas.has(i) || (s.fase !== 'sorteio' && s.fase !== 'festa')) return;
      if (s.saidas.indexOf(s.folha[i]) < 0) { b.classList.remove('nao'); void b.offsetWidth; b.classList.add('nao'); vibrar([30, 40, 30]); if (Date.now() - errou > 900) { errou = Date.now(); pede('erro'); } return; } // esse número ainda não saiu
      if (pede('marca', i)) { marcas.add(i); vibrar(25); pinta(); }
    });
    return b;
  });
  const nome = (n) => LETRAS[Math.floor((n - 1) / 15)] + ' ' + n;
  function pinta() {
    const u = s.saidas.length;
    casas.forEach((b, i) => {
      const n = s.folha[i]; const t = i === 12 ? '★' : String(n); if (b._t !== t) { b._t = t; b.textContent = t; }
      const saiu = s.saidas.indexOf(n); b.classList.toggle('sim', i !== 12 && marcas.has(i)); b.classList.toggle('ouro', !!s.venceu && s.venceu.indexOf(i) >= 0);
      b.classList.toggle('dica', s.ajuda && s.fase === 'sorteio' && saiu >= 0 && saiu < u - 1 && !marcas.has(i)); // passou batido: brilha a partir da bola seguinte
    });
  }
  function monta() {
    const lider = souLider(); const a = s.fase + '|' + s.pronto + '|' + s.saidas.length + '|' + s.vale + '|' + s.faltam + '|' + lider + '|' + s.espera + '|' + (s.nomes || []).join() + '|' + !!s.venceu + '|' + !!s.pode; if (a === assina) return; assina = a;
    alto.textContent = ''; pe.textContent = ''; grito.textContent = ''; grito.className = 'bg-grito';
    if (s.fase === 'entrega') alto.appendChild(h('p', 'bg-titulo', 'Sua folha chegou!'));
    if (s.fase === 'escolha') {
      alto.appendChild(h('p', 'bg-titulo', s.pronto ? 'Folha da sorte escolhida!' : 'É a sua folha da sorte?'));
      if (!s.pronto) {
        pe.appendChild(botao('bg-troca', 'Não quero, troca!', () => { if (Date.now() - pediuTroca < 350) return; pediuTroca = Date.now(); vibrar(15); pede('troca'); }));
        pe.appendChild(botao('grande', 'É essa!', () => { vibrar([20, 30, 60]); pede('pronto'); }));
      } else {
        pe.appendChild(h('p', 'nota', s.espera ? 'Esperando mais ' + s.espera + (s.espera > 1 ? ' pessoas' : ' pessoa') : 'Vai começar!')); pe.appendChild(botao('leve', 'Mudei de ideia', () => pede('volta')));
        if (lider && s.espera) pe.appendChild(botao('leve', 'Começar já', () => enviar({ t: 'ev', k: 'start' })));
      }
    }
    if (s.fase === 'sorteio' || s.fase === 'festa') {
      const u = s.saidas.length; const n = s.saidas[u - 1]; const bola = h('div', 'bg-bola' + (n ? ' bg-l' + Math.floor((n - 1) / 15) : ''), n ? nome(n) : 'Atenção…'); alto.appendChild(bola);
      const antes = h('div', 'bg-antes'); s.saidas.slice(-4, -1).reverse().forEach((x) => antes.appendChild(h('span', 'bg-l' + Math.floor((x - 1) / 15), nome(x)))); alto.appendChild(antes);
      if (s.pode) pe.appendChild(botao('bg-bingo', 'BINGO!', () => { vibrar([60, 40, 120]); pede('bingo'); }));
      else if (s.faltam > 0) pe.appendChild(h('p', 'bg-vale' + (s.faltam === 1 ? ' quase' : ''), (s.vale === 'linha' ? 'Valendo uma linha' : 'Valendo cartela cheia') + (s.faltam === 1 ? ': só falta 1!' : ': faltam ' + s.faltam)));
    }
    if (s.fase === 'festa' && !s.pode) {
      grito.className = 'bg-grito vista' + (s.venceu ? ' meu' : ''); if (s.venceu) grito.appendChild(confete()); grito.appendChild(h('b', '', 'BINGO!')); grito.appendChild(h('span', '', s.venceu ? 'Você ganhou! Grita aí!' : (s.nomes || []).join(' e ') + ' bateu!'.replace('bateu', (s.nomes || []).length > 1 ? 'bateram' : 'bateu')));
    }
    if (s.fase === 'fim') {
      alto.appendChild(h('p', 'bg-titulo', s.levou.length ? 'Parabéns! Você ganhou!' : 'Fim de jogo!'));
      if (lider) { pe.appendChild(botao('grande', 'Nova partida', () => enviar({ t: 'ev', k: 'start' }))); pe.appendChild(botao('leve', 'Voltar ao menu', () => enviar({ t: 'ev', k: 'lobby' }))); } else pe.appendChild(h('p', 'nota', 'Já já tem outra partida!'));
    }
  }
  return {
    raiz,
    recebe(m) {
      const antes = s; s = m;
      if (m.fid !== fid) { fid = m.fid; marcas = new Set(m.marcas); folha.classList.remove('chega'); void folha.offsetWidth; folha.classList.add('chega'); } else m.marcas.forEach((c) => marcas.add(c));
      if (m.venceu && !(antes && antes.venceu)) vibrar([100, 60, 100, 60, 100, 60, 400]);
      if (m.pode && !(antes && antes.pode)) vibrar([80, 50, 80, 50, 200]);
      monta(); pinta();
    },
    lider() { if (s) { assina = ''; monta(); } },
    zera() { s = null; fid = null; assina = ''; marcas = new Set(); },
    get tem() { return !!s; },
  };
}
