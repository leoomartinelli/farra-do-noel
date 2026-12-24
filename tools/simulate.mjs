// Joga todos os minijogos com robôs, sem navegador, e acusa erro, travamento, placar parado e lentidão.
// uso: node tools/simulate.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/js/');
const noop = () => {};
const depth = { n: 0 };
const mkG = () => new Proxy({}, {
  get: (o, k) => {
    if (k in o) return o[k];
    if (k === 'save') return () => { depth.n++; };
    if (k === 'restore') return () => { depth.n--; };
    if (k === 'canvas') return { width: 1920, height: 1080 };
    if (k === 'measureText') return () => ({ width: 50 });
    if (k === 'getImageData' || k === 'createImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a || 1) * (h || b || 1) * 4) });
    if (/Gradient|Pattern/.test(String(k))) return () => ({ addColorStop: noop });
    return noop;
  }, set: (o, k, v) => { o[k] = v; return true; },
});
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: mkG }) };
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return mkG(); } };
globalThis.Path2D = class { constructor() { return new Proxy({}, { get: () => noop }); } };

const { createSession } = await import(pathToFileURL(dir + 'core/session.js'));
const { art, COLORS, CHARS } = await import(pathToFileURL(dir + 'core/art.js'));
const { createFx } = await import(pathToFileURL(dir + 'core/fx.js'));
const { SFX } = await import(pathToFileURL(dir + 'core/audio.js'));
const KINDS = ['stick', 'button', 'lr', 'dpad', 'choice', 'espera'];
const want = process.argv.slice(2);
const files = fs.readdirSync(dir + 'games').filter((f) => f.endsWith('.js') && (!want.length || want.includes(f.slice(0, -3)))).sort();
let bad = 0;
for (const f of files) {
  const errs = new Set(); let info = '';
  try {
    const game = (await import(pathToFileURL(dir + 'games/' + f))).default;
    if (game.id !== f.slice(0, -3)) errs.add('id diferente do nome do arquivo');
    for (const k of ['name', 'emoji', 'desc', 'howto', 'category', 'win', 'duration', 'controls', 'create']) if (!game[k]) errs.add('falta ' + k);
    if (!KINDS.includes(game.controls?.kind)) errs.add('controls.kind inválido');
    if (!['race', 'survival', 'score'].includes(game.win)) errs.add('win inválido');
    if (game.duration < 15 || game.duration > 75) errs.add('duração fora de 15..75');
    const spreads = []; const times = []; const counts = [game.minPlayers || 1, 2, 3, 6, 6, 6, 6, 8, 10, 10].filter((n) => n >= (game.minPlayers || 1));
    let slowest = 0; let total = 0; let steps = 0;
    for (const n of counts) for (const human of [false, true]) { // human = pessoas paradas, sem tocar em nada
      if (human && n !== 6) continue;
      const players = Array.from({ length: n }, (_, i) => ({ slot: i, name: 'J' + i, color: COLORS[i], char: CHARS[i % CHARS.length], bot: !human, online: true }));
      const fx = createFx(); const g = mkG();
      const s = createSession({ game, players, fx, art, sfx: (x) => { if (!SFX.includes(x)) errs.add('som desconhecido: ' + x); }, readInput: noop, phone: { layout: (p, l) => { if (!KINDS.includes(l?.kind)) errs.add('layout inválido em setLayout'); } }, hooks: {} });
      if (!s.inst.bot) errs.add('falta bot()');
      let guard = 0; s.draw(g);
      while (!s.st.over && guard++ < 90 * 60) {
        const t = performance.now(); s.update(guard % 7 === 0 ? 1 / 30 : 1 / 60); fx.update(1 / 60); if (guard % 3 === 0) { s.draw(g); fx.draw(g); }
        const d = performance.now() - t; if (guard > 120) slowest = Math.max(slowest, d); total += d; steps++;
      }
      if (!s.st.over) errs.add('não terminou');
      if (depth.n !== 0) { errs.add('save/restore desbalanceado'); depth.n = 0; }
      for (const p of players) if (!Number.isFinite(s.st.score.get(p))) errs.add('placar NaN');
      const r = s.ranking(); if (!human) { times.push(s.st.time); if (n > 1) spreads.push(new Set(r.map((x) => x.place)).size); }
      s.draw(g);
    }
    if (spreads.length && Math.max(...spreads) === 1) errs.add('robôs sempre empatam');
    info = `tempo ${Math.min(...times).toFixed(0)}-${Math.max(...times).toFixed(0)}s  média ${(total / steps).toFixed(3)}ms  pior ${slowest.toFixed(1)}ms  lugares ${spreads.join(',')}`;
    if (total / steps > 1.5) errs.add('update lento');
  } catch (e) { errs.add(String(e.stack || e).split('\n').slice(0, 3).join(' | ')); depth.n = 0; }
  if (errs.size) bad++;
  console.log(`${errs.size ? '❌' : '✅'} ${f.padEnd(26)} ${info}${[...errs].map((x) => '\n     → ' + x).join('')}`);
}
console.log(`\n${files.length - bad}/${files.length} minijogos ok`);
process.exitCode = bad ? 1 : 0;
