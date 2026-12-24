// Dezenas de duendes iguais: mexa o joystick, descubra qual é você e toque 3 sinos.
import { clamp, damp } from '../core/kit.js';

const CROWD = 34; const NEED = 3; const X0 = 90; const X1 = 1830; const Y0 = 316; const Y1 = 1030; const SP = 270; const FR = 8;

export default {
  id: 'cade-eu-na-multidao', name: 'Cadê Eu na Multidão?', emoji: '🔎',
  desc: 'Descubra qual duende é você e toque 3 sinos!', howto: 'Joystick anda, A dá um pulinho',
  category: 'corrida', win: 'race', duration: 50, minPlayers: 1,
  controls: { kind: 'stick', a: 'Pulinho' },
  create(ctx) {
    const { art, fx, sfx } = ctx; const n = ctx.players.length; const total = CROWD + n;
    const fake = { slot: -1, name: '', color: '#3aa76d', char: 'duende' };
    const strip = (anim, len) => Array.from({ length: len }, (_, i) => art.layer(150, 160, (g) => art.player(g, fake, 75, 142, { size: 104, face: 1, anim, t: i / len * (anim === 'run' ? 0.5236 : 2.1), shadow: true })));
    const run = strip('run', FR); const idle = strip('idle', 4);
    const spot = (o, far) => { for (let k = 0; k < 12; k++) { o.x = ctx.rand(X0, X1); o.y = ctx.rand(Y0, Y1); if (!far || !bells.some((b) => Math.hypot(b.x - o.x, b.y - o.y) < 430)) return; } };
    const bells = [];
    const newBell = (b) => { for (let k = 0; k < 20; k++) { b.x = ctx.rand(220, 1700); b.y = ctx.rand(380, 960); if (!bells.some((o) => o !== b && Math.hypot(o.x - b.x, o.y - b.y) < 620)) break; } b.pop = 0; };
    for (let i = 0; i < 2; i++) { const b = { x: 0, y: 0, pop: 1, ring: 0 }; newBell(b); b.pop = 1; bells.push(b); }
    const elves = Array.from({ length: total }, (_, i) => { const e = { i, x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: 0, face: 1, t: 0, ph: ctx.rand(9), z: 0, vz: 0, who: null, m: false }; spot(e, true); return e; });
    const list = ctx.players.map((p, i) => { const e = elves[i]; e.who = p; return { p, i, e, bells: 0, show: 0, moved: 0, conf: 0, lost: ctx.rand(3.2, 6.5), wander: 0, wx: 0, wy: 0, slot: 0 }; });
    const by = new Map(list.map((s) => [s.p, s])); const order = elves.slice();
    const scene = art.layer(1920, 1080, (g) => { art.background(g, 'oficina', 0); g.fillStyle = '#eaf4fd'; g.beginPath(); g.roundRect(20, 180, 1880, 890, 60); g.fill(); g.fillStyle = '#d7e8f6'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(70 + (i * 331) % 1780, 220 + (i * 173) % 820, 40, 9, 0, 0, 7); g.fill(); } g.strokeStyle = '#e23e57'; g.lineWidth = 16; g.setLineDash([46, 46]); g.beginPath(); g.roundRect(20, 180, 1880, 890, 60); g.stroke(); g.setLineDash([]); });
    const swap = (s) => { // some no meio da multidão, longe dos sinos
      const old = s.e; old.who = null; old.t = 0; let e = null; for (let k = 0; k < 30; k++) { const q = ctx.pick(elves); if (!q.who && q !== old && !bells.some((b) => Math.hypot(b.x - q.x, b.y - q.y) < 380)) { e = q; break; } } if (!e) e = elves.find((q) => !q.who && q !== old); e.who = s.p; s.e = e; s.conf = 0; s.lost = ctx.rand(2.4, 6.2);
    };
    return {
      update(dt) {
        for (const b of bells) { b.pop = Math.min(1, b.pop + dt * 3); b.ring = Math.max(0, b.ring - dt); }
        for (const e of elves) {
          let ix = 0; let iy = 0;
          if (e.who) { const s = by.get(e.who); if (ctx.isDone(e.who)) { s.show = 1; } else if (s.show > 0) { s.show -= dt; if (s.show <= 0) swap(s); } else { ix = e.who.input.x; iy = e.who.input.y; if (e.who.input.aPressed && e.z <= 0) e.vz = 420; } } else {
            e.t -= dt; if (e.t <= 0) { e.t = ctx.rand(0.35, 1.7); if (Math.random() < 0.24) { e.dx = e.dy = 0; } else { const a = ctx.rand(6.283); e.dx = Math.cos(a); e.dy = Math.sin(a); } if (Math.random() < 0.08) e.vz = 420; }
            if ((e.x < X0 + 20 && e.dx < 0) || (e.x > X1 - 20 && e.dx > 0)) e.dx *= -1; if ((e.y < Y0 + 20 && e.dy < 0) || (e.y > Y1 - 20 && e.dy > 0)) e.dy *= -1; ix = e.dx; iy = e.dy;
          }
          e.vx = damp(e.vx, ix * SP, 10, dt); e.vy = damp(e.vy, iy * SP, 10, dt); e.x = clamp(e.x + e.vx * dt, X0, X1); e.y = clamp(e.y + e.vy * dt, Y0, Y1); if (Math.abs(ix) > 0.15) e.face = ix < 0 ? -1 : 1; e.m = Math.hypot(e.vx, e.vy) > 40;
          if (e.vz || e.z > 0) { e.z += e.vz * dt; e.vz -= 2000 * dt; if (e.z <= 0) { e.z = 0; e.vz = 0; } }
        }
        for (const s of list) {
          if (ctx.isDone(s.p) || s.show > 0) continue; const e = s.e; if (Math.hypot(s.p.input.x, s.p.input.y) > 0.2) s.moved += dt; let near = 1e9;
          for (const b of bells) { const d = Math.hypot(b.x - e.x, b.y - e.y); near = Math.min(near, d); if (d < 70 && b.pop >= 1 && s.moved > 0) {
            s.bells++; s.show = 0.9; b.ring = 0.6; ctx.addScore(s.p, 1); sfx('sino'); ctx.vibrate(s.p, 120); fx.burst(e.x, e.y - 60, { type: 'estrela', colors: [s.p.color, '#fff'], count: 24 }); fx.ring(b.x, b.y - 40, '#ffd84d', 130); fx.float(s.bells === NEED - 1 ? 'Só falta 1!' : `${s.bells} de ${NEED}`, e.x, e.y - 160, s.p.color); newBell(b);
            if (s.bells >= NEED) ctx.finish(s.p); break; } }
          ctx.setProgress(s.p, s.bells + (s.moved > 0.5 ? Math.max(0, 0.9 - near / 2200) : 0));
        }
      },
      bot(p, inp, dt) {
        const s = by.get(p); const e = s.e; s.conf += dt; s.wander -= dt; inp.a = false;
        if (s.conf < s.lost) { if (s.wander <= 0) { s.wander = ctx.rand(0.4, 0.9); const a = ctx.randInt(0, 7) * Math.PI / 4; s.wx = Math.cos(a); s.wy = Math.sin(a); if (Math.random() < 0.3) inp.a = true; } inp.x = s.wx; inp.y = s.wy; return; }
        let b = bells[0]; if (Math.hypot(bells[1].x - e.x, bells[1].y - e.y) < Math.hypot(b.x - e.x, b.y - e.y)) b = bells[1]; if (s.wander <= 0) { s.wander = 0.3; s.wx = ctx.rand(-70, 70); s.wy = ctx.rand(-70, 70); } const near = Math.hypot(b.x - e.x, b.y - e.y) < 150 ? 0 : 1;
        const dx = b.x + s.wx * near - e.x; const dy = b.y + s.wy * near - e.y; const d = Math.hypot(dx, dy) || 1; inp.x = dx / d * 0.92; inp.y = dy / d * 0.92;
      },
      draw(g) {
        g.drawImage(scene, 0, 0);
        for (let i = 1; i < order.length; i++) { const e = order[i]; let j = i - 1; while (j >= 0 && order[j].y > e.y) { order[j + 1] = order[j]; j--; } order[j + 1] = e; }
        for (const b of bells) { const k = Math.max(0.01, fx.ease.back(b.pop)); g.fillStyle = '#ffe58a'; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(b.x, b.y + 4, (84 + Math.sin(ctx.time * 5) * 7) * k, 40 * k, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
        let bi = 0; const bs = bells[0].y < bells[1].y ? bells : [bells[1], bells[0]];
        const bell = (b) => { const k = Math.max(0.01, fx.ease.back(b.pop)); g.fillStyle = '#7a3f1a'; g.fillRect(b.x - 6, b.y - 40 * k, 12, 42 * k); art.prop(g, 'sino', b.x, b.y - 84 * k + Math.sin(ctx.time * 4) * 5, 112 * k, { angle: Math.sin(ctx.time * (b.ring > 0 ? 34 : 5)) * (b.ring > 0 ? 0.35 : 0.1) }); };
        for (const e of order) {
          while (bi < 2 && bs[bi].y < e.y) bell(bs[bi++]);
          const s = e.who && by.get(e.who); if (s && s.show > 0) { const z = Math.abs(Math.sin(ctx.time * 9)) * 26; art.player(g, s.p, e.x, e.y - z, { size: 122, face: e.face, anim: 'win', t: ctx.time }); art.nameTag(g, s.p, e.x, e.y - z - 122); continue; }
          const img = e.m ? run[Math.floor((ctx.time + e.ph) / 0.5236 * FR) % FR] : idle[Math.floor((ctx.time + e.ph) / 2.1 * 4) % 4]; if (e.face < 0) { g.save(); g.translate(e.x, e.y - e.z); g.scale(-1, 1); g.drawImage(img, -75, -142); g.restore(); } else g.drawImage(img, e.x - 75, e.y - e.z - 142);
        }
        while (bi < 2) bell(bs[bi++]);
        // placar de sinos
        const w = Math.min(280, 1860 / n - 14); const alto = n > 6; // muita gente: nome em cima, sinos embaixo
        for (const s of list) {
          const x = 960 + (s.i - (n - 1) / 2) * (w + 14) - w / 2; const bx = alto ? x + w / 2 - 34 : x + w - 98; const by = alto ? 184 : 169;
          g.fillStyle = s.p.color; g.beginPath(); g.roundRect(x, alto ? 134 : 140, w, alto ? 70 : 60, 26); g.fill();
          if (alto) art.text(g, s.p.name, x + w / 2, 155, 24); else art.text(g, s.p.name, x + 16, 171, 28, { align: 'left' });
          for (let k = 0; k < NEED; k++) { if (k < s.bells) art.prop(g, 'sino', bx + k * 34, by, alto ? 28 : 34); else { g.fillStyle = 'rgba(40,20,60,.3)'; g.beginPath(); g.arc(bx + k * 34, by + 1, alto ? 9 : 11, 0, 7); g.fill(); } }
        }
      },
    };
  },
};
