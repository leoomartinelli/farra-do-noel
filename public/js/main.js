// Maestro da TV: liga rede, sessão do minijogo, campeonato, telas, efeitos e som.
import { createNet } from './core/net.js';
import { createSession, W, H } from './core/session.js';
import { createTournament, MAX_JOGO, MAX_BINGO, DEFAULT_SETTINGS } from './core/tournament.js';
import { art, CORES, CHARS } from './core/art.js';
import { createFx } from './core/fx.js';
import { createAudio } from './core/audio.js';
import { createScreens } from './ui/screens.js';
import { createBingo } from './bingo/bingo.js';
import { assinatura } from './autor.js';
document.querySelector('#palco').append(assinatura());
import qrcode from '/vendor/qrcode.mjs';

const $ = (s) => document.querySelector(s);
const canvas = $('#tela'); const g = canvas.getContext('2d', { alpha: false }); const palco = $('#palco');
const params = new URLSearchParams(location.search);
const BOT_NAMES = ['Rudolfo', 'Floquinho', 'Pudim', 'Sininho', 'Rabanada', 'Panetone', 'Bolota', 'Pinhão', 'Canela', 'Cookie', 'Tico', 'Gengibre', 'Nozes', 'Fubá', 'Paçoca',
  'Trenzinho', 'Lasquinha', 'Mel', 'Farofa', 'Azevinho', 'Pipoca', 'Chantilly', 'Biju', 'Cacau', 'Quindim', 'Neco', 'Estrelinha', 'Brigadeiro', 'Uva-Passa', 'Marzipã'];

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('natal.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('natal.' + k, JSON.stringify(v)); } catch { /* modo privado */ } },
};
const settings = { ...DEFAULT_SETTINGS, ...store.get('config', {}) };
if (!settings.ate10) { settings.ate10 = true; settings.maxPlayers = MAX_JOGO; } // quem guardou o antigo limite de 6
const limite = () => (settings.modo === 'bingo' ? MAX_BINGO : settings.maxPlayers);

const net = createNet(); const fx = createFx(); const audio = createAudio();
const sfx = (n) => audio.sfx(n);
const slots = new Array(MAX_BINGO).fill(null); // humanos por vaga
let games = []; let url = ''; let qrSvg = '';
let phase = 'lobby'; let phaseT = 0; let paused = false;
let players = []; let session = null; let tour = null; let game = null; let hudT = 0; let cd = 0; let clock = 0;
let layout = null; const special = new Map(); // layout atual do celular (geral e por vaga)

// ---------- celulares ----------
const phone = {
  layout(p, l) {
    if (p) { special.set(p.slot, l); if (!p.bot) net.to(p.slot, { t: 'layout', layout: l }); } else { special.clear(); layout = l; net.all({ t: 'layout', layout: l }); avisaPlateia(); }
  },
  secret(p, text) { if (!p.bot) pessoal(p.slot, { t: 'secret', text }); },
  vibrate(p, ms) { if (!p.bot) net.to(p.slot, { t: 'vibra', ms }); },
};
// quem está conectado mas não está nesta rodada (chegou no meio, ou passou de 10 nos minijogos) só assiste
const plateia = (slot) => ['intro', 'countdown', 'play', 'finish'].includes(phase) && !players.some((p) => !p.bot && p.slot === slot);
const layoutDe = (slot) => (plateia(slot) ? { kind: 'espera', msg: slots.filter(Boolean).length > settings.maxPlayers ? `Os minijogos são para ${settings.maxPlayers}. No bingo entra todo mundo!` : 'Você entra na próxima rodada!' } : special.get(slot) || layout);
const avisaPlateia = () => slots.forEach((s, i) => { if (s && plateia(i)) net.to(i, { t: 'layout', layout: layoutDe(i) }); });
const vip = () => slots.findIndex((s) => s && s.online);
const avisaVip = () => net.all({ t: 'vip', vip: vip(), vipNome: slots[vip()]?.name });
const ultimo = []; // última mensagem pessoal de cada vaga, reenviada a quem reconecta
const pessoal = (slot, m) => { ultimo[slot] = m; net.to(slot, m); };
function sendStage(slot) { // situa o celular (também quando ele reconecta)
  const m = { t: 'fase', fase: phase, vip: vip(), vipNome: slots[vip()]?.name, jogo: game && phase !== 'lobby' ? { nome: game.name, emoji: game.emoji, desc: game.desc } : null, pausa: paused };
  if (slot === undefined) net.all(m); else net.to(slot, m);
  if (slot !== undefined) { net.to(slot, { t: 'layout', layout: layoutDe(slot) }); if (ultimo[slot]) net.to(slot, ultimo[slot]); if (phase === 'bingo') bingo.reenvia(slot); }
}
function readInput(p, r) {
  const n = net.raw[p.slot];
  r.x = n.x; r.y = n.y; r.a = n.a; r.b = n.b; r.aHit = n.aHit; r.bHit = n.bHit; r.choice = n.choice;
  n.aHit = n.bHit = false; n.choice = -1;
}

