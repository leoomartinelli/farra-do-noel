// Campeonato: sorteio dos jogos, pontos, classificação geral e prêmios. Sem DOM.
export const AWARDS = [10, 7, 5, 3, 2, 1];
export const AWARDS_CHEIO = [12, 10, 8, 7, 6, 5, 4, 3, 2, 1]; // de 7 a 10 pessoas
export const MAX_JOGO = 10; export const MAX_BINGO = 30;
export const MIN_AWARD = 1; // quem zerou a rodada
export const STREAK = [0, 0, 1, 2]; // bônus na 2ª vitória seguida, e da 3ª em diante
export const COMEBACK = 3; // quem estava em último no geral e não ficou em último na rodada
export const DEFAULT_SETTINGS = { rounds: 10, maxPlayers: MAX_JOGO, bots: 0, categories: null, finalDouble: true, modo: 'jogos', bingoPremio: 'ambos', bingoRitmo: 'normal', bingoVoz: 'vovo', bingoAjuda: true, music: true, sound: true };

/** identidade da pessoa: os pontos são dela, não da vaga */
const keyOf = (p) => (p.bot ? `robo${p.slot}` : p.id ?? `vaga${p.slot}`);
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** settings acima; players [{slot,id,name,bot,...}]; games = módulos; recent = ids já jogados em campeonatos anteriores;
 *  saved = resultado de save() para retomar. */
