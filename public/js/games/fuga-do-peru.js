// Um peru gigante fugiu da cozinha: ele persegue o mais próximo e às vezes arranca.
import { topdown, separate, keepIn, clamp, damp } from '../core/kit.js';
import { contorno, etiquetas } from './apoio/corridas.js';

const X0 = 104; const Y0 = 200; const X1 = 1816; const Y1 = 1030; const TR = 84;

export default {
  id: 'fuga-do-peru', name: 'Fuga do Peru', emoji: '🦃',
  desc: 'O peru persegue o mais perto. Fuja!', howto: 'Joystick anda, A dá uma corridinha',
  category: 'sobrevivencia', win: 'survival', duration: 45, minPlayers: 1,
  controls: { kind: 'stick', a: 'Corridinha' },
  create(ctx) {
    const { art, fx, sfx, W } = ctx; const n = ctx.players.length;
    const cx = W / 2; const cy = 620;
    const base = ctx.shuffle([[470, 400], [470, 830], [960, 330], [960, 930], [1450, 400], [1450, 830], [250, 620], [1670, 620]]).slice(0, 4);
    const rocks = base.map(([x, y], i) => ({ x: x + ctx.rand(-50, 50), y: y + ctx.rand(-30, 30), r: 62, k: i % 2 ? 'arvore' : 'mesa', sh: 0 }));
    const list = ctx.players.map((p, i) => { const a = i / n * Math.PI * 2 + 0.3; return { p, i, x: cx + Math.cos(a) * 620, y: cy + Math.sin(a) * 300, vx: 0, vy: 0, face: 1, dash: 0, cd: 0, out: 0, ox: 0, oy: 0, lag: 0, fx: 0, fy: 0, k: ctx.rand(0.86, 1), wob: 0, brave: ctx.rand(250, 380) }; });
    const by = new Map(list.map((s) => [s.p, s])); const live = [];
    const mk = (x, y, big) => ({ x, y, vx: 0, vy: 0, st: 'entra', t: 0, next: ctx.rand(4.5, 6), tgt: null, dx: 0, dy: 0, face: 1, f: 0, s: big, run: 0 });
    const birds = [mk(cx, cy, 1)]; let cousin = false;
    const scene = art.layer(1920, 1080, (g) => {
      art.background(g, 'cozinha', 0); g.fillStyle = '#7a3f2a'; g.beginPath(); g.roundRect(26, 150, 1868, 922, 50); g.fill();
      g.save(); g.beginPath(); g.roundRect(44, 164, 1832, 892, 38); g.clip(); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#ffe9cf' : '#f6cfa8'; g.fillRect(44 + x * 116, 164 + y * 116, 116, 116); } g.fillStyle = '#d8485c'; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(cx, cy, 330, 190, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#ffd84d'; g.lineWidth = 12; g.beginPath(); g.ellipse(cx, cy, 300, 166, 0, 0, 7); g.stroke(); g.restore();
    });
    const body = contorno(art, art.layer(420, 380, (g) => { // cauda + corpo (olhando para a direita)
      const cols = ['#e2553d', '#f2933b', '#ffc93c', '#c93a4f', '#f2933b', '#ffc93c', '#e2553d']; for (let i = 0; i < 7; i++) { g.save(); g.translate(170, 210); g.rotate(-2.55 + i * 0.36); g.fillStyle = cols[i]; g.beginPath(); g.ellipse(96, 0, 86, 34, 0, 0, 7); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.ellipse(152, 0, 17, 16, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = '#7d4427'; g.beginPath(); g.ellipse(200, 232, 122, 104, 0, 0, 7); g.fill(); g.fillStyle = '#9a5a34'; g.beginPath(); g.ellipse(220, 250, 88, 74, 0, 0, 7); g.fill();
      g.fillStyle = '#6a3720'; g.beginPath(); g.ellipse(160, 232, 62, 42, 0.35, 0, 7); g.fill(); g.fillStyle = '#e23e57'; g.beginPath(); g.moveTo(232, 128); g.lineTo(320, 152); g.lineTo(306, 186); g.lineTo(230, 176); g.fill();
    }), 6);
    const head = contorno(art, art.layer(200, 220, (g) => { g.fillStyle = '#9a5a34'; g.beginPath(); g.roundRect(66, 90, 54, 120, 26); g.fill(); g.beginPath(); g.arc(98, 90, 48, 0, 7); g.fill(); g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(132, 74); g.lineTo(190, 96); g.lineTo(134, 112); g.fill(); g.fillStyle = '#e23e57'; g.beginPath(); g.ellipse(142, 126, 11, 25, -0.1, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(96, 80, 17, 0, 7); g.arc(126, 80, 15, 0, 7); g.fill(); g.fillStyle = '#2a1a2e'; g.beginPath(); g.arc(102, 82, 7, 0, 7); g.arc(130, 82, 7, 0, 7); g.fill(); g.strokeStyle = '#4a2414'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(80, 58); g.lineTo(108, 66); g.moveTo(142, 58); g.lineTo(120, 66); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(58, 50); g.quadraticCurveTo(98, -6, 138, 50); g.fill(); g.beginPath(); g.roundRect(54, 40, 88, 20, 10); g.fill(); }), 6);
    const table = contorno(art, art.layer(180, 170, (g) => { g.fillStyle = '#8a4b26'; g.fillRect(74, 90, 32, 66); g.fillStyle = '#c9d9ea'; g.beginPath(); g.ellipse(90, 92, 84, 44, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(90, 82, 84, 44, 0, 0, 7); g.fill(); art.prop(g, 'panetone', 90, 56, 84); }), 4);
    const caught = (s, b) => { ctx.eliminate(s.p); s.out = 0.01; const d = Math.hypot(s.x - b.x, s.y - b.y) || 1; s.ox = (s.x - b.x) / d * 900; s.oy = -900; fx.burst(s.x, s.y - 50, { type: 'estrela', colors: ['#ffc93c', '#f2933b', '#fff'], count: 26 }); fx.shake(9, 0.25); fx.float('Bicadinha!', s.x, s.y - 130, s.p.color); b.t = 0; b.st = 'come'; b.tgt = null; };
    const push = (o, r) => { let hit = false; for (const q of rocks) { const dx = o.x - q.x; const dy = o.y - q.y; const d = Math.hypot(dx, dy) || 1; const m = q.r + r; if (d < m) { o.x = q.x + dx / d * m; o.y = q.y + dy / d * m; const vn = (o.vx * dx + o.vy * dy) / d; if (vn < 0) { o.vx -= vn * dx / d; o.vy -= vn * dy / d; } hit = q; } } return hit; };
    return {
      update(dt) {
        const T = ctx.time; live.length = 0; for (const q of rocks) q.sh = damp(q.sh, 0, 6, dt);
        for (const s of list) {
          if (ctx.isOut(s.p)) { s.out += dt; s.x += s.ox * dt; s.y += s.oy * dt; s.oy += 1800 * dt; continue; }
          s.cd -= dt; s.dash -= dt; const inp = s.p.input;
          if (inp.aPressed && s.cd <= 0 && Math.hypot(inp.x, inp.y) > 0.2) { s.dash = 0.24; s.cd = 2; sfx('whoosh'); }
          if (s.dash > 0) { const m = Math.hypot(inp.x, inp.y) || 1; if (m > 0.2) { s.vx = inp.x / m * 900; s.vy = inp.y / m * 900; } s.x += s.vx * dt; s.y += s.vy * dt; if (Math.random() < dt * 50) fx.trail(s.x, s.y - 30, s.p.color); } else topdown(s, inp, dt, { speed: 415, accel: 11 });
          live.push(s);
        }
        separate(live, 32, 1.1, (a, b) => fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2 - 30, { type: 'estrela', count: 3, color: '#fff' }));
        for (const s of live) { push(s, 28); keepIn(s, X0, Y0, X1, Y1); }
        if (!cousin && ((n > 2 && T > 13) || T > 27)) { cousin = true; const c = mk(birds[0].x < cx ? 1700 : 220, 300, 0.82); birds.push(c); fx.float('Chegou o primo!', c.x, 420, '#ff9f45'); sfx('tambor'); fx.shake(8, 0.4); }
        for (const b of birds) {
          b.t += dt; b.run += Math.hypot(b.vx, b.vy) * dt; const r = TR * b.s; const chase = (235 + Math.min(T, 45) * 9.4) * (b.s < 1 ? 0.96 : 1);
          if (b.st === 'entra') { if (b.t > 1.9) { b.st = 'caca'; b.t = 0; } b.vx = b.vy = 0; } else if (b.st === 'come') { b.vx = damp(b.vx, 0, 8, dt); b.vy = damp(b.vy, 0, 8, dt); if (b.t > 1.1) { b.st = 'caca'; b.t = 0; } } else if (b.st === 'tonto') { b.vx = damp(b.vx, 0, 6, dt); b.vy = damp(b.vy, 0, 6, dt); if (b.t > 1.25) { b.st = 'caca'; b.t = 0; b.next = ctx.rand(3, 5) * Math.max(0.55, 1 - T * 0.012); } } else {
            let best = 1e9; let tg = null; for (const s of live) { if (ctx.isOut(s.p)) continue; let d = Math.hypot(s.x - b.x, s.y - b.y) - (s === b.tgt ? 90 : 0); for (const o of birds) if (o !== b && o.tgt === s) d += 260; if (d < best) { best = d; tg = s; } } if (b.st !== 'corre') b.tgt = tg;
            if (tg && b.st === 'caca') { const d = Math.hypot(tg.x - b.x, tg.y - b.y) || 1; b.vx = damp(b.vx, (tg.x - b.x) / d * chase, 3.6, dt); b.vy = damp(b.vy, (tg.y - b.y) / d * chase, 3.6, dt); b.face = tg.x < b.x ? -1 : 1; if (b.t > b.next) { b.st = 'mira'; b.t = 0; sfx('tambor'); } } else if (b.st === 'mira') { b.vx = damp(b.vx, 0, 10, dt); b.vy = damp(b.vy, 0, 10, dt); if (tg && b.t < 0.5) { const d = Math.hypot(tg.x - b.x, tg.y - b.y) || 1; b.dx = (tg.x - b.x) / d; b.dy = (tg.y - b.y) / d; b.face = b.dx < 0 ? -1 : 1; } if (b.t > 0.8) { b.st = 'corre'; b.t = 0; sfx('whoosh'); } } else if (b.st === 'corre') { const v = 1000 + T * 6; b.vx = b.dx * v; b.vy = b.dy * v; if (Math.random() < dt * 40) fx.trail(b.x, b.y, '#fff'); if (b.t > 1.4) { b.st = 'tonto'; b.t = 0.6; } }
          }
          b.x += b.vx * dt; b.y += b.vy * dt; const q = push(b, r * 0.72); const wall = b.x < X0 + r * 0.7 || b.x > X1 - r * 0.7 || b.y < Y0 + r * 0.6 || b.y > Y1 - 4; keepIn(b, X0 + r * 0.7, Y0 + r * 0.6, X1 - r * 0.7, Y1 - 4);
          if (b.st === 'corre' && (q || wall) && b.t > 0.08) { b.st = 'tonto'; b.t = 0; b.vx *= -0.35; b.vy *= -0.35; if (q) q.sh = 1; sfx('bate'); fx.shake(10, 0.25); fx.burst(b.x + b.dx * 70, b.y + b.dy * 60 - 50, { type: 'estrela', color: '#ffd84d', count: 16 }); }
          if (b.st === 'caca' || b.st === 'corre' || b.st === 'mira') for (const s of live) if (!ctx.isOut(s.p) && Math.hypot(s.x - b.x, (s.y - b.y) * 1.15) < r * 0.82 + 16) { caught(s, b); break; }
        }
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.lag -= dt; inp.a = false; if (s.lag > 0) { inp.x = s.fx; inp.y = s.fy; return; } s.lag = ctx.rand(0.1, 0.36);
        // olha alguns rumos e escolhe o mais folgado (com erro de gente)
        let dmin = 1e9; for (const b of birds) dmin = Math.min(dmin, Math.hypot(s.x - b.x, s.y - b.y)); let best = -1e9; let bx = 0; let by2 = 0;
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6; const cs = Math.cos(a); const sn = Math.sin(a); const x = s.x + cs * 230; const y = s.y + sn * 230; let v = ctx.rand(70);
          v -= Math.max(0, X0 + 130 - x, x - X1 + 130) * 1.6 + Math.max(0, Y0 + 110 - y, y - Y1 + 110) * 1.6 + Math.hypot(x - cx, (y - cy) * 1.5) * 0.12;
          for (const b of birds) { const d = Math.hypot(x - b.x, y - b.y); const near = Math.hypot(s.x + cs * 90 - b.x, s.y + sn * 90 - b.y); v += Math.min(d, 620) * (b.st === 'tonto' ? 0.4 : 1) + Math.min(near, 260); if (b.st === 'mira' || b.st === 'corre') { const al = (x - b.x) * b.dx + (y - b.y) * b.dy; const side = Math.abs((y - b.y) * b.dx - (x - b.x) * b.dy); if (al > 0 && side < 170) v -= 170 - side + 120; } }
          for (const q of rocks) if (Math.hypot(s.x + cs * 100 - q.x, s.y + sn * 100 - q.y) < q.r + 40) v -= 160;
          if (cs * s.fx + sn * s.fy > 0.6) v += 50; if (v > best) { best = v; bx = cs; by2 = sn; }
        }
        const calm = dmin > 600 ? 0.5 : 1; s.fx = bx * s.k * calm; s.fy = by2 * s.k * calm; inp.x = s.fx; inp.y = s.fy; inp.a = dmin < 215 && s.cd <= 0 && Math.random() < 0.5;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        for (const b of birds) if (b.st === 'mira') { g.save(); g.translate(b.x, b.y - 10); g.rotate(Math.atan2(b.dy, b.dx)); g.globalAlpha = 0.28 + 0.12 * Math.sin(b.t * 12); g.fillStyle = '#ff4d5a'; g.beginPath(); g.roundRect(0, -62 * b.s, 1300, 124 * b.s, 30); g.fill(); g.globalAlpha = 0.8; g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const x = 170 + k * 130 + (b.t * 260) % 130; g.beginPath(); g.moveTo(x, -26); g.lineTo(x + 32, 0); g.lineTo(x, 26); g.lineTo(x + 14, 0); g.fill(); } g.restore(); }
        const drawRock = (q) => { const a = Math.sin(ctx.time * 40) * q.sh * 5; art.shadow(g, q.x, q.y + 34, 150); if (q.k === 'mesa') g.drawImage(table, q.x - 94 + a, q.y - 116); else art.prop(g, 'arvore', q.x + a, q.y - 50, 190); };
        const drawBird = (b) => {
          const k = b.s * (b.st === 'entra' ? Math.min(1, 0.2 + b.t) : 1); const h = b.st === 'mira' ? Math.sin(b.t * 40) * 5 : 0; const walk = b.run / 34; const step = Math.hypot(b.vx, b.vy) > 40; const bob = step ? Math.abs(Math.sin(walk)) * 12 : Math.sin(ctx.time * 4) * 3; art.shadow(g, b.x, b.y + 6, 210 * k);
          g.save(); g.translate(b.x + h, b.y); g.scale(b.face * k, k); g.strokeStyle = '#ffb02e'; g.lineWidth = 13; g.lineCap = 'round'; for (let i = 0; i < 2; i++) { const o = step ? Math.sin(walk + i * Math.PI) * 26 : 0; const up = step ? Math.max(0, Math.cos(walk + i * Math.PI)) * 16 : 0; const x = -16 + i * 40 + o; g.beginPath(); g.moveTo(-12 + i * 40, -70); g.lineTo(x, -4 - up); g.lineTo(x + 20, -2 - up); g.stroke(); }
          g.translate(0, -bob); const lean = b.st === 'corre' ? 0.22 : b.st === 'mira' ? -0.12 : 0; g.rotate(lean); g.drawImage(body, -198, -350); const peck = b.st === 'come' ? Math.abs(Math.sin(b.t * 10)) * 26 : Math.sin(walk * 2) * 5; g.drawImage(head, 20, -348 + peck);
          if (b.st === 'tonto') for (let i = 0; i < 3; i++) { const a = ctx.time * 5 + i * 2.1; g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(122 + Math.cos(a) * 62, -342 + Math.sin(a) * 16, 11, 0, 7); g.fill(); } g.restore(); if (b.st === 'mira') art.text(g, '!', b.x, b.y - 380 * k, 90, { color: '#ff4d5a', stroke: '#fff' });
        };
        const drawP = (s) => { art.player(g, s.p, s.x, s.y, { size: 104, face: s.face, anim: s.dash > 0 || s.moving ? 'run' : 'idle', t: ctx.time * (s.dash > 0 ? 1.6 : 1) + s.i * 0.2, angle: s.dash > 0 ? s.face * 0.2 : 0 }); const c = clamp(1 - s.cd / 2, 0, 1); g.fillStyle = 'rgba(40,20,60,.4)'; g.beginPath(); g.roundRect(s.x - 34, s.y + 14, 68, 10, 5); g.fill(); g.fillStyle = c >= 1 ? '#4cd97b' : '#ffc93c'; g.beginPath(); g.roundRect(s.x - 34, s.y + 14, Math.max(10, 68 * c), 10, 5); g.fill(); };
        // ordem por profundidade
        const y = (o) => o.y; z.length = 0; for (const q of rocks) z.push(q); for (const b of birds) z.push(b); for (const s of list) if (!s.out) z.push(s); z.sort((a, b) => y(a) - y(b)); for (const o of z) o.p ? drawP(o) : o.st ? drawBird(o) : drawRock(o);
        for (const s of list) { if (s.out) { if (s.out < 1.5) art.player(g, s.p, s.x, s.y, { size: 104, anim: 'hit', t: ctx.time, angle: s.out * 9, shadow: false }); continue; } }
        etiquetas(g, art, list, (s) => s.x, (s) => (s.out ? null : s.y - 104));
      },
    };
  },
};
const z = [];
