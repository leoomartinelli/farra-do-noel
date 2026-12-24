// Casos difíceis do bingo: toque adiantado, pausa, celular que cai, narração tocando, tela deitada. uso: node tools/bingo-casos.mjs <foto.png>
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const bs = await Promise.all([0, 1].map(() => chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] })));
let ruim = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FALHA', n, x); if (!v) ruim++; };
try {
  const tv = await bs[0].newPage({ viewport: { width: 1280, height: 720 } }); tv.setDefaultTimeout(25000); tv.on('pageerror', (e) => ok('erro na tv', false, e.stack));
  await tv.addInitScript(() => { window.vozes = []; const p = Audio.prototype.play; HTMLMediaElement.prototype.play = function () { window.vozes.push(this); return p.call(this); }; });
  await tv.goto(`http://localhost:${port}/tv?bots=2`); await tv.waitForFunction(() => window.__jogo?.phase === 'lobby'); await tv.evaluate(() => { Object.assign(__jogo.settings, { modo: 'bingo', bingoRitmo: 'rapido', bingoPremio: 'cheia' }); });
  const f = await (await bs[1].newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })).newPage(); f.setDefaultTimeout(25000); f.on('pageerror', (e) => ok('erro no celular', false, e.stack));
  await f.goto(`http://localhost:${port}/`); await f.fill('input', 'Bia'); await f.getByRole('button', { name: 'Entrar', exact: true }).tap(); await f.getByText('Você é o jogador').waitFor();
  await tv.keyboard.press('Enter'); await f.getByRole('button', { name: 'É essa!' }).tap(); await tv.waitForFunction(() => __jogo.bingo.saidas.length >= 1); await f.waitForTimeout(400);
  const g = () => tv.evaluate(() => { const b = __jogo.bingo; const j = b.jogadores.find((o) => !o.p.bot); return { f: b.fase, n: b.saidas.length, folha: j.folha, marcas: j.marcas.size, certas: [...j.marcas].every((c) => c === 12 || b.saidas.includes(j.folha[c])) }; });
  let e = await g(); const cedo = e.folha.findIndex((n, i) => i !== 12 && n > 0); const alvo = await tv.evaluate(() => { const b = __jogo.bingo; const j = b.jogadores.find((o) => !o.p.bot); return j.folha.findIndex((n, i) => i !== 12 && !b.saidas.includes(n)); });
  await tv.evaluate(([c]) => { const b = __jogo.bingo; const j = b.jogadores.find((o) => !o.p.bot); b.evento(j.p.slot, { q: 'marca', c }); b.evento(j.p.slot, { q: 'marca', c: 99 }); b.evento(j.p.slot, { q: 'troca' }); b.evento(j.p.slot, null); }, [alvo]);
  const d = await g(); ok('número que não saiu não marca, e folha travada não troca', d.certas && d.folha.join() === e.folha.join(), `marcas ${d.marcas}`);
  await f.screenshot({ path: process.argv[2] }); const cabe = await f.evaluate(() => { const r = document.querySelector('.bg-folha').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }); ok('folha cabe deitada', cabe);
  ok('narração tocou', await tv.evaluate(() => window.vozes.some((a) => a.currentTime > 0.2 && !a.error)), await tv.evaluate(() => window.vozes.map((a) => a.src.split('/voz/')[1] + ':' + a.currentTime.toFixed(1)).join(' ')));
  await tv.keyboard.press('p'); await f.waitForTimeout(300); const a = await g(); await f.waitForTimeout(6000); const b2 = await g(); ok('pausa segura o sorteio', a.n === b2.n, `${a.n} → ${b2.n}`);
  await f.locator('.bg-pausa .grande').tap(); await tv.waitForFunction((n) => __jogo.bingo.saidas.length > n, b2.n); ok('continua depois da pausa', true);
  await tv.evaluate(() => { __jogo.settings.sound = false; }); await f.close();
  await tv.waitForFunction(() => { const b = __jogo.bingo; const j = b.jogadores.find((o) => !o.p.bot); return !j.p.online && b.saidas.length > 12 && [...j.folha.keys()].filter((c) => b.saidas.slice(0, -2).includes(j.folha[c])).every((c) => j.marcas.has(c)); }); ok('quem caiu continua sendo marcado', true);
} catch (x) { ok('teste', false, x.message.slice(0, 300)); } finally { await Promise.all(bs.map((b) => b.close())); srv.kill(); }
process.exitCode = ruim ? 1 : 0;
