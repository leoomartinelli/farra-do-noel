// Personagens: bonequinhos de papel (corpo, braços, pés, rosto) pré-desenhados e animados por transformação contínua.
// Unidades: altura 100, pés em y=0, olhando para a direita.
import { INK, TAU, make, createCache, mix, dark, light, P, ell, rr, blob, line, fill, shine, starPath } from './art-util.js';

const SKIN = '#ffd9b8'; const CREAM = '#fff3dd'; const WHITE = '#ffffff'; const FUR = '#fdfbff'; const FURS = '#d9d3ee';
const BEAN = 'M-27,-40 C-29,-66 -18,-83 2,-83 C21,-83 31,-66 30,-41 C30,-32 33,-27 32,-20 C30,-9 16,-6 1,-6 C-15,-6 -29,-9 -30,-20 C-31,-27 -27,-32 -27,-40 Z';
const fur = (q, p, lw = 3) => blob(q, p, FUR, { sh: FURS, off: 2.5, lw });
const puffs = (pts, r) => { const p = new Path2D(); for (const [x, y, k = 1] of pts) { p.moveTo(x + r * k, y); p.arc(x, y, r * k, 0, TAU); } return p; };
function fluffy(q, pts, r) { const p = puffs(pts, r); line(q, p, INK, 5.6); fill(q, p, FURS); q.save(); q.clip(p); q.translate(-1.5, -2.2); fill(q, p, FUR); q.restore(); }
const mitten = (color) => (q, c) => { // braço pendurado do ombro (0,0)
  blob(q, rr(-7, -6, 14, 24, 7), c, { off: 2.5 });
  const m = color || FUR; blob(q, ell(0, 19.5, 7.6, 7), m, { off: 2, sh: color ? undefined : FURS });
  if (!color) blob(q, rr(-7.8, 9.5, 15.6, 6, 3), FUR, { off: 1.5, sh: FURS, lw: 2.6 });
};
const boot = (color, sole) => (q, c) => {
  blob(q, P('M-9,-11 C-9,-15 5,-15 6,-10 C14,-9 16,-5 15,0 C14,2 -9,2 -10,0 Z'), color === 'c' ? dark(c, 0.35) : color, { off: 2 });
  if (sole) line(q, P('M-7,-1.5 L12,-1.5'), sole, 2.4);
};
const body = (q, c, inside, path = BEAN) => blob(q, P(path), c, { off: 5, hi: 3.5, inside });

