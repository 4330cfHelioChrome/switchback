// Online rooms. The server is the referee: it keeps the real game state and sends each person
// only what they may see (their own hand; everyone else's cards as face-down placeholders).
// No network code here: Hub gets a send(clientId, message) function, so tests can drive it directly.
import { createGame, playCards, change, drawCard, nextRound, isMatchOver, TURN_SECONDS, HAND_SIZES } from '../src/game/rules.js';
import { botDecide, applyDecision, PERSONAS } from '../src/game/bot.js';
import { isShowcase } from '../src/game/cardStyle.js';
import { pickLine } from '../src/game/lines.js';

const SCALE = Number(process.env.SB_TIME_SCALE || 1); // tests run the clock faster
const ms = (v) => Math.max(1, Math.round(v * SCALE));
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I
const BOTS = [
  { name: 'Mina', persona: 'steady' }, { name: 'Jun', persona: 'cautious' }, { name: 'Rex', persona: 'aggro' },
  { name: 'Ava', persona: 'trickster' }, { name: 'Kai', persona: 'chill' },
];
export const LOOKS = 8; // human player looks; the client draws them
const RESULT_WAIT = 30000; // the results screen closes by itself after this
const EMPTY_ROOM_GRACE = 60000; // a room with nobody connected is removed after this
const CHAT_GAP = 400;

export const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);
const clampInt = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);

// How long the table may take to show a move before the server moves on without everyone's "done".
function holdCap(ev, won) {
  let t = 2500;
  if (ev.type === 'play') {
    const shows = ev.cards.filter(isShowcase).length;
    t += shows ? 9000 + 2000 * (ev.cards.length - 1) : 450 * (ev.cards.length - 1);
  }
  return t + (won ? 3500 : 0);
}

export class Hub {
  constructor(send) {
    this.send = send; // (clientId, msg) => void
    this.clients = new Map(); // id -> { id, name, online, room }
    this.rooms = new Map(); // code -> room
    this.listTimer = null;
  }

  // ---- connections ----
  connect(id, name) {
    let c = this.clients.get(id);
    if (!c) { c = { id, name: '', online: true, room: null, lastChat: 0 }; this.clients.set(id, c); }
    c.online = true;
    if (cleanName(name)) c.name = cleanName(name);
    let r = c.room && this.rooms.get(c.room);
    if (r && !r.seats.some((x) => x.id === id) && !r.watchers.has(id)) r = null;
    // `room` tells a returning player whether their room still exists (it is gone after a server restart)
    this.send(id, { t: 'welcome', id, name: c.name, room: r ? r.code : null });
    if (r) {
      const s = r.seats.find((x) => x.id === id);
      if (s) s.online = true;
      clearTimeout(r.emptyTimer);
      this.sendRoom(r);
      if (r.game) this.sendGame(r, id, null);
    } else { c.room = null; this.sendList(id); }
  }

  disconnect(id) {
    const c = this.clients.get(id);
    if (!c) return;
    c.online = false;
    const r = c.room && this.rooms.get(c.room);
    if (!r) { this.clients.delete(id); return; }
    const s = r.seats.find((x) => x.id === id);
    if (r.state === 'lobby') { this.leave(id); this.clients.delete(id); return; }
    if (s) s.online = false; // a bot plays this seat until they come back
    r.acks.delete(id); r.ready.delete(id);
    this.fixHost(r);
    this.sendRoom(r);
    this.checkAcks(r); this.checkReady(r);
    if (!this.anyoneHere(r)) r.emptyTimer = setTimeout(() => this.dropRoom(r), ms(EMPTY_ROOM_GRACE));
    else if (s && r.game && r.phase === 'turn' && r.game.turn === r.seats.indexOf(s)) this.startTurn(r); // their turn: the stand-in bot takes over
  }

  anyoneHere(r) { return [...this.members(r)].some((id) => this.clients.get(id)?.online); }

  members(r) {
    const ids = new Set(r.watchers);
    for (const s of r.seats) if (s.id) ids.add(s.id);
    return ids;
  }

