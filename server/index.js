// Switchback online server: a plain HTTP server (health check) with a WebSocket endpoint at /ws.
// Run: node server/index.js   (PORT defaults to 8787)
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Hub } from './rooms.js';

const PORT = Number(process.env.PORT || 8787);
const sockets = new Map(); // client id -> ws

const hub = new Hub((id, msg) => {
  const ws = sockets.get(id);
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
});

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' });
    res.end(`Switchback server OK · ${hub.rooms.size} rooms · ${sockets.size} online`);
    return;
  }
  res.writeHead(404); res.end();
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });

wss.on('connection', (ws) => {
  let id = null;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data) => {
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!id) {
      // the first message must be hello; the id lets a player come back to their seat after a reconnect
      if (m?.t !== 'hello') return ws.close(1008, 'hello first');
      id = typeof m.id === 'string' && /^[\w-]{8,64}$/.test(m.id) ? m.id : randomUUID();
      const old = sockets.get(id);
      if (old && old !== ws) old.close(4000, 'opened elsewhere');
      sockets.set(id, ws);
      hub.connect(id, m.name);
      return;
    }
    hub.handle(id, m);
  });
  ws.on('close', () => {
    if (id && sockets.get(id) === ws) { sockets.delete(id); hub.disconnect(id); }
  });
});

// drop dead connections (and keep hosting proxies from closing quiet ones)
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log(`Switchback server on :${PORT}`));
