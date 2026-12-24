// Uma partida de um minijogo: tempo, pontos, eliminações, fim. Sem DOM: roda também no Node (testes).
import { rankSession } from './ranking.js';
import * as kit from './kit.js';

export const W = 1920;
export const H = 1080;

const emptyInput = () => ({ x: 0, y: 0, a: false, b: false, aPressed: false, bPressed: false, aReleased: false, bReleased: false, choice: -1 });

/** players: [{slot,name,color,char,bot,online}] ; readInput(p, raw) preenche raw {x,y,a,b,aHit,bHit,choice} dos humanos. */
export function createSession({ game, players, fx, sfx, art, readInput, phone = {}, hooks = {} }) {
  const st = {
    game, players, time: 0, limit: game.duration, over: false, reason: '',
    score: new Map(), out: new Map(), done: new Map(), progress: new Map(), teams: null, teamScore: [0, 0],
  };
  const raws = new Map();
  for (const p of players) {
    p.input = emptyInput(); st.score.set(p, 0);
    raws.set(p, { x: 0, y: 0, a: false, b: false, aHit: false, bHit: false, choice: -1 });
  }

  const ctx = {
    W, H, players, art, fx, sfx, kit,
    get time() { return st.time; },
    get timeLeft() { return Math.max(0, st.limit - st.time); },
    get duration() { return st.limit; },
    get over() { return st.over; },
    rand: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
    randInt: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    shuffle: (arr) => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; },

    score: (p) => st.score.get(p),
    setScore: (p, n) => { if (!st.over) st.score.set(p, n); },
    addScore(p, n = 1, x, y) {
      if (st.over) return;
      st.score.set(p, st.score.get(p) + n);
      if (x !== undefined) fx.float((n > 0 ? '+' : '') + n, x, y, n > 0 ? p.color : '#ff5a5a');
    },
    setProgress: (p, v) => st.progress.set(p, v),
    eliminate(p) {
      if (st.over || st.out.has(p) || st.done.has(p)) return;
      st.out.set(p, st.time); sfx('elimina'); ctx.vibrate(p, 250);
      hooks.onOut && hooks.onOut(p);
    },
    finish(p) {
      if (st.over || st.done.has(p) || st.out.has(p)) return;
      st.done.set(p, st.time); sfx('vence'); ctx.vibrate(p, 120);
      if (st.done.size === 1) st.limit = Math.min(st.limit, st.time + 12); // ninguém espera muito
      hooks.onDone && hooks.onDone(p, st.done.size);
    },
    isOut: (p) => st.out.has(p),
    isDone: (p) => st.done.has(p),
    active: (p) => !st.out.has(p) && !st.done.has(p),
    alive: () => players.filter((p) => !st.out.has(p)),
    /** times: [[p,p],[p,p]] ; pontos do time com addTeamScore */
    setTeams(t) { st.teams = t; },
    teamOf: (p) => (st.teams ? st.teams.findIndex((t) => t.includes(p)) : -1),
    teamScore: (i) => st.teamScore[i] || 0,
    addTeamScore: (i, n = 1) => { if (!st.over) st.teamScore[i] = (st.teamScore[i] || 0) + n; },
    end(reason = '') { if (!st.over) { st.over = true; st.reason = reason; } },
    say: (text, ms = 1200) => hooks.onSay && hooks.onSay(text, ms),
    /** troca os controles do celular de p (ou de todos, se p for null) */
    setLayout: (p, layout) => phone.layout && phone.layout(p, layout),
    /** texto só no celular daquela pessoa */
    secret: (p, text) => phone.secret && phone.secret(p, text),
    vibrate: (p, ms = 60) => phone.vibrate && phone.vibrate(p, ms),
  };

  const inst = game.create(ctx);
  st.ctx = ctx; st.inst = inst;

  function inputs(dt) {
    for (const p of players) {
      const r = raws.get(p); const i = p.input;
      if (p.bot || !p.online) { r.choice = -1; if (inst.bot && ctx.active(p)) inst.bot(p, r, dt); r.aHit = r.bHit = false; } else readInput(p, r);
      const len = Math.hypot(r.x, r.y) || 1; const m = len > 1 ? 1 / len : 1;
      i.x = r.x * m; i.y = r.y * m;
      const pa = i.a; const pb = i.b;
      i.a = r.a; i.b = r.b;
      i.aPressed = (r.a && !pa) || r.aHit; i.bPressed = (r.b && !pb) || r.bHit;
      i.aReleased = (!r.a && pa) || (r.aHit && !r.a); i.bReleased = (!r.b && pb) || (r.bHit && !r.b);
      i.choice = r.choice;
    }
  }
  function step(dt) {
    if (st.over) return;
    inputs(dt);
    st.time += dt;
    inst.update(dt);
    if (st.over) return;
    const n = players.length;
    if (st.time >= st.limit) ctx.end('tempo');
    else if (st.out.size + st.done.size >= n) ctx.end('todos');
    else if (game.win === 'survival' && n > 1 && st.out.size >= n - 1) ctx.end('ultimo');
  }
  return {
    st, ctx, inst,
    update(dt) { // passos pequenos e estáveis mesmo se um quadro atrasar
      dt = Math.min(dt, 0.05);
      const n = Math.ceil(dt / 0.0175);
      for (let i = 0; i < n; i++) step(dt / n);
    },
    draw: (g) => inst.draw(g),
    ranking: () => rankSession(st),
  };
}
