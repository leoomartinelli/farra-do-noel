// Controle do celular. Fala com o servidor por WebSocket; a simulação toda roda na TV.
// Compatível com celulares de alguns anos atrás e HTTP comum: sem "?.", sem contexto seguro obrigatório.

import { criaBingo } from './controle-bingo.js';
import { assinatura as criaAssinatura } from './autor.js';

// ---------- utilidades ----------
const app = document.getElementById('app');
const agora = () => performance.now();
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
function h(tag, cls, texto) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  return e;
}
function botao(cls, texto, fn) {
  const b = h('button', cls, texto); b.type = 'button';
  b.addEventListener('click', (e) => { e.preventDefault(); vibrar(12); fn(b); });
  return b;
}
const memoria = {};
const guarda = {
  get(k) { try { const v = localStorage.getItem('natal.' + k); return v === null ? memoria[k] : v; } catch (e) { return memoria[k]; } },
  set(k, v) { memoria[k] = String(v); try { localStorage.setItem('natal.' + k, String(v)); } catch (e) { /* modo privado */ } },
};
function novoId() {
  let s = '';
  try { const a = new Uint8Array(12); crypto.getRandomValues(a); a.forEach((n) => { s += ('0' + n.toString(16)).slice(-2); }); } catch (e) { s = ''; }
  return s || (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
}
function vibrar(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sem vibração */ } }

const TINTA = '#3a1526';
function rgb(c) {
  let s = String(c || '').replace('#', '');
  if (s.length === 3) s = s.replace(/./g, '$&$&');
  return /^[0-9a-f]{6}$/i.test(s) ? [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16)) : null;
}
function mistura(c, alvo, q) { const a = rgb(c); const b = rgb(alvo); return a ? 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * q)).join(',') + ')' : c; }
function textoSobre(c) { const a = rgb(c); return a && a[0] * 0.299 + a[1] * 0.587 + a[2] * 0.114 < 125 ? '#fff' : TINTA; }

// ---------- personagens ----------
let CORES = ['#ff5a5f', '#3fa7ff', '#ffc93c', '#4cd97b', '#c77dff', '#ff9f45'];
let BONECOS = ['noel', 'rena', 'neve', 'duende', 'pinguim', 'biscoito', 'urso', 'anjo'];
const NOMES = { noel: 'Noel', rena: 'Rena', neve: 'Boneco de neve', duende: 'Duende', pinguim: 'Pinguim', biscoito: 'Biscoito', urso: 'Urso', anjo: 'Anjo' };
const ROSTOS = { noel: '🎅', rena: '🦌', neve: '⛄', duende: '🧝', pinguim: '🐧', biscoito: '🍪', urso: '🐻', anjo: '👼' };
let arte = null;
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) { // iPhone antes do iOS 16
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, a, r) {
    r = Math.max(0, Math.min(Number(Array.isArray(r) ? r[0] : r) || 0, Math.abs(w) / 2, Math.abs(a) / 2));
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + a, r); this.arcTo(x + w, y + a, x, y + a, r); this.arcTo(x, y + a, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}
function retrato(char, cor, tam) {
  const px = Math.round(tam * Math.min(3, window.devicePixelRatio || 1));
  const caixa = h('span', 'retrato'); caixa.style.width = caixa.style.height = tam + 'px';
  try {
    if (!arte) throw 0;
    const fonte = arte.portrait({ color: cor, char }, px);
    const c = h('canvas'); c.width = c.height = px;
    c.getContext('2d').drawImage(fonte, 0, 0, px, px); caixa.appendChild(c);
  } catch (e) {
    const s = h('span', 'rosto', ROSTOS[char] || '🎄'); s.style.fontSize = tam * 0.66 + 'px'; s.style.lineHeight = tam + 'px'; caixa.appendChild(s);
  }
  return caixa;
}

// ---------- estado ----------
let meuId = guarda.get('id'); if (!meuId) { meuId = novoId(); guarda.set('id', meuId); }
const eu = { slot: -1, nome: (guarda.get('nome') || '').slice(0, 12), char: guarda.get('char') || BONECOS[Math.floor(Math.random() * BONECOS.length)] };
const est = { dentro: false, quer: false, tv: true, vip: -1, vipNome: '', fase: 'lobby', jogo: null, pausa: false, layout: null, resultado: null, podio: null, segredo: '', segredoT: 0, motivo: '', editando: false };
const cor = () => CORES[eu.slot] || '#e23e4f';
const souLider = () => eu.slot >= 0 && est.vip === eu.slot;

// ---------- conexão ----------
let ws = null; let tentativa = 0; let tReconecta = 0; let tCheia = 0; let abriuEm = 0; let ultimoRx = 0; let pingEm = 0; let prazo = 4000; let rtt = -1; let ultimaBatida = agora();
const RECUO = [300, 500, 900, 1400, 2000];

function conectar() {
  clearTimeout(tReconecta); tReconecta = 0;
  if (!est.quer) return;
  descartar();
  let s;
  try { s = new WebSocket((location.protocol === 'https:' ? 'wss' : 'ws') + '://' + location.host + '/ws'); } catch (e) { agendar(); return; }
  ws = s; abriuEm = agora();
  s.onopen = () => { if (s !== ws) return; ultimoRx = agora(); prazo = 4000; ola(); ping(); };
  s.onmessage = (e) => {
    if (s !== ws) return;
    ultimoRx = agora(); prazo = 4000;
    let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m && m.t && receber[m.t]) receber[m.t](m);
  };
  s.onclose = () => { if (s === ws) caiu(); };
  s.onerror = () => {};
}
function descartar() { // solta o socket antigo sem deixar nenhum evento dele chegar aqui
  const s = ws; ws = null;
  if (s) { s.onopen = s.onmessage = s.onclose = s.onerror = null; try { s.close(); } catch (e) { /* já era */ } }
}
function caiu() { descartar(); rtt = -1; mostraSinal(); agendar(); faixas(); }
function agendar() {
  if (!est.quer || tReconecta) return;
  tReconecta = setTimeout(conectar, RECUO[Math.min(tentativa++, RECUO.length - 1)]);
}
function jaVolta() { // voltou para a tela ou para o Wi-Fi: não espera o recuo
  if (!est.quer) return;
  tentativa = 0;
  if (ws && ws.readyState === 1) { ultimoRx = agora(); prazo = 1500; ping(); } else if (!ws || agora() - abriuEm > 700) conectar();
}
function enviar(m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; }
function ola() { enviar({ t: 'hello', id: meuId, name: eu.nome, char: eu.char }); }
function ping() { pingEm = agora(); enviar({ t: 'ping', ts: pingEm }); }
setInterval(() => {
  const t = agora(); const pulo = t - ultimaBatida; ultimaBatida = t;
  if (!est.quer || document.hidden) return;
  if (pulo > 2500) { jaVolta(); return; } // o celular estava dormindo
  if (!ws) { agendar(); return; }
  if (ws.readyState === 0) { if (t - abriuEm > 3000) caiu(); return; }
  if (ws.readyState > 1) { caiu(); return; }
  if (t - ultimoRx > prazo) { caiu(); return; } // socket morto: nada chega há 4 s
  if (t - pingEm >= 2000) ping();
}, 250);
addEventListener('online', jaVolta);
addEventListener('pageshow', jaVolta);
addEventListener('focus', () => { if (!ws) jaVolta(); });

