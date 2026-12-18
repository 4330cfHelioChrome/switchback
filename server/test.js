// End-to-end test: a real server, real WebSocket clients, the clock sped up 100×.
// Run: cd server && npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import { botDecide } from '../src/game/bot.js';

const PORT = 18787;
const WS_URL = `ws://localhost:${PORT}/ws`;

function startServer() {
  const p = spawn(process.execPath, ['index.js'], { cwd: new globalThis.URL(".", import.meta.url).pathname, env: { ...process.env, PORT: String(PORT), SB_TIME_SCALE: '0.01' } });
  return new Promise((res) => p.stdout.once('data', () => res(p)));
}

// A test player: answers every table update with "done", plays like a bot on its turn.
function player(name, { play = true, id = `${name}-test-id` } = {}) {
  const ws = new WebSocket(WS_URL);
  const me = { ws, name, msgs: [], room: null, game: null, errors: [], leaks: 0, results: 0 };
  const send = (m) => ws.send(JSON.stringify(m));
  me.send = send;
  me.wait = (pred, ms = 8000) => new Promise((res, rej) => {
    const t0 = Date.now();
    const tick = () => { const v = pred(me); if (v) return res(v); if (Date.now() - t0 > ms) return rej(new Error(`${name}: timed out`)); setTimeout(tick, 10); };
    tick();
  });
  ws.on('open', () => send({ t: 'hello', id, name }));
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    me.msgs.push(m);
    if (m.t === 'room') me.room = m.room;
    if (m.t === 'error') me.errors.push(m.msg);
    if (m.t === 'left') me.room = null;
    if (m.t === 'game') {
      me.game = m.view;
      // nobody may ever see another player's cards
      m.view.hands.forEach((h, k) => { if (k > 0 && h.some((c) => c !== 0)) me.leaks++; });
      if (m.view.deck.some((c) => c !== 0)) me.leaks++;
      setTimeout(() => send({ t: 'idle', seq: m.seq }), 2);
    }
    if (m.t === 'turn' && m.turn === 0 && !m.bot && play && me.room?.you !== null) {
      const d = botDecide(me.game, 'steady');
      setTimeout(() => send(d.type === 'play' ? { t: 'play', cards: d.cards } : { t: d.type }), 2);
    }
    if (m.t === 'result') { me.results++; setTimeout(() => send({ t: 'next' }), 2); }
  });
  return me;
}

test('a full online match: room code, bots fill seats, spectator, hidden hands', async () => {
  const srv = await startServer();
  try {
    const a = player('Alice'), b = player('Bob'), w = player('Wendy');
    await a.wait((p) => p.msgs.some((m) => m.t === 'welcome'));
    a.send({ t: 'create', name: 'Test table', seats: 4, rounds: 3, public: true });
    const code = (await a.wait((p) => p.room)).code;
    assert.match(code, /^[A-Z2-9]{5}$/);
    assert.equal(a.msgs.find((m) => m.t === 'welcome').room, null);
    await w.wait((p) => p.msgs.some((m) => m.t === 'rooms' && m.rooms.some((r) => r.code === code))); // listed publicly
    b.send({ t: 'join', code });
    await b.wait((p) => p.room?.seats.length === 2);
    w.send({ t: 'watch', code });
    await w.wait((p) => p.room && p.room.you === null);
    b.send({ t: 'start' });
    await b.wait((p) => p.errors.includes('Only the host can start.'));
    a.send({ t: 'start' });
    await a.wait((p) => p.room?.state === 'playing');
    assert.equal(a.room.seats.length, 4); // two bots joined
    assert.equal(a.room.seats.filter((s) => s.bot).length, 2);
    // play the whole match (3 rounds), then everyone is back in the room
    await a.wait((p) => p.results >= 3 && p.room?.state === 'lobby', 60000);
    assert.equal(a.room.seats.length, 2); // bots leave with the game
    for (const p of [a, b, w]) assert.equal(p.leaks, 0, `${p.name} saw hidden cards`);
    assert.equal(w.game.hands[0].length, 0); // the spectator sees no hand at all
    // every view adds up to 104 cards
    const g = a.game;
    assert.equal(g.counts.reduce((s, n) => s + n, 0) + g.deck.length + 1, 104);
    assert.deepEqual(a.errors, []);
    for (const p of [a, b, w]) p.ws.close();
  } finally { srv.kill(); }
});

test('a player who drops out is replaced by a bot and can come back to their seat', async () => {
  const srv = await startServer();
  try {
    const a = player('Ann'), b = player('Ben', { id: 'ben-fixed-id-1' });
    await a.wait((p) => p.msgs.some((m) => m.t === 'welcome'));
    a.send({ t: 'create', seats: 3, rounds: 1 });
    const code = (await a.wait((p) => p.room)).code;
    b.send({ t: 'join', code });
    await b.wait((p) => p.room?.seats.length === 2);
    a.send({ t: 'start' });
    await b.wait((p) => p.game);
    b.ws.close(); // Ben's connection drops
    await a.wait((p) => p.room?.seats.some((s) => s.name === 'Ben' && !s.online));
    const turns = a.msgs.filter((m) => m.t === 'game').length;
    await a.wait((p) => p.msgs.filter((m) => m.t === 'game').length > turns + 6, 20000); // the game goes on
    const b2 = player('Ben', { id: 'ben-fixed-id-1' });
    await b2.wait((p) => p.room?.you === 1 && p.game); // back in seat 1 with the current table
    assert.equal(b2.msgs.find((m) => m.t === 'welcome').room, code); // told that the room still exists
    b2.send({ t: 'ping' });
    await b2.wait((p) => p.msgs.some((m) => m.t === 'pong'));
    assert.ok(b2.game.hands[0].every((c) => c > 0));
    a.ws.close(); b2.ws.close();
  } finally { srv.kill(); }
});
