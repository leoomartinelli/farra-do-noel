// Som do jogo, todo sintetizado (nenhum arquivo). Cada instrumento e efeito é calculado uma vez,
// guardado num AudioBuffer e depois só tocado: leve mesmo em computador fraco.
export const SFX = ['pulo', 'pega', 'ponto', 'bate', 'cai', 'elimina', 'vence', 'erro', 'certo', 'tick', 'vai', 'explode', 'gelo', 'sino', 'whoosh', 'fim', 'clique', 'splash', 'passo', 'tambor', 'entra'];

const TAU = Math.PI * 2;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// ================= síntese (só matemática, em Float32Array) =================
let seed = 7; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
let NOISE = null; // um único ruído reaproveitado por todos
const noiseAt = (i) => { if (!NOISE) { NOISE = new Float32Array(65536); for (let k = 0; k < 65536; k++) NOISE[k] = noise(); } return NOISE[i & 65535]; };

/** Nota: soma de parciais [razão, volume, queda]. f0→f1 desliza; o.vib = vibrato. */
function tone(b, sr, t0, f0, dur, vol, parts, o = {}) {
  const i0 = Math.round(t0 * sr); const n = Math.min(b.length - i0, Math.round(dur * sr)); const f1 = o.to || f0; const at = o.attack || 0.003; const rel = Math.min(0.03, dur * 0.3);
  for (const [ratio, amp, fall] of parts) {
    if (f0 * ratio > sr * 0.45) continue;
    let ph = 0; const k = Math.exp(-1 / (sr * (fall || 0.2))); let e = vol * amp;
    if (f0 === f1 && !o.vib) { // nota parada: oscilador por recorrência, bem mais barato que Math.sin
      const w = TAU * f0 * ratio / sr; const c = 2 * Math.cos(w); let y1 = 0; let y2 = -Math.sin(w); const na = at * sr; const nr = rel * sr;
      for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; if (!o.hold) e *= k; b[i0 + i] += y * e * (i < na ? i / na : 1) * (n - i < nr ? (n - i) / nr : 1); }
      continue;
    }
    for (let i = 0; i < n; i++) {
      const t = i / sr; const p = i / n; let f = f0 === f1 ? f0 : f0 * (f1 / f0) ** (o.curve ? p ** o.curve : p);
      if (o.vib) f *= 1 + o.vib * Math.sin(TAU * 7 * t);
      ph += TAU * f * ratio / sr; if (!o.hold) e *= k;
      b[i0 + i] += Math.sin(ph) * e * Math.min(1, t / at) * Math.min(1, (dur - t) / rel);
    }
  }
}
/** Ruído filtrado (varre de f0 a f1). kind: 'low' | 'band' | 'high' */
function hiss(b, sr, t0, dur, vol, f0, f1, q, kind, o = {}) {
  const i0 = Math.round(t0 * sr); const n = Math.min(b.length - i0, Math.round(dur * sr)); let lo = 0; let bd = 0; const at = o.attack || 0.004; const fall = o.fall || dur / 4; const off = (t0 * 90001) | 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; const f = 2 * Math.sin(Math.PI * Math.min(0.16, f0 * (f1 / f0) ** (i / n) / sr));
    lo += f * bd; const hi = noiseAt(i + off) - lo - q * bd; bd += f * hi;
    const env = t < at ? t / at : Math.exp(-(t - at) / fall); b[i0 + i] += (kind === 'low' ? lo : kind === 'high' ? hi : bd) * vol * env * Math.min(1, (dur - t) / 0.02);
  }
}
/** Corda beliscada (Karplus-Strong) */
function pluck(b, sr, t0, f, dur, vol, bright = 0.5, damp = 0.996) {
  const P = sr / f - 0.45; const N = Math.floor(P); const frac = P - N; const line = new Float32Array(N + 1); let last = 0; let mean = 0;
  for (let i = 0; i <= N; i++) { last += bright * (noise() - last); line[i] = last; mean += last / (N + 1); }
  let top = 0; for (let i = 0; i <= N; i++) { line[i] -= mean; top = Math.max(top, Math.abs(line[i])); }
  const i0 = Math.round(t0 * sr); const n = Math.min(b.length - i0, Math.round(dur * sr)); let p = 0; let prev = 0;
  for (let i = 0; i < n; i++) { const a = line[p]; const c = line[(p + 1) % (N + 1)]; const y = c + (a - c) * frac; const v = damp * (y * 0.55 + prev * 0.45); prev = y; line[p] = v; p = (p + 1) % (N + 1); b[i0 + i] += (y / top) * vol * Math.min(1, i / 40) * Math.min(1, (n - i) / (sr * 0.03)); }
}
const BELL = [[1, 1, 0.5], [2, 0.25, 0.35], [2.76, 0.4, 0.22], [5.4, 0.2, 0.09], [8.93, 0.08, 0.04]];
const GLOCK = [[1, 1, 0.42], [2.76, 0.28, 0.14], [5.4, 0.12, 0.05]];
const XYLO = [[1, 1, 0.15], [3, 0.35, 0.06], [6.1, 0.14, 0.025]];
const MARIMBA = [[1, 1, 0.22], [3.93, 0.3, 0.06], [9.2, 0.06, 0.02]];
const BRASS = [1, 0.75, 0.6, 0.42, 0.28, 0.18, 0.1, 0.06].map((a, i) => [i + 1, a, 0.5 - i * 0.04]);
const SINE = [[1, 1, 0.3], [2, 0.18, 0.2]];
const jingle = (b, sr, t, dur, vol) => { for (const f of [5230, 6380, 7110, 8240, 9170]) tone(b, sr, t, f, dur, vol * 0.3, [[1, 1, dur / 4]], { attack: 0.002 }); hiss(b, sr, t, dur * 0.7, vol * 0.35, 7000, 7000, 0.7, 'high', { fall: dur / 6 }); };
const drum = (b, sr, t, f, vol) => { tone(b, sr, t, f * 1.7, 0.3, vol, [[1, 1, 0.09]], { to: f, curve: 0.4 }); hiss(b, sr, t, 0.05, vol * 0.5, 1800, 600, 1, 'low', { fall: 0.012 }); };

