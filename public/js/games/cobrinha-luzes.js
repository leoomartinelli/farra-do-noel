// Cobrinha: cada um puxa um pisca-pisca. Bater no fio de outro derruba parte das suas luzes.
import { clamp, damp, sweep, steer } from '../core/kit.js';

const X0 = 60; const X1 = 1860; const Y0 = 190; const Y1 = 1040; const STEP = 12; const PER = 3; const MAX = 99; const CAP = MAX * PER + 8; const TINT = ['#ff6b7a', '#ffe066', '#7be495', '#7cc9ff', '#e2a1ff'];

export default {
  id: 'cobrinha-luzes', name: 'Cobrinha de Luzes', emoji: '💡',
  desc: 'Junte lâmpadas para crescer. Não bata no fio dos outros!', howto: 'Joystick vira, A acelera (gasta luzes)',
  category: 'arena', win: 'score', duration: 50, minPlayers: 1,
  controls: { kind: 'stick', a: 'Turbo' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const all = ctx.players.map((p, i) => { const a = (i / n) * Math.PI * 2 + 0.4; const x = 960 + Math.cos(a) * 560; const y = 600 + Math.sin(a) * 280; const s = { p, x, y, a: a + Math.PI / 2, len: 5, px: new Float32Array(CAP), py: new Float32Array(CAP), head: 0, acc: 0, safe: 2.5, drain: 0, turbo: false, sq: 0, think: 0, tx: 960, ty: 600, slow: 0, wob: ctx.rand(6), avoid: 0, side: 1, moved: false }; for (let k = 0; k < CAP; k++) { s.px[k] = x - Math.cos(s.a) * k * 0.01; s.py[k] = y - Math.sin(s.a) * k * 0.01; } ctx.setScore(p, 5); return s; });
    const lamps = []; let final = false; let lead = null;
    const add = (x, y, v = 1, vx = 0, vy = 0) => { if (lamps.length < 90) lamps.push({ x: clamp(x, X0 + 40, X1 - 40), y: clamp(y, Y0 + 40, Y1 - 40), vx, vy, v, c: ctx.pick(TINT), t: 0, dead: false }); };
    const want = 9 + n * 4; for (let i = 0; i < want; i++) add(ctx.rand(X0, X1), ctx.rand(Y0, Y1));
    const at = (s, k) => (s.head - k * PER + CAP * 4) % CAP; // posição da lâmpada k no histórico circular
    const glow = {}; const mk = (c) => glow[c] || (glow[c] = art.layer(96, 96, (g) => { const l = g.createRadialGradient(48, 48, 4, 48, 48, 47); l.addColorStop(0, c); l.addColorStop(0.35, c + '88'); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(0, 0, 96, 96); g.fillStyle = c; g.beginPath(); g.arc(48, 48, 18, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(43, 42, 7, 0, 7); g.fill(); }));
    for (const c of TINT) mk(c); mk('#ffffff'); mk('#ffc21f'); for (const s of all) mk(s.p.color);
    const yard = art.layer(1920, 1080, (g) => {
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(X0 - 30, Y0 - 24, X1 - X0 + 60, Y1 - Y0 + 50, 56); g.fill(); const l = g.createLinearGradient(0, Y0, 0, Y1); l.addColorStop(0, '#20386f'); l.addColorStop(1, '#2d2458'); g.fillStyle = l; g.beginPath(); g.roundRect(X0 - 14, Y0 - 10, X1 - X0 + 28, Y1 - Y0 + 22, 44); g.fill();
      g.fillStyle = 'rgba(190,215,255,.13)'; for (let i = 0; i < 110; i++) { g.beginPath(); g.arc(ctx.rand(X0, X1), ctx.rand(Y0, Y1), ctx.rand(3, 9), 0, 7); g.fill(); }
    });
    function crash(s, o) {
      const lost = Math.max(2, Math.ceil(s.len * (o ? 0.4 : 0.25))); const real = Math.min(lost, s.len - 3); for (let i = 0; i < Math.min(real, 14); i++) { const k = at(s, s.len - 1 - i); add(s.px[k], s.py[k], 1, ctx.rand(-120, 120), ctx.rand(-120, 120)); }
      s.len = Math.max(3, s.len - real); s.safe = 2; s.slow = 0.7; s.a += Math.PI; s.sq = 1; sfx('bate'); ctx.vibrate(s.p, 250); fx.shake(7, 0.2); fx.burst(s.x, s.y, { type: 'faisca', colors: TINT, count: 24 }); if (real > 0) fx.float(`-${real}`, s.x, s.y - 60, '#ff7b85'); if (o) fx.float('Boa!', o.x, o.y - 70, o.p.color); ctx.setScore(s.p, s.len);
    }
    return {
      update(dt) {
        if (!final && ctx.timeLeft < 11) { final = true; ctx.say('Luzes douradas valem 3!'); sfx('sino'); for (let i = 0; i < 6 + n * 2; i++) add(ctx.rand(X0, X1), ctx.rand(Y0, Y1), 3); }
        if (lamps.length < want) add(ctx.rand(X0, X1), ctx.rand(Y0, Y1), final && ctx.rand() < 0.4 ? 3 : 1);
        for (const l of lamps) { l.t += dt; if (l.vx || l.vy) { l.vx = damp(l.vx, 0, 4, dt); l.vy = damp(l.vy, 0, 4, dt); l.x = clamp(l.x + l.vx * dt, X0 + 30, X1 - 30); l.y = clamp(l.y + l.vy * dt, Y0 + 30, Y1 - 30); } }
        for (const s of all) {
          const inp = s.p.input; s.safe -= dt; s.slow -= dt; s.sq = damp(s.sq, 0, 7, dt);
          const m = Math.hypot(inp.x, inp.y); if (m > 0.25) { s.moved = true; const d = Math.atan2(Math.sin(Math.atan2(inp.y, inp.x) - s.a), Math.cos(Math.atan2(inp.y, inp.x) - s.a)); s.a += clamp(d, -6.2 * dt, 6.2 * dt); }
          s.turbo = inp.a && s.len > 4; if (s.turbo) { s.drain += dt; if (s.drain > 0.45) { s.drain = 0; s.len--; const k = at(s, s.len); add(s.px[k], s.py[k]); ctx.setScore(s.p, s.len); } }
          const v = !s.moved ? 0 : s.slow > 0 ? 170 : s.turbo ? 560 : 345; s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt; // só anda depois do primeiro toque
          if (s.x < X0 + 30 || s.x > X1 - 30) { s.x = clamp(s.x, X0 + 30, X1 - 30); s.a = Math.atan2(Math.sin(s.a), -Math.cos(s.a)); } if (s.y < Y0 + 34 || s.y > Y1 - 24) { s.y = clamp(s.y, Y0 + 34, Y1 - 24); s.a = -s.a; }
          s.acc += v * dt; while (s.acc >= STEP) { s.acc -= STEP; s.head = (s.head + 1) % CAP; s.px[s.head] = s.x; s.py[s.head] = s.y; }
          for (const l of lamps) if (s.moved && !l.dead && l.t > 0.3 && (l.x - s.x) ** 2 + (l.y - s.y) ** 2 < 58 * 58) { l.dead = true; s.len = Math.min(MAX, s.len + l.v); s.sq = 0.6; ctx.setScore(s.p, s.len); sfx(l.v > 1 ? 'certo' : 'pega'); fx.burst(l.x, l.y, { color: l.v > 1 ? '#ffc21f' : l.c, count: 6, type: 'faisca' }); }
        }
        sweep(lamps, (l) => l.dead);
        for (const s of all) {
          if (s.safe > 0 || !s.moved) continue;
          for (const o of all) { if (o === s || !o.moved) continue; let hit = false; for (let k = 1; k < o.len; k++) { const i = at(o, k); if ((o.px[i] - s.x) ** 2 + (o.py[i] - s.y) ** 2 < 36 * 36) { hit = true; break; } } if (!hit && s.p.slot < o.p.slot && o.safe <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < 62) { crash(o, null); hit = true; crash(s, null); break; } if (hit) { crash(s, o); break; } }
        }
        lead = null; let tie = false; for (const s of all) { if (!lead || s.len > lead.len) { lead = s; tie = false; } else if (s.len === lead.len) tie = true; } if (tie) lead = null;
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; s.avoid -= dt;
        if (s.think <= 0) {
          s.think = ctx.rand(0.15, 0.4); let best = 1e9; for (const l of lamps) { const d = Math.hypot(l.x - s.x, l.y - s.y) / (l.v > 1 ? 2.2 : 1); const da = Math.abs(Math.atan2(Math.sin(Math.atan2(l.y - s.y, l.x - s.x) - s.a), Math.cos(Math.atan2(l.y - s.y, l.x - s.x) - s.a))); const v = d + da * 90 + ctx.rand(70); if (v < best) { best = v; s.tx = l.x; s.ty = l.y; } }
          if (ctx.rand() < 0.8) { const ax = s.x + Math.cos(s.a) * 120; const ay = s.y + Math.sin(s.a) * 120; for (const o of all) if (o !== s) for (let k = 0; k < o.len; k += 2) { const i = at(o, k); if (Math.hypot(o.px[i] - ax, o.py[i] - ay) < 85) { s.avoid = 0.35; s.side = Math.sin(Math.atan2(o.py[i] - s.y, o.px[i] - s.x) - s.a) > 0 ? -1 : 1; } } }
          s.goTurbo = s.len > 14 && ctx.rand() < 0.05;
        }
        if (s.avoid > 0) { inp.x = Math.cos(s.a + s.side * 1.4); inp.y = Math.sin(s.a + s.side * 1.4); } else steer(inp, s, s.tx, s.ty, 1); inp.a = !!s.goTurbo;
      },
      draw(g) {
        art.background(g, 'noite', ctx.time); g.drawImage(yard, 0, 0);
        for (const l of lamps) { const k = Math.min(1, l.t * 4) * (l.v > 1 ? 1.75 : 1.05) * (1 + Math.sin(ctx.time * 3 + l.x) * 0.06); g.drawImage(glow[l.v > 1 ? '#ffc21f' : l.c], l.x - 42 * k, l.y - 42 * k, 84 * k, 84 * k); if (l.v > 1) art.text(g, '3', l.x, l.y + 1, 32, { color: '#7a4300', stroke: null }); }
        g.lineJoin = g.lineCap = 'round';
        for (const s of all) {
          g.globalAlpha = s.safe > 0 && s.moved && ctx.time > 2.5 ? 0.6 : 1; const last = (s.len - 1) * PER;
          for (const [w, c] of [[17, 'rgba(255,255,255,.5)'], [10, s.p.color]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(s.x, s.y); for (let k = 0; k <= last; k += 2) { const i = (s.head - k + CAP * 4) % CAP; g.lineTo(s.px[i], s.py[i]); } g.stroke(); }
          const im = glow[s.p.color]; for (let k = s.len - 1; k >= 1; k--) { const i = at(s, k); const z = 78 + Math.sin(ctx.time * 5 - k * 0.7) * 10; g.drawImage(k % 4 === 0 ? glow['#ffffff'] : im, s.px[i] - z / 2, s.py[i] - z / 2, z, z); } g.globalAlpha = 1;
        }
        for (const s of all) art.player(g, s.p, s.x, s.y + 40, { size: 100, face: Math.cos(s.a) < 0 ? -1 : 1, anim: s.slow > 0 ? 'hit' : s.moved ? 'run' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.25, sy: 1 - s.sq * 0.2, alpha: s.safe > 0 && s.moved && ctx.time > 2.5 ? 0.7 : 1 });
        for (const s of all) { art.nameTag(g, s.p, s.x, s.y - 58); art.text(g, s.len, s.x + 58, s.y + 4, 38, { color: '#fff', stroke: '#1b1440' }); if (s === lead) art.prop(g, 'coroa', s.x, s.y - 112, 50); }
      },
    };
  },
};
