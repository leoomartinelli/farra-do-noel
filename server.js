// Servidor local da Farra do Noel: entrega as páginas e repassa os comandos
// dos celulares para a TV. Toda a simulação roda no navegador da TV.
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

// No programa pronto (tools/exe) os arquivos vêm embutidos: Map 'public/...' -> Buffer. No projeto, vêm do disco.
const EMBUTIDO = globalThis.FARRA_ARQUIVOS || null;
const ROOT = EMBUTIDO ? '' : path.dirname(fileURLToPath(import.meta.url));
const le = (rel, cb) => (EMBUTIDO ? cb(EMBUTIDO.has(rel) ? null : new Error('404'), EMBUTIDO.get(rel)) : fs.readFile(path.join(ROOT, rel), cb));
const listaJogos = (cb) => (EMBUTIDO ? cb(null, [...EMBUTIDO.keys()].filter((k) => k.startsWith('public/js/games/')).map((k) => k.slice(16))) : fs.readdir(path.join(ROOT, 'public/js/games'), cb));
const WANTED = process.env.PORT !== undefined ? Number(process.env.PORT) : 3000;
const MAX_SLOTS = 30; // 10 nos minijogos, 30 no bingo (a TV manda o limite em 'cap')
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4',
};

const lanIPs = () => {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const i of list || []) {
      if (i.family !== 'IPv4' || i.internal || i.address.startsWith('169.254.')) continue;
      let score = 0;
      if (i.address.startsWith('192.168.')) score += 3;
      else if (i.address.startsWith('10.')) score += 2;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(i.address)) score += 1;
      if (/^(en|eth|wl|wi-?fi|ethernet)/i.test(name)) score += 3;
      if (/(vmware|virtual|vbox|docker|bridge|utun|tun|tap|vethernet|wsl|hamachi|tailscale)/i.test(name)) score -= 6;
      found.push({ ip: i.address, score });
    }
  }
  return found.sort((a, b) => b.score - a.score).map((f) => f.ip);
};

const json = (res, data) => {
  res.writeHead(200, { 'content-type': MIME['.json'], 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
};

const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/api/info') return json(res, { jogo: 'farra-do-noel', urls: lanIPs().map((ip) => `http://${ip}:${server.address().port}`) });
  if (p === '/api/games') {
    return listaJogos((e, files) => json(res, (files || []).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).sort()));
  }
  let file;
  if (p === '/') file = 'public/controle.html';
  else if (p === '/tv') file = 'public/tv.html';
  else if (p === '/vendor/qrcode.mjs') file = 'node_modules/qrcode-generator/dist/qrcode.mjs';
  else {
    if (/[\\\0]/.test(p)) { res.writeHead(403).end(); return; }
    file = 'public' + path.posix.normalize(p); // p começa com "/", então ".." nunca sai de public
  }
  le(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Não encontrado'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
});

// ---------- sala ----------
let host = null;
let cap = MAX_SLOTS;
const slots = new Array(MAX_SLOTS).fill(null); // { id, name, char, ws }

const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const info = (slot) => ({ slot, id: slots[slot].id, name: slots[slot].name, char: slots[slot].char, online: !!slots[slot].ws });
const isLocal = (addr = '') => {
  const a = addr.replace(/^::ffff:/, '');
  return a === '127.0.0.1' || a === '::1' || lanIPs().includes(a);
};
const cleanName = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Jogador';
const cleanChar = (c) => (/^[a-z]{1,16}$/.test(c) ? c : 'noel');

const wss = new WebSocketServer({ server, path: '/ws', perMessageDeflate: false, maxPayload: 64 * 1024 });
wss.on('error', () => {});

wss.on('connection', (ws, req) => {
  ws.slot = -1; ws.role = null; ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', (data, binary) => {
    ws.alive = true;
    if (binary) { // entrada do celular: [x, y, botões] -> TV: [slot, x, y, botões]
      if (ws.role !== 'phone' || ws.slot < 0 || data.length !== 3 || !host || host.readyState !== 1) return;
      host.send(Buffer.from([ws.slot, data[0], data[1], data[2]]));
      return;
    }
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send(ws, { t: 'pong', ts: m.ts });
    if (m.t === 'host') return becomeHost(ws, req);
    if (m.t === 'hello') return join(ws, m);
    if (ws.role === 'host') return fromHost(m);
    if (ws.role === 'phone' && ws.slot >= 0) return fromPhone(ws, m);
  });
  ws.on('close', () => {
    if (ws === host) { host = null; broadcast({ t: 'tv', online: false }); return; }
    if (ws.slot >= 0 && slots[ws.slot]?.ws === ws) {
      slots[ws.slot].ws = null;
      send(host, { t: 'player', ...info(ws.slot) });
    }
  });
});

