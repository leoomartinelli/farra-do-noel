import test from 'node:test';
import assert from 'node:assert/strict';
import { rankSession } from '../public/js/core/ranking.js';
import { createTournament, AWARDS, MIN_AWARD, COMEBACK } from '../public/js/core/tournament.js';

const people = (n) => Array.from({ length: n }, (_, i) => ({ slot: i, id: 'p' + i, name: 'J' + i }));
const CATS = ['corrida', 'sobrevivencia', 'arena', 'reflexo', 'habilidade', 'mente'];
const KINDS = ['stick', 'button', 'lr'];
const deck = (n, cat = (i) => CATS[i % 6]) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, category: cat(i), controls: { kind: KINDS[i % 3] } }));
const tour = (o = {}) => { const { players = people(4), games = deck(30), recent, saved, ...s } = o; return createTournament({ settings: { rounds: 10, categories: null, finalDouble: true, ...s }, players, games, recent, saved }); };
const order = (ps, extra = {}) => ps.map((player, i) => ({ player, place: i + 1, detail: '', zero: false, ...extra }));
const game = { id: 'x', category: 'corrida' };
/** joga uma rodada com a ordem de chegada dada */
const play = (t, ps, extra) => { t.next(ps.length); return t.apply(order(ps, extra), game); };

function rank(win, n, { score = {}, out = {}, done = {}, progress = {}, teams, teamScore = [0, 0] } = {}) {
  const ps = people(n); const map = (o) => new Map(Object.entries(o).map(([i, v]) => [ps[i], v]));
  const base = new Map(ps.map((p) => [p, 0]));
  const rows = rankSession({ players: ps, game: { win }, score: new Map([...base, ...map(score)]), out: map(out), done: map(done), progress: map(progress), teams: teams ? teams.map((t) => t.map((i) => ps[i])) : null, teamScore });
  return { rows, places: ps.map((p) => rows.find((r) => r.player === p).place), zeros: ps.map((p) => rows.find((r) => r.player === p).zero) };
}

test('corrida: chegada, depois progresso, zerado por último', () => {
  const r = rank('race', 5, { done: { 2: 9.5, 0: 12 }, progress: { 1: 40, 3: 80 } });
  assert.deepEqual(r.places, [2, 4, 1, 3, 5]);
  assert.deepEqual(r.zeros, [false, false, false, false, true]);
  assert.equal(r.rows[0].detail, '9,5s');
});
test('sobrevivência: último vivo, tempo e desempate por pontos', () => {
  assert.deepEqual(rank('survival', 4, { out: { 0: 5, 1: 9, 2: 5 } }).places, [3, 2, 3, 1]);
  assert.deepEqual(rank('survival', 3, { score: { 1: 3 } }).places, [2, 1, 2]);
});
test('pontos: empate divide o lugar e pula o seguinte', () => {
  assert.deepEqual(rank('score', 4, { score: { 0: 5, 1: 5, 2: 3, 3: 9 } }).places, [2, 2, 4, 1]);
});
test('NaN e indefinido viram zero sem quebrar a ordem', () => {
  assert.deepEqual(rank('score', 4, { score: { 0: NaN, 1: undefined, 2: 4, 3: 1 } }).places, [3, 3, 1, 2]);
  assert.deepEqual(rank('race', 3, { progress: { 0: NaN, 1: 7 } }).places, [2, 1, 2]);
  assert.equal(rank('race', 2, { done: { 0: NaN, 1: 8 } }).places[1], 1);
  assert.deepEqual(rank('score', 2, { teams: [[0], [1]], teamScore: [NaN, 2] }).places, [2, 1]);
});
test('times desiguais: o lugar é do time', () => {
  assert.deepEqual(rank('score', 5, { teams: [[0, 1, 2], [3, 4]], teamScore: [7, 3] }).places, [1, 1, 1, 2, 2]);
  assert.deepEqual(rank('score', 5, { teams: [[0, 1, 2], [3, 4]], teamScore: [3, 3] }).places, [1, 1, 1, 1, 1]);
  // sem pontos de time: média por pessoa, ou o último integrante vivo
  assert.deepEqual(rank('score', 3, { teams: [[0, 1], [2]], score: { 0: 3, 1: 3, 2: 4 } }).places, [2, 2, 1]);
  assert.deepEqual(rank('survival', 3, { teams: [[0, 1], [2]], out: { 0: 2, 2: 6 } }).places, [1, 1, 2]);
});
test('todos zerados: empatam, sem vitória, ganhando só o mínimo', () => {
  for (const [win, n, o] of [['score', 3], ['race', 3], ['score', 1], ['score', 2, { score: { 0: -2 } }], ['score', 4, { teams: [[0, 1, 2], [3]] }]]) {
    const r = rank(win, n, o); assert.ok(r.rows.every((x) => x.place === 1 && x.zero));
    const t = tour({ players: people(n) }); t.next(n);
    assert.ok(t.apply(r.rows, game).every((x) => x.gain === MIN_AWARD));
    assert.equal(t.standings(people(n))[0].wins, 0);
  }
});
test('1 jogador recebe prêmio normal quando joga', () => {
  const r = rank('score', 1, { score: { 0: 4 } }); const t = tour({ players: people(1) });
  for (let i = 0; i < 3; i++) { t.next(1); assert.equal(t.apply(r.rows, game)[0].gain, AWARDS[0]); }
});

