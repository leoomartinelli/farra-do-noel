// Pintar um biscoitão com glacê. Só as células que mudam são redesenhadas, numa camada própria.
import { topdown, separate, steer, damp, sweep } from '../core/kit.js';

const C = 24; const COLS = 72; const ROWS = 33; const X0 = (1920 - COLS * C) / 2; const Y0 = 238; const W2 = COLS * C; const H2 = ROWS * C; const TOTAL = COLS * ROWS;

export default {
  id: 'pinta-glace', name: 'Pinta o Biscoitão', emoji: '🎨',
  desc: 'Ande para cobrir o biscoito com o seu glacê!', howto: 'Joystick pinta por onde passa',
  category: 'arena', win: 'score', duration: 40, minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const grid = new Int8Array(TOTAL).fill(-1); const count = new Array(n).fill(0);
    const all = ctx.players.map((p, i) => { const a = (i / n) * Math.PI * 2 + 0.5; return { p, i, x: 960 + Math.cos(a) * 640, y: Y0 + H2 / 2 + Math.sin(a) * 270, vx: 0, vy: 0, face: 1, big: 0, turbo: 0, r: 46, tx: 960, ty: 640, think: 0, share: 0, sq: 0, wob: ctx.rand(6) }; });
    const order = all.slice(); const items = []; let nextItem = 5; let finale = false; let lead = null;
    let pg = null; const paint = art.layer(1920, 1080, (g) => { pg = g; });
    const base = art.layer(1920, 1080, (g) => {
      g.fillStyle = 'rgba(40,15,30,.28)'; g.beginPath(); g.roundRect(X0 - 46, Y0 - 14, W2 + 92, H2 + 70, 110); g.fill();
      g.fillStyle = '#a8622f'; g.beginPath(); g.roundRect(X0 - 46, Y0 - 34, W2 + 92, H2 + 80, 110); g.fill();
      g.fillStyle = '#d99550'; g.beginPath(); g.roundRect(X0 - 34, Y0 - 34, W2 + 68, H2 + 64, 100); g.fill();
      g.fillStyle = '#eebb79'; g.beginPath(); g.roundRect(X0 - 14, Y0 - 16, W2 + 28, H2 + 32, 82); g.fill();
      g.fillStyle = 'rgba(190,120,60,.35)'; for (let i = 0; i < 150; i++) { g.beginPath(); g.arc(ctx.rand(X0 + 20, X0 + W2 - 20), ctx.rand(Y0 + 20, Y0 + H2 - 20), ctx.rand(3, 9), 0, 7); g.fill(); }
    });
    function splat(s, x, y, r) { // só mexe nas células que trocam de dono
      const c0 = Math.max(0, Math.floor((x - r - X0) / C)); const c1 = Math.min(COLS - 1, Math.floor((x + r - X0) / C)); const r0 = Math.max(0, Math.floor((y - r - Y0) / C)); const r1 = Math.min(ROWS - 1, Math.floor((y + r - Y0) / C)); let got = 0;
      for (let b = r0; b <= r1; b++) for (let a = c0; a <= c1; a++) {
        const k = b * COLS + a; if (grid[k] === s.i) continue; const cx = X0 + (a + 0.5) * C; const cy = Y0 + (b + 0.5) * C;
        if ((cx - x) ** 2 + (cy - y) ** 2 > r * r) continue;
        if (grid[k] >= 0) count[grid[k]]--; grid[k] = s.i; count[s.i]++; got++;
        pg.fillStyle = s.p.color; pg.beginPath(); pg.arc(cx, cy, C * 0.78, 0, 7); pg.fill();
        if ((a * 7 + b * 13) % 11 === 0) { pg.fillStyle = 'rgba(255,255,255,.55)'; pg.beginPath(); pg.ellipse(cx, cy, 8, 3.5, (a * b) % 3, 0, 7); pg.fill(); }
      }
      return got;
    }
    for (const s of all) splat(s, s.x, s.y, 70);
    const brush = (s) => (s.big > 0 ? 108 : 62) * (finale ? 1.3 : 1);
    return {
      update(dt) {
        if (!finale && ctx.timeLeft < 10) { finale = true; ctx.say('Glacê turbo!'); sfx('sino'); }
        nextItem -= dt;
        if (nextItem <= 0 && items.length < 4) { nextItem = ctx.rand(3, 4.8); items.push({ kind: ctx.pick(['bomba', 'grande', 'bomba', 'turbo']), x: ctx.rand(X0 + 100, X0 + W2 - 100), y: ctx.rand(Y0 + 90, Y0 + H2 - 60), t: 0, dead: false }); }
        for (const q of items) q.t += dt;
        for (const s of all) {
          s.big -= dt; s.turbo -= dt; s.sq = damp(s.sq, 0, 7, dt);
          topdown(s, s.p.input, dt, { speed: s.turbo > 0 ? 690 : 465, accel: 11 });
        }
        separate(all, 40, 1.1, (a, b, f) => { if (f > 260) { sfx('bate'); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { colors: [a.p.color, b.p.color], count: 10 }); } });
        for (const s of all) {
          s.x = Math.min(X0 + W2 - 25, Math.max(X0 + 25, s.x)); s.y = Math.min(Y0 + H2 - 20, Math.max(Y0 + 25, s.y));
          if (s.moving) splat(s, s.x, s.y, brush(s));
          for (const q of items) if (!q.dead && Math.hypot(q.x - s.x, q.y - s.y) < 78) {
            q.dead = true; s.sq = 1; ctx.vibrate(s.p, 90);
            if (q.kind === 'bomba') { splat(s, q.x, q.y, 215); fx.ring(q.x, q.y, s.p.color, 215); fx.burst(q.x, q.y, { color: s.p.color, count: 34, speed: 620 }); fx.shake(8, 0.2); sfx('splash'); } else if (q.kind === 'grande') { s.big = 6; sfx('pega'); fx.float('Bico gigante!', q.x, q.y - 60, s.p.color); } else { s.turbo = 5; sfx('whoosh'); fx.float('Rapidinho!', q.x, q.y - 60, s.p.color); }
          }
        }
        sweep(items, (q) => q.dead); lead = null;
        for (const s of all) { const v = Math.round((count[s.i] / TOTAL) * 1000) / 10; ctx.setScore(s.p, v); s.share = damp(s.share, count[s.i] / TOTAL, 8, dt); if (!lead || count[s.i] > count[lead.i]) lead = s; }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt;
        if (s.think <= 0 || Math.hypot(s.tx - s.x, s.ty - s.y) < 40) {
          s.think = ctx.rand(0.7, 1.5); let best = -1e9;
          for (const q of items) { const d = Math.hypot(q.x - s.x, q.y - s.y); if (d < 480 && ctx.rand() < 0.5) { best = 1500; s.tx = q.x; s.ty = q.y; } }
          for (let k = 0; k < 9; k++) {
            const x = ctx.rand(X0 + 50, X0 + W2 - 50); const y = ctx.rand(Y0 + 50, Y0 + H2 - 50); let v = -Math.hypot(x - s.x, y - s.y) * 0.45 + ctx.rand(160);
            for (let m = 1; m <= 4; m++) { const a = Math.floor((s.x + ((x - s.x) * m) / 4 - X0) / C); const b = Math.floor((s.y + ((y - s.y) * m) / 4 - Y0) / C); if (grid[Math.min(TOTAL - 1, Math.max(0, b * COLS + a))] !== s.i) v += 130; }
            if (v > best) { best = v; s.tx = x; s.ty = y; }
          }
        }
        steer(inp, s, s.tx, s.ty);
      },
      draw(g) {
        art.background(g, 'cozinha', ctx.time); g.drawImage(base, 0, 0); g.drawImage(paint, 0, 0);
        // barra do biscoito: quanto cada um tem agora
        const bx = X0 - 10; const bw = W2 + 20; const by = 144; const bh = 46; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(bx - 7, by - 7, bw + 14, bh + 14, 30); g.fill(); g.fillStyle = '#e3c195'; g.beginPath(); g.roundRect(bx, by, bw, bh, 23); g.fill();
        let x = bx; for (const s of all) { const w = s.share * bw; g.fillStyle = s.p.color; g.fillRect(x + (x === bx ? 8 : 0), by, Math.max(0, w - (x === bx ? 8 : 0)), bh); if (w > 74) art.text(g, `${Math.round(s.share * 100)}%`, x + w / 2, by + bh / 2 + 1, 34); x += w; }
        for (const q of items) {
          const k = fx.ease.back(Math.min(1, q.t * 3)); const y = q.y + Math.sin(ctx.time * 4 + q.x) * 6;
          g.fillStyle = '#fff'; g.globalAlpha = 0.85; g.beginPath(); g.arc(q.x, y, 52 * k, 0, 7); g.fill(); g.globalAlpha = 1;
          if (q.kind === 'bomba') art.prop(g, 'bomba', q.x, y, 80 * k); else if (q.kind === 'grande') art.prop(g, 'gorro', q.x, y, 78 * k); else art.prop(g, 'bengala', q.x, y, 78 * k);
        }
        order.sort((a, b) => a.y - b.y);
        for (const s of order) {
          if (s.big > 0) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.globalAlpha = 0.8; g.beginPath(); g.arc(s.x, s.y, brush(s), 0, 7); g.stroke(); g.globalAlpha = 1; }
          g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(s.x, s.y + 24, 50, 20, 0, 0, 7); g.fill(); // destaca do próprio glacê
          art.player(g, s.p, s.x, s.y + 28, { size: s.big > 0 ? 130 : 108, face: s.face, anim: s.moving ? 'run' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.2, sy: 1 - s.sq * 0.2 });
        }
        for (const s of order) { const top = s.y - (s.big > 0 ? 104 : 82); art.nameTag(g, s.p, s.x, top); if (s === lead && ctx.time > 1) art.prop(g, 'coroa', s.x, top - 58, 50); }
      },
    };
  },
};
