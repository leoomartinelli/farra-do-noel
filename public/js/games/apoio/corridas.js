// Apoio visual das corridas: contorno de desenhos próprios, rena de corpo inteiro e etiquetas que não se cobrem.
const TINTA = '#3b1d4a';

/** Copia um canvas pronto com contorno escuro (a imagem cresce r px de cada lado). Só no create(). */
export function contorno(art, c, r = 5) {
  const sil = art.layer(c.width, c.height, (q) => { q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = TINTA; q.fillRect(0, 0, c.width, c.height); });
  return art.layer(c.width + r * 2, c.height + r * 2, (q) => { for (let i = 0; i < 16; i++) q.drawImage(sil, r + Math.cos(i * Math.PI / 8) * r, r + Math.sin(i * Math.PI / 8) * r); q.drawImage(c, r, r); });
}

function desenhaRena(g, f, air, run, color) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#7d4a28'; g.lineWidth = 11;
  for (let i = 0; i < 4; i++) { const hx = i < 2 ? -30 + i * 14 : 14 + (i - 2) * 14; const a = air ? (i < 2 ? -0.7 : 0.7) : Math.sin(f + i * 2.4) * 0.65 * run; const lift = air ? 6 : Math.max(0, Math.cos(f + i * 2.4)) * 9 * run; g.beginPath(); g.moveTo(hx, -36); g.lineTo(hx + Math.sin(a) * 30, -5 - lift); g.stroke(); }
  g.translate(0, air ? 0 : -Math.abs(Math.sin(f)) * 3 * run);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-48, -56, 10, 0, 7); g.fill();
  g.fillStyle = '#b2713f'; g.beginPath(); g.ellipse(-4, -48, 45, 25, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(16, -58); g.lineTo(42, -92); g.lineTo(62, -76); g.lineTo(36, -36); g.fill();
  g.fillStyle = '#cf9360'; g.beginPath(); g.ellipse(-6, -36, 34, 10, 0, 0, 7); g.fill();
  g.strokeStyle = '#e8c48c'; g.lineWidth = 7; g.beginPath(); g.moveTo(44, -98); g.lineTo(34, -124); g.moveTo(39, -112); g.lineTo(24, -116); g.moveTo(54, -98); g.lineTo(62, -122); g.moveTo(58, -110); g.lineTo(72, -112); g.stroke();
  g.fillStyle = '#b2713f'; g.beginPath(); g.ellipse(56, -84, 25, 18, 0.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, -96, 12, 6, 0.4, 0, 7); g.fill();
  g.fillStyle = '#ff4d5a'; g.beginPath(); g.arc(80, -78, 9, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(59, -91, 8, 0, 7); g.fill(); g.fillStyle = '#2a1a2e'; g.beginPath(); g.arc(61, -90, 5, 0, 7); g.fill();
  g.strokeStyle = color; g.lineWidth = 10; g.beginPath(); g.moveTo(24, -70); g.lineTo(44, -54); g.stroke();
}
const FR = 10;
/** Quadros prontos da rena numa cor. Só no create(). */
export function criaRena(art, color) {
  const um = (f, air, run) => contorno(art, art.layer(190, 170, (g) => { g.translate(80, 150); desenhaRena(g, f, air, run, color); }), 4);
  const corre = Array.from({ length: FR }, (_, i) => um(i / FR * Math.PI * 2, false, 1)); const ar = um(0, true, 0); const para = um(0, false, 0);
  /** x,y = chão. o: {run, air, angle} */
  return (g, x, y, size, t, o = {}) => {
    const img = o.air ? ar : o.run ? corre[((Math.floor(t * 13 / (Math.PI * 2) * FR) % FR) + FR) % FR] : para; const k = size / 100;
    g.save(); g.translate(x, y); g.scale(k, k); if (o.angle) g.rotate(o.angle); g.drawImage(img, -84, -154); g.restore();
  };
}

const yy = new Array(6).fill(0); const xx = new Array(6).fill(0);
/** Etiquetas de nome empilhadas para uma nunca tapar a outra. pos(s) devolve topo da cabeça em y (ou null). */
export function etiquetas(g, art, list, px, py) {
  let n = 0;
  for (let slot = 0; slot < 6; slot++) for (const s of list) {
    if (s.p.slot !== slot) continue; const x = px(s); let y = py(s); if (y === null) continue;
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (Math.abs(xx[i] - x) < 142 && Math.abs(yy[i] - y) < 33) y = yy[i] - 33.5;
    xx[n] = x; yy[n++] = y; art.nameTag(g, s.p, x, y);
  }
}