// ---------- pessoas ----------
function roster() {
  const lim = limite(); const humans = slots.filter(Boolean).slice(0, lim);
  const n = Math.max(0, Math.min(settings.bots, lim - humans.length));
  const list = humans.slice(); const free = Array.from({ length: Math.max(MAX_JOGO, humans.length + n) }, (_, i) => i).filter((i) => !slots[i]);
  for (let i = 0; i < n; i++) {
    const s = free[free.length - 1 - i];
    list.push(bots[s] || (bots[s] = { slot: s, name: BOT_NAMES[s], color: CORES[s], char: CHARS[(s + 3) % CHARS.length], bot: true, online: true }));
  }
  return list.sort((a, b) => a.slot - b.slot);
}
const bots = [];
function onPlayer(m) {
  const isNew = !slots[m.slot];
  const p = slots[m.slot] || (slots[m.slot] = { slot: m.slot, color: CORES[m.slot], bot: false });
  const back = p.online === false && m.online;
  Object.assign(p, { id: m.id, name: m.name, char: m.char, online: m.online });
  if (m.online) { if (isNew) sfx('entra'); art.warm(roster()); sendStage(m.slot); }
  if (phase === 'bingo') { if (m.online && !bingo.entrou(p)) screens.toast(`${p.name} entra na próxima partida!`); else if (!m.online) screens.toast(`${p.name} caiu, o robô marca por enquanto`); }
  else if (phase !== 'lobby') {
    if (isNew) screens.toast(`${p.name} entra na próxima rodada!`);
    else if (back) screens.toast(`${p.name} voltou!`);
    else if (!m.online) screens.toast(`${p.name} caiu, o robô assumiu`);
  }
  refreshLobby(); avisaVip();
}
net.on.players = (m) => { const seen = m.list.map((p) => p.slot); slots.forEach((s, i) => { if (s && !seen.includes(i)) slots[i] = null; }); m.list.forEach(onPlayer); net.cap(limite()); refreshLobby(); };
net.on.player = onPlayer;
net.on.left = (m) => { const p = slots[m.slot]; if (p) { p.online = false; slots[m.slot] = null; } ultimo[m.slot] = null; refreshLobby(); avisaVip(); };
net.on.dead = (why) => { document.body.innerHTML = `<h1 style="text-align:center;margin-top:30vh">${why === 'denied' ? 'A TV só abre no computador que roda o jogo.' : 'O jogo foi aberto em outra aba.'}</h1>`; phase = 'dead'; };
net.on.ev = (m) => {
  if (m.k === 'reacao') { if (slots[m.slot] && screens.reaction) screens.reaction(slots[m.slot], String(m.v).slice(0, 4)); return; }
  if (m.k === 'bingo') { if (phase === 'bingo' && !paused) bingo.evento(m.slot, m.v); return; }
  if (m.slot !== vip()) return; // só quem comanda
  if (m.k === 'start' && phase === 'bingo') comandoBingo();
  if (m.k === 'start' && (phase === 'lobby' || phase === 'podium')) start();
  if (m.k === 'next') skip();
  if (m.k === 'lobby' && (phase === 'podium' || (phase === 'bingo' && bingo.fase === 'fim'))) toLobby();
  if (m.k === 'pause') pause();
};

