// Acerte os esquilos ladrões que saem das tocas; os amigos de gorro devem ser poupados.
import { topdown, separate, steer, damp, clamp } from '../core/kit.js';

const COLS = 5; const ROWS = 3; const HOLES = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) HOLES.push({ x: 320 + c * 320, y: 400 + r * 255 });
const REACH = 128;

export default {
  id: 'toca-esquilinho', name: 'Toca do Esquilinho', emoji: '🐿️',
  desc: 'Espante os ladrões de máscara. Poupe os amigos de gorro!', howto: 'Joystick anda, A bate a almofada',
  category: 'habilidade', win: 'score', duration: 35, minPlayers: 1,
  controls: { kind: 'stick', a: 'Bater' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const holes = HOLES.map((h) => ({ ...h, kind: null, t: 0, life: 0, out: 0, hit: 0, shake: 0 }));
    const all = ctx.players.map((p, i) => ({ p, x: 960 + (i - (n - 1) / 2) * 210, y: 530, vx: 0, vy: 0, face: 1, swing: 0, cd: 0, dizzy: 0, sq: 0, think: 0, goal: null, react: 0, tx: 960, ty: 600, wob: ctx.rand(6) }));
    const order = all.slice(); let next = 0.4; let rush = false;
    const critter = (kind) => art.layer(180, 200, (g) => {
      const body = kind === 'amigo' ? '#d98a4a' : kind === 'ouro' ? '#ffc531' : '#8a6a74'; const dark = kind === 'amigo' ? '#b5652c' : kind === 'ouro' ? '#d9921a' : '#604752';
      g.strokeStyle = dark; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(130, 185); g.quadraticCurveTo(178, 130, 142, 88); g.stroke();
      g.fillStyle = body; g.beginPath(); g.ellipse(85, 165, 52, 60, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(52, 52, 14, 22, -0.3, 0, 7); g.ellipse(118, 52, 14, 22, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(85, 95, 58, 52, 0, 0, 7); g.fill();
      g.fillStyle = '#fff1dc'; g.beginPath(); g.ellipse(85, 172, 30, 42, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(85, 114, 33, 24, 0, 0, 7); g.fill();
      if (kind !== 'amigo') { g.fillStyle = '#26202e'; g.beginPath(); g.roundRect(26, 72, 118, 34, 16); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(62, 88, 13, 0, 7); g.arc(108, 88, 13, 0, 7); g.fill(); g.fillStyle = '#26202e'; g.beginPath(); g.arc(65, 89, 6, 0, 7); g.arc(105, 89, 6, 0, 7); g.fill(); } else {
        g.fillStyle = '#26202e'; g.beginPath(); g.arc(64, 90, 8, 0, 7); g.arc(106, 90, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,90,110,.5)'; g.beginPath(); g.arc(46, 108, 11, 0, 7); g.arc(124, 108, 11, 0, 7); g.fill();
        g.fillStyle = '#e8334a'; g.beginPath(); g.moveTo(34, 60); g.quadraticCurveTo(60, 0, 128, 14); g.quadraticCurveTo(150, 24, 150, 48); g.quadraticCurveTo(132, 38, 134, 60); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(26, 52, 118, 22, 11); g.fill(); g.beginPath(); g.arc(150, 52, 15, 0, 7); g.fill(); }
      g.fillStyle = '#4a2a2a'; g.beginPath(); g.ellipse(85, 106, 8, 6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(78, 118, 14, 12);
      if (kind !== 'amigo') { g.fillStyle = '#e23e57'; g.beginPath(); g.roundRect(56, 148, 58, 42, 6); g.fill(); g.fillStyle = '#ffe066'; g.fillRect(80, 148, 10, 42); g.fillRect(56, 163, 58, 10); }
    });
    const pics = { ladrao: critter('ladrao'), ouro: critter('ouro'), amigo: critter('amigo') };
    const yard = art.layer(1920, 1080, (g) => {
      g.fillStyle = '#cfeafb'; g.beginPath(); g.roundRect(60, 250, 1800, 830, 90); g.fill(); g.fillStyle = '#f6fcff'; g.beginPath(); g.roundRect(60, 240, 1800, 820, 90); g.fill();
      g.fillStyle = 'rgba(160,205,235,.35)'; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(ctx.rand(110, 1810), ctx.rand(290, 1030), ctx.rand(14, 40), ctx.rand(4, 10), 0, 0, 7); g.fill(); }
      for (const h of HOLES) { g.fillStyle = '#b9dcf0'; g.beginPath(); g.ellipse(h.x, h.y + 8, 98, 44, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(h.x, h.y, 86, 36, 0, 0, 7); g.fill(); g.fillStyle = '#3a2030'; g.beginPath(); g.ellipse(h.x, h.y + 3, 70, 26, 0, 0, 7); g.fill(); }
    });
    const isBad = (h) => h.kind === 'ladrao' || h.kind === 'ouro';
    function hit(s) {
      s.swing = 0.28; s.cd = 0.42; s.sq = 1; let best = null; let bd = REACH;
      for (const h of holes) { if (!h.kind || h.hit || h.out < 0.3) continue; const d = Math.hypot(h.x - (s.x + s.face * 26), (h.y - s.y - 10) * 1.15); const w = d - (isBad(h) ? 12 : 0); if (w < bd) { bd = w; best = h; } }
      if (!best) { sfx('whoosh'); fx.burst(s.x + s.face * 60, s.y + 20, { type: 'neve', count: 6 }); return; }
      s.face = best.x < s.x ? -1 : 1; best.hit = 0.001;
      if (isBad(best)) { const v = best.kind === 'ouro' ? 3 : 1; ctx.addScore(s.p, v, best.x, best.y - 110); sfx(v > 1 ? 'certo' : 'bate'); fx.burst(best.x, best.y - 70, { type: 'estrela', color: '#ffd84d', count: 12 + v * 5 }); fx.burst(best.x, best.y - 60, { color: '#ffffff', count: 8 }); ctx.vibrate(s.p, 50); } else { ctx.addScore(s.p, -2, best.x, best.y - 60); s.dizzy = 0.9; sfx('erro'); ctx.vibrate(s.p, 250); fx.float('Era amigo!', best.x, best.y - 112, '#ff5a5f'); }
    }
    return {
      update(dt) {
        if (!rush && ctx.timeLeft < 9) { rush = true; ctx.say('Invasão de ladrões!'); sfx('tambor'); }
        next -= dt; const up = holes.filter((h) => h.kind).length; const cap = Math.min(11, rush ? 6 + n : 2 + Math.ceil(n * 0.9) + Math.floor(ctx.time / 12));
        if (next <= 0 && up < cap) { const h = ctx.pick(holes.filter((o) => !o.kind)); const r = ctx.rand(); h.kind = r < (rush ? 0.12 : 0.28) ? 'amigo' : r > (rush ? 0.82 : 0.9) ? 'ouro' : 'ladrao'; h.t = 0; h.hit = 0; h.life = (h.kind === 'ouro' ? 1.35 : ctx.rand(1.9, 2.7)) * (1 - ctx.time * 0.006); h.shake = 1; next = Math.max(0.12, (rush ? 0.2 : ctx.rand(0.35, 0.75)) * (4.4 / (n + 2.4))); }
        for (const h of holes) {
          if (!h.kind) { h.out = 0; continue; } h.t += dt;
          if (h.hit) { h.hit += dt; h.out = Math.max(0, 1 - h.hit * 3.4); if (h.out <= 0) h.kind = null; } else { h.out = Math.min(1, h.t / 0.22, Math.max(0, (h.life - h.t) / 0.22)); if (h.t > h.life) h.kind = null; }
        }
        for (const s of all) {
          s.cd -= dt; s.swing -= dt; s.dizzy -= dt; s.sq = damp(s.sq, 0, 9, dt);
          if (s.dizzy > 0) { s.vx = damp(s.vx, 0, 6, dt); s.vy = damp(s.vy, 0, 6, dt); s.moving = false; } else { topdown(s, s.p.input, dt, { speed: 520, accel: 13 }); if (s.p.input.aPressed && s.cd <= 0) hit(s); }
        }
        separate(all, 36, 0.4); for (const s of all) { s.x = clamp(s.x, 130, 1790); s.y = clamp(s.y, 330, 1000); }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; inp.a = false;
        if (s.goal && (!s.goal.kind || s.goal.hit)) { s.goal = null; s.think = Math.min(s.think, ctx.rand(0.1, 0.35)); }
        if (!s.goal && s.think <= 0) {
          s.think = ctx.rand(0.25, 0.5); let best = 900; for (const h of holes) { if (!h.kind || h.hit || h.t < 0.3) continue; if (h.kind === 'amigo' && ctx.rand() > 0.07) continue; const d = Math.hypot(h.x - s.x, h.y - s.y) + ctx.rand(220); if (d < best) { best = d; s.goal = h; } }
          s.react = ctx.rand(0.05, 0.3); if (!s.goal) { s.tx = ctx.rand(400, 1500); s.ty = ctx.rand(430, 900); }
        }
        const h = s.goal; if (h) { const side = s.x < h.x ? -1 : 1; steer(inp, s, h.x + side * 80, h.y + 6, 24); if (Math.hypot(h.x - s.x, h.y - s.y) < 108) { s.react -= dt; if (s.react <= 0 && s.cd <= 0) { inp.a = true; s.react = ctx.rand(0.05, 0.2); } } } else steer(inp, s, s.tx, s.ty, 40);
      },
      draw(g) {
        art.background(g, 'floresta', ctx.time); g.drawImage(yard, 0, 0);
        for (const h of holes) if (h.kind && h.out > 0) {
          const pic = pics[h.kind]; const k = fx.ease.out(h.out); const vis = 176 * k; const sq = h.hit ? 1.25 : 1; const j = h.hit ? 0 : Math.sin(ctx.time * 9 + h.x) * 3; const w = 158 * sq;
          g.drawImage(pic, 0, 0, 180, 200 * k, h.x - w / 2 + j, h.y + 10 - vis, w, vis);
          g.fillStyle = '#8a5a3a'; g.beginPath(); g.ellipse(h.x, h.y + 4, 84, 32, 0, 0.12, Math.PI - 0.12); g.ellipse(h.x, h.y + 1, 72, 13, 0, Math.PI - 0.12, 0.12, true); g.fill(); // borda da frente
          if (h.kind === 'ouro' && !h.hit) art.text(g, '+3', h.x + 74, h.y - 150, 44, { color: '#ffd84d' });
        }
        order.sort((a, b) => a.y - b.y);
        for (const s of order) {
          g.fillStyle = s.p.color; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(s.x, s.y + 28, 50, 18, 0, 0, 7); g.fill(); g.globalAlpha = 1;
          art.player(g, s.p, s.x, s.y + 32, { size: 118, face: s.face, anim: s.dizzy > 0 ? 'hit' : s.swing > 0 ? 'push' : s.moving ? 'run' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.12, sy: 1 - s.sq * 0.12 });
          const a = s.swing > 0 ? (0.28 - s.swing) / 0.28 : 0; g.save(); g.translate(s.x + s.face * 40, s.y - 4); g.scale(s.face, 1); g.rotate(s.swing > 0 ? -0.5 + a * 2.3 : 0.75 + Math.sin(ctx.time * 5 + s.wob) * 0.06); // almofada
          g.fillStyle = '#a8703c'; g.beginPath(); g.roundRect(-6, -44, 12, 56, 6); g.fill(); g.fillStyle = s.p.color; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.roundRect(-34, -92, 68, 52, 20); g.fill(); g.stroke(); g.restore();
        }
        for (const s of order) art.nameTag(g, s.p, s.x, s.y - 90);
      },
    };
  },
};