// efeitos: [duração, volume final, prioridade 0..2, intervalo mínimo, desenho]
const DEF = {
  pulo: [0.26, 0.42, 1, 0.05, (b, sr) => { tone(b, sr, 0, 300, 0.2, 0.8, SINE, { to: 780, curve: 0.7 }); pluck(b, sr, 0, 392, 0.24, 0.35, 0.4, 0.98); }],
  pega: [0.42, 0.5, 1, 0.05, (b, sr) => { tone(b, sr, 0, 1318.5, 0.2, 0.7, XYLO); tone(b, sr, 0.06, 1975.5, 0.35, 0.8, GLOCK); }],
  ponto: [0.7, 0.5, 1, 0.05, (b, sr) => { tone(b, sr, 0, 1046.5, 0.5, 0.7, GLOCK); tone(b, sr, 0.075, 1568, 0.6, 0.85, GLOCK); tone(b, sr, 0.075, 3136, 0.3, 0.12, GLOCK); }],
  bate: [0.28, 0.6, 1, 0.06, (b, sr) => { drum(b, sr, 0, 95, 0.9); tone(b, sr, 0, 420, 0.09, 0.4, XYLO); }],
  cai: [0.62, 0.38, 1, 0.12, (b, sr) => { tone(b, sr, 0, 1150, 0.58, 0.7, [[1, 1], [2, 0.12]], { to: 210, curve: 1.3, vib: 0.02, attack: 0.02, hold: true }); hiss(b, sr, 0, 0.55, 0.12, 2400, 500, 0.6, 'band', { attack: 0.05, fall: 0.4 }); }],
  elimina: [0.95, 0.55, 2, 0.12, (b, sr) => { [[0, 392], [0.16, 369.99], [0.32, 349.23]].forEach(([t, f]) => { tone(b, sr, t, f, 0.18, 0.55, MARIMBA); pluck(b, sr, t, f / 2, 0.2, 0.4, 0.4, 0.985); }); tone(b, sr, 0.48, 261.63, 0.45, 0.7, MARIMBA, { to: 233, curve: 2 }); pluck(b, sr, 0.48, 130.8, 0.45, 0.5, 0.4, 0.99); }],
  vence: [1.9, 0.72, 2, 0.5, (b, sr) => {
    [[0, 523.25], [0.13, 659.26], [0.26, 783.99]].forEach(([t, f]) => { tone(b, sr, t, f, 0.18, 0.3, BRASS, { attack: 0.015 }); tone(b, sr, t, f * 2, 0.5, 0.4, GLOCK); });
    for (const f of [523.25, 659.26, 783.99, 1046.5]) { tone(b, sr, 0.42, f, 1.0, 0.17, BRASS, { attack: 0.02, vib: 0.003 }); tone(b, sr, 0.42, f * 2, 1.3, 0.25, BELL); }
    jingle(b, sr, 0.42, 0.7, 0.35); jingle(b, sr, 0.62, 0.7, 0.25); drum(b, sr, 0.42, 80, 0.6);
  }],
  erro: [0.45, 0.48, 1, 0.1, (b, sr) => { tone(b, sr, 0, 233.1, 0.2, 0.8, MARIMBA); tone(b, sr, 0.13, 174.6, 0.3, 0.9, MARIMBA); pluck(b, sr, 0.13, 87.3, 0.3, 0.4, 0.5, 0.98); }],
  certo: [0.85, 0.5, 1, 0.08, (b, sr) => { tone(b, sr, 0, 783.99, 0.4, 0.7, BELL); tone(b, sr, 0.11, 1174.66, 0.7, 0.8, BELL); }],
  tick: [0.12, 0.5, 2, 0.05, (b, sr) => { tone(b, sr, 0, 1244.5, 0.1, 0.9, [[1, 1, 0.022], [2.6, 0.4, 0.012]]); }],
  vai: [1.0, 0.65, 2, 0.3, (b, sr) => { hiss(b, sr, 0, 0.3, 0.5, 600, 5000, 0.7, 'band', { attack: 0.16, fall: 0.06 }); for (const f of [783.99, 987.77, 1174.66, 1568]) tone(b, sr, 0.1, f, 0.85, 0.35, BELL); jingle(b, sr, 0.1, 0.5, 0.4); drum(b, sr, 0.1, 90, 0.5); }],
  explode: [0.75, 0.7, 2, 0.08, (b, sr) => { tone(b, sr, 0, 150, 0.45, 0.8, [[1, 1, 0.13]], { to: 42 }); hiss(b, sr, 0, 0.7, 0.9, 1900, 180, 0.9, 'low', { fall: 0.15 }); [0.08, 0.14, 0.21, 0.27].forEach((t, i) => tone(b, sr, t, 1568 * [1, 1.26, 0.84, 1.5][i], 0.3, 0.12, GLOCK)); }],
  gelo: [0.6, 0.42, 1, 0.07, (b, sr) => { [[0, 2637], [0.035, 3520], [0.06, 2093], [0.11, 3136], [0.17, 4186]].forEach(([t, f], i) => tone(b, sr, t, f, 0.4, 0.5 - i * 0.05, [[1, 1, 0.09], [2.41, 0.4, 0.04]])); hiss(b, sr, 0, 0.07, 0.6, 5000, 3000, 0.6, 'high', { fall: 0.015 }); }],
  sino: [2.0, 0.6, 2, 0.15, (b, sr) => { tone(b, sr, 0, 523.25, 1.95, 0.8, [[0.5, 0.35, 0.7], [1, 1, 0.55], [1.19, 0.35, 0.4], [1.5, 0.22, 0.35], [2, 0.5, 0.4], [2.74, 0.25, 0.2], [4.1, 0.14, 0.09]]); }],
  whoosh: [0.45, 0.4, 0, 0.08, (b, sr) => { hiss(b, sr, 0, 0.44, 1, 500, 2600, 0.55, 'band', { attack: 0.17, fall: 0.085 }); }],
  fim: [1.7, 0.65, 2, 0.5, (b, sr) => { [[0, 1568], [0.14, 1318.5], [0.28, 1046.5]].forEach(([t, f]) => tone(b, sr, t, f, 0.7, 0.45, BELL)); for (const f of [523.25, 783.99, 1046.5]) tone(b, sr, 0.46, f, 1.2, 0.32, BELL); pluck(b, sr, 0.46, 130.8, 1.1, 0.5, 0.4, 0.996); drum(b, sr, 0.46, 75, 0.7); }],
  clique: [0.09, 0.4, 0, 0.04, (b, sr) => { tone(b, sr, 0, 880, 0.08, 0.9, [[1, 1, 0.018], [3, 0.3, 0.008]], { to: 1100 }); }],
  splash: [0.65, 0.55, 1, 0.08, (b, sr) => { hiss(b, sr, 0, 0.45, 0.8, 3200, 500, 0.8, 'band', { fall: 0.1 }); [[0.09, 420, 900], [0.2, 520, 1200], [0.3, 380, 860], [0.42, 640, 1350]].forEach(([t, f, to]) => tone(b, sr, t, f, 0.1, 0.35, [[1, 1, 0.06]], { to })); }],
  passo: [0.11, 0.2, 0, 0.09, (b, sr) => { hiss(b, sr, 0, 0.045, 0.8, 1500, 900, 0.8, 'band', { fall: 0.013 }); hiss(b, sr, 0.04, 0.06, 0.5, 2300, 1300, 0.8, 'band', { fall: 0.015 }); }],
  tambor: [0.42, 0.65, 1, 0.05, (b, sr) => { drum(b, sr, 0, 130, 1); hiss(b, sr, 0, 0.13, 0.22, 2600, 1800, 0.7, 'band', { fall: 0.04 }); }],
  entra: [1.2, 0.55, 2, 0.12, (b, sr) => { [[0, 783.99], [0.09, 1046.5], [0.18, 1318.5], [0.27, 1568]].forEach(([t, f]) => { tone(b, sr, t, f, 0.6, 0.5, GLOCK); pluck(b, sr, t, f / 2, 0.3, 0.25, 0.5, 0.985); }); jingle(b, sr, 0.27, 0.5, 0.45); jingle(b, sr, 0.42, 0.5, 0.3); }],
};
const JITTER = { tick: 0, vence: 0, fim: 0, vai: 0, sino: 0.01, certo: 0.012, ponto: 0.006, pega: 0.01, entra: 0.03 }; // resto: 4%

