// Conexão da TV com o servidor. Reconecta sozinha.
export function createNet() {
  const on = {};
  const emit = (k, ...a) => on[k] && on[k](...a);
  // entrada crua por vaga: estado atual + "travas" de toque (não perde toque rápido entre dois quadros)
  const raw = Array.from({ length: 30 }, () => ({ x: 0, y: 0, a: false, b: false, aHit: false, bHit: false, choice: -1 }));
  let ws; let dead = false; let queue = [];

  function connect() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => { ws.send('{"t":"host"}'); for (const q of queue) ws.send(q); queue = []; emit('open'); };
    ws.onclose = () => { emit('close'); if (!dead) setTimeout(connect, 800); };
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') {
        const v = new DataView(e.data); const r = raw[v.getUint8(0)]; if (!r) return;
        r.x = Math.max(-1, v.getInt8(1) / 127); r.y = Math.max(-1, v.getInt8(2) / 127);
        const bits = v.getUint8(3); const a = !!(bits & 1); const b = !!(bits & 2);
        if (a && !r.a) r.aHit = true; if (b && !r.b) r.bHit = true;
        r.a = a; r.b = b; return;
      }
      const m = JSON.parse(e.data);
      if (m.t === 'replaced' || m.t === 'denied') { dead = true; emit('dead', m.t); return; }
      if (m.t === 'ev' && m.k === 'choice') { raw[m.slot].choice = m.v | 0; return; }
      if ((m.t === 'player' && !m.online) || m.t === 'left') Object.assign(raw[m.slot], { x: 0, y: 0, a: false, b: false });
      emit(m.t, m);
    };
  }
  const send = (m) => {
    const s = JSON.stringify(m);
    if (ws && ws.readyState === 1) ws.send(s); else if (queue.length < 50) queue.push(s);
  };
  connect();
  return {
    raw, on,
    to: (slot, m) => send({ t: 'to', slot, m }),
    all: (m) => send({ t: 'all', m }),
    kick: (slot) => send({ t: 'kick', slot }),
    cap: (n) => send({ t: 'cap', n }),
  };
}
