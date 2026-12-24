// Ferramentas de desenho compartilhadas pelos módulos art-*. Nada aqui toca no DOM ao carregar.
export const INK = '#46285e';
export const TAU = Math.PI * 2;

export function make(w, h) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c;
}

/** Cache com limite de peso (pixels). Ao encher, joga fora só o quarto usado há mais tempo: nunca esvazia de uma vez. */
export function createCache(maxPixels, maxItems = 600) {
  const map = new Map(); let clock = 0; let total = 0;
  return {
    get(key, build) {
      let e = map.get(key);
      if (!e) {
        const v = build(); e = { v, u: 0, n: (v.width * v.height) || v.pixels || 1 };
        if (total + e.n > maxPixels || map.size >= maxItems) {
          const old = [...map.entries()].sort((a, b) => a[1].u - b[1].u);
          for (let i = 0; i < old.length && (i < old.length / 4 || total + e.n > maxPixels); i++) { map.delete(old[i][0]); total -= old[i][1].n; }
        }
        map.set(key, e); total += e.n;
      }
      e.u = ++clock; return e.v;
    },
    has: (key) => map.has(key),
    get size() { return map.size; }, get pixels() { return total; },
  };
}

const hexes = new Map();
function rgb(h) {
  let v = hexes.get(h);
  if (!v) {
    let s = String(h).replace('#', ''); if (s.length === 3) s = s.replace(/./g, '$&$&');
    const n = parseInt(s.slice(0, 6), 16); v = Number.isNaN(n) || s.length < 6 ? [255, 90, 95] : [n >> 16, (n >> 8) & 255, n & 255];
    if (hexes.size > 500) hexes.clear(); hexes.set(h, v);
  }
  return v;
}
export function mix(a, b, k) {
  const x = rgb(a); const y = rgb(b);
  return '#' + [0, 1, 2].map((i) => Math.round(x[i] + (y[i] - x[i]) * k).toString(16).padStart(2, '0')).join('');
}
export const dark = (c, k = 0.24) => mix(c, '#4a1a6e', k);
export const light = (c, k = 0.35) => mix(c, '#fff6dc', k);
export const P = (d) => new Path2D(d);
export function ell(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; }
export function rr(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
/** forma preenchida com luz de cima-esquerda, sombra macia embaixo-direita e contorno */
export function blob(q, path, color, { lw = 3.2, off = 4, sh, hi = 0, ink = INK, inside } = {}) {
  q.save(); q.clip(path);
  q.fillStyle = sh || dark(color); q.fill(path);
  q.save(); q.translate(-off, -off * 0.8); q.fillStyle = color; q.fill(path); q.restore();
  if (hi) { q.save(); q.translate(-off, -off); q.strokeStyle = light(color, 0.55); q.globalAlpha = 0.75; q.lineWidth = hi; q.translate(off * 2.1, off * 2.1); q.stroke(path); q.restore(); }
  if (inside) inside(q);
  q.restore();
  if (lw) line(q, path, ink, lw);
}
export function line(q, path, color = INK, lw = 3.2) { q.lineJoin = q.lineCap = 'round'; q.strokeStyle = color; q.lineWidth = lw; q.stroke(path); }
export function fill(q, path, color) { q.fillStyle = color; q.fill(path); }
export function shine(q, x, y, rx, ry, rot = -0.5, a = 0.55) { q.save(); q.globalAlpha *= a; fill(q, ell(x, y, rx, ry, rot), '#fff'); q.restore(); }
export function starPath(x, y, r, inner = 0.5, n = 5, rot = -Math.PI / 2) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n; const d = i % 2 ? r * inner : r; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); }
  p.closePath(); return p;
}
/** gerador determinístico, para cenários sempre iguais */
export function seeded(s) { return (a = 1, b) => { s = (s * 16807) % 2147483647; const r = s / 2147483647; return b === undefined ? r * a : a + r * (b - a); }; }
