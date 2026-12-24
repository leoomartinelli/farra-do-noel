// Coroa de Rei Mago: segure a coroa no deserto; esbarrão rouba e camelo atrapalha todo mundo.
import { topdown, separate, keepIn, steer, damp, clamp } from '../core/kit.js';

const X0 = 80; const Y0 = 248; const X1 = 1840; const Y1 = 1015; const R = 44;

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'coroa-de-rei-mago',
  name: 'Coroa de Rei Mago',
  emoji: '👑',
  desc: 'Segure a coroa o máximo! Um esbarrão rouba.',
  howto: 'Joystick corre, A dá um arranque',
  category: 'arena',
  win: 'score',
  duration: 42,
  minPlayers: 2,
  controls: { kind: 'stick', a: 'Arranque' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const still = { x: 0, y: 0 };
    const all = ctx.players.map((p, i) => { const a = (i / n) * 6.283 + 0.2; const x = 960 + Math.cos(a) * 640; return { p, x, y: 610 + Math.sin(a) * 330, vx: 0, vy: 0, face: x > 960 ? -1 : 1, cd: 0, dash: 0, stun: 0, sq: 0, think: 0, tx: 960, ty: 610, tap: 0, lag: ctx.rand(0.12, 0.34), kd: 0 }; });
    const order = all.slice(); const crown = { x: 960, y: 610, vx: 0, vy: 0, z: 0, vz: 0, free: 0 }; let king = null; let imm = 0; let acc = 0; let final = false; let tr = 0; let camT = 5; const cam = { on: false, warn: 0, x: 0, y: 0, d: 1, v: 520 };
    const ang = ctx.rand(6); const rocks = [0, 1, 2, 3].map((i) => ({ x: 960 + Math.cos(ang + i * 1.571) * 470, y: 620 + Math.sin(ang + i * 1.571) * 225, r: 52, palm: i % 2 === 0, sq: 0 })).sort((a, b) => a.y - b.y);
    const sand = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, 130, 0, 1080); l.addColorStop(0, '#e9b96f'); l.addColorStop(1, '#f6d796'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080);
      const k = g.createLinearGradient(0, 0, 0, 170); k.addColorStop(0, '#1d1b4f'); k.addColorStop(1, '#6a4a94'); g.fillStyle = k; g.fillRect(0, 0, 1920, 150); g.fillStyle = '#fff6cf'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc((i * 337) % 1920, (i * 41) % 120, 1.5 + i % 3, 0, 7); g.fill(); }
      g.fillStyle = '#d79f58'; g.beginPath(); g.moveTo(0, 180); for (let x = 0; x <= 1920; x += 320) g.quadraticCurveTo(x + 160, 78 + (x % 640 ? 30 : 0), x + 320, 170); g.lineTo(1920, 230); g.lineTo(0, 230); g.fill(); g.fillStyle = '#e9b96f'; g.fillRect(0, 172, 1920, 80);
      g.strokeStyle = 'rgba(190,130,60,.35)'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 60; i++) { const x = (i * 367) % 1900; const y = 240 + (i * 181) % 810; g.beginPath(); g.moveTo(x - 60, y); g.quadraticCurveTo(x, y - 24, x + 60, y); g.stroke(); }
      g.fillStyle = 'rgba(255,245,210,.4)'; g.beginPath(); g.ellipse(960, 610, 260, 130, 0, 0, 7); g.fill();
    });
    const palm = inked(art, 260, 300, (g) => { g.translate(130, 285); g.strokeStyle = '#8a5a30'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-16, -80, 6, -150); g.stroke(); g.strokeStyle = '#6f4522'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-18, -20 - i * 23); g.lineTo(12, -24 - i * 23); g.stroke(); } for (const [a, c] of [[-2.9, '#2d8b57'], [-0.25, '#2d8b57'], [-2.3, '#37a567'], [-0.85, '#37a567'], [-1.57, '#46bd78'], [2.85, '#23774a'], [0.3, '#23774a']]) { g.save(); g.translate(6, -152); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(54, -42, 108, 16); g.quadraticCurveTo(54, 6, 0, 10); g.fill(); g.restore(); } g.fillStyle = '#7b4a22'; for (const [x, y] of [[-6, -138], [16, -136], [5, -126]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); } });
    const tent = inked(art, 200, 170, (g) => { g.fillStyle = '#7b3fa0'; g.beginPath(); g.moveTo(100, 8); g.quadraticCurveTo(130, 80, 190, 158); g.lineTo(10, 158); g.quadraticCurveTo(70, 80, 100, 8); g.fill(); g.fillStyle = '#ffd24d'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(100, 8); g.quadraticCurveTo(100 + d * 26, 90, 100 + d * 62, 158); g.lineTo(100 + d * 34, 158); g.quadraticCurveTo(100 + d * 14, 90, 100, 8); g.fill(); } g.fillStyle = '#43205c'; g.beginPath(); g.moveTo(100, 78); g.quadraticCurveTo(112, 120, 124, 158); g.lineTo(76, 158); g.quadraticCurveTo(88, 120, 100, 78); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.arc(100, 11, 10, 0, 7); g.fill(); });
    const camel = inked(art, 300, 230, (g) => { g.fillStyle = '#b97a3c'; g.beginPath(); g.ellipse(130, 115, 88, 46, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(95, 78, 34, 36, 0, 0, 7); g.ellipse(163, 78, 34, 36, 0, 0, 7); g.fill(); g.strokeStyle = '#b97a3c'; g.lineCap = 'round'; g.lineWidth = 32; g.beginPath(); g.moveTo(205, 118); g.quadraticCurveTo(242, 122, 240, 62); g.stroke(); g.beginPath(); g.ellipse(255, 50, 34, 23, 0.15, 0, 7); g.fill(); g.fillStyle = '#93592a'; g.beginPath(); g.ellipse(229, 28, 8, 14, -0.3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(252, 42, 9, 0, 7); g.fill(); g.fillStyle = '#2b1a12'; g.beginPath(); g.arc(255, 43, 5, 0, 7); g.arc(281, 47, 3, 0, 7); g.fill(); g.strokeStyle = '#2b1a12'; g.lineWidth = 4; g.beginPath(); g.arc(266, 53, 12, 0.3, 1.8); g.stroke(); g.fillStyle = '#d8344a'; g.beginPath(); g.roundRect(104, 62, 50, 70, 12); g.fill(); g.fillStyle = '#ffd24d'; g.fillRect(104, 112, 50, 10); });
    function take(s, from) { king = s; imm = 0.9; s.sq = 0.25; acc = 0; crown.free = 0; sfx(from ? 'pega' : 'entra'); ctx.vibrate(s.p, 120); fx.ring(s.x, s.y - 60, '#ffd23f', 130); if (from) { from.stun = 0.45; ctx.vibrate(from.p, 80); } }
    function drop(s, vx, vy) { king = null; crown.x = s.x; crown.y = s.y; crown.vx = vx; crown.vy = vy; crown.z = 90; crown.vz = 420; crown.free = 0.35; }
    return {
      update(dt) {
        if (!final && ctx.timeLeft < 10) { final = true; ctx.say('Pontos em DOBRO!', 1300); sfx('sino'); } imm -= dt; camT -= dt;
        if (!cam.on && camT <= 0) { cam.on = true; cam.warn = 1.3; cam.d = Math.random() < 0.5 ? 1 : -1; const aim = king ? king.y : 610; cam.y = clamp(aim + ctx.rand(-130, 130), 330, 960); cam.x = cam.d > 0 ? -160 : 2080; cam.v = 520 + ctx.time * 6; sfx('tambor'); }
        if (cam.on) { if (cam.warn > 0) cam.warn -= dt; else { cam.x += cam.d * cam.v * dt; if (Math.random() < dt * 14) fx.trail(cam.x - cam.d * 90, cam.y + 30, '#e2b272'); if (cam.x < -200 || cam.x > 2120) { cam.on = false; camT = ctx.rand(2.2, 4.2); } } }
        for (const s of all) {
          s.cd -= dt; s.dash -= dt; s.stun -= dt; s.kd -= dt; s.sq = Math.max(0, s.sq - dt); const i = s.p.input;
          if (i.aPressed && s.cd <= 0 && s.stun <= 0) { let dx = i.x; let dy = i.y; const q = Math.hypot(dx, dy); if (q < 0.2) { dx = s.face; dy = 0; } else { dx /= q; dy /= q; } const k = s === king ? 780 : 980; s.vx = dx * k; s.vy = dy * k; s.cd = 1.5; s.dash = 0.26; s.sq = 0.15; sfx('whoosh'); }
          topdown(s, s.stun > 0 ? still : i, dt, { speed: s === king ? 440 : 480, accel: s.dash > 0 || s.stun > 0 ? 3 : 9 }); if (s.dash > 0) fx.trail(s.x, s.y + 10, '#f3d9a4');
          if (cam.on && cam.warn <= 0 && s.kd <= 0 && Math.abs(s.x - cam.x) < 125 && Math.abs(s.y - cam.y) < 72) { s.kd = 1; s.stun = 0.6; s.sq = 0.25; s.vx = cam.d * 700; s.vy = (s.y < cam.y ? -1 : 1) * 620; sfx('bate'); fx.shake(7, 0.2); ctx.vibrate(s.p, 150); fx.burst(s.x, s.y - 40, { type: 'estrela', color: '#ffe27a', count: 12 }); if (s === king) drop(s, cam.d * 380, s.y < cam.y ? -260 : 260); }
        }
        const k0 = king; separate(all, R, 0.8, (a, b, f) => { if (f > 300) sfx('bate'); });
        if (k0 && king === k0 && imm <= 0) for (const s of all) if (s !== k0 && s.stun <= 0 && Math.hypot(s.x - k0.x, s.y - k0.y) < R * 2 + 12) { k0.vx += (k0.x - s.x) * 7; k0.vy += (k0.y - s.y) * 7; take(s, k0); break; }
        for (const s of all) { for (const o of rocks) { const dx = s.x - o.x; const dy = s.y - o.y; const d = Math.hypot(dx, dy) || 1; if (d < o.r + R) { s.x = o.x + dx / d * (o.r + R); s.y = o.y + dy / d * (o.r + R); if (s.vx * dx + s.vy * dy < -12000) o.sq = 0.25; } } keepIn(s, X0, Y0, X1, Y1); } for (const o of rocks) o.sq = Math.max(0, o.sq - dt);
        if (!king) {
          crown.free -= dt; crown.x += crown.vx * dt; crown.y += crown.vy * dt; crown.vx = damp(crown.vx, 0, 2, dt); crown.vy = damp(crown.vy, 0, 2, dt); keepIn(crown, X0 + 40, Y0 + 40, X1 - 40, Y1 - 30); for (const o of rocks) { const d = Math.hypot(crown.x - o.x, crown.y - o.y) || 1; if (d < 95) { crown.x = o.x + (crown.x - o.x) / d * 95; crown.y = o.y + (crown.y - o.y) / d * 95; } }
          crown.vz -= 1800 * dt; crown.z += crown.vz * dt; if (crown.z < 0) { crown.z = 0; crown.vz = crown.vz < -120 ? -crown.vz * 0.5 : 0; } if (crown.free <= 0) { let b = 78; let w = null; for (const s of all) { const d = Math.hypot(s.x - crown.x, s.y - crown.y); if (d < b && s.stun <= 0) { b = d; w = s; } } if (w) take(w); }
        } else { crown.x = king.x; crown.y = king.y; acc += dt; tr -= dt; if (tr <= 0) { tr = 0.07; fx.trail(king.x + ctx.rand(-20, 20), king.y - 20, '#ffd84d'); } if (acc >= 0.5) { acc -= 0.5; ctx.addScore(king.p, final ? 2 : 1, king.x, king.y - 165); sfx('ponto'); } }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; s.tap -= dt; inp.a = s.tap > 0;
        if (s.think <= 0) { s.think = s.lag + ctx.rand(0.12); if (king === s) { let b = -1e9; for (let i = 0; i < 10; i++) { const a = ctx.rand(6.28); const x = clamp(s.x + Math.cos(a) * 280, X0 + 50, X1 - 50); const y = clamp(s.y + Math.sin(a) * 280, Y0 + 50, Y1 - 50); let v = -Math.hypot(x - 960, (y - 630) * 1.7) * 0.4 + ctx.rand(90); let near = 1e9; for (const o of all) if (o !== s) near = Math.min(near, Math.hypot(x - o.x, y - o.y)); v += Math.min(500, near); if (v > b) { b = v; s.tx = x; s.ty = y; } } } else { const k = king || crown; const l = ctx.rand(0, 0.4); s.tx = k.x + (k.vx || 0) * l + ctx.rand(-40, 40); s.ty = k.y + (k.vy || 0) * l + ctx.rand(-40, 40); } }
        steer(inp, s, s.tx, s.ty, 14); for (const o of rocks) { const dx = o.x - s.x; const dy = o.y - s.y; const m = Math.hypot(dx, dy); if (m < 118 && inp.x * dx + inp.y * dy > 0) { const k = inp.x * dy - inp.y * dx > 0 ? 1 : -1; inp.x = dy / m * k; inp.y = -dx / m * k; } }
        if (s.cd < -0.2 && s.tap < -0.2 && Math.random() < dt * 2.2) { if (king === s) { for (const o of all) if (o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 190) s.tap = 0.06; } else if (Math.hypot(crown.x - s.x, crown.y - s.y) < 300) s.tap = 0.06; }
      },
      draw(g) {
        g.drawImage(sand, 0, 0);
        if (cam.on && cam.warn > 0) { const a = 0.22 + Math.sin(ctx.time * 9) * 0.08; g.fillStyle = `rgba(232,69,60,${a.toFixed(2)})`; g.fillRect(0, cam.y - 62, 1920, 124); const x = cam.d > 0 ? 90 : 1830; g.fillStyle = '#fff'; g.strokeStyle = '#d9414e'; g.lineWidth = 8; g.beginPath(); g.arc(x, cam.y, 58, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(x, cam.y); g.scale(cam.d, 1); g.drawImage(camel, -48, -36, 96, 74); g.restore(); }
        order.sort((a, b) => a.y - b.y); let k = 0; let camDone = !cam.on || cam.warn > 0;
        const rock = (o) => { art.shadow(g, o.x, o.y + 38, 150); if (o.palm) { g.save(); g.translate(o.x, o.y + 44); g.rotate(Math.sin(o.sq * 40) * o.sq * 0.4); for (const s of all) if (s.y < o.y && s.y > o.y - 270 && Math.abs(s.x - o.x) < 120) g.globalAlpha = 0.5; g.drawImage(palm, -130, -285); g.restore(); } else g.drawImage(tent, o.x - 100, o.y - 112 + o.sq * 20); };
        const drawCam = () => { camDone = true; const b = Math.sin(ctx.time * 15); art.shadow(g, cam.x, cam.y + 48, 220); g.save(); g.translate(cam.x, cam.y - 62 - Math.abs(b) * 9); g.scale(cam.d, 1); g.lineCap = 'round'; g.beginPath(); for (const [x, s] of [[-72, 1], [-46, -1], [30, -1], [54, 1]]) { g.moveTo(x, 20); g.lineTo(x + b * s * 26, 104); } g.strokeStyle = '#43265f'; g.lineWidth = 30; g.stroke(); g.strokeStyle = '#a5682f'; g.lineWidth = 20; g.stroke(); g.drawImage(camel, -140, -100); g.restore(); };
        for (const s of order) {
          while (k < rocks.length && rocks[k].y < s.y) rock(rocks[k++]); if (!camDone && cam.y < s.y) drawCam(); const hot = s === king;
          if (hot) { const u = 1 + Math.sin(ctx.time * 6) * 0.06; g.fillStyle = 'rgba(255,220,80,.5)'; g.beginPath(); g.ellipse(s.x, s.y + 20, 78 * u, 38 * u, 0, 0, 7); g.fill(); }
          art.player(g, s.p, s.x, s.y + 24, { size: hot ? 122 : 112, face: s.face, anim: s.stun > 0 ? 'hit' : s.dash > 0 ? 'push' : s.moving ? 'run' : hot ? 'win' : 'idle', t: ctx.time, sx: 1 + s.sq, sy: 1 - s.sq }); if (hot) art.prop(g, 'coroa', s.x, s.y - 112 + Math.sin(ctx.time * 12) * 3, 84, { angle: clamp(s.vx / 3000, -0.2, 0.2) });
        }
        while (k < rocks.length) rock(rocks[k++]); if (!camDone) drawCam();
        if (!king) { const u = 1 + Math.sin(ctx.time * 6) * 0.08; art.shadow(g, crown.x, crown.y + 26, 90); g.fillStyle = 'rgba(255,230,110,.45)'; g.beginPath(); g.arc(crown.x, crown.y - 14 - crown.z, 66 * u, 0, 7); g.fill(); art.prop(g, 'coroa', crown.x, crown.y - 14 - crown.z, 96); }
        for (const s of order) art.nameTag(g, s.p, s.x, Math.max(168, s.y - (s === king ? 160 : 94)));
      },
    };
  },
};
