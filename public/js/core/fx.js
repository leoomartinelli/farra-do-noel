// Efeitos: partículas, ondas, textos que sobem, tremor, clarão e animações (tweens e molas).
// Tudo em listas fixas, com desenhos prontos em cache: nada é criado por quadro.
import { art, COLORS } from './art.js';

export const ease = {
  linear: (t) => t,
  out: (t) => 1 - (1 - t) ** 3, in: (t) => t ** 3, inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * 2.094) + 1),
  bounce: (t) => { const n = 7.5625; const d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};

const TAU = Math.PI * 2; const W = 1920; const H = 1080;
const PARTY = [...COLORS, '#ffffff'];
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- desenhos prontos (um por tipo e cor) ----------
const NEVE = 0; const CONFETE = 1; const ESTRELA = 2; const FUMACA = 3; const FAISCA = 4; const RASTRO = 5; const VERSO = 6;
const TYPES = { neve: NEVE, confete: CONFETE, estrela: ESTRELA, fumaca: FUMACA, faisca: FAISCA };
const S = 64; // lado do desenho; meio = 32
const blob = (q, x, y, r, stops) => { const l = q.createRadialGradient(x, y, 0, x, y, r); for (const [o, a] of stops) l.addColorStop(o, `rgba(255,255,255,${a})`); q.fillStyle = l; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); };
const star = (q, r, k) => { q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - TAU / 4; const d = i % 2 ? r * k : r; q.lineTo(32 + Math.cos(a) * d, 32 + Math.sin(a) * d); } q.closePath(); };
const PAINT = [
  (q, tint) => { blob(q, 32, 32, 28, [[0, 1], [0.62, 1], [0.8, 0.55], [1, 0]]); tint(); const l = q.createRadialGradient(25, 23, 10, 28, 27, 32); l.addColorStop(0, 'rgba(50,90,170,0)'); l.addColorStop(1, 'rgba(50,90,170,.55)'); q.fillStyle = l; q.fillRect(0, 0, S, S); blob(q, 26, 24, 15, [[0, 0.95], [1, 0]]); },
  (q, tint) => { q.fillStyle = '#fff'; q.beginPath(); q.roundRect(10, 17, 44, 30, 5); q.fill(); tint(); q.fillStyle = 'rgba(255,255,255,.35)'; q.beginPath(); q.roundRect(10, 17, 44, 11, 5); q.fill(); },
  (q, tint) => { blob(q, 32, 32, 30, [[0, 0.75], [0.4, 0.22], [1, 0]]); q.fillStyle = '#fff'; star(q, 31, 0.3); q.fill(); tint(); q.fillStyle = 'rgba(255,255,255,.9)'; star(q, 17, 0.36); q.fill(); },
  (q, tint) => { for (const [x, y, r] of [[32, 32, 22], [20, 35, 15], [44, 36, 15], [27, 21, 14], [40, 23, 13]]) blob(q, x, y, r, [[0, 0.8], [0.6, 0.6], [1, 0]]); tint(); blob(q, 26, 23, 15, [[0, 0.5], [1, 0]]); },
  (q, tint) => { q.save(); q.translate(32, 32); q.scale(1, 0.2); q.translate(-32, -32); blob(q, 40, 32, 22, [[0, 1], [0.5, 0.9], [1, 0]]); blob(q, 26, 32, 26, [[0, 0.8], [1, 0]]); q.restore(); tint(); q.save(); q.translate(32, 32); q.scale(1, 0.12); q.translate(-32, -32); blob(q, 43, 32, 17, [[0, 1], [0.5, 0.8], [1, 0]]); q.restore(); },
  (q, tint) => { blob(q, 32, 32, 31, [[0, 0.85], [0.35, 0.5], [1, 0]]); tint(); },
  (q, tint) => { q.fillStyle = '#fff'; q.beginPath(); q.roundRect(10, 17, 44, 30, 5); q.fill(); tint(); q.fillStyle = 'rgba(30,10,50,.28)'; q.beginPath(); q.roundRect(10, 17, 44, 30, 5); q.fill(); },
];
const sprites = PAINT.map(() => new Map());
function sprite(type, color) {
  const m = sprites[type]; let c = m.get(color);
  if (!c) {
    if (m.size > 60) m.clear(); // cores infinitas não podem encher a memória
    c = art.layer(S, S, (q) => { PAINT[type](q, () => { q.globalCompositeOperation = 'source-atop'; q.fillStyle = color; q.fillRect(0, 0, S, S); }); });
    m.set(color, c);
  }
  return c;
}
// contorno que dá leitura: escuro em cor clara, branco em cor escura
const strokes = new Map();
function strokeFor(color) {
  let s = strokes.get(color);
  if (!s) {
    const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color); let lum = 1;
    if (h) { const v = h[1].length === 3 ? [...h[1]].map((x) => x + x).join('') : h[1]; lum = (parseInt(v.slice(0, 2), 16) * 0.3 + parseInt(v.slice(2, 4), 16) * 0.59 + parseInt(v.slice(4), 16) * 0.11) / 255; }
    s = lum > 0.42 ? '#3b1d4a' : '#ffffff'; if (strokes.size > 200) strokes.clear(); strokes.set(color, s);
  }
  return s;
}

