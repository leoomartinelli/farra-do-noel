// Arte do jogo (fachada). O desenho de verdade mora em art-chars, art-props e art-scenes.
// Nada toca no DOM ao carregar: serve para a TV, o celular e o simulador no Node.
import { make, createCache, dark } from './art-util.js';
import { drawPlayer, warmPlayers, portraitCanvas, miniCanvas } from './art-chars.js';
import { propSprite, linkHeads } from './art-props.js';
import { drawBackground, drawPlatform, warmScene } from './art-scenes.js';
export const CORES = ['#ff5a5f', '#3fa7ff', '#ffc93c', '#4cd97b', '#c77dff', '#ff9f45', '#ff7ac8', '#28c9c0', '#a8764b', '#9aa7bd', // minijogos (10)
  '#e0245e', '#1f6fd1', '#8fbf21', '#0f9d8a', '#7a4fe0', '#d9661f', '#ffb3c7', '#8fd8ff', '#ffe58a', '#b6f0a0', '#d9b8ff', '#b03a2e', '#2f4f9e', '#3f7d3a', '#8a3fa0', '#c79a2b', '#5fb0a0', '#e58fb0', '#6f7f99', '#c4d64a']; // bingo (30)
export const COLORS = CORES.slice(0, 10);
export const CHARS = ['noel', 'rena', 'neve', 'duende', 'pinguim', 'biscoito', 'urso', 'anjo'];
export const PROPS = ['presente', 'bola', 'estrela', 'bolaneve', 'floco', 'bengala', 'pinheiro', 'arvore', 'sino', 'biscoito', 'carvao', 'meia', 'vela', 'bomba', 'treno', 'noel', 'rena', 'peru', 'panetone', 'rabanada', 'peixe', 'bota', 'coroa', 'chave', 'bau', 'gorro', 'boneco', 'esquilo', 'passaro', 'chamine', 'luz', 'coracao', 'nuvem', 'relogio', 'caixa', 'laco', 'pudim', 'chocolate', 'anjo', 'casa'];
linkHeads(miniCanvas);
const FONT = '"Baloo 2", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
const texts = createCache(7e6, 420); const tags = createCache(1.5e6, 40);
let meter = null; const measure = (f, s) => { meter = meter || make(1, 1).getContext('2d'); meter.font = f; return meter.measureText(s).width; };
const bucket = (s) => { if (s <= 60) return Math.ceil(s / 2) * 2; return s <= 160 ? Math.ceil(s / 10) * 10 : Math.min(400, Math.ceil(s / 40) * 40); }; // texto que cresce por quadro não enche o cache
let shadowS = null; let warmed = false;