test('todos pontuam, o 1º ganha mais e a final vale o dobro', () => {
  const ps = people(6); const t = tour({ players: ps, rounds: 2 });
  assert.deepEqual(play(t, ps).map((r) => r.gain), AWARDS);
  const rows = play(t, [...ps].reverse());
  assert.ok(t.isFinal); assert.deepEqual(rows.map((r) => r.gain), AWARDS.map((n) => n * 2));
  const off = tour({ players: ps, rounds: 1, finalDouble: false });
  assert.deepEqual(play(off, ps).map((r) => r.gain), AWARDS);
});
test('bônus de sequência e de virada; gain = base + bônus', () => {
  const ps = people(3); const [a, b, c] = ps; const t = tour({ players: ps });
  play(t, ps); assert.equal(play(t, ps)[0].bonus[0].n, 1);
  const rows = play(t, [a, c, b]);
  assert.deepEqual(rows[0].bonus, [{ label: '3 vitórias seguidas', n: 2 }]);
  assert.deepEqual(rows[1].bonus, [{ label: 'Virada', n: COMEBACK }]);
  assert.deepEqual(rows[2].bonus, []);
  for (const r of rows) assert.equal(r.gain, r.bonus.reduce((s, x) => s + x.n, r.base));
  assert.equal(rows[0].total, 33);
});

test('não repete até acabarem todos, mesmo com 50 rodadas', () => {
  for (let k = 0; k < 50; k++) {
    const t = tour({ rounds: 50, recent: ['g1', 'g2', 'g3'] });
    const ids = Array.from({ length: 50 }, () => t.next(4).id);
    assert.equal(new Set(ids.slice(0, 30)).size, 30); assert.equal(new Set(ids.slice(30)).size, 20);
    ids.forEach((id, i) => assert.ok(!ids.slice(Math.max(0, i - 15), i).includes(id)));
  }
});
test('categorias nunca iguais em seguida, mesmo com baralho torto', () => {
  const torto = deck(20, (i) => (i < 10 ? 'corrida' : CATS[1 + (i % 5)]));
  for (let k = 0; k < 200; k++) for (const [games, rounds] of [[deck(30), 50], [torto, 20]]) {
    const t = tour({ rounds, games }); let last;
    for (let i = 0; i < rounds; i++) { const g = t.next(4); assert.notEqual(g.category, last?.category, `rodada ${i + 1}`); last = g; }
  }
});
test('evita recentes e o mesmo controle em seguida', () => {
  const games = deck(30).map((g, i) => ({ ...g, controls: { kind: KINDS[Math.floor(i / 6) % 3] } }));
  const recent = games.slice(0, 12).map((g) => g.id); let same = 0;
  for (let k = 0; k < 200; k++) {
    const t = tour({ games, recent, rounds: 5 }); let last;
    for (let i = 0; i < 5; i++) { const g = t.next(4); assert.ok(!recent.includes(g.id)); if (g.controls.kind === last?.controls.kind) same++; last = g; }
  }
  assert.equal(same, 0);
});
test('respeita minPlayers e categorias; sem opção ainda devolve um jogo', () => {
  const games = deck(12).map((g, i) => ({ ...g, minPlayers: i % 2 ? 3 : 1 }));
  const t = tour({ games, rounds: 50, categories: ['corrida', 'arena'] });
  for (let i = 0; i < 50; i++) { const g = t.next(2); assert.ok(g.minPlayers === 1 && ['corrida', 'arena'].includes(g.category)); }
  assert.ok(tour({ games, categories: ['nada'] }).next(1));
  assert.ok(tour({ games: [{ id: 'só', category: 'arena', minPlayers: 3 }] }).next(1));
});
test('sorteio varia entre campeonatos e cobre todos os jogos', () => {
  const first = new Map();
  for (let i = 0; i < 6000; i++) { const id = tour().next(4).id; first.set(id, (first.get(id) || 0) + 1); }
  assert.equal(first.size, 30);
  for (const n of first.values()) assert.ok(n > 120 && n < 290, `frequência ${n}`);
});