function saiu(motivo) {
  est.quer = false; est.dentro = false; est.motivo = motivo; eu.slot = -1;
  clearTimeout(tReconecta); tReconecta = 0; clearTimeout(tCheia);
  guarda.set('entrou', 0); soltarTudo(false); descartar();
  Object.assign(est, { fase: 'lobby', jogo: null, layout: null, resultado: null, podio: null, segredo: '', pausa: false, editando: false, vip: -1 });
  desenhar();
}
const receber = {
  welcome(m) {
    const mudou = eu.slot !== m.slot || !est.dentro;
    eu.slot = m.slot; eu.nome = m.name; eu.char = m.char;
    est.dentro = true; est.tv = !!m.tv; est.motivo = ''; tentativa = 0; clearTimeout(tCheia);
    guarda.set('entrou', Date.now());
    if (mudou) desenhar(); else { topo(); faixas(); }
    enviado[0] = enviado[1] = enviado[2] = 0; mandarEntrada(true); // retoma o que estiver segurando
  },
  full() {
    if (est.dentro) { est.dentro = false; eu.slot = -1; soltarTudo(false); }
    est.motivo = 'cheia'; desenhar();
    clearTimeout(tCheia); tCheia = setTimeout(() => { if (est.quer && !est.dentro) ola(); }, 3000);
  },
  kicked() { saiu('expulso'); },
  bye() { saiu(''); },
  replaced() { saiu('outra'); },
  tv(m) { est.tv = !!m.online; if (!est.tv) soltarTudo(true); faixas(); if (est.fase === 'lobby') desenhar(); },
  pong(m) { const v = agora() - m.ts; if (v >= 0 && v < 60000) { rtt = rtt < 0 ? v : rtt * 0.5 + v * 0.5; mostraSinal(); } },
  vip(m) { defineVip(m); topo(); bingo.lider(); if (telaAtual !== 'jogo') desenhar(); },
  fase(m) {
    const antes = est.fase; est.fase = m.fase; est.jogo = m.jogo || null; est.pausa = !!m.pausa; defineVip(m);
    if (est.pausa) soltarTudo(true);
    if (antes !== m.fase) {
      if (m.fase === 'lobby') bingo.zera();
      if (m.fase !== 'result') est.resultado = null;
      if (m.fase !== 'podium') est.podio = null;
      // segredo mandado ao criar a partida chega antes do "intro": esse fica
      const partida = { intro: 1, countdown: 1, play: 1 };
      if (!partida[m.fase] || (m.fase === 'intro' && partida[antes])) { if (agora() - est.segredoT > 150) est.segredo = ''; }
      est.editando = false;
    }
    desenhar();
  },
  layout(m) {
    const l = m.layout || null; const ant = est.layout; est.layout = l;
    if (est.fase === 'play' && est.segredo && agora() - est.segredoT > 150) est.segredo = '';
    if (telaAtual === 'jogo' && l && l.kind !== 'choice' && JSON.stringify(l) === JSON.stringify(ant)) { avisos(); return; }
    desenhar();
  },
  bingo(m) { bingo.recebe(m); if (est.fase === 'bingo' && !bingo.raiz.parentNode) desenhar(); },
  secret(m) { est.segredo = String(m.text === undefined || m.text === null ? '' : m.text); est.segredoT = agora(); if (est.segredo) vibrar([40, 40, 40]); avisos(); },
  vibra(m) { const ms = limita(Number(m.ms) || 60, 10, 600); vibrar(ms); tremer(); },
  resultado(m) { est.resultado = m; vibrar(m.lugar === 1 ? [60, 50, 60, 50, 140] : 60); desenhar(); },
  podio(m) { est.podio = m; vibrar(m.lugar === 1 ? [80, 60, 80, 60, 240] : 80); desenhar(); },
};
function defineVip(m) { if (typeof m.vip === 'number') est.vip = m.vip; est.vipNome = m.vipNome ? String(m.vipNome) : ''; }

// ---------- entrada (joystick e botões) ----------
// Todos os toques chegam numa superfície só (o "pad"), que nunca é recriada: assim nenhum
// "soltou o dedo" se perde quando o layout troca no meio do jogo.
const pad = h('div', 'pad');
const dedos = new Map(); // pointerId -> {tipo:'stick'|'dir'|'a'|'b', x, y}
let dedoStick = null; const base = { x: 0, y: 0 }; let raio = 60;
const cmd = { x: 0, y: 0, a: false, b: false };
const buf = new Int8Array(3); const enviado = new Int8Array(3);
let tEnvio = 0; let ultimoEnvio = 0; let ultimaMudanca = -1e9; let dirDesde = 0; let tDir = 0;
const MORTA = 0.12;

function mandarEntrada(imediato) {
  if (!ws || ws.readyState !== 1 || eu.slot < 0) return;
  const x = Math.round(cmd.x * 127); const y = Math.round(cmd.y * 127); const bits = (cmd.a ? 1 : 0) | (cmd.b ? 2 : 0);
  if (x === enviado[0] && y === enviado[1] && bits === enviado[2]) return;
  const t = agora();
  const parou = !x && !y;
  if (!imediato && bits === enviado[2] && !parou) { // só o joystick mexeu: ~60/s e nunca faz fila
    const falta = 15 - (t - ultimoEnvio);
    if (falta > 0 || ws.bufferedAmount > 0) { if (!tEnvio) tEnvio = setTimeout(tentarDeNovo, Math.max(falta, 6)); return; }
  }
  despachar(x, y, bits, t);
}
function tentarDeNovo() { tEnvio = 0; mandarEntrada(false); }
function despachar(x, y, bits, t) {
  buf[0] = x; buf[1] = y; buf[2] = bits; ws.send(buf);
  enviado.set(buf); ultimoEnvio = t; ultimaMudanca = t;
}
setInterval(() => { // rede de segurança: repete o estado enquanto está ativo e logo depois de soltar
  if (!ws || ws.readyState !== 1 || eu.slot < 0 || telaAtual !== 'jogo' || ws.bufferedAmount > 0) return;
  const ativo = enviado[0] || enviado[1] || enviado[2];
  if (!ativo && agora() - ultimaMudanca > 1000) return;
  ws.send(enviado);
}, 250);

