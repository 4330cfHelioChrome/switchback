import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createGame, isPlayable, canDraw, playCard, change, drawCard, MIN_PLAYERS, MAX_PLAYERS } from './game/rules.js';
import { botMove } from './game/bot.js';

const HUMAN = 0;
const BOT_DELAY_MS = 1100;
const FLY_MS = 650;
const BASE_W = 64; // hand card size in px (must match --cw in style.css)
const BASE_H = 92;
const CENTER_W = 108; // center card width (must match .big in style.css)

const rnd = (a, b) => a + Math.random() * (b - a);
const ctr = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

// ---- Card visuals (front + back faces, flipped with CSS 3D) ----
const hueOf = (n) => Math.round((n / 104) * 300);

function Card({ n, back, className = '', style }) {
  return (
    <div className={`card3d ${back ? 'flipped' : ''} ${className}`} style={{ '--h': hueOf(n || 1), ...style }}>
      <div className="face front">
        <span className="tl">{n}</span>
        <span className="mid">{n}</span>
        <span className="br">{n}</span>
      </div>
      <div className="face back"><div className="emblem">SB</div></div>
    </div>
  );
}

// ---- Flying card: created imperatively, animated with the Web Animations API ----
function flyCard({ n, from, to, startBack, endBack, endScale }) {
  const layer = document.getElementById('fly-layer');
  if (!layer || !from || !to) return;
  const el = document.createElement('div');
  el.className = 'card3d fly';
  el.style.setProperty('--h', hueOf(n || 1));
  el.style.left = `${from.x - BASE_W / 2}px`;
  el.style.top = `${from.y - BASE_H / 2}px`;
  el.innerHTML =
    `<div class="face front"><span class="tl">${n}</span><span class="mid">${n}</span><span class="br">${n}</span></div>` +
    `<div class="face back"><div class="emblem">SB</div></div>`;
  layer.appendChild(el);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const r0 = startBack ? 180 : 0;
  const r1 = endBack ? 180 : 0;
  const a = el.animate(
    [
      { transform: `translate(0,0) scale(1) rotateY(${r0}deg) rotateZ(0deg)` },
      {
        transform: `translate(${dx / 2}px,${dy / 2 - 90}px) scale(${(1 + endScale) / 2 + 0.25}) rotateY(${(r0 + r1) / 2}deg) rotateZ(${dx > 0 ? 10 : -10}deg)`,
        offset: 0.5,
      },
      { transform: `translate(${dx}px,${dy}px) scale(${endScale}) rotateY(${r1}deg) rotateZ(0deg)` },
    ],
    { duration: FLY_MS, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'forwards' }
  );
  a.onfinish = () => el.remove();
}

