// Connection to the online server: one WebSocket that reconnects by itself.
// The player id is kept in localStorage, so after a reload or a dropped connection
// the server puts you back in your seat.

// Where the server lives. Set VITE_SERVER_URL at build time to override.
export const SERVER_URL = import.meta.env.VITE_SERVER_URL
  || (['localhost', '127.0.0.1'].includes(location.hostname) ? `ws://${location.hostname}:8787/ws` : 'wss://switchback-server.onrender.com/ws');

function playerId() {
  let id = localStorage.getItem('sb-id');
  if (!id) { id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^\w-]/g, ''); localStorage.setItem('sb-id', id); }
  return id;
}

// onMsg(message), onStatus('connecting' | 'open' | 'closed' | 'elsewhere')
export function connect(name, onMsg, onStatus) {
  let ws = null, closed = false, retry = 0, queue = [], timer = null;
  const id = playerId();
  const open = () => {
    onStatus('connecting');
    ws = new WebSocket(SERVER_URL);
    ws.onopen = () => {
      retry = 0;
      ws.send(JSON.stringify({ t: 'hello', id, name: api.name }));
      for (const m of queue) ws.send(JSON.stringify(m));
      queue = [];
      onStatus('open');
    };
    ws.onmessage = (e) => { try { onMsg(JSON.parse(e.data)); } catch { /* ignore */ } };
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
    close() { closed = true; clearTimeout(timer); ws?.close(); },
  };
  open();
  return api;
}
