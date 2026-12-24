import test from 'node:test';
import assert from 'node:assert/strict';
import { sorteia, bolas, novaFolha, folhaInedita, venceu, faltam, letraDe, TOTAL, LIVRE, CHEIA } from '../public/js/bingo/regras.js';
import { extenso, falaDe } from '../public/js/bingo/falas.js';

// qui-quadrado normalizado: |z| < 4,5 falha por azar menos de 1 vez em 100 mil
const z = (obs, esp) => { const k = obs.length - 1; const x = obs.reduce((s, o) => s + (o - esp) ** 2 / esp, 0); return (x - k) / Math.sqrt(2 * k); };

test('folha: 24 números únicos, cada coluna na sua faixa, meio livre', () => {
  for (let i = 0; i < 2000; i++) {
    const f = novaFolha(); assert.equal(f.length, 25); assert.equal(f[LIVRE], 0);
    const n = f.filter(Boolean); assert.equal(new Set(n).size, 24);
    f.forEach((v, c) => { if (v) assert.ok(v > (c % 5) * 15 && v <= (c % 5) * 15 + 15); });
  }
  const a = novaFolha(); assert.notDeepEqual(folhaInedita([a]), a);
});
test('bolas: as 75, sem repetir', () => { const b = bolas(); assert.equal(b.length, TOTAL); assert.equal(new Set(b).size, TOTAL); });
test('sorteio sem viés', () => {
  const c = new Array(75).fill(0); for (let i = 0; i < 300000; i++) c[sorteia(75)]++;
  assert.ok(Math.abs(z(c, 4000)) < 4.5);
});
test('toda bola tem a mesma chance de sair em primeiro, no meio e por último', () => {
  const N = 30000; const pos = [0, 37, 74].map(() => new Array(75).fill(0));
  for (let i = 0; i < N; i++) { const b = bolas(); [0, 37, 74].forEach((p, k) => pos[k][b[p] - 1]++); }
  for (const p of pos) assert.ok(Math.abs(z(p, N / 75)) < 4.5);
});
test('ninguém é favorecido: 6 lugares vencem por igual em 12 mil partidas', (t) => {
  for (const premio of ['linha', 'cheia']) {
    const N = 6000; const v = new Array(6).fill(0); let empates = 0;
    for (let i = 0; i < N; i++) {
      const fs = Array.from({ length: 6 }, () => ({ f: novaFolha(), m: new Set() }));
      for (const b of bolas()) {
        for (const p of fs) { const k = p.f.indexOf(b); if (k >= 0) p.m.add(k); }
        const g = fs.map((p, k) => (venceu(p.m, premio) ? k : -1)).filter((k) => k >= 0);
        if (g.length) { if (g.length > 1) empates++; g.forEach((k) => { v[k] += 1 / g.length; }); break; }
      }
    }
    t.diagnostic(`${premio}: ${v.map((x) => (x / N * 100).toFixed(1) + '%').join('  ')}  (ideal 16,7%)  empates ${(empates / N * 100).toFixed(1)}%`);
    for (const x of v) assert.ok(Math.abs(x / N - 1 / 6) < 0.025);
  }
});
test('prêmios: linha, coluna, diagonal e cartela cheia', () => {
  assert.ok(venceu(new Set([0, 1, 2, 3, 4]), 'linha')); assert.ok(venceu(new Set([2, 7, 17, 22]), 'linha')); assert.ok(venceu(new Set([4, 8, 16, 20]), 'linha'));
  assert.equal(venceu(new Set([0, 1, 2, 3]), 'linha'), null); assert.equal(venceu(new Set(CHEIA.slice(1)), 'cheia'), null); assert.ok(venceu(new Set(CHEIA), 'cheia'));
  assert.equal(faltam(new Set(), 'linha'), 4); assert.equal(faltam(new Set(), 'cheia'), 24); assert.equal(faltam(new Set([10, 11, 13]), 'linha'), 1);
});
test('falas', () => { assert.equal(extenso(22), 'vinte e dois'); assert.equal(extenso(70), 'setenta'); assert.equal(letraDe(15), 'B'); assert.equal(letraDe(61), 'O'); assert.match(falaDe(22), /^Letra í, número vinte e dois! Dois patinhos/); });
