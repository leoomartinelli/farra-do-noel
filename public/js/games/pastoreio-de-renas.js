// Pastoreio de Renas: elas fogem de você; conduza-as até o seu curral. A de nariz vermelho vale 3.
import { topdown, separate, keepIn, steer, damp, clamp } from '../core/kit.js';

const X0 = 70; const Y0 = 180; const X1 = 1850; const Y1 = 1030; const PR = 165; const R = 36; const FEAR = 235;
const SPOTS = [[X0, 400], [X1, 810], [X1, 400], [X0, 810]]; // currais nas bordas
const SPOTS6 = [370, 960, 1550].flatMap((x) => [[x, Y0 - 5], [x, Y1 + 5]]);
const SPOTS10 = [200, 580, 960, 1340, 1720].flatMap((x) => [[x, Y0 - 5], [x, Y1 + 5]]);

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'pastoreio-de-renas',
  name: 'Pastoreio de Renas',
  emoji: '🦌',
  desc: 'As renas fogem de você. Leve-as ao curral da sua cor!',
  howto: 'Joystick: chegue por trás das renas',
  category: 'arena',
  win: 'score',
  duration: 45,
  minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const spots = n <= 2 ? SPOTS.slice(0, 2) : n <= 4 ? SPOTS.slice(0, 4) : n <= 6 ? SPOTS6 : SPOTS10; const mix = ctx.shuffle(spots);
    const all = ctx.players.map((p, i) => { const [hx, hy] = mix[i]; const cx = n > 4 ? hx : 960; const m = Math.hypot(cx - hx, 610 - hy); return { p, hx, hy, x: hx + (cx - hx) / m * 260, y: hy + (610 - hy) / m * 230, vx: 0, vy: 0, face: hx > 960 ? -1 : 1, tgt: null, think: 0, sq: 0, glow: 0, ex: 0, ey: 0 }; });
    const order = all.slice(); const N = 5 + n * 2; let final = false;
    const deer = Array.from({ length: N }, () => { const d = { x: 0, y: 0, vx: 0, vy: 0, face: 1, gold: false, in: 0, wa: ctx.rand(6), wt: 0, ph: ctx.rand(6), k: 0, home: null, scared: 0, by: null }; put(d); d.k = 1; return d; }); const items = []; for (const s of all) items.push({ s, d: null, y: 0 }); for (const d of deer) items.push({ s: null, d, y: 0 });
    function put(d) { const w = n > 4 ? 640 : 340; d.x = 960 + ctx.rand(-w, w); d.y = 610 + ctx.rand(-1, 1) * (n > 4 ? 80 : 170); d.vx = d.vy = 0; d.in = 0; d.k = 0; d.home = null; d.gold = false; d.by = null; }
    deer[0].gold = true;
    const field = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, 120, 0, 1080); l.addColorStop(0, '#8fd1a0'); l.addColorStop(1, '#63b583'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
      g.fillStyle = 'rgba(255,255,255,.62)'; for (let i = 0; i < 26; i++) { const x = (i * 433) % 1920; const y = 170 + (i * 269) % 880; g.beginPath(); g.ellipse(x, y, 90 + i % 4 * 22, 26 + i % 3 * 8, 0, 0, 7); g.ellipse(x + 60, y + 14, 60, 18, 0, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(40,120,80,.4)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = (i * 283) % 1900; const y = 190 + (i * 149) % 850; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y - 16); g.moveTo(x, y); g.lineTo(x + 7, y - 16); g.stroke(); }
      g.fillStyle = '#fff'; g.fillRect(0, 100, 1920, 44); g.strokeStyle = '#a86b3a'; g.lineWidth = 12; for (const y of [128, 154]) { g.beginPath(); g.moveTo(0, y); g.lineTo(1920, y); g.stroke(); } g.lineWidth = 18; for (let x = 30; x < 1920; x += 124) { g.beginPath(); g.moveTo(x, 112); g.lineTo(x, 170); g.stroke(); }
      for (const s of all) { g.save(); g.translate(s.hx, s.hy); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, PR + 14, 0, 7); g.fill(); g.fillStyle = s.p.color; g.beginPath(); g.arc(0, 0, PR, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,190,.6)'; g.beginPath(); g.arc(0, 0, PR - 26, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,150,60,.55)'; g.lineWidth = 5; for (let i = 0; i < 40; i++) { const a = i * 2.4; const r = (i * 17) % (PR - 40); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * r + 14, Math.sin(a) * r + 7); g.stroke(); } g.restore(); }
    });
    const mk = (gold) => inked(art, 150, 140, (g) => { g.lineCap = 'round'; g.fillStyle = gold ? '#d9973f' : '#a8703f'; g.beginPath(); g.ellipse(62, 82, 42, 28, 0, 0, 7); g.fill(); g.fillStyle = '#fff3dd'; g.beginPath(); g.ellipse(20, 72, 11, 9, 0, 0, 7); g.ellipse(64, 97, 28, 11, 0, 0, 7); g.fill(); g.strokeStyle = gold ? '#ffd23f' : '#6f4726'; g.lineWidth = 7; for (const x of [92, 112]) { g.beginPath(); g.moveTo(x, 42); g.lineTo(x + (x < 100 ? -10 : 8), 10); g.moveTo(x + (x < 100 ? -5 : 4), 26); g.lineTo(x + (x < 100 ? -22 : 20), 18); g.stroke(); } g.fillStyle = gold ? '#e2a34c' : '#b67c49'; g.beginPath(); g.ellipse(102, 58, 27, 23, 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(78, 46, 11, 6, 0.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(104, 52, 8, 0, 7); g.arc(120, 53, 7, 0, 7); g.fill(); g.fillStyle = '#2b1a12'; g.beginPath(); g.arc(106, 53, 4.5, 0, 7); g.arc(121, 54, 4, 0, 7); g.fill(); g.fillStyle = gold ? '#ff3b3b' : '#4a2d1a'; g.beginPath(); g.arc(126, 66, gold ? 11 : 7, 0, 7); g.fill(); g.strokeStyle = '#d8344a'; g.lineWidth = 8; g.beginPath(); g.arc(88, 72, 20, 0.6, 1.9); g.stroke(); }, 4);
    const spr = mk(false); const sprG = mk(true);
    return {
      update(dt) {
        if (!final && ctx.timeLeft < 10) { final = true; ctx.say('Última chamada! Tudo em dobro!', 1400); sfx('sino'); for (const d of deer) if (!d.in && Math.random() < 0.3) d.gold = true; }
        for (const s of all) { topdown(s, s.p.input, dt, { speed: 470 }); s.sq = Math.max(0, s.sq - dt); s.glow = Math.max(0, s.glow - dt * 1.5); }
        separate(all, R, 0.7, (a, b, f) => { if (f > 300) sfx('bate'); }); for (const s of all) keepIn(s, X0, Y0 + 66, X1, Y1 - 10);
        for (const d of deer) {
          if (d.in > 0) { d.in += dt; d.k = Math.max(0, 1 - Math.max(0, d.in - 0.7) * 4); d.x = damp(d.x, d.home.hx + (960 - d.home.hx) * 0.06, 4, dt); d.y = damp(d.y, d.home.hy + (610 - d.home.hy) * 0.1, 4, dt); if (d.in > 1.5) { put(d); d.gold = Math.random() < 0.14; fx.burst(d.x, d.y, { type: 'neve', count: 8 }); } continue; }
          d.k = Math.min(1, d.k + dt * 3); d.wt -= dt; if (d.wt <= 0) { d.wt = ctx.rand(0.8, 2); d.wa = ctx.rand(6.28); d.slow = Math.random() < 0.4 ? 0 : 70; }
          let ax = Math.cos(d.wa) * (d.slow || 0); let ay = Math.sin(d.wa) * (d.slow || 0); let fear = 0; let lead = null;
          for (const s of all) { const dx = d.x - s.x; const dy = d.y - s.y; const m = Math.hypot(dx, dy) || 1; if (m > FEAR) continue; const f = (1 - m / FEAR) ** 0.6; if (f > fear) { fear = f; lead = s; } let ux = dx / m; let uy = dy / m; const hx = s.hx - d.x; const hy = s.hy - d.y; const hm = Math.hypot(hx, hy) || 1; if ((ux * hx + uy * hy) / hm > 0.2) { ux += hx / hm * 0.55; uy += hy / hm * 0.55; const q = Math.hypot(ux, uy); ux /= q; uy /= q; } ax += ux * f * 560; ay += uy * f * 560; } // ajuda leve: tendem ao curral de quem conduz
          if (fear > 0) { if (d.scared <= 0 && fear > 0.35 && Math.random() < 0.3) fx.float('!', d.x, d.y - 70, '#ffffff'); d.scared = 0.6; d.by = lead; } else d.scared -= dt;
          for (const o of deer) if (o !== d && !o.in) { const dx = d.x - o.x; const dy = d.y - o.y; const m = dx * dx + dy * dy; if (m < 4900 && m > 0.1) { const q = Math.sqrt(m); ax += dx / q * (70 - q) * 6; ay += dy / q * (70 - q) * 6; } }
          let pen = null; for (const s of all) { const m = Math.hypot(d.x - s.hx, d.y - s.hy); if (m < PR + 130 && d.scared <= 0) { ax += (d.x - s.hx) / m * 160; ay += (d.y - s.hy) / m * 160; } if (m < PR + 5) pen = s; }
          const E = 95; let near = false; for (const s of all) if (Math.hypot(d.x - s.hx, d.y - s.hy) < PR + 60) near = true; if (!near) { if (d.x < X0 + E) ax += (X0 + E - d.x) * 9; if (d.x > X1 - E) ax -= (d.x - X1 + E) * 9; if (d.y < Y0 + E) ay += (Y0 + E - d.y) * 9; if (d.y > Y1 - E) ay -= (d.y - Y1 + E) * 9; }
          const m = Math.hypot(ax, ay); const cap = d.gold ? 455 : 410; if (m > cap) { ax *= cap / m; ay *= cap / m; } d.vx = damp(d.vx, ax, 6, dt); d.vy = damp(d.vy, ay, 6, dt); d.x = clamp(d.x + d.vx * dt, X0 + 15, X1 - 15); d.y = clamp(d.y + d.vy * dt, Y0 + 25, Y1 - 15); if (Math.abs(d.vx) > 25) d.face = d.vx < 0 ? -1 : 1;
          if (pen && d.k >= 1) { d.in = 0.01; d.home = pen; pen.glow = 1; ctx.addScore(pen.p, (d.gold ? 3 : 1) * (final ? 2 : 1), clamp(d.x, 120, 1800), Math.max(260, d.y - 60)); sfx(d.gold ? 'certo' : 'ponto'); ctx.vibrate(pen.p, 60); fx.burst(d.x, d.y - 20, { type: 'estrela', color: pen.p.color, count: d.gold ? 26 : 12 }); }
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; if (s.think <= 0 || !s.tgt || s.tgt.in) { s.think = ctx.rand(1.2, 2.6); let b = 1e9; for (const d of deer) if (!d.in) { const v = Math.hypot(d.x - s.x, d.y - s.y) * 0.7 + Math.hypot(d.x - s.hx, d.y - s.hy) * 0.6 - (d.gold ? 180 : 0) + ctx.rand(260); if (v < b) { b = v; s.tgt = d; } } s.ex = ctx.rand(-55, 55); s.ey = ctx.rand(-55, 55); }
        const d = s.tgt; if (!d) { inp.x = inp.y = 0; return; } const hx = d.x - s.hx; const hy = d.y - s.hy; const m = Math.hypot(hx, hy) || 1; const bx = d.x + hx / m * 130 + s.ex; const by = d.y + hy / m * 130 + s.ey; // dá a volta por trás da rena
        const dx = d.x - s.x; const dy = d.y - s.y; const front = (dx * -hx + dy * -hy) < 0; if (front && Math.hypot(dx, dy) < 260) { const k = dx * hy - dy * hx > 0 ? 1 : -1; steer(inp, s, d.x + hy / m * 230 * k + hx / m * 90, d.y - hx / m * 230 * k + hy / m * 90, 10); } else steer(inp, s, bx, by, 16); if (Math.hypot(bx - s.x, by - s.y) < 90) steer(inp, s, d.x, d.y, 60);
      },
      draw(g) {
        g.drawImage(field, 0, 0);
        for (const s of all) { if (s.glow > 0) { g.fillStyle = `rgba(255,255,255,${(s.glow * 0.5).toFixed(2)})`; g.beginPath(); g.arc(s.hx, s.hy, PR * (1.2 - s.glow * 0.2), 0, 7); g.fill(); } g.strokeStyle = '#8f5a2d'; g.lineWidth = 14; g.lineCap = 'round'; const a = Math.atan2(610 - s.hy, 960 - s.hx); g.beginPath(); for (let i = 0; i < 12; i++) { const b = a + 0.62 + i * (6.283 - 1.24) / 11; g.moveTo(s.hx + Math.cos(b) * (PR + 6), s.hy + Math.sin(b) * (PR + 6) + 10); g.lineTo(s.hx + Math.cos(b) * (PR + 6), s.hy + Math.sin(b) * (PR + 6) - 24); } g.stroke(); art.text(g, s.p.name, clamp(s.hx + (960 - s.hx) * 0.09, 145, 1775), clamp(s.hy, Y0 + 40, Y1 - 45), 34, { color: s.p.color, stroke: '#fff' }); }
        for (const o of items) o.y = o.s ? o.s.y : o.d.y; items.sort((a, b) => a.y - b.y);
        for (const o of items) {
          if (o.s) { const s = o.s; art.player(g, s.p, s.x, s.y + 24, { size: 112, face: s.face, anim: s.moving ? 'run' : 'idle', t: ctx.time }); continue; }
          const d = o.d; if (d.k <= 0.02) continue; const v = Math.hypot(d.vx, d.vy); const run = d.in ? 1 : Math.min(1, v / 200); const b = Math.sin(ctx.time * (d.in ? 14 : 17) + d.ph); const up = Math.abs(b) * run * (d.in ? 26 : 10);
          if (d.gold && !d.in) { g.fillStyle = 'rgba(255,220,80,.45)'; g.beginPath(); g.ellipse(d.x, d.y + 16, 62, 30, 0, 0, 7); g.fill(); } art.shadow(g, d.x, d.y + 30, 84 * d.k); g.save(); g.translate(d.x, d.y + 30 - up); g.scale(d.face * d.k, d.k); g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -30); g.lineTo(-28 - b * 12 * run, 0); g.moveTo(-12, -28); g.lineTo(-12 + b * 12 * run, 0); g.moveTo(14, -28); g.lineTo(14 - b * 12 * run, 0); g.moveTo(28, -30); g.lineTo(28 + b * 12 * run, 0); g.strokeStyle = '#43265f'; g.lineWidth = 18; g.stroke(); g.strokeStyle = d.gold ? '#a86f2a' : '#7d5230'; g.lineWidth = 10; g.stroke(); g.drawImage(d.gold ? sprG : spr, -66, -124); g.restore();
        }
        for (const s of order) art.nameTag(g, s.p, s.x, Math.max(168, s.y - 94));
      },
    };
  },
};
