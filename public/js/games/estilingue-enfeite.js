// Barraca de tiro: a mira balança, segurar trava a mira e carrega a força, soltar atira.
import { damp, sweep, clamp } from '../core/kit.js';

const GY = 960; const OY = GY - 122; // altura da mão com o estilingue, acima da cabeça
const G = 950; const FLOOR = 985;
// lugares na árvore (x relativo ao centro, y) com folga para não encostar
const SPOTS = [[-60, 330], [70, 390], [-120, 460], [20, 500], [150, 520], [-190, 580], [-60, 610], [95, 640], [225, 660], [-255, 720], [-120, 745], [20, 755], [165, 770], [290, 790]];
const KIND = [{ v: 1, r: 50, c: '#ffffff' }, { v: 2, r: 42, c: '#9fe8ff' }, { v: 3, r: 36, c: '#ffd84d' }];

export default {
  id: 'estilingue-enfeite', name: 'Estilingue de Enfeite', emoji: '🎯',
  desc: 'Pendure enfeites acertando os alvos da árvore!', howto: 'Segure para dar força, solte para atirar',
  category: 'habilidade', win: 'score', duration: 40, minPlayers: 1,
  controls: { kind: 'button', a: 'Segure e solte' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const places = ctx.shuffle(ctx.players.map((_, i) => i));
    const all = ctx.players.map((p, i) => { const k = places[i]; const x = n === 1 ? 480 : 200 + (1520 * k) / (n - 1); const tx = 960 + (x - 960) * 0.12; return { p, x, base: Math.atan2(-520, tx - x + (Math.abs(x - 960) < 20 ? 60 : 0)), ph: ctx.rand(6), ang: -1.57, load: false, pw: 0, dir: 1, cd: 0, sq: 0, wait: ctx.rand(0.4, 1), rel: 0, happy: 0 }; });
    const targets = []; const shots = []; const hung = []; let sleigh = null; let nextSleigh = 9; let dbl = false; let lastHit = null;
    const free = () => ctx.shuffle(SPOTS.map((_, i) => i)).find((i) => !targets.some((t) => t.i === i));
    const add = () => { const i = free(); if (i === undefined) return; const r = ctx.rand(); targets.push({ i, k: r < 0.45 ? 0 : r < 0.8 ? 1 : 2, x: 960 + SPOTS[i][0], y: SPOTS[i][1], ox: 960 + SPOTS[i][0], t: 0, life: ctx.rand(7, 13), dead: false }); };
    const want = Math.min(9, 5 + n); for (let i = 0; i < want; i++) add();
    const tree = art.layer(1000, 900, (g) => {
      g.fillStyle = '#8a5a35'; g.beginPath(); g.roundRect(450, 720, 100, 160, 14); g.fill();
      const lay = (y0, y1, w, c, d) => { g.fillStyle = d; g.beginPath(); g.moveTo(500, y0); g.lineTo(500 + w, y1); const m = 8; for (let i = 0; i < m; i++) { const x = 500 + w - (2 * w * (i + 0.5)) / m; g.quadraticCurveTo(x, y1 + 46, 500 + w - (2 * w * (i + 1)) / m, y1); } g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(500, y0); g.lineTo(500 + w * 0.92, y1 - 8); for (let i = 0; i < m; i++) { const ww = w * 0.92; const x = 500 + ww - (2 * ww * (i + 0.5)) / m; g.quadraticCurveTo(x, y1 + 26, 500 + ww - (2 * ww * (i + 1)) / m, y1 - 8); } g.closePath(); g.fill(); };
      lay(330, 740, 420, '#2f9e62', '#1d7447'); lay(190, 560, 330, '#37b070', '#238352'); lay(50, 370, 230, '#46c482', '#2c955f');
      g.strokeStyle = '#ffe08a'; g.lineWidth = 7; for (const [y, w, d] of [[300, 165, 46], [470, 250, 60], [650, 330, 70]]) { g.beginPath(); g.moveTo(500 - w, y); g.quadraticCurveTo(500, y + d * 2, 500 + w, y); g.stroke(); }
    });
    const v0 = (pw) => 640 + 620 * pw;
    return {
      update(dt) {
        if (!dbl && ctx.timeLeft < 10) { dbl = true; ctx.say('Pontos em dobro!'); sfx('sino'); }
        const m = dbl ? 2 : 1;
        for (const t of targets) { t.t += dt; t.life -= dt; if (t.life < 0) t.dead = true; t.x = t.ox + (t.k === 2 ? Math.sin(t.t * 1.7) * 34 : 0); }
        sweep(targets, (t) => t.dead); if (targets.length < want) add();
        nextSleigh -= dt; if (!sleigh && nextSleigh < 0) { const d = ctx.rand() < 0.5 ? 1 : -1; sleigh = { x: d > 0 ? -150 : 2070, d, y: 250, t: 0 }; sfx('sino'); }
        if (sleigh) { sleigh.t += dt; sleigh.x += sleigh.d * 330 * dt; sleigh.y = 240 + Math.sin(sleigh.t * 3) * 22; if (sleigh.x < -200 || sleigh.x > 2120) { sleigh = null; nextSleigh = dbl ? 1 : ctx.rand(5, 8); } }
        for (const s of all) {
          s.cd -= dt; s.happy -= dt; s.sq = damp(s.sq, 0, 9, dt); const inp = s.p.input;
          if (!s.load) { s.ang = s.base + Math.sin(ctx.time * 1.9 + s.ph) * 0.42; if (s.cd <= 0 && inp.aPressed) { s.load = true; s.pw = 0; s.dir = 1; sfx('clique'); } } else {
            s.pw += s.dir * dt / 0.95; if (s.pw > 1) { s.pw = 1; s.dir = -1; } else if (s.pw < 0) { s.pw = 0; s.dir = 1; }
            if (!inp.a) { s.load = false; s.cd = 0.45; s.sq = 1; const v = v0(s.pw); shots.push({ s, x: s.x, y: OY, vx: Math.cos(s.ang) * v, vy: Math.sin(s.ang) * v, dead: false }); sfx('whoosh'); }
          }
        }
        for (const b of shots) {
          b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > FLOOR || b.x < -50 || b.x > 1970) { b.dead = true; if (b.y > FLOOR) fx.burst(b.x, FLOOR, { type: 'neve', count: 6 }); continue; }
          if (sleigh && Math.abs(b.x - sleigh.x) < 120 && Math.abs(b.y - sleigh.y) < 75) { b.dead = true; b.s.happy = 0.9; ctx.addScore(b.s.p, 5 * m, sleigh.x, sleigh.y); fx.burst(sleigh.x, sleigh.y, { type: 'confete', count: 34, colors: [b.s.p.color, '#fff', '#ffd84d'] }); sfx('vence'); ctx.vibrate(b.s.p, 200); continue; }
          for (const t of targets) if (!t.dead && Math.hypot(b.x - t.x, b.y - t.y) < KIND[t.k].r + 24) {
            t.dead = b.dead = true; lastHit = b.s; b.s.happy = 0.7; ctx.addScore(b.s.p, KIND[t.k].v * m, t.x, t.y - 20); hung.push({ x: t.x, y: t.y, c: b.s.p.color, t: 0 }); if (hung.length > 60) hung.shift();
            fx.burst(t.x, t.y, { type: 'estrela', color: b.s.p.color, count: 16 }); fx.ring(t.x, t.y, b.s.p.color, 90); sfx(t.k === 2 ? 'certo' : 'ponto'); ctx.vibrate(b.s.p, 60); break;
          }
        }
        for (const h of hung) h.t += dt;
        sweep(shots, (b) => b.dead);
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.wait -= dt;
        if (!s.load) { inp.a = false; if (s.wait <= 0 && s.cd <= 0) { inp.a = true; s.wait = 0; let best = 1e9; s.rel = 0.5; // escolhe a força mais promissora para o ângulo atual
          for (let q = 0; q <= 10; q++) { const v = v0(q / 10); for (let t = 0.2; t < 1.7; t += 0.06) { const x = s.x + Math.cos(s.ang) * v * t; const y = OY + Math.sin(s.ang) * v * t + (G * t * t) / 2; for (const o of targets) { const d = Math.hypot(x - o.x, y - o.y) - o.k * 14; if (d < best) { best = d; s.rel = q / 10; } } } }
          if (best > 90 && ctx.rand() < 0.75) { inp.a = false; s.wait = 0.15; return; }
          s.rel = clamp(s.rel + ctx.rand(-0.16, 0.16), 0.05, 0.97); } } else if (s.pw >= s.rel) { inp.a = false; s.wait = ctx.rand(0.5, 1.3); } else inp.a = true;
      },
      draw(g) {
        art.background(g, 'vila', ctx.time); g.fillStyle = '#f3fbff'; g.beginPath(); g.ellipse(960, 1090, 1250, 190, 0, 0, 7); g.fill();
        g.drawImage(tree, 460, 130); art.prop(g, 'estrela', 960, 190, 96, { angle: Math.sin(ctx.time) * 0.12 });
        for (const h of hung) { const k = Math.min(1, h.t * 5); g.fillStyle = h.c; g.beginPath(); g.arc(h.x, h.y, 17 * k, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(h.x - 5, h.y - 6, 5 * k, 0, 7); g.fill(); }
        for (const t of targets) {
          const k = KIND[t.k]; const r = k.r * fx.ease.back(Math.min(1, t.t * 4)) * (t.life < 0.3 ? Math.max(0, t.life / 0.3) : 1); if (r < 3) continue;
          g.fillStyle = '#e23e57'; g.beginPath(); g.arc(t.x, t.y, r, 0, 7); g.fill(); g.fillStyle = k.c; g.beginPath(); g.arc(t.x, t.y, r * 0.76, 0, 7); g.fill();
          art.text(g, k.v * (dbl ? 2 : 1), t.x, t.y + 2, 42, { color: '#c22a45', stroke: null });
        }
        if (sleigh) { g.save(); g.translate(sleigh.x, sleigh.y); g.scale(sleigh.d, 1); art.prop(g, 'treno', 0, 0, 200); g.restore(); art.text(g, `+${dbl ? 10 : 5}`, sleigh.x, sleigh.y - 88, 48, { color: '#ffd84d' }); }
        for (const s of all) {
          const px = s.x; const py = OY; const v = v0(s.load ? s.pw : 0.45); // pontinhos do começo do voo
          for (let i = 1; i <= (s.load ? 9 : 5); i++) { const t = i * 0.055; g.globalAlpha = 1 - i * 0.085; g.fillStyle = '#fff'; g.beginPath(); g.arc(px + Math.cos(s.ang) * v * t, py + Math.sin(s.ang) * v * t + (G * t * t) / 2, 12 - i * 0.6, 0, 7); g.fill(); g.fillStyle = s.p.color; g.beginPath(); g.arc(px + Math.cos(s.ang) * v * t, py + Math.sin(s.ang) * v * t + (G * t * t) / 2, 8 - i * 0.5, 0, 7); g.fill(); } g.globalAlpha = 1;
          art.player(g, s.p, s.x, GY + 40, { size: 122, face: Math.cos(s.ang) < 0 ? -1 : 1, anim: s.happy > 0 ? 'win' : s.load ? 'push' : 'idle', t: ctx.time + s.ph, sx: 1 + s.sq * 0.15 + (s.load ? s.pw * 0.1 : 0), sy: 1 - s.sq * 0.12 - (s.load ? s.pw * 0.1 : 0) });
          // estilingue
          const back = s.load ? 18 + s.pw * 42 : 12; const fx1 = px + Math.cos(s.ang) * 34; const fy1 = py + Math.sin(s.ang) * 34; const nx = -Math.sin(s.ang) * 26; const ny = Math.cos(s.ang) * 26; const bx = px - Math.cos(s.ang) * back; const by = py - Math.sin(s.ang) * back;
          g.lineCap = 'round'; g.strokeStyle = '#7a4a26'; g.lineWidth = 13; g.beginPath(); g.moveTo(px, py + 58); g.lineTo(px, py + 14); g.moveTo(fx1 + nx, fy1 + ny); g.quadraticCurveTo(px, py + 20, px, py + 14); g.quadraticCurveTo(px, py + 20, fx1 - nx, fy1 - ny); g.stroke();
          g.strokeStyle = '#ffb3bd'; g.lineWidth = 6; g.beginPath(); g.moveTo(fx1 + nx, fy1 + ny); g.lineTo(bx, by); g.lineTo(fx1 - nx, fy1 - ny); g.stroke();
          if (s.cd <= 0) { g.fillStyle = s.p.color; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(bx, by, 17, 0, 7); g.fill(); g.stroke(); }
          if (s.load) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(s.x + 62, GY - 88, 28, 130, 14); g.fill(); g.fillStyle = s.pw > 0.8 ? '#ff5a5f' : s.p.color; const h = 118 * s.pw; g.beginPath(); g.roundRect(s.x + 68, GY + 36 - h, 16, h, 8); g.fill(); }
          art.text(g, n > 6 ? s.p.name : `${s.p.name}  ${ctx.score(s.p)}`, s.x, GY + 78, n > 6 ? 28 : 36, { color: s.p.color });
        }
        for (const b of shots) { g.fillStyle = b.s.p.color; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(b.x, b.y, 22, 0, 7); g.fill(); g.stroke(); }
      },
    };
  },
};
