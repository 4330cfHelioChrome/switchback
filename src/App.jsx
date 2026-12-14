import { useEffect, useState } from 'react';
import { createGame, isPlayable, canDraw, playCard, change, drawCard, MIN_PLAYERS, MAX_PLAYERS } from './game/rules.js';
import { botMove } from './game/bot.js';

const HUMAN = 0;
const BOT_DELAY_MS = 900;

export default function App() {
  const [game, setGame] = useState(null);
  const [log, setLog] = useState([]);
  const [count, setCount] = useState(4);

  const name = (i) => (i === HUMAN ? 'You' : `Bot ${i}`);
  const note = (text) => setLog((l) => [text, ...l].slice(0, 8));

  function start() {
    setGame(createGame(count));
    setLog([]);
  }

  // Bots move automatically after a short delay.
  useEffect(() => {
    if (!game || game.winner !== null || game.turn === HUMAN) return;
    const t = setTimeout(() => {
      const { state, action } = botMove(game);
      const who = name(game.turn);
      note(
        action.type === 'play' ? `${who} played ${action.card}`
        : action.type === 'draw' ? `${who} drew a card`
        : `${who} changed direction`
      );
      setGame(state);
    }, BOT_DELAY_MS);
    return () => clearTimeout(t);
  }, [game]);

  if (!game) {
    return (
      <main className="screen">
        <h1>SwitchBack</h1>
        <p>You vs bots. Empty your hand first.</p>
        <label>
          Players ({MIN_PLAYERS}-{MAX_PLAYERS}):{' '}
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <button className="primary" onClick={start}>Start</button>
      </main>
    );
  }

  const myTurn = game.turn === HUMAN && game.winner === null;
  const act = (fn, text) => { setGame(fn(game)); note(text); };

  return (
    <main className="screen">
      <h1>SwitchBack</h1>

      <section className="opponents">
        {game.hands.map((h, i) => i !== HUMAN && (
          <div key={i} className={`opp ${game.turn === i && game.winner === null ? 'active' : ''}`}>
            {name(i)}<br /><strong>{h.length}</strong> cards
          </div>
        ))}
      </section>

      <section className="table">
        <div className="center-card">{game.center}</div>
        <div className="dir">{game.direction === 'ascending' ? '▲ Ascending (play higher)' : '▼ Descending (play lower)'}</div>
        <div className="deck">Deck: {game.deck.length}</div>
      </section>

      {game.winner !== null ? (
        <div className="banner">
          {name(game.winner)} won! <button className="primary" onClick={() => setGame(null)}>New game</button>
        </div>
      ) : (
        <div className="banner">{myTurn ? 'Your turn' : `${name(game.turn)}'s turn...`}</div>
      )}

      <section className="actions">
        <button disabled={!myTurn} onClick={() => act(change, 'You changed direction')}>Change</button>
        <button disabled={!myTurn || !canDraw(game)} onClick={() => act(drawCard, 'You drew a card')}>
          Draw 1{game.lastWasDraw[HUMAN] ? ' (not twice in a row)' : ''}
        </button>
      </section>

      <section className="hand">
        {game.hands[HUMAN].map((c) => (
          <button key={c} className="card" disabled={!myTurn || !isPlayable(game, c)}
            onClick={() => act((g) => playCard(g, c), `You played ${c}`)}>
            {c}
          </button>
        ))}
      </section>

      <ul className="log">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </main>
  );
}
