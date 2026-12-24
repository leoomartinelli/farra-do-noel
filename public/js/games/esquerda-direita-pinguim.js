// Suba o iceberg pisando nas pedras: ◀ ▶ na ordem certa. Pé errado escorrega.
import { clamp, damp } from '../core/kit.js';

const GAP = 92; const STEPS = 84;

export default {
  id: 'esquerda-direita-pinguim', name: 'Esquerda, Direita, Pinguim', emoji: '🐧',
  desc: 'Pise no lado certo e suba o iceberg!', howto: 'Toque ◀ ou ▶ seguindo as pedras',
  category: 'corrida', win: 'race', duration: 45, minPlayers: 1,
  controls: { kind: 'lr' },
  create(ctx) {
    const { art, fx, sfx, H } = ctx; const n = ctx.players.length;
    const LW = Math.min(300, 1840 / n); const X0 = 960 - (LW * n) / 2; const OFF = LW * 0.2;
    // caminho: alterna, e de vez em quando repete o mesmo pé (pedra dourada)
    const path = [ctx.pick([-1, 1])]; let since = 0; for (let i = 1; i < STEPS; i++) { since++; const dbl = i > 14 && since > 4 && Math.random() < 0.14 + i * 0.0022; path.push(dbl ? path[i - 1] : -path[i - 1]); if (dbl) since = 0; }
    const isDouble = (i) => i > 0 && path[i] === path[i - 1];
    const list = ctx.players.map((p, i) => ({ p, i, k: 0, pos: 0, x: 0, hop: 1, slip: 0, prev: 0, combo: 0, cx: X0 + (i + 0.5) * LW, cam: 0, bt: ctx.rand(0.2, 0.5), rate: ctx.rand(0.2, 0.25), rel: 0, hold: 0, err: ctx.rand(0.025, 0.055), sq: 0 }));
    const by = new Map(list.map((s) => [s.p, s])); let gcam = 0;
    const FOOT = 860; // y do degrau 0 com câmera 0
    const stone = [0, 1].map((v) => art.layer(130, 90, (g) => { g.fillStyle = v ? '#d98a12' : '#5aa6cf'; g.beginPath(); g.ellipse(65, 50, 56, 30, 0, 0, 7); g.fill(); g.fillStyle = v ? '#ffd84d' : '#e9f9ff'; g.beginPath(); g.ellipse(65, 42, 56, 28, 0, 0, 7); g.fill(); g.fillStyle = v ? '#fff0b0' : '#fff'; g.beginPath(); g.ellipse(50, 34, 26, 9, -0.2, 0, 7); g.fill(); }));
    const lane = art.layer(LW, H, (g) => { g.fillStyle = '#8fd0ec'; g.fillRect(0, 0, LW, H); g.fillStyle = '#a7def4'; g.fillRect(12, 0, LW - 24, H); g.fillStyle = '#fff'; for (const x of [0, LW]) for (let y = 0; y < H; y += 54) { g.beginPath(); g.arc(x, y + 27, 24, 0, 7); g.fill(); } });
    const place = (s, y) => FOOT - (y * GAP - s.cam);
    return {
      update(dt) {
        let lead = 0; for (const s of list) lead = Math.max(lead, s.pos);
        gcam = damp(gcam, Math.max(0, lead * GAP - 300), 7, dt);
        for (const s of list) {
          s.hop = Math.min(1, s.hop + dt * 7); s.sq = damp(s.sq, 0, 12, dt); s.slip -= dt;
          s.pos = damp(s.pos, s.k, 16, dt); s.x = damp(s.x, s.k ? (ctx.isDone(s.p) ? 0 : path[s.k - 1] * OFF) : 0, 16, dt);
          s.cam = damp(s.cam, Math.min(gcam, Math.max(0, s.pos * GAP + 60)), 9, dt);
          const x = s.p.input.x > 0.3 ? 1 : s.p.input.x < -0.3 ? -1 : 0; const press = x && x !== s.prev; s.prev = x;
          if (!press || s.slip > 0 || ctx.isDone(s.p)) continue;
          if (x === path[s.k]) {
            const gold = isDouble(s.k); s.k++; s.combo++; s.hop = 0; s.sq = 0.16; sfx(gold ? 'ponto' : 'passo'); fx.burst(s.cx + x * OFF, place(s, s.k), { type: 'neve', color: gold ? '#ffd84d' : '#fff', count: gold ? 8 : 3, speed: 160 });
            ctx.setProgress(s.p, s.k); if (s.combo % 20 === 0) fx.float('Que ritmo!', s.cx, place(s, s.k) - 130, s.p.color);
            if (s.k >= STEPS) { ctx.finish(s.p); fx.burst(s.cx, place(s, s.k) - 60, { type: 'confete', colors: art.COLORS, count: 44 }); }
          } else { s.slip = 0.6; s.combo = 0; s.k = Math.max(0, s.k - 1); ctx.setProgress(s.p, s.k); sfx('erro'); ctx.vibrate(s.p, 130); fx.burst(s.cx + x * OFF, place(s, s.pos) - 20, { type: 'neve', color: '#bfeaff', count: 12 }); }
        }
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.bt -= dt; s.hold -= dt; if (s.hold <= 0) inp.x = 0;
        if (s.bt > 0 || s.slip > 0 || s.k >= STEPS) return;
        const d = path[s.k]; inp.x = Math.random() < s.err + (isDouble(s.k) ? 0.13 : 0) ? -d : d; s.hold = 0.07; s.bt = s.rate * ctx.rand(0.8, 1.25) + (isDouble(s.k + 1) ? 0.1 : 0) + (Math.random() < 0.02 ? 0.4 : 0);
      },
      draw(g) {
        art.background(g, 'gelo', ctx.time);
        for (const s of list) {
          const x0 = s.cx - LW / 2; const sy = (s.cam % 54); g.drawImage(lane, x0, sy - 54); g.drawImage(lane, 0, 0, LW, 60, x0, H + sy - 54 - 1, LW, 60);
          const end = place(s, STEPS + 0.4); if (end > -200) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0 + 8, end - 330, LW - 16, 390, 40); g.fill(); art.prop(g, 'peixe', s.cx, end - 150, 100); g.fillStyle = '#e23e57'; for (let k = 0; k < 8; k++) if (k % 2) g.fillRect(x0 + 14 + k * (LW - 28) / 8, end + 32, (LW - 28) / 8, 16); }
          for (let i = Math.max(0, Math.floor(s.pos) - 3); i < STEPS; i++) {
            const y = place(s, i + 1); if (y < 60) break; if (y > H + 40) continue; const px = s.cx + path[i] * OFF; const next = i === s.k && s.slip <= 0; const w = 1.0 + (next ? 0.12 + Math.sin(ctx.time * 9) * 0.04 : 0); g.globalAlpha = i < s.k ? 0.4 : 1;
            g.drawImage(stone[isDouble(i) ? 1 : 0], px - 60 * w, y - 40 * w, 120 * w, 83 * w);
            if (i >= s.k) { const d = path[i]; g.fillStyle = next ? '#e23e57' : isDouble(i) ? '#a86200' : '#3d86b3'; g.beginPath(); g.moveTo(px + d * 24 * w, y); g.lineTo(px - d * 14 * w, y - 17 * w); g.lineTo(px - d * 14 * w, y + 17 * w); g.fill(); } g.globalAlpha = 1;
          }
        }
        for (const s of list) {
          const y = place(s, s.pos) - Math.sin(s.hop * Math.PI) * 26; const done = ctx.isDone(s.p); const last = s.k ? path[s.k - 1] : 0;
          art.player(g, s.p, s.cx + s.x, y + 4, { size: 104, face: last || 1, anim: done ? 'win' : s.slip > 0 ? 'hit' : s.hop < 1 ? 'jump' : 'idle', t: ctx.time + s.i, angle: s.slip > 0 ? Math.sin(s.slip * 22) * 0.35 : last * 0.1 * (1 - s.hop), sx: 1 - s.sq, sy: 1 + s.sq });
          // placa fixa: nome e quanto falta
          g.fillStyle = s.p.color; g.beginPath(); g.roundRect(s.cx - LW / 2 + 16, H - 74, LW - 32, 62, 24); g.fill(); art.text(g, s.p.name, s.cx, H - 52, 32); g.fillStyle = 'rgba(40,20,60,.35)'; g.beginPath(); g.roundRect(s.cx - LW * 0.36, H - 30, LW * 0.72, 10, 5); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(s.cx - LW * 0.36, H - 30, 10 + (LW * 0.72 - 10) * clamp(s.pos / STEPS, 0, 1), 10, 5); g.fill();
        }
      },
    };
  },
};
