// Vento na Laje: rajadas empurram todo mundo. Corra contra o vento e segure firme enquanto durar o fôlego.
import { topdown, separate, steer, damp, clamp, sweep } from '../core/kit.js';

const CX = 960; const CY = 612; const HW = 720; const HH = 362; const MAXF = 1.5; const R = 43;
const FLY = ['meia', 'gorro', 'bota', 'laco'];

export default {
  id: 'vento-na-laje',
  name: 'Vento na Laje',
  emoji: '💨',
  desc: 'Não deixe o vento derrubar você da laje!',
  howto: 'Joystick anda, segure A para se agarrar',
  category: 'sobrevivencia',
  win: 'survival',
  duration: 48,
  minPlayers: 1,
  controls: { kind: 'stick', a: 'Segurar' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length;
    const all = ctx.players.map((p, i) => { const a = (i / n) * 6.283 + 0.4; return { p, x: CX + Math.cos(a) * (n > 1 ? 270 : 0), y: CY + Math.sin(a) * (n > 1 ? 170 : 0), vx: 0, vy: 0, face: 1, breath: MAXF, tired: false, grip: false, hit: 0, fall: 0, react: 0, w: -1, m: ctx.rand(0.5, 0.85), hold: 0, aimS: 0, aimS2: 0 }; });
    const live = all.slice(); const order = all.slice(); const flying = []; const still = { x: 0, y: 0 };
    const half = { w: HW, h: HH }; let shrink = 0; let shT = 0; let mode = 'calma'; let t = 0.7; let dx = 1; let dy = 0; let id = 0; let last = -1; let power = 0; let blow = 0; let len = 1; let emit = 0;
    const lines = Array.from({ length: 44 }, () => ({ a: Math.random(), b: Math.random(), l: 90 + Math.random() * 150, v: 0.8 + Math.random() * 0.6 }));
    const lanes = [];
    const slab = art.layer(HW * 2, HH * 2, (g) => { // piso de caquinho vermelho com neve
      g.fillStyle = '#d98a63'; g.fillRect(0, 0, HW * 2, HH * 2); const c = ['#f2b184', '#eba576', '#f7bd93'];
      for (let y = -8, r = 0; y < HH * 2; y += 106, r++) for (let x = 0, i = 0; x < HW * 2; x += 120, i++) { g.fillStyle = (i + r) % 2 ? '#e8956a' : c[(i * 5 + r) % 3]; g.beginPath(); g.roundRect(x + 3, y + 3, 114, 100, 10); g.fill(); if ((i + r) % 2) { g.fillStyle = 'rgba(255,235,205,.4)'; g.beginPath(); g.moveTo(x + 60, y + 24); g.lineTo(x + 90, y + 53); g.lineTo(x + 60, y + 82); g.lineTo(x + 30, y + 53); g.fill(); } }
      g.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, a, b] of [[200, 130, 110, 40], [1190, 180, 130, 46], [330, 610, 140, 48], [1080, 600, 100, 36], [720, 90, 90, 28]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.ellipse(x + a * 0.6, y + 14, a * 0.6, b * 0.7, 0, 0, 7); g.fill(); }
    });
    function newWind() {
      let k; do k = ctx.randInt(0, ctx.time > 14 ? 7 : 3); while (k === last); last = k; id++;
      const a = k < 4 ? k * Math.PI / 2 : Math.PI / 4 + (k - 4) * Math.PI / 2; dx = Math.cos(a); dy = Math.sin(a); if (Math.abs(dx) < 0.01) dx = 0; if (Math.abs(dy) < 0.01) dy = 0;
      power = (id === 1 ? 330 : 500 + ctx.time * 11) * (dx && dy ? 0.95 : dy ? 0.8 : 1); len = 1.5 + ctx.time * 0.024; mode = 'aviso'; t = Math.max(0.85, 1.35 - ctx.time * 0.012); sfx('whoosh'); lanes.length = 0;
      if (ctx.time > 9) for (let i = 0; i < Math.min(3, 1 + ctx.time / 14); i++) lanes.push({ o: ctx.rand(-0.8, 0.8), k: ctx.pick(FLY) });
    }
    return {
      update(dt) {
        t -= dt;
        if (mode === 'calma' && t <= 0) newWind();
        else if (mode === 'aviso' && t <= 0) { mode = 'sopra'; t = len; sfx('whoosh'); fx.shake(5, 0.3); for (const l of lanes) { const o = l.o * (dx ? half.h : half.w) * (dx && dy ? 1.1 : 1); flying.push({ x: CX - dx * 1100 - dy * o, y: CY - dy * 900 + dx * o, k: l.k, r: 0, vx: dx * 820, vy: dy * 820, hit: new Set() }); } } else if (mode === 'sopra' && t <= 0) { mode = 'calma'; t = Math.max(0.45, 1.3 - ctx.time * 0.022); }
        blow = damp(blow, mode === 'sopra' ? 1 : 0, 9, dt);
        const want = ctx.time > 32 ? 3 : ctx.time > 22 ? 2 : ctx.time > 12 ? 1 : 0; if (want > shrink) { shT += dt; if (shT > 2) { shrink = want; shT = 0; sfx('gelo'); fx.shake(9, 0.3); } }
        half.w = damp(half.w, HW - shrink * 100, 5, dt); half.h = damp(half.h, HH - shrink * 46, 5, dt);
        live.length = 0; emit -= dt;
        for (const s of all) {
          s.hit -= dt; if (ctx.isOut(s.p)) { s.fall += dt; s.x += s.vx * dt * 0.5; s.y += s.vy * dt * 0.5; continue; }
          const i = s.p.input; if (s.breath <= 0 && !s.tired) { s.tired = true; sfx('erro'); ctx.vibrate(s.p, 90); } if (s.tired && s.breath > 0.5) s.tired = false;
          s.grip = i.a && !s.tired && s.hit <= 0; s.breath = clamp(s.breath + (s.grip ? -dt : dt / 2.5), 0, MAXF);
          topdown(s, s.grip || s.hit > 0.3 ? still : i, dt, { speed: 440 });
          const w = power * blow * (s.grip ? 0.06 : 1) * 12 * dt; s.vx += dx * w; s.vy += dy * w; live.push(s);
        }
        separate(live, R, 0.6, (a, b, f) => { if (f > 250) sfx('bate'); });
        for (const f of flying) { f.x += f.vx * dt; f.y += f.vy * dt; f.r += dt * 9; for (const s of live) if (!f.hit.has(s) && Math.hypot(f.x - s.x, f.y - s.y) < 72) { f.hit.add(s); s.hit = 0.45; s.vx += dx * 520; s.vy += dy * 520; sfx('bate'); ctx.vibrate(s.p, 80); fx.burst(s.x, s.y - 40, { type: 'estrela', color: '#ffe27a', count: 9 }); } }
        sweep(flying, (f) => f.x < -300 || f.x > 2220 || f.y < -500 || f.y > 1580);
        if (blow < 0.08) for (const s of live) { s.x = clamp(s.x, CX - half.w + 12, CX + half.w - 12); s.y = clamp(s.y, CY - half.h + 12, CY + half.h - 12); } // sem vento ninguém cai sozinho
        else for (const s of live) { if (dx > 0) s.x = Math.max(s.x, CX - half.w + 12); if (dx < 0) s.x = Math.min(s.x, CX + half.w - 12); if (dy > 0) s.y = Math.max(s.y, CY - half.h + 12); if (dy < 0) s.y = Math.min(s.y, CY + half.h - 12); } // a borda de onde vem o vento é segura
        for (const s of live) if (Math.abs(s.x - CX) > half.w + 8 || Math.abs(s.y - CY) > half.h + 8) { ctx.eliminate(s.p); sfx('cai'); fx.burst(s.x, s.y, { type: 'neve', count: 22 }); fx.float('Uuuuh!', s.x, s.y - 100, s.p.color); }
        if (mode === 'sopra' && emit <= 0) { emit = 0.05; fx.trail(CX - dx * half.w + ctx.rand(-half.w, half.w) * (dy ? 1 : 0.3), CY - dy * half.h + ctx.rand(-half.h, half.h) * (dx ? 1 : 0.3), '#ffffff'); }
      },
      bot(p, inp, dt) {
        const s = all.find((o) => o.p === p); if (s.w !== id) { s.w = id; s.react = ctx.rand(0.25, 0.75); s.hold = ctx.rand(0, 0.5); s.aimS = ctx.rand(-0.5, 0.5); s.aimS2 = ctx.rand(-0.5, 0.5); }
        s.react -= dt; inp.a = false;
        if (mode === 'calma' || s.react > 0) { steer(inp, s, CX + s.aimS * 700, CY + s.aimS2 * 300, 50); inp.x *= 0.6; inp.y *= 0.6; return; }
        steer(inp, s, CX - dx * half.w * s.m - dy * s.aimS * half.w * 1.5, CY - dy * half.h * s.m + dx * s.aimS * half.h * 1.5, 14);
        if (mode === 'sopra') { const room = Math.min(dx ? half.w - (s.x - CX) * Math.sign(dx) : 9999, dy ? half.h - (s.y - CY) * Math.sign(dy) : 9999); inp.x = -dx; inp.y = -dy; if (len - t > s.hold || room < 230) inp.a = !s.tired; }
      },
      draw(g) {
        art.background(g, 'telhados', ctx.time);
        const w = half.w; const h = half.h; const x = CX - w; const y = CY - h;
        g.fillStyle = 'rgba(20,20,60,.3)'; g.fillRect(x + 26, y + 60, w * 2 - 10, h * 2 + 60);
        g.fillStyle = '#b9a189'; g.fillRect(x, y + h * 2 - 4, w * 2, 72); g.fillStyle = '#a28a73'; for (let i = 0; i < w * 2; i += 96) g.fillRect(x + i, y + h * 2, 6, 68); g.fillStyle = '#fff'; g.fillRect(x - 6, y + h * 2 - 8, w * 2 + 12, 14);
        g.drawImage(slab, HW - w, HH - h, w * 2, h * 2, x, y, w * 2, h * 2);
        if (shT > 0) { const m = Math.sin(ctx.time * 9) * 0.15 + 0.45; g.fillStyle = `rgba(255,214,90,${m.toFixed(2)})`; g.fillRect(x, y, 100, h * 2); g.fillRect(x + w * 2 - 100, y, 100, h * 2); g.fillRect(x + 100, y, w * 2 - 200, 50); g.fillRect(x + 100, y + h * 2 - 50, w * 2 - 200, 50); }
        g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(x, y, w * 2, h * 2);
        if (mode === 'aviso') { // setas mostram de onde vem
          const a = Math.atan2(dy, dx); const f = (ctx.time * 2.2) % 1; g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = '#2b5fa8'; g.lineWidth = 7; g.lineJoin = 'round';
          for (let i = -1; i <= 1; i++) { g.save(); g.translate(CX - dx * w * 0.62 + (-dy) * i * 400 + dx * f * 70, CY - dy * h * 0.6 + dx * i * 210 + dy * f * 70); g.rotate(a); g.beginPath(); g.moveTo(-60, -20); g.lineTo(5, -20); g.lineTo(5, -52); g.lineTo(70, 0); g.lineTo(5, 52); g.lineTo(5, 20); g.lineTo(-60, 20); g.closePath(); g.fill(); g.stroke(); g.restore(); }
          for (const l of lanes) { const o = l.o * (dx ? h : w) * (dx && dy ? 1.1 : 1); const ex = clamp(CX - dx * 1100 - dy * o, x - 70, x + w * 2 + 70); const ey = clamp(CY - dy * 900 + dx * o, y - 10, y + h * 2 + 50); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 50, 0, 7); g.fill(); g.stroke(); art.prop(g, l.k, ex, ey, 66); }
        }
        order.sort((a, b) => a.y - b.y);
        for (const s of order) {
          const f = s.fall ? Math.max(0, 1 - s.fall * 1.5) : 1; if (f <= 0) continue; const tilt = s.fall ? s.fall * 8 : s.grip ? 0 : dx * blow * 0.3;
          if (s.grip) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(s.x, s.y + 22, 58, 24, 0, 0, 7); g.fill(); }
          art.player(g, s.p, s.x, s.y + 24, { size: 112 * f, face: s.face, anim: s.fall ? 'fall' : s.hit > 0 ? 'hit' : s.grip ? 'push' : s.moving ? 'run' : 'idle', t: ctx.time, angle: tilt, sx: s.grip ? 1.12 : 1, sy: s.grip ? 0.86 : 1, shadow: !s.fall });
        }
        for (const f of flying) art.prop(g, f.k, f.x, f.y - 30, 100, { angle: f.r });
        if (blow > 0.03) { g.strokeStyle = `rgba(255,255,255,${(blow * 0.6).toFixed(2)})`; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (const l of lines) { const u = ((l.a + ctx.time * l.v) % 1) * 2600 - 1300; const v = (l.b - 0.5) * 2100; const px = CX + dx * u - dy * v; const py = CY + dy * u + dx * v; if (py < 120) continue; g.moveTo(px, py); g.lineTo(px + dx * l.l, py + dy * l.l); } g.stroke(); }
        for (const s of order) if (!s.fall) {
          art.nameTag(g, s.p, s.x, Math.max(168, s.y - (s.grip ? 78 : 92))); const b = s.breath / MAXF;
          if (b < 0.99) { g.fillStyle = 'rgba(30,30,70,.7)'; g.beginPath(); g.roundRect(s.x - 46, s.y + 36, 92, 18, 9); g.fill(); g.fillStyle = s.tired ? '#ff5a5a' : b > 0.4 ? '#5fe08a' : '#ffc93c'; g.beginPath(); g.roundRect(s.x - 43, s.y + 39, Math.max(12, 86 * b), 12, 6); g.fill(); }
        }
      },
    };
  },
};
