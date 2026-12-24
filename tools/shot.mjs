// Tira fotos da TV. uso: node tools/shot.mjs <saida-prefixo> <query> <segundos,segundos> [mobile]
// ex.: node tools/shot.mjs /tmp/x "jogo=sumo&bots=6&direto" 3,8      (página /tv)
//      node tools/shot.mjs /tmp/lobby "bots=3" 2
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const [out, query = '', secs = '3'] = process.argv.slice(2);
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const b = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  pg.on('console', (m) => m.type() === 'error' && console.log('ERRO:', m.text())); pg.on('pageerror', (e) => console.log('ERRO:', e.message));
  await pg.goto(`http://localhost:${port}/tv?${query}`);
  let t = 0;
  for (const s of secs.split(',').map(Number)) { await pg.waitForTimeout((s - t) * 1000); t = s; await pg.screenshot({ path: `${out}-${s}s.png` }); console.log(`${out}-${s}s.png`); }
  console.log(JSON.stringify(await pg.evaluate(() => ({ fase: __jogo.phase, jogo: __jogo.game?.id, mediaMs: +(__jogo.perf.work / __jogo.perf.frames).toFixed(2), piorMs: +__jogo.perf.worst.toFixed(1), quadros: __jogo.perf.frames }))));
} finally { await b.close(); srv.kill(); }