export function createTournament({ settings, players, games, recent = [], saved = null }) {
  if (!Array.isArray(saved?.history) || !Array.isArray(saved.points) || !saved.settings) saved = null;
  if (saved) { saved = structuredClone(saved); settings = saved.settings; recent = saved.recent || []; }
  const history = saved ? saved.history : [];
  const points = new Map(saved ? saved.points : []);

  const winsRow = (r) => r.place === 1 && !r.zero;
  const rowsOf = (key) => history.map((h) => h.rows.find((r) => r.key === key));
  function streak(key) { // vitórias seguidas até agora
    let n = 0;
    for (const r of rowsOf(key).reverse()) { if (!r || !winsRow(r)) break; n++; }
    return n;
  }

  const t = {
    settings, history, points, round: history.length, total: Math.max(1, settings.rounds | 0), used: saved ? saved.used || [] : [],
    /** idempotente. Quem chega no meio começa com os pontos do último colocado; `list` = quem está jogando agora. */
    addPlayer(p, list) {
      const key = keyOf(p);
      if (points.has(key)) return;
      const now = list ? list.map(keyOf) : (history.at(-1)?.rows || []).map((r) => r.key);
      const known = now.filter((k) => points.has(k)).map((k) => points.get(k));
      points.set(key, history.length && known.length ? Math.min(...known) : 0);
    },
    /** sorteia o próximo jogo e avança a rodada */
    next(count) {
      const fits = games.filter((g) => (g.minPlayers || 1) <= count);
      const chosen = fits.filter((g) => !settings.categories || settings.categories.includes(g.category));
      const base = [chosen, fits, games].find((l) => l.length);
      const plays = (g) => t.used.filter((id) => id === g.id).length;
      const least = Math.min(...base.map(plays));
      let pool = base.filter((g) => plays(g) === least); // ninguém repete até acabarem todos
      const prefer = (ok) => { const l = pool.filter(ok); if (l.length) pool = l; };
      const lately = t.used.slice(-Math.ceil(base.length / 2)); // só pesa depois que o baralho recomeça
      if (least) prefer((g) => !lately.includes(g.id));
      const last = games.find((g) => g.id === t.used.at(-1));
      if (last) prefer((g) => g.category !== last.category);
      // não deixa sobrar uma categoria só para o fim
      const deck = base.filter((g) => plays(g) === least);
      const left = Math.min(t.total - t.round - 1, deck.length - 1);
      prefer((g) => deck.every((k) => {
        const others = deck.filter((o) => o !== g && o.category !== k.category).length;
        return left <= 2 * others + (k.category === g.category ? 0 : 1);
      }));
      prefer((g) => !recent.includes(g.id));
      if (last) prefer((g) => g.controls?.kind !== last.controls?.kind);
      const game = pickOne(pool);
      t.used.push(game.id); t.round++;
      return game;
    },
    get isFinal() { return t.round >= t.total; },
    get multiplier() { return t.isFinal && settings.finalDouble ? 2 : 1; },
    /** ranking de rankSession -> [{player, place, detail, base, bonus: [{label, n}], gain, total}]; gain = base + bônus */
    apply(ranking, game) {
      ranking.forEach((r) => t.addPlayer(r.player, ranking.map((o) => o.player)));
      const before = ranking.map((r) => points.get(keyOf(r.player)));
      const low = Math.min(...before); const trailing = history.length >= 2 && Math.max(...before) > low;
      const worst = Math.max(...ranking.map((r) => r.place));
      const premios = ranking.length > AWARDS.length ? AWARDS_CHEIO : AWARDS;
      const rows = ranking.map((r, i) => {
        const key = keyOf(r.player); const bonus = [];
        const base = r.zero ? MIN_AWARD : premios[r.place - 1] ?? MIN_AWARD;
        if (t.multiplier > 1) bonus.push({ label: 'Final em dobro', n: base * (t.multiplier - 1) });
        if (winsRow(r) && ranking.length > 1) {
          const n = streak(key) + 1; const extra = STREAK[Math.min(n, STREAK.length - 1)];
          if (extra) bonus.push({ label: `${n} vitórias seguidas`, n: extra });
        }
        if (trailing && before[i] === low && r.place < worst && !r.zero) bonus.push({ label: 'Virada', n: COMEBACK });
        const gain = bonus.reduce((s, b) => s + b.n, base); const total = before[i] + gain;
        points.set(key, total);
        return { ...r, base, bonus, gain, total };
      });
      history.push({
        game: game.id, category: game.category,
        rows: rows.map((r) => ({ key: keyOf(r.player), slot: r.player.slot, place: r.place, gain: r.gain, total: r.total, zero: !!r.zero })),
      });
      return rows;
    },
    /** classificação geral [{player, place, total, wins, seconds}]; desempate: vitórias, segundos lugares, última rodada */
    standings(list) {
      const rows = list.map((p) => {
        const rs = rowsOf(keyOf(p)); const last = rs.at(-1);
        return {
          player: p, total: points.get(keyOf(p)) || 0, wins: rs.filter((r) => r && winsRow(r)).length,
          seconds: rs.filter((r) => r && r.place === 2 && !r.zero).length, last: last ? last.place : 99,
        };
      });
      const cmp = (a, b) => b.total - a.total || b.wins - a.wins || b.seconds - a.seconds || a.last - b.last;
      rows.sort(cmp);
      return rows.map(({ last, ...r }) => ({ ...r, place: 1 + rows.filter((o) => cmp(o, { last, ...r }) < 0).length }));
    },
    /** um prêmio carinhoso para cada um [{player, title, emoji, why}] */
    honors(list) { return giveHonors(list, history, t.standings(list)); },
    /** objeto pronto para JSON; uma rodada interrompida no meio não conta */
    save() { return structuredClone({ settings, recent, used: t.used, history, points: [...points] }); },
  };
  players.forEach((p) => t.addPlayer(p, players));
  return t;
}

// ---------- prêmios do pódio ----------
const CATEGORY = {
  corrida: ['Realeza da Corrida', '🏎️'], sobrevivencia: ['Casca-Grossa do Polo Norte', '🛡️'], arena: ['Lenda da Arena', '🥊'],
  reflexo: ['Reflexo de Rena', '⚡'], habilidade: ['Mãos de Duende', '🎯'], mente: ['Cabeça de Panetone', '🧠'],
};
const FRIENDLY = [
  ['Alma da Festa', '🎉', 'sem você não tinha graça'], ['Coração Quentinho', '💛', 'deixou a noite mais gostosa'],
  ['Espírito Natalino', '🎄', 'jogou com alegria do começo ao fim'], ['Abraço de Urso', '🐻', 'o abraço mais disputado da noite'],
  ['Estrela da Ceia', '⭐', 'brilhou do seu jeitinho'], ['Orgulho do Papai Noel', '🎅', 'já garantiu o presente deste ano'],
  ['Gargalhada de Ouro', '😂', 'fez todo mundo rir'], ['Faísca do Pisca-Pisca', '💡', 'acendeu a sala inteira'],
  ['Doçura de Rabanada', '🍞', 'a pessoa mais doce da mesa'], ['Sininho da Sorte', '🔔', 'trouxe sorte para a turma'],
];
const times = (n, um, varios) => (n === 1 ? um : `${n} ${varios}`);

