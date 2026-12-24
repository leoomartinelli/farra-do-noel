// Avalanche de Presentes: muralhas de presentes descem a ladeira. Passe pelos vãos ou será levado até o fim.
import { topdown, separate, clamp, sweep } from '../core/kit.js';

const COLS = 14; const S = 120; const X0 = 120; const TOP = 150; const EDGE = 1015; const R = 36; const LASTX = X0 + COLS * S;
const PAL = [['#ff5a6e', '#ffe27a'], ['#3fa7ff', '#ffffff'], ['#4cc97b', '#ff6b7d'], ['#b77bff', '#ffe27a'], ['#ffb03a', '#e8453c']];

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'avalanche-de-presentes',
  name: 'Avalanche de Presentes',
  emoji: '🎁',
  desc: 'Corra para os vãos! Os presentes empurram ladeira abaixo.',
  howto: 'Joystick para correr',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 45,
  minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const rows = []; let wait = 0.3; let count = 0; let last = 6.5;
    const all = ctx.players.map((p, i) => ({ p, x: 960 + (i - (n - 1) / 2) * 190, y: 720, vx: 0, vy: 0, face: 1, fall: 0, doom: 0, hit: 0, row: null, goal: 960, react: 0, err: 0, ty: 560 }));
    const live = all.slice(); const order = all.slice();
    const slope = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, TOP, 0, EDGE); l.addColorStop(0, '#d5e9fb'); l.addColorStop(1, '#ffffff'); g.fillStyle = l;
      g.beginPath(); g.moveTo(X0 - 10, TOP - 30); g.lineTo(LASTX + 10, TOP - 30); g.lineTo(LASTX + 24, EDGE); for (let x = LASTX + 24; x > X0 - 24; x -= 62) g.quadraticCurveTo(x - 31, EDGE + 34, x - 62, EDGE); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(130,170,220,.3)'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = X0 + 40 + (i * 311) % (COLS * S - 80); const y = TOP + 20 + (i * 173) % 790; g.beginPath(); g.moveTo(x - 24, y); g.quadraticCurveTo(x, y + 15, x + 24, y); g.stroke(); }
      g.strokeStyle = 'rgba(255,110,90,.7)'; g.lineWidth = 9; g.setLineDash([34, 26]); g.beginPath(); g.moveTo(X0, EDGE - 14); g.lineTo(LASTX, EDGE - 14); g.stroke();
    });
    const box = PAL.map(([a, b]) => inked(art, S, S, (g) => {
      g.fillStyle = 'rgba(30,30,80,.35)'; g.beginPath(); g.roundRect(3, 3, S - 6, S - 6, 18); g.fill(); g.fillStyle = a; g.beginPath(); g.roundRect(3, 3, S - 6, S - 18, 18); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(9, 9, S - 18, 22, 11); g.fill(); g.fillStyle = b; g.fillRect(S / 2 - 11, 3, 22, S - 18); g.fillRect(3, 44, S - 6, 22);
      g.strokeStyle = b; g.lineWidth = 10; g.beginPath(); g.ellipse(S / 2 - 17, 36, 17, 11, 0.5, 0, 7); g.ellipse(S / 2 + 17, 36, 17, 11, -0.5, 0, 7); g.stroke(); g.fillStyle = b; g.beginPath(); g.arc(S / 2, 44, 11, 0, 7); g.fill();
    }, 3));
    /** vãos em x (px, centro) + largura; o vão pode balançar de lado */
    function spawn() {
      count++; const t = ctx.time; const w = count === 1 ? 5 : t < 12 ? 3 : 2; const twin = t < 9 || (t < 26 && Math.random() < 0.5); const gaps = [];
      const jump = 3 + Math.min(3, t / 9); let c = clamp(Math.round(last + (Math.random() < 0.5 ? -1 : 1) * ctx.rand(2, jump)), 0, COLS - w);
      if (Math.abs(c - last) < 2) c = c > COLS / 2 ? c - 4 : c + 4; last = c; gaps.push({ c, w }); if (twin) gaps.push({ c: (c + 7) % (COLS - w + 1), w });
      const sway = t > 14 && Math.random() < 0.4 ? ctx.rand(60, 110) : 0; const cols = [];
      for (let i = -1; i <= COLS; i++) cols.push(gaps.some((o) => i >= o.c && i < o.c + o.w) ? -1 : ctx.randInt(0, 4));
      rows.push({ y: TOP - S, warn: Math.max(0.65, 1.15 - t * 0.012), v: 290 + t * 11.5, cols, gaps, sway, ph: ctx.rand(6), dx: 0, t: 0, bump: 0 });
      wait = Math.max(1.05, 2.5 - t * 0.042);
    }
    const inGap = (r, x) => r.gaps.some((o) => x > X0 + o.c * S + r.dx + R - 8 && x < X0 + (o.c + o.w) * S + r.dx - R + 8);
    return {
      update(dt) {
        wait -= dt; if (wait <= 0) spawn();
        for (const r of rows) { r.t += dt; if (r.sway) r.dx = Math.sin(r.t * 1.9 + r.ph) * r.sway; if (r.warn > 0) { r.warn -= dt; if (r.warn <= 0) sfx('tambor'); } else r.y += r.v * dt; }
        sweep(rows, (r) => r.y > 1130); live.length = 0;
        for (const s of all) { s.hit -= dt; if (ctx.isOut(s.p) || s.doom > 0) { s.fall += dt; s.y += 260 * dt; if (s.doom > 0 && (s.doom -= dt) <= 0) ctx.eliminate(s.p); continue; } topdown(s, s.p.input, dt, { speed: 530 }); live.push(s); }
        separate(live, R, 0.6, (a, b, f) => { if (f > 300) sfx('bate'); });
        for (const s of live) {
          s.x = clamp(s.x, X0 + 30, LASTX - 30); s.y = Math.max(s.y, TOP + 100);
          for (const r of rows) {
            if (r.warn > 0 || s.y < r.y - R || s.y > r.y + S + R) continue;
            if (s.y > r.y + S * 0.35 && !inGap(r, s.x)) { // a muralha empurra; dá para deslizar até o vão
              for (const o of r.gaps) { const l = X0 + o.c * S + r.dx; const e = l + o.w * S; if (s.y < r.y + S - 8 && s.x > l - 20 && s.x < e + 20) { s.x = clamp(s.x, l + R - 7, e - R + 7); s.in = 1; } }
              if (s.in) { s.in = 0; continue; }
              s.y = r.y + S + R; if (s.vy < r.v) s.vy = r.v; if (s.hit <= 0) { sfx('bate'); fx.burst(s.x, s.y - R, { type: 'neve', count: 8 }); ctx.vibrate(s.p, 60); } s.hit = 0.15;
            } else if (s.y <= r.y + S * 0.35 && !inGap(r, s.x)) s.y = r.y - R; // já passou: fica atrás dela
          }
          if (s.y > EDGE) { // caindo juntos, dura mais quem estava mais perto do vão: sempre há um campeão
            let d = 900; for (const r of rows) if (r.warn <= 0 && r.y + S > EDGE - 160) for (const o of r.gaps) d = Math.min(d, Math.abs(X0 + (o.c + o.w / 2) * S + r.dx - s.x)); s.doom = 0.05 + 0.75 * (1 - d / 900); sfx('cai'); fx.burst(s.x, EDGE, { type: 'neve', count: 26 }); fx.shake(6, 0.2); }
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); let r = null; for (const q of rows) if (q.y + S * 0.4 < s.y) { if (!r || q.y > r.y) r = q; }
        if (r !== s.row) { s.row = r; s.react = ctx.rand(0.12, 0.6) + (Math.random() < 0.13 ? 0.7 : 0); s.err = ctx.rand(-60, 60); s.ty = ctx.rand(380, 760); s.gap = null; if (!r) s.goal = s.x; }
        s.react -= dt; if (r && s.react < 0) { if (!s.gap) { let b = 1e9; for (const o of r.gaps) { const d = Math.abs(X0 + (o.c + o.w / 2) * S - s.x) + ctx.rand(260); if (d < b) { b = d; s.gap = o; } } } s.goal = X0 + (s.gap.c + s.gap.w / 2) * S + r.dx; }
        const dx = s.goal + s.err - s.x; const dy = s.ty - s.y; inp.x = Math.abs(dx) < 16 ? 0 : clamp(dx / 70, -1, 1); inp.y = Math.abs(dy) < 30 || Math.abs(dx) > 200 ? 0 : clamp(dy / 150, -1, 1) * 0.7;
      },
      draw(g) {
        art.background(g, 'montanha', ctx.time); g.drawImage(slope, 0, 0);
        for (const r of rows) if (r.warn > 0 || r.y < TOP) { // aviso: setas verdes mostram o vão
          for (const o of r.gaps) {
            const x = X0 + (o.c + o.w / 2) * S + r.dx; const w = o.w * S; const b = Math.sin(r.t * 14) * 8;
            g.fillStyle = 'rgba(60,200,120,.22)'; g.beginPath(); g.roundRect(x - w / 2 + 6, TOP - 10, w - 12, 170, 26); g.fill();
            g.fillStyle = '#25a866'; g.beginPath(); g.moveTo(x - 44, TOP + 50 + b); g.lineTo(x + 44, TOP + 50 + b); g.lineTo(x, TOP + 110 + b); g.fill();
          }
        }
        let k = 0; order.sort((a, b) => a.y - b.y);
        const row = (r) => { // sombra comprida + caixas balançando
          g.fillStyle = 'rgba(40,60,120,.16)'; for (let i = 0; i < r.cols.length; i++) if (r.cols[i] >= 0) g.fillRect(X0 + (i - 1) * S + r.dx, r.y + S - 6, S, 26);
          for (let i = 0; i < r.cols.length; i++) if (r.cols[i] >= 0) g.drawImage(box[r.cols[i]], X0 + (i - 1) * S + r.dx, r.y - Math.abs(Math.sin(r.t * 9 + i * 1.7)) * 9);
        };
        const who = (s) => {
          const f = Math.max(0, 1 - s.fall * 1.5); if (f <= 0) return;
          art.player(g, s.p, s.x, s.y + 22, { size: 112 * f, face: s.face, anim: s.fall ? 'fall' : s.hit > 0 ? 'hit' : s.moving ? 'run' : 'idle', t: ctx.time, angle: s.fall * 7, shadow: !s.fall });
        };
        const vis = rows; let j = vis.length - 1; // a mais antiga está mais embaixo
        g.save(); g.beginPath(); g.rect(X0 - 14, TOP - 40, COLS * S + 28, 1200); g.clip();
        for (; j >= 0; j--) { if (vis[j].warn > 0) continue; while (k < order.length && order[k].y < vis[j].y + S * 0.6) who(order[k++]); row(vis[j]); }
        g.restore(); while (k < order.length) who(order[k++]);
        for (const s of order) if (!s.fall) art.nameTag(g, s.p, s.x, Math.max(168, s.y - 94));
      },
    };
  },
};