  // ---- messages from a client ----
  handle(id, m) {
    const c = this.clients.get(id);
    if (!c || !m || typeof m.t !== 'string') return;
    const r = c.room && this.rooms.get(c.room);
    const err = (msg) => this.send(id, { t: 'error', msg });
    try {
      switch (m.t) {
        case 'ping': this.send(id, { t: 'pong' }); break; // keeps the connection (and the hosting) awake
        case 'name': if (cleanName(m.name)) c.name = cleanName(m.name); break;
        case 'list': this.sendList(id); break;
        case 'create': return this.create(c, m);
        case 'join': return this.join(c, String(m.code || '').toUpperCase(), false);
        case 'watch': return this.join(c, String(m.code || '').toUpperCase(), true);
        case 'leave': return this.leave(id);
        case 'settings': if (r) return this.settings(r, c, m); break;
        case 'start': if (r) return this.start(r, c); break;
        case 'play': case 'draw': case 'change': if (r) return this.act(r, id, m); break;
        case 'idle': if (r && m.seq === r.seq) { r.acks.delete(id); this.checkAcks(r); } break;
        case 'next': if (r && r.phase === 'result') { r.ready.delete(id); this.checkReady(r); } break;
        case 'chat': if (r) return this.chat(r, c, m.text); break;
        default: err('Unknown message.');
      }
    } catch (e) { err(e.message || 'Something went wrong.'); }
  }

  // ---- rooms ----
  newCode() {
    for (;;) {
      let s = '';
      for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      if (!this.rooms.has(s)) return s;
    }
  }

  create(c, m) {
    if (!c.name) throw new Error('Pick a nickname first.');
    if (c.room) this.leave(c.id);
    const r = {
      code: this.newCode(),
      name: cleanName(m.name) || `${c.name}'s table`,
      size: clampInt(m.seats, 3, 6, 4),
      rounds: [1, 3, 5].includes(m.rounds) ? m.rounds : 3,
      public: !!m.public,
      host: c.id,
      seats: [], watchers: new Set(),
      state: 'lobby', game: null, seq: 0, phase: null,
      acks: new Set(), ready: new Set(), timer: null, emptyTimer: null,
    };
    this.rooms.set(r.code, r);
    this.seatHuman(r, c);
    this.sendRoom(r);
    this.listChanged();
  }

  seatHuman(r, c) {
    const used = new Set(r.seats.map((s) => s.look));
    let look = 0;
    while (used.has(look) && look < LOOKS - 1) look++;
    r.seats.push({ id: c.id, name: c.name, bot: false, online: true, look });
    c.room = r.code;
  }

  join(c, code, watch) {
    if (!c.name) throw new Error('Pick a nickname first.');
    const r = this.rooms.get(code);
    if (!r) throw new Error(`No room with code ${code}.`);
    if (c.room === code) { this.sendRoom(r); if (r.game) this.sendGame(r, c.id, null); return; }
    if (c.room) this.leave(c.id);
    const mine = r.seats.find((s) => s.id === c.id);
    if (mine) { mine.online = true; c.room = code; } // back in your own seat
    else if (!watch && r.state === 'lobby') {
      if (r.seats.length >= r.size) throw new Error('That room is full. You can watch instead.');
      this.seatHuman(r, c);
    } else { r.watchers.add(c.id); c.room = code; }
    clearTimeout(r.emptyTimer);
    this.sendRoom(r);
    if (r.game) this.sendGame(r, c.id, null);
    this.listChanged();
  }

  leave(id) {
    const c = this.clients.get(id);
    const r = c?.room && this.rooms.get(c.room);
    if (!r) return;
    c.room = null;
    r.watchers.delete(id);
    const i = r.seats.findIndex((s) => s.id === id);
    if (i >= 0) {
      if (r.state === 'lobby') r.seats.splice(i, 1);
      else { const s = r.seats[i]; s.id = null; s.online = false; s.left = true; } // a bot finishes the game for them
    }
    r.acks.delete(id); r.ready.delete(id);
    this.send(id, { t: 'left' });
    this.sendList(id);
    if (!this.members(r).size) return this.dropRoom(r);
    this.fixHost(r);
    this.sendRoom(r);
    this.checkAcks(r); this.checkReady(r);
    if (i >= 0 && r.game && r.phase === 'turn' && r.game.turn === i) this.startTurn(r);
    this.listChanged();
  }

