// Cenários em camadas (sem contorno, contraste baixo: o jogo é que se destaca) e plataformas em fatias.
import { INK, TAU, make, createCache, mix, dark, light, P, ell, rr, blob, line, fill, starPath, seeded } from './art-util.js';
const W = 1920; const H = 1080; const MX = 32; const MY = 18; // sobra nas bordas para o tremor de câmera
const LIGHTS = ['#ff8a8f', '#ffd980', '#8fe0a8', '#8cc8ff', '#dcaaff'];

function grad(q, y0, y1, ...stops) { const l = q.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l; }
const sky = (q, ...c) => { q.fillStyle = grad(q, 0, 900, ...c); q.fillRect(-MX, -MY, W + 2 * MX, H + 2 * MY); };
function glow(q, x, y, r, c, a = 1) { const l = q.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c); l.addColorStop(1, c.slice(0, 7) + '00'); q.save(); q.globalAlpha = a; q.fillStyle = l; q.fillRect(x - r, y - r, 2 * r, 2 * r); q.restore(); }
function hill(q, y, amp, color, seed, bottom) {
  const r = seeded(seed); const p = new Path2D(); const a = r(TAU); const b2 = r(TAU); const f = r(1.4, 2.4);
  const at = (x) => y + Math.sin((x / W) * TAU * 0.5 * f + a) * amp + Math.sin((x / W) * TAU * 1.3 * f + b2) * amp * 0.35;
  p.moveTo(-60, H + 60); for (let x = -60; x <= W + 60; x += 20) p.lineTo(x, at(x)); p.lineTo(W + 60, H + 60); p.closePath();
  fill(q, p, bottom ? grad(q, y - amp, H, color, bottom) : color); return at;
}
function peaks(q, y, h, c, seed, cap = '#fff') {
  const r = seeded(seed);
  for (let x = -120; x < W + 200;) {
    const w = r(260, 430); const t = y - r(h * 0.55, h); const cx = x + w * 0.5;
    fill(q, P(`M${x - w * 0.35},${y + 30} L${cx - 16},${t + 10} Q${cx},${t - 8} ${cx + 16},${t + 10} L${x + w * 1.35},${y + 30} Z`), grad(q, t, y, c, mix(c, '#ffffff', 0.18)));
    fill(q, P(`M${cx + 5},${t + 2} L${cx + 16},${t + 10} L${x + w * 1.35},${y + 30} L${cx + w * 0.1},${y + 30} Z`), dark(c, 0.12));
    const s = (y - t) * 0.34; const e = (w * 0.85 * s) / (y - t);
    fill(q, P(`M${cx - 16},${t + 10} Q${cx},${t - 8} ${cx + 16},${t + 10} L${cx + e},${t + s} L${cx + e * 0.45},${t + s * 0.75} L${cx + e * 0.1},${t + s * 1.15} L${cx - e * 0.35},${t + s * 0.72} L${cx - e},${t + s} Z`), cap); x += w * r(0.62, 0.9);
  }
}
function pine(q, x, y, h, c, snow) {
  const w = h * 0.33; fill(q, rr(x - h * 0.035, y - h * 0.12, h * 0.07, h * 0.14, 2), mix(c, '#5a3a5a', 0.5));
  for (const [a, b, k] of [[0.08, 0.5, 1], [0.32, 0.74, 0.78], [0.55, 1, 0.54]]) {
    const y0 = y - h * a; const y1 = y - h * b; const u = w * k;
    fill(q, P(`M${x},${y1} Q${x + u * 0.35},${y0 - (y0 - y1) * 0.35} ${x + u},${y0} Q${x + u * 0.5},${y0 + h * 0.05} ${x},${y0 + h * 0.02} Q${x - u * 0.5},${y0 + h * 0.05} ${x - u},${y0} Q${x - u * 0.35},${y0 - (y0 - y1) * 0.35} ${x},${y1} Z`), c);
    if (snow) fill(q, P(`M${x},${y1} Q${x + u * 0.25},${y1 + (y0 - y1) * 0.5} ${x + u * 0.42},${y1 + (y0 - y1) * 0.62} Q${x + u * 0.15},${y1 + (y0 - y1) * 0.5} ${x},${y1 + (y0 - y1) * 0.62} Q${x - u * 0.2},${y1 + (y0 - y1) * 0.5} ${x - u * 0.42},${y1 + (y0 - y1) * 0.62} Q${x - u * 0.25},${y1 + (y0 - y1) * 0.5} ${x},${y1} Z`), snow);
  }
}
const row = (q, at, n, h0, h1, c, seed, snow) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = ((i + r(0.1, 0.9)) / n) * (W + 100) - 50; pine(q, x, at(x) + 12, r(h0, h1), c, snow); } };
function stars(q, n, seed, maxY = 520) { const r = seeded(seed); for (let i = 0; i < n; i++) { q.globalAlpha = r(0.25, 0.8); fill(q, ell(r(W), r(maxY), r(1.2, 3)), '#fff6dc'); } q.globalAlpha = 1; }
const moon = (q, x, y, r, c = '#fff3cf') => { glow(q, x, y, r * 3.4, '#fff0c8', 0.38); fill(q, ell(x, y, r), c); q.globalAlpha = 0.5; for (const [a, b, k] of [[-0.3, -0.2, 0.2], [0.35, 0.25, 0.15], [0.05, 0.5, 0.11], [0.3, -0.4, 0.09]]) fill(q, ell(x + a * r, y + b * r, k * r), mix(c, '#d9b98a', 0.45)); q.globalAlpha = 1; };
function cloud(q, x, y, s, c, a = 0.5) { q.save(); q.globalAlpha = a; fill(q, P(`M${x - 90 * s},${y} a${34 * s},${34 * s} 0 0 1 ${26 * s},${-56 * s} a${50 * s},${50 * s} 0 0 1 ${88 * s},${-18 * s} a${38 * s},${38 * s} 0 0 1 ${60 * s},${28 * s} a${24 * s},${24 * s} 0 0 1 ${6 * s},${46 * s} Z`), c); q.restore(); }
/** casinha; devolve janelas acesas em L */
function house(q, x, y, w, h, wall, roof, L, r, snowC = '#f4f6ff') {
  fill(q, rr(x, y - h, w, h + 20, 4), grad(q, y - h, y, wall, dark(wall, 0.18))); const rh = w * 0.46;
  const cx = x + w * r(0.62, 0.74); fill(q, rr(cx, y - h - rh * 0.95, w * 0.13, rh * 0.8, 3), dark(roof, 0.2)); fill(q, rr(cx - 4, y - h - rh * 0.98, w * 0.13 + 8, 11, 5), snowC);
  fill(q, P(`M${x - w * 0.12},${y - h + 8} L${x + w * 0.5 - 6},${y - h - rh} Q${x + w * 0.5},${y - h - rh - 6} ${x + w * 0.5 + 6},${y - h - rh} L${x + w * 1.12},${y - h + 8} Z`), roof);
  fill(q, P(`M${x - w * 0.14},${y - h + 4} L${x + w * 0.5 - 6},${y - h - rh - 6} Q${x + w * 0.5},${y - h - rh - 14} ${x + w * 0.5 + 6},${y - h - rh - 6} L${x + w * 1.14},${y - h + 4} q6,14 -10,12 q-10,-14 -22,-8 q-8,-12 -22,-16 L${x + w * 0.5},${y - h - rh + 16} L${x + w * 0.2},${y - h - 14} q-10,20 -20,14 q-12,18 -24,8 q-14,2 -${w * 0.12},-4 Z`), snowC);
  const n = Math.max(1, Math.floor(w / 62)); const lit = '#ffe39a'; const f = Math.max(1, Math.floor(h / 92));
  for (let j = 0; j < f; j++) for (let i = 0; i < n; i++) { const wx = x + (w * (i + 0.5)) / n - 14; const wy = y - h + 24 + j * 82; if (j === f - 1 && i === (n >> 1) && n > 1) { fill(q, P(`M${wx - 3},${y + 4} l0,-44 a17,17 0 0 1 34,0 l0,44 Z`), dark(roof, 0.25)); continue; } glow(q, wx + 14, wy + 17, 52, '#ffe39a', 0.4); fill(q, rr(wx, wy, 28, 34, 7), lit); fill(q, rr(wx + 12.5, wy, 3, 34, 0), dark(wall, 0.3)); fill(q, rr(wx, wy + 15, 28, 3, 0), dark(wall, 0.3)); fill(q, rr(wx - 4, wy + 32, 36, 6, 3), snowC); L.push([wx + 14, wy + 17, 46, 1]); }
}
function garland(q, x0, y0, x1, y1, sag, L, n, wire = '#5b5a86') {
  const p = P(`M${x0},${y0} Q${(x0 + x1) / 2},${(y0 + y1) / 2 + sag * 2} ${x1},${y1}`); line(q, p, wire, 4);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const x = x0 + (x1 - x0) * t; const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1; const k = i % 5; fill(q, rr(x - 4, y, 8, 7, 2), wire); fill(q, P(`M${x - 6},${y + 6} C${x - 12},${y + 16} ${x - 6},${y + 26} ${x},${y + 28} C${x + 6},${y + 26} ${x + 12},${y + 16} ${x + 6},${y + 6} Z`), LIGHTS[k]); L.push([x, y + 17, 30, k + 2]); }
}
const planks = (q, y, c, n = 5) => { fill(q, rr(-MX, y, W + 2 * MX, H - y + MY, 0), grad(q, y, H, c, dark(c, 0.16))); const l = dark(c, 0.16); for (let i = 0; i < n; i++) { const yy = y + ((H - y) * i * (i + 2)) / (n * (n + 2)); fill(q, rr(-MX, yy, W + 2 * MX, 3, 0), l); for (let x = (i * 263) % 420; x < W; x += 420) fill(q, rr(x, yy, 3, ((H - y) * (2 * i + 3)) / (n * (n + 2)), 0), l); } };
function windowN(q, x, y, w, h, frame) { // janela com noite de neve lá fora
  fill(q, rr(x - 16, y - 16, w + 32, h + 32, 16), frame); q.save(); q.clip(rr(x, y, w, h, 8)); q.fillStyle = grad(q, y, y + h, '#41508f', '#93a9d8'); q.fillRect(x, y, w, h);
  const r = seeded(w + x + 7); for (let i = 0; i < 26; i++) { q.globalAlpha = r(0.4, 0.9); fill(q, ell(x + r(w), y + r(h * 0.8), r(2, 4)), '#fff'); } q.globalAlpha = 1; for (let i = 0; i < 6; i++) pine(q, x + (w * (i + 0.5)) / 6, y + h, h * r(0.3, 0.5), '#5f75ac'); fill(q, ell(x + w / 2, y + h + 12, w * 0.7, 38), '#e6ecff'); q.restore();
  fill(q, rr(x + w / 2 - 5, y, 10, h, 0), frame); fill(q, rr(x, y + h / 2 - 5, w, 10, 0), frame); fill(q, rr(x - 30, y + h + 10, w + 60, 20, 8), light(frame, 0.2));
}
function shelf(q, x, y, w, c, items) { items.forEach(([k, col], i) => { const cx = x + (w * (i + 0.5)) / items.length; if (k === 'caixa') { fill(q, rr(cx - 34, y - 58, 68, 58, 7), col); fill(q, rr(cx - 7, y - 58, 14, 58, 0), light(col, 0.4)); fill(q, ell(cx - 13, y - 64, 13, 8, 0.4), light(col, 0.4)); fill(q, ell(cx + 13, y - 64, 13, 8, -0.4), light(col, 0.4)); } else if (k === 'bola') { fill(q, ell(cx, y - 30, 30), col); fill(q, P(`M${cx - 30},${y - 34} q30,16 60,0 l0,12 q-30,16 -60,0 Z`), light(col, 0.4)); } else if (k === 'urso') { for (const s of [-1, 1]) { fill(q, ell(cx + s * 17, y - 82, 9), col); fill(q, ell(cx + s * 16, y - 8, 12, 9), dark(col, 0.1)); } fill(q, ell(cx, y - 26, 25, 27), col); fill(q, ell(cx, y - 66, 23, 20), light(col, 0.08)); fill(q, ell(cx, y - 60, 10, 7), light(col, 0.45)); } else if (k === 'pote') { fill(q, rr(cx - 25, y - 66, 50, 66, 12), col); fill(q, rr(cx - 28, y - 76, 56, 16, 6), dark(col, 0.25)); fill(q, rr(cx - 16, y - 44, 32, 24, 4), light(col, 0.6)); } else if (k === 'prato') { fill(q, ell(cx, y - 37, 37), col); fill(q, ell(cx, y - 37, 24), light(col, 0.3)); } else { fill(q, rr(cx - 28, y - 34, 56, 26, 6), col); fill(q, rr(cx + 2, y - 58, 24, 28, 5), dark(col, 0.12)); for (const s of [-16, 14]) fill(q, ell(cx + s, y - 8, 10), dark(col, 0.35)); } }); fill(q, rr(x - 14, y, w + 28, 18, 7), c); fill(q, rr(x - 14, y + 13, w + 28, 9, 4), dark(c, 0.25)); }