// instrumentos da música: [duração, notas-base, desenho, volume]
const INST = {
  caixinha: [1.5, [72, 84], (b, sr, f) => tone(b, sr, 0, f, 1.5, 0.8, [[1, 1, 0.45], [2, 0.2, 0.25], [3.01, 0.14, 0.12], [6.2, 0.07, 0.04]])],
  sinos: [1.6, [72, 84], (b, sr, f) => tone(b, sr, 0, f, 1.6, 0.7, BELL)],
  xilo: [0.6, [60, 72, 84], (b, sr, f) => tone(b, sr, 0, f, 0.6, 0.9, XYLO)],
  pizz: [0.8, [48, 60, 72], (b, sr, f) => pluck(b, sr, 0, f, 0.8, 0.8, 0.45, 0.985)],
  baixo: [0.9, [36, 48], (b, sr, f) => { pluck(b, sr, 0, f, 0.9, 0.6, 0.25, 0.992); tone(b, sr, 0, f, 0.8, 0.5, [[1, 1, 0.25], [2, 0.3, 0.15]]); }],
  flauta: [2.6, [60, 72, 84], (b, sr, f) => { tone(b, sr, 0, f, 2.6, 0.7, [[1, 1], [2, 0.22], [3, 0.08]], { attack: 0.05, vib: 0.004, hold: true }); hiss(b, sr, 0, 0.12, 0.08, f * 2, f * 2, 0.6, 'band', { attack: 0.03, fall: 0.04 }); }],
  coro: [3.4, [48, 60, 72], (b, sr, f) => { for (const d of [0.9965, 1, 1.0038]) tone(b, sr, 0, f * d, 3.4, 0.28, [[1, 1], [2, 0.45], [3, 0.22], [4, 0.1]], { attack: 0.35, hold: true }); }],
  metais: [1.8, [60, 72], (b, sr, f) => { for (const d of [0.998, 1.003]) tone(b, sr, 0, f * d, 1.8, 0.24, BRASS.map(([r, a, k]) => [r, a, k * 2.4]), { attack: 0.03 }); }],
  guizo: [0.22, [60], (b, sr) => jingle(b, sr, 0, 0.22, 0.8)],
  bumbo: [0.3, [60], (b, sr) => drum(b, sr, 0, 62, 0.9)],
  escova: [0.16, [60], (b, sr) => { hiss(b, sr, 0, 0.16, 0.6, 3200, 2400, 0.7, 'band', { fall: 0.035 }); tone(b, sr, 0, 210, 0.08, 0.3, [[1, 1, 0.03]]); }],
  bloco: [0.1, [60], (b, sr) => tone(b, sr, 0, 1050, 0.1, 0.8, [[1, 1, 0.02], [2.6, 0.3, 0.01]])],
};