export const art = {
  COLORS, CHARS, PROPS, FONT,
  /** guarda um desenho estático caro num canvas; devolve o canvas. Use no create(), não por quadro. */
  layer(w, h, draw) { const c = make(w, h); draw(c.getContext('2d')); return c; },
  /** personagem; x,y = pés. o: {size=100 altura, face (direção ±1), rosto (expressão, ex.: "susto"), anim:'idle'|'run'|'jump'|'fall'|'hit'|'win'|'sad'|'push'|'frozen', t, angle, sx, sy, alpha, shadow=true} */
  player(g, p, x, y, o = {}) {
    if (o.shadow !== false) { const a = g.globalAlpha; if (o.alpha !== undefined) g.globalAlpha = a * o.alpha; art.shadow(g, x, y, (o.size || 100) * 0.72); g.globalAlpha = a; }
    drawPlayer(g, p, x, y, o);
  },
  /** objeto; x,y = centro. nomes em PROPS. o: {angle, alpha, color (bola, presente, meia, luz, estrela, gorro, laco, coracao, sino, peixe, passaro, bengala)} */
  prop(g, name, x, y, size, o = {}) {
    const c = propSprite(name, size > 170, o.color); const s = size * 1.2;
    if (o.angle || o.alpha !== undefined) { const a = g.globalAlpha; g.save(); if (o.alpha !== undefined) g.globalAlpha = a * o.alpha; g.translate(x, y); if (o.angle) g.rotate(o.angle); g.drawImage(c, -s / 2, -s / 2, s, s); g.restore(); } else g.drawImage(c, x - s / 2, y - s / 2, s, s);
  },
  /** cenário de tela cheia: 'vila','floresta','gelo','oficina','sala','noite','telhados','montanha','cozinha','palco' */
  background(g, name, t = 0) { drawBackground(g, name, t); },
  /** texto com contorno (em cache). o: {color='#fff', stroke='#3b1d4a', align='center', alpha, weight=800} ; y = centro vertical */
  text(g, str, x, y, size = 40, o = {}) {
    str = String(str); if (!str || size <= 0) return; const color = o.color || '#fff'; const stroke = o.stroke === undefined ? '#3b1d4a' : o.stroke; const weight = o.weight || 800; const b = bucket(size);
    const c = texts.get(`${str}|${b}|${color}|${stroke}|${weight}`, () => {
      const f = `${weight} ${b}px ${FONT}`; const k = make(measure(f, str) + b * 0.44, b * 1.6); const q = k.getContext('2d');
      q.font = f; q.textBaseline = 'middle'; q.lineJoin = 'round'; const ty = b * 0.82;
      if (stroke) { q.strokeStyle = stroke; q.lineWidth = b * 0.2; q.strokeText(str, b * 0.22, ty + b * 0.06); q.strokeText(str, b * 0.22, ty); }
      q.fillStyle = color; q.fillText(str, b * 0.22, ty); return k;
    });
    const k = size / b; const w = c.width * k; const h = c.height * k; const ox = o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2; const a = g.globalAlpha;
    if (o.alpha !== undefined) g.globalAlpha = a * Math.max(0, Math.min(1, o.alpha));
    g.drawImage(c, x - ox, y - h / 2, w, h); g.globalAlpha = a;
  },
  panel(g, x, y, w, h, r = 24, fill = 'rgba(255,255,255,.92)', stroke) {
    if (w <= 0 || h <= 0) return; r = Math.min(r, w / 2, h / 2);
    if (h >= 50) { g.fillStyle = 'rgba(50,25,85,.2)'; g.beginPath(); g.roundRect(x + 2, y + 8, w - 4, h, r); g.fill(); }
    g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 6; g.stroke(); }
    if (h >= 50 && w > 60) { const i = stroke ? 8 : 5; g.beginPath(); g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.stroke(); }
  },
  /** plataforma; kind: 'neve','gelo','madeira','doce','presente','pedra','telhado'. Largura livre, pode variar por quadro */
  platform(g, x, y, w, h, kind = 'neve') { drawPlatform(g, x, y, w, h, kind); },
  /** busto em canvas novo (size x size px). p = {color, char}; face: 'normal','feliz','triste','tonto','uau','susto','forca','pisca' */
  portrait(p, size = 128, face) { return portraitCanvas(p, Math.max(8, Math.round(size)), face); },
  /** pré-aquece os sprites no tempo ocioso, em fatias de ~2 ms; pode chamar sempre que alguém entrar ou trocar de boneco */
  warm(players) { warmPlayers(players, warmed ? null : [{ get: (n) => propSprite(n, false) }, PROPS]); warmed = true; },
  /** desenha um cenário antecipadamente (~20 ms, uma vez); bom chamar na tela de introdução */
  warmBackground(name) { warmScene(name); },
  shadow(g, x, y, w) {
    if (!shadowS) { shadowS = make(128, 40); const q = shadowS.getContext('2d'); q.fillStyle = 'rgba(38,20,78,.13)'; for (const k of [1, 0.86, 0.7]) { q.beginPath(); q.ellipse(64, 20, 62 * k, 19 * k, 0, 0, 7); q.fill(); } }
    g.drawImage(shadowS, x - w / 2, y - w * 0.15, w, w * 0.3);
  },
  /** nome da pessoa acima do personagem (x,y = topo da cabeça) */
  nameTag(g, p, x, y) {
    const c = tags.get(`${p.name}|${p.color}`, () => {
      const f = `800 28px ${FONT}`; const name = String(p.name ?? ''); const w = Math.max(46, measure(f, name) + 32); const k = make((w + 8) * 1.5, 50 * 1.5); const q = k.getContext('2d'); q.scale(1.5, 1.5);
      q.fillStyle = 'rgba(46,22,74,.9)'; q.strokeStyle = p.color; q.lineWidth = 3.5; q.beginPath(); q.roundRect(4, 3, w, 37, 18.5); q.fill(); q.stroke();
      q.beginPath(); q.moveTo(w / 2 - 4, 40); q.lineTo(w / 2 + 12, 40); q.lineTo(w / 2 + 4, 48); q.closePath(); q.fillStyle = p.color; q.fill();
      q.font = f; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(name, w / 2 + 4, 23); return k;
    });
    g.drawImage(c, x - c.width / 3, y - 46, c.width / 1.5, c.height / 1.5);
  },
  /** cor escurecida, combinando com os contornos */
  dark,
};
