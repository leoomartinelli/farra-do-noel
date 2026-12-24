// Fotografa os minijogos com robôs (ROBOS=10 muda quantos). uso: node tools/album.mjs <pasta> [segundo=9] [id ...]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const [dir, sec = '9', ...only] = process.argv.slice(2);
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const fila = only.length ? only : (await (await fetch(`http://localhost:${port}/api/games`)).json()).map((f) => f.slice(0, -3));
// só pode haver uma TV por servidor, então cada navegador bloqueia o WebSocket (robôs não precisam dele)
async function worker() {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
    await pg.addInitScript(() => { window.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} }; });
    pg.on('pageerror', (e) => console.log('ERRO:', e.message));
    for (let id; (id = fila.shift());) {
      await pg.goto(`http://localhost:${port}/tv?jogo=${id}&bots=${process.env.ROBOS || 6}&direto`); await pg.waitForFunction(() => window.__jogo?.phase === 'play', null, { timeout: 15000 });
      await pg.waitForTimeout(1100); // some o "VAI!"
      await pg.evaluate((s) => { for (let i = 0; i < s * 60 && __jogo.phase === 'play'; i++) __jogo.tick(1 / 60); }, +sec);
      await pg.waitForTimeout(300); await pg.screenshot({ path: `${dir}/${id}.png` });
    }
  } finally { await b.close(); }
}
try { await Promise.all(Array.from({ length: 4 }, worker)); } finally { srv.kill(); }