function moverStick(px, py) {
  let dx = px - base.x; let dy = py - base.y; const d = Math.sqrt(dx * dx + dy * dy);
  if (d > raio) { base.x = px - dx / d * raio; base.y = py - dy / d * raio; dx = px - base.x; dy = py - base.y; }
  const m = Math.min(1, d / raio);
  if (m <= MORTA) { cmd.x = cmd.y = 0; } else { const t = (m - MORTA) / (1 - MORTA); const f = t * (0.7 + 0.3 * t) / d; cmd.x = (d > raio ? dx * d / raio : dx) * f; cmd.y = (d > raio ? dy * d / raio : dy) * f; }
  if (ui.base) { ui.base.style.transform = 'translate(' + base.x.toFixed(1) + 'px,' + base.y.toFixed(1) + 'px)'; ui.manche.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'; }
}
function pararStick() {
  dedoStick = null; cmd.x = cmd.y = 0;
  if (ui.base) { ui.base.classList.remove('ativo'); ui.base.style.transform = 'translate(' + ui.casa.x + 'px,' + ui.casa.y + 'px)'; ui.manche.style.transform = ''; }
}
function calcularDir(doTimer) {
  let x = 0; let y = 0; // o dedo mais recente manda
  dedos.forEach((d) => {
    if (d.tipo !== 'dir') return;
    if (ui.kind === 'lr') { x = d.x < ui.dir.x ? -1 : 1; y = 0; } else {
      const dx = d.x - ui.dir.x; const dy = d.y - ui.dir.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) { x = d.ux || 0; y = d.uy || 0; } else if (Math.abs(dx) * (d.ux ? 1.25 : 1) >= Math.abs(dy) * (d.uy ? 1.25 : 1)) { x = dx < 0 ? -1 : 1; y = 0; } else { x = 0; y = dy < 0 ? -1 : 1; }
      d.ux = x; d.uy = y;
    }
  });
  if (!x && !y && (cmd.x || cmd.y) && !doTimer) { // toque curtíssimo: segura 50 ms para a TV não perder entre dois quadros
    const falta = 50 - (agora() - dirDesde);
    if (falta > 0) { clearTimeout(tDir); tDir = setTimeout(() => { if (ui.kind === 'lr' || ui.kind === 'dpad') calcularDir(true); }, falta); pintarDir(0, 0); return; }
  }
  if (x !== cmd.x || y !== cmd.y) { if (x || y) { dirDesde = agora(); vibrar(8); } cmd.x = x; cmd.y = y; mandarEntrada(true); }
  pintarDir(x, y);
}
function pintarDir(x, y) {
  if (!ui.setas) return;
  marcar(ui.setas.e, x < 0); marcar(ui.setas.d, x > 0); marcar(ui.setas.c, y < 0); marcar(ui.setas.b, y > 0);
}
function marcar(e, liga) { if (e && e._on !== liga) { e._on = liga; e.classList.toggle('on', liga); } }
function apertar(qual) {
  if (cmd[qual]) { cmd[qual] = false; mandarEntrada(true); } // segundo dedo no mesmo botão conta como novo toque
  cmd[qual] = true; mandarEntrada(true); marcar(ui[qual], true); vibrar(12);
}
function alvo(x, y) {
  if (ui.kind === 'button') return 'a';
  if (ui.a && x > ui.corte) {
    if (!ui.b) return 'a';
    return dist2(ui.ca, x, y) <= dist2(ui.cb, x, y) ? 'a' : 'b';
  }
  return ui.kind === 'stick' ? 'stick' : ui.kind === 'lr' || ui.kind === 'dpad' ? 'dir' : '';
}
const dist2 = (c, x, y) => (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y);

let caixa = { left: 0, top: 0 };
pad.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button) return;
  if (e.pointerType === 'touch' && e.isPrimary && dedos.size) soltarTudo(true); // primeiro dedo da tela: qualquer outro registrado é fantasma
  if (est.pausa) return;
  caixa = pad.getBoundingClientRect();
  const x = e.clientX - caixa.left; const y = e.clientY - caixa.top;
  if (ui.kind === 'choice') { escolher(x, y); return; }
  const tipo = alvo(x, y); if (!tipo) return;
  try { pad.setPointerCapture(e.pointerId); } catch (x2) { /* ponteiro já sumiu */ }
  dedos.set(e.pointerId, { tipo, x, y });
  if (tipo === 'stick') {
    dedoStick = e.pointerId; base.x = x; base.y = y; ui.base.classList.add('ativo'); moverStick(x, y); mandarEntrada(true);
  } else if (tipo === 'dir') calcularDir(); else apertar(tipo);
});
pad.addEventListener('pointermove', (e) => {
  const d = dedos.get(e.pointerId); if (!d) return;
  if (e.pointerType === 'mouse' && !e.buttons) { soltar(e); return; }
  d.x = e.clientX - caixa.left; d.y = e.clientY - caixa.top;
  if (e.pointerId === dedoStick) { moverStick(d.x, d.y); mandarEntrada(false); } else if (d.tipo === 'dir') calcularDir();
});
function soltar(e) {
  const d = dedos.get(e.pointerId); if (!d) return;
  dedos.delete(e.pointerId);
  if (d.tipo === 'stick') { if (e.pointerId === dedoStick) { pararStick(); mandarEntrada(true); } } else if (d.tipo === 'dir') calcularDir(); else {
    let resta = false; dedos.forEach((o) => { if (o.tipo === d.tipo) resta = true; });
    if (!resta) { cmd[d.tipo] = false; mandarEntrada(true); marcar(ui[d.tipo], false); }
  }
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => pad.addEventListener(n, soltar));
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
function soltarTudo(manda) {
  clearTimeout(tDir); dedos.clear(); pararStick(); cmd.a = cmd.b = false;
  marcar(ui.a, false); marcar(ui.b, false); pintarDir(0, 0);
  if (manda) mandarEntrada(true);
}
const semDedos = (e) => { if (e.touches && !e.touches.length && dedos.size) soltarTudo(true); };
addEventListener('touchend', semDedos); addEventListener('touchcancel', semDedos);
addEventListener('blur', () => soltarTudo(true));
addEventListener('pagehide', () => soltarTudo(true));
addEventListener('orientationchange', () => soltarTudo(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) { soltarTudo(true); telaCheia.pedir = true; } else { jaVolta(); acordado(); } });

