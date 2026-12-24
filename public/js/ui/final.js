// Resultado da rodada (cabe em 8 s) e pódio.
import { el, text, big, bigText, anim, face, figure, num } from './dom.js';

export function resultCard(s, { later, tween, on, anchor }) {
  const n = s.rows.length; const ROW = n > 6 ? Math.floor(680 / n) : 112; const F = n > 6 ? 54 : 84; const gen = new Map(s.standings.map((r, i) => [r.player.slot, { ...r, i }]));
  const nobody = s.rows.some((r) => r.zero); // ninguém pontuou: nada de medalha
  const head = big('h1.res-titulo', s.game.name);
  const sub = el('p.res-sub', null, nobody ? 'Ninguém pontuou desta vez!' : s.multiplier > 1 ? 'Valeu o dobro!' : `Rodada ${s.round} de ${s.total}`);
  const list = el('div.res-lista' + (n > 6 ? '.muitos' : ''), { style: { height: n * ROW + 'px', '--linha': ROW + 'px' } });
  const place = (o, i) => { o.box.style.transform = `translateY(${i * ROW}px)`; };
  const setMedal = (o, p) => { text(o.medal, p + 'º'); o.medal.className = 'lugar l' + p; };
  const rows = s.rows.map((r, i) => {
    const g = gen.get(r.player.slot) || { place: r.place, i, total: r.total };
    const medal = nobody ? el('b.lugar', null, '–') : el('b.lugar.l' + r.place, null, r.place + 'º');
    const gain = el('b.ganho', null, '+0'); const tot = el('b.total', null, num(r.total - r.gain)); const move = el('span.mexeu');
    const chips = (r.bonus || []).filter((b) => !/dobro/i.test(b.label)).slice(0, 2).map((b) => el('span.bonus', null, `${b.label} +${num(b.n)}`));
    if (Number.isInteger(r.team) && r.team >= 0) chips.unshift(el('span.bonus.do-time', null, `Time ${r.team + 1}`));
    const line = el('div.res-linha', { style: { '--cor': r.player.color } }, medal, face(r.player, F), el('span.res-nome', null, r.player.name),
      el('div.res-a', null, chips, el('span.res-det', null, r.detail), gain), el('div.res-b', null, move, tot, el('small', null, 'pts')));
    const o = { r, g, medal, gain, tot, move, box: el('div.res-pos', null, line), before: r.total - r.gain };
    anchor(r.player.slot, line); place(o, i); list.append(o.box);
    const passo = Math.min(190, 1140 / n); const wait = 250 + (n - 1 - i) * passo; // o último entra primeiro, o vencedor por fim
    anim(line, [{ transform: 'translateX(-420px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: wait, fill: 'backwards' });
    later(wait, () => on.sfx('passo'));
    return o;
  });
  later(350 + Math.min(n * 190, 1140), () => { if (!nobody) on.sfx('ponto'); tween(700, (k) => rows.forEach((o) => text(o.gain, '+' + num(k < 1 ? Math.round(o.r.gain * k) : o.r.gain)))); });
  // classificação geral: primeiro como estava, depois soma e reordena
  const old = rows.slice().sort((a, b) => b.before - a.before || a.g.i - b.g.i); const fresh = rows.every((o) => !o.before);
  const card = el('section.cartao.com-neve.resultado', null, head, sub, list);
  const left = s.total - s.round; const t2 = 3500; const t3 = fresh ? t2 + 250 : t2 + 1000;
  later(t2, () => {
    on.sfx('whoosh'); bigText(head, 'Classificação geral'); text(sub, left <= 0 ? 'Fim das rodadas! Vem aí o pódio' : left === 1 ? 'Só falta uma rodada!' : `Faltam ${left} rodadas`);
    anim(head, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
    card.classList.add('geral');
    if (!fresh) { for (const o of rows) { o.was = 1 + old.findIndex((q) => q.before === o.before); setMedal(o, o.was); } old.forEach(place); }
  });
  later(t3, () => { on.sfx('ponto'); tween(750, (k) => rows.forEach((o) => text(o.tot, num(k < 1 ? Math.round(o.before + o.r.gain * k) : o.r.total)))); });
  later(t3 + (fresh ? 0 : 500), () => rows.forEach((o) => {
    place(o, o.g.i); setMedal(o, o.g.place);
    const d = (o.was || o.g.place) - o.g.place; if (!d) return;
    text(o.move, (d > 0 ? '▲' : '▼') + Math.abs(d)); o.move.classList.add(d > 0 ? 'sobe' : 'desce');
    anim(o.move, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 350, delay: 500, fill: 'backwards' });
  }));
  anim(card, [{ transform: 'translateY(80px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
  return el('div.centro', null, card, el('p.dica', null, 'Enter ou celular do líder para continuar'));
}

function confetti() {
  const w = el('div.confete', { 'aria-hidden': 'true' }); const cols = ['#ff5a5f', '#ffc93c', '#4cd97b', '#3fa7ff', '#fff6e4'];
  for (let i = 0; i < 34; i++) w.append(el('i', { style: { left: Math.random() * 100 + '%', background: cols[i % 5], '--d': 4 + Math.random() * 4 + 's', '--a': -Math.random() * 8 + 's', '--g': (Math.random() < 0.5 ? -1 : 1) * (300 + Math.random() * 500) + 'deg' } }));
  return w;
}

export function podiumCard(s, { btn, later, on, anchor }) {
  const st = s.standings; const names = st.filter((r) => r.place === 1).map((r) => r.player.name);
  const ttl = names.length === 1 ? `Vitória de ${names[0]}!` : names.length === 2 ? `Vitória de ${names[0]} e ${names[1]}!` : 'Empate geral no topo!';
  const head = big('h1.pod-titulo' + (ttl.length > 34 ? '.minimo' : ttl.length > 22 ? '.longo' : ''), ttl);
  const top = st.slice(0, 3); const steps = el('div.degraus');
  [1, 0, 2].forEach((pos) => {
    const r = top[pos]; if (!r) return; const lvl = Math.min(3, r.place);
    const hero = el('div.heroi', null, r.place === 1 ? el('span.heroi-coroa', null, '👑') : null, figure(r.player, r.place === 1 ? 250 : 205));
    const col = el('div.coluna.p' + lvl, { style: { '--cor': r.player.color } }, hero, el('div.bloco', null, el('b.bloco-n', null, r.place + 'º'), el('span.bloco-nome', null, r.player.name), el('span.bloco-pts', null, num(r.total) + ' pts')));
    anchor(r.player.slot, hero); steps.append(col);
    const wait = 300 + (top.length - 1 - pos) * 650;
    anim(col, [{ transform: 'translateY(900px)' }, { transform: 'none' }], { duration: 620, delay: wait, easing: 'cubic-bezier(.2,1.1,.4,1)', fill: 'backwards' });
    later(wait, () => on.sfx(pos ? 'tambor' : 'vence'));
  });
  const end = 300 + top.length * 650;
  anim(head, [{ transform: 'scale(0) rotate(-8deg)' }, { transform: 'none' }], { duration: 600, delay: end - 300, fill: 'backwards' });
  const pop = (e, i) => { anim(e, [{ transform: 'translateY(50px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: end + 200 + i * 140, fill: 'backwards' }); return e; };
  const honors = (s.honors || []).slice(0, 10).map((h, i) => pop(el('div.premio', null, el('span.premio-i', null, h.emoji), el('div', null, el('b', null, h.title), el('span', null, el('em', null, h.player.name), h.why ? ': ' + h.why : ''))), i));
  const rest = st.slice(3).map((r, i) => { const e = pop(el('div.resto', { style: { '--cor': r.player.color } }, el('b.lugar.l' + r.place, null, r.place + 'º'), face(r.player, st.length > 6 ? 44 : 70), el('span.res-nome', null, r.player.name), el('b.total', null, num(r.total))), i); anchor(r.player.slot, e); return e; });
  return el('div.podio' + (st.length > 6 ? '.muitos' : ''), null, confetti(), head, el('div.pod-esq', null, honors), steps,
    el('div.pod-dir', null, rest, el('div.pod-botoes', null, btn('botao.verde.enorme', 'Jogar de novo', () => on.start()), btn('botao.claro', 'Menu', () => on.lobby()))));
}
