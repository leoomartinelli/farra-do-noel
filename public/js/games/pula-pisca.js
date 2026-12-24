// Pula-Pisca: uma corda de luzes gira e acelera. Pule quando ela passar no chão. Duas vidas.
const G = 4200; const V = 1150; const REST = 0.15; const TAU = Math.PI * 2;
const GROUND = 850; const HUB = 575; const AMP = GROUND - HUB - 6; const X0 = 285; const X1 = 1635; const N = 44;
const BULB = ['#ff5a5f', '#ffd84d', '#4cd97b', '#3fa7ff', '#ff8ad8'];

export default {
  id: 'pula-pisca',
  name: 'Pula-Pisca',
  emoji: '💡',
  desc: 'Pule a corda de luzes! Ela vai cada vez mais rápido.',
  howto: 'Um botão: PULAR',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 45,
  minPlayers: 1,
  controls: { kind: 'button', a: 'PULAR' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const all = ctx.players.map((p, i) => ({ p, x: 960 + (i - (n - 1) / 2) * Math.min(200, 1330 / Math.max(1, n - 1)), h: 0, vh: 0, rest: 0, buf: 0, lives: 2, inv: 0, sq: 0, late: 0, out: 0, lead: 0.3, turn: -1, fool: 0, tap: 0 }));
    let th = Math.PI; let turn = 0; let period = 1.75; let cur = 1.75; let hold = 0.5; let mood = 0; let dir = 1; let good = 0;
    const floor = art.layer(1920, 300, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 300); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#b9d6f5'); g.fillStyle = l;
      g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(480, -5, 960, 22); g.quadraticCurveTo(1440, 45, 1920, 14); g.lineTo(1920, 300); g.lineTo(0, 300); g.fill();
      g.fillStyle = 'rgba(120,160,215,.28)'; g.beginPath(); g.ellipse(960, 92, 660, 40, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 271) % 1920, 130 + (i * 83) % 150, 3 + (i % 3), 0, 7); g.fill(); }
    });
    function newTurn() { // no alto da volta: dá tempo de ver a velocidade nova
      turn++; period = turn < 3 ? 1.75 : Math.max(0.5, period * 0.952); cur = period; mood = 0; hold = 0;
      if (turn > 4 && period > 0.76) {
        const r = Math.random();
        if (r < 0.17) { hold = ctx.rand(0.3, 0.65); mood = 1; } else if (r < 0.32) { cur = Math.max(0.78, period * 0.72); mood = 2; } else if (r < 0.44) { cur = period * 1.45; mood = 3; }
      }
      if (turn > 6 && turn % 6 === 0) dir = -dir;
      if (period < 0.8 && !good) { good = 1; ctx.say('TURBO!'); }
    }
    function caught(s) {
      s.inv = 0.9; s.sq = 0.3; sfx('bate'); if (turn < 2) { fx.float('Pule!', s.x, GROUND - 170, s.p.color); return; } // as duas primeiras voltas são treino
      s.lives--; ctx.vibrate(s.p, 150);
      fx.burst(s.x, GROUND - 20, { type: 'estrela', colors: BULB, count: 18 });
      if (s.lives <= 0) ctx.eliminate(s.p); else fx.float('Opa!', s.x, GROUND - 170, s.p.color);
    }
    const ropeY = (f, c, z) => HUB + AMP * f * c + z * 24 * f;
    function rope(g, front) {
      const z = Math.sin(th) * dir; if ((z >= 0) !== front) return;
      const c = Math.cos(th); const wob = hold > 0 && turn > 1 ? Math.sin(ctx.time * 45) * 7 : 0;
      g.lineCap = 'round'; g.lineWidth = 9 + z * 2; g.strokeStyle = '#1f5c3c'; g.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N; const f = 1 - Math.abs(2 * u - 1) ** 7; const x = X0 + (X1 - X0) * u; const y = ropeY(f, c, z) + wob * f; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      for (let k = 0; k < 5; k++) {
        const on = (Math.floor(ctx.time * 3) + k) % 5 < 3; const col = mood === 2 ? '#ffb52e' : mood === 3 ? '#7fd8ff' : BULB[k]; const r = 13 * (1 + z * 0.22);
        for (let pass = on ? 0 : 1; pass < 2; pass++) {
          g.globalAlpha = pass ? 1 : 0.28; g.fillStyle = col; g.beginPath();
          for (let i = k; i <= N; i += 5) { const u = i / N; const f = 1 - Math.abs(2 * u - 1) ** 7; const x = X0 + (X1 - X0) * u; const y = ropeY(f, c, z) + wob * f + 8; g.moveTo(x + r, y); g.arc(x, y, pass ? r : r * 2, 0, 7); }
          g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    return {
      update(dt) {
        if (hold > 0) hold -= dt;
        else {
          const a = th; th += (TAU / cur) * dt;
          if (a < Math.PI && th >= Math.PI) newTurn();
          if (th >= TAU) { // passou no chão
            th -= TAU; sfx('whoosh');
            for (const s of all) if (ctx.active(s.p) && s.inv <= 0) { if (s.h < 30) s.late = 0.07; else { ctx.addScore(s.p, 1); if (s.h < 60) fx.burst(s.x, GROUND, { type: 'faisca', color: '#ffe27a', count: 5, speed: 180 }); } }
          }
        }
        for (const s of all) {
          s.sq = Math.max(0, s.sq - dt); s.inv -= dt; s.rest -= dt; s.buf -= dt;
          if (ctx.isOut(s.p)) { s.out += dt; continue; }
          if (s.p.input.aPressed) s.buf = 0.12;
          if (s.buf > 0 && s.h <= 0 && s.rest <= 0) { s.vh = V; s.buf = 0; sfx('pulo'); fx.burst(s.x, GROUND, { type: 'neve', count: 5, speed: 150 }); }
          if (s.vh !== 0 || s.h > 0) { s.vh -= G * dt; s.h += s.vh * dt; if (s.h <= 0) { s.h = 0; s.vh = 0; s.rest = REST; s.sq = 0.14; } }
          if (s.late > 0) { s.late -= dt; if (s.vh > 0) { s.late = 0; ctx.addScore(s.p, 1); } else if (s.late <= 0) caught(s); } // perdoa ~70 ms de atraso
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.tap -= dt; inp.a = s.tap > 0;
        if (s.turn !== turn) { s.turn = turn; const wob = 0.06 + Math.max(0, 1.35 - period) * 0.19; s.lead = 0.25 + ctx.rand(-1, 1) * wob + ctx.rand(-1, 1) * wob; s.fool = mood && Math.random() < 0.22 ? ctx.rand(0.08, 0.16) : 0; }
        const left = hold > 0 ? 9 : ((TAU - th) % TAU) / TAU * cur;
        if (th > Math.PI * 0.95 && left < s.lead + s.fool && s.h <= 0 && s.tap < -0.1) s.tap = 0.08;
      },
      draw(g) {
        art.background(g, 'vila', ctx.time);
        g.drawImage(floor, 0, 780);
        const c = Math.cos(th); const lean = Math.sin(th) * 0.05;
        art.prop(g, 'boneco', 165, 690, 330, { angle: lean }); art.prop(g, 'boneco', 1755, 690, 330, { angle: -lean });
        rope(g, false);
        const near = Math.max(0, c); g.fillStyle = `rgba(255,190,70,${(near * near * 0.4).toFixed(2)})`; g.beginPath(); g.ellipse(960, GROUND + 8, 640, 20, 0, 0, 7); g.fill(); // luz no chão avisa a chegada
        for (const s of all) {
          if (s.out) { const k = Math.min(1, s.out * 2.2); art.player(g, s.p, s.x, GROUND + 165 * k, { size: 120 - 25 * k, anim: 'sad', t: ctx.time }); continue; }
          const q = s.sq > 0 ? s.sq * 1.6 : 0; const up = Math.min(0.12, Math.abs(s.vh) / 9000);
          art.shadow(g, s.x, GROUND + 4, 84 - s.h * 0.2);
          art.player(g, s.p, s.x, GROUND - s.h, { size: 130, anim: s.inv > 0.3 ? 'hit' : s.h > 0 ? (s.vh > 0 ? 'jump' : 'fall') : 'idle', t: ctx.time, sx: 1 + q - up, sy: 1 - q + up, shadow: false, alpha: s.inv > 0 && Math.sin(ctx.time * 26) > 0 ? 0.6 : 1 });
        }
        rope(g, true);
        g.fillStyle = '#e8453c'; for (const x of [X0, X1]) { g.beginPath(); g.arc(x, HUB, 24, 0, 7); g.fill(); }
        for (const s of all) {
          if (s.out) continue;
          art.nameTag(g, s.p, s.x, GROUND - s.h - 140);
          for (let i = 0; i < 2; i++) art.prop(g, 'coracao', s.x - 19 + i * 38, GROUND + 44, 36, { alpha: i < s.lives ? 1 : 0.22 });
        }
      },
    };
  },
};
