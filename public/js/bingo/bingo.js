// Modo Bingo na TV: entrega das folhas, troca, sorteio narrado, marcação pelos celulares e o grito de BINGO.
// A TV é o juiz: guarda folhas, bolas e marcas. O celular só mostra e pede.
import { art, COLORS, CORES } from '../core/art.js';
import { MAX_BINGO } from '../core/tournament.js';
import { clamp, damp } from '../core/kit.js';
import { el, big, text } from '../ui/dom.js';
import { LETRAS, LIVRE, PREMIOS, bolas, folhaInedita, venceu, faltam, letraDe, sorteia } from './regras.js';
import { GRACAS, AVISOS, falaDe } from './falas.js';

const COR = ['#e2344b', '#2f8de0', '#e79a10', '#1f9d5b', '#9a4fd8']; // cor de cada letra B I N G O
const INK = '#3b1d4a';
export const RITMOS = { calmo: 5, normal: 3, rapido: 1.4 }; // respiro (s) depois que o locutor termina
const FW = 400; const FH = 500; const CEL = 72; const CX0 = 20; const CY0 = 118; // desenho da folha em tamanho cheio
const casaX = (i) => CX0 + (i % 5 + 0.5) * CEL - FW / 2; const casaY = (i) => CY0 + (Math.floor(i / 5) + 0.5) * CEL - FH / 2;
const JANELA = 4; // segundos, depois do primeiro grito, em que outra folha completa ainda empata

