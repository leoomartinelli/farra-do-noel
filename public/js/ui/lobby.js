// Lobby: QR code, vagas, regras da partida e o botão JOGAR. update() só mexe no que mudou.
import { el, text, flag, attr, big, anim, setFace } from './dom.js';
import { CORES } from '../core/art.js';
import { MAX_JOGO, MAX_BINGO } from '../core/tournament.js';

const CATS = [['corrida', 'Corrida'], ['sobrevivencia', 'Sobreviver'], ['arena', 'Batalha'], ['reflexo', 'Reflexo'], ['habilidade', 'Habilidade'], ['mente', 'Cabeça']];
const ROUNDS = [3, 5, 10, 15, 20];
const TINT = ['#fff6e4', '#ffc93c', '#ff6b70', '#6fe09a'];

function title() {
  const h = el('h1.titulo', { 'aria-label': 'Farra do Noel' });
  let i = 0;
  for (const w of ['Farra', 'do', 'Noel']) {
    const word = el('span.palavra', { 'aria-hidden': 'true' });
    for (const ch of w) { const l = big('span.letra', ch); l.style.color = TINT[i % 4]; l.style.setProperty('--r', [-5, 4, -3, 6, -4, 3][i % 6] + 'deg'); l.style.setProperty('--y', [0, 7, -4, 5][i % 4] + 'px'); word.append(l); i++; }
    if (w === 'Noel') word.append(el('i.gorro'));
    h.append(word);
  }
  return h;
}
function lights() { // varal de luzinhas; dois grupos que piscam devagar
  const w = el('div.varal', { 'aria-hidden': 'true' });
  const N = 25; const cols = ['#ff5a5f', '#ffc93c', '#4cd97b', '#3fa7ff', '#ff9f45'];
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * 5; const f = u % 1; w.append(el('i.luz' + (i % 2 ? '.b' : ''), { style: { left: (i + 0.5) / N * 100 + '%', top: 10 + 4 * 38 * f * (1 - f) + 'px', background: cols[i % 5] } })); }
  return w;
}