const DEF = {
  noel: {
    face: { x: 9, y: -58, d: 9.5, my: 14 }, tip: { x: -4, y: -95, amp: 1 },
    arm: mitten(), foot: boot('#3f3157', '#7d6a9c'),
    draw(q, c) {
      body(q, c, () => {
        fill(q, rr(-40, -31, 80, 9, 0), '#46345f'); fill(q, rr(-40, -14, 80, 12, 0), FURS); fill(q, rr(-40, -14, 80, 8, 0), FUR);
      });
      blob(q, rr(0, -33.5, 15, 13.5, 3.5), '#ffd257', { off: 1.5, lw: 2.6 }); fill(q, rr(4.5, -29.5, 6, 5.5, 1.5), '#46345f');
      blob(q, ell(9, -57, 21, 16), SKIN, { off: 2.5, lw: 2.6 });
      // barba
      const b = P('M-13,-57 C-15,-44 -10,-33 1,-31 C5,-25 14,-25 18,-31 C28,-34 32,-45 31,-57 C27,-52 23,-50 20,-51 C15,-53 12,-51 9,-49 C6,-51 2,-53 -2,-51 C-6,-50 -10,-52 -13,-57 Z');
      fur(q, b); fill(q, ell(10, -52.5, 4.2, 3.4), '#ff9c8a'); line(q, ell(10, -52.5, 4.2, 3.4), INK, 2.2);
      hat(q, c);
      fluffy(q, [[-20, -73], [-11, -75.5], [-1, -76.5], [9, -76.5], [19, -75], [28, -72]], 6.4);
    },
    tipDraw(q, c) { blob(q, P('M9,-3 C-4,-12 -24,-10 -30,8 C-31,12 -23,15 -21,11 C-17,5 -9,4 3,9 Z'), c, { off: 3 }); fur(q, ell(-27, 14, 7.8)); },
  },
  duende: {
    face: { x: 8, y: -54, d: 9.5, my: 9 }, tip: { x: -1, y: -96, amp: 1.2 },
    arm: mitten('#ffd9b8'), foot(q, c) {
      blob(q, P('M-9,-10 C-9,-15 5,-14 7,-9 C13,-6 17,-8 17,-13 C24,-10 20,2 11,2 L-8,2 C-11,1 -10,-5 -9,-10 Z'), dark(c, 0.42), { off: 2 }); fill(q, ell(18, -13, 3), '#ffd257'); line(q, ell(18, -13, 3), INK, 2);
    },
    draw(q, c) {
      for (const s of [-1, 1]) { const e = P(`M${s * 22 + 2},-62 C${s * 34},-70 ${s * 43},-74 ${s * 48},-76 C${s * 48},-62 ${s * 38},-48 ${s * 22 + 2},-47 Z`); blob(q, e, SKIN, { off: 2 }); fill(q, P(`M${s * 27},-60 C${s * 35},-66 ${s * 40},-69 ${s * 43},-70 C${s * 42},-62 ${s * 36},-54 ${s * 27},-52 Z`), '#ffb59a'); }
      body(q, c, () => { fill(q, rr(-40, -26, 80, 7, 0), dark(c, 0.5)); });
      blob(q, rr(0, -28.5, 13, 12, 3), '#ffd257', { off: 1.5, lw: 2.6 });
      blob(q, ell(8, -56, 23, 18.5), SKIN, { off: 2.5, lw: 2.6 });
      // gola de pontas
      const g1 = P('M-26,-40 L30,-40 L26,-29 L18,-37 L11,-27 L3,-37 L-5,-27 L-12,-37 L-21,-29 Z'); blob(q, g1, '#fffaf0', { off: 1.5, sh: FURS, lw: 2.6 });
      blob(q, P('M-27,-66 C-24,-84 -14,-98 1,-101 C13,-98 26,-84 31,-66 Z'), c, { off: 4, hi: 3 });
      fill(q, P('M-22,-79 C-6,-86 12,-86 26,-79 L29,-73 C12,-80 -8,-80 -25,-72 Z'), light(c, 0.65));
      blob(q, P('M-32,-67 C-32,-72 -29,-75 -26,-76 C-10,-81 14,-81 30,-76 C34,-75 36,-71 36,-67 C30,-62 25,-64 21,-68 C16,-63 9,-64 5,-68.5 C1,-64 -7,-64 -11,-68 C-16,-63 -26,-62 -32,-67 Z'), '#fffaf0', { off: 1.5, sh: FURS, lw: 2.8 });
    },
    tipDraw(q, c) { blob(q, P('M10,3 C6,-10 -8,-16 -26,-10 C-30,-8 -29,-3 -25,-3 C-16,-3 -11,0 -9,6 Z'), c, { off: 2.5 }); blob(q, ell(-28, -4, 5.6), '#ffd257', { off: 1.6, lw: 2.6 }); fill(q, ell(-28, -2.5, 1.3), INK); },
  },
  rena: {
    face: { x: 10, y: -61, d: 11, my: 17 },
    arm: mitten('#6d4634'), foot: boot('#6d4634'), tail: true,
    draw(q, c) {
      const horn = '#b98150';
      for (const s of [-1, 1]) {
        const x = 3 + s * 13; const h = P(`M${x},-78 C${x + s * 3},-86 ${x + s * 9},-88 ${x + s * 11},-97 M${x + s * 4},-86 C${x + s * 1},-91 ${x - s * 1},-94 ${x - s * 1},-99 M${x + s * 8},-89 C${x + s * 15},-89 ${x + s * 19},-91 ${x + s * 21},-95`);
        line(q, h, INK, 11.4); line(q, h, horn, 5.6); q.save(); q.translate(-1, -0.6); line(q, h, '#d9a873', 1.8); q.restore();
        const e = P(`M${3 + s * 21},-72 C${3 + s * 30},-82 ${3 + s * 42},-80 ${3 + s * 44},-72 C${3 + s * 40},-62 ${3 + s * 28},-60 ${3 + s * 21},-64 Z`);
        blob(q, e, c, { off: 2 }); fill(q, ell(3 + s * 33, -71, 6.5, 3.6, -s * 0.1), '#ffc3b0');
      }
      body(q, c, () => { fill(q, ell(5, -15, 17, 17), CREAM); });
      // tufo
      blob(q, P('M-6,-80 C-6,-88 2,-92 5,-88 C9,-92 15,-87 12,-79 C6,-76 -1,-76 -6,-80 Z'), light(c, 0.3), { off: 1.5, lw: 2.8 });
      blob(q, P('M-13,-62 C-13,-74 4,-76 10,-68 C16,-76 33,-74 33,-61 C36,-46 28,-38 10,-38 C-8,-38 -16,-46 -13,-62 Z'), CREAM, { off: 2.5, lw: 2.6 });
      blob(q, ell(12, -50.5, 8, 6.4), '#ff4a4f', { off: 2, lw: 2.8 }); shine(q, 9.5, -53, 2.4, 1.6, -0.4, 0.9);
      // cachecol
      blob(q, P('M-27,-39 C-12,-31 16,-31 31,-39 L32,-31 C16,-22 -14,-22 -28,-31 Z'), '#fffaf0', { off: 1.5, sh: FURS, lw: 2.8, inside: () => { for (let i = -24; i < 34; i += 12) fill(q, P(`M${i},-42 l5,0 l0,22 l-5,0 Z`), dark(c, 0.3)); } });
    },
  },
  neve: {
    face: { x: 9, y: -63, d: 10, my: 13 },
    arm: mitten('#4b3a66'), foot: boot('#4b3a66', '#8d7bb0'),
    draw(q, c) {
      // corpo-bola com colete da cor
      blob(q, P('M-34,-26 C-34,-42 -20,-50 1,-50 C22,-50 37,-42 37,-26 C37,-11 22,-5 1,-5 C-20,-5 -34,-11 -34,-26 Z'), c, { off: 5, hi: 3.5, inside: () => {
        fill(q, P('M2,-52 L18,-52 L16,0 L6,0 Z'), '#fbfdff'); line(q, P('M2,-52 L6,0 M18,-52 L16,0'), INK, 2.6);
      } });
      for (const y of [-27, -16]) { fill(q, ell(11, y, 2.7), INK); }
      blob(q, P('M-24,-60 C-24,-76 -12,-86 4,-86 C21,-86 32,-76 32,-60 C32,-45 20,-38 4,-38 C-12,-38 -24,-45 -24,-60 Z'), '#ffffff', { off: 5, sh: '#c9d8f5' });
      // cachecol
      blob(q, P('M-24,-46 C-10,-36 18,-36 32,-46 L34,-37 C18,-27 -10,-27 -25,-37 Z'), c, { off: 2, lw: 3, inside: () => { for (let i = -20; i < 36; i += 13) fill(q, P(`M${i},-50 l5,0 l-2,24 l-5,0 Z`), light(c, 0.65)); } });
      // cenoura
      blob(q, P('M8,-60 C12,-61 26,-57 31,-54 C24,-52 12,-51 8,-53 C6,-55 6,-58 8,-60 Z'), '#ff9640', { off: 1.8, lw: 2.8 });
      // cartola
      blob(q, P('M-15,-83 L-17,-104 C-8,-109 18,-109 25,-104 L23,-83 Z'), c, { off: 4, hi: 3, inside: () => fill(q, rr(-30, -92, 70, 8, 0), light(c, 0.75)) });
      blob(q, rr(-26, -87, 60, 8.5, 4.2), c, { off: 2 });
      const l = P('M12,-88 C16,-96 23,-96 26,-91 C22,-86 17,-85 12,-88 Z'); blob(q, l, '#4fbf72', { off: 1.4, lw: 2.4 }); fill(q, ell(11, -88, 3.4), '#ff4a5f'); line(q, ell(11, -88, 3.4), INK, 2.2);
    },
  },
  pinguim: {
    face: { x: 10, y: -61, d: 10, my: 0, beak: true },
    arm(q, c) { blob(q, P('M-7,-4 C-6,-9 6,-9 7,-3 C9,8 7,18 0,26 C-6,20 -9,8 -7,-4 Z'), dark(c, 0.12), { off: 2.5 }); },
    foot(q) { blob(q, P('M-9,-5 C-6,-12 6,-12 9,-7 C16,-8 19,-3 17,1 C12,3 -6,3 -9,1 C-12,-1 -11,-4 -9,-5 Z'), '#ffa03a', { off: 1.8 }); line(q, P('M9,-2 L12,1 M3,-2 L5,1'), INK, 2); },
    draw(q, c) {
      const b = 'M-24,-52 C-25,-72 -14,-86 3,-86 C21,-86 30,-72 30,-52 C31,-42 37,-32 36,-22 C35,-9 18,-5 1,-5 C-18,-5 -34,-9 -34,-22 C-34,-32 -25,-42 -24,-52 Z';
      body(q, c, () => {}, b);
      const w = P('M10,-66 C6,-74 -11,-74 -12,-59 C-12,-51 -8,-47 -11,-39 C-18,-22 -10,-9 8,-9 C28,-9 34,-24 28,-39 C26,-47 32,-51 31,-59 C30,-74 14,-74 10,-66 Z');
      blob(q, w, '#ffffff', { off: 3, sh: '#d5def5', lw: 2.8 });
      // protetores de orelha
      line(q, P('M-22,-66 C-20,-98 27,-98 28,-66'), INK, 9.4); line(q, P('M-22,-66 C-20,-98 27,-98 28,-66'), light(c, 0.6), 4);
      fluffy(q, [[-25, -68], [-27, -60], [-23, -56, 0.9]], 6.4); fluffy(q, [[32, -68], [34, -60], [31, -56, 0.9]], 5.6);
      // gravata
      const t = P('M9,-39 L-4,-46 C-7,-42 -7,-34 -4,-31 L9,-37 L22,-31 C25,-34 25,-42 22,-46 Z'); blob(q, t, c, { off: 1.8, lw: 2.8 }); blob(q, ell(9, -38.5, 4.4), light(c, 0.3), { off: 1.4, lw: 2.6 });
    },
  },
  biscoito: {
    face: { x: 6, y: -65, d: 11, my: 10 },
    arm(q, c) { blob(q, rr(-8.5, -8, 17, 32, 8.5), '#c98142', { off: 2.5 }); fill(q, rr(-5, -8, 10, 27.5, 5), c); line(q, P('M-4,9 q2,-3 4,0 q2,3 4,0'), WHITE, 2.4); },
    foot(q, c) { blob(q, P('M-10,-13 C-10,-17 9,-17 10,-12 C14,-9 14,-3 12,1 C8,3 -8,3 -11,1 C-13,-3 -12,-9 -10,-13 Z'), '#c98142', { off: 2.2 }); line(q, P('M-6,-5 q3,-3.5 6,0 q3,3.5 6,0'), WHITE, 2.4); },
    draw(q, c) {
      // cabeça grande com mordida, corpo menor
      const s = 'M-22,-40 C-34,-46 -38,-58 -35,-70 C-31,-86 -15,-94 3,-94 C8,-94 12,-93 15,-92 C14,-86 19,-83 24,-85 C23,-79 28,-76 33,-78 C40,-66 40,-50 26,-40 C31,-34 33,-26 31,-17 C29,-8 16,-6 2,-6 C-13,-6 -27,-8 -28,-17 C-30,-26 -27,-34 -22,-40 Z';
      blob(q, P(s), '#c98142', { off: 5, sh: '#9b5a34' });
      q.save(); q.translate(2, -52); q.scale(0.83, 0.86); q.translate(-2, 52); const i = P(s); q.save(); q.clip(i); fill(q, i, dark(c)); q.translate(-4, -4); fill(q, i, c); q.restore(); line(q, i, light(c, 0.75), 2.2); q.restore();
      line(q, P('M-24,-76 q3.5,-7 8,-3.5 q4,4 8,-2 q4,-5 8,-1 q4,4 8,-1'), WHITE, 3.4);
      line(q, P('M-19,-14.5 q3.5,-5 7,0 q3.5,5 7,0 q3.5,-5 7,0 q3.5,5 7,0 q3.5,-5 7,0 q3.5,5 7,0'), WHITE, 3);
      for (const [y, k] of [[-36, '#ff5b7a'], [-25, '#58d68d']]) { blob(q, ell(4, y, 4.4), k, { off: 1.4, lw: 2.4 }); shine(q, 2.8, y - 1.6, 1.5, 1, -0.4, 0.9); }
    },
  },
  urso: {
    face: { x: 9, y: -62, d: 12, my: 13.5 }, tip: { x: 25, y: -36, amp: 0.7, front: true },
    arm: (q, c) => { blob(q, rr(-8.5, -7, 17, 32, 8.5), c, { off: 2.5 }); fill(q, ell(0, 17.5, 4.6, 4.2), light(c, 0.7)); },
    foot: (q, c) => { blob(q, P('M-11,-9 C-10,-15 6,-15 9,-10 C16,-9 17,-3 15,1 C10,3 -8,3 -11,1 C-13,-2 -12,-6 -11,-9 Z'), dark(c, 0.12), { off: 2 }); },
    draw(q, c) {
      for (const x of [-21, 28]) { blob(q, ell(x, -84, 12.5), c, { off: 2.5 }); fill(q, ell(x + (x < 0 ? 1 : -1), -83, 6.6), '#ffc3b0'); }
      body(q, c, () => fill(q, ell(4, -13, 19, 19), CREAM), 'M-31,-55 C-32,-76 -17,-90 4,-90 C25,-90 38,-76 37,-55 C37,-48 34,-43 33,-40 C37,-34 38,-28 37,-21 C35,-9 19,-5 3,-5 C-15,-5 -31,-9 -33,-21 C-34,-28 -32,-34 -28,-40 C-29,-44 -31,-49 -31,-55 Z');
      blob(q, ell(11, -51.5, 14.5, 11), CREAM, { off: 2.4, lw: 2.6 });
      blob(q, P('M5,-58 C7,-61 16,-61 18,-58 C18,-54 13,-51.5 11.5,-51.5 C10,-51.5 5,-54 5,-58 Z'), '#5b3a5e', { off: 1.2, lw: 2 }); shine(q, 9.5, -57.6, 2, 1, 0, 0.7);
      blob(q, P('M-29,-42 C-12,-32 20,-32 35,-42 L36,-33 C20,-23 -14,-23 -31,-33 Z'), '#fffaf0', { off: 1.8, sh: FURS, lw: 2.8, inside: () => { for (let i = -26; i < 40; i += 13) fill(q, P(`M${i},-46 l5.5,0 l0,26 l-5.5,0 Z`), '#ef4b5b'); } });
    },
    tipDraw(q) { blob(q, P('M-6,0 L7,0 L9,22 L-7,22 Z'), '#fffaf0', { off: 1.5, sh: FURS, lw: 2.8, inside: () => { fill(q, rr(-10, 5, 22, 5, 0), '#ef4b5b'); fill(q, rr(-10, 15, 22, 5, 0), '#ef4b5b'); } }); },
  },
  anjo: {
    face: { x: 8, y: -57, d: 9.5, my: 10 }, tip: { x: 3, y: -99, amp: 0, halo: true }, wing: true,
    arm: mitten(SKIN), foot: boot(SKIN),
    wingDraw(q) { // pivô na raiz (0,0), asa para a esquerda
      blob(q, P('M4,8 C-8,14 -20,12 -24,6 C-33,6 -38,0 -37,-5 C-46,-8 -48,-18 -42,-24 C-30,-26 -10,-22 4,-8 Z'), '#ffffff', { off: 3, sh: '#cddcf8' });
      line(q, P('M-37,-5 C-30,-3 -24,-5 -20,-8 M-24,6 C-18,6 -13,3 -10,0'), '#b9c9ee', 2.6);
    },
    draw(q, c) {
      body(q, c, () => { fill(q, starPath(3, -21, 8.5, 0.5), '#ffe27a'); }, 'M-24,-44 C-26,-68 -16,-83 2,-83 C21,-83 30,-68 28,-44 C30,-32 36,-22 39,-12 C35,-4 30,-10 25,-7 C20,-3 14,-9 8,-6 C2,-3 -4,-9 -10,-6 C-16,-3 -22,-9 -27,-7 C-32,-5 -36,-6 -37,-12 C-33,-22 -26,-32 -24,-44 Z');
      blob(q, ell(8, -57, 22, 18.5), SKIN, { off: 2.5, lw: 2.6 });
      // cachinhos
      const pts = [[-19, -52], [-22, -62], [-19, -73], [-10, -81], [1, -85], [13, -84], [23, -78], [30, -69], [31, -58]]; const h = puffs([...pts, [-8, -73, 1], [4, -76, 1], [15, -75, 1]], 8);
      line(q, h, INK, 6); fill(q, h, '#e9a93f'); q.save(); q.clip(h); q.translate(-1.6, -2); fill(q, h, '#ffd266'); q.restore();
      for (const [x, y] of pts) line(q, P(`M${x - 2.5},${y + 1} a3,3 0 1 1 4,2`), '#e0973a', 1.9);
    },
    tipDraw(q) { const e = ell(0, 0, 17, 5.2); line(q, e, INK, 8.6); line(q, e, '#ffd84f', 4); line(q, P('M-13,-3 C-6,-6 4,-6 9,-5'), '#fff6c4', 1.8); },
  },
};
function hat(q, c) { blob(q, P('M-26,-70 C-26,-90 -12,-102 3,-101 C19,-100 32,-88 33,-70 Z'), c, { off: 4, hi: 3 }); }

