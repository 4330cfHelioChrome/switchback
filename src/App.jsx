import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createGame, isPlayable, canDraw, playCard, change, drawCard, MIN_PLAYERS, MAX_PLAYERS } from './game/rules.js';
import { botMove } from './game/bot.js';
import { cardMeta, cardInnerHTML } from './game/cardStyle.js';

const HUMAN = 0;
const BOT_DELAY_MS = 1100;
const FLY_MS = 650;
const BASE_W = 64; // hand card size in px (must match --cw in style.css)
const BASE_H = 92;
const CENTER_W = 108; // center card width (must match .big in style.css)

const AVATARS = [
  null,
  { name: 'Mina', skin: '#f1c9a5', hair: '#2b1b14', style: 'long', shirt: '#c0392b' },
  { name: 'Jun', skin: '#d9a47a', hair: '#161616', style: 'short', shirt: '#2e86c1' },
  { name: 'Rex', skin: '#8d5a3b', hair: '#0e0e0e', style: 'cap', shirt: '#27ae60' },
  { name: 'Ava', skin: '#f6d9c0', hair: '#c9822b', style: 'long', shirt: '#8e44ad' },
  { name: 'Kai', skin: '#b87b53', hair: '#3a2a1a', style: 'short', shirt: '#e67e22' },
];
// Seats are spread along the far half of the table, facing the middle.
function seatPos(j, m) {
  const a = (Math.PI * (j + 1)) / (m + 1);
  return { x: 50 - 46 * Math.cos(a), top: 22 + 150 * (1 - Math.sin(a)) };
}

function Person({ a, active, mood, bubble }) {
  return (
    <div className={`person ${active ? 'active' : ''}`} data-hair={a.style} data-mood={mood}
      style={{ '--skin': a.skin, '--hair': a.hair, '--shirt': a.shirt }}>
      {bubble && <div className="bubble" key={bubble.id}>{bubble.text}</div>}
      <div className="p-arm l" /><div className="p-arm r" />
      <div className="p-torso" />
      <div className="p-head">
        <div className="p-hair" />
        <i className="eye l" /><i className="eye r" /><i className="mouth" />
      </div>
    </div>
  );
}

const rnd = (a, b) => a + Math.random() * (b - a);
const ctr = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

// ---- Card visuals (front + back faces, flipped with CSS 3D) ----
function Card({ n, back, className = '', style }) {
  const m = cardMeta(n || 1);
  return (
    <div className={`card3d ${back ? 'flipped' : ''} ${className}`} data-tier={back && !n ? "x" : m.tier} data-side={m.side}
      style={{ '--h': m.hue, ...style }}>
      <div className="face front">
        <span className="tl">{n}</span>
        <span className="glyph">{m.glyph}</span>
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
  const m = cardMeta(n || 1);
  el.dataset.tier = m.tier;
  el.dataset.side = m.side;
  el.style.setProperty('--h', m.hue);
  el.style.left = `${from.x - BASE_W / 2}px`;
  el.style.top = `${from.y - BASE_H / 2}px`;
  el.innerHTML = cardInnerHTML(n || 1);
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
  const [bubble, setBubble] = useState(null);
  const evId = useRef(0);
  const busyTimer = useRef(null);

  const name = (i) => (i === HUMAN ? 'You' : AVATARS[i].name);
  const note = (text) => setLog((l) => [text, ...l].slice(0, 6));

  function start() {
    setGame(createGame(count));
    setPile([]);
    setLog([]);
    setEv(null);
    setBubble(null);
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
    setBubble({
      id: evId.current + 1, player: event.player,
      text: event.type === 'play' ? `${event.card}!` : event.type === 'draw' ? '+1' : '⇅',
    });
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

      <section className="stage">
        <div className="people">
          {game.hands.map((h, i) => {
            if (i === HUMAN) return null;
            const pos = seatPos(i - 1, game.hands.length - 1);
            const fewest = Math.min(...game.hands.map((x) => x.length));
            const mood = game.winner === i ? 'happy' : game.winner !== null ? 'sad'
              : game.turn === i ? 'think' : h.length === fewest ? 'smug' : 'calm';
            return (
              <div key={i} className="person-slot" style={{ left: `${pos.x}%`, top: pos.top, '--face': `${(50 - pos.x) * 0.5}deg` }}>
                <Person a={AVATARS[i]} active={game.turn === i && game.winner === null} mood={mood}
                  bubble={bubble && bubble.player === i && ev ? bubble : null} />
              </div>
            );
          })}
        </div>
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
        <div className="seat-cards">
          {game.hands.map((h, i) => {
            if (i === HUMAN) return null;
            const pos = seatPos(i - 1, game.hands.length - 1);
            const shown = Math.min(h.length, 9);
            return (
              <div key={i} data-seat={i} className={`seat ${game.turn === i && game.winner === null ? 'active' : ''}`}
                style={{ left: `${pos.x + (50 - pos.x) * 0.1}%`, top: pos.top + 92 }}>
                <div className="mini-fan">
                  {Array.from({ length: shown }, (_, k) => (
                    <Card key={k} back className="mini" style={{ '--o': k - (shown - 1) / 2 }} />
                  ))}
                </div>
                <div className="seat-name">{name(i)} <b>{h.length}</b></div>
              </div>
            );
          })}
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