const DRAW = {
  vila(q, L) {
    sky(q, '#4a4f99', '#7d7cc0', '#c4a6d6', '#f3cdd0'); stars(q, 70, 11, 420); moon(q, 1560, 210, 74); cloud(q, 420, 300, 1.5, '#d9c3e8', 0.35); cloud(q, 1130, 230, 1.1, '#d9c3e8', 0.3);
    peaks(q, 690, 300, '#8f8ac4', 5, '#ddd6f1'); const a = hill(q, 690, 36, '#a9a4d6', 21); row(q, a, 26, 70, 130, '#7f83bd', 3);
    const r = seeded(77); const b = hill(q, 780, 26, '#c3c0e6', 9); const walls = ['#c98f9b', '#b795c4', '#d0a48f', '#8fa3cf', '#c5a07f']; const roofs = ['#8a5f8c', '#75609c', '#96637f'];
    for (let i = 0, x = 20; x < W; i++) { const w = r(120, 190); if (i % 4 !== 2) house(q, x, b(x + w / 2) + 14, w, r(96, 188), walls[i % 5], roofs[i % 3], L, r); else pine(q, x + w / 2, b(x + w / 2) + 16, 210, '#6f86b0', '#dfe3f8'); x += w * r(1.25, 1.45); }
    hill(q, 850, 22, '#dcdcf5', 4, '#b9bfe6'); hill(q, 960, 26, '#eef0ff', 15, '#c8cff0');
    for (const [x, h] of [[70, 300], [1850, 330], [190, 200]]) pine(q, x, 980, h, '#6c8bab', '#eef1ff');
  },
  floresta(q) {
    sky(q, '#7fa9d8', '#b7d3ec', '#e9f1f6'); glow(q, 1400, 240, 420, '#fff4d2', 0.75); let a = hill(q, 640, 40, '#b9d4e4', 3); row(q, a, 30, 160, 260, '#a5c6d8', 8);
    a = hill(q, 730, 36, '#c9dfec', 12); row(q, a, 22, 220, 360, '#86b1c4', 5, '#cfe3ee'); q.fillStyle = grad(q, 520, 820, 'rgba(235,245,250,0)', 'rgba(235,245,250,.75)', 'rgba(235,245,250,0)'); q.fillRect(-MX, 520, W + 64, 300);
    a = hill(q, 830, 30, '#dcebf5', 31); row(q, a, 13, 300, 470, '#6699ab', 17, '#e3eff6'); hill(q, 900, 26, '#edf5fb', 7, '#c4dbec'); hill(q, 990, 20, '#f7fbff', 19, '#d2e3f2');
    for (const [x, h] of [[10, 620], [1915, 680], [150, 420], [1790, 400]]) pine(q, x, 1040, h, '#4f8797', '#eaf4fa');
  },
  gelo(q) {
    sky(q, '#6d8fd0', '#9cc4ea', '#d9f1f8'); for (const [y, c, s] of [[210, '#a4f0d4', 1], [290, '#c6c2ff', 2.2]]) { const p = new Path2D(); p.moveTo(-60, y); for (let x = -60; x <= W + 60; x += 30) p.lineTo(x, y + Math.sin(x / 260 + s) * 55); for (let x = W + 60; x >= -60; x -= 30) p.lineTo(x, y - 170 + Math.sin(x / 260 + s + 0.4) * 60); q.globalAlpha = 0.34; fill(q, p, grad(q, y - 230, y + 50, c + '00', c)); q.globalAlpha = 1; }
    peaks(q, 660, 330, '#93b8e2', 9, '#eaf6ff'); hill(q, 660, 14, '#d5ecf8', 5); q.fillStyle = grad(q, 690, H, '#a9d8ef', '#cdebf8', '#a4d2ee'); q.fillRect(-MX, 700, W + 64, 400);
    const r = seeded(5); q.globalAlpha = 0.5; for (let i = 0; i < 26; i++) { const y = r(730, 1070); fill(q, ell(r(W), y, (y - 640) * r(0.2, 0.6), (y - 640) * 0.018), '#f4fcff'); } q.globalAlpha = 1;
    for (const [x, y, s] of [[150, 780, 1.2], [1730, 800, 1.5], [640, 730, 0.6], [1240, 735, 0.7]]) { fill(q, P(`M${x - 130 * s},${y} L${x - 90 * s},${y - 110 * s} L${x - 20 * s},${y - 190 * s} L${x + 50 * s},${y - 150 * s} L${x + 80 * s},${y - 60 * s} L${x + 140 * s},${y} Z`), '#c3e6f6'); fill(q, P(`M${x - 20 * s},${y - 190 * s} L${x + 50 * s},${y - 150 * s} L${x + 80 * s},${y - 60 * s} L${x + 140 * s},${y} L${x + 10 * s},${y} Z`), '#9fcdea'); fill(q, P(`M${x - 90 * s},${y - 110 * s} L${x - 20 * s},${y - 190 * s} L${x + 50 * s},${y - 150 * s} L${x + 20 * s},${y - 130 * s} L${x - 10 * s},${y - 145 * s} L${x - 40 * s},${y - 105 * s} Z`), '#f6fdff'); fill(q, ell(x, y, 165 * s, 14 * s), '#eaf8ff'); }
  },
  oficina(q, L) {
    fill(q, rr(-MX, -MY, W + 64, H + 36, 0), grad(q, 0, 900, '#b07c62', '#d6a67c')); for (let x = -MX; x < W + MX; x += 120) { fill(q, rr(x, -MY, 4, 900, 0), '#9d6f64'); fill(q, rr(x + 4, -MY, 3, 900, 0), '#cfa68b'); }
    fill(q, rr(-MX, 128, W + 64, 26, 0), '#94655e'); windowN(q, 800, 230, 320, 300, '#8a5c58'); glow(q, 960, 400, 520, '#ffe2b0', 0.28);
    const w = '#8e615c'; shelf(q, 90, 400, 560, w, [['urso', '#cf9a72'], ['bola', '#c9737d'], ['carro', '#7da0c4'], ['caixa', '#87ad8a'], ['bola', '#d3b06c']]); shelf(q, 90, 640, 560, w, [['caixa', '#b98ac0'], ['carro', '#d08a70'], ['pote', '#8fb3c9'], ['urso', '#b98a7a'], ['caixa', '#c9737d']]);
    shelf(q, 1270, 400, 560, w, [['caixa', '#7da0c4'], ['pote', '#c9808a'], ['urso', '#d3a87c'], ['bola', '#87ad8a'], ['carro', '#b98ac0']]); shelf(q, 1270, 640, 560, w, [['bola', '#d3b06c'], ['caixa', '#c9737d'], ['bola', '#7da0c4'], ['caixa', '#87ad8a'], ['urso', '#cf9a72']]);
    garland(q, -40, 150, 660, 150, 40, L, 9, '#7a5560'); garland(q, 660, 150, 1260, 150, 34, L, 8, '#7a5560'); garland(q, 1260, 150, 1960, 150, 40, L, 9, '#7a5560');
    fill(q, rr(-MX, 780, W + 64, 60, 0), '#a37468'); planks(q, 830, '#c4926c');
  },
  sala(q, L) {
    fill(q, rr(-MX, -MY, W + 64, H + 36, 0), grad(q, 0, 900, '#8f6f9e', '#b78fae')); q.globalAlpha = 0.22; for (let x = -10; x < W + 40; x += 110) for (let y = 30, j = 0; y < 740; y += 95, j++) fill(q, starPath(x + (j % 2) * 55, y, 13, 0.4, 4), '#f3d6e4'); q.globalAlpha = 1;
    fill(q, rr(-MX, 740, W + 64, 90, 0), '#a27f9f'); fill(q, rr(-MX, 732, W + 64, 14, 0), '#c3a0bd'); planks(q, 826, '#b98a80');
    windowN(q, 180, 230, 300, 330, '#c7a3bd'); for (const s of [0, 1]) fill(q, s ? P('M520,170 L600,170 C596,360 610,560 606,690 L500,690 C500,560 540,360 520,170 Z') : P('M140,170 L60,170 C64,360 50,560 54,690 L160,690 C160,560 120,360 140,170 Z'), '#b0637f'); fill(q, rr(40, 156, 580, 20, 10), '#8a5f78');
    // lareira
    fill(q, rr(740, 380, 440, 450, 10), '#b57f7e'); for (let r = 0; r < 12; r++) for (let i = 0; i < 6; i++) fill(q, rr(748 + i * 74 - (r % 2) * 30, 392 + r * 36, 66, 29, 6), r % 3 === i % 3 ? '#bf8b87' : '#ad7678'); fill(q, rr(-MX, 826, 0, 0, 0), '#000'); fill(q, P('M830,830 L830,640 Q830,560 960,560 Q1090,560 1090,640 L1090,830 Z'), '#5b3b58'); glow(q, 960, 780, 210, '#ffb066', 0.85);
    fill(q, P('M890,822 C870,770 910,750 905,700 C940,725 945,690 965,665 C975,710 1010,720 1005,755 C1020,750 1022,735 1020,728 C1045,765 1040,800 1026,822 Z'), '#f79a55'); fill(q, P('M925,822 C915,790 945,775 955,735 C970,770 1000,785 990,822 Z'), '#ffd98a'); for (const s of [-0.12, 0.12]) { q.save(); q.translate(960, 818); q.rotate(s); fill(q, rr(-90, -12, 180, 24, 12), '#8a5a55'); q.restore(); }
    fill(q, rr(700, 350, 520, 40, 10), '#d6b3a8'); L.push([960, 760, 150, 1]); garland(q, 710, 390, 1210, 390, 26, L, 9, '#6f8f7d'); [[770, '#c9606e'], [1150, '#6fa483']].forEach(([x, c]) => { fill(q, P(`M${x - 22},400 l44,0 l0,64 q28,14 18,34 q-30,14 -58,2 Z`), c); fill(q, rr(x - 28, 392, 56, 22, 10), '#f3e6ec'); });
    // árvore da sala
    glow(q, 1560, 520, 460, '#ffe6a8', 0.3); fill(q, rr(1535, 770, 50, 80, 4), '#8a5f5c'); for (const [y, w, h] of [[800, 210, 230], [650, 172, 210], [500, 128, 200]]) fill(q, P(`M1560,${y - h} Q${1560 + w * 0.4},${y - 60} ${1560 + w},${y - 10} Q${1560 + w * 0.6},${y + 24} ${1560 + w * 0.3},${y} Q1560,${y + 26} ${1560 - w * 0.3},${y} Q${1560 - w * 0.6},${y + 24} ${1560 - w},${y - 10} Q${1560 - w * 0.4},${y - 60} 1560,${y - h} Z`), grad(q, y - h, y, '#6fa58c', '#558a7c')); fill(q, starPath(1560, 296, 34), '#ffe08a'); L.push([1560, 296, 90, 1]);
    const r = seeded(9); for (let i = 0; i < 22; i++) { const y = r(390, 780); const u = ((y - 330) / 460) * 160; const x = 1560 + r(-u, u); fill(q, ell(x, y, 10), LIGHTS[i % 5]); L.push([x, y, 30, (i % 5) + 2]); } for (const [x, w, h, c] of [[1400, 90, 70, '#c9606e'], [1500, 70, 54, '#7f9fcb'], [1650, 100, 80, '#b78ac8']]) { fill(q, rr(x, 850 - h, w, h, 8), c); fill(q, rr(x + w / 2 - 7, 850 - h, 14, h, 0), '#f2dca0'); }
    fill(q, ell(960, 960, 560, 72), '#b5657c'); fill(q, ell(960, 958, 500, 58), '#cc8a98'); fill(q, ell(960, 957, 440, 46), '#b5657c');
  },
  noite(q, L) {
    sky(q, '#232a63', '#3b4688', '#6a72b4', '#9a97cc'); stars(q, 190, 23, 780); moon(q, 420, 270, 120); cloud(q, 1250, 330, 2.2, '#8c91cc', 0.32); cloud(q, 700, 520, 1.6, '#8c91cc', 0.28); cloud(q, 1700, 560, 1.9, '#8c91cc', 0.28);
    peaks(q, 880, 210, '#5f68a8', 13, '#a3a9dc'); const a = hill(q, 880, 24, '#6f78b8', 6); row(q, a, 34, 60, 110, '#555fa0', 4); const r = seeded(31); const b = hill(q, 950, 16, '#8b93cc', 8); for (let x = 260; x < 1700; x += r(210, 330)) house(q, x, b(x) + 12, r(80, 110), 64, '#8a7fb5', '#5d5796', L, r, '#c4c9ee'); hill(q, 1000, 14, '#aab1e0', 2, '#8c95cf');
  },
  telhados(q, L) {
    sky(q, '#3f4590', '#7470b8', '#c497c4', '#f0b9b2'); stars(q, 90, 41, 380); moon(q, 1420, 250, 96); const r = seeded(17);
    const roofs = (y, c, s, n, lit) => { for (let i = 0; i < n; i++) { const w = (W / n) * 1.35; const x = (i * W) / n - w * 0.15; const h = r(110, 210) * s; const yy = y + r(-30, 30); fill(q, P(`M${x - 24},${yy + 4} L${x + w / 2},${yy - h} L${x + w + 24},${yy + 4} L${x + w},${yy + 4} L${x + w},${H + 40} L${x},${H + 40} L${x},${yy + 4} Z`), grad(q, yy - h, yy + 260, c, dark(c, 0.12))); fill(q, P(`M${x - 34},${yy + 2} L${x + w / 2},${yy - h - 18} L${x + w + 34},${yy + 2} q-14,20 -40,4 L${x + w / 2},${yy - h + 24} L${x + 10},${yy + 6} q-26,16 -44,-4 Z`), mix(c, '#f3eeff', 0.7)); const cx = x + w * 0.76; fill(q, rr(cx, yy - h * 0.98, 44 * s, h * 0.7, 3), dark(c, 0.18)); fill(q, rr(cx - 7, yy - h * 1.02, 44 * s + 14, 18, 9), mix(c, '#f3eeff', 0.7)); if (lit) for (let k = 0; k < 2; k++) { const wx = x + w * (0.32 + k * 0.26); if (r() < 0.75) { glow(q, wx + 18, yy + 56, 74, '#ffe39a', 0.36); fill(q, rr(wx, yy + 32, 38, 48, 10), '#ffe0a0'); fill(q, rr(wx + 17, yy + 32, 4, 48, 0), dark(c, 0.2)); fill(q, rr(wx - 5, yy + 76, 48, 9, 4), '#e9e4fa'); L.push([wx + 19, yy + 56, 56, 1]); } } } };
    roofs(660, '#8b7fbd', 0.8, 9, false); roofs(790, '#7d6fae', 1, 6, true); roofs(950, '#6d609e', 1.1, 5, true);
  },
  montanha(q) { sky(q, '#6ea6e0', '#a9d0f1', '#e4f3fb'); glow(q, 340, 200, 380, '#fff6d6', 0.9); fill(q, ell(340, 200, 62), '#fff4c9'); cloud(q, 900, 260, 1.8, '#ffffff', 0.6); cloud(q, 1600, 200, 1.4, '#ffffff', 0.55); cloud(q, 1250, 420, 1.1, '#ffffff', 0.45); peaks(q, 760, 440, '#9dbde2', 3, '#f4faff'); peaks(q, 830, 300, '#86abd6', 19, '#eef7ff'); let a = hill(q, 820, 40, '#d3e6f6', 14); row(q, a, 24, 70, 150, '#86b0c6', 6, '#e4f0f8'); a = hill(q, 910, 34, '#e6f2fc', 22, '#c0daf0'); row(q, a, 9, 120, 200, '#719fb8', 28, '#eaf4fb'); hill(q, 1000, 24, '#f6fbff', 5, '#d2e5f5'); },
  cozinha(q, L) {
    fill(q, rr(-MX, -MY, W + 64, H + 36, 0), '#e6c9b4'); for (let y = -10, j = 0; y < 780; y += 92, j++) for (let x = -40; x < W + 60; x += 92) fill(q, rr(x + 3, y + 3, 86, 86, 10), (j + Math.round(x / 92)) % 2 ? '#edd5c1' : '#e9cebb'); windowN(q, 810, 230, 300, 280, '#b98377'); fill(q, P('M780,196 L1140,196 L1140,262 q-30,30 -60,0 q-30,30 -60,0 q-30,30 -60,0 q-30,30 -60,0 q-30,30 -60,0 q-30,30 -60,0 Z'), '#cf7c82');
    const w = '#b98377'; shelf(q, 110, 390, 560, w, [['pote', '#cf8f86'], ['prato', '#a9bfd6'], ['pote', '#92b59a'], ['prato', '#d9b98a'], ['pote', '#b79bc7']]); shelf(q, 1250, 390, 560, w, [['prato', '#cf9aa0'], ['pote', '#a9bfd6'], ['pote', '#d9b98a'], ['prato', '#92b59a'], ['pote', '#cf8f86']]);
    garland(q, -40, 140, 700, 140, 34, L, 10, '#a08078'); garland(q, 700, 140, 1220, 140, 26, L, 7, '#a08078'); garland(q, 1220, 140, 1960, 140, 34, L, 10, '#a08078');
    // fogão e bancada
    fill(q, rr(-MX, 640, W + 64, 34, 0), '#f3e2d2'); fill(q, rr(-MX, 674, W + 64, 180, 0), grad(q, 674, 854, '#a9777a', '#97686f')); for (let x = 30; x < W; x += 236) if (x < 700 || x > 1130) { fill(q, rr(x, 700, 200, 132, 12), '#b98688'); fill(q, ell(x + 176, 766, 8), '#f0d6a0'); } fill(q, rr(750, 610, 420, 244, 14), '#d8c4cf'); fill(q, rr(800, 690, 320, 130, 16), '#6a4a63'); glow(q, 960, 760, 170, '#ffb66e', 0.75); fill(q, rr(800, 664, 320, 14, 7), '#a98fa2'); for (let i = 0; i < 4; i++) fill(q, ell(850 + i * 74, 638, 12), '#a98fa2'); L.push([960, 756, 130, 1]);
    fill(q, rr(830, 548, 130, 62, 14), '#b8636f'); fill(q, rr(820, 540, 150, 16, 8), '#cf7c82'); fill(q, ell(895, 534, 12, 8), '#8a4f60'); fill(q, rr(-MX, 850, W + 64, H, 0), '#d3b3a2'); for (let j = 0; j < 5; j++) for (let i = -9; i < 10; i++) if ((i + j) & 1) { const y0 = 850 + j * j * 9 + j * 14; const y1 = 850 + (j + 1) * (j + 1) * 9 + (j + 1) * 14; const s0 = 110 + (y0 - 850) * 0.5; const s1 = 110 + (y1 - 850) * 0.5; fill(q, P(`M${960 + i * s0},${y0} L${960 + (i + 1) * s0},${y0} L${960 + (i + 1) * s1},${y1} L${960 + i * s1},${y1} Z`), '#c7a394'); }
  },
  palco(q, L) {
    fill(q, rr(-MX, -MY, W + 64, H + 36, 0), grad(q, 0, 900, '#4b3a80', '#7d5fa8')); q.globalAlpha = 0.35; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; if (i % 2) fill(q, P(`M960,560 L${960 + Math.cos(a) * 1500},${560 + Math.sin(a) * 1500} L${960 + Math.cos(a + 0.35) * 1500},${560 + Math.sin(a + 0.35) * 1500} Z`), '#8f70bd'); } q.globalAlpha = 1; glow(q, 960, 560, 720, '#ffe0b8', 0.5);
    const r = seeded(3); for (let i = 0; i < 40; i++) { q.globalAlpha = r(0.15, 0.4); fill(q, starPath(r(300, 1620), r(150, 760), r(6, 16), 0.45), '#ffe9b0'); } q.globalAlpha = 1;
    planks(q, 830, '#a9718a', 5); fill(q, rr(-MX, 822, W + 64, 14, 0), '#d59fb0'); q.globalAlpha = 0.35; fill(q, ell(960, 940, 640, 84), '#ffe3c4'); q.globalAlpha = 1;
    for (const s of [0, 1]) { q.save(); if (s) { q.translate(W, 0); q.scale(-1, 1); } fill(q, P('M-40,-20 L330,-20 C320,220 250,420 150,560 C190,700 210,820 214,900 L-40,900 Z'), '#b34e6c'); for (let i = 0; i < 5; i++) fill(q, P(`M${10 + i * 62},-20 C${10 + i * 56},220 ${-10 + i * 40},420 ${-20 + i * 30},560 C${-10 + i * 36},700 ${i * 40},820 ${i * 41},900 L${18 + i * 41},900 C${16 + i * 40},800 ${8 + i * 36},700 ${2 + i * 30},560 C${14 + i * 40},420 ${36 + i * 56},220 ${44 + i * 62},-20 Z`), i % 2 ? '#a44463' : '#c26079'); fill(q, P('M-40,540 L160,540 Q172,562 160,584 L-40,584 Z'), '#eec27e'); q.restore(); }
    for (let i = 0; i < 8; i++) { const x = -40 + i * 250; fill(q, P(`M${x},-20 L${x + 250},-20 L${x + 250},40 Q${x + 125},170 ${x},40 Z`), i % 2 ? '#c05c78' : '#b04c6a'); line(q, P(`M${x},42 Q${x + 125},172 ${x + 250},42`), '#eec27e', 7); }
    garland(q, 300, 150, 1620, 150, 56, L, 18, '#5d4a88');
  },
};
export const SCENES = Object.keys(DRAW);
const OUT = new Set(['vila', 'floresta', 'gelo', 'noite', 'telhados', 'montanha']);
const cache = createCache(4.4 * (W + 64) * (H + 36), 8); // no máximo 4 cenários na memória
function scene(name) {
  return cache.get(name, () => {
    const c = make(W + 2 * MX, H + 2 * MY); const q = c.getContext('2d', { alpha: false }); q.translate(MX, MY); const L = [];
    (DRAW[name] || DRAW.vila)(q, L);
    // véu: aproxima os tons do cenário para o jogo se destacar
    q.fillStyle = OUT.has(name) ? 'rgba(196,205,240,.13)' : 'rgba(110,80,130,.06)'; q.fillRect(-MX, -MY, W + 2 * MX, H + 2 * MY);
    c.lights = L.filter((_, i) => L.length < 46 || i % 2 === 0).slice(0, 46); return c;
  });
}
const glows = {}; const GC = ['#ffffff', '#ffd98a', ...LIGHTS];
const glowS = (k) => glows[k] || (glows[k] = (() => { const c = make(64, 64); const q = c.getContext('2d'); glow(q, 32, 32, 32, GC[k], 1); return c; })());
export function warmScene(name) { scene(name); for (let i = 0; i < GC.length; i++) glowS(i); }
const FLAKES = 34; // desfocados e transparentes de propósito: não parecem objeto do jogo
export function drawBackground(g, name, t) {
  const c = scene(name); const a0 = g.globalAlpha; g.drawImage(c, -MX, -MY); const L = c.lights;
  for (let i = 0; i < L.length; i++) { const l = L[i]; const w = l[3] === 1; g.globalAlpha = a0 * (w ? 0.2 + 0.14 * Math.sin(t * 0.9 + i * 1.7) : 0.42 + 0.34 * Math.sin(t * 1.7 + i * 2.1)); g.drawImage(glowS(l[3]), l[0] - l[2], l[1] - l[2], l[2] * 2, l[2] * 2); }
  if (OUT.has(name) || !DRAW[name]) {
    const s = glowS(0); g.globalAlpha = a0 * 0.5;
    for (let i = 0; i < FLAKES; i++) { const z = 9 + ((i * 7) % 11); const v = 22 + z * 2.6; const y = ((i * 397.3 + t * v) % (H + 40)) - 20; const x = ((i * 613.7 + t * 9 + Math.sin(t * 0.6 + i) * 26) % (W + 40)) - 20; g.drawImage(s, x, y, z, z); }
  }
  g.globalAlpha = a0;
}