const X = (x, y, r) => `M${x - r},${y - r} L${x + r},${y + r} M${x + r},${y - r} L${x - r},${y + r}`;
/** rostos: normal, pisca, feliz, tonto, triste, forca, susto, uau */
function drawFace(q, f, e) { // centrado em (0,0) = meio dos olhos
  const d = f.d; const D = '#33204a'; const my = f.my;
  const eye = (x, rx = 4.4, ry = 6) => { fill(q, ell(x, 0, rx, ry), D); fill(q, ell(x + 1.2, -2.3, 1.8), WHITE); fill(q, ell(x - 1.4, 2.4, 0.9), 'rgba(255,255,255,.75)'); };
  const mouth = (s, col = D, lw = 2.6) => line(q, P(s), col, lw);
  const open = (s, tongue) => { const p = P(s); q.save(); q.clip(p); fill(q, p, '#8a2347'); if (tongue) fill(q, ell(tongue[0], tongue[1], 5, 3.4), '#ff8796'); q.restore(); line(q, p, D, 2.3); };
  q.save(); q.globalAlpha = 0.42; const cy = f.beak ? 8 : 7.6; fill(q, ell(-d - 5, cy, 4.6, 3.2), '#ff5f7e'); fill(q, ell(d + 5, cy, 4.6, 3.2), '#ff5f7e'); q.restore();
  if (e === 'normal') { eye(-d); eye(d); } else if (e === 'pisca') mouth(`M${-d - 4},0 q4,3.4 8,0 M${d - 4},0 q4,3.4 8,0`, D, 3);
  else if (e === 'feliz') mouth(`M${-d - 4.6},2 q4.6,-8 9.2,0 M${d - 4.6},2 q4.6,-8 9.2,0`, D, 3.2);
  else if (e === 'tonto') mouth(X(-d, 0, 4) + X(d, 0, 4), D, 3.4);
  else if (e === 'forca') mouth(`M${-d - 4},-4 L${-d + 4},0 L${-d - 4},4 M${d + 4},-4 L${d - 4},0 L${d + 4},4`, D, 3.2);
  else if (e === 'triste') { eye(-d, 4.4, 5.4); eye(d, 4.4, 5.4); mouth(`M${-d - 5},-8 L${-d + 4},-11 M${d + 5},-8 L${d - 4},-11`, D, 2.6); const t = P(`M${d + 4},5 C${d + 9},11 ${d + 8},16 ${d + 4},16 C${d},16 ${d - 1},11 ${d + 4},5 Z`); fill(q, t, '#7fd3ff'); line(q, t, '#3f8fd0', 1.6); } else { // susto, uau
    for (const x of [-d, d]) { fill(q, ell(x, -0.5, 6, 7.2), WHITE); line(q, ell(x, -0.5, 6, 7.2), D, 2.2); fill(q, ell(x + 0.8, e === 'uau' ? -2 : 0.6, 2.9, 3.6), D); fill(q, ell(x + 1.7, e === 'uau' ? -3.4 : -0.8, 1.1), WHITE); }
  }
  if (f.beak) {
    const o = ['feliz', 'susto', 'uau', 'tonto'].includes(e);
    if (o) { blob(q, P('M-7,8 C-4,18 6,18 9,8 Z'), '#e2762a', { off: 1, lw: 2.6 }); }
    blob(q, P('M-9,6.5 C-6,1.5 0,0 3,0.5 C9,1 13,4 16,7.5 C10,11.5 -3,12 -9,6.5 Z'), '#ffa03a', { off: 1.8, lw: 2.7 });
    if (e === 'triste') return; return;
  }
  if (e === 'normal' || e === 'pisca') mouth(`M-4.5,${my} q4.8,5 9.6,0`);
  else if (e === 'feliz') open(`M-6.5,${my - 1} C-6,${my + 9} 7,${my + 9} 7.5,${my - 1} Z`, [0.5, my + 6]);
  else if (e === 'uau') open(`M-5,${my} C-5,${my + 7} 6,${my + 7} 6,${my} Z`, [0.5, my + 5]);
  else if (e === 'susto') { const p = ell(0.5, my + 2.5, 3.6, 4.4); fill(q, p, '#8a2347'); line(q, p, D, 2.3); } else if (e === 'tonto') mouth(`M-7,${my + 2} q2.4,-4 4.8,0 q2.4,4 4.8,0 q2.4,-4 4.8,0`);
  else if (e === 'triste') mouth(`M-4.5,${my + 3.5} q4.8,-5 9.6,0`);
  else { const p = rr(-5.5, my - 0.5, 12, 5.6, 2.4); fill(q, p, WHITE); line(q, p, D, 2.2); line(q, P(`M0.5,${my} l0,4.6`), D, 1.5); }
}
const defOf = (ch) => DEF[ch] || DEF.noel;

