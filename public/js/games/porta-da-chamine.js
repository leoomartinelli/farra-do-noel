// Cinco paredes cheias de portas: empurre para descobrir qual abre de verdade.
import { topdown, separate, damp, clamp } from '../core/kit.js';
import { etiquetas } from './apoio/corridas.js';

const D = 8; const X0 = 60; const DW = 225; const BAND = 82; const PITCH = 158; const K = 5;
const base = (k) => 964 - k * PITCH; const cx = (i) => X0 + (i + 0.5) * DW; const GOAL = base(K - 1) - BAND - 8;

export default {
  id: 'porta-da-chamine', name: 'Porta da Chaminé', emoji: '🚪',
  desc: 'Só algumas portas abrem. Ache a passagem!', howto: 'Joystick anda; empurre a porta para cima',
  category: 'corrida', win: 'race', duration: 45, minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const colors = ['#d9534f', '#3f8fd6', '#e8a33a', '#3aa76d', '#9a62d0', '#e06aa0', '#38a9a6', '#c97a3c'];
    const walls = Array.from({ length: K }, (_, k) => {
      const real = n === 1 ? (k % 2 ? 3 : 2) : n < 4 ? (k % 2 ? 1 : 2) : k === 1 ? 2 : 1; const win = new Set(ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, real)); const cs = ctx.shuffle(colors);
      return { k, b: base(k), t: base(k) - BAND, doors: Array.from({ length: D }, (_, i) => ({ i, k, x: cx(i), real: win.has(i), st: 0, push: 0, by: 0, o: 0, c: cs[i], sm: 0 })) }; // st 0 fechada, 1 aberta, 2 falsa revelada
    });
    const list = ctx.players.map((p, i) => ({ p, i, x: 960 + (i - (n - 1) / 2) * 260, y: 1052, vx: 0, vy: 0, face: 1, stun: 0, on: null, lvl: 0, goal: null, think: ctx.rand(0, 0.4), k: ctx.rand(0.82, 1), pop: 0 }));
    const by = new Map(list.map((s) => [s.p, s])); const live = []; const still = { x: 0, y: 0 }; let arrived = 0; let doorX = 0;
    const scene = art.layer(1920, 1080, (g) => {
      art.background(g, 'telhados', 0);
      g.fillStyle = '#4a2a3a'; g.fillRect(20, 196, 1880, 884); g.fillStyle = '#ffe3b8'; g.fillRect(X0 - 14, 206, 1828, 874);
      g.fillStyle = '#f3cf9c'; for (let y = 210; y < 1080; y += 40) for (let x = X0 - 14 + ((y / 40) % 2 | 0) * 60; x < 1870; x += 120) g.fillRect(x, y, Math.min(58, 1874 - x), 38);
      for (const w of walls) {
        g.fillStyle = '#7d3440'; g.fillRect(X0 - 14, w.t, 1828, BAND);
        for (let r = 0; r < 4; r++) for (let x = X0 - 14; x < 1874; x += 56) { g.fillStyle = ['#b9505a', '#c45d62', '#a94551'][(x * 7 + r * 5) % 3 | 0]; const ox = x + (r % 2) * 28; g.fillRect(ox + 2, w.t + 2 + r * 20.5, Math.max(0, Math.min(52, 1874 - ox - 2)), 17); }
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(X0 - 24, w.t - 12, 1848, 20, 10); g.fill();
        g.fillStyle = 'rgba(70,30,40,.25)'; g.fillRect(X0 - 14, w.b, 1828, 9);
      }
      g.fillStyle = '#c33149'; g.fillRect(X0 - 14, 206, 1828, GOAL - 200); // tapete da sala
      g.fillStyle = '#ffd84d'; for (let x = X0; x < 1860; x += 60) g.fillRect(x, GOAL + 0, 30, 7);
    });
    const pushDoor = (s, d, dt) => {
      s.on = d; s.x = damp(s.x, d.x, 6, dt); d.push += dt; d.by++; if (Math.random() < dt * 12) fx.burst(d.x + ctx.rand(-40, 40), walls[d.k].b - 6, { type: 'fumaca', color: '#e8d5c0', count: 1, speed: 60 });
      if (d.push < 0.5) return;
      if (d.real) { d.st = 1; sfx('certo'); fx.burst(d.x, walls[d.k].b - 40, { type: 'confete', colors: art.COLORS, count: 26 }); fx.ring(d.x, walls[d.k].b - 40, '#ffe58a', 110); } else {
        d.st = 2; d.sm = 1; sfx('explode'); fx.shake(5, 0.15); fx.burst(d.x, walls[d.k].b - 30, { type: 'fumaca', color: '#4a4048', count: 18, speed: 220 });
        for (const o of list) if (o.on === d || o === s) { o.stun = 0.75; o.vy = 520; o.vx = ctx.rand(-160, 160); ctx.vibrate(o.p, 120); }
      }
    };
    return {
      update(dt) {
        live.length = 0;
        for (const w of walls) for (const d of w.doors) { if (!d.by) d.push = Math.max(0, d.push - dt); d.by = 0; d.o = damp(d.o, d.st === 1 ? 1 : 0, 10, dt); d.sm = Math.max(0, d.sm - dt); }
        for (const s of list) {
          if (ctx.isDone(s.p)) { s.y = damp(s.y, GOAL - 8, 6, dt); s.x = damp(s.x, clamp(s.fx, 330, 1590) + ((s.ord % 2 ? 1 : -1) * Math.ceil(s.ord / 2)) * 92, 6, dt); continue; }
          s.stun -= dt; s.on = null; const oy = s.y;
          topdown(s, s.stun > 0 ? still : s.p.input, dt, { speed: 345, accel: s.stun > 0 ? 5 : 13 });
          s.x = clamp(s.x, X0 + 24, X0 + D * DW - 24); s.y = Math.min(s.y, 1068);
          for (const w of walls) {
            if (s.y >= w.b || s.y <= w.t) continue;
            const d = w.doors[clamp(Math.floor((s.x - X0) / DW), 0, D - 1)]; const off = Math.abs(s.x - d.x);
            if (d.st === 1 && (off < 66 || (oy < w.b && oy > w.t))) { s.x = clamp(s.x, d.x - 34, d.x + 34); continue; }
            if (oy >= w.b) { s.y = w.b; if (s.vy < 0) s.vy = 0; if (s.p.input.y < -0.35 && s.stun <= 0) { if (d.st === 1 && off < 105) s.x += Math.sign(d.x - s.x) * 260 * dt; else if (d.st === 0 && off < 84) pushDoor(s, d, dt); } } else { s.y = w.t; if (s.vy > 0) s.vy = 0; }
          }
          s.lvl = 0; for (const w of walls) if (s.y <= w.t + 2) s.lvl = w.k + 1;
          ctx.setProgress(s.p, 1080 - s.y);
          if (s.y < GOAL) { s.ord = arrived++; if (!s.ord) doorX = s.x; s.fx = doorX; ctx.finish(s.p); fx.burst(s.x, s.y - 60, { type: 'confete', colors: art.COLORS, count: 40 }); } else live.push(s);
        }
        separate(live, 27, 0.5);
        for (const s of live) for (const w of walls) if (s.y < w.b && s.y > w.t && !(w.doors[clamp(Math.floor((s.x - X0) / DW), 0, D - 1)].st === 1)) s.y = s.y > (w.b + w.t) / 2 ? w.b : w.t; // empurrão nunca atravessa parede
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.think -= dt; const w = walls[Math.min(K - 1, s.lvl)];
        if (!s.goal || s.goal.k !== w.k || s.goal.st === 2 || s.think <= 0) {
          s.think = ctx.rand(0.7, 1.4); let best = 1e9; let g = null;
          for (const d of w.doors) { if (d.st === 2) continue; let v = Math.abs(d.x - s.x) + ctx.rand(260) - (d.st === 1 ? 1400 : 0) - (d === s.goal ? 260 : 0); for (const o of list) if (o !== s && o.goal === d && d.st === 0) v += 240; if (v < best) { best = v; g = d; } }
          if (g !== s.goal) s.lag = ctx.rand(0.08, 0.35); s.goal = g;
        }
        s.lag -= dt; const d = s.goal; if (!d || s.lag > 0) { inp.x = inp.y = 0; return; }
        const dx = d.x - s.x; const inside = s.y < w.b && s.y > w.t;
        if (s.lvl >= K) { inp.x = 0; inp.y = -1; return; }
        const near = Math.abs(dx) < 30; inp.x = near ? 0 : Math.sign(dx) * s.k; inp.y = near || inside ? -s.k : s.y > w.b + 40 ? -0.45 : 0;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        for (const w of walls) for (const d of w.doors) {
          const shake = d.push > 0 && d.st === 0 ? Math.sin(ctx.time * 55) * 4 : 0; const x = d.x + shake; const y = w.t + 4; const h = BAND - 4;
          g.fillStyle = '#fff3dc'; g.beginPath(); g.roundRect(d.x - 66, y - 2, 132, h + 2, [22, 22, 0, 0]); g.fill();
          if (d.st === 2) { g.fillStyle = '#57464f'; g.beginPath(); g.roundRect(d.x - 56, y + 6, 112, h - 6, [16, 16, 0, 0]); g.fill(); g.fillStyle = '#75616b'; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.fillRect(d.x - 52 + c * 36 + (r % 2) * 6, y + 14 + r * 22, 30, 17); g.strokeStyle = '#ff8a8a'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(d.x - 20, y + 24); g.lineTo(d.x + 20, y + 58); g.moveTo(d.x + 20, y + 24); g.lineTo(d.x - 20, y + 58); g.stroke(); continue; }
          g.fillStyle = d.o > 0.05 ? '#fff0a8' : d.c; g.beginPath(); g.roundRect(d.x - 56, y + 6, 112, h - 6, [16, 16, 0, 0]); g.fill();
          if (d.o > 0.05) { g.fillStyle = '#ffd86b'; g.beginPath(); g.moveTo(d.x - 50, w.b); g.lineTo(d.x + 50, w.b); g.lineTo(d.x + 26, y + 26); g.lineTo(d.x - 26, y + 26); g.fill(); }
          const k = 1 - d.o * 0.82; g.save(); g.translate(x - 56, y + 6); g.scale(k, 1);
          g.fillStyle = d.c; g.beginPath(); g.roundRect(0, 0, 112, h - 6, [16, 16, 0, 0]); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(12, 10, 40, h - 24, 8); g.roundRect(60, 10, 40, h - 24, 8); g.fill();
          g.strokeStyle = '#1f7a4a'; g.lineWidth = 11; g.beginPath(); g.arc(56, 32, 17, 0, 7); g.stroke(); g.fillStyle = '#ff5a5f'; g.beginPath(); g.arc(56, 49, 7, 0, 7); g.fill(); g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(96, 46, 6, 0, 7); g.fill(); g.restore();
          if (d.push > 0 && d.st === 0) { g.fillStyle = 'rgba(40,20,40,.5)'; g.fillRect(d.x - 50, w.t - 10, 100, 12); g.fillStyle = '#ffe58a'; g.fillRect(d.x - 48, w.t - 8, 96 * Math.min(1, d.push / 0.5), 8); }
        }
        list.sort((a, b) => a.y - b.y);
        for (const s of list) { const done = ctx.isDone(s.p); art.player(g, s.p, s.x, s.y, { size: 88, face: s.face, anim: done ? 'win' : s.stun > 0 ? 'hit' : s.on ? 'push' : s.moving ? 'run' : 'idle', t: ctx.time + s.i * 0.2 }); }
        etiquetas(g, art, list, (s) => s.x, (s) => s.y - 88);
      },
    };
  },
};