export function createFx() {
  const MAX = 500; const TRAILS = 160; const RINGS = 24; const FLOATS = 30; const SHAKE_MAX = 18;
  const blank = () => ({ on: false, type: 0, s: null, s2: null, x: 0, y: 0, vx: 0, vy: 0, l: 0, m: 1, r: 0, a: 0, va: 0, f: 0, vf: 0, grav: 0, drag: 0 });
  const parts = Array.from({ length: MAX }, blank); let cur = 0; let alive = 0;
  const trails = Array.from({ length: TRAILS }, blank); let tcur = 0; let talive = 0;
  const rings = Array.from({ length: RINGS }, () => ({ on: false, x: 0, y: 0, r: 0, c: '#fff', t: 0, d: 1 })); let rcur = 0;
  const floats = Array.from({ length: FLOATS }, () => ({ on: false, text: '', x: 0, y: 0, color: '', stroke: '', t: 0 })); let fcur = 0;
  const tweens = []; const done = []; const springs = [];
  let time = 0; let epoch = 0; let rain = 0; let rainAcc = 0;
  let shAmp = 0; let shT = 0; let shDur = 1; let shAge = 0;
  let flC = '#fff'; let flT = 0; let flDur = 0; let flLast = -9;

  function spawn(type, color, x, y, vx, vy, size, life) {
    const q = parts[cur]; cur = (cur + 1) % MAX;
    q.on = true; q.type = type; q.s = sprite(type, color); q.s2 = type === CONFETE ? sprite(VERSO, color) : null;
    q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.r = size; q.l = q.m = life;
    q.a = Math.random() * TAU; q.va = 0; q.f = Math.random() * TAU; q.vf = 0;
    if (type === CONFETE) { q.grav = 520; q.drag = 2.4; q.va = rnd(-4, 4); q.vf = rnd(5, 12); }
    else if (type === ESTRELA) { q.grav = 160; q.drag = 2; q.va = rnd(-5, 5); q.vf = rnd(9, 15); }
    else if (type === FUMACA) { q.grav = -70; q.drag = 3.2; q.va = rnd(-0.8, 0.8); }
    else if (type === FAISCA) { q.grav = 700; q.drag = 1.6; }
    else { q.grav = 620; q.drag = 1.2; }
    return q;
  }
  function unlink(obj, key) { // solta a propriedade das animações anteriores
    for (let i = 0; i < tweens.length; i++) { const w = tweens[i]; if (w.obj !== obj || w.dead) continue; const k = w.keys.indexOf(key); if (k >= 0) { w.keys.splice(k, 1); w.from.splice(k, 1); w.to.splice(k, 1); if (!w.keys.length) w.dead = true; } }
  }
  function spring(obj, force, uniform) {
    if (!obj) return;
    unlink(obj, 'sx'); unlink(obj, 'sy');
    let s = null; for (const o of springs) if (o.obj === obj) s = o;
    if (!s) { if (springs.length > 60) { const o = springs.shift(); o.obj.sx = o.obj.sy = 1; } s = { obj, f: 0, t: 0, uniform: false }; springs.push(s); }
    s.f = Math.max(-0.6, Math.min(0.6, force)); s.t = 0; s.uniform = uniform; pose(s);
  }
  function pose(s) { const k = s.f * Math.exp(-6.5 * s.t) * Math.cos(21 * s.t); s.obj.sx = 1 + k; s.obj.sy = s.uniform ? 1 + k : 1 - k * 0.85; }

  const fx = {
    ease,
    /**
     * Estouro de partículas. o: {color|colors, count=14, type:'neve'|'confete'|'estrela'|'fumaca'|'faisca', speed=300}
     * extras opcionais: angle (direção, rad), spread (abertura, rad; padrão tudo), size, life (multiplicadores, 1 = normal)
     */
    burst(x, y, o = {}) {
      const type = TYPES[o.type] ?? NEVE; const n = Math.min(80, o.count ?? 14); const sp = o.speed ?? 300; const size = o.size || 1; const life = o.life || 1;
      const mid = o.angle ?? -Math.PI / 2; const open = o.angle === undefined && o.spread === undefined ? TAU : o.spread ?? 0.9;
      for (let i = 0; i < n; i++) {
        const c = o.colors ? o.colors[i % o.colors.length] : o.color || (type === CONFETE ? PARTY[i % PARTY.length] : type === ESTRELA || type === FAISCA ? '#ffd84d' : '#ffffff');
        const a = mid + (open === TAU ? (i + Math.random()) / n - 0.5 : Math.random() - 0.5) * open; const v = sp * rnd(0.35, 1.25); // leque bem distribuído
        const vx = Math.cos(a) * v; const vy = Math.sin(a) * v;
        if (type === CONFETE) spawn(type, c, x, y, vx * 1.7, vy * 1.7 - sp * 0.6, rnd(22, 34) * size, rnd(1.5, 2.4) * life);
        else if (type === ESTRELA) spawn(type, c, x, y, vx * 1.3, vy * 1.3, rnd(26, 54) * size, rnd(0.5, 1) * life);
        else if (type === FUMACA) spawn(type, c, x + vx * 0.03, y + vy * 0.03, vx * 0.7, vy * 0.7, rnd(44, 76) * size, rnd(0.55, 1) * life);
        else if (type === FAISCA) spawn(type, c, x, y, vx * 2, vy * 2, rnd(9, 15) * size, rnd(0.25, 0.55) * life);
        else spawn(type, c, x, y, vx, vy - sp * 0.25, rnd(10, 27) * size, rnd(0.45, 0.95) * life);
      }
    },
    /** texto que salta, sobe e some (pontos, "Uau!") */
    float(text, x, y, color = '#fff') {
      let up = 0; for (const f of floats) if (f.on && f.t < 0.35 && Math.abs(f.x - x) < 90 && Math.abs(f.y - y + up) < 40) up += 46; // não empilha um sobre o outro
      const f = floats[fcur]; fcur = (fcur + 1) % FLOATS;
      f.on = true; f.text = String(text); f.x = Math.max(70, Math.min(W - 70, x)); f.y = Math.max(230, Math.min(H - 40, y - up)); f.color = color; f.stroke = strokeFor(color); f.t = 0;
    },
    /** onda de choque; r = raio final */
    ring(x, y, color = '#fff', r = 100) { const q = rings[rcur]; rcur = (rcur + 1) % RINGS; q.on = true; q.x = x; q.y = y; q.c = color; q.r = r; q.t = 0; q.d = 0.32 + Math.min(0.3, r / 1200); },
    /** rastro macio; pode chamar todo quadro */
    trail(x, y, color = '#fff', size = 60) {
      const q = trails[tcur]; tcur = (tcur + 1) % TRAILS;
      q.on = true; q.s = sprite(RASTRO, color); q.x = x + rnd(-4, 4); q.y = y + rnd(-4, 4); q.vx = rnd(-12, 12); q.vy = rnd(-22, 4); q.r = size * rnd(0.8, 1.1); q.l = q.m = rnd(0.32, 0.48);
    },
    /** tremor macio. amount em pixels (máx. 18) */
    shake(amount = 10, dur = 0.25) {
      const now = shT > 0 ? shAmp * (shT / shDur) ** 2 : 0; const a = Math.min(SHAKE_MAX, amount);
      if (a < now) return; // um tremor fraco não corta um forte
      shAmp = a; shDur = shT = Math.max(0.12, Math.min(1.2, dur)); if (now === 0) shAge = 0;
    },
    /** clarão suave (alfa máx. 0.35 e no mínimo 1,2 s entre um e outro, por causa de epilepsia) */
    flash(color = '#fff', dur = 0.4) { if (time - flLast < 1.2) return; flLast = time; flC = color; flT = 0; flDur = Math.max(0.25, Math.min(1.2, dur)); },
    /** chuva de confete por dur segundos (0 para parar) */
    confettiRain(dur = 4) { rain = dur; },
    /** amassa e volta com mola: anima obj.sx/obj.sy. força > 0 achata (pouso), < 0 estica (pulo) */
    squash(obj, force = 0.28) { spring(obj, force, false); },
    /** pop(obj, força): cresce e volta com mola. pop(x, y, cor): estalinho visual (onda + brilhos) */
    pop(a, b, c) { if (typeof a === 'number') { fx.ring(a, b, c || '#fff', 70); fx.burst(a, b, { type: 'estrela', color: c || '#ffd84d', count: 7, speed: 230, size: 0.8 }); } else spring(a, b ?? 0.3, true); },
    /**
     * Anima propriedades numéricas. ex.: fx.tween(o, {y: 100}, .4, 'back', aoFim, atraso)
     * Um tween novo assume a propriedade do anterior (o anterior, se ficar vazio, não chama aoFim).
     */
    tween(obj, to, dur = 0.3, e = 'out', onEnd, delay = 0) {
      const w = { obj, keys: [], from: [], to: [], dur, e: typeof e === 'function' ? e : ease[e] || ease.out, t: -delay, onEnd, dead: false, started: false };
      for (const k in to) {
        unlink(obj, k); w.keys.push(k); w.to.push(to[k]); w.from.push(0);
        if (k === 'sx' || k === 'sy') for (let i = springs.length - 1; i >= 0; i--) if (springs[i].obj === obj) springs.splice(i, 1);
      }
      start(w); tweens.push(w);
    },
    /** para as animações do objeto onde estiverem */
    stop(obj) { for (const w of tweens) if (w.obj === obj) w.dead = true; for (let i = springs.length - 1; i >= 0; i--) if (springs[i].obj === obj) springs.splice(i, 1); },
    clear() {
      for (const q of parts) q.on = false; for (const q of trails) q.on = false; for (const q of rings) q.on = false; for (const q of floats) q.on = false;
      for (const w of tweens) w.dead = true; tweens.length = springs.length = 0; alive = talive = 0; rain = shT = flDur = 0; epoch++;
    },
    update(dt) {
      time += dt; alive = talive = 0;
      if (rain > 0) {
        rain -= dt; rainAcc += dt * 60;
        while (rainAcc >= 1) { rainAcc--; const q = spawn(CONFETE, PARTY[(Math.random() * PARTY.length) | 0], rnd(-40, W + 40), rnd(-80, -20), rnd(-60, 60), rnd(120, 300), rnd(24, 40), rnd(5.2, 6.4)); q.vf = rnd(3, 8); }
      }
      for (let i = 0; i < MAX; i++) {
        const q = parts[i]; if (!q.on) continue;
        q.l -= dt; if (q.l <= 0 || q.y > H + 60) { q.on = false; continue; }
        alive++;
        const k = 1 / (1 + q.drag * dt); q.vx *= k; q.vy = (q.vy + q.grav * dt) * k;
        q.f += q.vf * dt; q.a += q.va * dt;
        q.x += (q.type === CONFETE ? q.vx + Math.sin(q.f * 0.45) * 70 : q.vx) * dt; q.y += q.vy * dt;
      }
      for (let i = 0; i < TRAILS; i++) { const q = trails[i]; if (!q.on) continue; q.l -= dt; if (q.l <= 0) { q.on = false; continue; } talive++; q.x += q.vx * dt; q.y += q.vy * dt; }
      for (let i = 0; i < RINGS; i++) { const q = rings[i]; if (q.on && (q.t += dt) >= q.d) q.on = false; }
      for (let i = 0; i < FLOATS; i++) { const f = floats[i]; if (f.on && (f.t += dt) >= 1.1) f.on = false; }
      if (shT > 0) { shT -= dt; shAge += dt; }
      if (flDur > 0 && (flT += dt) >= flDur) flDur = 0;
      for (let i = springs.length - 1; i >= 0; i--) { const s = springs[i]; s.t += dt; if (s.t > 0.75) { s.obj.sx = s.obj.sy = 1; springs.splice(i, 1); } else pose(s); }
      // tweens: primeiro move todos, depois limpa, e só então avisa (o aviso pode criar outros ou chamar clear)
      let n = 0;
      for (let i = 0; i < tweens.length; i++) {
        const w = tweens[i]; if (w.dead) continue;
        w.t += dt;
        if (w.t >= 0) {
          if (!w.started) start(w);
          const p = w.dur > 0 ? Math.min(1, w.t / w.dur) : 1; const v = p >= 1 ? 1 : w.e(p);
          for (let k = 0; k < w.keys.length; k++) w.obj[w.keys[k]] = p >= 1 ? w.to[k] : w.from[k] + (w.to[k] - w.from[k]) * v;
          if (p >= 1) { w.dead = true; if (w.onEnd) done.push(w); continue; }
        }
        tweens[n++] = w;
      }
      tweens.length = n;
      if (done.length) { const e = epoch; for (let i = 0; i < done.length && e === epoch; i++) done[i].onEnd(); done.length = 0; }
    },
    /** chamado pelo motor antes de desenhar o jogo (tremor da tela) */
    camera(g) {
      if (shT <= 0) return;
      const a = shAmp * (shT / shDur) ** 2 * Math.min(1, shAge / 0.03 + 0.3); const t = shAge * 34;
      const x = a * (Math.sin(t * 1.1 + 0.7) * 0.6 + Math.sin(t * 1.93) * 0.4); const y = a * (Math.cos(t * 1.27) * 0.6 + Math.sin(t * 2.21 + 1.3) * 0.4);
      const z = 1 + (a * 2) / H; // aproxima um tiquinho para a borda da tela nunca aparecer
      g.translate(W / 2 + x, H / 2 + y); g.scale(z, z); g.translate(-W / 2, -H / 2);
    },
    draw(g) {
      const m = g.getTransform ? g.getTransform() : null;
      const A = (m && m.a) || 1; const B = (m && m.b) || 0; const C = (m && m.c) || 0; const D = (m && m.d) || 1; const E = (m && m.e) || 0; const F = (m && m.f) || 0;
      if (talive) for (let i = 0; i < TRAILS; i++) {
        const q = trails[i]; if (!q.on) continue; const k = q.l / q.m; const r = q.r * (0.35 + 0.65 * k);
        g.globalAlpha = k * 0.85; g.drawImage(q.s, q.x - r / 2, q.y - r / 2, r, r);
      }
      if (alive) {
        for (let i = 0; i < MAX; i++) {
          const q = parts[i]; if (!q.on) continue;
          const k = q.l / q.m; let r = q.r;
          if (q.type === NEVE) { r *= Math.min(1, 0.35 + k * 1.3); g.globalAlpha = Math.min(1, k * 3); g.drawImage(q.s, q.x - r / 2, q.y - r / 2, r, r); continue; }
          let c = Math.cos(q.a); let s = Math.sin(q.a); let fy = 1; let img = q.s;
          if (q.type === CONFETE) { fy = Math.cos(q.f); if (fy < 0) img = q.s2; if (fy > -0.12 && fy < 0.12) fy = 0.12; g.globalAlpha = Math.min(1, k * 5); }
          else if (q.type === ESTRELA) { r *= Math.min(1, k * 2.2) * (0.82 + 0.18 * Math.sin(q.f)); g.globalAlpha = Math.min(1, k * 2.5); }
          else if (q.type === FUMACA) { r *= 1.55 - k * 0.95; g.globalAlpha = k * k * 0.85; }
          else { const v = Math.hypot(q.vx, q.vy) || 1; c = q.vx / v; s = q.vy / v; r = Math.max(26, Math.min(130, v * 0.14)); fy = (q.r * 5) / r; g.globalAlpha = Math.min(1, k * 2.5); }
          // matriz = tela × posição × giro × escala (sem save/restore)
          g.setTransform((A * c + C * s), (B * c + D * s), (C * c - A * s) * fy, (D * c - B * s) * fy, A * q.x + C * q.y + E, B * q.x + D * q.y + F);
          g.drawImage(img, -r / 2, -r / 2, r, r);
        }
        g.setTransform(A, B, C, D, E, F);
      }
      for (let i = 0; i < RINGS; i++) {
        const q = rings[i]; if (!q.on) continue; const t = q.t / q.d; const r = q.r * (0.15 + 0.85 * ease.out(t)); const w = Math.max(1.5, (1 - t) * Math.min(26, 8 + q.r * 0.12));
        g.strokeStyle = q.c; g.globalAlpha = (1 - t) * 0.3; g.lineWidth = w * 2.4; g.beginPath(); g.arc(q.x, q.y, r * 0.92, 0, TAU); g.stroke();
        g.globalAlpha = (1 - t * t) * 0.95; g.lineWidth = w; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.stroke();
        g.strokeStyle = '#fff'; g.globalAlpha = (1 - t) * 0.8; g.lineWidth = w * 0.35; g.beginPath(); g.arc(q.x, q.y, r + w * 0.25, 0, TAU); g.stroke();
      }
      g.globalAlpha = 1;
      for (let j = 0; j < FLOATS; j++) { // do mais antigo para o mais novo
        const f = floats[(fcur + j) % FLOATS]; if (!f.on) continue;
        const z = Math.max(0.05, ease.elastic(Math.min(1, f.t / 0.55))) * 1.1; const up = 95 * ease.out(Math.min(1, f.t / 1.1)); const a = Math.min(1, (1.1 - f.t) * 4);
        g.setTransform(A * z, B * z, C * z, D * z, A * f.x + C * (f.y - up) + E, B * f.x + D * (f.y - up) + F);
        art.text(g, f.text, 0, 0, 48, { color: f.color, stroke: f.stroke, alpha: a });
      }
      g.setTransform(A, B, C, D, E, F);
      if (flDur > 0) { const t = flT / flDur; g.globalAlpha = 0.35 * (t < 0.18 ? t / 0.18 : (1 - (t - 0.18) / 0.82) ** 2); g.fillStyle = flC; g.fillRect(0, 0, W, H); }
      g.globalAlpha = 1;
    },
  };
  function start(w) { w.started = w.t >= 0; for (let i = 0; i < w.keys.length; i++) { const v = w.obj[w.keys[i]]; w.from[i] = Number.isFinite(v) ? v : w.keys[i] === 'sx' || w.keys[i] === 'sy' || w.keys[i] === 'alpha' ? 1 : 0; } }
  // desenha já as cores mais comuns para o primeiro estouro não engasgar
  if (globalThis.document && sprites[NEVE].size === 0) for (const c of PARTY) for (let t = 0; t < PAINT.length; t++) sprite(t, c);
  return fx;
}
