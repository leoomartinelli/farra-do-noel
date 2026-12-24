// Caixa de ferramentas de física e movimento compartilhada pelos minijogos.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Suavização independente do framerate. rate ~ 5 (lento) a 20 (rápido). */
export const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);

/** Move um corpo visto de cima. s: {x,y,vx,vy}. Usa `inp.x/inp.y`. */
export function topdown(s, inp, dt, { speed = 480, accel = 12, ice = false } = {}) {
  const k = ice ? 2.2 : accel;
  s.vx = damp(s.vx || 0, inp.x * speed, k, dt);
  s.vy = damp(s.vy || 0, inp.y * speed, k, dt);
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (Math.abs(inp.x) > 0.15) s.face = inp.x < 0 ? -1 : 1;
  s.moving = Math.hypot(s.vx, s.vy) > 40;
}

/**
 * Corpo de plataforma (vista lateral). s: {x,y,vx,vy}; x,y = PÉS (centro embaixo).
 * plats: [{x,y,w,h,solid?,vx?,vy?}] canto superior esquerdo. Sem solid = só colide por cima.
 * Tem "coyote time", pulo guardado e pulo variável. Devolve true no quadro em que pulou.
 */
export function platformer(s, inp, dt, plats, { speed = 480, gravity = 2800, jump = 1050, accel = 14, w = 50, h = 80, ice = false, airJumps = 0, maxFall = 1500 } = {}) {
  s.vx = damp(s.vx || 0, inp.x * speed, ice ? 2.2 : accel, dt);
  if (Math.abs(inp.x) > 0.15) s.face = inp.x < 0 ? -1 : 1;
  s.coyote = s.ground ? 0.1 : (s.coyote || 0) - dt;
  s.buffer = inp.aPressed ? 0.12 : (s.buffer || 0) - dt;
  if (s.ground) s.airLeft = airJumps;
  let jumped = false;
  if (s.buffer > 0 && (s.coyote > 0 || s.airLeft > 0)) {
    if (s.coyote <= 0) s.airLeft--;
    s.vy = -jump; s.buffer = 0; s.coyote = 0; s.ground = null; jumped = true; s.cut = true;
  }
  if (s.cut && !inp.a && s.vy < -jump * 0.4) { s.vy *= 0.5; s.cut = false; }
  s.vy = Math.min((s.vy || 0) + gravity * dt, maxFall);
  if (s.ground) { s.x += (s.ground.vx || 0) * dt; s.y += Math.max(0, s.ground.vy || 0) * dt; }
  const hw = w / 2;
  s.x += s.vx * dt;
  for (const p of plats) {
    if (!p.solid || p.off) continue;
    if (s.x + hw > p.x && s.x - hw < p.x + p.w && s.y > p.y + 6 && s.y - h < p.y + p.h) {
      s.x = s.x < p.x + p.w / 2 ? p.x - hw : p.x + p.w + hw; s.vx = 0;
    }
  }
  const oldY = s.y; s.y += s.vy * dt; s.ground = null;
  for (const p of plats) {
    if (p.off || s.x + hw <= p.x || s.x - hw >= p.x + p.w) continue;
    const slack = 8 + Math.abs(p.vy || 0) * dt * 2;
    if (s.vy >= 0 && oldY <= p.y + slack && s.y >= p.y - (s.vy === 0 ? 1 : 0)) { s.y = p.y; s.vy = 0; s.ground = p; s.cut = false; }
    else if (p.solid && s.vy < 0 && s.y - h < p.y + p.h && oldY - h >= p.y + p.h - 8) { s.y = p.y + p.h + h; s.vy = 0; }
  }
  s.moving = Math.abs(s.vx) > 40;
  return jumped;
}

/** Empurra círculos que se sobrepõem. list: [{x,y,vx,vy}]. bounce 0..2. Chama onHit(a,b,forca). */
export function separate(list, r, bounce = 0.6, onHit) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i]; const b = list[j];
    let dx = b.x - a.x; let dy = b.y - a.y; let d = Math.hypot(dx, dy);
    const min = (a.r || r) + (b.r || r);
    if (d >= min) continue;
    if (d < 0.01) { dx = 1; dy = 0; d = 1; }
    const nx = dx / d; const ny = dy / d; const push = (min - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = ((a.vx || 0) - (b.vx || 0)) * nx + ((a.vy || 0) - (b.vy || 0)) * ny;
    if (rel > 0) {
      const f = rel * (1 + bounce) / 2;
      a.vx -= nx * f; a.vy -= ny * f; b.vx += nx * f; b.vy += ny * f;
      if (onHit && rel > 80) onHit(a, b, rel);
    }
  }
}
export function keepIn(s, x0, y0, x1, y1) {
  if (s.x < x0) { s.x = x0; if (s.vx < 0) s.vx = 0; } else if (s.x > x1) { s.x = x1; if (s.vx > 0) s.vx = 0; }
  if (s.y < y0) { s.y = y0; if (s.vy < 0) s.vy = 0; } else if (s.y > y1) { s.y = y1; if (s.vy > 0) s.vy = 0; }
}
export const circleRect = (cx, cy, r, x, y, w, h) => {
  const dx = cx - clamp(cx, x, x + w); const dy = cy - clamp(cy, y, y + h);
  return dx * dx + dy * dy < r * r;
};
/** Bot: aponta inp para o alvo. */
export function steer(inp, s, tx, ty, stop = 12) {
  const dx = tx - s.x; const dy = ty - s.y; const d = Math.hypot(dx, dy);
  if (d < stop) { inp.x = 0; inp.y = 0; } else { inp.x = dx / d; inp.y = dy / d; }
}
/** Remove itens de um array sem alocar outro (chame dentro do update). */
export function sweep(arr, dead) {
  let n = 0;
  for (let i = 0; i < arr.length; i++) if (!dead(arr[i])) arr[n++] = arr[i];
  arr.length = n;
}