function broadcast(m) { for (const s of slots) if (s) send(s.ws, m); }

function becomeHost(ws, req) {
  if (!isLocal(req.socket.remoteAddress)) return send(ws, { t: 'denied' });
  if (host && host !== ws) { send(host, { t: 'replaced' }); host.close(); }
  host = ws; ws.role = 'host';
  send(ws, { t: 'players', list: slots.map((s, i) => (s ? info(i) : null)).filter(Boolean) });
  broadcast({ t: 'tv', online: true });
}

function join(ws, m) {
  const id = String(m.id || '').slice(0, 40);
  if (!id) return;
  let slot = slots.findIndex((s) => s && s.id === id);
  if (slot < 0) {
    slot = slots.findIndex((s, i) => !s && i < cap);
    if (slot < 0) slot = slots.findIndex((s, i) => s && !s.ws && i < cap); // reaproveita vaga de quem saiu
    if (slot < 0) return send(ws, { t: 'full' });
    if (slots[slot]) send(host, { t: 'left', slot });
    slots[slot] = { id };
  } else if (slots[slot].ws && slots[slot].ws !== ws) {
    slots[slot].ws.slot = -1;
    send(slots[slot].ws, { t: 'replaced' });
    slots[slot].ws.close();
  }
  Object.assign(slots[slot], { name: cleanName(m.name), char: cleanChar(m.char), ws });
  ws.role = 'phone'; ws.slot = slot;
  send(ws, { t: 'welcome', slot, name: slots[slot].name, char: slots[slot].char, tv: !!host });
  send(host, { t: 'player', ...info(slot) });
}

function free(slot, msg) {
  const s = slots[slot];
  if (!s) return;
  if (s.ws) { s.ws.slot = -1; send(s.ws, { t: msg }); }
  slots[slot] = null;
  send(host, { t: 'left', slot });
}

function fromHost(m) {
  if (m.t === 'to') send(slots[m.slot]?.ws, m.m);
  else if (m.t === 'all') broadcast(m.m);
  else if (m.t === 'kick') free(m.slot, 'kicked');
  else if (m.t === 'cap') cap = Math.max(1, Math.min(MAX_SLOTS, m.n | 0));
}

function fromPhone(ws, m) {
  if (m.t === 'leave') return free(ws.slot, 'bye');
  if (m.t === 'profile') {
    Object.assign(slots[ws.slot], { name: cleanName(m.name), char: cleanChar(m.char) });
    return send(host, { t: 'player', ...info(ws.slot) });
  }
  if (m.t === 'ev') send(host, { t: 'ev', slot: ws.slot, k: String(m.k).slice(0, 20), v: m.v });
}

// derruba conexões mortas (celular que saiu do Wi-Fi) para liberar o controle ao robô
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 4000);

server.on('connection', (s) => s.setNoDelay(true));
let tries = 0;
server.on('error', async (e) => {
  if (EMBUTIDO && e.code === 'EADDRINUSE') { // já está aberto? só mostra a página de novo
    const porta = WANTED + tries;
    const ja = await fetch(`http://127.0.0.1:${porta}/api/info`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).catch(() => null);
    if (ja?.jogo === 'farra-do-noel') { abre(`http://localhost:${porta}/tv`); setTimeout(() => process.exit(0), 800); return; }
  }
  if (e.code === 'EADDRINUSE' && WANTED !== 0 && tries++ < 20) return server.listen(WANTED + tries, '0.0.0.0');
  console.error('Não consegui iniciar:', e.message); process.exit(1);
});
server.on('listening', () => {
  const port = server.address().port;
  const tv = `http://localhost:${port}/tv`;
  const ips = lanIPs();
  console.log('\n🎄  FARRA DO NOEL no ar!\n');
  console.log(`  TV (este computador): ${tv}`);
  console.log(ips.length ? `  Celulares (mesmo Wi-Fi): http://${ips[0]}:${port}` : '  ⚠️  Sem rede local: conecte o computador ao Wi-Fi.');
  console.log(EMBUTIDO ? '\n  Deixe esta janela aberta enquanto joga. Para sair, feche a janela.\n' : '\n  Para fechar: Ctrl+C\n');
  if (!process.env.NO_OPEN) abre(tv);
});
function abre(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
if (EMBUTIDO) { // o programa do Mac não tem janela: encerra sozinho 3 min depois de fecharem a página da TV
  let sem = 0; setInterval(() => { sem = host ? 0 : sem + 1; if (sem >= 18) process.exit(0); }, 10000);
}
server.listen(WANTED, '0.0.0.0');
