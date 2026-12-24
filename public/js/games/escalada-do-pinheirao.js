// Torre: suba o pinheiro gigante de galho em galho até a estrela.
import { platformer, clamp, damp } from '../core/kit.js';
import { contorno, etiquetas } from './apoio/corridas.js';

const ROW = 158; const ROWS = 28; const BASE = 960; const PW = 250; const TOP = BASE - (ROWS + 1) * ROW;

export default {
  id: 'escalada-do-pinheirao', name: 'Escalada do Pinheirão', emoji: '🎄',
  desc: 'Suba de galho em galho até a estrela!', howto: 'Joystick anda, A pula',
  category: 'corrida', win: 'race', duration: 50, minPlayers: 1,
  controls: { kind: 'stick', a: 'Pular' },
  create(ctx) {
    const { art, fx, sfx, W, H } = ctx;
    const plats = [{ x: 180, y: BASE, w: 1560, h: 200, kind: 'chao', row: 0 }];
    for (let r = 1; r <= ROWS; r++) {
      const c = r < 9 ? 3 : r % 3 === 0 ? 3 : 2; const shift = (r % 2 ? 1 : -1) * 90; const good = ctx.randInt(0, c - 1); let springs = 0;
      for (let j = 0; j < c; j++) {
        const x = W / 2 + (j - (c - 1) / 2) * 440 + shift + ctx.rand(-55, 55) - PW / 2; let kind = 'galho';
        if (j !== good && r > 2) { const q = Math.random(); kind = q < 0.34 ? 'biscoito' : q < 0.52 && !springs && r < ROWS - 3 ? 'mola' : q < 0.8 ? 'bola' : 'galho'; if (kind === 'mola') springs++; } else if (r > 7 && Math.random() < 0.3) kind = 'bola';
        plats.push({ x, x0: x, y: BASE - r * ROW, w: PW, h: 26, kind, row: r, ph: ctx.rand(6), t: 0, sq: 0, vx: 0 });
      }
    }
    plats.push({ x: W / 2 - 330, y: TOP, w: 660, h: 40, kind: 'topo', row: ROWS + 1 });
    const n = ctx.players.length; let cam = 0; let order = 0;
    const list = ctx.players.map((p, i) => ({ p, i, x: W / 2 + (i - (n - 1) / 2) * 190, y: BASE, vx: 0, vy: 0, face: 1, ground: null, sq: 0, wait: 0, tgt: null, off: 0, jt: 0, lag: 0, k: ctx.rand(0.85, 1), bub: 0, ox: 0, best: 0 }));
    const by = new Map(list.map((s) => [s.p, s]));

    const sprites = {}; // galhos prontos em canvas
    const mk = (kind) => contorno(art, art.layer(PW + 52, 102, (g) => {
      g.translate(26, 38);
      if (kind === 'galho') { g.fillStyle = '#1c6b46'; for (let x = 6; x < PW; x += 30) { g.beginPath(); g.moveTo(x - 18, 10); g.lineTo(x + 26, 10); g.lineTo(x + 2, 58); g.fill(); } g.fillStyle = '#6b4226'; g.beginPath(); g.roundRect(0, 8, PW, 18, 9); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-8, -4, PW + 16, 20, 10); g.fill(); g.beginPath(); g.arc(50, 14, 14, 0, 7); g.arc(150, 14, 17, 0, 7); g.arc(215, 12, 12, 0, 7); g.fill(); }
      if (kind === 'biscoito') { g.fillStyle = '#a86a2f'; g.beginPath(); g.roundRect(0, 0, PW, 34, 16); g.fill(); g.fillStyle = '#dd9c55'; g.beginPath(); g.roundRect(0, 0, PW, 25, 13); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); for (let x = 12; x < PW - 6; x += 18) g.lineTo(x, (x / 18 | 0) % 2 ? 7 : 17); g.stroke(); g.fillStyle = '#e23e57'; for (let x = 50; x < PW; x += 75) { g.beginPath(); g.arc(x, 12, 7, 0, 7); g.fill(); } }
      if (kind === 'bola') { g.strokeStyle = '#ffd84d'; g.lineWidth = 5; g.beginPath(); g.moveTo(30, 0); g.lineTo(PW / 2, -34); g.lineTo(PW - 30, 0); g.stroke(); g.fillStyle = '#a3243b'; g.beginPath(); g.roundRect(0, 0, PW, 34, 17); g.fill(); g.fillStyle = '#ef4a62'; g.beginPath(); g.roundRect(0, 0, PW, 24, 12); g.fill(); g.fillStyle = '#ffd84d'; for (let x = 28; x < PW; x += 48) { g.beginPath(); g.arc(x, 13, 7, 0, 7); g.fill(); } }
      if (kind === 'mola') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(PW / 2, 44, PW / 2, 12, 0, 0, 7); g.fill(); g.fillStyle = '#c9732b'; g.beginPath(); g.moveTo(34, 0); g.lineTo(PW - 34, 0); g.lineTo(PW - 14, 42); g.lineTo(14, 42); g.fill(); g.fillStyle = '#7a3512'; g.beginPath(); g.roundRect(28, -4, PW - 56, 18, 9); g.fill(); g.fillStyle = '#ff5a5f'; g.beginPath(); g.arc(PW / 2, -8, 11, 0, 7); g.fill(); }
    }), 4);
    for (const k of ['galho', 'biscoito', 'bola', 'mola']) sprites[k] = mk(k);
    const CH = 520; const tree = art.layer(1500, CH + 90, (g) => { // um andar de folhas, repetido
      const tier = (y, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(750 - w * 0.62, y); g.lineTo(750 + w * 0.62, y); const st = w * 2 / 12; g.lineTo(750 + w, y + 246); for (let i = 1; i <= 12; i++) { const x = 750 + w - i * st; g.quadraticCurveTo(x + st * 0.5, y + 330, x, y + 270 + Math.abs(i - 6) * -4); } g.closePath(); g.fill(); };
      tier(262, 700, '#175c3c'); tier(0, 640, '#1f7049');
      const c = ['#ff6b6b', '#ffd84d', '#6fc7ff', '#ff9fd0']; for (let i = 0; i < 26; i++) { const x = 230 + (i * 397) % 1040; const y = 30 + (i * 173) % 480; g.fillStyle = c[i % 4]; g.globalAlpha = 0.32; g.beginPath(); g.arc(x, y, 10 + (i % 3) * 5, 0, 7); g.fill(); } g.globalAlpha = 1;
    });
    const drop = (s) => { // renasce num galho firme dentro da tela
      let best = null; let bv = 1e9; for (const q of plats) if ((q.kind === 'galho' || q.kind === 'chao') && q.y > cam + 420 && q.y < cam + H - 60) { const v = Math.abs(q.y - (cam + 860)) + Math.abs(q.x + q.w / 2 - s.x) * 0.1; if (v < bv) { bv = v; best = q; } }
      if (!best) for (const q of plats) if (q.kind !== 'mola' && q.y > cam + 200 && q.y < cam + H) best = q;
      if (!best) return; s.x = best.x + best.w / 2 + (s.i - 2.5) * 24; s.y = best.y; s.vx = s.vy = 0; s.ground = null; s.bub = 0.45; s.off = 0; s.tgt = null; sfx('entra'); fx.ring(s.x, s.y - cam - 50, s.p.color, 90);
    };
    return {
      update(dt) {
        for (const q of plats) {
          q.sq = damp(q.sq || 0, 0, 8, dt);
          if (q.kind === 'bola') { const x = q.x0 + Math.sin(ctx.time * 1.3 + q.ph) * 95; q.vx = (x - q.x) / dt; q.x = x; } else if (q.kind === 'biscoito' && q.t > 0) { q.t += dt; if (!q.off && q.t > 0.75) { q.off = true; sfx('cai'); if (q.y > cam) fx.burst(q.x + PW / 2, q.y - cam, { color: '#dd9c55', count: 14 }); } if (q.t > 3) { q.off = false; q.t = 0; } }
        }
        let lead = 1e9;
        for (const s of list) {
          s.sq = damp(s.sq, 0, 10, dt); if (ctx.isDone(s.p)) { lead = Math.min(lead, s.y); continue; }
          if (s.off > 0) { s.off -= dt; if (s.off <= 0) drop(s); continue; }
          if (s.bub > 0) { s.bub -= dt; continue; }
          const was = s.ground; const fall = s.vy;
          if (platformer(s, s.p.input, dt, plats, { speed: 440, jump: 1010, gravity: 2650, w: 46, h: 86, accel: 12 })) { sfx('pulo'); s.sq = 0.24; fx.burst(s.x, s.y - cam, { type: 'neve', color: '#fff', count: 5, speed: 140 }); }
          s.x = clamp(s.x, 200, W - 200);
          if (s.ground) {
            const q = s.ground; if (!was && fall > 250) { s.sq = -0.22; q.sq = 1; fx.burst(s.x, s.y - cam, { type: 'neve', color: '#fff', count: 5, speed: 140 }); }
            if (q.kind === 'biscoito' && !q.t) q.t = 0.01;
            if (q.kind === 'mola') { s.vy = -1430; s.ground = null; s.cut = false; s.coyote = 0; s.tgt = null; s.leap = q.row + 1; s.sq = 0.35; q.sq = 1.6; sfx('whoosh'); fx.burst(s.x, s.y - cam, { type: 'estrela', color: '#ffe08a', count: 10 }); }
            if (q.kind === 'topo') { s.o = order++; ctx.finish(s.p); fx.burst(s.x, s.y - cam - 60, { type: 'confete', colors: art.COLORS, count: 44 }); }
          }
          lead = Math.min(lead, s.y); s.best = Math.max(s.best, BASE - s.y); ctx.setProgress(s.p, BASE - s.y);
          if (s.y - 80 > cam + H) { s.off = 0.9; sfx('cai'); ctx.vibrate(s.p, 120); }
        }
        cam = Math.min(cam, damp(cam, Math.max(TOP - 460, Math.min(0, lead - 560)), 3.2, dt));
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.jt -= dt; s.lag -= dt; inp.y = 0;
        if (s.off > 0 || s.bub > 0) { inp.x = 0; inp.a = false; return; }
        if (s.ground && s.miss && s.jt < 0) { s.miss = false; s.tgt = null; } // errou o galho: mira de novo
        if (s.ground || s.leap) {
          const row = s.leap || s.ground.row; s.leap = 0; if (!s.tgt || s.tgt.row !== row + 1 || s.tgt.off) { let b = 1e9; s.tgt = null; for (const q of plats) if (q.row === row + 1 && !q.off) { const v = Math.abs(q.x + q.w / 2 - s.x) + ctx.rand(200) - (q.kind === 'mola' ? 150 : 0); if (v < b) { b = v; s.tgt = q; } } s.lag = ctx.rand(0.02, 0.4); s.ox = Math.random() < 0.13 ? ctx.rand(-190, 190) : ctx.rand(-60, 60); }
        }
        const q = s.tgt; if (!q) { inp.x = 0; inp.a = false; return; }
        const dx = q.x + q.w / 2 + s.ox - s.x; inp.x = clamp(dx / 60, -1, 1) * s.k;
        if (s.ground && s.lag > 0) inp.x = 0; else if (s.ground && Math.abs(dx) < 270 && s.jt < -0.08) { s.jt = 0.42; s.miss = true; }
        inp.a = s.jt > 0;
      },
      draw(g) {
        art.background(g, 'noite', ctx.time);
        g.fillStyle = '#5b3a26'; g.fillRect(W / 2 - 70, Math.max(0, TOP + 40 - cam), 140, H);
        for (let y = TOP + 30, k = 0; y < BASE; y += CH, k++) { const sy = y - cam; if (sy > H || sy + CH + 90 < 0) continue; const w = k === 0 ? 1000 : k === 1 ? 1300 : 1500; g.drawImage(tree, W / 2 - w / 2, sy, w, CH + 90); }
        for (const q of plats) {
          const y = q.y - cam; if (y > H + 40 || y < -90 || q.off) continue;
          if (q.kind === 'chao') { g.fillStyle = '#dcecf9'; g.beginPath(); g.roundRect(-40, y + 14, W + 80, 400, 30); g.fill(); art.platform(g, q.x, y, q.w, 44, 'neve'); } else if (q.kind === 'topo') { art.platform(g, q.x, y, q.w, 44, 'doce'); art.prop(g, 'estrela', W / 2, y - 190 + Math.sin(ctx.time * 3) * 8, 190); } else { const j = q.t > 0.1 ? Math.sin(q.t * 60) * 4 : 0; const k = 1 + q.sq * 0.12 * (q.kind === 'mola' ? -1.6 : 0); g.drawImage(sprites[q.kind], q.x - 30 + j, y - 42 * k + q.sq * 5, PW + 60, 110 * k); }
        }
        for (const s of list) {
          if (s.off > 0) { const x = clamp(s.x, 200, W - 200); art.text(g, '⬆', x, H - 40, 56, { color: s.p.color }); continue; }
          const y = s.y - cam; const done = ctx.isDone(s.p);
          art.player(g, s.p, s.x, y, { size: 104, face: s.face, anim: done ? 'win' : ctx.time === 0 ? 'idle' : !s.ground ? (s.vy < 0 ? 'jump' : 'fall') : s.moving ? 'run' : 'idle', t: ctx.time + s.i * 0.17, sx: 1 - s.sq, sy: 1 + s.sq, shadow: !!s.ground });
          if (s.bub > 0) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.fillStyle = 'rgba(180,230,255,.35)'; g.beginPath(); g.arc(s.x, y - 52, 70, 0, 7); g.fill(); g.stroke(); }
        }
        etiquetas(g, art, list, (s) => s.x, (s) => (s.off > 0 ? null : s.y - cam - 104));
        // régua de altura
        g.fillStyle = 'rgba(20,20,60,.45)'; g.beginPath(); g.roundRect(56, 190, 20, 830, 10); g.fill(); art.prop(g, 'estrela', 66, 176, 56);
        for (const s of list) { const k = clamp((BASE - s.y) / (BASE - TOP), 0, 1); g.fillStyle = s.p.color; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(66, 1010 - k * 800, 17, 0, 7); g.fill(); g.stroke(); }
      },
    };
  },
};