test('desempate: vitórias, segundos, última rodada; empate total divide', () => {
  const [a, b, c] = people(3);
  const make = (...rounds) => {
    const t = tour({ players: [a, b, c] });
    for (const places of rounds) t.history.push({ game: 'x', category: 'arena', rows: [a, b, c].map((p, i) => ({ key: p.id, slot: i, place: places[i], zero: false })) });
    return t.standings([a, b, c]).map((r) => [r.player.id, r.place]);
  };
  assert.deepEqual(make([2, 1, 3])[0], ['p1', 1]);
  assert.deepEqual(make([1, 3, 2], [3, 1, 2], [3, 2, 1]).map((r) => r[0]), ['p2', 'p1', 'p0']);
  assert.deepEqual(make([1, 2, 3], [2, 1, 3]), [['p1', 1], ['p0', 2], ['p2', 3]]);
  assert.deepEqual(make([1, 1, 3]), [['p0', 1], ['p1', 1], ['p2', 3]]);
});

test('entrada no meio, volta e troca de dono da vaga', () => {
  const ps = people(3); const t = tour({ players: ps }); play(t, ps); play(t, ps);
  const total = (p) => t.standings([p])[0].total; const low = total(ps[2]);
  const novo = { slot: 3, id: 'novo' }; t.addPlayer(novo, [...ps, novo]); assert.equal(total(novo), low);
  const outro = { slot: 0, id: 'outro' }; t.addPlayer(outro, [outro, ps[1]]); assert.equal(total(outro), total(ps[1]));
  assert.equal(t.standings([outro])[0].wins, 0);
  const robo = { slot: 1, bot: true }; t.addPlayer(robo); assert.equal(total(robo), low);
  const antes = total(ps[0]); t.addPlayer({ ...ps[0], name: 'Voltei' }); assert.equal(total(ps[0]), antes);
});

test('salvar e retomar pela TV recarregada', () => {
  const ps = people(3); const t = tour({ players: ps, rounds: 4, recent: ['g5'] }); play(t, ps); play(t, ps);
  t.next(3); // rodada interrompida
  const saved = JSON.parse(JSON.stringify(t.save()));
  const r = tour({ players: [], rounds: 9, saved });
  assert.equal(r.round, 2); assert.equal(r.total, 4); assert.deepEqual(r.standings(ps), t.standings(ps));
  assert.ok(!t.used.includes(r.next(3).id));
  assert.equal(r.apply(order(ps), game)[0].bonus[0].label, '3 vitórias seguidas');
  play(r, ps); assert.ok(r.isFinal); assert.equal(t.history.length, 2);
  assert.equal(tour({ saved: { lixo: 1 } }).round, 0);
});

test('todo mundo recebe um prêmio diferente', () => {
  for (let k = 0; k < 300; k++) {
    const ps = people(1 + (k % 6)); const rounds = 1 + (k % 12); const t = tour({ players: ps, rounds });
    for (let i = 0; i < rounds; i++) { const g = t.next(6); t.apply(order(ps.slice().sort(() => Math.random() - 0.5)), g); }
    const novo = { slot: 5, id: 'agora' }; const list = ps.length < 6 ? [...ps, novo] : ps;
    const h = t.honors(list);
    assert.deepEqual(h.map((x) => x.player), list); assert.equal(new Set(h.map((x) => x.title)).size, list.length);
    assert.ok(h.every((x) => x.emoji && x.why && !/undefined|NaN|Infinity/.test(x.why)));
  }
});
test('prêmios contam a história certa', () => {
  const ps = people(3); const [a, b, c] = ps; const t = tour({ players: ps, rounds: 6 });
  play(t, [a, b, c]); play(t, [a, b, c]); for (let i = 0; i < 4; i++) play(t, [c, b, a]);
  const h = Object.fromEntries(t.honors(ps).map((x) => [x.player.id, x]));
  assert.equal(h.p2.title, 'Virada do Ano'); assert.equal(h.p2.why, 'saiu do 3º para o 1º lugar');
  assert.equal(h.p0.title, 'Pé-Frio Simpático'); assert.equal(h.p1.title, 'Quase Lá');
});

test('mil campeonatos: o melhor vence bastante, mas não sempre, e a final decide', () => {
  const ps = people(6); let best = 0; let turned = 0; const N = 1000;
  for (let k = 0; k < N; k++) {
    const t = tour({ players: ps }); let before;
    for (let r = 0; r < 10; r++) {
      before = t.standings(ps)[0].player;
      const force = new Map(ps.map((p, i) => [p, (5 - i) * 0.24 + (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73]));
      play(t, ps.slice().sort((x, y) => force.get(y) - force.get(x)));
    }
    const end = t.standings(ps)[0].player; if (end === ps[0]) best++; if (end !== before) turned++;
  }
  assert.ok(best > N * 0.4 && best < N * 0.75, `melhor venceu ${best}`);
  assert.ok(turned > N * 0.15, `final virou ${turned}`);
});