// ---------- desenhos em cache ----------
function desenhaFolha(folha, cor) {
  return art.layer(FW + 16, FH + 16, (g) => {
    g.translate(8, 8);
    g.fillStyle = 'rgba(40,16,54,.4)'; g.beginPath(); g.roundRect(4, 10, FW, FH, 30); g.fill();
    g.fillStyle = '#fff9ec'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.roundRect(0, 0, FW, FH - 2, 30); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.roundRect(4, 4, FW - 8, FH - 10, 26); g.clip(); g.fillStyle = cor; g.fillRect(0, 0, FW, 106); g.restore();
    LETRAS.forEach((l, c) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(CX0 + (c + 0.5) * CEL, 58, 31, 0, 7); g.fill(); art.text(g, l, CX0 + (c + 0.5) * CEL, 59, 46, { color: COR[c], stroke: null }); });
    for (let i = 0; i < 25; i++) {
      const x = CX0 + (i % 5) * CEL; const y = CY0 + Math.floor(i / 5) * CEL;
      g.fillStyle = (i + Math.floor(i / 5) * 0) % 2 ? '#fdeccd' : '#ffffff'; g.beginPath(); g.roundRect(x + 3, y + 3, CEL - 6, CEL - 6, 12); g.fill(); g.strokeStyle = '#e4cfae'; g.lineWidth = 3; g.stroke();
      if (i === LIVRE) art.prop(g, 'estrela', x + CEL / 2, y + CEL / 2, 58); else art.text(g, folha[i], x + CEL / 2, y + CEL / 2 + 1, 42, { color: INK, stroke: null });
    }
  });
}
// na TV a folha fica sempre virada: os números são segredo de cada um, só no celular
const desenhaCostas = (cor) => art.layer(FW + 16, FH + 16, (g) => {
  g.translate(8, 8); g.fillStyle = 'rgba(40,16,54,.4)'; g.beginPath(); g.roundRect(4, 10, FW, FH, 30); g.fill();
  g.fillStyle = '#fff9ec'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.roundRect(0, 0, FW, FH - 2, 30); g.fill(); g.stroke();
  g.fillStyle = cor; g.beginPath(); g.roundRect(22, 22, FW - 44, FH - 46, 20); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) { g.beginPath(); g.arc(34 + x * 58 + (y % 2) * 29, 40 + y * 56, 9, 0, 7); g.fill(); } g.restore();
  art.prop(g, 'estrela', FW / 2, 200, 190); LETRAS.forEach((l, c) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64 + c * 68, 372, 32, 0, 7); g.fill(); art.text(g, l, 64 + c * 68, 373, 46, { color: COR[c], stroke: null }); });
});
const gota = art.layer(40, 52, (g) => { g.fillStyle = '#7fd0ff'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 4); g.bezierCurveTo(26, 18, 35, 24, 35, 34); g.arc(20, 34, 15, 0, Math.PI); g.bezierCurveTo(5, 24, 14, 18, 20, 4); g.closePath(); g.fill(); g.stroke(); });
const desenhaFicha = (cor) => art.layer(72, 72, (g) => { g.globalAlpha = 0.82; g.fillStyle = cor; g.beginPath(); g.arc(36, 36, 30, 0, 7); g.fill(); g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(26, 24, 10, 6, -0.6, 0, 7); g.fill(); });
function desenhaBola(n) {
  return art.layer(440, 440, (g) => {
    const c = COR[Math.floor((n - 1) / 15)]; const l = g.createRadialGradient(150, 130, 20, 220, 220, 210); l.addColorStop(0, '#ffffff'); l.addColorStop(0.25, c); l.addColorStop(1, c);
    g.fillStyle = l; g.beginPath(); g.arc(220, 220, 204, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(220, 226, 136, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
    art.text(g, letraDe(n), 220, 146, 64, { color: c, stroke: null }); art.text(g, n, 220, 252, 158, { color: INK, stroke: null });
  });
}
const bolinha = (c) => art.layer(52, 52, (g) => { g.fillStyle = c; g.beginPath(); g.arc(26, 26, 22, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(26, 27, 11, 0, 7); g.fill(); });

// ---------- locutor ----------
function criaLocutor(audio, cfg) {
  const cache = new Map(); let atual = null; let desde = 0; let falando = false;
  const pega = (nome) => { const k = cfg.bingoVoz + '/' + nome; let a = cache.get(k); if (!a) { a = new Audio('/voz/' + k + '.mp3'); a.preload = 'auto'; cache.set(k, a); if (cache.size > 24) cache.delete(cache.keys().next().value); } return a; };
  const fim = () => { falando = false; audio.duck(false); };
  function reserva(texto) { // sem o arquivo, usa a voz do próprio navegador
    if (!window.speechSynthesis) return fim();
    const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.onend = u.onerror = fim; speechSynthesis.speak(u);
  }
  return {
    prepara: (nome) => { if (cfg.bingoVoz !== 'muda') pega(nome); },
    fala(nome, texto) {
      this.cala(); if (cfg.bingoVoz === 'muda' || !cfg.sound) return;
      const a = pega(nome); atual = a; falando = true; desde = performance.now(); audio.duck(true);
      if (a.error) return reserva(texto);
      a.currentTime = 0; a.onended = () => { if (atual === a) fim(); };
      a.onerror = () => { if (atual === a) reserva(texto); };
      const p = a.play(); if (p) p.catch((e) => { if (atual === a) (e.name === 'NotAllowedError' ? fim() : a.error ? 0 : fim()); });
    },
    cala() { if (atual) { atual.onended = null; atual.pause(); } if (window.speechSynthesis) speechSynthesis.cancel(); atual = null; if (falando) fim(); },
    pausa(v) { if (atual && falando) { if (v) atual.pause(); else atual.play().catch(fim); } },
    get falando() { if (falando && performance.now() - desde > 14000) fim(); return falando; }, // nunca prende o jogo
  };
}

export function createBingo({ ui, net, fx, audio, cfg, screens, btn, sair, novaPartida }) {
  const sfx = (n) => audio.sfx(n); const loc = criaLocutor(audio, cfg);
  const guarda = (f) => { const m = []; return (slot) => m[slot] || (m[slot] = f(CORES[slot])); }; // só desenha a cor de quem está jogando
  const ficha = guarda(desenhaFicha); const costa = guarda(desenhaCostas); const mini = COR.map(bolinha);
  let fase = ''; let t = 0; let clock = 0; let js = []; let ordem = []; let saidas = []; let premios = []; let premio = 0; let bola = null; let espera = 0; let vencedores = []; let festaT = 0; let porUm = false; let desafio = 0; let quadro = null;
  const placar = new Map(); // vitórias da noite, por pessoa
  const chave = (p) => (p.bot ? 'robo' + p.slot : p.id);

  // globo: bolinhas saltitando
  const G = { x: 330, y: 400, r: 215 };
  const soltas = Array.from({ length: 34 }, (_, i) => ({ x: G.x + (Math.random() - 0.5) * 200, y: G.y + Math.random() * 120, vx: 0, vy: 0, c: i % 5 }));
  const globo = art.layer(520, 640, (g) => {
    g.translate(260, 240); g.fillStyle = '#b5483a'; g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-120, 200); g.lineTo(120, 200); g.lineTo(170, 330); g.lineTo(-170, 330); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffc53d'; g.beginPath(); g.roundRect(-190, 312, 380, 44, 20); g.fill(); g.stroke();
    g.fillStyle = 'rgba(214,240,255,.36)'; g.beginPath(); g.arc(0, 0, G.r, 0, 7); g.fill(); g.strokeStyle = '#ffc53d'; g.lineWidth = 16; g.stroke(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, G.r + 10, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, G.r - 10, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, G.r - 42, 3.5, 4.4); g.stroke();
  });

  // ---------- botões por cima do canvas ----------
  const caixa = el('div.bingo-ui'); const aviso = big('div.bingo-aviso', ''); const quem = big('div.bingo-nome', ''); const nomes = () => { const l = vencedores.map((v) => v.p.name); return l.length > 3 ? `${l[0]}, ${l[1]} e mais ${l.length - 2}` : l.length === 3 ? `${l[0]}, ${l[1]} e ${l[2]}` : l.join(' e '); };
  const comecar = btn('botao.verde.enorme', 'Começar o sorteio', () => comando('start')); const nova = btn('botao.verde.enorme', 'Nova partida', () => novaPartida()); const menu = btn('botao.claro', 'Menu', () => sair());
  const barra = el('div.bingo-botoes', null, comecar, nova, menu); caixa.append(aviso, quem, barra);
  const pintaUi = () => { caixa.classList.toggle('cheio', js.length > 7); text(quem, fase === 'festa' ? nomes() : ''); caixa.classList.toggle('grito', fase === 'festa'); caixa.classList.toggle('fim', fase === 'fim'); comecar.hidden = fase !== 'escolha'; nova.hidden = fase !== 'fim'; menu.hidden = fase !== 'fim'; };

  // ---------- celulares ----------
  const vale = () => premios[premio];
  function manda(j) {
    if (!j || j.p.bot) return;
    net.to(j.p.slot, { t: 'bingo', fase, fid: j.fid, folha: j.folha, marcas: [...j.marcas], saidas, vale: vale(), faltam: faltam(j.marcas, vale()), pronto: j.pronto, pode: j.pode && (fase === 'sorteio' || (fase === 'festa' && festaT < JANELA)), ajuda: cfg.bingoAjuda !== false, venceu: fase === 'festa' || fase === 'fim' ? (j.casas || null) : null, levou: j.levou, nomes: vencedores.map((v) => v.p.name), espera: js.filter((o) => !o.pronto).length });
  }
  const mandaTodos = () => js.forEach(manda);

  // ---------- lugares na tela ----------
  const passoEntrega = () => Math.min(0.45, 4.5 / js.length);
  /** mesa: até 7 numa fileira só; depois 2 ou 3 fileiras com folhas menores */
  const vaga = (k) => {
    if (js.length > 7) {
      const fil = js.length <= 16 ? 2 : 3; const cols = Math.ceil(js.length / fil); const l = Math.floor(k / cols); const nl = Math.min(cols, js.length - l * cols); const px = Math.min(1840 / cols, 300); const h = 728 / fil;
      const s = Math.min((h - 62) / FH, px * 0.9 / FW); return { x: 960 + (k % cols - (nl - 1) / 2) * px, y: 338 + l * h + FH * s / 2, s, r: 0, px };
    }
    const n = js.length; const e = Math.min(1, 1840 / n / FW * 0.94, 0.86); return { x: 960 + (k - (n - 1) / 2) * Math.min(1840 / n, 420), y: 615, s: e, r: 0 };
  };
  /** no sorteio: os bichinhos numa fileira (até 10) ou em duas (até 30). u = tamanho em relação ao normal */
  const lugar = (k) => {
    const n = js.length; if (n <= 6) return { x: 960 + (k - (n - 1) / 2) * 300, y: 962, px: 300, u: 1 };
    if (n <= 10) return { x: 960 + (k - (n - 1) / 2) * 186, y: 975, px: 186, u: 0.78 };
    const cols = Math.ceil(n / 2); const l = k < cols ? 0 : 1; const nl = l ? n - cols : cols; const px = Math.min(1850 / cols, 186);
    return { x: 960 + ((l ? k - cols : k) - (nl - 1) / 2) * px, y: l ? 1024 : 868, px, u: n <= 20 ? 0.62 : 0.56 };
  };
  const etiqueta = (g, p, x, y, max) => { const e = Math.min(1, max / (p.name.length * 17 + 44)); g.save(); g.translate(x, y); g.scale(e, e); art.nameTag(g, p, 0, 0); g.restore(); };
  const rodape = (k) => ({ x: lugar(k).x, y: lugar(k).y - 62, s: 0, r: 0 }); // no sorteio, a folha é guardada pelo bichinho
  const alvo = (k) => (fase === 'entrega' || fase === 'escolha' ? vaga(k) : rodape(k));

  function daFolha(j, primeira) {
    if (j.f) voando.push({ img: costa(j.p.slot), x: j.f.x, y: j.f.y, s: j.f.s, r: j.f.r, vx: (sorteia(2) ? 1 : -1) * 500, vy: -500, t: 0 });
    j.folha = folhaInedita(js.map((o) => o.folha).filter(Boolean)); j.img = desenhaFolha(j.folha, j.p.color); j.marcas = new Set(); j.fid++;
    j.f = { x: 960, y: 300, s: 0.15, r: -4 }; j.voo = primeira ? 0 : 0.001; j.chegou = false;
  }
  // ---------- reações dos bichinhos (com blefe, para ninguém ter certeza de quem marcou) ----------
  const BLEFE = 25; // % das vezes em que o bichinho disfarça
  const reage = (j, tipo, em = 0) => { j.vem = { tipo, em }; };
  const disfarca = (tipo) => (sorteia(100) >= BLEFE ? tipo : sorteia(2) ? (tipo === 'feliz' ? 'triste' : 'feliz') : '');
  /** ansiedade: 0 calmo, 1 tremendinho (faltam 2 para a cartela cheia), 2 tremendo (falta 1, ou já fechou e ainda não apertou) */
  const nervos = (j) => { if (fase !== 'sorteio') return 0; const n = faltam(j.marcas, vale()); return n <= 1 ? 2 : n === 2 && vale() === 'cheia' ? 1 : 0; };
  const voando = []; // folhas recusadas indo embora
  function novo(p, i) { return { p, i, folha: null, img: null, fid: sorteia(1e9), marcas: new Set(), pronto: false, trocas: 0, vem: null, reac: '', reacT: 0, pode: false, gritaEm: 0, f: null, casas: null, levou: [], pensa: 1.5 + sorteia(300) / 100, fila: [], voo: 0, chegou: false  }; }

  function inicia(lista) {
    loc.cala(); fx.clear(); voando.length = 0; ordem = []; saidas = []; premios = PREMIOS[cfg.bingoPremio] || PREMIOS.ambos; premio = 0; bola = null; vencedores = []; porUm = false; quadro = null;
    js = lista.map(novo); fase = 'entrega'; t = 0; js.forEach((j) => daFolha(j, true));
    screens.hide(); ui.append(caixa); text(aviso, 'Olha as folhas chegando!'); pintaUi(); audio.music('lobby'); mandaTodos(); loc.fala('entrega', AVISOS.entrega); loc.prepara('escolha'); loc.prepara('valendo');
  }
  function escolher() { fase = 'escolha'; t = 0; text(aviso, 'Gostou da folha? Troque até achar a da sorte!'); pintaUi(); mandaTodos(); loc.fala('escolha', AVISOS.escolha); }
  function valer() {
    fase = 'sorteio'; t = 0; js.forEach((j) => { j.pronto = true; });
    ordem = bolas(); // só agora, com todas as folhas travadas, a ordem é sorteada
    espera = 1; text(aviso, ''); pintaUi(); pintaQuadro(); audio.music('jogo'); mandaTodos(); loc.fala('valendo', AVISOS.valendo); loc.prepara(ordem[0]);
  }
  function proxima() {
    if (!ordem.length) { js.filter((j) => j.pode).forEach(grita); return; } // acabaram as bolas e ninguém apertou: o jogo grita
    const n = ordem.shift(); saidas.push(n); bola = { n, img: desenhaBola(n), t: 0 }; pintaQuadro(); sfx('sino'); loc.fala(n, falaDe(n)); if (ordem.length) loc.prepara(ordem[0]);
    for (const j of js) { const c = j.folha.indexOf(n); if (c >= 0) j.fila.push({ c, em: 0.9 + sorteia(220) / 100 }); else { const q = disfarca('triste'); if (q) reage(j, q, 0.6 + sorteia(130) / 100); } }
    espera = RITMOS[cfg.bingoRitmo] ?? RITMOS.normal; mandaTodos();
  }
  function marca(j, c) {
    if (fase !== 'sorteio' && fase !== 'festa') return false;
    if (c === LIVRE || !(c >= 0 && c < 25) || j.marcas.has(c) || !saidas.includes(j.folha[c])) return false;
    j.marcas.add(c); sfx('pega'); const q = disfarca('feliz'); if (q) reage(j, q);
    podeGritar(j); manda(j); return true;
  }
  /** Folha completa: libera o botão BINGO! no celular. Só vale quando a pessoa aperta (o sorteio não espera por ela). */
  function podeGritar(j) { if (!j.pode && !vencedores.includes(j) && venceu(j.marcas, vale())) { j.pode = true; j.gritaEm = 0.7 + sorteia(130) / 100; } }
  function grita(j) {
    if (!j.pode || vencedores.includes(j) || !(fase === 'sorteio' || (fase === 'festa' && festaT < JANELA))) return false;
    j.pode = false; j.casas = venceu(j.marcas, vale()); vencedores.push(j); if (fase === 'sorteio') festa(); else { pintaUi(); mandaTodos(); } fogos(j); return true;
  }
  function fogos(j) { const r = lugar(js.indexOf(j)); r.y -= 62 * r.u; fx.burst(r.x, r.y - 60, { type: 'confete', count: 60, speed: 700, colors: COLORS }); fx.ring(r.x, r.y, j.p.color, 260); }
  function festa() {
    fase = 'festa'; festaT = 0; bola && (bola.sai = true); audio.music('podio'); sfx('vence'); fx.shake(14, 0.5); fx.flash('#fff3c0', 0.4); fx.confettiRain(6);
    text(aviso, 'BINGO!'); pintaUi(); const k = vale() === 'linha' ? 'linha' : 'bingo'; loc.fala(k, AVISOS[k]); mandaTodos();
  }
  function depoisDaFesta() {
    for (const v of vencedores) { v.levou.push(vale()); placar.set(chave(v.p), (placar.get(chave(v.p)) || 0) + 1); }
    if (premio + 1 < premios.length) {
      premio++; vencedores = []; js.forEach((j) => { j.casas = null; j.pode = false; }); fase = 'sorteio'; espera = 1.2; bola = null; porUm = false; text(aviso, ''); pintaUi(); audio.music('jogo'); loc.fala('agoracheia', AVISOS.agoracheia);
      js.forEach(podeGritar); mandaTodos(); // caso raríssimo: a folha já estava cheia
    } else { fase = 'fim'; text(aviso, ''); pintaUi(); mandaTodos(); }
  }

  function comando(c) {
    if (c === 'start') { if (fase === 'escolha' || (fase === 'entrega' && t > 1)) valer(); else if (fase === 'fim') return 'nova'; }
    return '';
  }

  /** celular -> TV: {q:'troca'|'pronto'|'volta'|'marca', c} */
  function evento(slot, v) {
    const j = js.find((o) => o.p.slot === slot && !o.p.bot); if (!j || !v) return;
    if (fase === 'escolha' || fase === 'entrega') {
      if (v.q === 'troca' && !j.pronto) { daFolha(j); j.trocas++; sfx('whoosh'); manda(j); }
      if (v.q === 'pronto' && fase === 'escolha') { j.pronto = true; sfx('certo'); mandaTodos(); }
      if (v.q === 'volta') { j.pronto = false; mandaTodos(); }
    } else if (v.q === 'erro') { if (fase === 'sorteio') reage(j, 'triste'); } else if (v.q === 'bingo') { if (!grita(j)) manda(j); } else if (v.q === 'marca') { if (!marca(j, v.c | 0)) manda(j); }
  }

  // ---------- quadro de números ----------
  const Q = { x: 690, y: 128, w: 1190, l: 104, c: 72 };
  function pintaQuadro() {
    if (!quadro) quadro = art.layer(Q.w, Q.l * 5 + 20, (g) => { art.panel(g, 4, 4, Q.w - 8, Q.l * 5 + 12, 36, '#fff6e4', INK); for (let n = 1; n <= 75; n++) casa(g, n, 0); LETRAS.forEach((l, i) => { g.fillStyle = COR[i]; g.beginPath(); g.roundRect(18, 18 + i * Q.l, 70, Q.l - 12, 18); g.fill(); art.text(g, l, 53, 18 + i * Q.l + (Q.l - 12) / 2, 58, { stroke: null }); }); });
    const g = quadro.getContext('2d'); const u = saidas.length; if (u > 1) casa(g, saidas[u - 2], 1); if (u) casa(g, saidas[u - 1], 2);
  }
  function casa(g, n, modo) { // 0 = não saiu, 1 = saiu, 2 = última
    const l = Math.floor((n - 1) / 15); const x = 96 + ((n - 1) % 15) * Q.c; const y = 18 + l * Q.l; const w = Q.c - 7; const h = Q.l - 12;
    g.fillStyle = '#fff6e4'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = modo === 0 ? '#f1dfc2' : modo === 1 ? COR[l] : '#ffc53d'; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 16); g.fill();
    if (modo === 2) { g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); }
    art.text(g, n, x + w / 2, y + h / 2 + 1, modo ? 42 : 36, { color: modo === 1 ? '#ffffff' : modo === 2 ? INK : '#b9a387', stroke: null });
  }

  function update(dt) {
    t += dt; clock += dt;
    // folhas voando até o lugar
    js.forEach((j, k) => {
      if (fase === 'entrega' && t < 1.2 + k * passoEntrega()) return; // Noel entrega uma por uma
      if (!j.voo) { j.voo = 0.001; sfx('whoosh'); } j.voo += dt;
      const a = alvo(k); const v = fase === 'entrega' || !j.chegou ? 5.5 : 7;
      j.f.x = damp(j.f.x, a.x, v, dt); j.f.y = damp(j.f.y, a.y, v, dt); j.f.s = damp(j.f.s, a.s, v, dt); j.f.r = damp(j.f.r, a.r, v, dt);
      if (!j.chegou && Math.abs(j.f.y - a.y) < 14 && Math.abs(j.f.x - a.x) < 14) { j.chegou = true; sfx('pega'); fx.burst(a.x, a.y + 160, { type: 'estrela', count: 12, color: j.p.color }); }
    });
    for (let i = voando.length - 1; i >= 0; i--) { const v = voando[i]; v.t += dt; v.vy += 2200 * dt; v.x += v.vx * dt; v.y += v.vy * dt; v.r += dt * 5; if (v.t > 1.4) voando.splice(i, 1); }
    for (const b of soltas) { // sopro de ar dentro do globo
      const agita = fase === 'sorteio' ? 1 : 0.35;
      b.vy += 900 * dt; if (b.y > G.y + 90) { b.vy -= (2600 + Math.random() * 2600) * dt * agita; b.vx += (Math.random() - 0.5) * 5200 * dt * agita; }
      b.vx *= 1 - 0.6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const dx = b.x - G.x; const dy = b.y - G.y; const d = Math.hypot(dx, dy); const m = G.r - 34;
      if (d > m) { const nx = dx / d; const ny = dy / d; b.x = G.x + nx * m; b.y = G.y + ny * m; const q = b.vx * nx + b.vy * ny; if (q > 0) { b.vx -= 1.7 * q * nx; b.vy -= 1.7 * q * ny; } }
      b.vx = clamp(b.vx, -900, 900); b.vy = clamp(b.vy, -900, 900);
    }
    for (const j of js) { j.reacT = Math.max(0, j.reacT - dt); if (j.vem && (j.vem.em -= dt) <= 0) { j.reac = j.vem.tipo; j.reacT = 1.7; j.vem = null; } }
    if (bola) bola.t += dt;

    if (fase === 'entrega') { if (t > 2.6 + js.length * passoEntrega() && !loc.falando) escolher(); } else if (fase === 'escolha') {
      for (const j of js) if (automatico(j) && !j.pronto) { j.pensa -= dt; if (j.pensa <= 0) { if (j.trocas < 2 && sorteia(3) === 0) { daFolha(j); j.trocas++; j.pensa = 1.5 + sorteia(200) / 100; } else { j.pronto = true; mandaTodos(); } } }
      if (js.every((j) => j.pronto)) { desafio += dt; if (desafio > 0.9 && !loc.falando) valer(); } else desafio = 0;
    } else if (fase === 'sorteio') {
      for (const j of js) {
        if (automatico(j)) for (const c of j.folha.keys()) if (saidas.includes(j.folha[c]) && !j.marcas.has(c) && !j.fila.some((f) => f.c === c)) j.fila.push({ c, em: 0.5 });
        for (let i = j.fila.length - 1; i >= 0; i--) { const f = j.fila[i]; f.em -= dt; if (f.em <= 0) { j.fila.splice(i, 1); if (automatico(j)) marca(j, f.c); if (fase !== 'sorteio') return; } }
      }
      for (const j of js) if (j.pode && automatico(j) && (j.gritaEm -= dt) <= 0) { grita(j); return; }
      if (!loc.falando) espera -= dt;
      if (espera <= 0) {
        if (!porUm && saidas.length > 3 && js.some((j) => faltam(j.marcas, vale()) === 1) && vale() === 'cheia') { porUm = true; espera = 0.4; loc.fala('porum', AVISOS.porum); } else proxima();
      }
    } else if (fase === 'festa') {
      const antes = festaT; festaT += dt; if (antes < JANELA && festaT >= JANELA) mandaTodos(); // some o botão de quem não apertou
      if (festaT < JANELA) for (const j of js) if (j.pode && automatico(j) && (j.gritaEm -= dt) <= 0) grita(j);
      if (festaT < 3) for (const j of js) if (automatico(j)) for (let i = j.fila.length - 1; i >= 0; i--) { j.fila[i].em -= dt; if (j.fila[i].em <= 0) marca(j, j.fila.splice(i, 1)[0].c); }
      if (festaT > 6 && !loc.falando) depoisDaFesta();
    }
  }
  const automatico = (j) => j.p.bot || !j.p.online; // robô, ou alguém que perdeu a conexão

  function folhaEm(g, img, f) { g.save(); g.translate(f.x, f.y); g.rotate(f.r); g.scale(f.s, f.s); g.drawImage(img, -FW / 2 - 8, -FH / 2 - 8); g.restore(); }
  function draw(g) {
    art.background(g, 'sala', clock); const mesa = fase === 'entrega' || fase === 'escolha';
    if (mesa) {
      const joga = fase === 'entrega' && t > 1 && t < 1.4 + js.length * passoEntrega(); const cheio = js.length > 7; art.player(g, { color: '#e2344b', char: 'noel' }, 960, cheio ? 318 : 400, { size: cheio ? 185 : 230, anim: joga ? 'win' : 'idle', t: clock });
    } else {
      g.drawImage(globo, G.x - 260, G.y - 240);
      for (const b of soltas) g.drawImage(mini[b.c], b.x - 26, b.y - 26);
      if (quadro) g.drawImage(quadro, Q.x, Q.y);
      art.text(g, fase === 'fim' ? `Parabéns, ${nomes()}!` : vale() === 'linha' ? 'Valendo: UMA LINHA' : 'Valendo: CARTELA CHEIA', Q.x + Q.w / 2, 76, fase === 'fim' && nomes().length > 20 ? 44 : 58, { color: '#ffd34e' });
      art.text(g, `Bola ${saidas.length} de 75`, 330, 76, 44);
      if (bola) { // sai do globo, cresce, e encolhe quando a próxima vem
        const k = clamp(bola.t / 0.55, 0, 1); const e = fx.ease.back(k); const s = 0.95 * e; const y = G.y + 200 * (1 - k);
        g.save(); g.translate(G.x, y); g.rotate((1 - k) * 5); g.scale(s, s); g.drawImage(bola.img, -220, -220); g.restore();
        const fr = GRACAS[bola.n]; if (fr && bola.t > 0.5 && fase === 'sorteio') art.text(g, fr, Math.max(330, fr.length * 11 + 30), 712, fr.length > 26 ? 36 : 42, { color: '#ffd34e' });
      }
    }
    for (const v of voando) folhaEm(g, v.img, v);
    js.forEach((j, k) => {
      if (!j.f || (!j.voo && fase === 'entrega')) return;
      const f = j.f;
      if (mesa) {
        folhaEm(g, costa(j.p.slot), f); if (f.px || js.length > 7) { const a = vaga(k); if (j.chegou) { etiqueta(g, j.p, f.x, a.y + FH / 2 * a.s + 50, a.px * 0.96); if (j.pronto) { const q = 74 * Math.min(1, a.s * 2); g.fillStyle = '#1f9d5b'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(f.x, f.y, q * 0.7, 0, 7); g.fill(); g.stroke(); art.text(g, '✓', f.x, f.y + 2, q, { stroke: null }); } else if (j.trocas) art.text(g, `${j.trocas}x`, f.x, f.y, 90 * a.s * 1.4, { color: '#fff' }); } return; }
        const y = f.y + FH / 2 * f.s;
        if (j.chegou) { art.nameTag(g, j.p, f.x, y + 52); art.text(g, j.pronto ? 'É essa!' : j.trocas ? `Trocou ${j.trocas}x` : 'Escolhendo…', f.x, y + 82, 34, { color: j.pronto ? '#8dffb0' : '#fff' }); }
        return;
      }
      if (f.s > 0.04) folhaEm(g, costa(j.p.slot), f);
      const acabou = fase === 'festa' || fase === 'fim'; const ganhou = acabou && vencedores.includes(j); const { x, y, u: U, px } = lugar(k); const junto = js.length > 6;
      if (ganhou && fase === 'fim' && !(junto && vencedores.indexOf(j) > 3)) { // só no fim a folha campeã é mostrada, para todo mundo conferir
        const m = vencedores.indexOf(j); const so = vencedores.length === 1; const es = !junto ? 0.4 : so ? 0.98 : 0.5; // com muita gente, a folha campeã aparece no lugar do globo
        const [ox, oy] = !junto ? [x + (k >= js.length / 2 ? -152 : 152), 868] : so ? [G.x, G.y] : [G.x + (m % 2 ? 108 : -108), G.y + (vencedores.length < 3 ? 0 : m < 2 ? -134 : 134)];
        g.save(); g.translate(ox, oy); g.rotate(Math.sin(clock * 3) * 0.03); g.scale(es, es); g.drawImage(j.img, -FW / 2 - 8, -FH / 2 - 8);
        for (const c of j.marcas) g.drawImage(ficha(j.casas.includes(c) ? 2 : j.p.slot), casaX(c) - 36, casaY(c) - 36); g.restore();
      }
      const n = nervos(j); const r = !acabou && j.reacT > 0 ? j.reac : ''; const treme = n ? Math.sin(clock * 62 + k * 2) * (n === 2 ? 5 : 2.5) * U : 0;
      art.player(g, j.p, x + treme, y, { size: 184 * U, anim: ganhou || r === 'feliz' ? 'win' : acabou || r === 'triste' ? 'sad' : 'idle', rosto: n && !r ? 'susto' : undefined, t: clock * (n ? 1.8 : 1) + k });
      if (r === 'feliz') { const u = 1.7 - j.reacT; g.globalAlpha = Math.min(1, j.reacT * 2); const d = Math.min(84 * U, px * 0.4); art.prop(g, 'estrela', x + d, y - (162 + u * 34) * U, 50 * U); art.prop(g, 'estrela', x - d, y - (146 + u * 26) * U, 36 * U); g.globalAlpha = 1; }
      if (r === 'triste') { const u = ((1.7 - j.reacT) * 1.3) % 1; g.globalAlpha = 1 - u; g.drawImage(gota, x + 40 * U, y - (104 - u * 60) * U, 24 * U, 31 * U); g.drawImage(gota, x - 64 * U, y - (104 - u * 60) * U, 24 * U, 31 * U); g.globalAlpha = 1; }
      if (n === 2 && !r) for (let i = 0; i < 2; i++) { const u = (clock * 1.6 + i * 0.5 + k * 0.3) % 1; g.globalAlpha = 1 - u; g.drawImage(gota, x + ((i ? 66 : -92) + (i ? u : -u) * 26) * U, y - (162 + u * 26) * U, 26 * U, 34 * U); g.globalAlpha = 1; }
      if (junto) etiqueta(g, j.p, x, y + 44, px * 0.97); else art.nameTag(g, j.p, x, 1010);
      if (ganhou) art.text(g, 'BINGO!', x, junto ? y - 184 * U - 6 : 1046, junto ? 30 : 38, { color: '#ffd34e' });
      const v = placar.get(chave(j.p)); if (v && !ganhou) { if (junto) { art.prop(g, 'coroa', x + px * 0.36, y - 34, 26); art.text(g, v, x + px * 0.36, y - 8, 24); } else { art.prop(g, 'coroa', x - 22, 1050, 40); art.text(g, v, x + 20, 1050, 34); } }
    });
  }
  return {
    inicia, update, draw, evento, comando, reenvia: (slot) => manda(js.find((j) => j.p.slot === slot && !j.p.bot)),
    entrou(p) { // chegou durante a escolha: já ganha folha; depois disso, espera a próxima partida
      const eu = p.id && js.find((j) => j.p === p || j.p.id === p.id); if (eu) { eu.p = p; manda(eu); return true; } // voltou: a folha é a mesma
      if (fase !== 'escolha' && fase !== 'entrega') return false;
      const robo = js.findIndex((j) => j.p.slot === p.slot || (js.length >= MAX_BINGO && j.p.bot)); const j = novo(p, js.length); if (robo >= 0) js.splice(robo, 1, j); else js.push(j); daFolha(j); sfx('entra'); mandaTodos(); return true;
    },
    pausa(v) { loc.pausa(v); }, para() { loc.cala(); caixa.remove(); caixa.className = 'bingo-ui'; js = []; fase = ''; voando.length = 0; text(aviso, ''); },
    get fase() { return fase; }, get saidas() { return saidas; }, get jogadores() { return js; }, nervos, placar,
  };
}
