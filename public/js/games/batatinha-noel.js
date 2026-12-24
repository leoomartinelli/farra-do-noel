// Batatinha frita 1, 2, 3 com o Papai Noel gigante: ande de costas, congele quando ele virar.
import { damp } from '../core/kit.js';
import { contorno } from './apoio/corridas.js';

const X0 = 330; const X1 = 1480; const NX = 1700; const NY = 1010;

export default {
  id: 'batatinha-noel', name: 'Batatinha Noel 1, 2, 3', emoji: '🎅',
  desc: 'Ande de fininho. Noel virou? Solte o botão!', howto: 'Segure para andar, solte para parar',
  category: 'corrida', win: 'race', duration: 50, minPlayers: 1,
  controls: { kind: 'button', a: 'Segure para andar' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const gap = Math.min(150, 800 / n); const y0 = 640 - (gap * (n - 1)) / 2 + 24;
    const list = ctx.players.map((p, i) => ({ p, i, x: X0, y: y0 + i * gap, v: 0, stun: 0, back: 0, caught: false, react: 0.2, eager: ctx.rand(0.9, 1), rest: 0, fear: false }));
    const by = new Map(list.map((s) => [s.p, s]));
    // canta -> vira -> olha -> volta
    let ph = 'canta'; let t = 0; let len = 2.6; let word = 0; let turn = 0; let peek = -1; let turns = 0; let alarm = 0;
    const WORDS = ['Batatinha...', 'UM...', 'DOIS...', 'TRÊS!'];
    const song = () => { ph = 'canta'; t = 0; word = 0; const k = Math.max(0.55, 1 - turns * 0.05); len = ctx.rand(1.5, 3.7) * k + 0.25; peek = turns > 1 && Math.random() < 0.35 ? len * 0.62 : -1; for (const s of list) { s.caught = false; s.react = Math.random() < 0.2 ? ctx.rand(0.36, 0.6) : ctx.rand(-0.1, 0.27); s.rest = ctx.rand(0.1, 0.5); s.fear = Math.random() < 0.3; } };
    song(); len = 2.8;
    const wAt = () => (t > len - 0.45 ? 3 : t > len * 0.62 ? 2 : t > len * 0.36 ? 1 : 0);

    const noel = (front) => art.layer(460, 640, (g) => {
      const c = 230; const dark = '#b3203a'; const red = '#e0384f';
      g.fillStyle = '#3b2a35'; g.beginPath(); g.roundRect(c - 118, 560, 104, 62, 24); g.roundRect(c + 14, 560, 104, 62, 24); g.fill();
      g.fillStyle = dark; g.beginPath(); g.roundRect(c - 100, 480, 88, 110, 24); g.roundRect(c + 12, 480, 88, 110, 24); g.fill();
      g.fillStyle = dark; g.beginPath(); g.ellipse(c - 158, 380, 46, 104, 0.35, 0, 7); g.ellipse(c + 158, 380, 46, 104, -0.35, 0, 7); g.fill();
      g.fillStyle = '#2f9e6e'; g.beginPath(); g.arc(c - 184, 468, 38, 0, 7); g.arc(c + 184, 468, 38, 0, 7); g.fill();
      g.fillStyle = red; g.beginPath(); g.ellipse(c, 410, 168, 168, 0, 0, 7); g.fill();
      g.fillStyle = '#3b2a35'; g.beginPath(); g.roundRect(c - 164, 432, 328, 42, 12); g.fill();
      if (front) { g.fillStyle = '#fff'; g.fillRect(c - 18, 258, 36, 176); g.fillStyle = '#ffd84d'; g.beginPath(); g.roundRect(c - 36, 424, 72, 58, 12); g.fill(); g.fillStyle = '#3b2a35'; g.fillRect(c - 18, 440, 36, 26); } else { g.fillStyle = '#b98348'; g.beginPath(); g.ellipse(c, 360, 92, 104, 0, 0, 7); g.fill(); g.fillStyle = '#d8a463'; g.beginPath(); g.ellipse(c - 14, 346, 66, 80, 0, 0, 7); g.fill(); g.fillStyle = '#e23e57'; g.fillRect(c - 60, 262, 120, 16); }
      g.fillStyle = front ? '#ffd9bf' : '#fff'; g.beginPath(); g.arc(c, 190, 112, 0, 7); g.fill();
      if (front) {
        g.fillStyle = '#fff'; g.beginPath(); g.arc(c - 74, 230, 48, 0, 7); g.arc(c + 74, 230, 48, 0, 7); g.arc(c - 36, 276, 54, 0, 7); g.arc(c + 36, 276, 54, 0, 7); g.arc(c, 300, 48, 0, 7); g.fill();
        g.beginPath(); g.arc(c - 38, 168, 30, 0, 7); g.arc(c + 38, 168, 30, 0, 7); g.fill();
        g.fillStyle = '#2a1a2e'; g.beginPath(); g.arc(c - 44, 172, 14, 0, 7); g.arc(c + 32, 172, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(c - 48, 166, 5, 0, 7); g.arc(c + 28, 166, 5, 0, 7); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(c - 72, 122); g.lineTo(c - 20, 138); g.moveTo(c + 72, 122); g.lineTo(c + 20, 138); g.stroke();
        g.fillStyle = '#ff9a8d'; g.beginPath(); g.arc(c, 208, 24, 0, 7); g.fill();
        g.fillStyle = '#a3243b'; g.beginPath(); g.ellipse(c, 258, 22, 15, 0, 0, 7); g.fill();
      } else { for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(c + k * 44, 262 - Math.abs(k) * 12, 34, 0, 7); g.fill(); } g.strokeStyle = '#d3dcec'; g.lineWidth = 7; g.lineCap = 'round'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(c + k * 34, 160); g.quadraticCurveTo(c + k * 46, 210, c + k * 40, 262); g.stroke(); } }
      g.fillStyle = red; g.beginPath(); g.moveTo(c - 116, 130); g.quadraticCurveTo(c - 60, -10, c + 70, 20); g.quadraticCurveTo(c + 130, 60, c + 116, 130); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(c - 130, 104, 260, 44, 22); g.fill(); g.beginPath(); g.arc(c + 102, 52, 30, 0, 7); g.fill();
    });
    const front = contorno(art, noel(true), 7); const back = contorno(art, noel(false), 7);
    const scene = art.layer(1920, 1080, (g) => {
      art.background(g, 'vila', 0);
      g.fillStyle = '#eef7ff'; g.beginPath(); g.roundRect(-40, y0 - gap * 0.5 - 52, 2000, 1200, 40); g.fill();
      for (const s of list) {
        g.fillStyle = s.i % 2 ? '#e3f0fb' : '#d6e8f7'; g.fillRect(0, s.y - gap * 0.5 + 10, 1920, gap);
        g.fillStyle = s.p.color; g.globalAlpha = 0.85; g.beginPath(); g.roundRect(-20, s.y - gap * 0.5 + 16, 262, gap - 12, 20); g.fill(); g.globalAlpha = 1;
      }
      const top = y0 - gap * 0.5 + 10; const h = gap * n;
      for (let y = 0; y < h; y += 22) { g.fillStyle = (y / 22) % 2 ? '#fff' : '#e23e57'; g.fillRect(X1 - 6, top + y, 26, Math.min(22, h - y)); }
    });
    return {
      update(dt) {
        t += dt; alarm -= dt;
        if (ph === 'canta') {
          turn = damp(turn, peek > 0 && t > peek && t < peek + 0.28 ? 0.42 : 0, 16, dt);
          const w = wAt(); if (w !== word) { word = w; sfx(w === 3 ? 'sino' : 'tambor'); }
          if (t >= len) { ph = 'vira'; t = 0; sfx('whoosh'); }
        } else if (ph === 'vira') { turn = Math.min(1, t / 0.18); if (t > 0.3) { ph = 'olha'; t = 0; len = ctx.rand(1.2, 1.9); for (const s of list) s.look = 0; } } else if (ph === 'olha') { turn = 1; if (t > len) { ph = 'volta'; t = 0; } } else { turn = Math.max(0, 1 - t / 0.2); if (t > 0.25) { turns++; song(); } }
        for (const s of list) {
          if (ctx.isDone(s.p)) { s.v = 0; continue; }
          s.stun -= dt;
          if (s.back > 0) { const k = Math.min(s.back, 620 * dt); s.x = Math.max(X0, s.x - k); s.back -= k; if (Math.random() < dt * 25) fx.trail(s.x + 30, s.y, '#fff'); }
          const go = s.p.input.a && s.stun <= 0; s.v = damp(s.v, go ? 112 : 0, go ? 9 : 18, dt); s.x += s.v * dt;
          if (go && Math.random() < dt * 5) fx.trail(s.x - 20, s.y, '#ffffff');
          if (ph === 'olha' && !s.caught && s.stun <= 0 && s.p.input.a) {
            s.caught = true; s.stun = 1.1; s.back = 270; s.v = 0; alarm = 0.5; sfx('erro'); ctx.vibrate(s.p, 180); fx.shake(5, 0.15); fx.float('Te vi!', s.x, s.y - 120, '#ff5a5a'); fx.ring(s.x, s.y - 50, '#ff5a5a', 80);
          }
          ctx.setProgress(s.p, s.x);
          if (s.x >= X1) { ctx.finish(s.p); fx.burst(s.x, s.y - 60, { type: 'confete', colors: art.COLORS, count: 40 }); }
        }
      },
      bot(p, inp) {
        const s = by.get(p); inp.x = 0; inp.y = 0;
        if (ph === 'canta') inp.a = t > s.rest && !(s.fear && word === 3 && t > len - 0.2);
        else if (ph === 'vira') inp.a = inp.a && t < 0.12 + s.react; else if (ph === 'olha') inp.a = inp.a && t + 0.3 < 0.12 + s.react; else inp.a = false;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        if (turn > 0.5) { // olhar do Noel: faixa clara suave
          const a = (turn - 0.5) * 2; const top = y0 - gap / 2 + 10; g.fillStyle = alarm > 0 ? '#ff8f8f' : '#ffe58a'; g.globalAlpha = 0.34 * a;
          g.beginPath(); g.moveTo(NX - 40, NY - 420); g.lineTo(X1, top); g.lineTo(242, top); g.lineTo(242, top + gap * n); g.lineTo(X1, top + gap * n); g.closePath(); g.fill(); g.globalAlpha = 1;
        }
        const k = Math.cos(turn * Math.PI); const img = k > 0 ? back : front; const bob = ph === 'canta' ? Math.sin(ctx.time * 7) * 6 : 0;
        const w = 460 * 0.92 * Math.max(0.12, Math.abs(k)); const h = 640 * 0.92 + bob;
        art.shadow(g, NX, NY, 330); g.drawImage(img, NX - w / 2, NY - h, w, h);
        // balão da cantiga
        const loud = ph === 'olha' || ph === 'vira'; const msg = loud ? 'PARADO!' : ph === 'volta' ? 'Hmm...' : WORDS[wAt()];
        art.panel(g, 1320, 176, 400, 104, 40, loud ? '#e23e57' : '#ffffff'); g.beginPath(); g.moveTo(1590, 276); g.lineTo(1650, 276); g.lineTo(1660, 330); g.fill();
        art.text(g, msg, 1520, 230, 58, { color: loud ? '#fff' : '#3b1d4a', stroke: null });
        for (const s of list) {
          art.text(g, s.p.name, 122, s.y - gap * 0.02 + 8, Math.min(40, gap * 0.3), { color: '#fff' });
          const done = ctx.isDone(s.p); const sz = Math.min(120, gap * 0.92); const go = s.v > 25;
          art.player(g, s.p, s.x, s.y + gap * 0.32, { size: sz, face: 1, anim: done ? 'win' : s.stun > 0 ? 'hit' : go ? 'run' : ph === 'olha' || ph === 'vira' ? 'frozen' : 'idle', t: go ? ctx.time * 0.8 : ctx.time, angle: s.back > 0 ? -0.25 : go ? Math.sin(ctx.time * 9) * 0.05 : 0 });
        }
      },
    };
  },
};