// ================= partituras (melodias em domínio público, arranjos próprios) =================
// "E5" = 1 tempo; "E5:2" = 2 tempos; "r" = pausa. Acordes: "C:4", "Am:2".
const SONGS = {
  jingle: { // Jingle Bells, J. L. Pierpont, 1857
    bar: 4,
    mel: 'G4 E5 D5 C5 G4:3 G4:.5 G4:.5 G4 E5 D5 C5 A4:4 A4 F5 E5 D5 B4:4 G5 G5 F5 D5 E5:4 G4 E5 D5 C5 G4:4 G4 E5 D5 C5 A4:3 A4 A4 F5 E5 D5 G5 G5 G5 G5 A5 G5 F5 D5 C5:2 G5:2 '
      + 'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2 E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4',
    ac: 'C:4 C:4 C:4 F:4 F:4 G:4 G:4 C:4 C:4 C:4 C:4 F:4 F:4 G:4 G:4 C:2 G:2 C:4 C:4 C:4 C:4 F:4 C:4 D:4 G:4 C:4 C:4 C:4 C:4 F:4 C:4 G:4 C:4',
  },
  deck: { // Deck the Halls, tradicional galesa, séc. XVI
    bar: 4,
    mel: 'C5:1.5 Bb4:.5 A4 G4 F4 G4 A4 F4 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4 E4 F4:2 C5:1.5 Bb4:.5 A4 G4 F4 G4 A4 F4 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4 E4 F4:2 '
      + 'G4:1.5 A4:.5 Bb4 G4 A4:1.5 Bb4:.5 C5 G4 A4:.5 B4:.5 C5 D5:.5 E5:.5 F5 E5 D5 C5:2 C5:1.5 Bb4:.5 A4 G4 F4 G4 A4 F4 D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 A4 G4 F4:2',
    ac: 'F:4 F:4 C:2 F:2 C:2 F:2 F:4 F:4 C:2 F:2 C:2 F:2 C:4 F:2 C:2 F:2 Dm:2 G:2 C:2 F:4 F:4 Bb:2 F:2 C:2 F:2',
  },
  wish: { // We Wish You a Merry Christmas, tradicional inglesa
    bar: 3, up: 1,
    mel: 'D4 G4 G4:.5 A4:.5 G4:.5 F#4:.5 E4 E4 E4 A4 A4:.5 B4:.5 A4:.5 G4:.5 F#4 D4 D4 B4 B4:.5 C5:.5 B4:.5 A4:.5 G4 E4 D4:.5 D4:.5 E4 A4 F#4 G4:2 D4 '
      + 'G4 G4 G4 F#4:2 F#4 G4 F#4 E4 D4:2 A4 B4 A4 G4 D5 D4 D4:.5 D4:.5 E4 A4 F#4 G4:2',
    ac: 'r:1 G:3 C:3 A:3 D:3 B:3 Em:3 C:1 D:2 G:3 G:3 D:3 Em:3 D:3 G:3 D:3 C:1 D:2 G:2',
  },
  noite: { // Stille Nacht, F. X. Gruber, 1818
    bar: 3,
    mel: 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:6',
    ac: 'C:3 C:3 C:3 C:3 G:3 G:3 C:3 C:3 F:3 F:3 C:3 C:3 F:3 F:3 C:3 C:3 G:3 G:3 C:3 C:3 C:3 G:3 C:6',
  },
  joy: { // Joy to the World, melodia de L. Mason, 1839
    bar: 2,
    mel: 'C5 B4:.75 A4:.25 G4:1.5 F4:.5 E4 D4 C4:1.5 G4:.5 A4:1.5 A4:.5 B4:1.5 B4:.5 C5:1.5 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 E4:.5 '
      + 'E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 G4:1.5 F4:.25 E4:.25 D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 F4:1.5 E4:.25 D4:.25 C4:.5 C5 A4:.5 G4:.75 F4:.25 E4:.5 F4:.5 E4 D4 C4:2',
    ac: 'C:2 C:2 C:1 G:1 C:2 F:2 G:2 C:2 C:2 C:2 C:2 C:2 C:2 C:2 G:2 G:2 C:1 F:1 C:2 C:1 G:1 C:2',
  },
};
// arranjos por clima. tr = transposição da melodia; lv = nível geral
const ARR = {
  lobby: [
    { song: 'noite', bpm: 92, lead: 'caixinha', lead2: 'flauta', tr: 12, pad: 1, arp: 'caixinha', drums: 0, lv: 0.95 },
    { song: 'deck', bpm: 96, lead: 'caixinha', lead2: 'xilo', tr: 7, pad: 0.8, arp: 'pizz', drums: 1, lv: 0.85 },
    { song: 'wish', bpm: 112, lead: 'flauta', lead2: 'caixinha', tr: 12, pad: 0.7, arp: 'pizz', drums: 1, lv: 0.85 },
  ],
  jogo: [
    { song: 'jingle', bpm: 184, lead: 'xilo', lead2: 'sinos', tr: 0, comp: 'pizz', drums: 2, lv: 1 },
    { song: 'deck', bpm: 160, lead: 'sinos', lead2: 'xilo', tr: 5, comp: 'pizz', drums: 2, lv: 1 },
    { song: 'wish', bpm: 178, lead: 'flauta', lead2: 'xilo', tr: 7, comp: 'pizz', drums: 2, lv: 1 },
  ],
  podio: [
    { song: 'joy', bpm: 104, lead: 'metais', lead2: 'metais', shine: 'sinos', tr: 0, pad: 0.7, comp: 'pizz', drums: 3, lv: 1 },
    { song: 'deck', bpm: 138, lead: 'metais', lead2: 'metais', shine: 'sinos', tr: 0, pad: 0.6, comp: 'pizz', drums: 3, lv: 1 },
  ],
};
const VOL = { caixinha: 0.5, sinos: 0.36, xilo: 0.55, pizz: 0.36, baixo: 0.6, flauta: 0.4, coro: 0.17, metais: 0.42, guizo: 0.13, bumbo: 0.5, escova: 0.2, bloco: 0.22 };
const PAN = { caixinha: 0.15, sinos: 0.2, xilo: 0.15, pizz: -0.35, flauta: -0.15, guizo: 0.35, escova: -0.2, bloco: 0.4 };
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : 0; };
const parse = (txt) => { let b = 0; return txt.trim().split(/\s+/).map((w) => { const [n, d] = w.split(':'); const e = { n, b, d: d ? +d : 1 }; b += e.d; return e; }); };

