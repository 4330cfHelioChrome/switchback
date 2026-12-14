import { useEffect, useRef, useState } from 'react';
import { createGame, isPlayable, canDraw, playCard, change, drawCard, MIN_PLAYERS, MAX_PLAYERS } from './game/rules.js';
import { botMove } from './game/bot.js';
import { Scene3D } from './three/Scene3D.js';

const HUMAN = 0;
const BOT_DELAY_MS = 1200;
const BUSY_MS = 800;

const AVATARS = [
  null,
  { name: 'Mina', skin: 0xf1c9a5, hair: 0x2b1b14, style: 'long', shirt: 0xc0392b },
  { name: 'Jun', skin: 0xd9a47a, hair: 0x161616, style: 'short', shirt: 0x2e86c1 },
  { name: 'Rex', skin: 0x8d5a3b, hair: 0x0e0e0e, style: 'cap', shirt: 0x27ae60 },
  { name: 'Ava', skin: 0xf6d9c0, hair: 0xc9822b, style: 'long', shirt: 0x8e44ad },
  { name: 'Kai', skin: 0xb87b53, hair: 0x3a2a1a, style: 'short', shirt: 0xe67e22 },
];
const name = (i) => (i === HUMAN ? 'You' : AVATARS[i].name);

export default function App() {
  const [game, setGame] = useState(null);
  const [log, setLog] = useState([]);
  const [count, setCount] = useState(4);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const sceneRef = useRef(null);
  const clickRef = useRef(() => {});
  const busyTimer = useRef(null);
  const toastTimer = useRef(null);
  const inGame = game !== null;

  const note = (text) => setLog((l) => [text, ...l].slice(0, 5));
  const say = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  };

  // Create / destroy the 3D scene when a game starts or ends.
  const startedGame = useRef(null);
  useEffect(() => {
    if (!inGame) return;
    const scene = new Scene3D(canvasRef.current, overlayRef.current, {
      avatars: AVATARS,
      onCardClick: (n) => clickRef.current(n),
    });
    scene.reset(startedGame.current);
    sceneRef.current = scene;
    return () => { scene.dispose(); sceneRef.current = null; };
  }, [inGame]);

  function start() {
    const g = createGame(count);
    startedGame.current = g;
    setLog([]);
    setGame(g);
  }

  function commit(next, event, text) {
    setGame(next);
    sceneRef.current?.sync(next, event);
    note(text);
    setBusy(true);
    clearTimeout(busyTimer.current);
    busyTimer.current = setTimeout(() => setBusy(false), BUSY_MS);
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
    }, BOT_DELAY_MS);
    return () => clearTimeout(t);
  }, [game]);

  // Clicking a card in 3D. Unplayable cards stay visible; they just explain why not.
  clickRef.current = (n) => {
    if (!game || game.winner !== null || busy) return;
    if (game.turn !== HUMAN) return say("It's not your turn.");
    if (!isPlayable(game, n)) {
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
        <button className="primary big-btn" onClick={start}>Play</button>
      </main>
    );
  }

  const myTurn = game.turn === HUMAN && game.winner === null;
  return (
    <main className="game">
      <div className="viewport">
        <canvas ref={canvasRef} />
        <div className="overlay" ref={overlayRef} />
      </div>

      <div className="hud top">
        {game.winner !== null ? (
          <span className="win">{name(game.winner)} won! <button className="primary" onClick={() => setGame(null)}>New game</button></span>
        ) : (
          <>
            <b>{myTurn ? 'Your turn' : `${name(game.turn)} is thinking...`}</b>
            <span className="dir">{game.direction === 'ascending' ? '▲ ASCENDING · play higher than' : '▼ DESCENDING · play lower than'} <strong>{game.center}</strong></span>
          </>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}

      <div className="hud actions">
        <button disabled={!myTurn || busy} onClick={onChange}>⇅ Change</button>
        <button disabled={!myTurn || busy} onClick={onDraw}>＋ Draw 1</button>
      </div>

      <ul className="log">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </main>
  );
}
