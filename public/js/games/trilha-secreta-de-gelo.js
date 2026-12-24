// Lago com caminho invisível: placa errada quebra; quem olha os outros aprende.
import { topdown, separate, clamp, damp } from '../core/kit.js';
import { etiquetas } from './apoio/corridas.js';

const S = 130; const C = 5; const RW = 7; const Y0 = 150; const XA = 245; const XI = XA + C * S; const XB = XI + S; const XE = XB + C * S;

export default {
  id: 'trilha-secreta-de-gelo', name: 'Trilha Secreta de Gelo', emoji: '👣',
  desc: 'Só um caminho é firme. Olhe e decore!', howto: 'Joystick para andar',
  category: 'corrida', win: 'race', duration: 50, minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const halves = [0, 1].map((h) => {
      const tiles = Array.from({ length: C * RW }, (_, i) => ({ h, c: i % C, r: (i / C) | 0, x: (h ? XB : XA) + (i % C) * S, ok: false, k: -1, hole: 0, glow: 0, knownOk: false, knownBad: false })); const path = [];
      let r = ctx.randInt(1, RW - 2); const put = (c) => { const q = tiles[r * C + c]; q.ok = true; q.k = path.length; path.push(q); };
      for (let c = 0; c < C; c++) { put(c); if (c < C - 1) { const v = ctx.pick(c % 2 ? [0, 1, 2, 2] : [0, 0, 1, 2]); const d = r < 2 ? 1 : r > RW - 3 ? -1 : ctx.pick([-1, 1]); for (let q = 0; q < v; q++) { if (r + d < 0 || r + d >= RW) break; r += d; put(c); } } }
      return { tiles, path };
    });
    const all = halves[0].tiles.concat(halves[1].tiles);
    const at = (x, y) => { const r = Math.floor((y - Y0) / S); if (r < 0 || r >= RW) return null; const h = x >= XB ? 1 : 0; const c = Math.floor((x - (h ? XB : XA)) / S); return c < 0 || c >= C ? null : halves[h].tiles[r * C + c]; };
    const list = ctx.players.map((p, i) => ({ p, i, x: 130 + (i % 2) * 60, y: 610 + (i - (n - 1) / 2) * 140, vx: 0, vy: 0, face: 1, fall: 0, cp: 0, bub: 0, cur: null, tgt: null, lag: ctx.rand(0, 1.6), k: ctx.rand(0.8, 1), best: 0, row: 0 }));
    const by = new Map(list.map((s) => [s.p, s])); const bank = []; let hint = 0; let hintAt = n < 3 ? 14 : 24;
    const scene = art.layer(1920, 1080, (g) => {
      art.background(g, 'gelo', 0); g.fillStyle = '#17527f'; g.fillRect(0, 138, 1920, 942);
      g.fillStyle = '#1f6a9c'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse((i * 337) % 1920, 170 + (i * 211) % 880, 60, 7, 0, 0, 7); g.fill(); }
      const snow = (x, w) => { g.fillStyle = '#b9d8ee'; g.beginPath(); g.roundRect(x, 138, w, 960, 34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, 138, w, 932, 34); g.fill(); g.fillStyle = '#e4f1fb'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + 30 + (i * 67) % Math.max(1, w - 60), 190 + i * 100, 26, 7, 0, 0, 7); g.fill(); } };
      snow(-60, XA + 54); snow(XI + 6, S - 12); snow(XE + 6, 400);
      art.prop(g, 'casa', 1800, 250, 170); art.prop(g, 'pinheiro', 1850, 960, 170); art.prop(g, 'pinheiro', 50, 240, 150); art.prop(g, 'pinheiro', 46, 1010, 130);
      g.fillStyle = '#e23e57'; for (let y = 150; y < 1060; y += 44) g.fillRect(XE + 14, y, 16, 22);
      art.text(g, 'META', 1800, 370, 44, { color: '#ffe58a' });
    });
    const spr = [0, 1].map((v) => art.layer(S, S, (g) => { g.fillStyle = '#6db4d8'; g.beginPath(); g.roundRect(5, 8, S - 10, S - 11, 20); g.fill(); g.fillStyle = v ? '#ffe9a0' : '#d9f3ff'; g.beginPath(); g.roundRect(5, 5, S - 10, S - 18, 20); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(28, 58); g.lineTo(58, 28); g.moveTo(46, 72); g.lineTo(60, 58); g.stroke(); }));
    const back = (s) => { const x = s.cp ? XI + S / 2 : 150; s.x = x; s.y = clamp(s.fy, 230, 1000); s.vx = s.vy = 0; s.fall = 0; s.bub = 0.35; s.cur = null; s.tgt = null; s.lag = ctx.rand(0.1, 0.7); fx.ring(s.x, s.y - 40, s.p.color, 80); };
    return {
      update(dt) {
        for (const q of all) { if (q.hole > 0) q.hole -= dt; q.glow = Math.max(0, q.glow - dt); }
        if (ctx.time > hintAt) { hintAt += 10; hint = 1.6; fx.float('O gelo dá uma pista!', 960, 230, '#ffd84d'); sfx('sino'); } hint -= dt;
        bank.length = 0;
        for (const s of list) {
          if (ctx.isDone(s.p)) { s.x = damp(s.x, 1700 + (s.i % 3) * 70, 5, dt); continue; }
          if (s.fall > 0) { s.fall += dt; if (s.fall > 0.65) back(s); continue; }
          if (s.bub > 0) { s.bub -= dt; continue; }
          topdown(s, s.p.input, dt, { speed: 360, accel: 16 }); s.x = clamp(s.x, 40, 1880); s.y = clamp(s.y, Y0 + 14, Y0 + RW * S - 14);
          if (s.x > XI && s.x < XB && !s.cp) { s.cp = 1; sfx('sino'); fx.ring(s.x, s.y - 40, '#4cd97b', 100); }
          if (s.cp && s.x < XI - 6) s.x = XI - 6; // já conquistou a ilha
          const q = at(s.x, s.y); s.cur = q;
          if (!q) bank.push(s); else {
            const ix = s.x - q.x; const iy = s.y - (Y0 + q.r * S); const deep = ix > 17 && ix < S - 17 && iy > 17 && iy < S - 17; // borda perdoa
            if (q.ok) { if (deep) { if (!q.glow) sfx('gelo'); q.glow = 1.6; q.knownOk = true; } } else if (deep || q.hole > 0.2) {
              if (q.hole <= 0) { fx.shake(4, 0.12); fx.burst(q.x + S / 2, Y0 + (q.r + 0.5) * S, { type: 'neve', color: '#d9f3ff', count: 16 }); }
              q.hole = 3.2; q.knownBad = true; s.fall = 0.01; s.fy = s.y; sfx('splash'); ctx.vibrate(s.p, 140);
            }
          }
          s.best = Math.max(s.best, s.x); ctx.setProgress(s.p, s.cp * 1e4 + (q && q.ok ? q.k * 100 : 0) + s.x * 0.01);
          if (hint > 0) for (const t of halves[s.cp].path) if (Math.random() < 0.5) t.knownOk = true;
          if (s.x > XE + 26) { ctx.finish(s.p); fx.burst(s.x, s.y - 60, { type: 'confete', colors: art.COLORS, count: 40 }); }
        }
        separate(bank, 30, 0.3); for (const s of bank) { if (s.x < XA) s.x = Math.min(s.x, XA - 1); else if (s.x < XB) s.x = clamp(s.x, XI, XB - 1); }
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.lag -= dt; inp.a = false; if (s.lag > 0 || s.fall || s.bub > 0) { inp.x = inp.y = 0; return; }
        const q = s.cur; const h = halves[s.cp]; const cxT = (t) => t.x + S / 2; const cyT = (t) => Y0 + (t.r + 0.5) * S;
        if (s.x > XE) { inp.x = 1; inp.y = 0; return; }
        const done = !s.tgt || (s.tgt === q && Math.hypot(cxT(q) - s.x, cyT(q) - s.y) < 26);
        if (done) {
          let next = null; const remember = Math.random() < 0.9;
          if (!q) { if (h.path[0].knownOk && remember) next = h.path[0]; else { let b = 1e9; for (let r = 0; r < RW; r++) { const t = h.tiles[r * C]; if (t.knownBad && remember) continue; const v = Math.abs(cyT(t) - s.y) + ctx.rand(330); if (v < b) { b = v; next = t; } } } } else {
            const nx = q.ok ? h.path[q.k + 1] : null; if (q.c === C - 1 && !nx) next = 'sai'; else if (nx && nx.knownOk && remember) next = nx; else { const o = []; if (q.c < C - 1) o.push(h.tiles[q.r * C + q.c + 1], h.tiles[q.r * C + q.c + 1]); if (q.r > 0) o.push(h.tiles[(q.r - 1) * C + q.c]); if (q.r < RW - 1) o.push(h.tiles[(q.r + 1) * C + q.c]); const pv = q.k > 0 ? h.path[q.k - 1] : null; const good = o.filter((t) => t !== pv && !(t.knownBad && remember)); next = ctx.pick(good.length ? good : o); s.lag = ctx.rand(0.1, 0.8); }
          }
          s.tgt = next;
        }
        if (s.tgt === 'sai') { inp.x = 1; inp.y = 0; if (!q) s.tgt = null; return; }
        const t = s.tgt; let tx = cxT(t); const ty = cyT(t); if (!q && Math.abs(ty - s.y) > 24) tx = s.x; // alinha na margem antes de entrar
        const dx = tx - s.x; const dy = ty - s.y; const d = Math.hypot(dx, dy) || 1; inp.x = dx / d * s.k; inp.y = dy / d * s.k;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        for (const q of all) {
          const y = Y0 + q.r * S; if (q.hole > 0.5) { g.fillStyle = '#0f3f66'; g.beginPath(); g.roundRect(q.x + 12, y + 12, S - 24, S - 24, 26); g.fill(); continue; }
          if (q.hole > 0) { const k = 1 - q.hole * 2; g.drawImage(spr[0], q.x + S / 2 * (1 - k), y + S / 2 * (1 - k), S * k, S * k); continue; }
          g.drawImage(spr[0], q.x, y); const a = Math.min(1, q.glow * 1.2, 1); const h = hint > 0 && q.ok ? Math.sin(clamp(hint / 1.6, 0, 1) * Math.PI) : 0;
          if (a > 0 || h > 0) { g.globalAlpha = Math.max(a, h); g.drawImage(spr[1], q.x, y); g.globalAlpha = 1; }
        }
        list.sort((a, b) => a.y - b.y);
        for (const s of list) {
          const k = s.fall ? Math.max(0, 1 - s.fall * 2.4) : 1; if (k <= 0) continue;
          art.player(g, s.p, s.x, s.y + 16, { size: 100 * k, face: s.face, anim: ctx.isDone(s.p) ? 'win' : s.fall ? 'hit' : s.moving ? 'run' : 'idle', t: ctx.time + s.i * 0.2, angle: s.fall * 6 });
          if (s.bub > 0) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(s.x, s.y - 32, 66, 0, 7); g.stroke(); }
        }
        etiquetas(g, art, list, (s) => s.x, (s) => (s.fall ? null : s.y - 84));
      },
    };
  },
};
