// Abre o programa montado e joga de verdade nele (Chrome). uso: node tools/exe/testar.mjs <comando> [args...]
import { spawn } from 'node:child_process'; import { chromium } from 'playwright-core';
const [cmd, ...args] = process.argv.slice(2); const PORT = '4600'; const p = spawn(cmd, args, { env: { ...process.env, PORT, NO_OPEN: '1' }, stdio: 'inherit' }); const base = 'http://localhost:' + PORT; let ruim = 0;
const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FALHA', n, x); if (!v) ruim++; };
try {
  for (let i = 0; ; i++) { try { await fetch(base + '/api/info'); break; } catch (e) { if (i > 60 || p.exitCode !== null) throw new Error('o programa não abriu, código ' + p.exitCode); await new Promise((r) => setTimeout(r, 500)); } }
  ok('50 minijogos', (await (await fetch(base + '/api/games')).json()).length === 50);
  for (const u of ['/', '/tv', '/vendor/qrcode.mjs', '/voz/vovo/67.mp3']) ok(u, (await fetch(base + u)).status === 200); ok('não vaza arquivos', (await fetch(base + '/..%2f..%2fserver.js')).status !== 200);
  const segundo = spawn(cmd, args, { env: { ...process.env, PORT }, stdio: 'ignore' }); ok('abrir duas vezes não duplica', await Promise.race([new Promise((r) => segundo.on('exit', () => r(true))), new Promise((r) => setTimeout(() => r(false), 15000))])); segundo.kill();
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const tv = await b.newPage(); tv.on('pageerror', (e) => ok('erro na TV', false, e.message)); await tv.goto(base + '/tv?bots=3'); await tv.waitForFunction(() => window.__jogo?.phase === 'lobby', null, { timeout: 30000 });
    const f = await b.newPage(); f.on('pageerror', (e) => ok('erro no celular', false, e.message)); await f.goto(base + '/'); await f.fill('input', 'Bia'); await f.getByRole('button', { name: 'Entrar', exact: true }).click(); await f.getByText('Você é o jogador').waitFor(); ok('celular conecta', true);
    await tv.bringToFront(); await tv.evaluate(() => { __jogo.settings.modo = 'bingo'; }); await tv.keyboard.press('Enter'); await tv.waitForFunction(() => __jogo.bingo.fase === 'escolha', null, { timeout: 60000 }); ok('bingo começa', true);
  } finally { await b.close(); }
} catch (e) { ok('teste', false, e.message); } finally { p.kill(); }
process.exit(ruim ? 1 : 0);