// ---------- sprites ----------
// caixas (unidades) de cada peça: x, y, largura, altura
const BOX = { body: [-54, -114, 110, 114], face: [-24, -15, 50, 42], arm: [-13, -13, 26, 44], foot: [-17, -21, 42, 26], tip: [-38, -22, 62, 48], wing: [-52, -32, 62, 52] };
const rigs = createCache(26e6, 80); // ~100 MB no pior caso
function sprite(k, box, draw) { const b = BOX[box]; const c = make(b[2] * k, b[3] * k); const q = c.getContext('2d'); q.scale(k, k); q.translate(-b[0], -b[1]); draw(q); return c; }
const EXPR = ['normal', 'pisca', 'feliz', 'tonto', 'triste', 'forca', 'susto', 'uau'];
const PARTS = {
  body: (d, c, k) => sprite(k, 'body', (q) => d.draw(q, c)),
  arm: (d, c, k) => sprite(k, 'arm', (q) => d.arm(q, c)),
  foot: (d, c, k) => sprite(k, 'foot', (q) => d.foot(q, c)),
  tip: (d, c, k) => (d.tip ? sprite(k, 'tip', (q) => d.tipDraw(q, c)) : null),
  wing: (d, c, k) => (d.wing ? sprite(k, 'wing', (q) => d.wingDraw(q, c)) : null),
};
for (const e of EXPR) PARTS['f_' + e] = (d, c, k) => sprite(k, 'face', (q) => drawFace(q, d.face, e));
const PART_NAMES = Object.keys(PARTS);
/** conjunto de peças; cada peça é desenhada só quando aparece pela primeira vez (ou no warm) */
class Rig { constructor(d, color, k) { this.d = d; this.color = color; this.k = k; this.p = {}; this.width = 330 * k; this.height = 120 * k; } get(n) { const v = this.p[n]; return v !== undefined ? v : (this.p[n] = PARTS[n](this.d, this.color, this.k)); } }
const LOW = 2.2; const HIGH = 4.6;
const rigOf = (p, k) => rigs.get(`${p.char}|${p.color}|${k}`, () => new Rig(defOf(p.char), p.color, k));
let ice = null; let starS = null;
function iceSprite() {
  return ice || (ice = (() => { const c = make(104 * 3, 118 * 3); const q = c.getContext('2d'); q.scale(3, 3); q.translate(52, 114);
    const p = P('M-40,-2 L-44,-30 L-40,-86 C-39,-100 -34,-106 -22,-107 L24,-109 C38,-109 43,-102 44,-90 L46,-32 L42,-2 C30,2 -30,2 -40,-2 Z');
    q.globalAlpha = 0.34; fill(q, p, '#9fe4ff'); q.globalAlpha = 0.28; q.save(); q.clip(p); fill(q, P('M10,-112 L50,-112 L50,6 L-8,6 Z'), '#5db9ec'); q.globalAlpha = 0.5; fill(q, P('M-34,-112 L-20,-112 L-34,6 L-48,6 Z'), WHITE); fill(q, P('M-14,-112 L-9,-112 L-23,6 L-28,6 Z'), WHITE); q.restore();
    q.globalAlpha = 1; line(q, p, '#4a86c4', 3.4); line(q, P('M-33,-88 C-33,-96 -30,-100 -22,-100'), WHITE, 4); line(q, P('M28,-14 l8,-8 M24,-60 l6,8 l-2,8'), '#e6faff', 2.6);
    fill(q, P('M-46,2 C-44,-9 -34,-8 -30,-3 C-22,-10 -12,-7 -8,-2 C2,-9 14,-8 18,-2 C26,-9 38,-9 40,-2 C46,-6 50,-2 49,2 Z'), WHITE); return c; })());
}
function starSprite() { return starS || (starS = (() => { const c = make(48, 48); const q = c.getContext('2d'); q.translate(24, 25); blob(q, starPath(0, 0, 18, 0.52), '#ffd84f', { off: 3, lw: 4 }); return c; })()); }