export default function App() {
  const [game, setGame] = useState(null);
  const [pile, setPile] = useState([]); // earlier center cards, drawn under the top card
  const [log, setLog] = useState([]);
  const [count, setCount] = useState(4);
  const [ev, setEv] = useState(null); // last animated event
  const [busy, setBusy] = useState(false);
  const [newCard, setNewCard] = useState(null);
  const evId = useRef(0);
  const busyTimer = useRef(null);

  const name = (i) => (i === HUMAN ? 'You' : `Bot ${i}`);
  const note = (text) => setLog((l) => [text, ...l].slice(0, 6));

  function start() {
    setGame(createGame(count));
    setPile([]);
    setLog([]);
    setEv(null);
  }

  // Apply a new state and describe the move so it can be animated.
  function commit(next, event, text) {
    if (next.center !== game.center) {
      setPile((p) => [...p, { n: game.center, rot: rnd(-28, 28), dx: rnd(-16, 16), dy: rnd(-12, 12) }].slice(-6));
    }
    if (event.type === 'draw' && event.player === HUMAN) {
      const fresh = next.hands[HUMAN].find((c) => !game.hands[HUMAN].includes(c));
      setNewCard(fresh);
    } else {
      setNewCard(null);
    }
    setGame(next);
    setEv({ id: ++evId.current, ...event });
    note(text);
    setBusy(true);
    clearTimeout(busyTimer.current);
    busyTimer.current = setTimeout(() => setBusy(false), FLY_MS + 80);
  }

  // Bots move automatically after a short delay.
  useEffect(() => {
    if (!game || game.winner !== null || game.turn === HUMAN) return;
    const t = setTimeout(() => {
      const { state, action } = botMove(game);
      const who = name(game.turn);
      const from = ctr(document.querySelector(`[data-seat="${game.turn}"]`));
      commit(
        state,
        { type: action.type, player: game.turn, card: action.card, from },
        action.type === 'play' ? `${who} played ${action.card}`
          : action.type === 'draw' ? `${who} drew a card` : `${who} changed direction`
      );
    }, BOT_DELAY_MS);
    return () => clearTimeout(t);
  }, [game]);

  // Run the animation for the latest event, after the DOM has updated.
  useLayoutEffect(() => {
    if (!ev) return;
    const q = (s) => document.querySelector(s);
    if (ev.type === 'play') {
      flyCard({
        n: ev.card, from: ev.from, to: ctr(q('.center-slot')),
        startBack: ev.player !== HUMAN, endBack: false, endScale: CENTER_W / BASE_W,
      });
    } else if (ev.type === 'draw') {
      const target = ev.player === HUMAN
        ? (q('.hcard.fresh') || q('.hand'))
        : q(`[data-seat="${ev.player}"]`);
      flyCard({
        n: ev.card || 0, from: ctr(q('.deck')), to: ctr(target),
        startBack: true, endBack: ev.player !== HUMAN, endScale: ev.player === HUMAN ? 1 : 0.5,
      });
    }
  }, [ev]);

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

  const myTurn = game.turn === HUMAN && game.winner === null && !busy;
  const hand = game.hands[HUMAN];
  const n = hand.length;
  const spacing = Math.min(56, 760 / Math.max(n, 1));
  const rot = Math.min(3.2, 36 / Math.max(n, 1));

  return (
    <main className="game">
      <div id="fly-layer" />

      <header className="opponents">
        {game.hands.map((h, i) => i !== HUMAN && (
          <div key={i} data-seat={i} className={`seat ${game.turn === i && game.winner === null ? 'active' : ''}`}>
            <div className="mini-fan">
              {Array.from({ length: Math.min(h.length, 9) }, (_, k, arr) => (
                <Card key={k} back className="mini"
                  style={{ '--o': k - (Math.min(h.length, 9) - 1) / 2 }} />
              ))}
            </div>
            <div className="seat-name">{name(i)} <b>{h.length}</b></div>
          </div>
        ))}
      </header>

      <section className="stage">
        <div className={`felt ${ev?.type === 'change' ? 'flash' : ''}`} key={ev?.type === 'change' ? ev.id : 'f'}>
          <div className="deck" title="Deck">
            {Array.from({ length: Math.min(5, Math.ceil(game.deck.length / 10)) }, (_, k) => (
              <Card key={k} back className="deck-card" style={{ '--k': k }} />
            ))}
            <span className="deck-count">{game.deck.length}</span>
          </div>

          <div className="center-slot">
            {pile.map((p, i) => (
              <Card key={i} n={p.n} className="under big"
                style={{ transform: `translate(${p.dx}px,${p.dy}px) rotate(${p.rot}deg)` }} />
            ))}
            <Card key={`${game.center}-${ev?.id || 0}`} n={game.center} className={`big top ${ev?.type === 'play' ? 'land' : 'appear'}`} />
          </div>

          <div className={`dirring ${game.direction}`} key={game.direction}>
            {game.direction === 'ascending' ? '▲ ASCENDING · play higher' : '▼ DESCENDING · play lower'}
          </div>
        </div>
      </section>

      <div className="banner">
        {game.winner !== null ? (
          <span className="win">{name(game.winner)} won! <button className="primary" onClick={() => setGame(null)}>New game</button></span>
        ) : game.turn === HUMAN ? 'Your turn' : `${name(game.turn)} is thinking...`}
      </div>

      <section className="actions">
        <button disabled={!myTurn}
          onClick={() => commit(change(game), { type: 'change', player: HUMAN }, 'You changed direction')}>
          ⇅ Change
        </button>
        <button disabled={!myTurn || !canDraw(game)}
          onClick={() => commit(drawCard(game), { type: 'draw', player: HUMAN }, 'You drew a card')}>
          ＋ Draw 1{game.lastWasDraw[HUMAN] ? ' (not twice in a row)' : ''}
        </button>
      </section>

      <section className={`hand ${myTurn ? 'mine' : ''}`}>
        {hand.map((c, i) => {
          const ok = myTurn && isPlayable(game, c);
          return (
            <button key={c} data-card={c} disabled={!ok}
              className={`hcard ${ok ? 'ok' : ''} ${c === newCard ? 'fresh' : ''}`}
              style={{ '--o': i - (n - 1) / 2, '--sp': `${spacing}px`, '--rot': `${rot}deg`, zIndex: i }}
              onClick={(e) => commit(playCard(game, c),
                { type: 'play', player: HUMAN, card: c, from: ctr(e.currentTarget) }, `You played ${c}`)}>
              <Card n={c} />
            </button>
          );
        })}
      </section>

      <ul className="log">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </main>
  );
}