// ---------- montagem dos layouts ----------
let ui = { kind: '', casa: { x: 0, y: 0 } };
const centro = (e) => ({ x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2 });
function rotulo(e, texto, larg) { // texto grande que sempre cabe no botão
  const t = String(texto || ''); const maior = t.split(/\s+/).reduce((m, p) => Math.max(m, p.length), 1); const linhas = t.length > 9 && /\s/.test(t) ? 2 : 1;
  const s = h('span', 'rotulo', t); const n = linhas > 1 ? Math.max(maior, t.length / 2) : t.length;
  s.style.fontSize = limita(larg * 0.84 / Math.max(n * 0.62, 1), 13, larg * 0.32).toFixed(1) + 'px'; e.appendChild(s);
}
function seta(lado, tam) { // a borda desenha o triângulo; o tamanho acompanha o botão
  const s = h('i', 'seta seta-' + lado); const f = Math.round(tam * 0.3); const l = Math.round(tam * 0.24);
  s.style.borderWidth = lado === 'c' ? '0 ' + l + 'px ' + f + 'px' : lado === 'b' ? f + 'px ' + l + 'px 0' : lado === 'e' ? l + 'px ' + f + 'px ' + l + 'px 0' : l + 'px 0 ' + l + 'px ' + f + 'px';
  if (lado === 'e' || lado === 'd') s.style.margin = lado === 'e' ? '0 ' + Math.round(f * 0.2) + 'px 0 0' : '0 0 0 ' + Math.round(f * 0.2) + 'px';
  return s;
}
function montarPad() {
  const l = est.layout || { kind: 'espera' }; const k = l.kind;
  const stickSegue = k === 'stick' && ui.kind === 'stick' && dedoStick !== null;
  const L = pad.clientWidth; const A = pad.clientHeight; const deitado = L > A;
  if (!stickSegue) soltarTudo(true); else { // troca só dos botões: o joystick continua na mão
    dedos.forEach((d, id) => { if (d.tipo !== 'stick') dedos.delete(id); }); cmd.a = cmd.b = false; mandarEntrada(true);
  }
  pad.textContent = '';
  ui = { kind: k, casa: { x: 0, y: 0 }, corte: L };
  pad.className = 'pad pad-' + (/^[a-z]+$/.test(k) ? k : 'espera') + (deitado ? ' deitado' : '');
  const temBotoes = k !== 'button' && k !== 'choice' && k !== 'espera' && (l.a || l.b);
  if (temBotoes) {
    ui.corte = (k === 'lr' || k === 'dpad') && !deitado ? L * 0.62 : L * 0.5;
    const espaco = L - ui.corte; const dois = l.a && l.b;
    const tam = deitado ? Math.min(A * (dois ? 0.52 : 0.66), espaco * (dois ? 0.54 : 0.72)) : Math.min(espaco - 20, A * (dois ? 0.32 : 0.4), 230);
    const monta = (q, texto, x, y) => {
      const b = h('div', 'bt bt-' + q); b.style.width = b.style.height = tam + 'px'; b.style.left = x - tam / 2 + 'px'; b.style.top = y - tam / 2 + 'px';
      rotulo(b, texto, tam); pad.appendChild(b); ui[q] = b; ui['c' + q] = { x, y };
    };
    const m = 12;
    if (dois) {
      if (deitado) { monta('b', l.b, ui.corte + espaco * 0.27, A - tam / 2 - m); monta('a', l.a, L - tam / 2 - m, A - tam / 2 - m - Math.min(A - tam - m * 2, tam * 0.5)); } else { monta('a', l.a, L - tam / 2 - m, A - tam / 2 - m - 16); monta('b', l.b, L - tam / 2 - m, A - tam * 1.5 - m - 36); }
    } else monta(l.a ? 'a' : 'b', l.a || l.b, L - tam / 2 - m, deitado ? A * 0.56 : A * 0.66);
  }
  if (k === 'stick') {
    raio = limita(Math.min(L, A) * 0.17, 46, 74);
    const larg = ui.corte; ui.casa = { x: Math.round(larg / 2), y: Math.round(deitado ? A * 0.6 : temBotoes ? A * 0.7 : A * 0.62) };
    const b = h('div', 'base'); const t = raio * 2 + 34; b.style.width = b.style.height = t + 'px'; b.style.margin = -t / 2 + 'px 0 0 ' + -t / 2 + 'px';
    const mm = h('div', 'manche'); const mt = raio * 1.15; mm.style.width = mm.style.height = mt + 'px'; mm.style.margin = -mt / 2 + 'px 0 0 ' + -mt / 2 + 'px';
    ['c', 'd', 'b', 'e'].forEach((s) => b.appendChild(h('i', 'seta seta-' + s)));
    b.appendChild(mm); pad.appendChild(b); ui.base = b; ui.manche = mm;
    if (stickSegue) { b.classList.add('ativo'); const d = dedos.get(dedoStick); moverStick(d.x, d.y); } else { pararStick(); }
  } else if (k === 'button') {
    const t = Math.min(L * 0.84, A * 0.8, 430); const b = h('div', 'bt bt-a gigante'); b.style.width = b.style.height = t + 'px'; b.style.left = (L - t) / 2 + 'px'; b.style.top = Math.max(8, (A - t) * (deitado ? 0.5 : 0.62)) + 'px';
    rotulo(b, l.a || 'Aperte!', t); pad.appendChild(b); ui.a = b;
  } else if (k === 'lr') {
    const larg = ui.corte; const m = 10; const w = (larg - m * 3) / 2; const alt = Math.min(A * (deitado ? 0.72 : 0.46), w * 1.9, 340); const y = deitado ? A - alt - 14 : (A - alt) * 0.72;
    ui.setas = {};
    [['e', '◀', m], ['d', '▶', m * 2 + w]].forEach((s) => {
      const b = h('div', 'lado'); b.appendChild(seta(s[0], Math.min(w, alt))); b.style.left = s[2] + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = alt + 'px'; pad.appendChild(b); ui.setas[s[0]] = b;
    });
    ui.dir = { x: larg / 2, y: y + alt / 2 };
  } else if (k === 'dpad') {
    const larg = ui.corte; const t = Math.min(larg - 16, A * (deitado ? 0.86 : 0.62), 360); const c = t / 3;
    ui.dir = { x: larg / 2, y: deitado ? A / 2 : A * 0.62 }; ui.setas = {};
    [['c', 0, -1], ['d', 1, 0], ['b', 0, 1], ['e', -1, 0]].forEach((s) => {
      const b = h('div', 'tecla'); b.appendChild(seta(s[0], c)); b.style.width = b.style.height = c - 4 + 'px'; b.style.left = ui.dir.x + (s[1] - 0.5) * c + 2 + 'px'; b.style.top = ui.dir.y + (s[2] - 0.5) * c + 2 + 'px'; pad.appendChild(b); ui.setas[s[0]] = b;
    });
  } else if (k === 'choice') montarEscolha(l, deitado);
  else if (k !== 'stick') {
    const c = h('div', 'espera'); c.appendChild(retrato(eu.char, cor(), Math.min(150, A * 0.4)));
    c.appendChild(h('p', 'espera-msg', l.msg || (l.kind === 'lobby' ? 'Prepare-se!' : 'Olhe para a TV!'))); pad.appendChild(c);
  }
}
const CORES_OPCAO = ['#ff6b6f', '#4fb0ff', '#ffd04f', '#58dc86', '#cf90ff', '#ffac5c'];
function montarEscolha(l, deitado) {
  const ops = (l.options || []).slice(0, 6); const n = ops.length;
  const cols = deitado ? (n <= 3 ? n : n === 4 ? 2 : 3) : (n <= 3 ? 1 : 2); const linhas = Math.ceil(n / (cols || 1));
  const cx = h('div', 'escolha'); ui.aviso = h('div', 'escolha-aviso'); cx.appendChild(ui.aviso);
  if (l.prompt) cx.appendChild(h('p', 'prompt', l.prompt));
  const gr = h('div', 'opcoes'); cx.appendChild(gr); pad.appendChild(cx); ui.ops = [];
  for (let r = 0; r < linhas; r++) {
    const fila = h('div', 'fila'); gr.appendChild(fila);
    for (let i = r * cols; i < Math.min(n, (r + 1) * cols); i++) {
      const o = ops[i] || {}; const c = o.color || CORES_OPCAO[i]; const e = h('div', 'op'); e.style.backgroundColor = c; e.style.color = textoSobre(c);
      if (o.emoji) { const em = h('span', 'op-emoji', o.emoji); em.style.fontSize = limita(Math.min(pad.clientWidth / cols * 0.42, pad.clientHeight / linhas * 0.36), 30, 84) + 'px'; e.appendChild(em); }
      const tx = o.label === undefined ? '' : String(o.label);
      if (tx) { const s = h('span', 'op-texto', tx); s.style.fontSize = (tx.length <= 3 && !o.emoji ? 54 : tx.length <= 9 ? 27 : tx.length <= 18 ? 22 : 18) + 'px'; e.appendChild(s); }
      e.appendChild(h('span', 'op-certo', '✓')); fila.appendChild(e); ui.ops.push(e);
    }
  }
}
function escolher(x, y) {
  let i = -1; // distância até o retângulo: tocar no vãozinho também vale
  let melhor = 18;
  ui.ops.forEach((e, n) => { const r = e.getBoundingClientRect(); const dx = Math.max(r.left - caixa.left - x, 0, x - (r.right - caixa.left)); const dy = Math.max(r.top - caixa.top - y, 0, y - (r.bottom - caixa.top)); const d = Math.max(dx, dy); if (d < melhor) { melhor = d; i = n; } });
  if (i < 0) return;
  if (enviar({ t: 'ev', k: 'choice', v: i })) { ui.ops.forEach((e, n) => { e.classList.toggle('sim', n === i); e.classList.toggle('nao', n !== i); }); vibrar(20); }
}

