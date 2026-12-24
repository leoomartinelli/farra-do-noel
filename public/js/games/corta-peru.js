// A faca passeia; o corte vale pela distância até a linha pontilhada. Todos têm a mesma linha e a mesma faca.
import { clamp, damp } from '../core/kit.js';

const ROUNDS = 5; const FW = 440; const FH = 210; const FOODS = ['Peru', 'Panetone', 'Rocambole', 'Queijo', 'Rabanada'];

export default {
  id: 'corta-peru', name: 'Corta o Peru Direitinho', emoji: '🍗',
  desc: 'Solte a faca bem em cima da linha pontilhada!', howto: 'Aperte quando a faca passar na linha',
  category: 'habilidade', win: 'score', duration: 45, minPlayers: 1,
  controls: { kind: 'button', a: 'Cortar!' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const cols = n <= 3 ? n : n === 4 ? 2 : n > 6 ? 4 : 3; const rows = Math.ceil(n / cols); const order = ctx.shuffle([1, 2, 3, 4]); order.unshift(0);
    const all = ctx.players.map((p, i) => { const r = Math.floor(i / cols); const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols; return { p, i, x: 960 + (i % cols - (inRow - 1) / 2) * 615, y: rows === 1 ? 640 : rows === 3 ? 155 + r * 455 : 400 + r * 455, cut: null, pts: 0, perf: false, down: 0, sq: 0, seen: 0, err: 0, open: 0, wob: ctx.rand(6), aim: ctx.rand(16, 34), ok: 0, pass: 1 }; });
    const Z = n <= 2 ? 1.45 : rows === 3 ? 0.64 : n > 6 ? 0.76 : 1; const OX = n > 6 ? 600 : 0; const OY = n > 6 ? 400 : 0; const wx = (x) => 960 + (x - 960) * Z; const wy = (y) => 610 + (y - 610) * Z; // com pouca gente, tudo maior
    let round = 0; let phase = 'mostra'; let t = 0; let line = 0; let knife = -200; let prev = -200; let speed = 1; let food = 0; let drift = 0; const line0 = { v: 0 };
    function start() { round++; phase = 'mostra'; t = 0; food = order[round - 1]; line0.v = ctx.pick([-1, 1]) * ctx.rand(25, 140); drift = round === 4 ? 46 : 0; speed = 1.35 + round * 0.2; for (const s of all) { s.cut = null; s.pts = 0; s.perf = false; s.down = 0; s.open = 0; s.seen = 0; s.pass = ctx.randInt(1, 3); s.err = (ctx.rand(-1, 1) + ctx.rand(-1, 1)) * s.aim; } if (round > 1) sfx('whoosh'); if (round === ROUNDS) ctx.say('Última: vale o dobro!'); if (round === 4) ctx.say('A linha se mexe!'); }
    const mul = () => (round === ROUNDS ? 2 : 1);
    const foods = [ // cada comida é pintada uma vez e depois desenhada em dois pedaços
      (g) => { g.fillStyle = '#4fae5c'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(40 + i * 45, 185, 38, 17, i % 2 ? 0.4 : -0.4, 0, 7); g.fill(); } g.fillStyle = '#fff3df'; g.beginPath(); g.roundRect(4, 118, 40, 20, 10); g.arc(12, 114, 13, 0, 7); g.arc(12, 140, 13, 0, 7); g.fill(); g.fillStyle = '#a5531f'; g.beginPath(); g.ellipse(80, 128, 62, 34, 0.1, 0, 7); g.fill(); g.fillStyle = '#b9622a'; g.beginPath(); g.ellipse(250, 115, 172, 84, 0, 0, 7); g.fill(); g.fillStyle = '#d98139'; g.beginPath(); g.ellipse(250, 98, 156, 66, 0, 0, 7); g.fill(); g.fillStyle = '#b9622a'; g.beginPath(); g.ellipse(255, 138, 74, 34, -0.25, 0, 7); g.fill(); g.fillStyle = '#e59a50'; g.beginPath(); g.ellipse(255, 131, 60, 23, -0.25, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,.55)'; g.beginPath(); g.ellipse(205, 64, 62, 14, -0.2, 0, 7); g.fill(); g.fillStyle = '#e23e57'; for (const x of [70, 200, 330, 400]) { g.beginPath(); g.arc(x, 190, 12, 0, 7); g.fill(); } },
      (g) => { g.fillStyle = '#e23e57'; g.beginPath(); g.moveTo(30, 92); g.lineTo(410, 92); g.lineTo(385, 205); g.lineTo(55, 205); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(64 + i * 60, 92); g.lineTo(86 + i * 60, 92); g.lineTo(86 + i * 56, 205); g.lineTo(68 + i * 56, 205); g.fill(); } g.fillStyle = '#b9682d'; g.beginPath(); g.roundRect(14, 14, 412, 92, 46); g.fill(); g.fillStyle = '#d98a43'; g.beginPath(); g.roundRect(24, 12, 392, 70, 36); g.fill(); g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(74, 8, 292, 34, 17); g.arc(110, 44, 13, 0, 7); g.arc(190, 48, 16, 0, 7); g.arc(300, 44, 14, 0, 7); g.fill(); const c = ['#7a2f4a', '#4cae5b', '#e23e57']; for (let i = 0; i < 12; i++) { g.fillStyle = c[i % 3]; g.beginPath(); g.arc(50 + i * 31, 66 + (i * 17) % 26, 8, 0, 7); g.fill(); } },
      (g) => { g.fillStyle = '#5b301c'; g.beginPath(); g.roundRect(12, 34, 416, 158, 70); g.fill(); g.fillStyle = '#7a4528'; g.beginPath(); g.roundRect(18, 34, 404, 122, 60); g.fill(); g.strokeStyle = '#5b301c'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80, 60 + i * 24); g.bezierCurveTo(170, 48 + i * 24, 280, 74 + i * 24, 390, 58 + i * 24); g.stroke(); } g.fillStyle = '#ffe3b5'; g.beginPath(); g.ellipse(48, 113, 36, 70, 0, 0, 7); g.fill(); g.strokeStyle = '#7a4528'; g.lineWidth = 9; g.beginPath(); g.ellipse(48, 113, 22, 48, 0, 0, 5); g.stroke(); g.beginPath(); g.ellipse(50, 113, 9, 22, 0, 0, 5); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(250, 36, 150, 17, 0, 0, 7); g.fill(); g.fillStyle = '#3fa75b'; g.beginPath(); g.ellipse(228, 24, 28, 12, -0.4, 0, 7); g.ellipse(276, 24, 28, 12, 0.4, 0, 7); g.fill(); g.fillStyle = '#e23e57'; g.beginPath(); g.arc(252, 26, 13, 0, 7); g.fill(); },
      (g) => { g.fillStyle = '#f0ab22'; g.beginPath(); g.roundRect(10, 60, 420, 140, 18); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.roundRect(10, 34, 420, 120, 18); g.fill(); g.fillStyle = '#e09a18'; for (const [x, y, r] of [[70, 90, 18], [130, 128, 12], [185, 76, 23], [255, 118, 16], [320, 74, 14], [370, 116, 22], [95, 178, 10], [290, 180, 11]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.roundRect(28, 42, 384, 11, 6); g.fill(); },
      (g) => { g.fillStyle = '#a65a24'; g.beginPath(); g.roundRect(10, 50, 420, 150, 74); g.fill(); g.fillStyle = '#d88a3f'; g.beginPath(); g.roundRect(16, 44, 408, 126, 62); g.fill(); g.strokeStyle = '#a65a24'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(78 + i * 66, 72); g.lineTo(108 + i * 66, 130); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 80; i++) { g.fillRect(ctx.rand(38, 402), ctx.rand(52, 155), 5, 5); } },
    ].map((f) => art.layer(FW, FH, f));
    const table = art.layer(1920 + OX * 2, 1080 + OY * 2, (g) => { g.translate(OX, OY); for (const s of all) { g.fillStyle = 'rgba(60,20,20,.25)'; g.beginPath(); g.roundRect(s.x - 292, s.y - 196, 584, 432, 40); g.fill(); g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(s.x - 292, s.y - 208, 584, 432, 40); g.fill(); g.strokeStyle = s.p.color; g.lineWidth = 10; g.stroke(); g.fillStyle = '#b87a45'; g.beginPath(); g.roundRect(s.x - 258, s.y + 78, 516, 46, 22); g.fill(); g.fillStyle = '#dba468'; g.beginPath(); g.roundRect(s.x - 258, s.y + 72, 516, 34, 17); g.fill(); } });
    const blade = art.layer(110, 210, (g) => { g.fillStyle = '#7a4326'; g.beginPath(); g.roundRect(40, 0, 30, 78, 12); g.fill(); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(55, 20, 5, 0, 7); g.arc(55, 50, 5, 0, 7); g.fill(); g.fillStyle = '#dfe9f2'; g.beginPath(); g.moveTo(36, 78); g.lineTo(74, 78); g.quadraticCurveTo(82, 160, 55, 208); g.quadraticCurveTo(40, 160, 36, 78); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(42, 82); g.lineTo(54, 82); g.quadraticCurveTo(56, 150, 53, 190); g.quadraticCurveTo(44, 150, 42, 82); g.fill(); });
    start();
    return {
      update(dt) {
        t += dt; line = line0.v + (drift ? Math.sin(t * 1.5) * drift : 0); for (const s of all) { s.sq = damp(s.sq, 0, 8, dt); if (s.cut) { s.down = Math.min(1, s.down + dt * 11); s.open = damp(s.open, 1, 7, dt); } }
        prev = knife; if (phase === 'mostra') { knife = -215; if (t > (round >= 4 ? 1.7 : 1.1)) { phase = 'corta'; t = 0; } } else if (phase === 'corta') {
          knife = -Math.cos(t * speed) * 215; let left = 0;
          for (const s of all) {
            if (!s.cut && s.p.input.aPressed) {
              const e = Math.abs(knife - line); s.cut = { x: knife, line }; s.sq = 1; s.pts = Math.round(clamp(103 - e * 0.85, 0, 100)); s.perf = s.pts >= 96; if (s.perf) s.pts = 100; sfx(s.perf ? 'certo' : 'clique'); fx.burst(wx(s.x + knife), wy(s.y + 40), { color: '#ffe3b5', count: 12 }); if (s.perf) fx.burst(wx(s.x + knife), wy(s.y - 60), { type: 'estrela', color: '#ffd84d', count: 22 }); ctx.vibrate(s.p, s.perf ? 150 : 50); ctx.addScore(s.p, s.pts * mul());
            } if (!s.cut) left++;
          }
          if (!left || t > 5.2) { phase = 'fim'; t = 0; }
        } else if (t > 1.5) { if (round >= ROUNDS) ctx.end('rodadas'); else start(); }
      },
      bot(p, inp) { const s = all.find((o) => o.p === p); inp.a = false; if (phase !== 'corta' || s.cut) return; const g = line + s.err; if ((prev - g) * (knife - g) <= 0 && prev !== knife) { s.seen++; if (s.seen >= s.pass) inp.a = true; } },
      draw(g) {
        art.background(g, 'cozinha', ctx.time); g.save(); g.translate(960, 610); g.scale(Z, Z); g.translate(-960, -610); g.drawImage(table, -OX, -OY);
        art.text(g, `${FOODS[food]}  ${round}/${ROUNDS}`, 960, n > 6 ? 610 - 462 / Z : Z > 1 ? 392 : rows === 1 ? 380 : 151, n > 6 ? 42 / Z : 46, { color: '#fff' });
        for (const s of all) {
          const pic = foods[food]; const x0 = s.x - FW / 2; const y0 = s.y - 116;
          if (s.cut) { const c = clamp(s.cut.x + FW / 2, 1, FW - 1); const o = s.open * 16; g.drawImage(pic, 0, 0, c, FH, x0 - o, y0, c, FH); g.drawImage(pic, c, 0, FW - c, FH, x0 + c + o, y0, FW - c, FH); } else g.drawImage(pic, x0, y0);
          const lx = s.x + (s.cut ? s.cut.line : line); g.lineCap = 'butt';  g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 16; g.beginPath(); g.moveTo(lx, y0 - 6); g.lineTo(lx, y0 + FH + 4); g.stroke(); g.setLineDash([16, 9]); g.strokeStyle = '#e23e57'; g.lineWidth = 8; g.stroke(); g.setLineDash([]);
          const kx = s.x + (s.cut ? s.cut.x : knife); const ky = s.y - 226 + (s.cut ? s.down * 122 : 0); g.drawImage(blade, kx - 40, ky, 80, 152);
          art.player(g, s.p, s.x - 222, s.y + 212, { size: 104, anim: s.cut ? (s.pts >= 60 ? 'win' : 'sad') : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.15, sy: 1 - s.sq * 0.12 });
          art.text(g, s.p.name, s.x - 156, s.y + 152, 34, { color: s.p.color, align: 'left' }); art.text(g, `${ctx.score(s.p)} pts`, s.x - 156, s.y + 192, 38, { color: '#5a3a4a', stroke: null, align: 'left' });
          if (s.cut) art.text(g, s.perf ? 'Perfeito!' : `${s.pts}%`, s.x + 150, s.y + 170, s.perf ? 52 : 64, { color: s.perf ? '#ffb400' : s.pts >= 60 ? '#27b36a' : '#ff5a5f', stroke: '#ffffff' });
        }
        g.restore();
      },
    };
  },
};
