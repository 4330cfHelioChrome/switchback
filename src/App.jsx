import { sfx } from './audio.js';
import { useEffect, useRef, useState } from 'react';
import { createGame, isPlayable, canDraw, playCard, change, drawCard, MIN_PLAYERS, MAX_PLAYERS, TURN_SECONDS } from './game/rules.js';
import { botMove } from './game/bot.js';
import { cardMeta, isShowcase, isMini } from './game/cardStyle.js';

const HUMAN = 0;
const BOT_DELAY_MS = 1200;
const BUSY_MS = 800;

const AVATARS = [
  null,
  { name: 'Mina', skin: 0xf1c9a5, hair: 0x2b1b14, style: 'long', shirt: 0xc0392b, outfit: 'jacket' },
  { name: 'Jun', skin: 0xd9a47a, hair: 0x161616, style: 'short', shirt: 0x2e86c1, outfit: 'shirt', acc: 'glasses' },
  { name: 'Rex', skin: 0x8d5a3b, hair: 0x0e0e0e, style: 'cap', shirt: 0x27ae60, outfit: 'hoodie' },
  { name: 'Ava', skin: 0xf6d9c0, hair: 0xc9822b, style: 'long', shirt: 0x8e44ad, outfit: 'shirt', acc: 'glasses' },
  { name: 'Kai', skin: 0xb87b53, hair: 0x3a2a1a, style: 'short', shirt: 0xe67e22, outfit: 'hoodie', acc: 'headphones' },
];
const REPLIES = {
  1: ['Hi!', 'Nice move.', 'Not for long.', 'Hmm, tricky.', 'gl hf'],
  2: ['Ha, good one.', 'I am watching you.', 'Keep talking.', 'Easy.', 'Bold.'],
  3: ['Yo!', 'Let us go.', 'Do not blink.', 'You wish.', 'Same to you.'],
  4: ['Thanks!', 'Oh no.', 'I have a plan.', 'Haha.', 'We will see.'],
  5: ['Focus.', 'Lol.', 'Careful with that.', 'Interesting.', 'Fair enough.'],
};
const name = (i) => (i === HUMAN ? 'You' : AVATARS[i].name);

