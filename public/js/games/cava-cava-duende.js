// Escave a montanha de neve em grade: pedra desvia, bomba abre caminho, baú no fundo.
import { clamp, damp } from '../core/kit.js';
import { etiquetas } from './apoio/corridas.js';

const T = 96; const C = 20; const R = 46; const Y0 = 360; // Y0 = topo da linha 0
const HARD = [0, 0.21, 0.52, 1e9, 0.12];

export default {
  id: 'cava-cava-duende', name: 'Cava, Cava, Duende', emoji: '⛏️',
  desc: 'Cave até o baú lá no fundo da neve!', howto: 'Segure a seta para cavar',
  category: 'corrida', win: 'race', duration: 50, minPlayers: 1,
  controls: { kind: 'dpad' },
  create(ctx) {
    const { art, fx, sfx, H } = ctx; const n = ctx.players.length;
    // 1 neve fofa, 2 terra dura, 3 pedra, 4 bomba. Pedra só a cada 3 linhas: sempre há saída.
    const cell = new Uint8Array(C * R); const dmg = new Float32Array(C * R); const id = (c, r) => r * C + c;
    for (let r = 0; r < R - 2; r++) for (let c = 0; c < C; c++) { const deep = r / R; const q = Math.random(); cell[id(c, r)] = q < 0.035 && r > 3 ? 4 : q < 0.14 + deep * 0.42 ? 2 : 1; }
    for (let r = 2; r < R - 3; r += 3) { let c = ctx.randInt(-2, 2); while (c < C) { const w = ctx.randInt(2, 4 + Math.floor(r / 12)); for (let k = 0; k < w; k++) if (c + k >= 0 && c + k < C) cell[id(c + k, r)] = 3; c += w + ctx.randInt(1, 3); } let ok = 0; for (let k = 0; k < C; k++) if (cell[id(k, r)] !== 3) ok++; if (ok < 4) for (let k = 0; k < 4; k++) cell[id(ctx.randInt(0, C - 1), r)] = 1; }
    const chest = ctx.randInt(3, C - 4); const at = (c, r) => (c < 0 || c >= C || r >= R ? 3 : r < 0 ? 0 : cell[id(c, r)]);
    const list = ctx.players.map((p, i) => { const c = Math.round(C / 2 - 0.5 + (i - (n - 1) / 2) * 3); return { p, i, c, r: -1, x: c, y: -1, fx: c, fy: -1, mt: 1, dur: 0.1, face: 1, dig: 0, dir: 0, idle: 0, off: 0, sq: 0, falls: 0, bot: 0, side: 0, think: 0, goal: c, k: ctx.rand(0.8, 1.05), pick: 0, ord: 0 }; });
    const by = new Map(list.map((s) => [s.p, s])); let cam = 0; let order = 0; let seen = false;
    const X = (c) => (c + 0.5) * T; const Y = (r) => Y0 + (r + 1) * T;
    const tile = (k, v) => art.layer(T, T, (g) => {
      if (k === 1) { g.fillStyle = v ? '#e9f5ff' : '#e0effc'; g.fillRect(0, 0, T, T); g.fillStyle = '#fff'; g.beginPath(); g.arc(24 + v * 30, 28, 9, 0, 7); g.arc(66 - v * 20, 64, 6, 0, 7); g.fill(); g.fillStyle = '#c4def3'; g.beginPath(); g.arc(70 - v * 40, 24 + v * 40, 5, 0, 7); g.arc(24, 72, 4, 0, 7); g.fill(); }
      if (k === 2) { g.fillStyle = '#7fb2da'; g.fillRect(0, 0, T, T); g.fillStyle = '#93c2e5'; g.beginPath(); g.roundRect(7, 7, T - 14, T - 14, 16); g.fill(); g.strokeStyle = '#c9e5f8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 40); g.lineTo(42, 22); g.moveTo(50 + v * 6, 74); g.lineTo(74, 50 + v * 6); g.stroke(); }
      if (k === 3) { g.fillStyle = '#e0effc'; g.fillRect(0, 0, T, T); g.fillStyle = '#4e4c6b'; g.beginPath(); g.roundRect(2, 5, T - 4, T - 7, 26); g.fill(); g.fillStyle = '#6c6a8e'; g.beginPath(); g.roundRect(6, 6, T - 14, T - 24, 24); g.fill(); g.fillStyle = '#8f8db0'; g.beginPath(); g.ellipse(34, 28, 18, 9, -0.3, 0, 7); g.fill(); }
      if (k === 4) { g.fillStyle = '#e0effc'; g.fillRect(0, 0, T, T); g.fillStyle = '#ffd84d'; g.globalAlpha = 0.5; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fill(); g.globalAlpha = 1; art.prop(g, 'bomba', 48, 48, 66); }
    });
    const spr = [null, [tile(1, 0), tile(1, 1)], [tile(2, 0), tile(2, 1)], [tile(3, 0), tile(3, 0)], [tile(4, 0), tile(4, 0)]];
    const go = (s, c, r, dur) => { s.fx = s.c; s.fy = s.r; s.c = c; s.r = r; s.mt = 0; s.dur = dur; s.dig = 0; };
    const boom = (c, r) => { sfx('explode'); fx.shake(9, 0.25); fx.burst(X(c), Y(r) - 48 - cam, { type: 'fumaca', colors: ['#fff', '#ffd84d', '#ff9f45'], count: 30, speed: 420 }); for (let y = r - 1; y <= r + 2; y++) for (let x = c - 1; x <= c + 1; x++) if (x >= 0 && x < C && y >= 0 && y < R - 2) cell[id(x, y)] = 0; };
    return {
      update(dt) {
        let lead = -1;
        for (const s of list) {
          s.sq = damp(s.sq, 0, 10, dt); s.pick -= dt; const done = ctx.isDone(s.p);
          if (s.mt < 1) { s.mt = Math.min(1, s.mt + dt / s.dur); s.x = s.fx + (s.c - s.fx) * s.mt; s.y = s.fy + (s.r - s.fy) * s.mt; if (s.r + 0 > s.fy && s.mt >= 1 && at(s.c, s.r + 1) && s.falls > 1) { s.sq = -0.25; fx.burst(X(s.c), Y(s.r) - cam, { type: 'neve', color: '#fff', count: 6, speed: 150 }); } } else {
            s.x = s.c; s.y = s.r; const inp = s.p.input;
            if (!at(s.c, s.r + 1)) { s.falls++; go(s, s.c, s.r + 1, Math.max(0.055, 0.12 - s.falls * 0.012)); } else if (!done) {
              s.falls = 0; const h = Math.abs(inp.x) > Math.abs(inp.y); const dx = h && Math.abs(inp.x) > 0.35 ? Math.sign(inp.x) : 0; const dy = !h && inp.y > 0.35 ? 1 : 0; const dir = dx ? dx : dy ? 2 : 0;
              if (dx) s.face = dx; if (dir !== s.dir) { s.dir = dir; s.dig = 0; }
              if (dir) {
                const tc = s.c + dx; const tr = s.r + dy; const k = at(tc, tr);
                if (!k) go(s, tc, tr, 0.115); else if (k === 3) { s.dig += dt; if (s.dig > 0.3) { s.dig = 0; s.pick = 0.15; sfx('bate'); fx.burst(X(s.c + dx * 0.5), Y(s.r + dy * 0.5) - 48 - cam, { type: 'faisca', color: '#ffe58a', count: 4 }); } } else {
                  s.dig += dt; if (s.pick <= 0) { s.pick = 0.13; fx.burst(X(s.c + dx * 0.6), Y(s.r + dy * 0.6) - 48 - cam, { type: 'neve', color: k === 2 ? '#93c2e5' : '#fff', count: 3, speed: 200 }); }
                  if (s.dig >= HARD[k]) { sfx(k === 2 ? 'gelo' : 'passo'); if (k === 4) { boom(tc, tr); s.dig = 0; } else { cell[id(tc, tr)] = 0; fx.burst(X(tc), Y(tr) - 48 - cam, { type: 'neve', color: k === 2 ? '#93c2e5' : '#fff', count: 7, speed: 240 }); go(s, tc, tr, 0.1); } }
                }
              }
            } else s.falls = 0;
            if (!done && s.r === R - 1 && s.c === chest && s.mt >= 1) { s.ord = order++; ctx.finish(s.p); fx.burst(X(chest), Y(s.r) - 70 - cam, { type: 'confete', colors: ['#ffd84d', '#fff3c4', '#ff9f45'], count: 46 }); }
          }
          if (!done) ctx.setProgress(s.p, s.y * 10 - (s.r >= R - 2 ? Math.abs(s.x - chest) * 0.4 : 0)); lead = Math.max(lead, s.y);
          if (Y(s.y) < cam + 90) { s.off += dt; if (s.off > 0.8) { s.off = 0; const r = clamp(Math.ceil((cam + 250 - Y0) / T), 0, R - 3); cell[id(s.c, r)] = 0; s.r = r; s.x = s.fx = s.c; s.y = s.fy = r; s.mt = 1; s.dig = 0; sfx('entra'); fx.ring(X(s.c), Y(r) - 50 - cam, s.p.color, 90); fx.float('Carona!', X(s.c), Y(r) - 110 - cam, s.p.color); } } else s.off = 0;
        }
        const max = Y(R - 1) + 70 - H; cam = damp(cam, clamp(Y(lead) - 620, 0, max), 5, dt);
        if (!seen && lead > R - 8) { seen = true; sfx('sino'); fx.float('O baú está perto!', 960, 260, '#ffd84d'); }
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.think -= dt; inp.a = false; if (s.mt < 1) return; if (s.think > 0) { return; }
        const deep = s.r; if (!s.side && s.lastR !== s.r) for (const o of list) if (o !== s && o.i < s.i && o.c === s.c && Math.abs(o.r - s.r) < 2 && s.r < R - 3) { const d = s.i % 2 ? 1 : -1; s.esc = at(s.c + d, s.r) !== 3 ? d : 0; s.escC = s.c; break; }
        if (s.esc && s.escC === s.c && at(s.c, s.r + 1)) { s.lastR = s.r; inp.x = s.esc; inp.y = 0; return; } s.esc = 0; let dx = 0; let dy = 1;
        if (s.r >= R - 2) { dy = 0; dx = Math.sign(chest - s.c); } else {
          const b = at(s.c, s.r + 1);
          if (b === 3) { // procura a beirada da pedra
            if (!s.side || s.rr !== s.r) { s.rr = s.r; let l = 1; while (at(s.c - l, s.r + 1) === 3 && l < C) l++; let q = 1; while (at(s.c + q, s.r + 1) === 3 && q < C) q++; if (s.c - l < 0) l = 99; if (s.c + q >= C) q = 99; const bias = deep > R / 2 ? Math.sign(chest - s.c) * 1.5 : 0; s.side = l + bias < q ? -1 : 1; if (Math.random() < 0.2 && l < 9 && q < 9) s.side *= -1; s.think = ctx.rand(0.1, 0.45); inp.x = inp.y = 0; return; }
            dx = s.side; dy = 0;
          } else { s.side = 0; const w = chest - s.c; if ((b === 2 && Math.random() < 0.02) || (Math.abs(w) > 1 && s.r % 3 === 0 && deep > 12 && s.alt !== s.r)) { s.alt = s.r; s.steer = 1; } if (s.steer && Math.abs(w) > 1 && at(s.c + Math.sign(w), s.r) !== 3 && s.lastC === s.c) { dx = Math.sign(w); dy = 0; } else { s.steer = 0; } }
        }
        if (s.lastR !== s.r && Math.random() < 0.3) s.think = ctx.rand(0, 0.25) / s.k; s.lastR = s.r; s.lastC = s.c; inp.x = dx; inp.y = dy;
      },
      draw(g) {
        art.background(g, 'montanha', ctx.time); const gy = Y0 - cam;
        g.fillStyle = '#5b86b3'; g.fillRect(0, Math.max(0, gy), 1920, H);
        const r0 = Math.max(0, Math.floor((cam - Y0) / T)); const r1 = Math.min(R - 1, Math.ceil((cam + H - Y0) / T));
        for (let r = r0; r <= r1; r++) for (let c = 0; c < C; c++) { const k = cell[id(c, r)]; const y = Y0 + r * T - cam; if (k) g.drawImage(spr[k][(c * 7 + r * 3) % 2], c * T, y, T + 1, T + 1); else if (r > 0 && cell[id(c, r - 1)]) { g.fillStyle = 'rgba(20,40,90,.22)'; g.fillRect(c * T, y, T, 14); } }
        if (gy > -40) { g.fillStyle = '#fff'; for (let c = 0; c < C; c++) if (cell[c]) { g.beginPath(); g.ellipse(c * T + 48, gy + 2, 62, 16, 0, 0, 7); g.fill(); } }
        const by1 = Y(R - 1) - cam; if (by1 < H + 100) { g.fillStyle = '#4e4c6b'; g.fillRect(0, by1, 1920, 100); g.fillStyle = '#ffe58a'; g.globalAlpha = 0.35 + Math.sin(ctx.time * 4) * 0.08; g.beginPath(); g.arc(X(chest), by1 - 50, 110, 0, 7); g.fill(); g.globalAlpha = 1; art.prop(g, 'bau', X(chest), by1 - 52, 120 + Math.sin(ctx.time * 5) * 5); } else { // seta mostrando a coluna do baú
          const x = X(chest); const y = H - 66 + Math.sin(ctx.time * 5) * 6; art.panel(g, x - 92, y - 46, 184, 88, 26, '#ffd84d', '#fff'); art.prop(g, 'bau', x - 36, y - 2, 66); art.text(g, '⬇', x + 42, y, 46, { color: '#3b1d4a', stroke: null }); }
        for (const s of list) {
          const done = ctx.isDone(s.p); const x = X(s.x) + (done ? (s.ord - 2) * 46 : (s.i - (n - 1) / 2) * 9); const y = Y(s.y) - cam; const dig = s.dir && s.dig > 0;
          art.player(g, s.p, x + (dig && s.dir !== 2 ? Math.sin(ctx.time * 32) * 4 : 0), y + (dig && s.dir === 2 ? Math.abs(Math.sin(ctx.time * 24)) * -8 : 0), { size: 92, face: s.face, anim: done ? 'win' : s.falls > 1 ? 'fall' : dig ? 'push' : s.mt < 1 ? 'run' : 'idle', t: ctx.time + s.i * 0.2, sx: 1 - s.sq, sy: 1 + s.sq });
          if (dig && !done) { g.save(); g.translate(x + (s.dir === 2 ? 20 : s.face * 30), y - (s.dir === 2 ? 24 : 40)); g.scale(s.dir === 2 ? 1 : s.face, 1); g.rotate((s.dir === 2 ? 1.2 : 0.3) + Math.sin(ctx.time * 26) * 0.6); g.strokeStyle = '#8a4b26'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -34); g.stroke(); g.strokeStyle = '#d5dbe8'; g.lineWidth = 9; g.beginPath(); g.moveTo(-24, -26); g.quadraticCurveTo(0, -46, 24, -26); g.stroke(); g.restore(); }
        }
        for (const s of list) if (Y(s.y) - cam <= 190) art.text(g, '⬆ ' + s.p.name, X(s.x), 170, 32, { color: s.p.color, stroke: '#fff' });
        etiquetas(g, art, list, (s) => X(s.x) + (ctx.isDone(s.p) ? (s.ord - 2) * 46 : 0), (s) => (Y(s.y) - cam > 190 ? Y(s.y) - cam - 92 : null));
      },
    };
  },
};
