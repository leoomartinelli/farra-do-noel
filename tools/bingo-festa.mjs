// Bingo de ponta a ponta: TV real + celulares reais (páginas) tocando na folha. uso: node tools/bingo-festa.mjs <prefixo-fotos> [linha|cheia|ambos]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const [out, premio = 'ambos'] = process.argv.slice(2);
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const bs = await Promise.all([0, 1, 2].map(() => chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] })));
let erros = 0; const olho = (pg, q) => { pg.on('pageerror', (e) => { erros++; console.log('ERRO', q, e.stack.slice(0, 400)); }); pg.on('console', (m) => { if (m.type() === 'error' && !/\/voz\//.test(m.location().url)) { erros++; console.log('ERRO', q, m.text()); } }); };
try {
  const tv = await bs[0].newPage({ viewport: { width: 1280, height: 720 } }); olho(tv, 'tv');
  tv.setDefaultTimeout(12000); await tv.goto(`http://localhost:${port}/tv?bots=${process.env.ROBOS || 4}`); await tv.waitForFunction(() => window.__jogo?.phase === 'lobby');
  await tv.evaluate((p) => { __jogo.settings.bingoPremio = p; __jogo.settings.bingoRitmo = 'rapido'; }, premio);
  await tv.getByRole('tab', { name: 'Bingo' }).click();
  const fone = async (b, nome, w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await c.newPage(); p.setDefaultTimeout(12000); olho(p, nome); await p.goto(`http://localhost:${port}/`); await p.fill('input', nome); await p.getByRole('button', { name: 'Entrar', exact: true }).tap(); await p.getByText('Você é o jogador').waitFor(); return p; };
  const vo = await fone(bs[1], 'Vovó', 390, 844); const ze = await fone(bs[2], 'Tio Zé', 360, 640);
  await tv.waitForTimeout(500); await tv.screenshot({ path: out + '-1menu.png' });
  await vo.getByRole('button', { name: 'INICIAR JOGO' }).tap(); await tv.waitForTimeout(3200); await tv.screenshot({ path: out + '-2entrega.png' });
  await tv.waitForFunction(() => __jogo.bingo.fase === 'escolha', null, { timeout: 20000 });
  const n = () => vo.locator('.bg-casa').allTextContents(); await vo.getByRole('button', { name: 'Não quero, troca!' }).waitFor(); const f1 = (await n()).join();
  await vo.getByRole('button', { name: 'Não quero, troca!' }).tap(); await vo.waitForTimeout(900); const f2 = (await n()).join(); console.log('trocou a folha:', f1 !== f2);
  await vo.screenshot({ path: out + '-3troca.png' }); await tv.screenshot({ path: out + '-4escolha.png' });
  for (const p of [vo, ze]) await p.getByRole('button', { name: 'É essa!' }).tap();
  await tv.waitForFunction(() => __jogo.bingo.fase === 'sorteio', null, { timeout: 20000 });
  await tv.evaluate(async () => { (await import('/js/bingo/bingo.js')).RITMOS.rapido = 0.5; __jogo.settings.sound = false; }); // sem esperar a narração, para o teste ser rápido
  const toca = async (p) => p.evaluate(() => { const b = [...document.querySelectorAll('.bg-bola,.bg-antes span')].map((e) => e.textContent.split(' ')[1]); let k = 0; for (const c of document.querySelectorAll('.bg-casa:not(.sim):not(.livre)')) if (b.includes(c.textContent)) { c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); k++; } return k; });
  const aperta = async (p, nome) => { const b = p.locator('.bg-bingo'); if (!(await b.count())) return; const e = await tv.evaluate((n) => { const j = __jogo.bingo.jogadores.find((o) => o.p.name === n); return { f: __jogo.bingo.fase, pode: j.pode, c: !!j.casas }; }, nome); if (!apertos) await p.screenshot({ path: out + '-botao.png' }); apertos++; console.log('botão BINGO! apareceu para', nome, JSON.stringify(e)); await b.tap({ force: true, timeout: 1500 }).catch(() => {}); };
  let apertos = 0; let foto = 0; let volta = false; const t0 = Date.now(); const log = [];
  while (Date.now() - t0 < 80000) {
    const e = await tv.evaluate(() => ({ f: __jogo.bingo.fase, n: __jogo.bingo.saidas.length })); await Promise.all([toca(vo), toca(ze)]); await Promise.all([aperta(vo, 'Vovó'), aperta(ze, 'Tio Zé')]);
    if (e.f === 'sorteio' && e.n >= 5 && !foto) { foto = 1; await tv.waitForTimeout(700); await tv.screenshot({ path: out + '-5sorteio.png' }); await ze.screenshot({ path: out + '-6fone.png' }); }
    if (e.f === 'sorteio' && foto < 3 && await tv.evaluate(() => __jogo.bingo.jogadores.some((j) => __jogo.bingo.nervos(j) === 2))) { foto = 3; await tv.screenshot({ path: out + '-5nervoso.png' }); }
    if (e.n >= 6 && !volta) { volta = true; await ze.reload(); await ze.locator('.bg-casa').first().waitFor(); console.log('recarregou e voltou com', await ze.locator('.bg-casa.sim').count(), 'marcas'); }
    if (e.f === 'festa' && log.at(-1) !== e.n) { log.push(e.n); await tv.waitForTimeout(900); await tv.screenshot({ path: `${out}-7bingo${log.length}.png` }); await vo.screenshot({ path: `${out}-8fone${log.length}.png` }); }
    if (e.f === 'fim') break; await tv.waitForTimeout(120);
  }
  await tv.waitForTimeout(400); await tv.screenshot({ path: out + '-9fim.png' });
  console.log(JSON.stringify(await tv.evaluate(() => ({ fase: __jogo.bingo.fase, bolas: __jogo.bingo.saidas.length, placar: [...__jogo.bingo.placar], ganhou: __jogo.bingo.jogadores.map((j) => [j.p.name, j.levou, j.marcas.size]), ms: +(__jogo.perf.work / __jogo.perf.frames).toFixed(2), longos: __jogo.perf.long })))), console.log('bingo nas bolas', log, 'erros', erros);
  const ant = await tv.evaluate(() => __jogo.bingo.jogadores.length); await vo.getByRole('button', { name: 'Nova partida' }).tap(); await tv.waitForFunction(() => __jogo.bingo.fase === 'entrega'); console.log('nova partida ok', ant);
} finally { await Promise.all(bs.map((b) => b.close())); srv.kill(); }
process.exitCode = erros ? 1 : 0;
