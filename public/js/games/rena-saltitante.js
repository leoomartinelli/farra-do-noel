// Corrida automática em raias: um botão, pule cercas, pegue cenouras e corra por baixo dos arcos.
import { clamp, damp } from '../core/kit.js';
import { contorno, criaRena } from './apoio/corridas.js';

export default {
  id: 'rena-saltitante', name: 'Rena Saltitante', emoji: '🦌',
  desc: 'A rena corre sozinha: pule as cercas na hora certa!', howto: 'Toque para pular. Não pule no arco!',
  category: 'corrida', win: 'race', duration: 45, minPlayers: 1,
  controls: { kind: 'button', a: 'Pular' },
  create(ctx) {
    const { art, fx, sfx, W } = ctx; const n = ctx.players.length; const LEN = 16500; const FIN = LEN;
    const LH = Math.min(172, 858 / n); const top = 192 + (864 - LH * n) / 2;
    const obs = []; let x = 1500; let prev = '';
    while (x < FIN - 500) {
      const q = Math.random(); let k = x < 2800 ? 'cerca' : q < 0.44 ? 'cerca' : q < 0.62 ? 'tora' : q < 0.8 ? 'arco' : 'cenoura'; if (k === prev && k !== 'cerca') k = 'cerca'; prev = k;
      obs.push({ x, k, i: obs.length, w: k === 'tora' ? 92 : 26, down: 0 });
      if (k === 'cerca' && Math.random() < 0.28) obs.push({ x, k: 'cenoura', i: obs.length, w: 30, down: 0 });
      const v = 500 + 210 * (x / FIN); x += v * ctx.rand(1.02, 1.5) * (1.06 - 0.12 * (x / FIN));
    }
    const list = ctx.players.map((p, i) => ({ p, i, x: 300, y: top + (i + 1) * LH - 24, z: 0, vz: 0, buf: 0, slow: 0, turbo: 0, next: 0, sq: 0, lead: 0.2, skill: ctx.rand(0.66, 0.94), v: 0, sx: 300, bt: 0, plan: 0, got: -1, rena: criaRena(art, p.color) }));
    const by = new Map(list.map((s) => [s.p, s])); let cam = 0;
    const hills = art.layer(2400, 1080, (g) => { for (let r = 0; r < 14; r++) { const y = 330 - (130 + (r % 4) * 34) / 2; const px = r * 172; art.prop(g, 'pinheiro', px, y, 130 + (r % 4) * 34); if (px < 170) art.prop(g, 'pinheiro', px + 2400, y, 130 + (r % 4) * 34); } });
    const pic = (w, h, f) => contorno(art, art.layer(w, h, f), 4);
    const ALT = Math.min(124, LH - 22); // altura do arco de luzes
    const arch = art.layer(140, ALT + 30, (g) => { g.translate(70, ALT + 18); for (const x of [-52, 52]) { g.fillStyle = '#3b1d4a'; g.fillRect(x - 9, -ALT, 18, ALT + 4); for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#fff' : '#e23e57'; g.fillRect(x - 5, -ALT + k * ALT / 7, 10, ALT / 7 + 1); } } g.strokeStyle = '#3b1d4a'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(-54, -ALT); g.lineTo(54, -ALT); g.stroke(); g.strokeStyle = '#2f9e6e'; g.lineWidth = 17; g.stroke(); for (let k = 0; k < 6; k++) { g.fillStyle = ['#ffd84d', '#ff6b6b', '#7fe0ff'][k % 3]; g.beginPath(); g.arc(-50 + k * 20, -ALT + (k % 2) * 5 - 2, 6, 0, 7); g.fill(); } });
    const spr = { // obstáculos prontos em canvas
      cerca: pic(72, 66, (g) => { g.translate(36, 60); g.fillStyle = '#8a4b26'; g.fillRect(-20, -46, 10, 48); g.fillRect(12, -46, 10, 48); g.fillStyle = '#e23e57'; g.fillRect(-28, -42, 58, 13); g.fillRect(-28, -22, 58, 13); g.fillStyle = '#fff'; g.fillRect(-10, -42, 20, 13); g.fillRect(-10, -22, 20, 13); g.beginPath(); g.ellipse(-15, -47, 10, 6, 0, 0, 7); g.ellipse(17, -47, 10, 6, 0, 0, 7); g.fill(); }),
      tora: pic(108, 52, (g) => { g.translate(54, 46); g.fillStyle = '#8a4b26'; g.beginPath(); g.roundRect(-48, -36, 96, 38, 18); g.fill(); g.fillStyle = '#e6b27a'; g.beginPath(); g.ellipse(34, -17, 12, 17, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-44, -40, 76, 13, 6); g.fill(); }),
      cenoura: pic(72, 80, (g) => { g.translate(36, 40); g.rotate(0.5); g.fillStyle = '#3aa76d'; g.beginPath(); g.ellipse(-6, -24, 6, 13, -0.4, 0, 7); g.ellipse(6, -24, 6, 13, 0.4, 0, 7); g.fill(); g.fillStyle = '#ff8a2b'; g.beginPath(); g.moveTo(-15, -16); g.quadraticCurveTo(0, -24, 15, -16); g.lineTo(0, 28); g.fill(); g.strokeStyle = '#ffb673'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -8); g.lineTo(2, -6); g.moveTo(-4, 4); g.lineTo(4, 5); g.stroke(); }),
    };
    const hit = (s, o) => { o.down |= 1 << s.i; s.slow = 0.95; s.turbo = 0; sfx('bate'); ctx.vibrate(s.p, 110); fx.burst(s.sx + 40, s.y - 30, { color: o.k === 'arco' ? '#ffd84d' : '#c98850', count: 12 }); fx.shake(3, 0.1); };
    return {
      update(dt) {
        let lead = 0; for (const s of list) lead = Math.max(lead, s.x);
        for (const s of list) {
          s.sq = damp(s.sq, 0, 10, dt); s.slow -= dt; s.turbo -= dt; const done = ctx.isDone(s.p);
          const v = done ? Math.max(0, 420 - (s.x - FIN) * 0.8) : (490 + 215 * (s.x / FIN)) * (s.slow > 0 ? 0.42 : s.turbo > 0 ? 1.3 : 1) * (lead - s.x > 480 ? 1.13 : 1);
          s.v = damp(s.v, v, 7, dt); s.x += s.v * dt;
          s.buf = s.p.input.aPressed ? 0.13 : s.buf - dt;
          if (s.buf > 0 && s.z <= 0 && !done) { s.vz = 770; s.z = 0.01; s.buf = 0; s.cut = true; s.sq = 0.22; sfx('pulo'); fx.burst(s.sx - 20, s.y, { type: 'neve', color: '#fff', count: 5, speed: 140 }); }
          if (s.z > 0) { if (s.cut && !s.p.input.a && s.vz > 380) { s.vz = 520; s.cut = false; } s.z += s.vz * dt; s.vz -= 2650 * dt; if (s.z <= 0) { s.z = 0; s.sq = -0.2; fx.burst(s.sx, s.y, { type: 'neve', color: '#fff', count: 5, speed: 140 }); } }
          for (let i = s.next; i < obs.length && obs[i].x < s.x + 120; i++) {
            const o = obs[i]; const d = Math.abs(o.x - s.x); if (o.down & (1 << s.i)) continue;
            if (o.k === 'cenoura') { if (d < 62 && s.z > 26) { o.down |= 1 << s.i; s.turbo = 1.1; s.slow = 0; sfx('pega'); fx.burst(s.sx + 30, s.y - 90, { type: 'estrela', color: '#ffb84d', count: 10 }); } } else if (o.k === 'arco') { if (d < 46 && s.z > 34) hit(s, o); } else if (d < o.w / 2 + 22 && s.z < 30) hit(s, o);
          }
          while (s.next < obs.length && obs[s.next].x < s.x - 90) s.next++;
          ctx.setProgress(s.p, s.x);
          if (!done && s.x >= FIN) { ctx.finish(s.p); fx.burst(s.sx, s.y - 60, { type: 'confete', colors: art.COLORS, count: 40 }); }
        }
        cam = damp(cam, Math.max(0, lead - 860), 5, dt); if (lead - cam > 1250) cam = lead - 1250;
        for (const s of list) s.sx = Math.max(310, s.x - cam);
      },
      bot(p, inp, dt) {
        const s = by.get(p); s.bt -= dt; let i = s.next; while (i < obs.length && obs[i].x < s.x + 30) i++;
        const o = obs[i];
        if (o && s.plan !== i + 1) { s.plan = i + 1; s.lead = Math.random() < s.skill ? ctx.rand(0.15, 0.24) : ctx.rand(0.0, 0.46); s.act = o.k === 'arco' ? Math.random() < 0.1 : o.k === 'cenoura' ? Math.random() < 0.7 : true; }
        if (o && s.act && o.x - s.x < s.lead * s.v + (o.k === 'tora' ? 40 : 22) && s.z <= 0 && s.bt < -0.1) { s.bt = 0.3; s.act = false; }
        inp.a = s.bt > 0;
      },
      draw(g) {
        art.background(g, 'floresta', ctx.time);
        const hy = Math.round(top - 322); g.fillStyle = '#dbe8f6'; g.fillRect(0, top - 16, W, 1100 - top); const hx = -Math.round((cam * 0.25) % 2400); g.drawImage(hills, hx, hy); if (hx < -480) g.drawImage(hills, hx + 2400, hy);
        for (const s of list) {
          const y1 = s.y + 24; const y0 = y1 - LH;
          g.fillStyle = s.i % 2 ? '#dbeaf7' : '#ecf6ff'; g.fillRect(0, y0, W, LH); g.fillStyle = '#a9c8e4'; g.fillRect(0, y1 - 8, W, 8);
          const off = s.x - cam < 310 ? s.x - 310 : cam; // quem ficou longe tem câmera própria
          g.fillStyle = '#c6dcf0'; for (let k = 0; k < 9; k++) { const mx = ((k * 260 - off) % 2340 + 2340) % 2340 - 160; g.beginPath(); g.ellipse(mx, y1 - 30 - (k % 3) * 18, 44, 5, 0, 0, 7); g.fill(); }
          const fx0 = FIN - off; if (fx0 < W + 60) for (let k = 0; k < LH / 18; k++) { g.fillStyle = k % 2 ? '#fff' : '#2a1a2e'; g.fillRect(fx0 + 20, y0 + 4 + k * 18, 18, 18); g.fillStyle = k % 2 ? '#2a1a2e' : '#fff'; g.fillRect(fx0 + 38, y0 + 4 + k * 18, 18, 18); }
          for (let i = 0; i < obs.length; i++) {
            const o = obs[i]; const ox = o.x - off; if (ox > W + 80) break; if (ox < 180) continue; const dn = o.down & (1 << s.i); const y = s.y;
            if (o.k === 'cerca') { if (dn) { g.save(); g.translate(ox + 26, y); g.rotate(1.35); g.drawImage(spr.cerca, -40, -64); g.restore(); } else g.drawImage(spr.cerca, ox - 40, y - 64); } else if (o.k === 'tora') { g.globalAlpha = dn ? 0.45 : 1; g.drawImage(spr.tora, ox - 58, y - 50); g.globalAlpha = 1; } else if (o.k === 'cenoura') { if (!dn) g.drawImage(spr.cenoura, ox - 40, y - 40 - ALT * 0.72 + Math.sin(ctx.time * 5 + i) * 5); } else g.drawImage(arch, ox - 70, y - ALT - 18);
          }
        }
        for (const s of list) {
          const y = s.y - s.z * LH / 235; const done = ctx.isDone(s.p); art.shadow(g, s.sx, s.y + 2, 100 - s.z * 0.3);
          const a = s.z > 0 ? clamp(-s.vz / 2600, -0.28, 0.28) : 0; const sit = Math.min(74, LH * 0.46);
          if (s.turbo > 0) { g.strokeStyle = '#ffb84d'; g.lineWidth = 6; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(s.sx - 66, y - 26 - k * 20); g.lineTo(s.sx - 110 - ((ctx.time * 300 + k * 30) % 40), y - 26 - k * 20); g.stroke(); } }
          art.player(g, s.p, s.sx - 8, y - 48 * LH / 172 - 10, { size: sit * 1.04, face: 1, anim: done ? 'win' : s.slow > 0 ? 'hit' : s.z > 0 ? 'jump' : 'idle', t: ctx.time, shadow: false, sx: 1 - s.sq * 0.6, sy: 1 + s.sq * 0.6 });
          s.rena(g, s.sx, y, Math.min(96, LH * 0.62), ctx.time + s.i * 0.3, { run: s.v > 30 ? 1 : 0, air: s.z > 0, angle: s.slow > 0.5 ? Math.sin(ctx.time * 40) * 0.1 : a });
          g.fillStyle = s.p.color; g.beginPath(); g.roundRect(-20, s.y + 24 - LH + 10, 232, LH - 24, 22); g.fill(); art.text(g, s.p.name, 104, s.y + 24 - LH / 2 - 12, 34); g.fillStyle = 'rgba(40,20,60,.35)'; g.beginPath(); g.roundRect(20, s.y - 14, 170, 12, 6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, s.y - 14, 12 + 158 * clamp(s.x / FIN, 0, 1), 12, 6); g.fill();
        }
      },
    };
  },
};
