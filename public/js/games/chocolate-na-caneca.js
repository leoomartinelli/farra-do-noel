// Segure para encher, solte na linha. Cada pessoa tem sua máquina; todos recebem as mesmas canecas.
import { contorna } from './apoio/palco.js';

const MW = 190; const MH = 220; const MESA = 770; const FINAL = 10;

export default {
  id: 'chocolate-na-caneca', name: 'Chocolate na Caneca', emoji: '☕',
  desc: 'Encha até a linha e solte. Não derrame!', howto: 'Segure para encher, solte para servir',
  category: 'habilidade', win: 'score', duration: 38, minPlayers: 1,
  controls: { kind: 'button', a: 'SEGURE' },
  create(ctx) {
    const { art, fx, sfx, W, players } = ctx; const n = players.length; const passo = Math.min(330, 1840 / n);
    const pedidos = Array.from({ length: 40 }, (_, i) => ({ alvo: ctx.rand(0.42, 0.88), vel: Math.min(0.95, 0.5 + i * 0.04) + ctx.rand(0.08) }));
    const ms = players.map((p, i) => ({ p, i, x: W / 2 + (i - (n - 1) / 2) * passo, k: 0, nivel: 0, fase: 'novo', t: 0, segura: false, fluxo: 0, nota: '', cor: '#fff', ok: false, ouro: false, feitas: 0, stop: 0, esp: 0.4, humor: 0 }));
    let final = false;
    const caneca = [0, 1].map((ouro) => art.layer(MW + 90, MH + 30, (g) => { // vidro: contorno por cima do líquido
      g.strokeStyle = ouro ? '#ffc53d' : '#ffffff'; g.lineWidth = 15; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(MW + 6, 74); g.bezierCurveTo(MW + 88, 56, MW + 88, 178, MW, 168); g.stroke();
      g.beginPath(); g.moveTo(14, 16); g.lineTo(26, MH - 6); g.quadraticCurveTo(28, MH + 10, 46, MH + 10); g.lineTo(MW - 26, MH + 10); g.quadraticCurveTo(MW - 8, MH + 10, MW - 6, MH - 6); g.lineTo(MW + 6, 16); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; g.beginPath(); g.moveTo(44, 48); g.lineTo(52, MH - 50); g.stroke();
      if (ouro) { g.fillStyle = '#ffc53d'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(MW - 34 + Math.cos(a) * (i % 2 ? 9 : 20), MH - 32 + Math.sin(a) * (i % 2 ? 9 : 20)); } g.fill(); }
    }));
    const maquina = contorna(art, 230, 190, (g) => {
      g.fillStyle = '#8d2f3c'; g.beginPath(); g.roundRect(15, 10, 200, 116, 30); g.fill(); g.fillStyle = '#c94355'; g.beginPath(); g.roundRect(15, 10, 200, 86, 30); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(32, 20, 166, 18, 9); g.fill();
      g.fillStyle = '#d9d5e4'; g.fillRect(97, 120, 36, 34); g.fillStyle = '#a9a3bb'; g.beginPath(); g.roundRect(88, 148, 54, 20, 8); g.fill();
    });
    const serve = (m) => {
      const e = Math.abs(m.nivel - pedidos[m.k].alvo); m.fase = 'servido'; m.t = 0; m.feitas++;
      const [v, nota, cor] = e <= 0.028 ? [50, 'Perfeito!', '#ffe066'] : e <= 0.065 ? [35, 'Ótimo!', '#8ff0b0'] : e <= 0.12 ? [20, 'Bom!', '#bfe4ff'] : e <= 0.2 ? [10, 'Quase...', '#fff'] : [0, m.nivel < pedidos[m.k].alvo ? 'Faltou!' : 'Passou!', '#ffc9c9'];
      m.nota = nota; m.cor = cor; m.ok = v >= 20; m.humor = m.ok ? 0.9 : 0;
      if (v) ctx.addScore(m.p, v * (m.ouro ? 2 : 1), m.x, MESA - MH - 90); sfx(v >= 35 ? 'certo' : v ? 'ponto' : 'erro');
      if (v >= 35) { fx.burst(m.x, MESA - 130, { colors: [m.p.color, '#ffe066', '#fff'], count: v === 50 ? 22 : 10, type: 'estrela' }); ctx.vibrate(m.p, 40); }
    };
    const yDe = (v) => MESA - 12 - v * (MH - 24);
    return {
      update(dt) {
        if (!final && ctx.timeLeft < FINAL) { final = true; ctx.say('Canecas de ouro! Valem o dobro!', 1300); sfx('sino'); }
        for (const m of ms) {
          const inp = m.p.input; m.t += dt; m.humor -= dt;
          if (m.fase === 'novo') { if (m.t > 0.32) { m.fase = 'enche'; m.t = 0; } if (inp.aPressed) m.segura = true; if (!inp.a) m.segura = false; continue; }
          if (m.fase === 'enche') {
            if (inp.aPressed) m.segura = true;
            if (m.segura && inp.a) { m.fluxo = Math.min(1, m.fluxo + dt * 7); m.nivel += pedidos[m.k].vel * m.fluxo * dt; if (Math.random() < dt * 14) fx.trail(m.x + ctx.rand(-20, 20), yDe(m.nivel), '#a9683c'); } else {
              const solto = m.segura; m.segura = false; m.fluxo = 0; if (solto && m.nivel > 0.1) serve(m);
            }
            if (m.nivel >= 1.02) { m.fase = 'derramou'; m.t = 0; m.fluxo = 0; m.segura = false; m.nivel = 1; m.nota = 'Derramou!'; m.cor = '#ffc9c9'; m.ok = false; sfx('splash'); ctx.vibrate(m.p, 220); fx.burst(m.x, MESA - MH, { colors: ['#7a4526', '#a9683c'], count: 26, speed: 380 }); }
            continue;
          }
          if (m.t > (m.fase === 'derramou' ? 1.3 : 0.75)) { m.k = (m.k + 1) % pedidos.length; m.nivel = 0; m.fluxo = 0; m.fase = 'novo'; m.t = 0; m.ouro = final; m.segura = false; m.stop = 0; sfx('clique'); }
        }
      },
      bot(p, inp, dt) {
        const m = ms[players.indexOf(p)];
        if (m.fase !== 'enche') { inp.a = false; m.esp = ctx.rand(0.12, 0.5); m.stop = 0; return; }
        if (!m.stop) m.stop = pedidos[m.k].alvo + (ctx.rand() + ctx.rand() + ctx.rand() - 1.5) * (0.13 + (m.i % 3) * 0.035) * (Math.random() < 0.08 ? 3 : 1);
        m.esp -= dt; inp.a = m.esp <= 0 && m.nivel < m.stop;
      },
      draw(g) {
        const T = ctx.time; art.background(g, 'cozinha', T);
        art.platform(g, -20, MESA, W + 40, 60, 'madeira'); g.fillStyle = '#9b5a34'; g.fillRect(0, MESA + 60, W, 400); g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 12; i++) g.fillRect(i * 165 + 14, MESA + 78, 137, 300);
        for (const m of ms) {
          const q = pedidos[m.k]; const x = m.x; let ox = 0; let oy = 0; let al = 1;
          if (m.fase === 'novo') { const e = fx.ease.back(Math.min(1, m.t / 0.3)); oy = (1 - e) * -90; al = Math.min(1, m.t * 8); } else if (m.fase === 'servido' && m.t > 0.5) { const e = (m.t - 0.5) / 0.25; oy = e * 40; al = Math.max(0, 1 - e); }
          if (m.fluxo > 0) { g.fillStyle = '#7a4526'; const lw = 22 * m.fluxo + Math.sin(T * 40) * 2; const y0 = 424; g.fillRect(x - lw / 2, y0, lw, yDe(m.nivel) - y0); }
          g.drawImage(maquina, x - 115, 262 + (m.fluxo > 0 ? Math.sin(T * 60) * 1.5 : 0));
          g.fillStyle = m.p.color; g.beginPath(); g.arc(x, 316, 26, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); art.text(g, m.feitas, x, 318, 34);
          g.save(); g.globalAlpha = al; g.translate(x + ox, oy);
          g.fillStyle = 'rgba(60,36,40,.42)'; g.beginPath(); g.moveTo(-MW / 2 + 4, MESA - MH); g.lineTo(MW / 2 - 4, MESA - MH); g.lineTo(MW / 2 - 16, MESA - 8); g.lineTo(-MW / 2 + 16, MESA - 8); g.fill();
          if (m.nivel > 0) { // chocolate com ondinha
            const y = yDe(Math.min(1, m.nivel)); const meia = MW / 2 - 16 + m.nivel * 11; const on = m.fluxo > 0 ? 5 : 2; g.fillStyle = '#7a4526'; g.beginPath(); g.moveTo(-MW / 2 + 17, MESA - 12); g.lineTo(-meia, y);
            for (let i = 1; i <= 8; i++) g.lineTo(-meia + (i / 8) * meia * 2, y + Math.sin(T * 9 + i * 1.4) * on * (i < 8 ? 1 : 0)); g.lineTo(MW / 2 - 17, MESA - 12); g.fill(); g.strokeStyle = '#c98a58'; g.lineWidth = 8; g.beginPath(); g.moveTo(-meia + 4, y); g.lineTo(meia - 4, y); g.stroke();
            if (m.fase === 'servido' && m.ok) { g.fillStyle = '#fff'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.roundRect(i * 40 - 16, y - 20 + Math.sin(T * 6 + i) * 3, 32, 26, 8); g.fill(); } }
          }
          g.drawImage(caneca[m.ouro ? 1 : 0], -MW / 2 - 10, MESA - MH - 16);
          const ya = yDe(q.alvo); // linha-alvo com setinhas
          g.fillStyle = 'rgba(90,230,130,.38)'; g.fillRect(-MW / 2 + 8, ya - 10, MW - 16, 20); g.fillStyle = '#5dff8f'; g.fillRect(-MW / 2 - 6, ya - 4, MW + 12, 8); g.strokeStyle = '#14512b'; g.lineWidth = 4;
          for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * (MW / 2 + 2), ya); g.lineTo(s * (MW / 2 + 32), ya - 19); g.lineTo(s * (MW / 2 + 32), ya + 19); g.closePath(); g.stroke(); g.fill(); }
          g.restore();
          if (m.fase === 'derramou') { g.fillStyle = '#7a4526'; g.beginPath(); g.ellipse(x, MESA + 6, 60 + Math.min(1, m.t * 3) * 70, 16, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 64, MESA, 22, 30 + Math.min(1, m.t * 2) * 34, 11); g.roundRect(x + 36, MESA, 18, 24 + Math.min(1, m.t * 2) * 26, 9); g.fill(); }
          if (m.fase === 'servido' || m.fase === 'derramou') art.text(g, m.nota, x, 482 - Math.min(1, m.t * 4) * 14, 46, { color: m.cor });
          const aperta = m.fluxo > 0; art.player(g, m.p, x, 1052, { size: 135, face: 1, anim: m.fase === 'derramou' ? 'hit' : m.humor > 0 ? 'win' : aperta ? 'push' : 'idle', t: T + m.i * 0.3, sy: aperta ? 0.95 : 1, sx: aperta ? 1.04 : 1 });
          art.nameTag(g, m.p, x, 917);
        }
      },
    };
  },
};