const scores = new Map();
/** Monta a partitura inteira (2 voltas) uma vez: lista ordenada {b, i, n, d, v, x} */
function score(a) {
  let s = scores.get(a); if (s) return s;
  const src = SONGS[a.song]; const mel = parse(src.mel); const ac = parse(src.ac); const len = mel.reduce((m, e) => Math.max(m, e.b + e.d), 0); const up = src.up || 0; const ev = [];
  const add = (b, i, n, d, v, x) => ev.push({ b, i, n, d, v, x: x || 0 });
  for (let pass = 0; pass < 2; pass++) {
    const o = pass * len;
    for (const e of mel) if (e.n !== 'r') {
      const n = midi(e.n) + a.tr; const strong = (e.b - up) % src.bar === 0 ? 1 : 0.86;
      add(o + e.b, pass ? a.lead2 : a.lead, n, e.d, strong);
      if (a.shine) add(o + e.b, a.shine, n + 12, e.d, 0.55 * strong);
      if (pass && e.d >= 1 && !a.shine) { // segunda voz: nota do acorde logo abaixo
        const c = chordAt(ac, e.b); if (c) { let h = n - 3; while (!c.set.includes(((h - a.tr) % 12 + 12) % 12)) h--; add(o + e.b, a.lead, h, e.d, 0.45); }
      }
    }
    for (const e of ac) {
      const c = chord(e.n); if (!c) continue; const low = 36 + ((c.root + a.tr) % 12 + 12) % 12; const mid = c.iv.map((k) => { let n = 48 + ((c.root + a.tr) % 12 + 12) % 12 + k; while (n > 64) n -= 12; return n; }).sort((p, q) => p - q);
      if (a.pad) for (const n of mid) add(o + e.b, 'coro', n, e.d, a.pad);
      for (let k = 0; k < e.d; k++) {
        const pos = ((e.b + k - up) % src.bar + src.bar) % src.bar; const bass = src.bar === 3 ? pos === 0 : pos % 2 === 0;
        if (bass) add(o + e.b + k, 'baixo', pos === 2 && e.d > 2 ? low + (low > 43 ? -5 : 7) : low, 1, 0.9);
        if (a.comp && !bass) for (const n of mid) add(o + e.b + k, a.comp, n + 12, 0.4, 0.62);
        if (a.arp) for (let h = 0; h < 2; h++) add(o + e.b + k + h / 2, a.arp, mid[(pos * 2 + h) % 3] + 12 + ((pos * 2 + h) % 4 === 3 ? 12 : 0), 0.5, h ? 0.24 : 0.32);
      }
    }
    for (let b = 0; b < len; b++) {
      const pos = ((b - up) % src.bar + src.bar) % src.bar; const down = src.bar === 3 ? pos === 0 : pos % 2 === 0;
      if (a.drums === 1) add(o + b, 'guizo', 60, 1, pos === 0 ? 0.5 : 0.28);
      if (a.drums >= 2) { add(o + b, 'guizo', 60, 1, down ? 0.8 : 1); add(o + b + 0.5, 'guizo', 60, 1, 0.45); if (down) add(o + b, 'bumbo', 60, 1, 0.75); else add(o + b, 'escova', 60, 1, 0.8); }
      if (a.drums === 3 && pos === src.bar - 1) { add(o + b + 0.5, 'escova', 60, 1, 0.6); add(o + b + 0.75, 'escova', 60, 1, 0.45); }
      // camada extra que só entra na tensão
      add(o + b, 'bloco', 60, 1, 0.9, 1); add(o + b + 0.5, 'bloco', 60, 1, 0.55, 1); if (!down) add(o + b, 'bumbo', 60, 1, 0.6, 1); add(o + b + 0.25, 'guizo', 60, 1, 0.35, 1); add(o + b + 0.75, 'guizo', 60, 1, 0.35, 1);
    }
  }
  ev.sort((p, q) => p.b - q.b); s = { ev, len: len * 2 }; scores.set(a, s); return s;
}
function chord(n) { const m = /^([A-G])([#b]?)(m?)$/.exec(n); if (!m) return null; const root = STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); const iv = m[3] ? [0, 3, 7] : [0, 4, 7]; return { root, iv, set: iv.map((k) => (root + k + 12) % 12) }; }
function chordAt(ac, b) { for (const e of ac) if (b >= e.b && b < e.b + e.d) return chord(e.n); return null; }

const LOWRATE = ['coro', 'baixo', 'metais', 'flauta', 'bumbo']; // sem agudos: metade da taxa, metade do custo

// ================= motor =================
const LOOK = 0.45; const EVERY = 90; const MAX_VOICES = 14;
/** o.context: usa um AudioContext pronto (testes com OfflineAudioContext) */
export function createAudio(o = {}) {
  let ac = o.context || null; const test = !!o.context; let failed = false; let built = false; let timer = null; let prepared = test;
  let out; let sfxBus; let musicBus; let duckBus; let reverb;
  let wantMode = null; let musicOn = true; let soundOn = true; let ducked = false;
  let deck = null; const turn = { lobby: 0, jogo: 0, podio: 0 };
  const buffers = new Map(); const queue = []; const voices = []; const lastAt = new Map(); let streak = 0; let streakAt = -9;

  const running = () => ac && built && (test || ac.state === 'running');
  function buffer(key, dur, paint, peak, sr = ac.sampleRate) {
    let b = buffers.get(key);
    if (!b) {
      b = ac.createBuffer(1, Math.ceil(dur * sr), sr); const d = b.getChannelData(0); paint(d, sr);
      let top = 0; for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i])); if (top > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / top;
      buffers.set(key, b);
    }
    return b;
  }
  const sfxBuf = (n) => buffer('s' + n, DEF[n][0], DEF[n][4], 0.9);
  const instBuf = (n, root) => buffer(n + root, INST[n][0], (b, sr) => INST[n][2](b, sr, hz(root)), 0.8, LOWRATE.includes(n) ? 22050 : undefined);
  const gain = (v, to) => { const x = ac.createGain(); x.gain.value = v; x.connect(to); return x; };

  function build() {
    // limitador: compressor + curva que nunca passa de 0,97
    const clip = ac.createWaveShaper(); const n = 2049; const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; const a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
    clip.curve = curve; clip.connect(ac.destination);
    out = gain(0.8, clip); const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.18; comp.connect(out);
    sfxBus = gain(soundOn ? 1 : 0, comp); duckBus = gain(ducked ? 0.35 : 1, comp); musicBus = gain(0.32, duckBus);
    // sala pequena e quentinha
    const len = Math.floor(ac.sampleRate * 0.9); const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { lp += 0.35 * (noiseAt(i + c * 30011) - lp); d[i] = lp * Math.exp(-i / (len / 5)); } }
    reverb = ac.createConvolver(); reverb.buffer = ir; reverb.connect(gain(0.5, musicBus));
    built = true;
    // prepara o resto aos pouquinhos, para nunca engasgar a tela
    for (const s of ['clique', 'entra', 'whoosh', 'tick', 'vai', ...SFX]) queue.push(() => sfxBuf(s));
    for (const i in INST) for (const r of INST[i][1]) queue.push(() => instBuf(i, r));
    for (const m in ARR) for (const a of ARR[m]) queue.push(() => score(a));
    if (test) return;
    const work = () => { const f = queue.shift(); if (!f) { prepared = true; pump(); return; } try { f(); } catch { /* segue sem */ } setTimeout(work, 8); }; setTimeout(work, 30);
    if (globalThis.document && document.addEventListener) document.addEventListener('visibilitychange', visible);
    timer = setInterval(pump, EVERY); if (timer.unref) timer.unref();
  }
  function visible() { if (!ac) return; const p = document.hidden ? ac.suspend() : ac.resume(); if (p && p.catch) p.catch(() => {}); } // o relógio do som para junto: nada acumula

  // ---------- música ----------
  function openDeck(mode) {
    const key = mode === 'tensao' ? 'jogo' : mode; const g = gain(0.0001, musicBus); const t = ac.currentTime;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (mode === 'lobby' ? 0.9 : 0.35));
    const wet = gain(mode === 'jogo' || mode === 'tensao' ? 0.28 : 0.6, reverb); g.connect(wet);
    const pans = new Map(); const d = { mode, key, g, wet, pans, arr: null, sc: null, i: 0, b: 0, t: t + 0.12 };
    if (ac.createStereoPanner) for (const k of [-0.35, -0.2, -0.15, 0.15, 0.2, 0.35, 0.4]) { const p = ac.createStereoPanner(); p.pan.value = k; p.connect(g); pans.set(k, p); }
    nextSong(d); return d;
  }
  function nextSong(d) { const list = ARR[d.key]; d.arr = list[turn[d.key]++ % list.length]; d.sc = score(d.arr); d.i = 0; d.b = 0; }
  function closeDeck() {
    if (!deck) return; const d = deck; deck = null; const t = ac.currentTime;
    const v = d.g.gain.value; d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(v, t); d.g.gain.setTargetAtTime(0, t, 0.16);
    if (!test) setTimeout(() => { d.g.disconnect(); d.wet.disconnect(); d.pans.forEach((p) => p.disconnect()); }, 2500);
  }
  function apply() { // deixa a música igual ao que foi pedido
    if (!running() || !prepared) return; const mode = musicOn ? wantMode : null;
    if (deck ? deck.mode === mode : !mode) return;
    if (deck && deck.key === 'jogo' && mode === 'tensao') { deck.mode = 'tensao'; return; } // mesma música, só que mais urgente
    closeDeck(); if (mode) deck = openDeck(mode);
  }
  function note(d, e, t, spb) {
    const [dur, roots] = INST[e.i]; const n = e.n === 60 && roots.length === 1 ? 60 : e.n + (d.mode === 'tensao' ? 2 : 0);
    let root = roots[0]; for (const r of roots) if (Math.abs(r - n) < Math.abs(root - n)) root = r;
    const s = ac.createBufferSource(); s.buffer = instBuf(e.i, root); const rate = 2 ** ((n - root) / 12); s.playbackRate.value = rate;
    const g = ac.createGain(); const v = VOL[e.i] * e.v * d.arr.lv; g.gain.value = v; let end = t + dur / rate;
    if (e.i === 'flauta' || e.i === 'coro' || e.i === 'metais') { const off = t + e.d * spb * 0.94; const rel = e.i === 'coro' ? 0.22 : 0.06; if (off < end) { g.gain.setValueAtTime(v, off); g.gain.setTargetAtTime(0, off, rel); end = Math.min(end, off + rel * 6); } }
    s.connect(g); g.connect(d.pans.get(PAN[e.i]) || d.g); s.start(t); s.stop(end);
  }
  function pump() {
    try {
      if (!running()) return;
      apply(); const d = deck; if (!d) return; const now = ac.currentTime;
      if (d.t < now - 0.02) d.t = now + 0.05; // a aba travou: continua daqui, sem despejar notas atrasadas
      for (let guard = 0; guard < 400; guard++) {
        const spb = 60 / (d.arr.bpm * (d.mode === 'tensao' ? 1.22 : 1)); const e = d.sc.ev[d.i]; const at = e ? e.b : d.sc.len; const t = d.t + (at - d.b) * spb;
        if (t > now + LOOK) break;
        d.t = t; d.b = at;
        if (!e) { nextSong(d); continue; }
        d.i++; if (e.x && d.mode !== 'tensao') continue;
        note(d, e, t, spb);
      }
    } catch (err) { if (!failed) { failed = true; console.warn('[som]', err); } }
  }

  const api = {
    /** cria/acorda o som; precisa partir de um clique ou tecla. Pode chamar quantas vezes quiser. */
    unlock() {
      try {
        if (!ac) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; ac = new C({ latencyHint: 'interactive' }); if (ac.addEventListener) ac.addEventListener('statechange', () => pump()); }
        if (!built) build();
        if (!test && ac.state !== 'running' && !(globalThis.document && document.hidden)) { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
        pump();
      } catch (err) { console.warn('[som]', err); }
    },
    /** true quando o navegador já liberou o som */
    get ready() { return !!running(); },
    /** toca um efeito. o (opcional): {vol, rate, pan:-1..1} */
    sfx(name, q) {
      const def = DEF[name]; if (!def || !soundOn || !running()) return;
      try {
        const t = ac.currentTime; const [, vol, prio, gap] = def;
        if (t - (lastAt.get(name) ?? -9) < gap) return;
        let n = 0; for (const v of voices) if (v.end > t) voices[n++] = v; voices.length = n;
        if (n >= MAX_VOICES) { // cheio: sai a voz menos importante e mais antiga
          let k = -1; for (let i = 0; i < n; i++) if (voices[i].prio <= prio && (k < 0 || voices[i].prio < voices[k].prio)) k = i;
          if (k < 0) return; const v = voices.splice(k, 1)[0]; v.g.gain.setTargetAtTime(0, t, 0.008); v.s.stop(t + 0.05);
        }
        lastAt.set(name, t);
        const j = JITTER[name] ?? 0.04; let rate = ((q && q.rate) || 1) * (1 + (Math.random() * 2 - 1) * j);
        if (name === 'ponto' || name === 'pega') { streak = t - streakAt < 0.7 ? Math.min(5, streak + 1) : 0; streakAt = t; rate *= 2 ** ([0, 2, 4, 7, 9, 12][streak] / 12); } // pontos em sequência sobem a escala
        const s = ac.createBufferSource(); s.buffer = sfxBuf(name); s.playbackRate.value = rate;
        const g = ac.createGain(); g.gain.value = vol * ((q && q.vol) ?? 1) * (n > 7 ? 0.7 : 1); s.connect(g);
        if (q && q.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, q.pan)); g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
        s.start(t); voices.push({ s, g, prio, end: t + s.buffer.duration / rate });
        if ((name === 'vence' || name === 'fim') && !ducked) { duckBus.gain.setTargetAtTime(0.35, t, 0.04); duckBus.gain.setTargetAtTime(1, t + 1.1, 0.35); } // a música dá licença
      } catch (err) { if (!failed) { failed = true; console.warn('[som]', err); } }
    },
    /** 'lobby'|'jogo'|'tensao'|'podio'|null. Repetir o mesmo modo não reinicia. */
    music(mode) { wantMode = ARR[mode] || mode === 'tensao' ? mode : null; pump(); },
    setMusic(on) { musicOn = !!on; pump(); },
    setSound(on) { soundOn = !!on; if (built) sfxBus.gain.setTargetAtTime(soundOn ? 1 : 0, ac.currentTime, 0.02); },
    /** abaixa a música (pausa do jogo) */
    duck(on) { ducked = !!on; if (built) { const t = ac.currentTime; duckBus.gain.cancelScheduledValues(t); duckBus.gain.setTargetAtTime(ducked ? 0.35 : 1, t, 0.12); } },
    _pump: pump,
  };
  return api;
}
