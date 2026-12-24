// Corrida vista de cima em circuito sorteado; voltas contadas pela linha central (sem atalho).
import { separate, keepIn, clamp, damp } from '../core/kit.js';

const HW = 88; const STEP = 20;
const SHAPES = [
  [[250, 620], [330, 320], [700, 250], [1000, 420], [1300, 260], [1650, 330], [1700, 700], [1400, 930], [1000, 790], [620, 930]],
  [[240, 600], [300, 280], [620, 250], [740, 500], [960, 610], [1180, 490], [1290, 250], [1620, 280], [1700, 600], [1560, 910], [960, 940], [400, 920]],
  [[260, 720], [230, 360], [540, 250], [800, 440], [1060, 450], [1270, 260], [1620, 270], [1710, 520], [1480, 690], [1430, 900], [1100, 940], [800, 790], [480, 940]],
  [[250, 420], [480, 250], [1000, 270], [1500, 250], [1710, 450], [1540, 640], [1650, 880], [1300, 940], [1080, 700], [840, 700], [640, 930], [310, 850]],
];
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export default {
  id: 'autorama-do-papai-noel', name: 'Autorama do Papai Noel', emoji: '🏎️',
  desc: 'Dê as voltas na pista antes de todo mundo!', howto: 'Aponte o joystick para onde quer ir',
  category: 'corrida', win: 'race', duration: 55, minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    // ---- pista ----
    const mx = Math.random() < 0.5; const my = Math.random() < 0.5; let cp = ctx.pick(SHAPES).map(([x, y]) => [(mx ? 1920 - x : x) + ctx.rand(-18, 18), (my ? 1190 - y : y) + ctx.rand(-14, 14)]); if (Math.random() < 0.5) cp = cp.reverse();
    const raw = []; const m = cp.length;
    for (let i = 0; i < m; i++) { const [a, b, c, d] = [cp[(i + m - 1) % m], cp[i], cp[(i + 1) % m], cp[(i + 2) % m]]; for (let q = 0; q < 60; q++) { const t = q / 60; const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); raw.push({ x: f(0), y: f(1) }); } }
    const pts = []; let acc = 0; raw.forEach((p, i) => { const q = raw[(i + 1) % raw.length]; const d = Math.hypot(q.x - p.x, q.y - p.y); while (acc < d) { pts.push({ x: p.x + (q.x - p.x) * acc / d, y: p.y + (q.y - p.y) * acc / d, a: 0, bend: 0 }); acc += STEP; } acc -= d; });
    const N = pts.length; const P = (i) => pts[((Math.round(i) % N) + N) % N];
    pts.forEach((p, i) => { const q = P(i + 1); const o = P(i - 1); p.a = Math.atan2(q.y - o.y, q.x - o.x); }); pts.forEach((p, i) => { p.bend = Math.abs(wrapA(P(i + 5).a - P(i - 5).a)); });
    let start = 0; let sb = 1e9; for (let i = 0; i < N; i++) { let v = 0; for (let k = -14; k <= 10; k++) v += P(i + k).bend; if (v < sb) { sb = v; start = i; } } // largada na reta
    const LAPS = clamp(Math.round(11800 / (N * STEP)), 2, 4);
    const spots = ctx.shuffle([0.2, 0.34, 0.48, 0.62, 0.76, 0.88]); const pads = spots.slice(0, 3).map((f, i) => ({ i: Math.round(f * N), k: i < 2 ? 'turbo' : 'gelo', side: ctx.pick([-38, 0, 38]) }));
    for (const q of pads) { const p = P(start + q.i); q.a = p.a; q.x = p.x - Math.sin(p.a) * q.side; q.y = p.y + Math.cos(p.a) * q.side; q.r = q.k === 'gelo' ? 78 : 50; }
    const list = ctx.players.map((p, i) => { const u = -4 - Math.floor(i / 2) * 5; const c = P(start + u); const o = (i % 2 ? 1 : -1) * 42; return { p, i, u, x: c.x - Math.sin(c.a) * o, y: c.y + Math.cos(c.a) * o, vx: 0, vy: 0, ang: c.a, lap: 0, far: 0, turbo: 0, out: false, off: 0, k: ctx.rand(0.86, 0.98), line: ctx.rand(-40, 40), lt: 0, bump: 0 }; });
    const by = new Map(list.map((s) => [s.p, s])); const live = [];
    const scene = art.layer(1920, 1080, (g) => {
      art.background(g, 'gelo', 0); g.fillStyle = '#e8f4ff'; g.fillRect(0, 134, 1920, 946); g.fillStyle = '#d5e8f8'; for (let i = 0; i < 50; i++) { g.beginPath(); g.ellipse((i * 311) % 1920, 160 + (i * 197) % 900, 54, 14, 0, 0, 7); g.fill(); }
      const line = (w, c, dash) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.setLineDash(dash || []); g.beginPath(); pts.forEach((p) => g.lineTo(p.x, p.y)); g.closePath(); g.stroke(); g.setLineDash([]); };
      line(HW * 2 + 44, '#b7d2ea'); line(HW * 2 + 26, '#fff'); line(HW * 2 + 26, '#e23e57', [36, 36]); line(HW * 2, '#6a6f94'); line(HW * 2 - 14, '#7b81a8'); line(6, '#c9cdea', [30, 34]);
      const free = (x, y, r) => pts.every((p) => Math.hypot(p.x - x, p.y - y) > r);
      const deco = ['pinheiro', 'arvore', 'boneco', 'casa', 'presente', 'pinheiro']; const decos = []; let c = 0; for (let k = 0; k < 400 && c < 16; k++) { const x = ctx.rand(70, 1850); const y = ctx.rand(210, 1010); const sz = ctx.rand(90, 140); if (free(x, y, HW + 24 + sz * 0.55)) { let ok = true; for (const o of decos) if (Math.hypot(o[0] - x, o[1] - y) < 130) ok = false; if (ok) { decos.push([x, y]); art.shadow(g, x, y + sz * 0.45, sz * 0.7); art.prop(g, deco[c % 6], x, y, sz); c++; } } }
      const s = P(start); g.save(); g.translate(s.x, s.y); g.rotate(s.a); for (let r = -8; r < 8; r++) for (let q = 0; q < 3; q++) { g.fillStyle = (r + q) % 2 ? '#fff' : '#2a1a2e'; g.fillRect(-16 + q * 11, r * 11, 11, 11); } g.restore();
      for (const q of pads) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); if (q.k === 'gelo') { g.fillStyle = '#a5e6fb'; g.beginPath(); g.ellipse(0, 0, 92, 46, 0, 0, 7); g.fill(); g.fillStyle = '#d9f6ff'; g.beginPath(); g.ellipse(-20, -12, 40, 12, -0.2, 0, 7); g.fill(); } else { g.fillStyle = '#ff9f1c'; g.beginPath(); g.roundRect(-46, -36, 92, 72, 14); g.fill(); g.fillStyle = '#fff3c4'; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(k * 28 - 10, -24); g.lineTo(k * 28 + 14, 0); g.lineTo(k * 28 - 10, 24); g.lineTo(k * 28 - 2, 0); g.fill(); } } g.restore(); }
    });
    return {
      update(dt) {
        live.length = 0;
        for (const s of list) {
          const inp = s.p.input; const done = ctx.isDone(s.p); s.turbo -= dt; s.bump -= dt; s.off -= dt; if (s.off > 0) { s.vx = s.vy = 0; continue; }
          let mag = Math.min(1, Math.hypot(inp.x, inp.y)); let want = mag > 0.12 ? Math.atan2(inp.y, inp.x) : s.ang;
          if (done) { const q = P(start + s.u + 7); want = Math.atan2(q.y - s.y, q.x - s.x); mag = 0.45; } else if (mag > 0.12) mag = 0.35 + mag * 0.65; else mag = 0;
          let ice = false; for (const q of pads) if (Math.hypot(q.x - s.x, q.y - s.y) < q.r) { if (q.k === 'gelo') ice = true; else if (s.turbo < 0.3) { s.turbo = 0.75; sfx('whoosh'); fx.burst(s.x, s.y, { type: 'faisca', color: '#ffb84d', count: 10 }); } }
          s.ang += clamp(wrapA(want - s.ang), -1, 1) * Math.min(1, dt * (ice ? 4 : 8.5));
          const cs = Math.cos(s.ang); const sn = Math.sin(s.ang); let f = s.vx * cs + s.vy * sn; let l = -s.vx * sn + s.vy * cs;
          const vmax = 565 * (s.out && s.turbo <= 0 ? 0.42 : 1) * (s.turbo > 0 ? 1.42 : 1); f = damp(f, vmax * mag, mag > 0 ? (s.out ? 4 : 2.6) : 2, dt); l = damp(l, 0, ice ? 0.8 : 5, dt);
          s.vx = f * cs - l * sn; s.vy = f * sn + l * cs; s.x += s.vx * dt; s.y += s.vy * dt; s.drift = Math.abs(l) > 110;
          if ((s.drift || s.out) && f > 80 && Math.random() < dt * 22) fx.trail(s.x - cs * 34, s.y - sn * 34, s.out ? '#fff' : '#dfe6ff');
          // progresso: procura só perto de onde estava
          let b = 1e9; let bi = 0; for (let k = -6; k <= 9; k++) { const q = P(start + s.u + k); const d = (q.x - s.x) ** 2 + (q.y - s.y) ** 2; if (d < b) { b = d; bi = k; } }
          s.u += bi; b = Math.sqrt(b); s.out = b > HW + 6; s.far = b > 250 ? s.far + dt : 0;
          if (s.far > 0.25) { const q = P(start + s.u); s.x = q.x; s.y = q.y; s.ang = q.a; s.vx = s.vy = 0; s.far = 0; s.off = 0.6; sfx('erro'); fx.ring(s.x, s.y, s.p.color, 100); }
          if (done) { live.push(s); continue; }
          ctx.setProgress(s.p, s.u); const lap = Math.max(0, Math.floor(s.u / N)); if (lap > s.lap) { s.lap = lap; if (lap >= LAPS) { ctx.finish(s.p); fx.burst(s.x, s.y, { type: 'confete', colors: art.COLORS, count: 44 }); } else { sfx('sino'); fx.float(lap === LAPS - 1 ? 'Última volta!' : `Volta ${lap + 1}`, s.x, s.y - 90, s.p.color); } }
          live.push(s);
        }
        separate(live, 38, 0.9, (a, b, f) => { if (f > 160 && a.bump <= 0) { a.bump = 0.3; sfx('bate'); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { type: 'faisca', color: '#ffe58a', count: 6 }); } });
        for (const s of live) keepIn(s, 50, 190, 1870, 1040);
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.lt -= dt; if (s.lt <= 0) { s.lt = ctx.rand(0.4, 1.1); s.line = ctx.rand(-58, 58) * (Math.random() < 0.15 ? 1.8 : 1); }
        const look = 7; const q = P(start + s.u + look); const tx = q.x - Math.sin(q.a) * s.line; const ty = q.y + Math.cos(q.a) * s.line; const d = Math.hypot(tx - s.x, ty - s.y) || 1; const k = s.k * (P(start + s.u + 9).bend > 0.75 ? 0.86 : 1); inp.x = (tx - s.x) / d * k; inp.y = (ty - s.y) / d * k;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        for (const s of list) {
          const c = s.p.color; const blink = s.off > 0 && Math.sin(ctx.time * 20) > 0; if (blink) g.globalAlpha = 0.5;
          g.save(); g.translate(s.x, s.y); g.rotate(s.ang); g.fillStyle = 'rgba(20,20,60,.25)'; g.beginPath(); g.roundRect(-46, -24, 100, 60, 22); g.fill();
          if (s.turbo > 0) { g.fillStyle = '#ffb84d'; g.beginPath(); g.moveTo(-46, -16); g.lineTo(-84 - Math.sin(ctx.time * 50) * 12, 0); g.lineTo(-46, 16); g.fill(); }
          g.fillStyle = '#ffd84d'; g.beginPath(); g.roundRect(-46, -33, 100, 10, 5); g.roundRect(-46, 23, 100, 10, 5); g.fill();
          g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-46, -27, 100, 54, 24); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-41, -22, 90, 44, 19); g.fill(); g.fillStyle = 'rgba(40,20,60,.4)'; g.beginPath(); g.roundRect(-24, -15, 38, 30, 12); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(44, -13, 6, 0, 7); g.arc(44, 13, 6, 0, 7); g.fill(); g.restore();
          art.player(g, s.p, s.x, s.y + 12, { size: 76, face: Math.cos(s.ang) < 0 ? -1 : 1, anim: ctx.isDone(s.p) ? 'win' : 'idle', t: ctx.time, shadow: false, angle: s.drift ? Math.sin(ctx.time * 24) * 0.12 : 0 }); g.globalAlpha = 1;
        }
        for (const s of list) { art.nameTag(g, s.p, s.x, s.y - 62); }
        // voltas de cada um, em bolinhas
        for (const s of list) { for (let k = 0; k < LAPS; k++) { const bx = s.x + (k - (LAPS - 1) / 2) * 20; g.fillStyle = k < s.lap ? s.p.color : '#fff'; g.strokeStyle = '#3b1d4a'; g.lineWidth = 3; g.beginPath(); g.arc(bx, s.y + 50, 7.5, 0, 7); g.fill(); g.stroke(); } }
      },
    };
  },
};