export function createLobby({ btn, on, anchor }) {
  let s = null;
  const set = (k, v) => on.setting(k, v);

  // ----- entrar -----
  const qr = el('div.qr'); const addr = el('div.endereco');
  const netOn = el('div.rede', null, qr, addr, el('ol.passos', null, el('li', null, 'Entre no mesmo Wi-Fi do computador'), el('li', null, 'Aponte a câmera para o código')));
  const netOff = el('div.rede.sem', null, el('div.sem-icone', null, '📡'), el('h3', null, 'Sem rede por aqui'), el('p', null, 'Os celulares só entram com o computador no Wi-Fi. Conecte e tente de novo.'), btn('botao.dourado', 'Tentar de novo', () => location.reload()));
  const join = el('section.cartao.com-neve.entrar', null, el('h2', null, 'Entre pelo celular'), netOn, netOff);

  // ----- vagas -----
  const slots = CORES.map((cor, i) => {
    const pic = el('div.rosto', { style: { '--t': '132px' } }); const name = el('div.vaga-nome'); const sub = el('div.vaga-sub');
    const kick = btn('tirar', '×', () => on.kick(i), { 'aria-label': 'Remover jogador' });
    const e = el('div.vaga', { style: { '--cor': cor } }, pic, name, sub, el('div.coroa', { 'aria-hidden': 'true' }, '👑'), kick);
    anchor(i, e);
    return { e, pic, name, sub, kick, who: null };
  });
  const vagas = el('div.vagas', null, slots.map((q) => q.e));
  const who = el('h2.quantos'); const hint = el('p.dica-jogar');
  const play = btn('jogar', null, () => on.start()); const playTxt = big('span', 'JOGAR'); play.append(playTxt);
  const resume = btn('continuar', null, () => on.resume && on.resume()); const resumeTxt = el('span'); resume.append(resumeTxt);
  const centre = el('section.meio', null, who, vagas, play, resume, hint);

  // ----- regras -----
  // aria-disabled em vez de disabled: o botão no limite não perde o foco (senão o próximo Enter iniciaria o jogo)
  const stepper = (label, get, put, min, max) => {
    const v = el('b.valor'); const less = btn('passo', '−', () => { if (get() > min()) put(get() - 1); }, { 'aria-label': label + ': menos' }); const more = btn('passo', '+', () => { if (get() < max()) put(get() + 1); }, { 'aria-label': label + ': mais' });
    return { e: el('div.linha', null, el('span.rotulo', null, label), el('div.degrau', null, less, v, more)), paint() { const n = get(); text(v, n); attr(less, 'aria-disabled', n <= min()); attr(more, 'aria-disabled', n >= max()); } };
  };
  const robots = () => s.players.filter((p) => p.bot).length; const humans = () => s.players.length - robots();
  const rounds = stepper('Rodadas', () => s.settings.rounds, (n) => set('rounds', n), () => 1, () => 50);
  const chips = ROUNDS.map((n) => ({ n, b: btn('ficha', String(n), () => set('rounds', n), { 'aria-label': n + ' rodadas' }) }));
  const people = stepper('Pessoas até', () => s.settings.maxPlayers, (n) => set('maxPlayers', n), () => 1, () => MAX_JOGO);
  const bots = stepper('Robôs', robots, (n) => set('bots', n), () => 0, () => Math.max(0, s.limite - humans()));
  const toggle = (label, k) => { const b = btn('chave', null, () => set(k, !s.settings[k]), { role: 'switch' }); b.append(el('span.rotulo', null, label), el('i.trilho', null, el('i.bolinha'))); return { b, k }; };
  const toggles = [toggle('Final vale o dobro', 'finalDouble'), toggle('Música', 'music'), toggle('Sons', 'sound')];
  const countOf = (id) => s.games.filter((g) => g.category === id).length;
  const present = () => CATS.map((c) => c[0]).filter(countOf);
  const active = () => { const all = present(); const c = s.settings.categories; const r = Array.isArray(c) ? all.filter((i) => c.includes(i)) : all; return r.length ? r : all; };
  const cats = CATS.map(([id, label]) => {
    const n = el('b'); const b = btn('cat', null, () => {
      const now = active(); const next = now.includes(id) ? now.filter((i) => i !== id) : [...now, id];
      if (!next.length) { on.sfx('erro'); anim(b, [{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 220, easing: 'linear' }); return; }
      set('categories', next.length === present().length ? null : next);
    });
    b.append(el('span.cat-l', null, label), n); return { id, b, n };
  });
  const total = el('b');
  const rules = el('section.cartao.com-neve.regras', null,
    rounds.e, el('div.fichas', null, chips.map((c) => c.b)), people.e, bots.e,
    el('div.chaves', null, toggles.map((t) => t.b)),
    el('div.linha.cat-topo', null, el('span.rotulo', null, 'Tipos de jogo'), total), el('div.cats', null, cats.map((c) => c.b)));

  // ----- bingo -----
  const grupo = (label, k, ops) => { const bs = ops.map(([v, nome]) => ({ v, b: btn('cat.opcao', null, () => set(k, v)) })); bs.forEach((x, i) => x.b.append(ops[i][1])); return { e: el('div.escolhas', null, el('span.rotulo', null, label), el('div.escolhas-op', null, bs.map((x) => x.b))), paint() { for (const x of bs) attr(x.b, 'aria-pressed', s.settings[k] === x.v); } }; };
  const premio = grupo('Quem ganha?', 'bingoPremio', [['ambos', 'As duas'], ['linha', 'Linha'], ['cheia', 'Cheia']]);
  const ritmo = grupo('Ritmo', 'bingoRitmo', [['calmo', 'Calmo'], ['normal', 'Normal'], ['rapido', 'Rápido']]);
  const voz = grupo('Locutor', 'bingoVoz', [['vovo', 'Vovô'], ['moca', 'Moça'], ['muda', 'Sem voz']]);
  const bots2 = stepper('Robôs', robots, (n) => set('bots', n), () => 0, () => Math.max(0, s.limite - humans()));
  const chaves2 = [toggle('Lembrar esquecidos', 'bingoAjuda'), toggle('Música', 'music'), toggle('Sons', 'sound')];
  const rulesB = el('section.cartao.com-neve.regras.regras-bingo', null, premio.e, ritmo.e, voz.e, bots2.e, el('div.chaves', null, chaves2.map((x) => x.b)));
  const abas = [['jogos', 'Minijogos'], ['bingo', 'Bingo']].map(([v, nome]) => ({ v, b: btn('aba', nome, () => set('modo', v), { role: 'tab' }) }));
  const root = el('div.lobby', null, lights(), title(), el('div.abas', { role: 'tablist' }, abas.map((a) => a.b)), join, centre, rules, rulesB);
  let lastQr; let first = true;

  function update(next) {
    s = next;
    const has = !!s.url; flag(join, 'offline', !has);
    if (has) { if (lastQr !== s.qrSvg) { lastQr = s.qrSvg; qr.innerHTML = s.qrSvg; } text(addr, s.url.replace(/^http:\/\//, '')); flag(addr, 'longo', s.url.length > 26); }
    let free = Math.max(0, s.limite - s.players.length);
    // mostra só as vagas que cabem: poucas pessoas, cartões grandes; muita gente, cartões menores
    const alto = Math.max(-1, ...s.players.map((p) => p.slot)) + 1; const vis = s.limite <= 6 ? 6 : s.limite <= MAX_JOGO ? s.limite : Math.min(MAX_BINGO, Math.max(12, alto + (free ? 1 : 0)));
    vagas.dataset.n = vis <= 6 ? 6 : vis <= 12 ? 12 : vis <= 20 ? 20 : 30;
    slots.forEach((q, i) => {
      const p = s.players.find((o) => o.slot === i); const id = p ? (p.bot ? 'bot' : 'gente') : '';
      const closed = !p && free <= 0; if (!p) free--;
      q.e.hidden = i >= vis && !p;
      setFace(q.pic, p, 132);
      flag(q.e, 'cheia', p); flag(q.e, 'fechada', closed); flag(q.e, 'robo', p && p.bot); flag(q.e, 'lider', p && !p.bot && s.vip === i); flag(q.e, 'caiu', p && !p.bot && p.online === false);
      text(q.name, p ? p.name : closed ? 'Fechada' : 'Vaga livre');
      text(q.sub, !p ? '' : p.bot ? '🤖 robô' : p.online === false ? 'sem sinal' : s.vip === i ? 'líder' : 'pronto!');
      q.kick.hidden = !p || !!p.bot;
      if (id && id !== q.who && !first) anim(q.e, [{ transform: 'scale(.7) rotate(-5deg)' }, { transform: 'none' }], { duration: 420 });
      q.who = id;
    });
    first = false;
    text(who, s.players.length ? `Na festa: ${s.players.length} de ${s.limite}` : 'Quem vem brincar?');
    flag(play, 'esperando', !s.players.length);
    const bingo = s.settings.modo === 'bingo'; rules.hidden = bingo; rulesB.hidden = !bingo; for (const a of abas) attr(a.b, 'aria-selected', (a.v === 'bingo') === bingo);
    text(playTxt, bingo ? 'BINGO!' : 'JOGAR'); premio.paint(); ritmo.paint(); voz.paint(); bots2.paint(); for (const c of chaves2) attr(c.b, 'aria-checked', s.settings[c.k] !== false);
    const salvo = s.saved && !bingo; resume.hidden = !salvo; flag(centre, 'com-salvo', salvo);
    if (s.saved) text(resumeTxt, `Continuar campeonato (rodada ${s.saved.round} de ${s.saved.total})`);
    text(hint, !s.players.length ? 'Conecte um celular ou ponha um robô' : s.vip >= 0 ? 'Enter aqui, ou o líder 👑 no celular' : 'Aperte Enter para começar');
    rounds.paint(); people.paint(); bots.paint();
    for (const c of chips) attr(c.b, 'aria-pressed', c.n === s.settings.rounds);
    for (const t of toggles) attr(t.b, 'aria-checked', !!s.settings[t.k]);
    const onNow = active(); let sum = 0;
    for (const c of cats) { const n = countOf(c.id); text(c.n, n); c.b.disabled = !n; const yes = n > 0 && onNow.includes(c.id); if (yes) sum += n; attr(c.b, 'aria-pressed', yes); }
    text(total, sum === s.games.length ? `${sum} ${sum === 1 ? 'jogo' : 'jogos'}` : `${sum} de ${s.games.length} jogos`);
  }
  return { root, update };
}
