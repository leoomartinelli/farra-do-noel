// Regras do botão BINGO!: não apertar não ganha, empate dentro da janela, atrasado não leva, robô aperta sozinho. uso: node tools/bingo-grito.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const srv = spawn('node', [fileURLToPath(new URL('../server.js', import.meta.url))], { env: { ...process.env, PORT: '0', NO_OPEN: '1' } });
const port = await new Promise((r) => srv.stdout.on('data', (d) => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }); let ruim = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FALHA', n, x); if (!v) ruim++; };
try {
  const tv = await b.newPage(); tv.on('pageerror', (e) => ok('erro', false, e.stack)); await tv.goto(`http://localhost:${port}/tv?bots=3`); await tv.waitForFunction(() => window.__jogo?.phase === 'lobby');
  const r = await tv.evaluate(async () => { // roda o módulo do bingo direto, com relógio próprio
    const { createBingo } = await import('/js/bingo/bingo.js'); const { PREMIOS } = await import('/js/bingo/regras.js'); void PREMIOS;
    const J = __jogo; const nada = () => {}; const fx = new Proxy({}, { get: () => nada }); const cfg = { bingoVoz: 'muda', bingoRitmo: 'rapido', bingoPremio: 'linha', sound: false }; const envios = [];
    const btn = () => document.createElement('button'); const ui = document.createElement('div'); void J;
    const novo = (premio, gente) => { cfg.bingoPremio = premio; const B = createBingo({ ui, net: { to: (s, m) => { envios[s] = m; } }, fx, audio: { sfx: nada, music: nada, duck: nada }, cfg, screens: { hide: nada, toast: nada }, btn, sair: nada, novaPartida: nada }); B.inicia(gente); return B; };
    const p = (slot, bot) => ({ slot, id: 'p' + slot, name: 'P' + slot, color: '#f00', char: 'noel', bot, online: true });
    const roda = (B, cond, max = 900) => { for (let t = 0; t < max; t += 1 / 30) { B.update(1 / 30); if (cond()) return true; } return false; };
    const marca = (B, slot) => { const j = B.jogadores.find((o) => o.p.slot === slot); j.folha.forEach((n, c) => { if (B.saidas.includes(n)) B.evento(slot, { q: 'marca', c }); }); return j; };
    const comeca = (B, slots) => { roda(B, () => B.fase === 'escolha'); slots.forEach((s) => B.evento(s, { q: 'pronto' })); roda(B, () => B.fase === 'sorteio'); };
    const out = {};
    { const B = novo('linha', [p(0), p(1)]); comeca(B, [0, 1]); B.evento(0, { q: 'bingo' }); out.falso = B.fase; let a; let z;
      roda(B, () => { a = marca(B, 0); z = marca(B, 1); return a.pode && z.pode; }); out.semApertar = [B.fase, envios[0].pode, envios[1].pode]; const n = B.saidas.length; roda(B, () => B.saidas.length >= n + 2, 30); out.continua = B.saidas.length >= n + 2 && B.fase === 'sorteio';
      B.evento(1, { q: 'bingo' }); out.grito = [B.fase, !!z.casas, !!a.casas]; roda(B, () => false, 2); B.evento(0, { q: 'bingo' }); out.empate = !!a.casas; roda(B, () => B.fase === 'fim', 20); out.levou = [a.levou, z.levou]; }
    { const B = novo('linha', [p(0), p(1)]); comeca(B, [0, 1]); let a; let z; roda(B, () => { a = marca(B, 0); z = marca(B, 1); return a.pode && z.pode; }); B.evento(1, { q: 'bingo' }); roda(B, () => false, 4.2); out.somiu = envios[0].pode; B.evento(0, { q: 'bingo' }); out.atrasado = !!a.casas; }
    { const B = novo('cheia', [p(0), p(1)]); comeca(B, [0, 1]); let a; let z; const fim = roda(B, () => { a = marca(B, 0); z = marca(B, 1); return B.fase === 'fim'; }); out.ninguem = [fim, B.saidas.length, a.levou, z.levou]; }
    { const B = novo('ambos', [p(0, true), p(1, true), p(2, true)]); roda(B, () => B.fase === 'fim'); out.robos = [B.fase, B.jogadores.map((j) => j.levou.join('+'))]; }
    return out;
  });
  ok('apertar sem fechar não vale', r.falso === 'sorteio'); ok('fechou e não apertou: ninguém ganha ainda', r.semApertar.join() === 'sorteio,true,true', r.semApertar); ok('o sorteio continua', r.continua);
  ok('apertou: BINGO só para quem apertou', r.grito.join() === 'festa,true,false', r.grito); ok('apertou 2s depois: empate', r.empate && r.levou.join() === 'linha,linha', r.levou.join('/'));
  ok('atrasado: botão some e não leva', r.somiu === false && !r.atrasado); ok('75 bolas e ninguém apertou: o jogo grita', r.ninguem[0] && r.ninguem[1] === 75 && r.ninguem[2].length === 1, JSON.stringify(r.ninguem)); ok('robôs apertam sozinhos', r.robos[0] === 'fim' && r.robos[1].join('').includes('cheia'), JSON.stringify(r.robos));
} catch (e) { ok('teste', false, e.message.slice(0, 500)); } finally { await b.close(); srv.kill(); }
process.exitCode = ruim ? 1 : 0;
