// Corrida em ziguezague pela casa: 4 andares numa tela só, do sótão até a mesa da ceia.
import { platformer, clamp, damp } from '../core/kit.js';
import { contorno, etiquetas } from './apoio/corridas.js';

const FY = [348, 578, 808, 1038]; const L = 60; const R = 1860; const LEN = R - L; const HOLE = 190; const SIZE = 94;
const dirOf = (f) => (f % 2 ? -1 : 1);
const toX = (f, u) => (f % 2 ? R - u : L + u);
const FINISH = LEN - 400; // metros (em px) no último andar até a mesa
const RED = ['#e23e57', '#2f9e6e', '#3f7fd6', '#e8973a', '#8b5bd1'];

export default {
  id: 'corre-que-a-ceia-esfria', name: 'Corre que a Ceia Esfria', emoji: '🍗',
  desc: 'Atravesse a casa e chegue primeiro à mesa!', howto: 'Joystick anda, A pula',
  category: 'corrida', win: 'race', duration: 50, minPlayers: 1,
  controls: { kind: 'stick', a: 'Pular' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    // ---- sorteio do percurso ----
    const plats = []; const boxes = []; const goo = []; const pend = []; const belts = []; const balls = []; const jumps = [];
    for (let f = 0; f < 4; f++) plats.push({ x: f === 3 || !(f % 2) ? L : L + HOLE, y: FY[f], w: f === 3 ? LEN : LEN - HOLE, h: 26 });
    const rollFloor = ctx.randInt(1, 2); let last = '';
    const box = (f, u, w, h) => { const o = { x: toX(f, u) - w / 2, y: FY[f] - h, w, h, solid: true, f, u, c: ctx.pick(RED), k: ctx.pick(['#ffe08a', '#fff', '#bfe9ff']) }; plats.push(o); boxes.push(o); jumps.push({ f, u: u - w / 2 }); };
    for (let f = 0; f < 4; f++) {
      const spots = f === 3 ? [430, 800, 1130] : [430, 800, 1150, 1450];
      for (const base of spots) {
        const u = base + ctx.rand(-45, 45);
        const kinds = (f === rollFloor ? ['calda', 'pendulo', 'esteira'] : ['caixa', 'dupla', 'calda', 'pendulo', 'esteira']).filter((k) => k !== last);
        const k = last = ctx.pick(kinds);
        if (k === 'caixa') box(f, u, 92, ctx.rand(58, 76));
        else if (k === 'dupla') { box(f, u - 40, 80, 48); box(f, u + 40, 80, 82); jumps.pop(); } else if (k === 'calda') { goo.push({ f, u, x: toX(f, u), w: 160 }); jumps.push({ f, u: u - 80 }); } else if (k === 'pendulo') pend.push({ f, u, x: toX(f, u), y: FY[f] - 202, a: 0, ph: ctx.rand(6), sp: ctx.rand(2.1, 2.7), bx: 0, by: 0, c: ctx.pick(RED) });
        else belts.push({ f, u, x: toX(f, u), w: 250 });
      }
    }
    let rollT = 1.5;
    const list = ctx.players.map((p, i) => ({ p, i, x: L + 34 + i * 54, y: FY[0], vx: 0, vy: 0, face: 1, f: 0, stun: 0, safe: 0, slow: 0, land: 0, sq: 0, order: -1, jt: 0, k: ctx.rand(0.86, 1), lead: 80, seen: -1, wait: 0, air: 0 }));
    const by = new Map(list.map((s) => [s.p, s]));
    const still = { x: 0, y: 0, a: false, aPressed: false }; let arrived = 0; let steam = 0;

    const scene = art.layer(1920, 1080, (g) => {
      art.background(g, 'noite', 0);
      g.fillStyle = '#5b2f3c'; g.beginPath(); g.roundRect(24, 136, 1872, 944, 26); g.fill();
      const wall = ['#8d6bb0', '#5f9ea8', '#d98f6c', '#c4605f']; const stripe = ['#9778b9', '#6cabb4', '#e09c7a', '#cf6f6b'];
      for (let f = 0; f < 4; f++) {
        const top = f ? FY[f - 1] + 26 : 150;
        g.fillStyle = wall[f]; g.fillRect(L - 20, top, LEN + 40, FY[f] - top);
        g.fillStyle = stripe[f]; for (let x = L; x < R; x += 80) g.fillRect(x, top, 34, FY[f] - top);
        g.fillStyle = 'rgba(60,20,40,.28)'; g.fillRect(L - 20, FY[f] - 34, LEN + 40, 34);
        for (let k = 0; k < 5; k++) { // janelas com neve
          const x = 250 + k * 350; const y = top + 34;
          if (f === 3 && k === 0) continue;
          g.fillStyle = '#fff3d6'; g.beginPath(); g.roundRect(x - 48, y, 96, 92, 12); g.fill();
          g.fillStyle = '#23346b'; g.fillRect(x - 39, y + 9, 36, 74); g.fillRect(x + 3, y + 9, 36, 74);
          g.fillStyle = '#dff1ff'; g.beginPath(); g.ellipse(x, y + 92, 52, 9, 0, 0, 7); g.fill();
        }
        g.strokeStyle = '#2c7a4b'; g.lineWidth = 9; g.beginPath(); // guirlanda
        for (let x = L; x < R; x += 200) { g.moveTo(x, top + 4); g.quadraticCurveTo(x + 100, top + 46, x + 200, top + 4); } g.stroke();
        for (let x = L; x < R; x += 200) for (let k = 1; k < 4; k++) { g.fillStyle = ['#ffd84d', '#ff6b6b', '#7fe0ff'][(k + f) % 3]; g.beginPath(); g.arc(x + k * 50, top + 4 + 21 * (1 - ((k - 2) / 2) ** 2) + 4, 8, 0, 7); g.fill(); }
      }
      for (let f = 0; f < 4; f++) {
        const q = plats[f]; g.fillStyle = '#6b3a22'; g.fillRect(q.x - (f % 2 && f < 3 ? 0 : 20), q.y, q.w + (f === 3 ? 40 : 20), f === 3 ? 42 : 26); g.fillStyle = '#c98850'; g.fillRect(q.x - (f % 2 && f < 3 ? 0 : 20), q.y, q.w + (f === 3 ? 40 : 20), 11);
        if (f < 3) { const hx = dirOf(f) > 0 ? R - HOLE / 2 : L + HOLE / 2; art.text(g, '⬇', hx, FY[f] - 60, 60, { color: '#ffe08a' }); }
      }
      // tapete e mesa
      g.fillStyle = '#ffd84d'; g.fillRect(L + 400 - 10, FY[3] - 200, 10, 200);
      g.fillStyle = '#a3243b'; g.fillRect(L - 20, FY[3], 410, 12);
      art.text(g, 'CEIA', L + 460, FY[3] - 160, 40, { color: '#ffe08a' });
    });
    const table = contorno(art, art.layer(420, 220, (g) => {
      g.fillStyle = '#6b3a22'; g.fillRect(50, 130, 18, 86); g.fillRect(345, 130, 18, 86);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(14, 108, 384, 58, 12); g.fill();
      g.fillStyle = '#e23e57'; for (let x = 24; x < 390; x += 46) { g.beginPath(); g.moveTo(x, 166); g.lineTo(x + 22, 186); g.lineTo(x + 44, 166); g.fill(); }
      art.prop(g, 'panetone', 74, 74, 74); art.prop(g, 'peru', 200, 62, 104); art.prop(g, 'pudim', 304, 78, 66); art.prop(g, 'vela', 134, 72, 60); art.prop(g, 'vela', 356, 72, 60);
    }), 4);
    for (const b of boxes) b.img = contorno(art, art.layer(b.w + 8, b.h + 16, (g) => { g.translate(4 - b.x, 14 - b.y); g.fillStyle = b.c; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(b.x + 4, b.y + 4, b.w - 8, 10); g.fillStyle = b.k; g.fillRect(b.x + b.w / 2 - 8, b.y, 16, b.h); g.beginPath(); g.ellipse(b.x + b.w / 2 - 14, b.y - 5, 15, 8, 0.4, 0, 7); g.ellipse(b.x + b.w / 2 + 14, b.y - 5, 15, 8, -0.4, 0, 7); g.fill(); }), 4);
    const knock = (s, d) => {
      if (s.safe > 0) return;
      s.stun = 0.55; s.safe = 1.5; s.vx = d * 520; s.vy = -420; s.ground = null; sfx('bate'); ctx.vibrate(s.p, 90); fx.burst(s.x, s.y - 50, { type: 'estrela', color: '#ffe08a', count: 10 }); fx.shake(4, 0.12);
    };
    return {
      update(dt) {
        steam += dt;
        for (const q of pend) { q.a = Math.sin(ctx.time * q.sp + q.ph) * 1.05; q.bx = q.x + Math.sin(q.a) * 128; q.by = q.y + Math.cos(q.a) * 128; }
        rollT -= dt;
        if (rollT <= 0) { rollT = Math.max(2, 3 - ctx.time * 0.02); if (balls.length < 6) balls.push({ f: rollFloor, x: toX(rollFloor, LEN - HOLE - 30), r: 32, a: 0, c: ctx.pick(RED) }); }
        for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; const v = -dirOf(b.f) * 330; b.x += v * dt; b.a += v * dt / b.r; const u = dirOf(b.f) > 0 ? b.x - L : R - b.x; if (u < 150) { fx.burst(b.x, FY[b.f] - 32, { color: b.c, count: 10 }); balls.splice(i, 1); } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { // na mesma tábua, um abre espaço para o outro
          const a = list[i]; const b = list[j]; if (!a.ground || !b.ground || a.f !== b.f || ctx.isDone(a.p) || ctx.isDone(b.p)) continue; const d = b.x - a.x; if (Math.abs(d) < 46) { const q = (d >= 0 ? 1 : -1) * 45 * dt; a.x -= q; b.x += q; }
        }
        for (const s of list) {
          s.sq = damp(s.sq, 0, 10, dt);
          if (ctx.isDone(s.p)) { const tx = L + 28 + s.order * 62; s.x = damp(s.x, tx, 6, dt); s.y = FY[3]; continue; }
          s.stun -= dt; s.safe -= dt; s.slow = 0;
          let f = 0; while (f < 3 && s.y > FY[f] + 12) f++;
          s.f = f; const d = dirOf(f);
          if (s.ground) {
            for (const q of goo) if (q.f === f && Math.abs(s.x - q.x) < q.w / 2 - 6) s.slow = 1;
            for (const q of belts) if (q.f === f && Math.abs(s.x - q.x) < q.w / 2) s.x -= d * 170 * dt;
          }
          const was = s.ground; const fall = s.vy;
          if (platformer(s, s.stun > 0 ? still : s.p.input, dt, plats, { speed: s.slow ? 150 : 400, jump: s.slow ? 640 : 850, accel: s.stun > 0 ? 3 : 13, w: 44, h: 78 })) { sfx('pulo'); s.sq = 0.22; fx.burst(s.x, s.y, { type: 'fumaca', color: '#fff', count: 4, speed: 110 }); }
          if (!was && s.ground && fall > 300) { s.sq = -0.22; fx.burst(s.x, s.y, { type: 'fumaca', color: '#ffe9d0', count: 4, speed: 120 }); }
          if (s.slow && s.moving && Math.random() < dt * 14) fx.burst(s.x, s.y - 4, { color: '#8a4b22', count: 1, speed: 160 });
          s.x = clamp(s.x, L + 6, R - 6);
          for (const q of pend) if (q.f === f && Math.hypot(q.bx - s.x, q.by - (s.y - 44)) < 34 + 28) knock(s, Math.cos(ctx.time * q.sp + q.ph) > 0 ? 1 : -1);
          for (const b of balls) if (b.f === f && Math.abs(b.x - s.x) < 46 && s.y > FY[f] - 46) knock(s, -d);
          const u = d > 0 ? s.x - L : R - s.x;
          ctx.setProgress(s.p, f * LEN + u);
          if (f === 3 && u > FINISH && s.ground) { s.order = arrived++; ctx.finish(s.p); fx.burst(s.x, s.y - 80, { type: 'confete', colors: RED, count: 40 }); }
        }
      },
      bot(p, inp, dt) {
        const s = by.get(p); const d = dirOf(s.f); const u = d > 0 ? s.x - L : R - s.x;
        s.jt -= dt; s.wait -= dt; let go = 1;
        let nearest = 1e9; for (const o of jumps) if (o.f === s.f && o.u - u > 8 && o.u - u < nearest) nearest = o.u - u;
        if (nearest < s.lead && s.ground && s.jt < -0.12) { s.jt = 0.34; s.lead = ctx.rand(24, 112); }
        for (const q of pend) if (q.f === s.f) { const ahead = q.u - u; if (ahead > 60 && ahead < 190) { if (s.seen !== q) { s.seen = q; s.care = Math.random() < 0.75; } if (s.care && (Math.abs(q.a) < 0.62 || Math.cos(ctx.time * q.sp + q.ph) * d * q.a < 0)) go = 0; } }
        for (const b of balls) if (b.f === s.f) { const a = (b.x - s.x) * d; if (a > 0 && a < 60 + s.lead && s.ground && s.jt < -0.12) { s.jt = 0.34; s.lead = ctx.rand(30, 105); } }
        if (s.ground && Math.abs(s.vx) < 20 && go && s.jt < -0.35) s.jt = 0.34;
        inp.x = d * go * s.k; inp.y = 0; inp.a = s.jt > 0;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        for (const q of belts) { // esteira de tapete
          const y = FY[q.f]; const d = -dirOf(q.f); g.fillStyle = '#7a1f38'; g.beginPath(); g.roundRect(q.x - q.w / 2, y - 5, q.w, 18, 9); g.fill();
          g.fillStyle = '#ffd84d'; for (let k = 0; k < 6; k++) { const o = ((k * 42 + ctx.time * 170) % 252); const x = d > 0 ? q.x - 122 + o : q.x + 122 - o; if (Math.abs(x - q.x) > 108) continue; g.beginPath(); g.moveTo(x - d * 9, y - 3); g.lineTo(x + d * 9, y + 4); g.lineTo(x - d * 9, y + 11); g.fill(); }
        }
        for (const q of goo) { const y = FY[q.f]; g.fillStyle = '#7a3f1a'; g.beginPath(); g.ellipse(q.x, y + 4, q.w / 2, 13, 0, 0, 7); g.fill(); g.fillStyle = '#b86a30'; g.beginPath(); g.ellipse(q.x - 12, y + 1, q.w / 2 - 28, 6, 0, 0, 7); g.fill(); g.fillStyle = '#e09a58'; g.beginPath(); g.arc(q.x + 34, y - 2 - Math.abs(Math.sin(ctx.time * 3 + q.u)) * 6, 6, 0, 7); g.fill(); }
        for (const b of boxes) g.drawImage(b.img, b.x - 8, b.y - 18);
        g.drawImage(table, 40, FY[3] - 218);
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.lineCap = 'round';
        for (let k = 0; k < 3; k++) { const x = 216 + k * 26; const o = Math.sin(steam * 3 + k) * 8; g.beginPath(); g.moveTo(x, FY[3] - 196); g.quadraticCurveTo(x + o, FY[3] - 214, x - o, FY[3] - 232 + 14); g.stroke(); }
        for (const q of pend) { g.strokeStyle = '#ffe08a'; g.lineWidth = 6; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.bx, q.by); g.stroke(); g.fillStyle = q.c; g.beginPath(); g.arc(q.bx, q.by, 36, 0, 7); g.fill(); g.strokeStyle = '#3b1d4a'; g.lineWidth = 5; g.stroke(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(q.bx - 12, q.by - 14, 10, 7, -0.6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(q.bx, q.by, 27, 0.5, 2.6); g.stroke(); }
        for (const b of balls) { g.save(); g.translate(b.x, FY[b.f] - b.r); g.rotate(b.a); g.fillStyle = b.c; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(-b.r + 4, 0); g.lineTo(b.r - 4, 0); g.stroke(); g.strokeStyle = '#3b1d4a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.stroke(); g.fillStyle = '#ffd84d'; g.fillRect(-7, -b.r - 7, 14, 10); g.restore(); }
        for (let i = list.length - 1; i >= 0; i--) {
          const s = list[i]; const done = ctx.isDone(s.p);
          if (s.safe > 0 && s.stun <= 0 && Math.sin(ctx.time * 30) > 0.5) g.globalAlpha = 0.65;
          art.player(g, s.p, s.x, s.y + (done ? 0 : 0), { size: SIZE, face: done ? 1 : s.face, anim: done ? 'win' : s.stun > 0 ? 'hit' : !s.ground && ctx.time > 0 ? (s.vy < 0 ? 'jump' : 'fall') : s.moving ? 'run' : 'idle', t: ctx.time + i * 0.13, sx: 1 - s.sq, sy: 1 + s.sq });
          g.globalAlpha = 1;
        }
        etiquetas(g, art, list, (s) => s.x, (s) => s.y - SIZE - 2);
      },
    };
  },
};
