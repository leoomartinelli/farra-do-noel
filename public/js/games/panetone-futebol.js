// Futebol no gelo com um panetone. Dois times; o time menor ganha pernas mais rápidas e gol mais estreito.
import { topdown, separate, steer, clamp, damp } from '../core/kit.js';

const X0 = 170; const X1 = 1750; const Y0 = 190; const Y1 = 1020; const CX = 960; const CY = (Y0 + Y1) / 2;
const RB = 46; const RP = 42; const CORNER = 170;
const TEAM = [{ nome: 'Vermelho', cor: '#ff4d5e', claro: '#ffd3d8' }, { nome: 'Verde', cor: '#27b36a', claro: '#c9f3da' }];
const META = 7;

export default {
  id: 'panetone-futebol', name: 'Panetone Futebol Clube', emoji: '⚽',
  desc: 'Leve o panetone até o gol do outro time!', howto: 'Joystick anda, A chuta',
  category: 'arena', win: 'score', duration: 60, minPlayers: 2,
  controls: { kind: 'stick', a: 'Chutar' },
  create(ctx) {
    const { art, fx, sfx } = ctx;
    const mix = ctx.shuffle(ctx.players); const half = Math.ceil(mix.length / 2);
    const teams = ctx.rand() < 0.5 ? [mix.slice(0, half), mix.slice(half)] : [mix.slice(half), mix.slice(0, half)];
    ctx.setTeams(teams);
    const less = [0, 1].map((i) => teams[i].length < teams[1 - i].length);
    const goalH = less.map((l) => (l ? 140 : 185)); // meia altura do gol de cada time
    const all = [];
    teams.forEach((t, ti) => t.forEach((p, k) => {
      const hx = ti ? CX + 330 + (k % 2) * 190 : CX - 330 - (k % 2) * 190; const hy = CY + (k - (t.length - 1) / 2) * 210;
      all.push({ p, team: ti, k, hx, hy, x: hx, y: hy, vx: 0, vy: 0, face: ti ? -1 : 1, r: less[ti] ? 50 : RP, boost: less[ti] ? 1.14 : 1, kick: 0, cd: 0, sq: 0, think: 0, ax: 0, ay: 0, wob: ctx.rand(6), slow: ctx.rand(0.12, 0.3), wantA: false });
    }));
    const ball = { x: CX, y: CY, vx: 0, vy: 0, rot: 0, last: null, sq: 0 };
    let freeze = 0; let scored = -1; let doubleSaid = false; let pop = [0, 0]; const order = all.slice();

    const rink = art.layer(1920, 1080, (g) => {
      g.fillStyle = '#5c86c9'; g.beginPath(); g.roundRect(X0 - 34, Y0 - 34, X1 - X0 + 68, Y1 - Y0 + 68, CORNER + 30); g.fill();
      [0, 1].forEach((i) => { // redes
        const h = goalH[i]; const x = i ? X1 - 10 : X0 - 110;
        g.fillStyle = TEAM[i].cor; g.beginPath(); g.roundRect(x - 12, CY - h - 24, 144, h * 2 + 48, 30); g.fill();
        g.fillStyle = TEAM[i].claro; g.beginPath(); g.roundRect(x, CY - h, 120, h * 2, 16); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.beginPath();
        for (let a = 0; a <= 120; a += 24) { g.moveTo(x + a, CY - h); g.lineTo(x + a, CY + h); }
        for (let a = -h; a <= h; a += 25) { g.moveTo(x, CY + a); g.lineTo(x + 120, CY + a); } g.stroke();
      });
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(X0 - 20, Y0 - 20, X1 - X0 + 40, Y1 - Y0 + 40, CORNER + 16); g.fill();
      const l = g.createLinearGradient(X0, 0, X1, 0); l.addColorStop(0, '#ffe9ec'); l.addColorStop(0.35, '#e6f7ff'); l.addColorStop(0.65, '#e6f7ff'); l.addColorStop(1, '#e2f8ea');
      g.save(); g.beginPath(); g.roundRect(X0, Y0, X1 - X0, Y1 - Y0, CORNER); g.fillStyle = l; g.fill(); g.clip();
      g.strokeStyle = 'rgba(130,185,225,.35)'; g.lineWidth = 3;
      for (let i = 0; i < 46; i++) { const x = ctx.rand(X0, X1); const y = ctx.rand(Y0, Y1); const r = ctx.rand(60, 220); const a = ctx.rand(6); g.beginPath(); g.arc(x, y, r, a, a + 0.5); g.stroke(); }
      g.lineWidth = 12; g.strokeStyle = '#8cc4ec'; g.beginPath(); g.moveTo(CX, Y0); g.lineTo(CX, Y1); g.stroke();
      g.beginPath(); g.arc(CX, CY, 150, 0, 7); g.stroke();
      [0, 1].forEach((i) => { g.strokeStyle = TEAM[i].cor; g.globalAlpha = 0.45; g.beginPath(); g.arc(i ? X1 : X0, CY, goalH[i] + 70, i ? Math.PI / 2 : -Math.PI / 2, i ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); });
      g.restore();
      [0, 1].forEach((i) => { const h = goalH[i]; const x = i ? X1 : X0; g.fillStyle = TEAM[i].claro; g.fillRect(i ? x - 2 : x - 24, CY - h, 26, h * 2); });
    });

    function resetBall() { ball.x = CX; ball.y = CY; ball.vx = ball.vy = 0; ball.last = null; for (const s of all) { s.vx = s.vy = 0; fx.tween(s, { x: s.hx, y: s.hy }, 0.35, 'inOut'); } }
    function goal(side) { // side = gol que levou
      const t = 1 - side; const n = ctx.timeLeft < 15 ? 2 : 1; ctx.addTeamScore(t, n); scored = t; freeze = 1.6; pop[t] = 1;
      sfx('vence'); fx.shake(12, 0.35); fx.burst(ball.x, ball.y, { type: 'confete', count: 60, colors: [TEAM[t].cor, '#fff', '#ffd84d'], speed: 700 }); fx.ring(ball.x, ball.y, TEAM[t].cor, 220);
      const a = ball.last; ctx.say(a && a.team === t ? `GOL de ${a.p.name}!` : a ? 'GOL CONTRA!' : 'GOOOL!'); if (a) ctx.vibrate(a.p, 200);
      if (ctx.teamScore(t) >= META) ctx.end('goleada');
    }
    function ballWalls() {
      for (const i of [0, 1]) {
        const gx = i ? X1 : X0; const h = goalH[i]; const out = i ? ball.x > gx : ball.x < gx;
        if (Math.abs(ball.y - CY) < h && (i ? ball.x > gx - RB : ball.x < gx + RB)) { // boca do gol
          for (const s of [-1, 1]) { const py = CY + s * h; const dx = ball.x - gx; const dy = ball.y - py; const d = Math.hypot(dx, dy); if (!out && d < RB && d > 0) { const nx = dx / d; const ny = dy / d; ball.x = gx + nx * RB; ball.y = py + ny * RB; const v = ball.vx * nx + ball.vy * ny; if (v < 0) { ball.vx -= 1.8 * v * nx; ball.vy -= 1.8 * v * ny; sfx('sino'); } } }
          if (out) { ball.y = clamp(ball.y, CY - h + RB, CY + h - RB); if (Math.abs(ball.x - gx) > 26) goal(i); }
          return;
        }
      }
      const cx = clamp(ball.x, X0 + CORNER, X1 - CORNER); const cy = clamp(ball.y, Y0 + CORNER, Y1 - CORNER); // cantos redondos
      let nx = 0; let ny = 0;
      if (cx !== ball.x && cy !== ball.y) { const dx = ball.x - cx; const dy = ball.y - cy; const d = Math.hypot(dx, dy); if (d > CORNER - RB) { nx = -dx / d; ny = -dy / d; ball.x = cx - nx * (CORNER - RB); ball.y = cy - ny * (CORNER - RB); } } else {
        if (ball.x < X0 + RB) { ball.x = X0 + RB; nx = 1; } else if (ball.x > X1 - RB) { ball.x = X1 - RB; nx = -1; }
        if (ball.y < Y0 + RB) { ball.y = Y0 + RB; ny = 1; } else if (ball.y > Y1 - RB) { ball.y = Y1 - RB; ny = -1; }
      }
      const v = ball.vx * nx + ball.vy * ny; if (v < 0) { ball.vx -= 1.8 * v * nx; ball.vy -= 1.8 * v * ny; if (v < -350) { sfx('bate'); ball.sq = 1; fx.burst(ball.x - nx * RB, ball.y - ny * RB, { type: 'neve', count: 8 }); } }
    }
    function touch(s, power) {
      const dx = ball.x - s.x; const dy = ball.y - s.y; const d = Math.hypot(dx, dy) || 1; const nx = dx / d; const ny = dy / d; const min = s.r + RB;
      if (power && d < min + 55) { // chute: mistura a direção do joystick com a da bola
        let kx = nx * 0.55 + s.p.input.x; let ky = ny * 0.55 + s.p.input.y; const k = Math.hypot(kx, ky) || 1; kx /= k; ky /= k;
        ball.vx = kx * 1420; ball.vy = ky * 1420; s.kick = 0; s.cd = 0.35; s.sq = 1; ball.sq = 1; ball.last = s; sfx('bate'); ctx.vibrate(s.p, 40);
        fx.burst(ball.x - kx * 30, ball.y - ky * 30, { type: 'estrela', count: 9, color: '#ffd84d' }); return;
      }
      if (d >= min) return;
      ball.x = s.x + nx * min; ball.y = s.y + ny * min;
      const rel = (s.vx - ball.vx) * nx + (s.vy - ball.vy) * ny; if (rel > 0) { ball.vx += nx * (rel * 1.18 + 25); ball.vy += ny * (rel * 1.18 + 25); ball.last = s; }
    }
    return {
      update(dt) {
        for (const i of [0, 1]) pop[i] = damp(pop[i], 0, 3, dt);
        ball.sq = damp(ball.sq, 0, 9, dt);
        if (!doubleSaid && ctx.timeLeft < 15) { doubleSaid = true; ctx.say('Gol vale 2!'); sfx('sino'); }
        if (freeze > 0) {
          const b4 = freeze; freeze -= dt; ball.x += ball.vx * dt; ball.vx = damp(ball.vx, 0, 9, dt); const side = 1 - scored; ball.x = side ? Math.min(ball.x, X1 + 62) : Math.max(ball.x, X0 - 62);
          for (const s of all) { s.vx = damp(s.vx, 0, 8, dt); s.vy = damp(s.vy, 0, 8, dt); s.moving = false; }
          if (b4 > 0.4 && freeze <= 0.4) { fx.burst(ball.x, ball.y, { type: 'fumaca', count: 10 }); resetBall(); sfx('whoosh'); }
          return;
        }
        for (const s of all) {
          s.cd -= dt; s.kick -= dt; s.sq = damp(s.sq, 0, 8, dt);
          topdown(s, s.p.input, dt, { speed: 470 * s.boost, accel: 8 });
          if (s.p.input.aPressed && s.cd <= 0) {
            const d = Math.hypot(ball.x - s.x, ball.y - s.y);
            if (d > s.r + RB + 110 && (s.p.input.x || s.p.input.y)) { s.vx += s.p.input.x * 620; s.vy += s.p.input.y * 620; s.cd = 0.8; s.sq = 1; sfx('whoosh'); fx.burst(s.x, s.y, { type: 'neve', count: 8 }); } else s.kick = 0.22; // carrinho ou chute guardado
          }
        }
        separate(all, RP, 0.7, (a, b, f) => { if (f > 300) { sfx('bate'); fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { type: 'neve', count: 6 }); } });
        for (const s of all) touch(s, s.kick > 0);
        const v = Math.hypot(ball.vx, ball.vy); if (v > 1450) { ball.vx *= 1450 / v; ball.vy *= 1450 / v; }
        ball.vx = damp(ball.vx, 0, 0.75, dt); ball.vy = damp(ball.vy, 0, 0.75, dt);
        const wall = Math.min(ball.x - X0, X1 - ball.x, ball.y - Y0, Y1 - ball.y); if (wall < RB + 70 && Math.abs(ball.y - CY) > 200) { const d = Math.hypot(CX - ball.x, CY - ball.y) || 1; ball.vx += ((CX - ball.x) / d) * 520 * dt; ball.vy += ((CY - ball.y) / d) * 520 * dt; } // a borda devolve a bola para o jogo
        ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.rot += (ball.vx / 90) * dt;
        ballWalls();
        for (const s of all) { // jogadores dentro da pista e sem atravessar a bola presa na parede
          const cx = clamp(s.x, X0 + CORNER, X1 - CORNER); const cy = clamp(s.y, Y0 + CORNER, Y1 - CORNER); const m = s.r;
          if (cx !== s.x && cy !== s.y) { const d = Math.hypot(s.x - cx, s.y - cy); if (d > CORNER - m) { s.x = cx + ((s.x - cx) / d) * (CORNER - m); s.y = cy + ((s.y - cy) / d) * (CORNER - m); } }
          s.x = clamp(s.x, X0 + m, X1 - m); s.y = clamp(s.y, Y0 + m, Y1 - m);
          const dx = s.x - ball.x; const dy = s.y - ball.y; const d = Math.hypot(dx, dy) || 1; if (d < m + RB - 2) { s.x = ball.x + (dx / d) * (m + RB); s.y = ball.y + (dy / d) * (m + RB); }
        }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); s.think -= dt; inp.a = false; if (freeze > 0) { inp.x = inp.y = 0; return; }
        if (s.think <= 0) {
          s.think = s.slow + ctx.rand(0.1); const dir = s.team ? -1 : 1; const gx = s.team ? X0 : X1; const own = s.team ? X1 : X0;
          const dB = Math.hypot(ball.x - s.x, ball.y - s.y); let near = true; for (const o of all) if (o !== s && o.team === s.team && Math.hypot(ball.x - o.x, ball.y - o.y) < dB - 20) near = false;
          const j = () => ctx.rand(-45, 45);
          if (near) {
            let ux = gx - ball.x; let uy = CY + Math.sin(ctx.time + s.wob) * 110 - ball.y; const u = Math.hypot(ux, uy) || 1; ux /= u; uy /= u;
            const behind = (ball.x - s.x) * dir > 15;
            if (behind) { s.ax = ball.x - ux * 40 + j() * 0.6; s.ay = ball.y - uy * 40 + j() * 0.6; } else { s.ax = ball.x - dir * 170; s.ay = ball.y + (s.y < ball.y ? -130 : 130); }
            const al = ((ball.x - s.x) * ux + (ball.y - s.y) * uy) / (dB || 1); s.wantA = dB < s.r + RB + 50 && al > 0.45 && ctx.rand() < 0.85; const e = ctx.rand(-0.22, 0.22); s.kx = ux - uy * e; s.ky = uy + ux * e;
          } else { const back = s.k % 2 === 0; s.ax = back ? own + (ball.x - own) * 0.35 : ball.x - dir * 260; s.ay = back ? CY + (ball.y - CY) * 0.55 + j() : ball.y + (s.k > 1 ? 210 : -210) + j(); s.wantA = false; }
        }
        steer(inp, s, s.ax, s.ay, 25); if (s.wantA) { inp.a = true; inp.x = s.kx; inp.y = s.ky; s.wantA = false; }
      },
      draw(g) {
        art.background(g, 'gelo', ctx.time); g.drawImage(rink, 0, 0);
        const s0 = ctx.teamScore(0); const s1 = ctx.teamScore(1);
        art.text(g, s0, CX - 76, CY, pop[0] > 0.3 ? 150 : 120, { color: TEAM[0].cor, stroke: '#ffffff', alpha: 0.9 });
        art.text(g, s1, CX + 76, CY, pop[1] > 0.3 ? 150 : 120, { color: TEAM[1].cor, stroke: '#ffffff', alpha: 0.9 });
        order.sort((a, b) => a.y - b.y); let drawn = false;
        const drawBall = () => { drawn = true; art.shadow(g, ball.x, ball.y + 40, 100); g.save(); g.translate(ball.x, ball.y); g.scale(1 + ball.sq * 0.18, 1 - ball.sq * 0.18); art.prop(g, 'panetone', 0, 0, 132, { angle: ball.rot }); g.restore(); };
        for (const s of order) {
          if (!drawn && ball.y < s.y) drawBall();
          g.fillStyle = TEAM[s.team].cor; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(s.x, s.y + 28, s.r * 1.35, s.r * 0.62, 0, 0, 7); g.fill(); g.globalAlpha = 1;
          const win = freeze > 0 && s.team === scored; art.player(g, s.p, s.x, s.y + 34, { size: s.r * 2.5, face: s.face, anim: freeze > 0 ? (win ? 'win' : 'sad') : s.moving ? 'run' : 'idle', t: ctx.time + s.wob, sx: 1 + s.sq * 0.15, sy: 1 - s.sq * 0.15 });
        }
        if (!drawn) drawBall();
        for (const s of order) art.nameTag(g, s.p, s.x, s.y + 24 - s.r * 2.5);
        for (const i of [0, 1]) art.text(g, `Time ${TEAM[i].nome}`, i ? 1540 : 380, Y0 - 24, 38, { color: TEAM[i].cor, stroke: '#ffffff' });
      },
    };
  },
};