// ---------- telas ----------
let telaAtual = ''; let assinatura = '';
const barra = h('header', 'topo'); const palco = h('main', 'tela'); const faixa = h('div', 'faixa'); const flutua = h('div', 'flutua'); const jogoEl = h('div', 'jogo');
const veu = h('div', 'veu'); jogoEl.appendChild(pad); jogoEl.appendChild(flutua); jogoEl.appendChild(veu);
const sinal = h('span', 'sinal'); for (let i = 0; i < 3; i++) sinal.appendChild(h('i'));
[barra, palco, jogoEl, faixa].forEach((e) => app.appendChild(e));

function mostraSinal() {
  const n = rtt < 0 ? 0 : rtt < 60 ? 3 : rtt < 160 ? 2 : 1;
  if (sinal._n !== n) { sinal._n = n; sinal.className = 'sinal s' + n; sinal.setAttribute('aria-label', ['Sem sinal', 'Sinal fraco', 'Sinal médio', 'Sinal bom'][n]); }
}
function qualTela() {
  if (!est.dentro) return est.quer && est.motivo !== 'cheia' ? 'entrando' : 'entrada';
  if (est.editando) return 'editar';
  if (est.fase === 'bingo') return 'bingo';
  if (est.fase === 'podium') return 'podio';
  if (est.fase === 'lobby' || (est.layout && est.layout.kind === 'lobby')) return 'lobby';
  if (est.fase === 'result' && est.resultado) return 'resultado';
  return 'jogo';
}
function desenhar() {
  const t = qualTela(); const antes = telaAtual; telaAtual = t;
  const c = est.dentro ? cor() : '#e23e4f'; const r = document.documentElement.style;
  r.setProperty('--cor', c); r.setProperty('--clara', mistura(c, '#ffffff', 0.42)); r.setProperty('--escura', mistura(c, TINTA, 0.42));
  document.body.className = 'em-' + t;
  topo(); faixas();
  if (t === 'jogo') {
    const s = JSON.stringify(est.layout) + eu.char + eu.slot;
    if (antes !== 'jogo' || est.layout !== ui.origem || s !== assinatura) { assinatura = s; if (antes !== 'jogo') soltarTudo(true); montarPad(); ui.origem = est.layout; }
    avisos(); return;
  }
  if (antes === 'jogo') { soltarTudo(true); pad.textContent = ''; ui = { kind: '', casa: { x: 0, y: 0 } }; }
  if ((t === 'editar' || t === 'entrada') && antes === t && palco._motivo === est.motivo) return; // não apaga o que a pessoa está digitando
  palco._motivo = est.motivo; palco.textContent = ''; palco.className = 'tela tela-' + t;
  telas[t](); if (t === 'entrada' || t === 'lobby' || t === 'podio') palco.appendChild(criaAssinatura());
}
function topo() {
  barra.textContent = '';
  if (!est.dentro) return;
  const quem = h('div', 'quem'); quem.appendChild(retrato(eu.char, cor(), 40)); const nm = h('div', 'quem-nome', eu.nome); quem.appendChild(nm); barra.appendChild(quem);
  barra.appendChild(h('span', 'vao'));
  if (souLider()) {
    if (est.fase === 'intro' || est.fase === 'result') barra.appendChild(botao('mini', est.fase === 'intro' ? 'Começar' : 'Próximo', () => enviar({ t: 'ev', k: 'next' })));
    if (['intro', 'countdown', 'play', 'result', 'bingo'].indexOf(est.fase) >= 0) { const b = botao('mini redondo' + (est.pausa ? ' tocar' : ' pausar'), '', () => enviar({ t: 'ev', k: 'pause' })); b.setAttribute('aria-label', est.pausa ? 'Continuar' : 'Pausar'); barra.appendChild(b); }
  }
  barra.appendChild(sinal);
}
function faixas() {
  let t = '';
  if (est.dentro && (!ws || ws.readyState !== 1)) t = 'Reconectando…';
  else if (est.dentro && !est.tv) t = 'A TV está desligada. Abra o jogo no computador!';
  if (faixa._t !== t) { faixa._t = t; faixa.textContent = t; faixa.classList.toggle('vista', !!t); }
}
function avisos() { // regra do jogo, segredo e pausa: por cima, sem atrapalhar os dedos
  if (telaAtual !== 'jogo') return;
  flutua.textContent = '';
  const alvoEl = ui.aviso || flutua; alvoEl.textContent = '';
  if (est.jogo && (est.fase === 'intro' || est.fase === 'countdown')) {
    const c = h('div', 'cartao-jogo'); c.appendChild(h('span', 'cj-emoji', est.jogo.emoji || '🎁')); const d = h('div', 'cj-texto');
    d.appendChild(h('b', '', est.jogo.nome)); d.appendChild(h('span', '', est.jogo.desc)); c.appendChild(d); alvoEl.appendChild(c);
  }
  if (est.segredo) { const s = h('div', 'segredo'); s.appendChild(h('small', '', '🤫 Só você está vendo')); const b = h('b', '', est.segredo); if (est.segredo.length > 22) b.style.fontSize = '20px'; s.appendChild(b); alvoEl.appendChild(s); }
  veu.textContent = ''; veu.classList.toggle('vista', est.pausa);
  if (est.pausa) { veu.appendChild(h('b', '', 'Pausado')); if (souLider()) veu.appendChild(botao('grande', 'Continuar', () => enviar({ t: 'ev', k: 'pause' }))); else veu.appendChild(h('span', '', 'Já já continua!')); }
}
let tTreme = 0;
function tremer() { if (telaAtual !== 'jogo') return; jogoEl.classList.add('treme'); clearTimeout(tTreme); tTreme = setTimeout(() => jogoEl.classList.remove('treme'), 200); }