// ---------- plataformas ----------
// Um sprite por tipo+altura: ponta esquerda, miolo que se repete e ponta direita. Largura livre, sem cache por largura.
const CAP = 60; const PER = 160; const PAD = 12; const K = 1.5; const plats = createCache(5e6, 140);
const SNOWTOP = (w, d) => { let s = `M-2,8 C-6,-5 6,-6 12,-6 L${w - 12},-6 C${w - 6},-6 ${w + 6},-5 ${w + 2},8`; const pts = []; const D = [d, d * 0.55, d * 1.15, d * 0.7]; const n = Math.max(1, Math.round(w / 40)); const u = w / n; for (let i = n - 1; i >= 0; i--) pts.push([i * u, D[(((i - Math.round(CAP / u)) % 4) + 4) % 4]]); for (const [x, y] of pts) s += ` C${x + u * 0.92},${y + 6} ${x + u * 0.12},${y + 6} ${x + (x ? 0 : -2)},${x ? 7 : 8}`; return s + ' Z'; };
const KIND = {
  neve: { c: '#a9c4ec', top: '#ffffff', deco(q, w, h, xs) { for (const x of xs) { fill(q, ell(x + 30, h * 0.62, 9, 5), '#96b3e0'); fill(q, ell(x + 96, h * 0.8, 6, 3.6), '#96b3e0'); fill(q, ell(x + 128, h * 0.56, 7, 4), '#bcd2f3'); } } },
  gelo: { c: '#a5e3f7', ice: true, deco(q, w, h, xs) { q.globalAlpha = 0.6; for (const x of xs) { fill(q, P(`M${x + 20},-4 l22,0 l${-h * 0.5},${h + 8} l-22,0 Z`), '#e2f8ff'); fill(q, P(`M${x + 100},-4 l10,0 l${-h * 0.5},${h + 8} l-10,0 Z`), '#e2f8ff'); } q.globalAlpha = 1; fill(q, rr(-4, -4, w + 8, Math.min(9, h * 0.35), 0), '#f4fdff'); } },
  madeira: { c: '#d39a62', deco(q, w, h, xs) { const c = '#b57a48'; for (let y = 34; y < h - 8; y += 32) fill(q, rr(-4, y, w + 8, 3.4, 0), c); for (const x of xs) { fill(q, rr(x + 78, -4, 3.4, 38, 0), c); if (h > 40) fill(q, rr(x + 4, 36, 3.4, 32, 0), c); for (const k of [70, 90]) fill(q, ell(x + k, Math.min(h / 2, 17), 2.4), '#8f5b3c'); line(q, P(`M${x + 16},${Math.min(h * 0.5, 16)} q14,-5 30,0 M${x + 108},${Math.min(h * 0.62, 21)} q12,4 28,0`), c, 2.4); } fill(q, rr(-4, -4, w + 8, 8, 0), '#e9b981'); } },
  doce: { c: '#ffffff', sh: '#f0d3e2', deco(q, w, h, xs) { for (let x = CAP - PER - 20; x < w + h; x += 40) fill(q, P(`M${x},-6 l20,0 l${-h * 0.6 - 8},${h + 12} l-20,0 Z`), '#ff5a6e'); fill(q, rr(-4, Math.max(h - 6, h * 0.8), w + 8, 12, 0), 'rgba(90,30,110,.16)'); q.globalAlpha = 0.6; fill(q, rr(-4, 4, w + 8, 4.5, 0), '#fff'); q.globalAlpha = 1; } },
  presente: { c: '#ef5468', deco(q, w, h, xs) { for (const x of xs) { fill(q, rr(x + 68, -4, 24, h + 8, 0), '#ffd457'); fill(q, rr(x + 86, -4, 6, h + 8, 0), '#eeb23c'); const n = Math.max(1, Math.round(h / 56)); for (let j = 0; j < n; j++) for (const [a, b] of [[22, 0.36], [44, 0.76], [118, 0.36], [140, 0.76]]) fill(q, ell(x + a, ((j + b) * h) / n, 4.6), '#ff8c98'); } fill(q, rr(-4, -4, w + 8, Math.min(11, h * 0.4), 0), 'rgba(255,255,255,.35)'); } },
  pedra: { c: '#b4b6d3', deco(q, w, h, xs) { const c = '#8f90b5'; for (let y = 0, r = 0; y < h; y += 30, r++) { if (r) fill(q, rr(-4, y, w + 8, 3.6, 0), c); for (const x of xs) for (const k of [0, 80]) fill(q, rr(x + k + (r % 2 ? 44 : 6), y, 3.6, 30, 0), c); } fill(q, rr(-4, -4, w + 8, 9, 0), '#d8daee'); } },
  telhado: { c: '#c75f56', top: '#ffffff', deco(q, w, h, xs) { for (let y = 8, r = 0; y < h + 20; y += 20, r++) for (const x of xs) for (let i = -1; i < 5; i++) { const a = x + i * 40 + (r % 2) * 20; line(q, P(`M${a},${y} q0,18 20,18 q20,0 20,-18`), '#a2474c', 3); } } },
};
function platDraw(q, w, h, kind) {
  const k = KIND[kind] || KIND.neve; const rad = Math.min(kind === 'pedra' ? 9 : 13, h / 2, w / 2); const xs = []; for (let x = CAP - PER; x < w; x += PER) xs.push(x);
  blob(q, rr(0, 0, w, h, rad), k.c, { sh: k.sh || dark(k.c, 0.22), off: Math.min(5, h * 0.2), lw: 0, inside: () => { k.deco(q, w, h, xs); fill(q, rr(-4, h - Math.min(6, h * 0.2), w + 8, 12, 0), 'rgba(80,40,120,.16)'); } });
  line(q, rr(0, 0, w, h, rad), INK, 3.6);
  if (k.top) { const p = P(SNOWTOP(w, Math.min(13, h * 0.4))); fill(q, p, '#cfddf8'); q.save(); q.clip(p); q.translate(0, -4); fill(q, p, k.top); q.restore(); line(q, p, INK, 3.4); }
}
function platSprite(kind, w, h) { return plats.get(`${kind}|${w}|${h}`, () => { const c = make((w + 2 * PAD) * K, (h + 2 * PAD) * K); const q = c.getContext('2d'); q.scale(K, K); q.translate(PAD, PAD); platDraw(q, w, h, kind); return c; }); }
export function drawPlatform(g, x, y, w, h, kind) {
  if (w <= 0 || h <= 0) return;
  const hh = h < 60 ? Math.max(8, Math.round(h / 2) * 2) : Math.round(h / 10) * 10; // degraus de altura; a diferença some na escala
  const sy = h / hh; const dy = y - PAD * sy; const dh = (hh + 2 * PAD) * sy; const sh = (hh + 2 * PAD) * K;
  if (w < 440) { const ww = Math.max(12, Math.round(w / 8) * 8); const sx = w / ww; g.drawImage(platSprite(kind, ww, hh), x - PAD * sx, dy, (ww + 2 * PAD) * sx, dh); return; }
  const s = platSprite(kind, 2 * CAP + PER, hh); const lw = CAP + PAD; const mid = w - 2 * CAP; const n = Math.round(mid / PER); const step = mid / n; // miolo ajustado para fechar certinho
  for (let i = 0; i < n; i++) g.drawImage(s, lw * K, 0, (PER + 1) * K, sh, x + CAP + i * step, dy, step + 1, dh);
  g.drawImage(s, 0, 0, (lw + 0.7) * K, sh, x - PAD, dy, lw + 0.7, dh);
  g.drawImage(s, (lw + PER) * K, 0, lw * K, sh, x + w - CAP, dy, lw, dh);
}