// ---------- telas ----------
const actions = {
  start: () => start(), resume: () => resume(), lobby: () => toLobby(), skip: () => skip(), pause: () => pause(),
  kick: (slot) => net.kick(slot),
  setting(k, v) {
    if (k === 'rounds') v = Math.max(1, Math.min(50, v | 0));
    if (k === 'maxPlayers') v = Math.max(1, Math.min(MAX_JOGO, v | 0));
    if (k === 'bots') v = Math.max(0, Math.min(MAX_BINGO - 1, v | 0));
    settings[k] = v; store.set('config', settings);
    if (k === 'maxPlayers' || k === 'modo') net.cap(limite());
    if (k === 'music') audio.setMusic(v); if (k === 'sound') audio.setSound(v);
    refreshLobby();
  },
  sfx,
};
const screens = createScreens($('#ui'), actions);
const bingo = createBingo({ ui: $('#ui'), net, fx, audio, cfg: settings, screens, btn: screens.btn, sair: () => toLobby(), novaPartida: () => startBingo() });
function startBingo() {
  const lista = roster(); if (!lista.length) { screens.toast('Conecte um celular ou adicione um robô!'); sfx('erro'); return; }
  audio.unlock(); paused = false; audio.duck(false); game = null; session = null; layout = { kind: 'espera' }; ultimo.length = 0; special.clear();
  setPhase('bingo'); bingo.inicia(lista);
}
function comandoBingo() { if (!paused && bingo.comando('start') === 'nova') startBingo(); }
const lobbyState = () => ({ limite: limite(), players: roster(), slots, settings, url, qrSvg, games, vip: vip(), saved: savedTour() });
let lobbyQueued = false;
function refreshLobby() {
  if (phase !== 'lobby' || lobbyQueued) return;
  lobbyQueued = true; queueMicrotask(() => { lobbyQueued = false; if (phase === 'lobby') screens.updateLobby(lobbyState()); });
}
function setPhase(p) { document.body.dataset.fase = p; phase = p; phaseT = 0; sendStage(); }
function toLobby() {
  bingo.para();
  session = null; tour = null; game = null; paused = false; screens.setPaused(false); audio.duck(false); layout = { kind: 'lobby' }; ultimo.length = 0; special.clear(); fx.clear();
  setPhase('lobby'); phone.layout(null, layout); screens.hideHud(); screens.showLobby(lobbyState()); audio.music('lobby');
}
function start() {
  if (settings.modo === 'bingo') return startBingo();
  if (!games.length) return;
  if (!roster().length) { screens.toast('Conecte um celular ou adicione um robô!'); sfx('erro'); return; }
  audio.unlock(); paused = false; audio.duck(false);
  tour = createTournament({ settings: { ...settings }, players: roster(), games, recent: store.get('recentes', []) });
  nextRound();
}
// campeonato interrompido (página recarregada, computador reiniciado) nas últimas 6 horas
function savedTour() {
  const c = store.get('campeonato', null);
  if (!c || Date.now() - c.quando > 6 * 3600e3) return null;
  try { const t = createTournament({ settings, players: [], games, saved: c.dados }); return t.isFinal ? null : { round: t.round + 1, total: t.total, dados: c.dados }; } catch { return null; }
}
function resume() {
  const c = savedTour();
  if (!c || !roster().length) { screens.toast('Conecte os celulares primeiro!'); return; }
  audio.unlock(); paused = false; audio.duck(false);
  tour = createTournament({ settings: { ...settings }, players: roster(), games, saved: c.dados });
  nextRound();
}
function nextRound(forced) {
  players = roster();
  if (!players.length) return toLobby();
  players.forEach((p) => tour.addPlayer(p, players));
  art.warm(players);
  game = forced || tour.next(players.length);
  if (forced) tour.round++;
  const rec = store.get('recentes', []).filter((i) => i !== game.id); rec.push(game.id); store.set('recentes', rec.slice(-Math.floor(games.length * 0.6)));
  fx.clear(); special.clear(); ultimo.length = 0;
  layout = { ...game.controls };
  session = createSession({ game, players, fx, sfx, art, readInput, phone, hooks: { onSay: (t, ms) => screens.say(t, ms), onOut: (p) => screens.onOut && screens.onOut(p), onDone: (p, n) => screens.onDone && screens.onDone(p, n) } });
  setPhase('intro'); net.all({ t: 'layout', layout }); special.forEach((l, s) => net.to(s, { t: 'layout', layout: l })); avisaPlateia();
  screens.showIntro({ game, round: tour.round, total: tour.total, players, multiplier: tour.multiplier });
  audio.music('jogo'); sfx('whoosh');
}
function skip() {
  if (paused) return;
  if (phase === 'intro' && phaseT > 0.8) beginCountdown();
  else if (phase === 'result' && phaseT > 1) afterResult();
}
function pause() {
  if (!['intro', 'countdown', 'play', 'result', 'bingo'].includes(phase)) return;
  paused = !paused; if (phase === 'bingo') bingo.pausa(paused); screens.setPaused(paused); audio.duck(paused); sendStage();
}
function beginCountdown() { setPhase('countdown'); cd = 3; screens.countdown(3); screens.showHud({ game, players, hud: hudState() }); sfx('tick'); clearLatches(); }
function clearLatches() { for (const r of net.raw) { r.aHit = r.bHit = false; r.choice = -1; } }
function finishGame() { setPhase('finish'); sfx('fim'); screens.say(session.st.reason === 'tempo' ? 'TEMPO!' : 'ACABOU!', 1400); }
function showResult() {
  const rows = tour.apply(session.ranking(), game);
  if (!params.has('jogo')) store.set('campeonato', { quando: Date.now(), dados: tour.save() });
  setPhase('result'); screens.hideHud();
  layout = { kind: 'espera', msg: 'Olhe para a TV!' }; phone.layout(null, layout);
  for (const r of rows) if (!r.player.bot) pessoal(r.player.slot, { t: 'resultado', lugar: r.place, ganho: r.gain, total: r.total });
  screens.showResult({ game, rows, standings: tour.standings(players), round: tour.round, total: tour.total, isFinal: tour.isFinal, multiplier: tour.multiplier });
  sfx('vence'); fx.confettiRain(2.5); audio.music('jogo');
}
function afterResult() {
  if (!tour.isFinal) return nextRound();
  store.set('campeonato', null); setPhase('podium'); session = null;
  const standings = tour.standings(players);
  for (const r of standings) if (!r.player.bot) pessoal(r.player.slot, { t: 'podio', lugar: r.place, total: r.total });
  screens.showPodium({ standings, honors: tour.honors(players), history: tour.history }); fx.confettiRain(6); audio.music('podio');
}
const hudState = () => ({
  timeLeft: session.ctx.timeLeft, duration: game.duration, win: game.win, teams: session.st.teams, teamScore: session.st.teamScore,
  rows: players.map((p) => ({ player: p, score: session.st.score.get(p), out: session.st.out.has(p), done: session.st.done.has(p) })),
});