function formulario(corDele, textoBotao, aoConfirmar) {
  const f = h('form', 'ficha'); f.setAttribute('novalidate', '');
  const lb = h('label', 'campo'); lb.appendChild(h('span', '', 'Seu nome'));
  const nome = h('input'); nome.type = 'text'; nome.maxLength = 12; nome.value = eu.nome; nome.placeholder = 'Ex.: Vovó'; nome.autocomplete = 'off'; nome.setAttribute('autocorrect', 'off'); nome.setAttribute('autocapitalize', 'words'); nome.spellcheck = false; nome.setAttribute('enterkeyhint', 'done');
  lb.appendChild(nome); f.appendChild(lb);
  f.appendChild(h('p', 'sub', 'Seu personagem'));
  const gr = h('div', 'bonecos'); let escolhido = BONECOS.indexOf(eu.char) >= 0 ? eu.char : BONECOS[0]; const itens = [];
  BONECOS.forEach((c) => {
    const b = botao('boneco', '', () => { escolhido = c; itens.forEach((i) => i.classList.toggle('sim', i === b)); });
    b.setAttribute('aria-label', NOMES[c] || c); b.appendChild(retrato(c, corDele, 64)); b.classList.toggle('sim', c === escolhido); itens.push(b); gr.appendChild(b);
  });
  f.appendChild(gr);
  const ok = h('button', 'grande', textoBotao); ok.type = 'submit'; f.appendChild(ok);
  f.addEventListener('submit', (e) => {
    e.preventDefault(); const n = nome.value.trim().slice(0, 12);
    if (!n) { nome.classList.remove('falta'); void nome.offsetWidth; nome.classList.add('falta'); nome.focus(); return; }
    nome.blur(); vibrar(20); eu.nome = n; eu.char = escolhido; guarda.set('nome', n); guarda.set('char', escolhido); aoConfirmar();
  });
  return f;
}
function reacoes() {
  const d = h('div', 'reacoes'); let ult = 0;
  ['😂', '🎉', '😍', '😱', '👏', '🎅'].forEach((e) => d.appendChild(botao('reacao', e, (b) => {
    if (agora() - ult < 200) return; ult = agora(); enviar({ t: 'ev', k: 'reacao', v: e }); b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo');
  })));
  return d;
}
function heroi(tam) { const d = h('div', 'heroi'); d.appendChild(retrato(eu.char, cor(), tam)); return d; }
const lugarTxt = (n) => n + 'º lugar';
function espLider() { return est.vipNome || (est.vip >= 0 ? 'o jogador ' + (est.vip + 1) : 'alguém'); }
function confete() { const d = h('div', 'confete'); for (let i = 0; i < 18; i++) { const p = h('i'); p.style.left = (i * 5.5 + 2) + '%'; p.style.backgroundColor = ['#ffd04f', '#fff', '#58dc86', '#ff6b6f', '#4fb0ff'][i % 5]; p.style.animationDelay = (i * 7 % 11) * 0.12 + 's'; d.appendChild(p); } return d; }