// ---------- poses ----------
const S = { lift: 0, lean: 0, sx: 1, sy: 1, al: 0, ar: 0, x1: 0, y1: 0, r1: 0, x2: 0, y2: 0, r2: 0, tip: 0, wing: 0, face: 'normal', fx: 0, fy: 0 };
function pose(anim, t, ph) {
  const s = S; s.lift = 0; s.lean = 0; s.sx = s.sy = 1; s.x1 = -13; s.x2 = 14; s.y1 = s.y2 = s.r1 = s.r2 = 0; s.fx = s.fy = 0; s.al = 0.38; s.ar = -0.38; s.face = 'normal';
  const T = t + ph; let a;
  switch (anim) {
    case 'run': case 'push': {
      const push = anim === 'push'; a = T * (push ? 10 : 13.5); const c = Math.cos(a); const n = Math.sin(a); const st = push ? 13 : 19;
      s.lift = push ? 2 + Math.abs(n) * 1.5 : 3 + Math.abs(n) * 6; s.lean = push ? 0.24 + n * 0.02 : 0.1 + c * 0.035; s.sy = 1 + (Math.abs(n) - 0.5) * 0.07; s.sx = 2 - s.sy;
      s.x1 = 1 + c * st; s.y1 = n > 0 ? -n * 12 : 0; s.r1 = n > 0 ? 0.6 * n - 0.1 : 0; s.x2 = 1 - c * st; s.y2 = n < 0 ? n * 12 : 0; s.r2 = n < 0 ? -0.6 * n - 0.1 : 0;
      if (push) { s.al = -1.42 + n * 0.08; s.ar = -1.5 - n * 0.08; s.face = 'forca'; s.fx = 2; } else { s.al = 0.1 + c * 1.05; s.ar = -0.1 + c * 1.05; s.fx = 1.5; s.fy = -c * 0.8; }
      s.tip = 0.12 * Math.sin(a * 2 + 0.8) + 0.22; s.wing = n * 0.25; break;
    }
    case 'jump': s.sy = 1.07; s.sx = 0.95; s.al = 1.9; s.ar = -2.1; s.x1 = -12; s.y1 = 1; s.r1 = 0.5; s.x2 = 12; s.y2 = -7; s.r2 = -0.15; s.face = 'uau'; s.fy = -2.5; s.tip = -0.3; s.wing = Math.sin(T * 26) * 0.35; break;
    case 'fall': a = Math.sin(T * 24) * 0.28; s.sy = 1.04; s.sx = 0.97; s.al = 2.45 + a; s.ar = -2.45 + a; s.x1 = -14; s.y1 = -2 + a * 7; s.r1 = 0.35; s.x2 = 14; s.y2 = -2 - a * 7; s.r2 = -0.35; s.face = 'susto'; s.fy = 2; s.tip = 0.55 + a * 0.3; s.wing = 0.4 + a; break;
    case 'hit': a = Math.sin(T * 11); s.lean = a * 0.09; s.sy = 0.96 + Math.sin(T * 22) * 0.015; s.sx = 1.03; s.al = 1.1 + a * 0.25; s.ar = -1.1 + a * 0.25; s.face = 'tonto'; s.fx = -a * 1.5; s.tip = a * 0.35; s.wing = -0.2; s.x1 = -16; s.x2 = 17; break;
    case 'win': { a = T * 9; const h = Math.abs(Math.sin(a)); s.lift = h * 11; s.sy = 0.95 + h * 0.1; s.sx = 1.05 - h * 0.08; s.lean = Math.sin(a) * 0.06; s.al = 2.6 + Math.sin(a * 2) * 0.25; s.ar = -2.6 + Math.sin(a * 2) * 0.25; s.y1 = s.y2 = -h * 9; s.r1 = 0.25 * h; s.r2 = -0.25 * h; s.face = 'feliz'; s.fy = -1.5; s.tip = Math.sin(a * 2) * 0.25; s.wing = Math.sin(T * 20) * 0.3; break; }
    case 'sad': a = Math.sin(T * 2); s.sy = 0.95 + a * 0.012; s.sx = 1.025; s.lean = 0.03; s.al = 0.12; s.ar = -0.12; s.face = 'triste'; s.fy = 3; s.tip = 0.3; s.wing = -0.35; break;
    case 'frozen': s.al = 0.5; s.ar = -0.5; s.face = 'susto'; s.tip = 0; s.wing = 0.1; break;
    default: a = Math.sin(T * 3); s.sy = 1 + a * 0.018; s.sx = 1 - a * 0.014; s.al = 0.38 + a * 0.07; s.ar = -0.38 - a * 0.07; s.fy = -a * 0.4; s.tip = Math.sin(T * 3 - 0.9) * 0.08; s.wing = Math.sin(T * 3) * 0.12;
      { const b = (T + 1.4) % 3.1; if (b < 0.13 || (b > 0.3 && b < 0.4 && ph > 1)) s.face = 'pisca'; }
  }
  return s;
}
function part(g, rig, name, box, x, y, r, sx = 1) {
  const c = rig.get(name); if (!c) return; const b = BOX[box];
  if (r === 0 && sx === 1) { g.drawImage(c, x + b[0], y + b[1], b[2], b[3]); return; }
  g.save(); g.translate(x, y); if (r) g.rotate(r); if (sx !== 1) g.scale(sx, 1); g.drawImage(c, b[0], b[1], b[2], b[3]); g.restore();
}
/** desenha na origem, em unidades (altura 100). rig pode ser Rig ou desenho direto */
function drawPose(g, rig, anim, t, ph, face) {
  const s = pose(anim, t, ph); const d = rig.d; if (face) s.face = face;
  part(g, rig, 'foot', 'foot', s.x1, s.y1, s.r1); part(g, rig, 'foot', 'foot', s.x2, s.y2, s.r2);
  g.save(); g.translate(0, -7 - s.lift); if (s.lean) g.rotate(s.lean); g.scale(s.sx, s.sy); g.translate(0, 7);
  if (d.wing) { part(g, rig, 'wing', 'wing', -20, -36, s.wing); part(g, rig, 'wing', 'wing', 22, -36, -s.wing, -1); }
  if (d.tip && !d.tip.front && !d.tip.halo) part(g, rig, 'tip', 'tip', d.tip.x, d.tip.y, s.tip * d.tip.amp);
  const up = Math.abs(s.ar) > 1; if (!up) part(g, rig, 'arm', 'arm', 27, -40, s.ar);
  part(g, rig, 'body', 'body', 0, 0, 0);
  part(g, rig, 'f_' + s.face, 'face', d.face.x + s.fx, d.face.y + s.fy, 0);
  if (d.tip && (d.tip.front || d.tip.halo)) part(g, rig, 'tip', 'tip', d.tip.x, d.tip.y + (d.tip.halo ? Math.sin(t * 3 + ph) * 1.5 - s.lift * 0.25 : 0), s.tip * d.tip.amp);
  part(g, rig, 'arm', 'arm', -24, -40, s.al); if (up) part(g, rig, 'arm', 'arm', 27, -40, s.ar);
  g.restore();
}