function giveHonors(list, history, standings) {
  const people = list.map((p) => {
    const key = keyOf(p); const s = { p, wins: {}, seconds: 0, lasts: 0, streak: 0, places: [], worst: 0, end: standings.find((r) => r.player === p).place };
    let run = 0;
    history.forEach((h, i) => {
      const r = h.rows.find((o) => o.key === key);
      if (!r) { run = 0; return; }
      const won = r.place === 1 && !r.zero; const worst = Math.max(...h.rows.map((o) => o.place));
      if (won) s.wins[h.category] = (s.wins[h.category] || 0) + 1;
      run = won ? run + 1 : 0; s.streak = Math.max(s.streak, run);
      if (r.place === 2 && !r.zero) s.seconds++;
      if (worst > 1 && r.place === worst) s.lasts++;
      s.places.push(r.place);
      if (i < history.length - 1) s.worst = Math.max(s.worst, 1 + h.rows.filter((o) => o.total > r.total).length);
      else s.final = won;
    });
    s.hi = Math.min(...s.places); s.lo = Math.max(...s.places);
    return s;
  });
  // [título, emoji, valor (só vale para quem tem o maior), mínimo, motivo]
  const kings = Object.entries(CATEGORY).map(([c, [title, emoji]]) => [title, emoji, (s) => s.wins[c] || 0, 1, (s) => times(s.wins[c], 'venceu 1 jogo', 'vitórias') + ` de ${c === 'sobrevivencia' ? 'sobrevivência' : c}`]);
  const top = (a) => Math.max(...people.map(a[2]));
  kings.sort((a, b) => top(b) - top(a));
  const strong = kings.filter((a) => top(a) >= 2); const weak = kings.filter((a) => top(a) < 2);
  const awards = [
    ['Virada do Ano', '🚀', (s) => s.worst - s.end, 2, (s) => `saiu do ${s.worst}º para o ${s.end}º lugar`],
    ['Pé-Frio Simpático', '🧦', (s) => s.lasts, 2, (s) => `${s.lasts} vezes em último, sempre com um sorriso`],
    ['Trenó sem Freio', '🛷', (s) => s.streak, 3, (s) => `${s.streak} vitórias seguidas`],
    ...strong,
    ['Quase Lá', '🥈', (s) => s.seconds, 2, (s) => `${s.seconds} vezes em 2º lugar`],
    ['Consistência de Ouro', '⏰', (s) => (s.places.length >= 3 ? 3 - (s.lo - s.hi) : 0), 1, (s) => (s.lo === s.hi ? `sempre em ${s.lo}º lugar` : `sempre entre o ${s.hi}º e o ${s.lo}º lugar`)],
    ['Gran Finale', '🎆', (s) => (s.final ? 1 : 0), 1, () => 'venceu a última rodada'],
    ...weak,
  ];
  const won = new Map();
  for (const a of awards) {
    const best = top(a); if (best < a[3]) continue;
    const free = people.filter((s) => !won.has(s.p) && a[2](s) === best);
    if (free.length) { const s = pickOne(free); won.set(s.p, { title: a[0], emoji: a[1], why: a[4](s) }); }
  }
  const spare = FRIENDLY.slice();
  return list.map((p) => {
    if (won.has(p)) return { player: p, ...won.get(p) };
    const [title, emoji, why] = spare.length ? spare.splice(Math.floor(Math.random() * spare.length), 1)[0] : FRIENDLY[0];
    return { player: p, title, emoji, why };
  });
}