export default function App() {
  const [game, setGame] = useState(null);
  const [log, setLog] = useState([]);
  const [count, setCount] = useState(4);
  const [safe, setSafe] = useState(() => localStorage.getItem('sb-safe') === '1' || location.search.includes('safe'));
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);
  const chatEnd = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const sceneRef = useRef(null);
  const clickRef = useRef(() => {});
  const busyTimer = useRef(null);
  const toastTimer = useRef(null);
  const extraDelay = useRef(0);
  const inGame = game !== null;
  const [loading, setLoading] = useState(true);
  const gameRef = useRef(null);
  gameRef.current = game;
  const busyRef = useRef(false);
  busyRef.current = busy;

  const note = (text) => setLog((l) => [text, ...l].slice(0, 5));
  const say = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  };

  // Create / destroy the 3D scene when a game starts or ends.
  const startedGame = useRef(null);
  useEffect(() => {
    if (!inGame) { setLoading(true); return; }
    let scene = null, dead = false;
    import('./three/Scene3D.js').then(({ Scene3D }) => {
      if (dead) return;
      scene = new Scene3D(canvasRef.current, overlayRef.current, {
        avatars: AVATARS,
        onCardClick: (n) => clickRef.current(n),
        onReady: () => setLoading(false),
        safe,
      });
      scene.reset(startedGame.current);
      sceneRef.current = scene;
      if (location.search.includes('debug')) window.__scene = scene;
    });
    return () => { dead = true; scene?.dispose(); sceneRef.current = null; };
  }, [inGame]);

  function start() {
    sfx.unlock();
    const g = createGame(count);
    startedGame.current = g;
    setLog([]);
    setChat([]);
    setGame(g);
  }

  function addChat(from, text) {
    setChat((c) => [...c, { from, text }].slice(-60));
    if (from !== HUMAN) sceneRef.current?.bubble(from, text.length > 18 ? `${text.slice(0, 17)}…` : text);
  }

  function sendChat(e) {
    e.preventDefault();
    const text = chatText.trim().slice(0, 120);
    if (!text) return;
    setChatText('');
    addChat(HUMAN, text);
    // Bots answer sometimes (real player-to-player chat arrives with online play).
    if (game && Math.random() < 0.7) {
      const bot = 1 + Math.floor(Math.random() * (game.hands.length - 1));
      const lines = REPLIES[bot];
      setTimeout(() => addChat(bot, lines[Math.floor(Math.random() * lines.length)]), 900 + Math.random() * 1200);
    }
  }

  const [muted, setMuted] = useState(sfx.muted);
  useEffect(() => { if (game && game.winner === null && game.turn === HUMAN) sfx.play('turn'); }, [game?.turn, game?.winner]);
  useEffect(() => { if (game && game.winner !== null) sfx.play(game.winner === HUMAN ? 'win' : 'lose'); }, [game?.winner]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'end' }); }, [chat, chatOpen]);

  // Bots congratulate when the game ends.
  useEffect(() => {
    if (game && game.winner !== null) {
      const bot = game.winner !== HUMAN ? game.winner : 1;
      setTimeout(() => addChat(bot, game.winner === HUMAN ? 'gg, well played!' : 'gg!'), 800);
    }
  }, [game?.winner]);

  // 20-second turn timer: no move in time means automatic Change.
  useEffect(() => {
    if (!game || game.winner !== null || game.turn !== HUMAN) { setTimeLeft(null); return; }
    if (busyRef.current || loading) { setTimeLeft(TURN_SECONDS); return; } // the clock starts when animations are over
    const end = Date.now() + TURN_SECONDS * 1000;
    setTimeLeft(TURN_SECONDS);
    const id = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(id);
        if (gameRef.current !== game) return; // a move already happened: never auto-change on a stale turn
        say("Time's up: automatic Change.");
        commit(change(game), { type: 'change', player: HUMAN }, 'You ran out of time: auto Change');
      } else setTimeLeft(left);
    }, 250);
    return () => clearInterval(id);
  }, [game, busy, loading]);

  function commit(next, event, text) {
    setGame(next);
    sceneRef.current?.sync(next, event);
    note(text);
    // rare cards play a longer animation, so everyone waits a little longer
    const tier = event.type === 'play' ? cardMeta(event.card).tier : 0;
    const extra = event.type === 'play' && isShowcase(event.card) ? (isMini(event.card) ? 4300 : 6800) : tier === 4 ? 600 : 0;
    extraDelay.current = extra;
    setBusy(true);
    clearTimeout(busyTimer.current);
    busyTimer.current = setTimeout(() => setBusy(false), BUSY_MS + extra);
  }

  // Bots move automatically after a short delay.
  useEffect(() => {
    if (!game || game.winner !== null || game.turn === HUMAN) return;
    const t = setTimeout(() => {
      const { state, action } = botMove(game);
      const who = name(game.turn);
      commit(
        state,
        { type: action.type, player: game.turn, card: action.card },
        action.type === 'play' ? `${who} played ${action.card}`
          : action.type === 'draw' ? `${who} drew a card` : `${who} changed direction`
      );
    }, BOT_DELAY_MS + extraDelay.current);
    return () => clearTimeout(t);
  }, [game]);

  // Clicking a card in 3D. Unplayable cards stay visible; they just explain why not.
  clickRef.current = (n) => {
    if (!game || game.winner !== null || busy) return;
    if (game.turn !== HUMAN) return say("It's not your turn.");
    if (!isPlayable(game, n)) {
      sfx.play('bad');
      return say(`Can't play ${n}: it must be ${game.direction === 'ascending' ? 'higher' : 'lower'} than ${game.center}.`);
    }
    commit(playCard(game, n), { type: 'play', player: HUMAN, card: n }, `You played ${n}`);
  };

  const onChange = () => {
    if (game.turn !== HUMAN || game.winner !== null || busy) return;
    commit(change(game), { type: 'change', player: HUMAN }, 'You changed direction');
  };
  const onDraw = () => {
    if (game.turn !== HUMAN || game.winner !== null || busy) return;
    if (game.deck.length === 0) return say('The deck is empty.');
    if (!canDraw(game)) return say("You can't draw twice in a row.");
    commit(drawCard(game), { type: 'draw', player: HUMAN }, 'You drew a card');
  };

  if (!game) {
    return (
      <main className="menu">
        <h1 className="logo">SWITCH<span>BACK</span></h1>
        <p>Empty your hand first.</p>
        <label>
          Players ({MIN_PLAYERS}-{MAX_PLAYERS}){' '}
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i).map((n) => (
              <option key={n} value={n}>{n} (you + {n - 1} bots)</option>
            ))}
          </select>
        </label>
        <label className="safe">
          <input type="checkbox" checked={safe} onChange={(e) => { setSafe(e.target.checked); localStorage.setItem('sb-safe', e.target.checked ? '1' : '0'); }} />{' '}
          Compatibility graphics (use if the table or people are invisible)
        </label>
        <button className="primary big-btn" onClick={start}>Play</button>
      </main>
    );
  }

  const myTurn = game.turn === HUMAN && game.winner === null;
  return (
    <main className="game">
      <div className="viewport">
        <canvas ref={canvasRef} />
        {loading && <div className="loading"><div className="spinner" />Setting the table...</div>}
        <div className="overlay" ref={overlayRef} />
        <button className="sound-btn" title="Sound" aria-label={muted ? "Unmute" : "Mute"} onClick={() => { sfx.unlock(); sfx.setMuted(!muted); setMuted(!muted); }}>{muted ? '🔇' : '🔊'}</button>
      </div>

      <div className="hud top">
        {game.winner !== null ? (
          <span className="win">{name(game.winner)} won! <button className="primary" onClick={() => setGame(null)}>New game</button></span>
        ) : (
          <>
            <b>{myTurn ? 'Your turn' : `${name(game.turn)} is thinking...`}</b>
            {myTurn && timeLeft !== null && <span className={`timer ${timeLeft <= 5 ? 'low' : ''}`}>⏱ {timeLeft}s</span>}
            <span className="dir">{game.direction === 'ascending' ? '▲ ASCENDING · play higher than' : '▼ DESCENDING · play lower than'} <strong>{game.center}</strong></span>
          </>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}

      <div className="hud actions">
        <button disabled={!myTurn || busy} onClick={onChange} aria-label="Change direction and skip turn">⇅ Change</button>
        <button disabled={!myTurn || busy} onClick={onDraw} aria-label="Draw one card and skip turn">＋ Draw 1</button>
      </div>

      <div className={`chat ${chatOpen ? '' : 'closed'}`}>
        <button className="chat-toggle" onClick={() => setChatOpen((o) => !o)}>{chatOpen ? 'Chat ▾' : 'Chat ▸'}</button>
        {chatOpen && (
          <>
            <div className="chat-list">
              {chat.length === 0 && <div className="chat-empty">Say something to the table.</div>}
              {chat.map((m, i) => (
                <div key={i} className="chat-msg"><b className={m.from === HUMAN ? 'me' : ''}>{name(m.from)}:</b> {m.text}</div>
              ))}
              <div ref={chatEnd} />
            </div>
            <form onSubmit={sendChat}>
              <input value={chatText} maxLength={120} placeholder="Type a message..." onChange={(e) => setChatText(e.target.value)} />
            </form>
          </>
        )}
      </div>

      <ul className="log">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </main>
  );
}
