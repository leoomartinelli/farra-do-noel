// 30 celulares (WebSocket) na mesma sala: bingo cheio, o 31º fica de fora, e nos minijogos jogam 10 e o resto assiste.
// uso: node tools/festa-grande.mjs [prefixo-fotos]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import WebSocket from 'ws';
const out = process.argv[2]; let falhas = 0; const ok = (c, t) => { console.log(c ? '✅' : '❌', t); if (!c) falhas++; };
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const fones = []; const NOMES = ['Vovó', 'Vovô', 'Tio Zé', 'Tia Célia', 'Bia', 'Léo', 'Mamãe', 'Papai', 'Duda', 'Maria Clara'];
const CH = ['noel', 'rena', 'neve', 'duende', 'pinguim', 'biscoito', 'urso', 'anjo'];
function fone(i) {
  const f = { i, slot: -1, cheio: 0, layout: null, bingo: null }; fones[i] = f; f.ws = new WebSocket(`ws://localhost:${port}/ws`); f.manda = (m) => f.ws.send(JSON.stringify(m));
  f.oi = () => f.manda({ t: 'hello', id: 'g' + i, name: NOMES[i % 10] + (i > 9 ? ' ' + (1 + Math.floor(i / 10)) : ''), char: CH[i % 8] }); f.ws.on('open', f.oi);
  f.ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'welcome') f.slot = m.slot; if (m.t === 'full') f.cheio++; if (m.t === 'layout') f.layout = m.layout; if (m.t === 'bingo') f.bingo = m; });
}
let erros = 0;
try {
  const tv = await b.newPage({ viewport: { width: 1920, height: 1080 } }); tv.on('pageerror', (e) => { erros++; console.log('ERRO', e.stack.slice(0, 300)); }); tv.on('console', (m) => { if (m.type() === 'error') { erros++; console.log('ERRO', m.text().slice(0, 200)); } });
  tv.setDefaultTimeout(30000); await tv.goto(`http://localhost:${port}/tv?bots=0`); await tv.waitForFunction(() => window.__jogo?.phase === 'lobby' && __jogo.games.length); await espera(500);
  for (let i = 0; i < 12; i++) fone(i); await espera(900);
  ok(fones.filter((f) => f.slot >= 0).length === 10 && fones.filter((f) => f.cheio).length === 2, 'minijogos: entram 10, os outros 2 recebem "sala cheia"');
  if (out) await tv.screenshot({ path: out + '-menu10.png' });
  await tv.getByRole('tab', { name: 'Bingo' }).click(); await espera(300); fones.filter((f) => f.slot < 0).forEach((f) => f.oi()); for (let i = 12; i < 31; i++) { fone(i); await espera(15); } await espera(900);
  ok(fones.filter((f) => f.slot >= 0).length === 30 && fones.filter((f) => f.slot < 0).length === 1, 'bingo: entram 30, o 31º recebe "sala cheia"');
  if (out) await tv.screenshot({ path: out + '-menu30.png' });
  await tv.evaluate(async () => { (await import('/js/bingo/bingo.js')).RITMOS.rapido = 0.4; Object.assign(__jogo.settings, { bingoPremio: 'ambos', bingoRitmo: 'rapido', bingoVoz: 'muda' }); });
  fones.find((f) => f.slot === 0).manda({ t: 'ev', k: 'start' }); await tv.waitForFunction(() => __jogo.bingo.fase === 'escolha'); const gente = fones.filter((f) => f.slot >= 0);
  ok(gente.every((f) => f.bingo?.folha?.length === 25) && new Set(gente.map((f) => f.bingo.folha.join())).size === 30, '30 folhas entregues, todas diferentes');
  gente.slice(0, 15).forEach((f) => f.manda({ t: 'ev', k: 'bingo', v: { q: 'troca' } })); await espera(300); ok(new Set(gente.map((f) => f.bingo.folha.join())).size === 30, '15 trocaram ao mesmo tempo, seguem todas diferentes');
  gente.forEach((f) => f.manda({ t: 'ev', k: 'bingo', v: { q: 'pronto' } })); await tv.waitForFunction(() => __jogo.bingo.fase === 'sorteio');
  const p0 = await tv.evaluate(() => ({ ...__jogo.perf })); let certo = true; let foto = false; const t0 = Date.now();
  while (Date.now() - t0 < 70000) { // cada celular marca o que saiu e grita quando pode
    for (const f of gente) { const m = f.bingo; if (!m || m.fase === 'fim') continue; m.folha.forEach((n, c) => { if (n && m.saidas.includes(n) && !m.marcas.includes(c)) f.manda({ t: 'ev', k: 'bingo', v: { q: 'marca', c } }); }); if (m.pode) f.manda({ t: 'ev', k: 'bingo', v: { q: 'bingo' } }); }
    await espera(130); const e = await tv.evaluate(() => ({ f: __jogo.bingo.fase, n: __jogo.bingo.saidas.length })); if (out && e.n === 12 && !foto) { foto = true; await tv.screenshot({ path: out + '-sorteio30.png' }); } if (e.f === 'fim') break;
  }
  const fim = await tv.evaluate(() => ({ f: __jogo.bingo.fase, bolas: __jogo.bingo.saidas.length, ganhou: __jogo.bingo.jogadores.filter((j) => j.levou.length).map((j) => [j.p.name, ...j.levou]), certo: __jogo.bingo.jogadores.every((j) => [...j.marcas].every((c) => __jogo.bingo.saidas.includes(j.folha[c]))), perf: { ...__jogo.perf }, q: __jogo.quality })); certo = fim.certo;
  ok(fim.f === 'fim' && certo && fim.ganhou.length > 0, `bingo com 30 até o fim: ${fim.bolas} bolas, ganhou ${JSON.stringify(fim.ganhou)}`);
  const q = fim.perf.frames - p0.frames; const ms = (fim.perf.work - p0.work) / q; ok(ms < 6 && fim.q === 1, `${ms.toFixed(2)} ms de trabalho por quadro, ${fim.perf.long - p0.long} quadros longos em ${q}, qualidade ${fim.q}`);
  if (out) { await espera(500); await tv.screenshot({ path: out + '-fim30.png' }); }
  await tv.getByRole('button', { name: 'Menu' }).click(); await tv.getByRole('tab', { name: 'Minijogos' }).click(); await espera(300); await tv.evaluate(() => { __jogo.settings.rounds = 1; __jogo.start(); }); await espera(500);
  const j = await tv.evaluate(() => __jogo.players.map((p) => p.slot)); const fora = gente.filter((f) => !j.includes(f.slot));
  ok(j.length === 10 && fora.length === 20 && fora.every((f) => f.layout.kind === 'espera') && gente.filter((f) => j.includes(f.slot)).every((f) => f.layout.kind !== 'espera'), `minijogo com 30 conectados: ${j.length} jogam, ${fora.length} assistem ("${fora[0]?.layout.msg}")`);
  ok(erros === 0, 'nenhum erro na TV');
} finally { fones.forEach((f) => f.ws.close()); await b.close(); srv.kill(); }
process.exitCode = falhas ? 1 : 0;
