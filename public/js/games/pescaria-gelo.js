// Segurar desce o anzol, soltar sobe. Quanto mais fundo, mais vale, mas a bota derruba tudo.
import { damp, sweep, clamp } from '../core/kit.js';

const TOP = 330; const BOT = 1040; // linha d'água e fundo
const FISH = [{ v: 1, w: 92, c: '#ff9f6b', d: '#e0703a', y: [430, 580], sp: [110, 180] }, { v: 2, w: 112, c: '#5cc8ff', d: '#2b8fd0', y: [570, 760], sp: [140, 220] }, { v: 4, w: 142, c: '#c98bff', d: '#8d4fd0', y: [780, 980], sp: [150, 240] }, { v: 7, w: 104, c: '#ffd23f', d: '#e09a12', y: [880, 1000], sp: [270, 340] }];

export default {
  id: 'pescaria-gelo', name: 'Pescaria no Gelo', emoji: '🎣',
  desc: 'Peixe fundo vale mais. Suba com ele e fuja da bota!', howto: 'Segure para descer, solte para subir',
  category: 'habilidade', win: 'score', duration: 45, minPlayers: 1,
  controls: { kind: 'button', a: 'Descer o anzol' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const gap = Math.min(330, 1580 / Math.max(1, n - 1));
    const all = ctx.players.map((p, i) => ({ p, x: 960 + (i - (n - 1) / 2) * gap, y: TOP + 24, vy: 0, bag: [], boot: 0, happy: 0, sad: 0, sq: 0, want: 700, think: ctx.rand(0.3, 1.2), greed: ctx.randInt(1, 3), wob: ctx.rand(6), dodge: 0 }));
    const fish = []; let next = 0; let gold = false; let bootT = 3;
    const sprite = (f) => art.layer(200, 130, (g) => {
      g.fillStyle = f.d; g.beginPath(); g.moveTo(46, 65); g.lineTo(6, 24); g.quadraticCurveTo(22, 65, 6, 106); g.closePath(); g.fill(); g.beginPath(); g.moveTo(80, 34); g.quadraticCurveTo(110, -4, 138, 34); g.fill();
      g.fillStyle = f.c; g.beginPath(); g.ellipse(112, 65, 78, 44, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(112, 84, 56, 20, 0, 0, 7); g.fill();
      g.strokeStyle = f.d; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(120, 65, 26, 2.3, 3.98); g.stroke(); g.beginPath(); g.arc(90, 65, 22, 2.3, 3.98); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(154, 54, 14, 0, 7); g.fill(); g.fillStyle = '#26203a'; g.beginPath(); g.arc(158, 54, 7, 0, 7); g.fill(); g.strokeStyle = '#26203a'; g.lineWidth = 4; g.beginPath(); g.arc(168, 74, 9, 1.2, 2.8); g.stroke();
    });
    const pics = FISH.map(sprite);
    const sea = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, TOP - 40, 0, 1080); l.addColorStop(0, '#58c5e8'); l.addColorStop(0.45, '#2b86c4'); l.addColorStop(1, '#1c3f80'); g.fillStyle = l; g.fillRect(0, TOP - 30, 1920, 800);
      g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(180 + i * 320, TOP); g.lineTo(290 + i * 320, TOP); g.lineTo(200 + i * 320, 1080); g.lineTo(-40 + i * 320, 1080); g.fill(); }
      g.fillStyle = '#e8d29a'; g.beginPath(); g.moveTo(0, 1080); g.lineTo(0, 1050); for (let x = 0; x <= 1920; x += 160) g.quadraticCurveTo(x + 80, 1025 + (x % 320 ? 18 : 0), x + 160, 1050); g.lineTo(1920, 1080); g.fill();
      g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = 60 + i * 120 + ctx.rand(-30, 30); g.strokeStyle = i % 2 ? '#2f9e72' : '#ff7f8f'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, 1060); g.quadraticCurveTo(x + 22, 1020, x, 985 + (i % 3) * 14); g.stroke(); }
      g.fillStyle = '#bfe6f7'; g.beginPath(); g.roundRect(-40, TOP - 62, 2000, 62, 24); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-40, TOP - 74, 2000, 42, 20); g.fill();
      for (const s of all) { g.fillStyle = '#2f8fc4'; g.beginPath(); g.ellipse(s.x + 34, TOP - 42, 46, 13, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(88,197,232,.9)'; g.fillRect(s.x + 2, TOP - 40, 64, 42); }
    });
    const bubbles = Array.from({ length: 22 }, () => ({ x: ctx.rand(1920), y: ctx.rand(TOP, 1080), s: ctx.rand(30, 80), r: ctx.rand(4, 11) }));
    const hx = (s) => s.x + 34;
    function spawn(kind) {
      const d = ctx.rand() < 0.5 ? 1 : -1; if (kind < 0) { fish.push({ k: -1, boot: true, x: d > 0 ? -90 : 2010, y: ctx.rand(520, 900), vx: d * ctx.rand(100, 160), w: 100, t: ctx.rand(6), dead: false }); return; }
      const f = FISH[kind]; fish.push({ k: kind, boot: false, x: d > 0 ? -100 : 2020, y: ctx.rand(f.y[0], f.y[1]), vx: d * ctx.rand(f.sp[0], f.sp[1]), w: f.w, t: ctx.rand(6), dead: false });
    }
    const pickKind = () => { const r = ctx.rand(); return gold && r < 0.3 ? 3 : r < 0.38 ? 0 : r < 0.7 ? 1 : r < 0.94 ? 2 : 3; };
    for (let i = 0; i < 9 + n; i++) { spawn(pickKind()); fish[fish.length - 1].x = ctx.rand(0, 1920); }
    return {
      update(dt) {
        if (!gold && ctx.timeLeft < 12) { gold = true; ctx.say('Cardume dourado!'); sfx('sino'); for (let i = 0; i < 4; i++) spawn(3); }
        next -= dt; if (next <= 0 && fish.length < 18 + n * 2) { next = ctx.rand(0.18, 0.4); spawn(pickKind()); }
        bootT -= dt; if (bootT <= 0) { bootT = Math.max(1.6, 4 - ctx.time * 0.05); spawn(-1); }
        for (const b of bubbles) { b.y -= b.s * dt; if (b.y < TOP + 10) { b.y = 1070; b.x = ctx.rand(1920); } }
        for (const f of fish) { f.t += dt; f.x += f.vx * dt; if (f.x < -150 || f.x > 2070) f.dead = true; }
        for (const s of all) {
          s.boot -= dt; s.happy -= dt; s.sad -= dt; s.sq = damp(s.sq, 0, 8, dt); const down = s.p.input.a && s.boot <= 0;
          const rest = TOP + 24; s.vy = damp(s.vy, down ? 430 : s.y > rest + 1 ? -(s.boot > 0 ? 560 : 440 - s.bag.length * 40) : 0, 9, dt); s.y += s.vy * dt; if (s.y > BOT - 25) { s.y = BOT - 25; s.vy = 0; }
          if (s.y <= rest) {
            s.y = rest; s.vy = Math.max(0, s.vy);
            if (s.bag.length) { let v = 0; for (const k of s.bag) v += FISH[k].v; if (s.bag.length === 3) v += 2; ctx.addScore(s.p, v, s.x + 90, TOP - 120); s.happy = 1; s.sq = 1; sfx(v >= 7 ? 'vence' : 'ponto'); fx.burst(hx(s), TOP - 40, { type: 'neve', color: '#aee9ff', count: 14 }); fx.burst(s.x, TOP - 120, { type: 'estrela', color: '#ffd84d', count: 6 + v }); ctx.vibrate(s.p, 80); s.bag.length = 0; }
            s.boot = Math.min(s.boot, 0);
          }
          if (s.boot > 0 || s.y < TOP + 60) continue;
          for (const f of fish) {
            if (f.dead || Math.abs(f.x - hx(s)) > f.w * 0.46 + 14 || Math.abs(f.y - s.y) > f.w * 0.26 + 20) continue;
            if (f.boot) { f.dead = true; s.boot = 5; s.sad = 1.4; const lost = s.bag.length; s.bag.length = 0; ctx.addScore(s.p, -1, hx(s), s.y - 40); if (lost) fx.float('Fugiu!', hx(s) + 60, s.y, '#fff'); sfx('erro'); fx.shake(5, 0.15); ctx.vibrate(s.p, 250); fx.burst(hx(s), s.y, { type: 'fumaca', color: '#cfe8f5', count: 12 }); break; }
            if (s.bag.length < 3) { f.dead = true; s.bag.push(f.k); sfx('pega'); fx.burst(hx(s), s.y, { color: '#c9f1ff', count: 9 }); ctx.vibrate(s.p, 40); }
          }
        }
        sweep(fish, (f) => f.dead);
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; const x = hx(s);
        if (s.think <= 0) { // de tempos em tempos escolhe uma profundidade promissora
          s.think = ctx.rand(0.3, 0.7); let best = 0; s.want = 0; for (const f of fish) { if (f.boot) continue; const eta = (x - f.x) / f.vx; const need = Math.abs(f.y - s.y) / 420; if (eta < need - 0.2 || eta > need + 1.4) continue; const v = FISH[f.k].v + ctx.rand(2.5) - eta; if (v > best) { best = v; s.want = f.y + ctx.rand(-32, 32); } }
          s.dodge = 0; for (const f of fish) if (f.boot && Math.abs(f.y - s.y) < 150 && Math.abs(f.x - x) < 190 && (x - f.x) * f.vx > 0 && ctx.rand() < 0.6) s.dodge = 1; if (s.bag.length >= s.greed) s.want = 0; if (s.y <= TOP + 30 && ctx.rand() < 0.3) s.greed = ctx.randInt(1, 3);
        }
        inp.a = !s.dodge && s.want > 0 && s.y < s.want;
      },
      draw(g) {
        art.background(g, 'gelo', ctx.time); g.drawImage(sea, 0, 0); g.fillStyle = 'rgba(255,255,255,.35)'; for (const b of bubbles) { g.beginPath(); g.arc(b.x + Math.sin(b.y * 0.03) * 8, b.y, b.r, 0, 7); g.fill(); }
        for (const f of fish) {
          const y = f.y + Math.sin(f.t * 3) * 7; if (f.boot) { art.prop(g, 'bota', f.x, y, 96, { angle: Math.sin(f.t * 2) * 0.3 }); continue; }
          const h = f.w * 0.65; g.save(); g.translate(f.x, y); g.scale(f.vx < 0 ? -1 : 1, 1 + Math.sin(f.t * 9) * 0.03); g.drawImage(pics[f.k], -f.w / 2, -h / 2, f.w, h); g.restore(); art.text(g, FISH[f.k].v, f.x - Math.sign(f.vx) * 6, y + 2, 34);
        }
        for (const s of all) {
          const x = hx(s); const y = s.y; const tipY = TOP - 150;
          art.player(g, s.p, s.x - 40, TOP - 52, { size: 122, face: 1, anim: s.sad > 0 ? 'sad' : s.happy > 0 ? 'win' : s.p.input.a ? 'push' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.18, sy: 1 - s.sq * 0.18 });
          g.lineCap = 'round'; g.strokeStyle = '#8a5a35'; g.lineWidth = 9; g.beginPath(); g.moveTo(s.x - 18, TOP - 96); g.quadraticCurveTo(s.x + 14, tipY - 4, x, tipY + s.bag.length * 9); g.stroke();
          g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, tipY + s.bag.length * 9); g.lineTo(x, y - 18); g.stroke();
          g.fillStyle = s.p.color; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x, y - 18, 17, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#eef6ff'; g.lineWidth = 8; g.beginPath(); g.arc(x - 11, y + 12, 12, 0, 3.3); g.moveTo(x + 1, y + 12); g.lineTo(x, y); g.stroke();
          s.bag.forEach((k, i) => { g.save(); g.translate(x + (i - 1) * 24, y + 52 + (i % 2) * 14); g.rotate(-1.3 + Math.sin(ctx.time * 12 + i) * 0.15); const w = FISH[k].w * 0.85; g.drawImage(pics[k], -w / 2, -w * 0.32, w, w * 0.65); g.restore(); });
          if (s.boot > 0) art.prop(g, 'bota', x, y + 44, 86, { angle: Math.sin(ctx.time * 7) * 0.2 });
          art.text(g, s.p.name, s.x - 6, TOP - 14, n > 6 ? 27 : 32, { color: s.p.color }); if (n <= 6) art.text(g, ctx.score(s.p), s.x + 76, TOP - 104, 48, { color: s.p.color });
        }
      },
    };
  },
};
