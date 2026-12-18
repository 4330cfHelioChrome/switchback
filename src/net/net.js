// Connection to the online server: one WebSocket that reconnects by itself.
// The player id is kept in localStorage, so after a reload or a dropped connection
// the server puts you back in your seat.

// Where the server lives. Set VITE_SERVER_URL at build time to override.
export const SERVER_URL = import.meta.env.VITE_SERVER_URL
  || (['localhost', '127.0.0.1'].includes(location.hostname) ? `ws://${location.hostname}:8787/ws` : 'wss://switchback-online.onrender.com/ws');

function playerId() {
  let id = localStorage.getItem('sb-id');
  if (!id) { id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^\w-]/g, ''); localStorage.setItem('sb-id', id); }
  return id;
}

// onMsg(message), onStatus('connecting' | 'open' | 'closed' | 'elsewhere')
const PING_MS = 10000; // a heartbeat every 10 s
const DEAD_MS = 25000; // nothing heard for this long: the connection is dead even if the browser has not noticed

export function connect(name, onMsg, onStatus) {
  let ws = null, closed = false, retry = 0, queue = [], timer = null, last = Date.now();
  const id = playerId();
  // drop a connection that went quiet (phone locked, network switched) and open a fresh one now
  const restart = () => {
    if (closed) return;
    if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; try { ws.close(); } catch { /* already gone */ } }
    clearTimeout(timer);
    onStatus('closed');
    open();
  };
  const beat = setInterval(() => {
    if (ws?.readyState !== 1) return;
    if (Date.now() - last > DEAD_MS) return restart();
    ws.send('{"t":"ping"}');
  }, PING_MS);
  // back from the background: check at once instead of waiting for the next beat
  const onVisible = () => {
    if (document.visibilityState !== 'visible' || closed) return;
    if (ws?.readyState !== 1 || Date.now() - last > PING_MS * 1.5) restart();
    else ws.send('{"t":"ping"}');
  };
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onVisible);
  const open = () => {
    onStatus('connecting');
    last = Date.now();
    ws = new WebSocket(SERVER_URL);
    ws.onopen = () => {
      retry = 0;
      ws.send(JSON.stringify({ t: 'hello', id, name: api.name }));
      for (const m of queue) ws.send(JSON.stringify(m));
      queue = [];
      onStatus('open');
    };
    ws.onmessage = (e) => {
      last = Date.now();
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t !== 'pong') onMsg(m);
    };
    ws.onclose = (e) => {
      if (closed) return;
      if (e.code === 4000) { onStatus('elsewhere'); return; } // the same player opened the game in another tab
      onStatus('closed');
      timer = setTimeout(open, Math.min(8000, 600 * 2 ** retry++));
    };
  };
  const api = {
    id, name,
    send(m) { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); else queue.push(m); },
    setName(n) { api.name = n; api.send({ t: 'name', name: n }); },
    close() {
      closed = true; clearTimeout(timer); clearInterval(beat);
      document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', onVisible);
      ws?.close();
    },
  };
  open();
  return api;
}
