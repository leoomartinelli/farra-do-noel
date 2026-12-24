// Ajudantes de DOM das telas: criam nós, só escrevem quando algo muda e respeitam "reduzir movimento".
import { art } from '../core/art.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** el('div.a.b', {attrs}, filhos...) ; textos sempre entram como texto, nunca como HTML */
export function el(spec, attrs, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  if (attrs) for (const k in attrs) { if (k === 'style') for (const v in attrs.style) e.style.setProperty(v, attrs.style[v]); else if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]); }
  add(e, kids);
  return e;
}
function add(e, kids) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(e, k); else e.append(k.nodeType ? k : String(k)); } }

export const text = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } return e; };
export const flag = (e, cls, on) => { on = !!on; const k = '_c' + cls; if (e[k] !== on) { e[k] = on; e.classList.toggle(cls, on); } };
export const attr = (e, k, v) => { v = String(v); if (e.getAttribute(k) !== v) e.setAttribute(k, v); };

/** título com contorno grosso (classe .contorno) */
export const bigText = text;
export const big = (spec, str) => text(el(spec + '.contorno'), str);

/** animação curta só com transform/opacity */
export function anim(e, frames, o) { return calm.matches || !e.animate ? null : e.animate(frames, { easing: 'cubic-bezier(.3,1.5,.5,1)', ...o }); }

/** retrato redondo do jogador; aceita trocar de personagem sem recriar o resto */
export function face(p, size) {
  const box = el('div.rosto', { style: { '--t': size + 'px' } });
  setFace(box, p, size); return box;
}
export function setFace(box, p, size) {
  const key = p ? p.char + p.color : ''; if (box._k === key) return; box._k = key;
  if (!p) { box.replaceChildren(); return; }
  box.style.setProperty('--cor', p.color);
  let c; try { c = art.portrait(p, size * 2); } catch { c = el('span', null, '🎅'); }
  box.replaceChildren(c);
}
/** corpo inteiro comemorando (pódio) */
export function figure(p, h) {
  try { return art.layer(h * 2.4, h * 2.6, (q) => art.player(q, p, h * 1.2, h * 2.5, { size: h * 2, anim: 'win', t: 0.35, shadow: false })); } catch { return face(p, Math.round(h * 0.8)); }
}

export const num = (n) => (Number.isFinite(n) ? String(Math.round(n * 10) / 10).replace('.', ',') : '0');