const bingo = criaBingo({ h, botao, enviar, vibrar, souLider, confete });
const telas = {
  bingo() { if (bingo.tem) palco.appendChild(bingo.raiz); else palco.appendChild(h('p', 'titulo', 'Preparando o bingo…')); if (est.pausa) { const v = h('div', 'bg-pausa'); v.appendChild(h('b', '', 'Pausado')); if (souLider()) v.appendChild(botao('grande', 'Continuar', () => enviar({ t: 'ev', k: 'pause' }))); palco.appendChild(v); } },
  entrando() { palco.appendChild(h('div', 'arvore', '🎄')); palco.appendChild(h('p', 'titulo', 'Entrando…')); palco.appendChild(botao('leve', 'Cancelar', () => saiu(''))); },
  entrada() {
    const cab = h('div', 'cab'); cab.appendChild(h('h1', '', 'Farra do Noel')); 
    const msg = { cheia: 'A sala está cheia! Tentando de novo…', expulso: 'Você saiu da sala. Quer voltar?', outra: 'O jogo foi aberto em outra aba deste celular.' }[est.motivo];
    if (msg) cab.appendChild(h('p', 'recado', msg)); palco.appendChild(cab);
    palco.appendChild(formulario('#e23e4f', est.motivo === 'outra' ? 'Jogar aqui' : 'Entrar', () => { est.quer = true; est.motivo = ''; telaCheia(); acordado(); if (ws && ws.readyState === 1) ola(); else { tentativa = 0; conectar(); } desenhar(); }));
  },
  editar() {
    palco.appendChild(formulario(cor(), 'Salvar', () => { est.editando = false; enviar({ t: 'profile', name: eu.nome, char: eu.char }); desenhar(); }));
    palco.appendChild(botao('leve', 'Voltar', () => { est.editando = false; desenhar(); }));
  },
  lobby() {
    const a = h('div', 'lado-a'); a.appendChild(heroi(150)); a.appendChild(h('p', 'titulo', eu.nome)); a.appendChild(h('p', 'sub', 'Você é o jogador ' + (eu.slot + 1))); palco.appendChild(a);
    const b = h('div', 'lado-b');
    if (!est.tv) b.appendChild(h('p', 'recado', 'Esperando a TV…'));
    else if (souLider()) { b.appendChild(botao('grande pulsa', 'INICIAR JOGO', () => { telaCheia(); enviar({ t: 'ev', k: 'start' }); })); b.appendChild(h('p', 'nota', 'Comece quando todo mundo entrar!')); } else b.appendChild(h('p', 'recado', 'Esperando ' + espLider() + ' começar'));
    b.appendChild(reacoes());
    const l = h('div', 'linha'); l.appendChild(botao('leve', 'Trocar', () => { est.editando = true; desenhar(); }));
    l.appendChild(botao('leve', 'Sair', (bt) => { if (!bt._c) { bt._c = 1; bt.textContent = 'Sair mesmo?'; setTimeout(() => { bt._c = 0; bt.textContent = 'Sair'; }, 2500); return; } if (!enviar({ t: 'leave' })) saiu(''); }));
    b.appendChild(l); palco.appendChild(b);
  },
  resultado() {
    const r = est.resultado; if (r.lugar === 1) palco.appendChild(confete());
    const a = h('div', 'lado-a'); a.appendChild(heroi(120)); a.appendChild(h('p', 'lugar', lugarTxt(r.lugar))); palco.appendChild(a);
    const b = h('div', 'lado-b'); const c = h('div', 'pontos'); c.appendChild(h('b', '', (r.ganho >= 0 ? '+' : '') + r.ganho)); c.appendChild(h('span', '', 'Total: ' + r.total)); b.appendChild(c); b.appendChild(reacoes()); palco.appendChild(b);
  },
  podio() {
    const r = est.podio; if (r && r.lugar === 1) palco.appendChild(confete());
    const a = h('div', 'lado-a'); a.appendChild(heroi(130)); a.appendChild(h('p', 'lugar', r ? (r.lugar === 1 ? 'Campeão!' : lugarTxt(r.lugar)) : 'Fim de jogo!')); a.appendChild(h('p', 'sub', r ? r.total + ' pontos no total' : 'Olhe para a TV!')); palco.appendChild(a);
    const b = h('div', 'lado-b'); b.appendChild(reacoes());
    if (souLider()) { b.appendChild(botao('grande', 'Jogar de novo', () => enviar({ t: 'ev', k: 'start' }))); b.appendChild(botao('leve', 'Voltar ao menu', () => enviar({ t: 'ev', k: 'lobby' }))); } else b.appendChild(h('p', 'nota', 'Esperando ' + espLider() + ' escolher'));
    palco.appendChild(b);
  },
};

let tMedida = 0; let medida = '';
addEventListener('resize', () => { clearTimeout(tMedida); tMedida = setTimeout(() => {
  if (telaAtual !== 'jogo') return; const m = pad.clientWidth + 'x' + pad.clientHeight;
  if (m !== medida) { medida = m; const sel = ui.ops ? ui.ops.findIndex((e) => e.classList.contains('sim')) : -1; soltarTudo(true); montarPad(); ui.origem = est.layout; if (sel >= 0) ui.ops.forEach((e, n) => e.classList.add(n === sel ? 'sim' : 'nao')); avisos(); }
}, 80); });

