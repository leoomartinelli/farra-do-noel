// Apresentação do minijogo: nome, regra, desenho do controle e como se vence.
import { el, big, anim } from './dom.js';

const WIN = {
  race: ['🏁', 'Primeiro a chegar', 'Chegue o mais rápido que puder'],
  survival: ['🛟', 'Último de pé', 'Aguente o máximo que puder'],
  score: ['⭐', 'Quem fizer mais pontos', 'Faça o máximo de pontos'],
};
const key = (cls, ch, label) => el('div.tecla-grupo', null, el('div.tecla' + cls, null, ch), label ? el('span', null, label) : null);

/** celular desenhado com o controle do jogo */
export function phoneArt(c = {}) {
  const box = el('div.celular.k-' + (c.kind || 'espera')); const k = c.kind;
  const A = c.a ? [key('.a', 'A', c.a)] : []; const B = c.b ? [key('.b', 'B', c.b)] : [];
  if (k === 'stick') box.append(el('div.alavanca', null, el('i')), ...A, ...B);
  else if (k === 'button') box.append(el('div.botaozao', null, c.a || 'Aperte!'));
  else if (k === 'lr') box.append(key('.seta', '◀'), ...A, key('.seta', '▶'));
  else if (k === 'dpad') box.append(el('div.cruz', null, el('i.c', null, '▲'), el('i.e', null, '◀'), el('i.d', null, '▶'), el('i.x', null, '▼')), ...A);
  else if (k === 'choice') {
    const o = (c.options || []).slice(0, 6); const g = el('div.opcoes', { style: { '--n': o.length > 4 ? 3 : 2 } });
    o.forEach((q, i) => g.append(el('div.opcao', { style: { background: q.color || ['#e2344b', '#2f86d6', '#1f8a5b', '#b5651d', '#8b4bc4', '#c2417c'][i] } }, q.emoji || q.label))); box.append(g);
  } else box.append(el('div.olho', null, '👀'));
  return box;
}

export function introCard(s) {
  const g = s.game; const last = s.round >= s.total; const solo = s.players && s.players.length === 1; const w = WIN[g.win] || WIN.score;
  const medal = el('div.medalha', null, el('span', null, g.emoji));
  const card = el('section.cartao.com-neve.intro-cartao', null,
    el('div.intro-topo', null, medal, el('div', null, big('h1.intro-nome' + (g.name.length > 15 ? '.longo' : ''), g.name), el('p.intro-regra', null, g.desc))),
    el('div.intro-base', null,
      el('div.quadro', null, phoneArt(g.controls), el('p', null, g.howto || (g.controls && g.controls.prompt) || 'Olhe para o seu celular')),
      el('div.quadro.vence', null, el('span.vence-i', null, w[0]), el('p', null, solo ? w[2] : w[1]))));
  const ribbon = el('div.fita', null, last && s.total > 1 ? `Última rodada! (${s.round} de ${s.total})` : `Rodada ${s.round} de ${s.total}`);
  const root = el('div.intro', null, el('div.intro-caixa', null, card, ribbon, s.multiplier > 1 ? el('div.dobro', null, el('small', null, 'vale o'), el('b', null, 'DOBRO')) : null), el('p.dica', null, 'Enter ou celular do líder para pular'));
  anim(card, [{ transform: 'translateY(120px) scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480 });
  anim(ribbon, [{ transform: 'translateX(-50%) scale(0)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 420, delay: 220, fill: 'backwards' });
  anim(medal, [{ transform: 'rotate(-200deg) scale(0)' }, { transform: 'none' }], { duration: 650, delay: 180, fill: 'backwards' });
  return root;
}
