// Teste de ponta a ponta: TV real + 10 celulares (WebSocket) mexendo sem parar por um campeonato inteiro.
// uso: node tools/festa.mjs [rodadas=50] ; acelera introdução e resultado, joga os minijogos em tempo real x VEL (env, padrão 1)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import WebSocket from 'ws';
const rounds = +(process.argv[2] || 50); const VEL = +(process.env.VEL || 1); const SHOTS = process.env.SHOTS;
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
srv.stderr.on('data', (d) => console.log('SERVIDOR:', String(d)));
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal'] });
let errors = 0;
const phones = Array.from({ length: 10 }, (_, i) => {
  const ws = new WebSocket(`ws://localhost:${port}/ws`); const ph = { ws, layout: null, n: 0 };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', id: 'teste' + i, name: ['Vovó', 'Tio Zé', 'Bia', 'Léo', 'Mamãe', 'Papai', 'Tia Célia', 'Vô Antônio', 'Duda', 'Maria Clara'][i], char: ['noel', 'rena', 'neve', 'duende', 'pinguim', 'biscoito', 'urso', 'anjo', 'noel', 'rena'][i] })));
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'layout') ph.layout = m.layout; });
  return ph;
});
const wiggle = setInterval(() => phones.forEach((p, i) => { // dedos inquietos
  if (p.ws.readyState !== 1) return; p.n++;
  const a = Math.sin(p.n * 0.07 + i) * 4; p.ws.send(Buffer.from([Math.cos(a) * 120, Math.sin(a) * 120, (p.n + i) % 9 < 3 ? 1 : (p.n + i) % 31 === 0 ? 2 : 0].map((v) => v & 255)));
  if (p.layout?.kind === 'choice' && p.n % 40 === i * 4) p.ws.send(JSON.stringify({ t: 'ev', k: 'choice', v: p.n % p.layout.options.length }));
}), 33);
try {
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on('console', (m) => { if (m.type() === 'error') { errors++; console.log('ERRO:', m.text()); } }); pg.on('pageerror', (e) => { errors++; console.log('ERRO:', e.message); });
  await pg.goto(`http://localhost:${port}/tv?bots=0`); await pg.waitForFunction(() => window.__jogo?.games.length > 0 && __jogo.phase === 'lobby'); await pg.waitForTimeout(1500);
  if (SHOTS) await pg.screenshot({ path: `${SHOTS}-lobby.png` });
  await pg.evaluate((r) => { __jogo.settings.rounds = r; __jogo.settings.finalDouble = true; __jogo.start(); }, rounds);
  const log = await pg.evaluate(async ({ VEL }) => {
    const out = []; let cur = null; let last = performance.now();
    await new Promise((done) => {
      const t0 = performance.now();
      const loop = (now) => {
        const j = __jogo; const gap = now - last; last = now;
        if (j.phase === 'intro' || j.phase === 'result') { if (cur) { out.push(cur); cur = null; } j.skip(); }
        if (j.phase === 'play') { if (!cur) cur = { id: j.game.id, f: 0, gaps: 0, max: 0, t: 0 }; cur.f++; cur.t = j.session.st.time; if (cur.f > 3) { if (gap > 34) cur.gaps++; cur.max = Math.max(cur.max, gap); } for (let i = 1; i < VEL; i++) if (j.phase === 'play') j.tick(1 / 60); }
        if (j.phase === 'podium' || now - t0 > 3600e3) return done(); requestAnimationFrame(loop);
      }; requestAnimationFrame(loop);
    });
    return { out, perf: __jogo.perf, q: __jogo.quality, st: __jogo.tour.standings(__jogo.tour.history.at(-1).rows.map((r) => ({ slot: r.slot, id: 'teste' + r.slot, name: 'J' + r.slot }))).map((r) => [r.player.name, r.total]) };
  }, { VEL });
  await pg.waitForTimeout(3500); if (SHOTS) await pg.screenshot({ path: `${SHOTS}-podio.png` });
  for (const r of log.out) console.log(`${r.gaps ? '⚠️ ' : '✅'} ${r.id.padEnd(28)} ${r.t.toFixed(0)}s  quadros ${r.f}  engasgos>34ms ${r.gaps}  pior ${r.max.toFixed(0)}ms`);
  console.log('rodadas', log.out.length, 'jogos diferentes', new Set(log.out.map((r) => r.id)).size, 'trabalho médio/quadro', (log.perf.work / log.perf.frames).toFixed(2) + 'ms', 'quadros>16ms', log.perf.long, 'qualidade', log.q, 'erros', errors, JSON.stringify(log.st));
} finally { clearInterval(wiggle); phones.forEach((p) => p.ws.close()); await b.close(); srv.kill(); }
process.exitCode = errors ? 1 : 0;