  fixHost(r) {
    const ok = (id) => this.clients.get(id)?.online && r.seats.some((s) => s.id === id);
    if (ok(r.host)) return;
    const next = r.seats.find((s) => s.id && ok(s.id));
    if (next) r.host = next.id;
  }

  dropRoom(r) {
    clearTimeout(r.timer); clearTimeout(r.emptyTimer);
    for (const id of this.members(r)) { const c = this.clients.get(id); if (c && c.room === r.code) c.room = null; }
    this.rooms.delete(r.code);
    this.listChanged();
  }

  settings(r, c, m) {
    if (r.host !== c.id) throw new Error('Only the host can change the room.');
    if (r.state !== 'lobby') throw new Error('The game has started.');
    if (m.seats !== undefined) r.size = Math.max(r.seats.length, clampInt(m.seats, 3, 6, r.size));
    if ([1, 3, 5].includes(m.rounds)) r.rounds = m.rounds;
    if (m.public !== undefined) r.public = !!m.public;
    if (cleanName(m.name)) r.name = cleanName(m.name);
    this.sendRoom(r);
    this.listChanged();
  }

  start(r, c) {
    if (r.host !== c.id) throw new Error('Only the host can start.');
    if (r.state !== 'lobby') throw new Error('Already playing.');
    // empty seats are filled with bots
    const taken = new Set(r.seats.filter((s) => s.bot).map((s) => s.persona));
    for (const b of BOTS) {
      if (r.seats.length >= r.size) break;
      if (!taken.has(b.persona)) r.seats.push({ id: null, name: b.name, bot: true, persona: b.persona, online: true });
    }
    const n = r.seats.length;
    if (!HAND_SIZES[n]) throw new Error('Need 3 to 6 players.');
    r.state = 'playing';
    r.game = createGame(n, Math.random, { round: 1, rounds: r.rounds, totals: Array(n).fill(0) });
    this.sendRoom(r);
    this.listChanged();
    this.broadcast(r, { type: 'deal' });
  }

  // ---- the game ----
  // What viewer `seat` (null = spectator) may see, turned so that their own seat is 0.
  view(r, seat) {
    const g = r.game, n = g.hands.length, v = seat ?? 0;
    const rot = (a) => a.map((_, k) => a[(k + v) % n]);
    const loc = (i) => (i === null || i === undefined ? i : (i - v + n) % n);
    return {
      ...g,
      deck: g.deck.map(() => 0),
      hands: rot(g.hands).map((h, k) => (k === 0 ? (seat === null ? [] : h) : h.map(() => 0))),
      counts: rot(g.hands).map((h) => h.length),
      turn: loc(g.turn),
      winner: loc(g.winner),
      lastWasDraw: rot(g.lastWasDraw), chain: rot(g.chain), scores: rot(g.scores),
      lastPlay: g.lastPlay && { ...g.lastPlay, player: loc(g.lastPlay.player) },
      roundResult: g.roundResult && rot(g.roundResult),
      match: { ...g.match, totals: rot(g.match.totals) },
    };
  }

  seatOf(r, id) { const i = r.seats.findIndex((s) => s.id === id); return i >= 0 ? i : null; }

  sendGame(r, id, ev) {
    const seat = this.seatOf(r, id);
    const n = r.game.hands.length, v = seat ?? 0;
    const event = ev && { ...ev, player: ev.player === undefined ? undefined : (ev.player - v + n) % n };
    this.send(id, { t: 'game', seq: r.seq, view: this.view(r, seat), event, phase: r.phase, left: r.phase === 'turn' ? Math.max(0, r.deadline - Date.now()) : null });
  }

