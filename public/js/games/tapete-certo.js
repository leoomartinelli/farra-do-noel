// Corre pro Tapete Certo: a placa do meio mostra um símbolo; os outros tapetes somem.
import { topdown, separate, keepIn, steer } from '../core/kit.js';

const COLS = 5; const ROWS = 3; const TW = 300; const TH = 268; const X0 = 210; const Y0 = 215; const MID = 7; const SPEED = 560;
const SYM = [['estrela', '#7b4fd0'], ['pinheiro', '#ffd98a'], ['sino', '#d8474f'], ['bengala', '#3aa6a0'], ['floco', '#2f6fc4'], ['coracao', '#fff0dc'], ['peixe', '#ff9f5a'], ['presente', '#8ed08a']];
const LIMIT = [3.9, 3.2, 2.7, 2.3, 2, 1.75, 1.55, 1.4, 1.3, 1.2, 1.1, 1]; const RIGHT = [4, 3, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1];
const cx = (i) => X0 + (i % COLS + 0.5) * TW; const cy = (i) => Y0 + (Math.floor(i / COLS) + 0.5) * TH;

export default {
  id: 'tapete-certo',
  name: 'Corre pro Tapete Certo',
  emoji: '🧦',
  desc: 'Fique no tapete com o símbolo da placa. Os outros somem!',
  howto: 'Joystick para correr',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 50,
  minPlayers: 1,
  controls: { kind: 'stick' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const all = ctx.players.map((p, i) => { const a = (i / n) * 6.283 + 0.3; return { p, x: 960 + Math.cos(a) * 430, y: 620 + Math.sin(a) * 260, vx: 0, vy: 0, face: 1, fall: 0, doom: 0, react: 0, goal: -1, ox: 0, oy: 0, r: -1 }; });
    const live = all.slice(); const order = all.slice(); const tiles = Array.from({ length: COLS * ROWS }, () => ({ s: 0, k: 1 })); // k: 1 = inteiro, 0 = sumiu
    let round = 0; let mode = 'ver'; let t = 1.1; let target = 0; let memo = false; let limit = 4; let lastSec = 9;
    const rugs = SYM.map(([name, c], i) => art.layer(TW, TH, (g) => {
      g.fillStyle = 'rgba(20,20,60,.3)'; g.beginPath(); g.roundRect(10, 16, TW - 20, TH - 20, 26); g.fill();
      g.fillStyle = '#fff'; for (let y = 24; y < TH - 26; y += 20) { g.fillRect(2, y, 14, 9); g.fillRect(TW - 16, y, 14, 9); }
      g.fillStyle = c; g.beginPath(); g.roundRect(10, 8, TW - 20, TH - 20, 24); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.setLineDash(i % 2 ? [22, 12] : []); g.beginPath(); g.roundRect(24, 22, TW - 48, TH - 48, 16); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(TW / 2, TH / 2 - 4, 92, 0, 7); g.fill();
    }));
    const back = art.layer(TW, TH, (g) => { g.fillStyle = 'rgba(20,20,60,.3)'; g.beginPath(); g.roundRect(10, 16, TW - 20, TH - 20, 26); g.fill(); g.fillStyle = '#8b90b8'; g.beginPath(); g.roundRect(10, 8, TW - 20, TH - 20, 24); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 7; g.beginPath(); g.roundRect(24, 22, TW - 48, TH - 48, 16); g.stroke(); });
    const pit = art.layer(1920, 1080, (g) => { const l = g.createLinearGradient(0, 130, 0, 1040); l.addColorStop(0, '#27346e'); l.addColorStop(1, '#4b6fb5'); g.fillStyle = l; g.beginPath(); g.roundRect(X0 - 26, Y0 - 22, COLS * TW + 52, ROWS * TH + 40, 46); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(X0 + (i * 377) % (COLS * TW), Y0 + 40 + (i * 223) % 780, 70, 26, 0, 0, 7); g.fill(); } });
    const cell = (s) => Math.min(COLS - 1, Math.max(0, Math.floor((s.x - X0) / TW))) + COLS * Math.min(ROWS - 1, Math.max(0, Math.floor((s.y - Y0) / TH)));
    function deal() { // embaralha símbolos; garante que todo mundo consegue chegar a tempo
      limit = LIMIT[Math.min(round, 11)]; const want = RIGHT[Math.min(round, 11)]; const syms = ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 7]); target = syms[0]; let best = null; let bestD = 1e9;
      for (let k = 0; k < 14; k++) {
        const pos = ctx.shuffle([0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14]).slice(0, want); let far = 0;
        for (const s of all) if (ctx.active(s.p)) { let d = 1e9; for (const i of pos) d = Math.min(d, Math.max(0, Math.hypot(cx(i) - s.x, cy(i) - s.y) - 120)); far = Math.max(far, d); }
        if (far < bestD) { bestD = far; best = pos; } if (far < (limit - 0.5) * SPEED) break;
      }
      limit = Math.max(limit, bestD / SPEED + (round > 7 ? 0.36 : 0.5)); const kinds = 3 + Math.min(3, round);
      tiles.forEach((q, i) => { q.s = best.includes(i) ? target : syms[1 + ctx.randInt(0, kinds)]; });
      memo = round >= 3 && round % 3 === 0;
    }
    deal();
    return {
      update(dt) {
        t -= dt; live.length = 0;
        if (mode === 'ver' && t <= 0) { mode = 'corre'; t = limit; lastSec = 9; sfx('sino'); }
        else if (mode === 'corre') { const c = Math.ceil(t * 2); if (t < 1.6 && c !== lastSec) { lastSec = c; sfx('tick'); } if (t <= 0) { mode = 'some'; t = 1.1; sfx('whoosh'); fx.shake(7, 0.25); } } else if (mode === 'some' && t <= 0) { mode = 'ver'; round++; deal(); t = memo ? 2.4 : 0.55; if (memo) ctx.say('MEMORIZE!'); sfx('clique'); }
        tiles.forEach((q, i) => { const down = mode === 'some' && (i === MID || q.s !== target); q.k = Math.max(0, Math.min(1, q.k + (down ? -dt * 5 : dt * 5))); });
        for (const s of all) { if (ctx.isOut(s.p) || s.doom > 0) { s.fall += dt; if (s.doom > 0 && (s.doom -= dt) <= 0) ctx.eliminate(s.p); continue; } topdown(s, s.p.input, dt, { speed: SPEED }); live.push(s); }
        separate(live, 43, 0.8, (a, b, f) => { if (f > 300) { sfx('bate'); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { type: 'estrela', count: 4 }); } });
        for (const s of live) {
          keepIn(s, X0 + 25, Y0 + 42, X0 + COLS * TW - 25, Y0 + ROWS * TH - 25);
          if (mode === 'some') {
            if (tiles[cell(s)].k <= 0) { // beiradinha perdoa
              let near = -1; for (let i = 0; i < 15; i++) if (i !== MID && tiles[i].s === target && Math.abs(s.x - cx(i)) < TW / 2 + 24 && Math.abs(s.y - cy(i)) < TH / 2 + 24) near = i;
              if (near >= 0) { s.x = Math.max(cx(near) - TW / 2 + 8, Math.min(cx(near) + TW / 2 - 8, s.x)); s.y = Math.max(cy(near) - TH / 2 + 8, Math.min(cy(near) + TH / 2 - 8, s.y)); } else { let d = 1200; for (let i = 0; i < 15; i++) if (i !== MID && tiles[i].s === target) d = Math.min(d, Math.hypot(s.x - cx(i), s.y - cy(i))); s.doom = 0.05 + 0.7 * (1 - d / 1200); sfx('cai'); // quem chegou mais perto cai por último
                 fx.burst(s.x, s.y, { type: 'fumaca', color: '#cfe0ff', count: 16 }); }
            } else if (t > 1.0 && !s.ok) { s.ok = true; ctx.addScore(s.p, 1); fx.burst(s.x, s.y - 60, { type: 'estrela', color: '#ffe27a', count: 5 }); }
          } else s.ok = false;
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p);
        if (mode === 'corre') {
          if (s.r !== round) { s.r = round; s.react = ctx.rand(0.25, 0.75) + (Math.random() < 0.12 ? 0.6 : 0); s.goal = -1; s.ox = ctx.rand(-80, 80); s.oy = ctx.rand(-75, 75); }
          s.react -= dt; if (s.react > 0) { inp.x = inp.y = 0; return; }
          if (s.goal < 0) { let b = 1e9; const wrong = Math.random() < (memo ? 0.16 : 0.05); tiles.forEach((q, i) => { if (i === MID || (!wrong && q.s !== target)) return; const d = Math.hypot(cx(i) - s.x, cy(i) - s.y) + ctx.rand(120); if (d < b) { b = d; s.goal = i; } }); }
          steer(inp, s, cx(s.goal) + s.ox, cy(s.goal) + s.oy, 20);
        } else if (mode === 'ver') { steer(inp, s, 960 + s.ox * 5, 617 + s.oy * 3, 60); inp.x *= 0.5; inp.y *= 0.5; } else { inp.x = inp.y = 0; }
      },
      draw(g) {
        art.background(g, 'sala', ctx.time); g.drawImage(pit, 0, 0);
        const hide = memo && mode === 'corre';
        for (let i = 0; i < 15; i++) {
          const q = tiles[i]; if (q.k <= 0.02 || i === MID) continue; const x = cx(i); const y = cy(i); const w = TW * q.k; const h = TH * q.k;
          g.drawImage(hide ? back : rugs[q.s], x - w / 2, y - h / 2, w, h); if (hide) art.text(g, '?', x, y, 110, { color: '#e6e8ff' }); else art.prop(g, SYM[q.s][0], x, y - 4, 140 * q.k);
        }
        // placa do meio
        const q = tiles[MID]; const px = 960; const py = cy(MID); const pop = mode === 'corre' ? 1 + Math.max(0, 0.25 - (limit - t)) * 0.8 : 1;
        if (q.k > 0.02) g.drawImage(back, px - TW * q.k / 2, py - TH * q.k / 2, TW * q.k, TH * q.k);
        order.sort((a, b) => a.y - b.y);
        const who = (s) => { const f = Math.max(0, 1 - s.fall * 1.8); if (f <= 0) return; art.player(g, s.p, s.x, s.y + 22, { size: 112 * f, face: s.face, anim: s.fall ? 'fall' : mode === 'some' && s.ok ? 'win' : s.moving ? 'run' : 'idle', t: ctx.time, angle: s.fall * 8, shadow: !s.fall }); };
        for (const s of order) who(s);
        for (const s of order) if (!s.fall) art.nameTag(g, s.p, s.x, Math.max(168, s.y - 94));
        if (mode !== 'ver') { // por cima de todos: precisa ser lida de longe
          const r = 104 * pop; const a = mode === 'corre' ? Math.max(0, t / limit) : 0; g.globalAlpha = 0.95; g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py - 4, r, 0, 7); g.fill(); g.globalAlpha = 1;
          g.lineWidth = 16; g.strokeStyle = '#d7dbf0'; g.beginPath(); g.arc(px, py - 4, r, 0, 7); g.stroke(); g.strokeStyle = a > 0.4 ? '#36b37e' : '#f0503f'; g.lineCap = 'round'; g.beginPath(); g.arc(px, py - 4, r, -Math.PI / 2, -Math.PI / 2 + a * 6.283); g.stroke();
          art.prop(g, SYM[target][0], px, py - 4, 145 * pop);
        }
      },
    };
  },
};