// ---------- tela acesa, tela cheia e gestos ----------
const VIDEO = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAsDbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAfQAADqYAAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAA1B0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAADqYAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAACAAAAAgAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAA6mAAAAAAAABAAAAAALIbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAAHgABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAACc21pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAjNzdGJsAAAAu3N0c2QAAAAAAAAAAQAAAKthdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAACAAIABIAAAASAAAAAAAAAABFUxhdmM2My4yNC4xMDAgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAAMWF2Y0MBQsAK/+EAGGdCwAqmESWwEQAAAwABAAADAAIPEiYRgAEABmjIQg8sgAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAABgAAAAAAAAABhzdHRzAAAAAAAAAAEAAAAeAABAAAAAAChzdHNzAAAAAAAAAAYAAAABAAAABgAAAAsAAAAQAAAAFQAAABoAAAAcc3RzYwAAAAAAAAABAAAAAQAAAAEAAAABAAAAjHN0c3oAAAAAAAAAAAAAAB4AAAAUAAAACgAAAAoAAAAKAAAACgAAABQAAAAKAAAACgAAAAoAAAAKAAAAFAAAAAoAAAAKAAAACgAAAAoAAAAUAAAACgAAAAoAAAAKAAAACgAAABQAAAAKAAAACgAAAAoAAAAKAAAAFAAAAAoAAAAKAAAACgAAAAoAAACIc3RjbwAAAAAAAAAeAAALSAAAC3wAAAumAAAL0AAAC/oAAAwkAAAMVAAADH4AAAyoAAAM0gAADPwAAA0sAAANVgAADYAAAA2qAAAN1AAADgQAAA4uAAAOWAAADoIAAA6sAAAO4AAADwYAAA8wAAAPWgAAD4QAAA+4AAAP3gAAEAgAABAyAAAG3XRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAIAAAAAAAOpgAAAAAAAAAAAAAAAAQEAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAACRlZHRzAAAAHGVsc3QAAAAAAAAAAQADqYAAAAQAAAEAAAAABlVtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAAB9AAAOwAFXEAAAAAAAtaGRscgAAAAAAAAAAc291bgAAAAAAAAAAAAAAAFNvdW5kSGFuZGxlcgAAAAYAbWluZgAAABBzbWhkAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAXEc3RibAAAAH5zdHNkAAAAAAAAAAEAAABubXA0YQAAAAAAAAABAAAAAAAAAAAAAQAQAAAAAB9AAAAAAAA2ZXNkcwAAAAADgICAJQACAASAgIAXQBUAAAAAAB9AAAAA/gWAgIAFFYhW5QAGgICAAQIAAAAUYnRydAAAAAAAAB9AAAAA/gAAABhzdHRzAAAAAAAAAAEAAADsAAAEAAAAAKBzdHNjAAAAAAAAAAwAAAABAAAAAQAAAAEAAAACAAAACAAAAAEAAAAHAAAABwAAAAEAAAAIAAAACAAAAAEAAAAMAAAABwAAAAEAAAANAAAACAAAAAEAAAARAAAABwAAAAEAAAASAAAACAAAAAEAAAAXAAAABwAAAAEAAAAYAAAACAAAAAEAAAAcAAAABwAAAAEAAAAdAAAACAAAAAEAAAPEc3RzegAAAAAAAAAAAAAA7AAAABUAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAABAAAAAQAAAAEAAAAjHN0Y28AAAAAAAAAHwAACzMAAAtcAAALhgAAC7AAAAvaAAAMBAAADDgAAAxeAAAMiAAADLIAAAzcAAANEAAADTYAAA1gAAANigAADbQAAA3oAAAODgAADjgAAA5iAAAOjAAADsAAAA7qAAAPEAAADzoAAA9kAAAPmAAAD8IAAA/oAAAQEgAAEDwAAAAac2dwZAEAAAByb2xsAAAAAgAAAAH//wAAABxzYmdwAAAAAHJvbGwAAAABAAAA7AAAAAEAAABidWR0YQAAAFptZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAAC1pbHN0AAAAJal0b28AAAAdZGF0YQAAAAEAAAAATGF2ZjYzLjE2LjEwMAAAAAhmcmVlAAAFMW1kYXTeAgBMYXZjNjMuMjQuMTAwAAAAQA4AAAAQZYiCAv///4eigACrz5OuvAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaHAX8sAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaKgF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaOwF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaSQBfywAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAAEGWIgQC////h6KAAKvPk668AACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaHAX8sAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaKgF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaOwF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaSQBfywAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAAEGWIggL///+HooAAq8+TrrwAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaHAX8sAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaKgF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaOwF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaSQBfywAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAAEGWIgQC////h6KAAKvPk668AACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaHAX8sAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaKgF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaOwF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaSQBfywAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAAEGWIggL///+HooAAq8+TrrwAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAAAZBmhwF/LAAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaKgF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaOwF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaSQBfywAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAAEGWIgQC////h6KAAKvPk668AACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAAAZBmhwF/LAAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaKgF/LAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaOwFvLAAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAHAAAABkGaSQBXywAAIAcAACAHAAAgBwAAIAcAACAHAAAgBwAAIAcAACAH';
const ehIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let trava = null; let video = null; let pedindo = false;
function acordado() { // precisa ser chamado dentro de um toque na primeira vez
  if (document.hidden || !est.quer) return;
  if (navigator.wakeLock && navigator.wakeLock.request) {
    if (trava || pedindo) return; pedindo = true;
    navigator.wakeLock.request('screen').then((t) => { pedindo = false; trava = t; t.addEventListener('release', () => { trava = null; }); }, () => { pedindo = false; tocarVideo(); });
  } else tocarVideo();
}
function tocarVideo() { // sem HTTPS não há wakeLock: um vídeo preto minúsculo atrás da página segura a tela acesa
  if (!video) {
    video = h('video', 'vigia'); video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', ''); video.setAttribute('aria-hidden', 'true'); video.disableRemotePlayback = true;
    video.muted = !ehIOS; // o iPhone só mantém a tela acesa com faixa de som (é silêncio puro)
    video.src = VIDEO; video.addEventListener('timeupdate', () => { if (video.currentTime > 25) video.currentTime = 0.1; }); // sem "loop": com ele o iPhone ignora
    video.addEventListener('ended', () => { video.currentTime = 0; tocarVideo(); });
    document.body.insertBefore(video, document.body.firstChild);
  }
  if (video.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
}
function telaCheia() {
  telaCheia.pedir = false;
  if (!/Android/.test(navigator.userAgent) || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* tudo bem sem */ }
}
telaCheia.pedir = true;
addEventListener('touchend', (e) => { if (!est.quer) return; acordado(); if (telaCheia.pedir && !e.touches.length) telaCheia(); });
addEventListener('click', () => { if (est.quer) acordado(); });

const naoPassiva = { passive: false };
pad.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, naoPassiva); // sem lupa, seleção, zoom nem gesto de voltar pela borda
veu.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, naoPassiva);
document.addEventListener('touchmove', (e) => { if (e.cancelable && (e.touches.length > 1 || !palco.contains(e.target))) e.preventDefault(); }, naoPassiva);
['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'].forEach((n) => document.addEventListener(n, (e) => { if (!(e.target && e.target.tagName === 'INPUT') && e.cancelable) e.preventDefault(); }, naoPassiva));
try { history.replaceState({ n: 0 }, ''); history.pushState({ n: 1 }, ''); addEventListener('popstate', () => { if (est.quer) history.pushState({ n: 1 }, ''); }); } catch (e) { /* sem histórico */ }

// ---------- início ----------
window.__controle = { est, eu, cmd, dedos, get rtt() { return rtt; }, get ws() { return ws; }, get tela() { return telaAtual; } };
const entrou = Number(guarda.get('entrou')) || 0;
if (eu.nome && entrou && Date.now() - entrou < 12 * 3600 * 1000) { est.quer = true; conectar(); }
mostraSinal(); desenhar();
import('/js/core/art.js').then((m) => {
  arte = m.art || null; if (m.COLORS && m.COLORS.length >= 6) CORES = m.COLORS; if (m.CHARS && m.CHARS.length) BONECOS = m.CHARS;
  const campo = palco.querySelector('input'); if (campo && campo.value) eu.nome = campo.value; // já começou a digitar
  const foco = campo && document.activeElement === campo;
  assinatura = ''; telaAtual = telaAtual === 'jogo' ? 'jogo' : ''; desenhar();
  if (foco) { const n = palco.querySelector('input'); if (n) n.focus(); }
}).catch(() => {});