  broadcast(r, ev) {
    r.seq++;
    r.phase = 'show';
    clearTimeout(r.timer);
    const won = r.game.winner !== null;
    // wait until every connected player's table has finished showing the move (or a time limit)
    r.acks = new Set(r.seats.filter((s) => s.id && !s.bot && this.clients.get(s.id)?.online).map((s) => s.id));
    for (const id of this.members(r)) if (this.clients.get(id)?.online) this.sendGame(r, id, ev);
    const cap = ev.type === 'deal' ? 15000 : holdCap(ev, won);
    r.timer = setTimeout(() => { r.acks.clear(); this.checkAcks(r); }, ms(cap));
    this.checkAcks(r);
  }

  checkAcks(r) {
    if (r.phase !== 'show' || r.acks.size) return;
    clearTimeout(r.timer);
    if (r.game.winner !== null) return this.showResult(r);
    this.startTurn(r);
  }

  // A seat is played by a bot if it is a bot, or its person is away.
  standIn(r, i) {
    const s = r.seats[i];
    return s.bot || !s.id || !this.clients.get(s.id)?.online;
  }

  startTurn(r) {
    clearTimeout(r.timer);
    r.phase = 'turn';
    const i = r.game.turn, s = r.seats[i];
    if (this.standIn(r, i)) {
      const persona = s.bot ? s.persona : 'steady';
      const d = botDecide(r.game, persona);
      const [lo, hi] = s.bot ? PERSONAS[persona].think : [600, 1000];
      const think = lo + (hi - lo) * Math.min(1, (d.hard ?? 0.3) + Math.random() * 0.3);
      r.deadline = Date.now() + ms(think);
      this.turnInfo(r);
      r.timer = setTimeout(() => this.apply(r, i, d, s.bot ? persona : null), ms(think));
    } else {
      r.deadline = Date.now() + ms(TURN_SECONDS * 1000);
      this.turnInfo(r);
      r.timer = setTimeout(() => this.apply(r, i, { type: 'change', auto: true }, null), ms(TURN_SECONDS * 1000));
    }
  }

  turnInfo(r) {
    const n = r.game.hands.length;
    for (const id of this.members(r)) {
      const v = this.seatOf(r, id) ?? 0;
      this.send(id, { t: 'turn', seq: r.seq, turn: (r.game.turn - v + n) % n, left: Math.max(0, r.deadline - Date.now()), bot: this.standIn(r, r.game.turn) });
    }
  }

  act(r, id, m) {
    const i = this.seatOf(r, id);
    if (i === null) throw new Error('You are watching this game.');
    if (!r.game || r.phase !== 'turn' || r.game.turn !== i) throw new Error("It's not your turn.");
    const d = m.t === 'play' ? { type: 'play', cards: Array.isArray(m.cards) ? m.cards.slice(0, 20).map(Number) : [] } : { type: m.t };
    this.apply(r, i, d, null);
  }

  apply(r, i, d, persona) {
    if (r.phase !== 'turn' || r.game.turn !== i) return;
    const g = r.game;
    const next = d.type === 'play' ? playCards(g, d.cards) : d.type === 'draw' ? drawCard(g) : change(g); // throws on an illegal move
    clearTimeout(r.timer);
    r.game = next;
    const ev = d.type === 'play'
      ? { type: 'play', player: i, card: d.cards[d.cards.length - 1], cards: d.cards, reverse: next.lastPlay.reverse, chain: next.lastPlay.chain, points: next.lastPlay.points }
      : { type: d.type, player: i, auto: !!d.auto };
    this.broadcast(r, ev);
    // bots talk sometimes
    if (persona) {
      const kind = d.type === 'play' ? (d.reverse ? 'reverse' : d.cards.length > 1 ? 'combo' : null) : d.spoil ? 'spoil' : d.type === 'draw' ? 'draw' : null;
      if (kind && Math.random() < (d.spoil ? 0.9 : d.type === 'play' ? 0.45 : 0.3)) setTimeout(() => this.botChat(r, i, pickLine(persona, kind)), ms(700));
      if (next.winner === i) setTimeout(() => this.botChat(r, i, pickLine(persona, 'win')), ms(900));
    }
  }