export function drawPlayer(g, p, x, y, o) {
  const size = o.size || 100; if (size < 1) return; const anim = o.anim || 'idle'; const t = o.t || 0; const ph = (p.slot || 0) * 0.77;
  const rig = rigOf(p, size > 200 ? HIGH : LOW); const k = size / 100; const a0 = g.globalAlpha;
  g.save(); if (o.alpha !== undefined) g.globalAlpha = a0 * o.alpha;
  g.translate(x, y); if (o.angle) g.rotate(o.angle); g.scale((o.face < 0 ? -1 : 1) * k * (o.sx || 1), k * (o.sy || 1));
  drawPose(g, rig, anim, t, ph, o.rosto);
  if (anim === 'frozen') g.drawImage(iceSprite(), -52, -114, 104, 118);
  else if (anim === 'hit') for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; const z = 17 + Math.sin(a) * 2.5; g.drawImage(starSprite(), 3 + Math.cos(a) * 30 - z / 2, -102 + Math.sin(a) * 8 - z / 2, z, z); }
  g.restore();
}
/** pré-aquece em fatias: cada chamada desenha poucas peças por vez, no tempo ocioso */
let queue = []; let busy = false;
export function warmPlayers(players, extra) { // extra: outras tarefas {get(nome)}, nomes
  if (extra) for (const n of extra[1]) queue.push(extra[0], n);
  for (const p of players || []) if (p) { const rig = rigOf(p, LOW); for (const n of PART_NAMES) if (rig.p[n] === undefined) queue.push(rig, n); }
  if (busy || !queue.length || typeof document === 'undefined') return; busy = true;
  const step = () => {
    const t0 = performance.now(); let i = 0;
    while (i < queue.length && performance.now() - t0 < 2.5) { queue[i].get(queue[i + 1]); i += 2; }
    queue = queue.slice(i); if (queue.length) later(step); else { busy = false; iceSprite(); starSprite(); }
  };
  const later = (f) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 120 }) : setTimeout(f, 16)); later(step);
}
/** busto em canvas próprio, sempre nítido */
export function portraitCanvas(p, size, face) {
  const c = make(size, size); const q = c.getContext('2d'); const k = size / 92;
  q.translate(size / 2, size * 0.98); q.scale(k, k); q.translate(-3, 26);
  drawPose(q, new Rig(defOf(p.char), p.color, Math.max(0.5, k)), 'idle', 1, 0, face || 'normal'); return c;
}
/** corpo inteiro num quadrado (para objetos-personagem) */
export function miniCanvas(p, size) {
  const c = make(size, size); const q = c.getContext('2d'); const k = size / 122; q.translate(size / 2, size * 0.96); q.scale(k, k);
  drawPose(q, new Rig(defOf(p.char), p.color, k), 'idle', 1, 0, 'normal'); return c;
}
export { EXPR };
