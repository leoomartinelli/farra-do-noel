// Classificação de uma rodada. Devolve [{player, place, detail, zero, team?}]; place começa em 1 e empates dividem o lugar.
// `zero`: não pontuou nem saiu do lugar (ganha só o ponto mínimo). Se todos zeraram, todos empatam em 1º com zero = true.
const num = (v, d = 0) => (typeof v === 'number' && !Number.isNaN(v) ? v : d);
const br = (v, casas) => (casas === undefined ? String(Math.round(v * 10) / 10) : v.toFixed(casas)).replace('.', ',');
const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] > a[i] ? 1 : -1; return 0; };

export function rankSession(st) {
  const { players, game, out, done, score, progress, teams, teamScore } = st;
  const pts = (p) => num(score.get(p));
  // chaves comparadas em ordem, maior é melhor
  const solo = (p) => {
    if (game.win === 'race') return done.has(p) ? [1, -Math.round(num(done.get(p), 1e6) * 100)] : [0, num(progress.get(p))];
    if (game.win === 'survival') return [out.has(p) ? Math.round(num(out.get(p)) * 10) : Infinity, pts(p)];
    return [pts(p)];
  };
  const soloZero = (p) => (game.win === 'race' ? !done.has(p) && num(progress.get(p)) <= 0 : game.win === 'score' && pts(p) <= 0);
  const soloDetail = (p) => {
    if (game.win === 'race') return done.has(p) ? `${br(num(done.get(p)), 1)}s` : 'não chegou';
    if (game.win === 'survival') return out.has(p) ? `${br(num(out.get(p)), 1)}s` : 'sobreviveu!';
    return `${br(pts(p))} pts`;
  };

  let rows;
  if (teams) {
    const total = (i) => num(teamScore[i]);
    // sem pontos de time, vale o melhor integrante (corrida/sobrevivência) ou a média (pontos), justa com times desiguais
    const semPontos = teams.every((_, i) => total(i) === 0);
    const info = teams.map((team, i) => {
      const best = team.map(solo).sort(cmp)[0] || [-Infinity];
      if (!semPontos) return { k: [total(i)], detail: `${br(total(i))} pts do time`, zero: total(i) <= 0 };
      if (game.win !== 'score') return { k: best, detail: 'em equipe', zero: team.every(soloZero) };
      const avg = team.reduce((s, p) => s + pts(p), 0) / (team.length || 1);
      return { k: [avg], detail: `${br(avg)} pts por pessoa`, zero: avg <= 0 };
    });
    const none = { k: [-Infinity], detail: 'sem time', zero: true };
    rows = players.map((p) => { const team = teams.findIndex((t) => t.includes(p)); return { player: p, team, ...(info[team] || none) }; });
  } else rows = players.map((p) => ({ player: p, k: solo(p), detail: soloDetail(p), zero: soloZero(p) }));

  if (rows.every((r) => r.zero)) rows.forEach((r) => { r.k = [0]; r.detail = 'ninguém pontuou'; });
  rows.sort((a, b) => cmp(a.k, b.k));
  // em times o lugar é do time (1º, 2º...), não importa quantas pessoas ele tem
  const ahead = (r) => rows.filter((o) => cmp(o.k, r.k) < 0);
  return rows.map(({ k, ...r }) => ({ ...r, place: 1 + (teams ? new Set(ahead({ k }).map((o) => o.k.join())).size : ahead({ k }).length) }));
}