// ---------- laço ----------
let scale = 1; let quality = 1;
function resize() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  palco.style.transform = `scale(${scale}) translate(-50%,-50%)`;
  const px = Math.min(1, scale * Math.min(devicePixelRatio || 1, 2)) * quality;
  canvas.width = Math.round(W * px); canvas.height = Math.round(H * px);
}
addEventListener('resize', resize); resize();

let last = performance.now(); let slow = 0; const perf = { frames: 0, worst: 0, long: 0, work: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  if (phase === 'dead') return;
  const real = (now - last) / 1000; last = now;
  const dt = Math.min(real, 0.05); const t0 = performance.now();
  try { tick(dt); render(); } catch (e) { crash(e); }
  const work = performance.now() - t0; perf.frames++; perf.work += work; perf.worst = Math.max(perf.worst, work); if (work > 16) perf.long++;
  // computador lento: baixa a resolução interna em vez de travar
  if (real < 0.2 && !document.hidden) { slow = real > 0.022 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 60 && quality > 0.5) { quality = Math.max(0.5, quality - 0.17); slow = 0; resize(); } }
}
let crashes = 0;
function crash(e) { // um minijogo com defeito nunca derruba a festa
  console.error('[jogo]', game && game.id, e);
  if ((phase === 'play' || phase === 'countdown' || phase === 'finish' || phase === 'intro') && session) { if (phase === 'play' && ++crashes < 3) return; crashes = 0; try { showResult(); } catch { toLobby(); } }
}
function tick(dt) {
  clock += dt;
  if (paused) return;
  phaseT += dt; fx.update(dt);
  if (phase === 'bingo') bingo.update(dt);
  else if (phase === 'intro') { if (phaseT > 6) beginCountdown(); }
  else if (phase === 'countdown') {
    const n = 3 - Math.floor(phaseT / 0.8);
    if (n !== cd) { cd = n; screens.countdown(Math.max(0, n)); sfx(n > 0 ? 'tick' : 'vai'); if (n <= 0) { clearLatches(); crashes = 0; setPhase('play'); } }
  } else if (phase === 'play') {
    const before = session.ctx.timeLeft; session.update(dt); const left = session.ctx.timeLeft;
    if (left < 5 && Math.ceil(left) !== Math.ceil(before) && left > 0) sfx('tick');
    if (before >= 10 && left < 10) audio.music('tensao');
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; screens.updateHud(hudState()); }
    if (session.st.over) { screens.updateHud(hudState()); finishGame(); }
  } else if (phase === 'finish') { if (phaseT > 1.6) showResult(); }
  else if (phase === 'result') { if (phaseT > 8) afterResult(); }
}
function render() {
  const s = canvas.width / W;
  g.setTransform(s, 0, 0, s, 0, 0); g.globalAlpha = 1;
  if (phase === 'bingo') { g.save(); fx.camera(g); bingo.draw(g); g.restore(); fx.draw(g); g.globalAlpha = 1; } else if (session) { g.save(); fx.camera(g); session.draw(g); g.restore(); fx.draw(g); g.globalAlpha = 1; } else { art.background(g, phase === 'podium' ? 'palco' : 'vila', clock); if (phase === 'podium') fx.draw(g); }
}

