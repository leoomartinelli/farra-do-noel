// Rei do Trenó: o trenó passeia pela praça. Quem estiver mais perto da estrela dele usa a coroa e pontua.
import { topdown, separate, keepIn, steer, damp } from '../core/kit.js';

const X0 = 80; const Y0 = 245; const X1 = 1840; const Y1 = 1020; const R = 44; const RX = 215; const RY = 140;

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'rei-do-treno',
  name: 'Rei do Trenó',
  emoji: '🛷',
  desc: 'Fique na ESTRELA do trenó! Só um por vez é o rei.',
  howto: 'Joystick anda, A empurra',
  category: 'arena',
  win: 'score',
  duration: 40,
  minPlayers: 2,
  controls: { kind: 'stick', a: 'Empurrar' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const still = { x: 0, y: 0 };
    const all = ctx.players.map((p, i) => { const a = (i / n) * 6.283 + 0.5; const x = 960 + Math.cos(a) * 600; return { p, x, y: 610 + Math.sin(a) * 330, vx: 0, vy: 0, face: x > 960 ? -1 : 1, cd: 0, dash: 0, stun: 0, sq: 0, on: false, acc: 0, think: 0, ox: 0, oy: 0, tap: 0, brave: ctx.rand(0.5, 1) }; });
    const order = all.slice(); const sled = { x: 960, y: 610, vx: 0, vy: 0, tx: 960, ty: 610, stop: 4, face: 1, bump: 0 }; let king = null; let final = false;
    const plaza = art.layer(1920, 1080, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 1080); l.addColorStop(0, '#8d86cf'); l.addColorStop(1, '#c9c0ee'); g.fillStyle = l; g.fillRect(0, 0, 1920, 1080); g.fillStyle = 'rgba(255,255,255,.16)';
      for (let r = 0; r < 14; r++) for (let i = 0; i < 17; i++) { g.beginPath(); g.roundRect(i * 120 - (r % 2) * 60 + 5, 130 + r * 70, 110, 60, 14); g.fill(); }
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 120); g.lineTo(1920, 120); g.lineTo(1920, 158); for (let x = 1920; x > 0; x -= 120) g.quadraticCurveTo(x - 60, 200, x - 120, 158); g.fill(); g.beginPath(); g.moveTo(0, 1080); g.lineTo(0, 1056); for (let x = 0; x < 1920; x += 120) g.quadraticCurveTo(x + 60, 1030, x + 120, 1056); g.lineTo(1920, 1080); g.fill();
      g.strokeStyle = '#39406f'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 150); for (let x = 0; x < 1920; x += 240) g.quadraticCurveTo(x + 120, 205, x + 240, 150); g.stroke(); const c = ['#ff5a5f', '#ffd84d', '#4cd97b', '#3fa7ff']; for (let i = 0; i < 40; i++) { const u = (i % 5 + 0.5) / 5; const x = Math.floor(i / 5) * 240 + u * 240; const y = 150 + 110 * u * (1 - u); g.fillStyle = c[i % 4]; g.beginPath(); g.arc(x, y + 12, 12, 0, 7); g.fill(); }
    });
    const boat = inked(art, 620, 360, (g) => { // trenó visto de cima, virado para a direita
      g.translate(290, 180); g.strokeStyle = '#f2b92e'; g.lineWidth = 18; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-225, s * 138); g.lineTo(190, s * 138); g.quadraticCurveTo(290, s * 138, 285, s * 80); g.stroke(); }
      g.fillStyle = '#8f1f30'; g.beginPath(); g.roundRect(-225, -128, 450, 270, 74); g.fill(); g.fillStyle = '#d93448'; g.beginPath(); g.roundRect(-225, -138, 450, 262, 74); g.fill(); g.strokeStyle = '#ffd24d'; g.lineWidth = 12; g.beginPath(); g.roundRect(-206, -120, 412, 226, 60); g.stroke(); g.fillStyle = '#ef5a68'; g.beginPath(); g.ellipse(0, -8, 140, 78, 0, 0, 7); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * 0.6283; const r = i % 2 ? 26 : 60; g.lineTo(Math.cos(a) * r, -8 + Math.sin(a) * r * 0.85); } g.fill();
      art.prop(g, 'presente', -205, -62, 92); art.prop(g, 'sino', -212, 48, 74);
    });
    const inside = (s) => ((s.x - sled.x) / RX) ** 2 + ((s.y - sled.y) / RY) ** 2 < 1;
    return {
      update(dt) {
        const T = ctx.time; if (!final && ctx.timeLeft < 10) { final = true; ctx.say('Pontos em DOBRO!', 1300); sfx('sino'); }
        sled.stop -= dt; const d = Math.hypot(sled.tx - sled.x, sled.ty - sled.y);
        if (d < 30 && sled.stop < -0.2) { sled.stop = Math.max(0.6, 2.4 - T * 0.05); let k = 0; do { sled.tx = ctx.rand(X0 + 260, X1 - 260); sled.ty = ctx.rand(Y0 + 170, Y1 - 160); } while (Math.hypot(sled.tx - sled.x, sled.ty - sled.y) < 450 && k++ < 20); }
        const go = sled.stop <= 0 && d >= 8 ? 120 + T * 4.5 : 0; const m = d || 1; sled.vx = damp(sled.vx, (sled.tx - sled.x) / m * Math.min(go, d * 2), 3, dt); sled.vy = damp(sled.vy, (sled.ty - sled.y) / m * Math.min(go, d * 2), 3, dt); sled.x += sled.vx * dt; sled.y += sled.vy * dt; if (Math.abs(sled.vx) > 25) sled.face = damp(sled.face, sled.vx < 0 ? -1 : 1, 7, dt);
        for (const s of all) {
          s.cd -= dt; s.dash -= dt; s.stun -= dt; s.sq = Math.max(0, s.sq - dt); const i = s.p.input;
          if (i.aPressed && s.cd <= 0 && s.stun <= 0) { let dx = i.x; let dy = i.y; const q = Math.hypot(dx, dy); if (q < 0.2) { dx = s.face; dy = 0; } else { dx /= q; dy /= q; } s.vx = dx * 1050; s.vy = dy * 1050; s.cd = 1.1; s.dash = 0.24; s.sq = 0.16; sfx('whoosh'); }
          topdown(s, s.stun > 0 ? still : i, dt, { speed: 440, accel: s.dash > 0 || s.stun > 0 ? 3 : 8 }); if (s.dash > 0) fx.trail(s.x, s.y, s.p.color);
          if (s.on) { s.x += sled.vx * dt * 0.7; s.y += sled.vy * dt * 0.7; }
        }
        separate(all, R, 0.8, (a, b, f) => {
          if (a.dash > 0 !== b.dash > 0) { const h = a.dash > 0 ? a : b; const o = h === a ? b : a; const m2 = Math.hypot(o.x - h.x, o.y - h.y) || 1; o.vx = (o.x - h.x) / m2 * 1080; o.vy = (o.y - h.y) / m2 * 1080; o.stun = 0.5; o.sq = 0.25; h.vx *= 0.25; h.vy *= 0.25; h.dash = 0; fx.shake(5, 0.15); ctx.vibrate(o.p, 100); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2 - 30, { type: 'estrela', color: '#ffe27a', count: 12 }); sfx('bate'); } else if (f > 300) sfx('bate');
        });
        const old = king; let best = 1e9; king = null; for (const s of all) { keepIn(s, X0, Y0, X1, Y1); s.on = inside(s); if (!s.on || s.stun > 0) continue; const m2 = Math.hypot(s.x - sled.x, (s.y - sled.y) * 1.4) - (s === old ? 22 : 0); if (m2 < best) { best = m2; king = s; } }
        if (king && king !== old) { sfx('pega'); ctx.vibrate(king.p, 50); king.sq = 0.15; }
        for (const s of all) if (s === king) { s.acc += dt; if (s.acc >= 0.5) { s.acc -= 0.5; ctx.addScore(s.p, final ? 2 : 1, s.x, s.y - 140); sfx('ponto'); fx.burst(s.x, s.y - 90, { type: 'estrela', color: '#ffd23f', count: 4, speed: 200 }); } } else s.acc = Math.max(0, s.acc - dt);
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; s.tap -= dt; inp.a = s.tap > 0; if (s.think <= 0) { s.think = ctx.rand(0.3, 0.8); s.ox = ctx.rand(-60, 60); s.oy = ctx.rand(-40, 40); s.lazy = Math.random() > s.brave ? ctx.rand(150, 330) : 0; }
        steer(inp, s, sled.x + s.ox + sled.vx * 0.3 + (s.lazy || 0), sled.y + s.oy + sled.vy * 0.3, 25);
        if (s.cd < -0.1 && s.tap < -0.2) for (const o of all) if (o !== s && o.on && Math.hypot(o.x - s.x, o.y - s.y) < 230 && Math.random() < dt * 3.2) { const a = Math.atan2(o.y - s.y, o.x - s.x) + ctx.rand(-0.35, 0.35); inp.x = Math.cos(a); inp.y = Math.sin(a); s.tap = 0.06; inp.a = true; break; }
      },
      draw(g) {
        g.drawImage(plaza, 0, 0);
        if (Math.hypot(sled.tx - sled.x, sled.ty - sled.y) > 60) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.setLineDash([22, 18]); g.beginPath(); g.ellipse(sled.tx, sled.ty, RX * 0.8, RY * 0.8, 0, 0, 7); g.stroke(); g.setLineDash([]); }
        const col = king ? king.p.color : '#ffd24d'; const u = 1.13 + Math.sin(ctx.time * 6) * 0.03; g.globalAlpha = 0.4; g.fillStyle = col; g.beginPath(); g.ellipse(sled.x, sled.y + 8, RX * u + 16, RY * u + 22, 0, 0, 7); g.fill(); g.globalAlpha = 1;
        g.save(); g.translate(sled.x, sled.y); g.scale(Math.abs(sled.face) < 0.15 ? 0.15 : sled.face, 1); g.drawImage(boat, -290, -180); g.restore();
        order.sort((a, b) => a.y - b.y);
        for (const s of order) { const up = s.on ? 14 : 0; art.player(g, s.p, s.x, s.y + 24 - up, { size: 114, face: s.face, anim: s.stun > 0 ? 'hit' : s.dash > 0 ? 'push' : s === king && !s.moving ? 'win' : s.moving ? 'run' : 'idle', t: ctx.time, sx: 1 + s.sq, sy: 1 - s.sq }); if (s === king) art.prop(g, 'coroa', s.x, s.y - 100 - up + Math.sin(ctx.time * 5) * 4, 62); }
        for (const s of order) { art.nameTag(g, s.p, s.x, Math.max(168, s.y - (s === king ? 145 : 104))); if (s.cd <= 0) { g.fillStyle = '#ffd84d'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y + 44, 8, 0, 7); g.fill(); g.stroke(); } }
      },
    };
  },
};
