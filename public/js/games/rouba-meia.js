// Cada um tem uma lareira com meias. Roube as dos vizinhos e pendure na sua.
import { topdown, separate, steer, damp, sweep, clamp } from '../core/kit.js';

const SPOTS = { 4: [[370, 330], [1550, 330], [370, 920], [1550, 920]], 5: [[330, 330], [960, 330], [1590, 330], [560, 920], [1360, 920]], 6: [[330, 330], [960, 330], [1590, 330], [330, 920], [960, 920], [1590, 920]] };
const muitos = (n) => [Math.ceil(n / 2), Math.floor(n / 2)].flatMap((k, l) => Array.from({ length: k }, (_, i) => [960 + (i - (k - 1) / 2) * (k > 4 ? 380 : 460), l ? 920 : 330])); // 7 a 10 pessoas
const FW = 250; const FH = 160; const ZR = 105; // lareira e tapete

export default {
  id: 'rouba-meia', name: 'Rouba-Meia', emoji: '🧦',
  desc: 'Pegue meias dos vizinhos e leve para a sua lareira!', howto: 'Joystick anda, A dá um encontrão',
  category: 'arena', win: 'score', duration: 50, minPlayers: 1,
  controls: { kind: 'stick', a: 'Encontrão' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const spots = ctx.shuffle(n > 6 ? muitos(n) : SPOTS[Math.max(4, n)]);
    const homes = spots.map(([x, y], i) => ({ x, y, zy: y + 62, p: ctx.players[i] || null, color: ctx.players[i] ? ctx.players[i].color : '#b9a58c', socks: ctx.players[i] ? 3 : 4, alarm: 0, pop: 0 }));
    const all = ctx.players.map((p, i) => ({ p, home: homes[i], x: homes[i].x, y: homes[i].zy + 20, vx: 0, vy: 0, face: 1, bag: [], grab: 0, dash: 0, cd: 0, stun: 0, safe: 0, sq: 0, think: 0, tx: 960, ty: 620, want: 2, wob: ctx.rand(6), goal: null }));
    for (const s of all) ctx.setScore(s.p, 3);
    const floor = []; let drop = 2.5; let golden = false; const order = [];
    const spawn = (x, y, vx, vy, gold = false, color = '#ff5a6e') => { if (floor.length < 40) floor.push({ x, y, vx, vy, gold, color, t: 0, dead: false }); };
    for (let i = 0; i < 4; i++) spawn(960 + ctx.rand(-170, 170), 598 + ctx.rand(-50, 50), 0, 0, false, ctx.pick(['#ff5a6e', '#4cd97b', '#3fa7ff']));

    const room = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, 130, 0, 1080); l.addColorStop(0, '#b97648'); l.addColorStop(1, '#9a5a35'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
      g.strokeStyle = 'rgba(80,35,15,.22)'; g.lineWidth = 4; for (let y = 40; y < 1080; y += 104) { g.beginPath(); g.moveTo(0, y); g.lineTo(1920, y); const x = ctx.rand(200, 1000); g.moveTo(x, y); g.lineTo(x, y + 104); g.moveTo(x + 820, y); g.lineTo(x + 820, y + 104); g.stroke(); } g.strokeStyle = 'rgba(255,220,170,.13)'; for (let i = 0; i < 90; i++) { const x = ctx.rand(1800); const y = ctx.rand(130, 1070); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ctx.rand(60, 260), y); g.stroke(); }
      g.fillStyle = '#7a1f3d'; g.beginPath(); g.ellipse(960, 598, 400, 106, 0, 0, 7); g.fill(); g.fillStyle = '#c7364f'; g.beginPath(); g.ellipse(960, 598, 380, 93, 0, 0, 7); g.fill();
      g.strokeStyle = '#ffe3b8'; g.lineWidth = 7; g.setLineDash([22, 16]); g.beginPath(); g.ellipse(960, 598, 345, 75, 0, 0, 7); g.stroke(); g.setLineDash([]);
      for (const h of homes) {
        g.fillStyle = 'rgba(40,10,10,.25)'; g.beginPath(); g.ellipse(h.x, h.zy + 8, ZR * 1.75, ZR * 0.72, 0, 0, 7); g.fill();
        g.fillStyle = h.color; g.beginPath(); g.ellipse(h.x, h.zy, ZR * 1.7, ZR * 0.68, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 8; g.beginPath(); g.ellipse(h.x, h.zy, ZR * 1.55, ZR * 0.56, 0, 0, 7); g.stroke();
        const x = h.x - FW / 2; const y = h.y - FH; g.fillStyle = '#8f3b32'; g.beginPath(); g.roundRect(x, y, FW, FH, 14); g.fill();
        g.fillStyle = '#b8564a'; for (let r = 0; r < 6; r++) for (let c = -1; c < 6; c++) { const bx = Math.max(x + 3, x + c * 50 + (r % 2) * 25 + 3); const bw = Math.min(x + FW - 3, x + c * 50 + (r % 2) * 25 + 47) - bx; if (bw > 5) { g.beginPath(); g.roundRect(bx, y + r * 27 + 3, bw, 21, 5); g.fill(); } }
        g.fillStyle = '#2c1420'; g.beginPath(); g.roundRect(h.x - 62, h.y - 98, 124, 98, [60, 60, 0, 0]); g.fill();
        g.fillStyle = h.color; g.beginPath(); g.roundRect(x - 16, y - 16, FW + 32, 32, 14); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 16, y - 16, FW + 32, 14, 7); g.fill();
      }
    });
    const meia = (g, x, y, s, color, gold) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = gold ? '#ffc21f' : color; g.strokeStyle = '#5a2438'; g.lineWidth = 4; g.beginPath(); g.moveTo(-12, -22); g.lineTo(12, -22); g.lineTo(12, 6); g.quadraticCurveTo(32, 8, 30, 22); g.quadraticCurveTo(24, 30, 2, 28); g.quadraticCurveTo(-14, 26, -12, 8); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-17, -32, 34, 15, 7); g.fill(); g.stroke(); g.restore(); };
    const val = (s) => s.bag.reduce((a, b) => a + (b.gold ? 3 : 1), 0);
    function spill(s) { while (s.bag.length) { const b = s.bag.pop(); const a = ctx.rand(6.28); spawn(s.x, s.y, Math.cos(a) * 420, Math.sin(a) * 420, b.gold, b.color); } }
    return {
      update(dt) {
        drop -= dt; if (drop <= 0 && floor.length < 5 + n) { drop = ctx.rand(1.6, 2.8) * (n > 4 ? 0.7 : 1); spawn(960 + ctx.rand(-240, 240), 598 + ctx.rand(-55, 55), 0, 0, false, ctx.pick(['#ff5a6e', '#4cd97b', '#3fa7ff', '#c77dff'])); }
        if (!golden && ctx.timeLeft < 14) { golden = true; spawn(960, 598, 0, 0, true); ctx.say('Meia de ouro! Vale 3'); sfx('sino'); fx.ring(960, 598, '#ffd84d', 200); }
        for (const h of homes) { h.alarm -= dt; h.pop = damp(h.pop, 0, 6, dt); }
        for (const s of all) {
          s.cd -= dt; s.dash -= dt; s.stun -= dt; s.safe -= dt; s.sq = damp(s.sq, 0, 7, dt);
          const inp = s.p.input; const sp = 480 * (1 - s.bag.length * 0.09);
          if (s.stun > 0) { s.vx = damp(s.vx, 0, 5, dt); s.vy = damp(s.vy, 0, 5, dt); s.x += s.vx * dt; s.y += s.vy * dt; s.moving = false; } else topdown(s, inp, dt, { speed: sp, accel: s.dash > 0 ? 3 : 12 });
          if (inp.aPressed && s.cd <= 0 && s.stun <= 0) { const m = Math.hypot(inp.x, inp.y); const dx = m > 0.2 ? inp.x / m : s.face; const dy = m > 0.2 ? inp.y / m : 0; s.vx = dx * 1050; s.vy = dy * 1050; s.dash = 0.28; s.cd = 1; s.sq = 1; sfx('whoosh'); fx.burst(s.x, s.y + 20, { type: 'fumaca', count: 6 }); }
        }
        for (const a of all) if (a.dash > 0) for (const b of all) if (b !== a && b.stun <= 0 && b.safe <= 0 && Math.hypot(a.x - b.x, a.y - b.y) < 92) {
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; b.vx = ((b.x - a.x) / d) * 700; b.vy = ((b.y - a.y) / d) * 700; b.stun = 0.7; b.safe = 2; b.grab = 0; a.dash = 0; a.vx *= 0.2; a.vy *= 0.2; spill(b);
          sfx('bate'); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { type: 'estrela', color: '#ffd84d', count: 14 }); fx.shake(6, 0.15); ctx.vibrate(b.p, 150);
        }
        separate(all, 38, 0.5);
        for (const s of all) {
          s.x = clamp(s.x, 50, 1870); s.y = clamp(s.y, 215, 1040);
          for (const h of homes) { // a lareira é sólida
            const L = h.x - FW / 2 - 32; const R = h.x + FW / 2 + 32; const T = h.y - FH - 38; const B = h.y - 6; if (s.x <= L || s.x >= R || s.y <= T || s.y >= B) continue;
            const a = s.x - L; const b = R - s.x; const c = T < 215 ? 1e9 : s.y - T; const d = B - s.y; const m = Math.min(a, b, c, d); if (m === d) s.y = B; else if (m === a) s.x = L; else if (m === b) s.x = R; else s.y = T;
          }
          let on = null; for (const h of homes) if (((s.x - h.x) / (ZR * 1.7)) ** 2 + ((s.y - h.zy) / (ZR * 0.78)) ** 2 < 1) on = h;
          if (on === s.home && s.bag.length) {
            const v = val(s); on.socks += v; ctx.setScore(s.p, on.socks); on.pop = 1; s.bag.length = 0; s.sq = 1; sfx('ponto'); fx.float(`+${v}`, on.x, on.y - FH - 10, s.p.color); fx.burst(on.x, on.y - 100, { type: 'estrela', color: s.p.color, count: 14 }); ctx.vibrate(s.p, 50);
          } else if (on && on !== s.home && on.socks > 0 && s.bag.length < 3 && s.stun <= 0) {
            s.grab += dt / (on.p && on.socks > s.home.socks + 4 ? 0.36 : 0.55); // roubar de quem dispara na frente é mais rápido
            if (s.grab >= 1) { s.grab = 0; on.socks--; on.pop = 1; on.alarm = 1.2; s.bag.push({ gold: false, color: on.color }); sfx('pega'); if (on.p) { ctx.setScore(on.p, on.socks); ctx.vibrate(on.p, 180); } }
          } else s.grab = 0;
          for (const f of floor) if (!f.dead && f.t > 0.35 && s.bag.length < 3 && s.stun <= 0 && Math.hypot(f.x - s.x, f.y - s.y) < 66) { f.dead = true; s.bag.push(f); sfx('pega'); }
        }
        for (const f of floor) { f.t += dt; f.vx = damp(f.vx, 0, 4, dt); f.vy = damp(f.vy, 0, 4, dt); f.x = clamp(f.x + f.vx * dt, 80, 1840); f.y = clamp(f.y + f.vy * dt, 430, 668); } // sempre no meio da sala
        sweep(floor, (f) => f.dead);
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; inp.a = false;
        if (s.think <= 0) {
          s.think = ctx.rand(0.25, 0.6);
          if (s.bag.length >= s.want || (s.bag.length && ctx.timeLeft < 6)) { s.goal = 'casa'; s.tx = s.home.x; s.ty = s.home.zy + 15; } else {
            if (s.goal === 'casa') s.want = ctx.randInt(1, 3);
            s.goal = 'pega'; let best = -1e9;
            for (const f of floor) { const v = -Math.hypot(f.x - s.x, f.y - s.y) + (f.gold ? 700 : 60) + ctx.rand(120); if (v > best) { best = v; s.tx = f.x; s.ty = f.y; } }
            for (const h of homes) if (h !== s.home && h.socks > 0) { const v = -Math.hypot(h.x - s.x, h.zy - s.y) + Math.min(h.socks, 16) * 46 + (s.tx === h.x ? 120 : 0) + ctx.rand(120); if (v > best) { best = v; s.tx = h.x; s.ty = h.zy + 15; } }
          }
          for (const o of all) if (o !== s && o.bag.length && o.safe <= 0 && s.cd <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < 230 && ctx.rand() < 0.4) { steer(inp, s, o.x, o.y); inp.a = true; return; }
        }
        let ty = s.ty; let tx = s.tx; // contorna lareiras de baixo
        if (ty > 800 && s.y < 910 && Math.abs(s.x - tx) < 175) { const side = s.x < tx ? -1 : 1; tx += side * 230; if (s.y < 730) ty = 720; } else if (ty < 760 && s.y > 730) { const h = homes.find((o) => o.y > 800 && Math.abs(o.x - s.x) < 160); if (h) { tx = h.x + (tx < h.x ? -215 : 215); ty = s.y > 925 ? s.y : 700; } }
        steer(inp, s, tx, ty);
      },
      draw(g) {
        g.drawImage(room, 0, 0);
        for (const h of homes) {
          const f = Math.sin(ctx.time * 9 + h.x) * 5; g.fillStyle = '#ff8a2b'; g.beginPath(); g.ellipse(h.x, h.y - 44, 40, 34 + f, 0, 0, 7); g.fill(); g.fillStyle = '#ffe066'; g.beginPath(); g.ellipse(h.x, h.y - 36, 22, 20 + f * 0.7, 0, 0, 7); g.fill();
          const m = Math.min(h.socks, 8); for (let i = 0; i < m; i++) meia(g, h.x + (i - (m - 1) / 2) * 29, h.y - FH + 34 + Math.sin(ctx.time * 3 + i) * 2, 0.82, h.color);
          const sz = h.pop > 0.35 ? 72 : 58; art.text(g, h.socks, h.x, h.zy, sz, { color: '#fff' });
          art.text(g, h.p ? h.p.name : 'Vovó', h.x, h.y - FH - 32, 32, { color: h.p ? h.color : '#fff3dd' });
          if (h.alarm > 0) art.prop(g, 'sino', h.x + FW / 2 + 10, h.y - FH - 24, 58, { angle: Math.sin(ctx.time * 24) * 0.4 });
        }
        for (const f of floor) { if (f.gold) { g.fillStyle = 'rgba(255,240,150,.55)'; g.beginPath(); g.arc(f.x, f.y, 52 + Math.sin(ctx.time * 5) * 6, 0, 7); g.fill(); } art.shadow(g, f.x, f.y + 34, 50); meia(g, f.x, f.y + Math.sin(ctx.time * 4 + f.x) * 5, f.gold ? 1.5 : 1.15, f.color, f.gold); }
        order.length = 0; for (const s of all) order.push(s); order.sort((a, b) => a.y - b.y);
        for (const s of order) {
          g.fillStyle = s.p.color; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(s.x, s.y + 28, 50, 19, 0, 0, 7); g.fill(); g.globalAlpha = 1;
          art.player(g, s.p, s.x, s.y + 32, { size: 108, face: s.face, anim: s.stun > 0 ? 'hit' : s.dash > 0 ? 'push' : s.moving ? 'run' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.2, sy: 1 - s.sq * 0.2 });
          s.bag.forEach((b, i) => meia(g, s.x + (i - (s.bag.length - 1) / 2) * 36, s.y - 104 + Math.sin(ctx.time * 8 + i) * 3, 0.95, b.color, b.gold));
          if (s.grab > 0) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 12; g.beginPath(); g.arc(s.x + 62, s.y - 40, 20, 0, 7); g.stroke(); g.strokeStyle = '#ffe066'; g.beginPath(); g.arc(s.x + 62, s.y - 40, 20, -1.57, -1.57 + s.grab * 6.28); g.stroke(); }
        }
        for (const s of order) art.nameTag(g, s.p, s.x, s.y - (s.bag.length ? 128 : 78));
      },
    };
  },
};
