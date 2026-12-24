// Voo do Anjinho: todos juntos, um botão para bater asas entre velas e enfeites. A auréola salva uma batida.
import { clamp, sweep } from '../core/kit.js';

const GRAV = 1750; const FLAP = 590; const TOP = 150; const LOW = 985; const R = 30; const HW = 52;

/** desenho em camada com contorno escuro, no mesmo traço dos personagens */
function inked(art, w, h, draw, r = 5) {
  const c = art.layer(w, h, draw);
  const ink = art.layer(w, h, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#43265f'; g.fillRect(0, 0, w, h); });
  return art.layer(w, h, (g) => { for (let i = 0; i < 16; i++) g.drawImage(ink, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); g.drawImage(c, 0, 0); });
}

export default {
  id: 'voo-do-anjinho',
  name: 'Voo do Anjinho',
  emoji: '👼',
  desc: 'Bata as asas e passe entre as velas!',
  howto: 'Toque para bater asas',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 45,
  minPlayers: 1,
  controls: { kind: 'button', a: 'BATER ASAS' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const step = n > 4 ? 135 : 160;
    const all = ctx.players.map((p, i) => ({ p, x: 300 + i * step, y: 480 + (i % 2) * 70, v: -200, halo: true, inv: 0, wing: 0, out: 0, tap: 0, err: 0, ob: null, lag: 0 }));
    const obs = []; let next = 1000; let dist = 0; let lastC = 560; let count = 0;
    const candle = inked(art, 150, 900, (g) => {
      const l = g.createLinearGradient(22, 0, 128, 0); l.addColorStop(0, '#fff3dd'); l.addColorStop(0.55, '#ffe2b8'); l.addColorStop(1, '#eab98a'); g.fillStyle = l; g.beginPath(); g.roundRect(23, 60, 104, 860, 22); g.fill();
      g.fillStyle = '#e2475a'; for (let y = 190; y < 900; y += 150) { g.beginPath(); g.moveTo(23, y + 50); g.lineTo(127, y); g.lineTo(127, y + 48); g.lineTo(23, y + 98); g.fill(); }
      g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(15, 56, 120, 34, 17); g.fill(); for (const [x, h] of [[24, 60], [58, 36], [100, 74]]) { g.beginPath(); g.roundRect(x, 66, 22, h, 11); g.fill(); }
      g.strokeStyle = '#59402f'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(75, 56); g.lineTo(75, 38); g.stroke();
    });
    const garland = inked(art, 150, 900, (g) => { // guirlanda pendurada (de cima para baixo)
      g.fillStyle = '#20804e'; for (let y = 0; y < 850; y += 34) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(75 + s * 22, y, 38, 22, s * 0.5, 0, 7); g.fill(); } } g.fillStyle = '#35ab6b'; for (let y = 12; y < 840; y += 34) { g.beginPath(); g.ellipse(75, y, 34, 15, 0, 0, 7); g.fill(); }
      const c = ['#ff5a5f', '#ffd84d', '#6ac8ff']; for (let i = 0; i < 13; i++) { g.fillStyle = c[i % 3]; g.beginPath(); g.arc(75 + (i % 2 ? 24 : -24), 30 + i * 62, 13, 0, 7); g.fill(); }
      g.fillStyle = '#e8453c'; g.beginPath(); g.arc(75, 841, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(60, 823, 13, 18, 0.5, 0, 7); g.fill();
    });
    const wing = art.layer(90, 70, (g) => { g.fillStyle = '#fff'; g.strokeStyle = '#c9d8f2'; g.lineWidth = 4; for (const [x, y, w, h, a] of [[40, 24, 38, 15, -0.35], [44, 38, 32, 13, -0.05], [50, 50, 24, 11, 0.3]]) { g.beginPath(); g.ellipse(x, y, w, h, a, 0, 7); g.fill(); g.stroke(); } });
    const cloud = art.layer(2100, 130, (g) => { g.fillStyle = '#eef5ff'; for (let x = 0; x <= 2100; x += 75) { g.beginPath(); g.arc(x, 78 + Math.sin(x) * 12, 62, 0, 7); g.fill(); } g.fillRect(0, 80, 2100, 60); });
    const speed = () => 335 + ctx.time * 8.5;
    function hit(s, kind) {
      if (s.inv > 0 || ctx.time < 3.5) return; ctx.vibrate(s.p, 140);
      if (s.halo) { s.halo = false; s.inv = 1.7; sfx('bate'); fx.burst(s.x, s.y - 50, { type: 'estrela', color: '#ffe27a', count: 16 }); fx.float('Ai, a auréola!', s.x, s.y - 80, s.p.color); } else { ctx.eliminate(s.p); sfx('cai'); fx.burst(s.x, s.y, { type: 'neve', color: '#ffffff', count: 26 }); s.v = -500; }
    }
    return {
      update(dt) {
        const v = speed(); dist += v * dt; next -= v * dt;
        if (next <= 0) {
          count++; const gap = Math.max(235, 425 - ctx.time * 5.2); const reach = Math.min(300, 170 + ctx.time * 5);
          const c = clamp(lastC + ctx.rand(-reach, reach), TOP + gap / 2 + 60, LOW - gap / 2 - 110); lastC = c; const move = ctx.time > 18 && Math.random() < 0.35 ? ctx.rand(35, 65) : 0;
          obs.push({ x: 2020, c, gap, move, ph: ctx.rand(6), y: c, seen: new Set() }); next = Math.max(500, 700 - ctx.time * 5);
        }
        for (const o of obs) { o.x -= v * dt; o.y = o.c + Math.sin(ctx.time * 1.8 + o.ph) * o.move; } sweep(obs, (o) => o.x < -120);
        for (const s of all) {
          s.inv -= dt; s.wing = Math.max(0, s.wing - dt * 4);
          if (ctx.isOut(s.p)) { s.out += dt; s.v += GRAV * dt; s.y += s.v * dt; s.x -= v * 0.5 * dt; continue; }
          if (s.p.input.aPressed) { s.v = -FLAP; s.wing = 1; sfx('pulo'); fx.trail(s.x - 30, s.y + 20, '#ffffff'); }
          s.v = Math.min(s.v + GRAV * dt, 900); s.y += s.v * dt;
          if (s.y < TOP + 20) { s.y = TOP + 20; s.v = Math.max(0, s.v); }
          if (s.y > LOW - 20) { s.y = LOW - 20; s.v = -FLAP * 1.15; hit(s); }
          for (const o of obs) {
            const dx = Math.abs(o.x - s.x); if (dx < HW + R - 8 && Math.abs(s.y - o.y) > o.gap / 2 - R + 6) hit(s);
            if (o.x < s.x - HW && !o.seen.has(s)) { o.seen.add(s); if (ctx.active(s.p)) ctx.addScore(s.p, 1); }
          }
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.tap -= dt; inp.a = s.tap > 0;
        let o = null; for (const q of obs) if (q.x > s.x - HW - R && (!o || q.x < o.x)) o = q;
        if (o !== s.ob) { s.ob = o; const e = 26 + ctx.time * 1.5; s.err = ctx.rand(-e, e) + (Math.random() < 0.13 ? ctx.rand(-110, 110) : 0); }
        const aim = (o && o.x - s.x < 750 ? o.y : 560) + 48 + s.err; if (s.y > aim && s.v > -120 && s.tap < -0.07) s.tap = 0.06;
      },
      draw(g) {
        art.background(g, 'noite', ctx.time);
        for (const o of obs) {
          const up = o.y - o.gap / 2; const lo = o.y + o.gap / 2;
          g.drawImage(garland, 0, 896 - up, 150, up, o.x - 75, 0, 150, up);
          const f = 1 + Math.sin(ctx.time * 11 + o.ph) * 0.12; g.fillStyle = 'rgba(255,200,90,.25)'; g.beginPath(); g.arc(o.x, lo + 12, 46 * f, 0, 7); g.fill();
          const h = 1080 - lo + 50; g.drawImage(candle, 0, 0, 150, Math.min(900, h), o.x - 75, lo + 2, 150, Math.min(900, h));
          g.fillStyle = '#ff9a2e'; g.beginPath(); g.ellipse(o.x, lo + 22, 13, 24 * f, 0, 0, 7); g.fill(); g.fillStyle = '#fff2a8'; g.beginPath(); g.ellipse(o.x, lo + 29, 7, 13 * f, 0, 0, 7); g.fill();
        }
        g.drawImage(cloud, -((dist * 1) % 75), LOW - 20);
        for (const s of all) {
          if (s.out > 1.6) continue; const w = s.out ? 0.4 : s.wing; const a = clamp(s.v / 2600, -0.25, 0.3);
          const blink = s.inv > 0 && Math.sin(ctx.time * 24) > 0 ? 0.55 : 1; g.save(); g.globalAlpha = blink; g.translate(s.x, s.y); g.rotate(s.out ? s.out * 8 : a);
          for (const d of [-1, 1]) { g.save(); g.translate(d * 14, 4); g.scale(-d, 1); g.rotate(-0.55 + w * 1.1 + Math.sin(ctx.time * 7) * 0.08); g.drawImage(wing, -82, -46, 90, 70); g.restore(); }
          art.player(g, s.p, 0, 46, { size: 104, anim: s.out ? 'hit' : s.v < 0 ? 'jump' : 'fall', t: ctx.time, shadow: false, alpha: blink });
          if (s.halo) { g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.beginPath(); g.ellipse(0, -68, 28, 9, 0, 0, 7); g.stroke(); g.strokeStyle = '#fff6c9'; g.lineWidth = 3; g.stroke(); }
          g.restore();
        }
        for (const s of all) if (!s.out) art.nameTag(g, s.p, s.x, s.y - 82);
      },
    };
  },
};