  botChat(r, i, text) {
    if (!text || !this.rooms.has(r.code) || !r.game) return;
    this.chatOut(r, i, r.seats[i].name, text);
  }

  showResult(r) {
    r.phase = 'result';
    r.ready = new Set(r.seats.filter((s) => s.id && !s.bot && this.clients.get(s.id)?.online).map((s) => s.id));
    r.timer = setTimeout(() => { r.ready.clear(); this.checkReady(r); }, ms(RESULT_WAIT));
    for (const id of this.members(r)) this.send(id, { t: 'result', seq: r.seq, left: ms(RESULT_WAIT), over: isMatchOver(r.game) });
    this.checkReady(r);
  }

  checkReady(r) {
    if (r.phase !== 'result') return;
    const waiting = r.ready.size;
    for (const id of this.members(r)) this.send(id, { t: 'ready', waiting });
    if (waiting) return;
    clearTimeout(r.timer);
    if (isMatchOver(r.game)) return this.backToLobby(r);
    r.game = nextRound(r.game);
    this.broadcast(r, { type: 'deal' });
  }

  backToLobby(r) {
    r.state = 'lobby'; r.game = null; r.phase = null; r.seq++;
    r.seats = r.seats.filter((s) => !s.bot && s.id && this.clients.get(s.id)?.online);
    for (const id of r.watchers) { const c = this.clients.get(id); if (!c?.online) r.watchers.delete(id); }
    if (!this.members(r).size) return this.dropRoom(r);
    this.fixHost(r);
    this.sendRoom(r);
    this.listChanged();
  }

  chat(r, c, text) {
    const t = String(text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120);
    if (!t) return;
    const now = Date.now();
    if (now - c.lastChat < CHAT_GAP) return;
    c.lastChat = now;
    this.chatOut(r, this.seatOf(r, c.id), c.name, t);
  }

  chatOut(r, seat, name, text) {
    const n = r.seats.length;
    for (const id of this.members(r)) {
      const v = this.seatOf(r, id) ?? 0;
      this.send(id, { t: 'chat', seat: seat === null || !r.game ? null : (seat - v + n) % n, name, text, me: id === r.seats[seat]?.id });
    }
  }

  // ---- what clients are shown about a room ----
  roomInfo(r, id) {
    return {
      code: r.code, name: r.name, size: r.size, rounds: r.rounds, public: r.public, state: r.state,
      host: r.host === id, you: this.seatOf(r, id),
      seats: r.seats.map((s) => ({ name: s.name, bot: s.bot, persona: s.persona || null, look: s.look ?? null, online: s.bot || (!!s.id && !!this.clients.get(s.id)?.online), host: !!s.id && s.id === r.host, left: !!s.left })),
      watchers: r.watchers.size,
    };
  }

  sendRoom(r) {
    for (const id of this.members(r)) if (this.clients.get(id)?.online) this.send(id, { t: 'room', room: this.roomInfo(r, id) });
  }

  publicRooms() {
    return [...this.rooms.values()].filter((r) => r.public).map((r) => ({
      code: r.code, name: r.name, size: r.size, rounds: r.rounds, state: r.state,
      players: r.seats.filter((s) => !s.bot).length, watchers: r.watchers.size,
      round: r.game ? r.game.match.round : null,
    }));
  }

  sendList(id) { this.send(id, { t: 'rooms', rooms: this.publicRooms() }); }

  // everyone on the room list screen gets the new list (a little later, many changes at once become one message)
  listChanged() {
    if (this.listTimer) return;
    this.listTimer = setTimeout(() => {
      this.listTimer = null;
      const rooms = this.publicRooms();
      for (const c of this.clients.values()) if (c.online && !c.room) this.send(c.id, { t: 'rooms', rooms });
    }, ms(300));
  }
}
