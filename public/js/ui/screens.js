// Telas e HUD da TV (DOM por cima do canvas). Palco lógico de 1920x1080.
// Nome de jogador é texto não confiável: entra só por textContent. Animações: só transform/opacity.
import { el, text, flag, big, anim, num, face, calm } from './dom.js';
import { createLobby } from './lobby.js';
import { introCard } from './intro.js';
import { resultCard, podiumCard } from './final.js';

export function createScreens(root, on) {
  const screen = el('div.tela-ui'); const hud = el('div.hud'); const over = el('div.por-cima');
  const count = el('div.contagem'); const speech = el('div.fala', { 'aria-live': 'polite' }); const toasts = el('div.recados'); const reacts = el('div.reacoes');
  over.append(reacts, count, speech, toasts); hud.hidden = true;
  root.append(screen, hud, over);

  let timers = []; let sayT; let countT; let lobby = null; let plates = null; let clock = null; let teamEls = null; let arrived = 0;
  let anchors = new Map(); // vaga -> elemento perto do qual a reação aparece
  const later = (ms, f) => { const id = setTimeout(f, ms); timers.push(() => clearTimeout(id)); };
  /** contagem de números, cancelada junto com a tela */
  const tween = (ms, f) => {
    let alive = true; const t0 = performance.now();
    const go = (n) => { if (!alive) return; const k = calm.matches ? 1 : Math.max(0, Math.min(1, (n - t0) / ms)); f(k); if (k < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go); timers.push(() => { alive = false; });
  };
  const btn = (spec, label, f, attrs) => {
    const b = el('button' + (spec ? '.' + spec : ''), { type: 'button', ...attrs }, label);
    b.addEventListener('click', (e) => { on.sfx('clique'); if (e.detail) b.blur(); f(e); }); // com mouse, solta o foco: Enter volta a valer para o jogo
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.stopPropagation(); }); // Enter no botão não dispara também o atalho da TV
    return b;
  };
  const kit = { btn, later, tween, on, anchor: (slot, e) => anchors.set(slot, e) };

  const quiet = () => { clearTimeout(sayT); clearTimeout(countT); speech.replaceChildren(); count.replaceChildren(); };
  function clear() { timers.forEach((stop) => stop()); timers = []; lobby = null; anchors = new Map(); screen.replaceChildren(); }
  /** anima a saída e tira do DOM */
  const leave = (e, frames, ms) => { const a = anim(e, frames, { duration: ms, easing: 'ease-in', fill: 'forwards' }); if (a) a.onfinish = () => e.remove(); else e.remove(); };

  // ---------- pausa ----------
  const resume = btn('botao.verde', 'Continuar', () => on.pause());
  const pauseCard = el('div.pausa', { role: 'dialog', 'aria-label': 'Pausa' }, el('div.cartao.com-neve', null, el('div.pausa-icone', null, '☕'), big('h2', 'Pausa'), el('p', null, 'Hora de pegar mais uma rabanada!'), el('div.lado', null, resume, btn('botao.claro', 'Voltar ao menu', () => on.lobby()))));
  function setPaused(v) {
    root.classList.toggle('parado', !!v);
    if (v) { over.append(pauseCard); resume.focus({ preventScroll: true }); } else pauseCard.remove();
  }

  // ---------- HUD ----------
  function plate(p, muitos) {
    const score = el('b.placa-pontos'); const badge = el('span.placa-selo');
    const e = el('div.placa', { style: { '--cor': p.color } }, face(p, muitos ? 54 : 78), el('div.placa-txt', null, el('span.placa-nome', null, p.name), score), badge);
    return { e, score, badge, v: undefined, done: 0, out: false };
  }
  function buildHud(s) {
    plates = new Map(); arrived = 0; anchors = new Map(); teamEls = null;
    const { rows, teams } = s; const left = el('div.hud-lado'); const right = el('div.hud-lado.direita');
    const n = el('b'); clock = { e: el('div.relogio', { role: 'timer' }, el('i.relogio-tampa'), n), n, last: null };
    for (const r of rows) { const q = plate(r.player, rows.length > 6); plates.set(r.player.slot, q); anchors.set(r.player.slot, q.e); }
    if (teams) {
      teamEls = teams.map((t, i) => {
        const b = el('b.time-pontos', null, '0'); const box = el('div.time', null, t.map((p) => plates.get(p.slot) && plates.get(p.slot).e));
        if (i % 2) right.append(b, box); else left.append(box, b); return { b, v: 0 };
      });
      for (const r of rows) if (!teams.some((t) => t.includes(r.player))) right.append(plates.get(r.player.slot).e);
    } else rows.forEach((r, i) => (i < Math.ceil(rows.length / 2) ? left : right).append(plates.get(r.player.slot).e));
    hud.replaceChildren(left, clock.e, right); hud.hidden = false; flag(hud, 'em-times', teams); flag(hud, 'apertado', rows.length > 6);
    anim(hud, [{ transform: 'translateY(-130px)' }, { transform: 'none' }], { duration: 450 });
    paintHud(s, true);
  }
  const bump = (e) => anim(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.4)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
  function markOut(q) {
    if (q.out || q.done) return; q.out = true; flag(q.e, 'fora', true); text(q.badge, 'fora');
    anim(q.e, [{ transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 320, easing: 'linear' });
  }
  function markDone(q, n) { if (q.done) return; q.done = n; flag(q.e, 'chegou', true); text(q.badge, n + 'º'); bump(q.badge); }
  function paintHud(s, first) {
    if (s.teams && (!teamEls || teamEls.length !== s.teams.length)) { if (!first) buildHud(s); return; } // times definidos depois do início
    const t = Math.max(0, Math.ceil(s.timeLeft));
    if (t !== clock.last) {
      clock.last = t; text(clock.n, t); flag(clock.e, 'urgente', t <= 10);
      if (t <= 10 && !first) anim(clock.e, [{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    }
    let top = 0; let any = false;
    for (const r of s.rows) { if (r.score) any = true; if (r.score > top) top = r.score; }
    const show = !s.teams && s.win !== 'race' && (s.win === 'score' || any);
    for (const r of s.rows) {
      const q = plates.get(r.player.slot); if (!q) continue;
      flag(q.e, 'sem-pontos', !show);
      if (show && q.v !== r.score) { text(q.score, num(r.score)); if (!first && q.v !== undefined) bump(q.score); q.v = r.score; }
      flag(q.e, 'lider', show && s.win === 'score' && top > 0 && r.score === top);
      if (r.done && !q.done) markDone(q, ++arrived); else if (r.out) markOut(q);
    }
    if (s.teams) for (let i = 0; i < teamEls.length; i++) { const q = teamEls[i]; const v = s.teamScore[i] || 0; if (v !== q.v) { q.v = v; text(q.b, num(v)); bump(q.b); } }
  }

  // ---------- falas ----------
  function say(str, ms = 1200) {
    str = String(str ?? ''); clearTimeout(sayT); if (!str) { speech.replaceChildren(); return; }
    const e = big('div.fala-txt' + (str.length > 22 ? '.longa' : str.length > 11 ? '.media' : ''), str);
    speech.replaceChildren(e);
    anim(e, [{ transform: 'scale(.3) rotate(-6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 });
    sayT = setTimeout(() => leave(e, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-40px)' }], 200), Math.max(300, ms));
  }
  function hideHud() { plates = clock = teamEls = null; hud.hidden = true; hud.replaceChildren(); }

  return {
    btn,
    showLobby(s) { setPaused(false); quiet(); hideHud(); clear(); lobby = createLobby(kit); screen.append(lobby.root); lobby.update(s); },
    updateLobby(s) { if (lobby) lobby.update(s); else this.showLobby(s); },
    showIntro(s) { setPaused(false); quiet(); hideHud(); clear(); screen.append(introCard(s)); },
    countdown(n) {
      clearTimeout(countT); clearTimeout(sayT); speech.replaceChildren(); if (n === 3) clear();
      const e = big('div.conta.c' + (n > 0 ? n : 0), n > 0 ? n : 'VAI!'); count.replaceChildren(e);
      anim(e, [{ transform: 'scale(2.1)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 330 });
      if (!(n > 0)) countT = setTimeout(() => leave(e, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.7)', opacity: 0 }], 260), 450);
    },
    showHud(s) { clear(); buildHud(s.hud); },
    updateHud(s) { if (plates) paintHud(s, false); },
    hideHud,
    showResult(s) { quiet(); hideHud(); clear(); screen.append(resultCard(s, kit)); },
    showPodium(s) { setPaused(false); quiet(); hideHud(); clear(); screen.append(podiumCard(s, kit)); },
    say,
    toast(str) {
      const e = el('div.recado', null, String(str)); toasts.append(e); while (toasts.children.length > 3) toasts.firstChild.remove();
      anim(e, [{ transform: 'translateY(90px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350 });
      setTimeout(() => leave(e, [{ opacity: 1 }, { opacity: 0 }], 250), 2800);
    },
    setPaused,
    hide() { clear(); },
    onOut(p) { const q = plates && plates.get(p.slot); if (q) markOut(q); },
    onDone(p, n) { const q = plates && plates.get(p.slot); if (q) { arrived = Math.max(arrived, n); markDone(q, n); } },
    reaction(p, emoji) {
      const a = anchors.get(p.slot); const base = root.getBoundingClientRect(); const k = base.width / 1920 || 1;
      let x = 200 + p.slot * 300; let y = 960;
      if (a && a.isConnected) { const r = a.getBoundingClientRect(); x = (r.left - base.left + r.width / 2) / k; y = (r.top - base.top + r.height / 2) / k; }
      const up = y > 220; // perto do HUD o balão desce; no resto da tela, sobe
      const e = el('div.reacao', { style: { left: x + (Math.random() - 0.5) * 90 + 'px', top: (up ? y : 200) + 'px', '--cor': p.color } }, String(emoji));
      if (reacts.children.length >= 14) reacts.firstChild.remove();
      reacts.append(e);
      const at = (dy, z, o) => ({ transform: `translate(-50%,${dy}%) scale(${z})`, opacity: o });
      anim(e, up ? [at(-50, 0.2, 0), { ...at(-90, 1.15, 1), offset: 0.2 }, { ...at(-150, 1, 1), offset: 0.7 }, at(-210, 1, 0)] : [at(-110, 0.2, 0), { ...at(-50, 1.1, 1), offset: 0.2 }, { ...at(-30, 1, 1), offset: 0.7 }, at(10, 1, 0)], { duration: 1500, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => e.remove(), 1500);
    },
  };
}