// ---------- início ----------
const somAviso = document.createElement('div'); // o navegador só libera som depois de um clique no computador
somAviso.textContent = '🔊 Clique para ligar o som';
somAviso.style.cssText = 'position:absolute;left:24px;top:110px;background:#ffd34e;color:#4a2140;font-weight:800;font-size:30px;padding:10px 28px;border-radius:40px;z-index:50;pointer-events:none';
$('#palco').append(somAviso);
const somTimer = setInterval(() => { somAviso.hidden = phase !== 'lobby'; if (audio.ready) { somAviso.remove(); clearInterval(somTimer); } }, 500);
addEventListener('pointerdown', () => audio.unlock());
addEventListener('keydown', (e) => {
  audio.unlock();
  if (e.key === 'p' || e.key === 'Escape') pause();
  if (e.key === 'Enter') { if (phase === 'lobby') start(); else if (phase === 'bingo') comandoBingo(); else skip(); }
  if (e.key === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});
async function boot() {
  const info = await (await fetch('/api/info')).json(); url = info.urls[0] || '';
  if (url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); qrSvg = q.createSvgTag({ scalable: true, margin: 2 }); }
  const files = await (await fetch('/api/games')).json();
  const mods = await Promise.allSettled(files.map((f) => import('/js/games/' + f)));
  mods.forEach((m, i) => { if (m.status === 'fulfilled' && m.value.default) games.push(m.value.default); else console.error('[jogo] não carregou', files[i], m.reason); });
  art.warmBackground('vila'); art.warmBackground('palco');
  audio.setMusic(settings.music); audio.setSound(settings.sound);
  if (params.has('bots')) settings.bots = +params.get('bots');
  toLobby(); requestAnimationFrame((n) => { last = n; frame(n); });
  // testes: /tv?jogo=id&bots=6 (&direto pula a introdução)
  if (params.has('jogo')) {
    const gm = games.find((x) => x.id === params.get('jogo'));
    tour = createTournament({ settings: { ...settings, rounds: 1 }, players: roster(), games });
    nextRound(gm); if (params.has('direto')) { phaseT = 1; beginCountdown(); phaseT = 2.4; }
  }
}
window.__jogo = { get phase() { return phase; }, get players() { return players; }, get session() { return session; }, get game() { return game; }, get games() { return games; }, get tour() { return tour; }, get quality() { return quality; }, perf, settings, bingo, skip, start, tick, screens };
boot();
