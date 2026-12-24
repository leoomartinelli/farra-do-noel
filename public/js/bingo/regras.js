// Regras do bingo, sem DOM. Todo sorteio usa o gerador criptográfico do sistema (nada de Math.random).
export const LETRAS = ['B', 'I', 'N', 'G', 'O'];
export const TOTAL = 75;
export const LIVRE = 12; // casa do meio

const buf = new Uint32Array(1);
/** inteiro de 0 a n-1, todos com exatamente a mesma chance (descarta a sobra que causaria viés) */
export function sorteia(n) {
  const limite = Math.floor(0x100000000 / n) * n;
  do globalThis.crypto.getRandomValues(buf); while (buf[0] >= limite);
  return buf[0] % n;
}
/** Fisher-Yates: todas as ordens possíveis têm a mesma chance */
export function embaralha(lista) {
  const r = lista.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = sorteia(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
const faixa = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const bolas = () => embaralha(faixa(1, TOTAL));
export const letraDe = (n) => LETRAS[Math.floor((n - 1) / 15)];

/** folha 5x5 lida por linhas; coluna B tem 1-15, I 16-30, N 31-45, G 46-60, O 61-75; o meio (0) é livre */
export function novaFolha() {
  const cols = LETRAS.map((_, c) => embaralha(faixa(c * 15 + 1, c * 15 + 15)).slice(0, 5));
  const f = []; for (let l = 0; l < 5; l++) for (let c = 0; c < 5; c++) f.push(cols[c][l]);
  f[LIVRE] = 0; return f;
}
export function folhaInedita(outras) { // ninguém recebe folha igual à de outra pessoa
  for (;;) { const f = novaFolha(); if (!outras.some((o) => o.join() === f.join())) return f; }
}

const LINHAS = [];
for (let i = 0; i < 5; i++) { LINHAS.push([0, 1, 2, 3, 4].map((c) => i * 5 + c)); LINHAS.push([0, 1, 2, 3, 4].map((l) => l * 5 + i)); }
LINHAS.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
export const CHEIA = faixa(0, 24);

/** marcas: Set de casas. Devolve as casas que formam o prêmio, ou null. */
export function venceu(marcas, premio) {
  const ok = (l) => l.every((i) => i === LIVRE || marcas.has(i));
  return premio === 'cheia' ? (ok(CHEIA) ? CHEIA : null) : LINHAS.find(ok) || null;
}
/** quantas casas faltam para o prêmio */
export function faltam(marcas, premio) {
  const n = (l) => l.reduce((s, i) => s + (i === LIVRE || marcas.has(i) ? 0 : 1), 0);
  return premio === 'cheia' ? n(CHEIA) : Math.min(...LINHAS.map(n));
}
export const PREMIOS = { linha: ['linha'], cheia: ['cheia'], ambos: ['linha', 'cheia'] };
