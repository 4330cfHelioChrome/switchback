import { sfx } from './audio.js';
import { useEffect, useRef, useState } from 'react';
import {
  createGame, isPlayable, isReverse, canDraw, playCards, change, drawCard, nextRound, isMatchOver, matchLeader,
  chainMult, playPoints, MIN_PLAYERS, MAX_PLAYERS, TURN_SECONDS,
} from './game/rules.js';
import { botDecide, applyDecision, PERSONAS } from './game/bot.js';
import { cardMeta, isShowcase, isMini } from './game/cardStyle.js';

const HUMAN = 0;
const BUSY_MS = 800;
const COMBO_STEP_MS = 420; // between the cards of a combo
const ROUND_OPTIONS = [1, 3, 5];
const showMs = (c) => (isMini(c) ? 4300 : 6800); // how long a card's cinematic holds the table

const AVATARS = [
  null,
  { name: 'Mina', persona: 'steady', skin: 0xf1c9a5, hair: 0x2b1b14, style: 'long', shirt: 0xc0392b, outfit: 'jacket' },
  { name: 'Jun', persona: 'cautious', skin: 0xd9a47a, hair: 0x161616, style: 'short', shirt: 0x2e86c1, outfit: 'shirt', acc: 'glasses' },
  { name: 'Rex', persona: 'aggro', skin: 0x8d5a3b, hair: 0x0e0e0e, style: 'cap', shirt: 0x27ae60, outfit: 'hoodie' },
  { name: 'Ava', persona: 'trickster', skin: 0xf6d9c0, hair: 0xc9822b, style: 'long', shirt: 0x8e44ad, outfit: 'shirt', acc: 'glasses' },
  { name: 'Kai', persona: 'chill', skin: 0xb87b53, hair: 0x3a2a1a, style: 'short', shirt: 0xe67e22, outfit: 'hoodie', acc: 'headphones' },
];
const REPLIES = {
  1: ['Hi!', 'Nice move.', 'Not for long.', 'Hmm, tricky.', 'gl hf'],
  2: ['Ha, good one.', 'I am watching you.', 'Keep talking.', 'Easy.', 'Bold.'],
  3: ['Yo!', 'Let us go.', 'Do not blink.', 'You wish.', 'Same to you.'],
  4: ['Thanks!', 'Oh no.', 'I have a plan.', 'Haha.', 'We will see.'],
  5: ['Focus.', 'Lol.', 'Careful with that.', 'Interesting.', 'Fair enough.'],
};
// What each personality says about its own moves.
const LINES = {
  steady: { combo: ['Nice and tidy.', 'In order.'], reverse: ['Exactly ten.', 'By the book.'], draw: ['Hmm.', 'One more.'], spoil: ['Not so fast.'], win: ['Steady wins.'] },
  cautious: { combo: ['Oh! That worked.', 'Phew.'], reverse: ['Is that allowed? Yes.', 'Careful...'], draw: ['Better safe.', 'Just in case.'], spoil: ['Sorry!'], win: ['I... won?'] },
  aggro: { combo: ['COMBO!', 'Take that!', 'Boom!'], reverse: ['Backwards. Deal with it.'], draw: ['Ugh.', 'Whatever.'], spoil: ['Nope.'], win: ['Too easy!'] },
  trickster: { combo: ['Ta-da!', 'Magic.'], reverse: ['Surprise!', 'Hehe, reverse.', 'Did not see that coming?'], draw: ['All part of the plan.'], spoil: ['Oops, turned it around~', 'Not today!'], win: ['Gotcha!'] },
  chill: { combo: ['Oh nice, a combo.', 'Cool cool.'], reverse: ['Wait, that counts?', 'Lucky.'], draw: ['Eh.', 'Sure.'], spoil: ['Whoops.'], win: ['Oh hey, I won.'] },
};
const pickLine = (persona, kind) => { const l = LINES[persona]?.[kind]; return l ? l[Math.floor(Math.random() * l.length)] : null; };
const name = (i) => (i === HUMAN ? 'You' : AVATARS[i].name);
const sorted = (h) => [...h].sort((a, b) => a - b);
const num = (v) => (v < 0 ? `−${-v}` : `${v}`); // true minus sign
const signed = (v) => (v > 0 ? `+${v}` : num(v));

export default function App() {
  const [game, setGame] = useState(null);
  const [log, setLog] = useState([]);
  const [count, setCount] = useState(4);
  const [rounds, setRounds] = useState(() => Number(localStorage.getItem('sb-rounds')) || 3);
  const [safe, setSafe] = useState(() => localStorage.getItem('sb-safe') === '1' || location.search.includes('safe'));
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [pop, setPop] = useState(null); // combo / chain / reverse popup
  const [sel, setSel] = useState([]); // cards picked for a combo
  const [showResult, setShowResult] = useState(false);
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
  const popTimer = useRef(null);
  const comboRun = useRef(0);
  const busyRun = useRef(0);
  const extraDelay = useRef(0);
  const inGame = game !== null;
  const [loading, setLoading] = useState(true);
  const gameRef = useRef(null);
  gameRef.current = game;
  const busyRef = useRef(false);
  busyRef.current = busy;

  // Runs fn once no card cinematic is playing, so a new card never cuts one short.
  const afterShow = (fn, alive = () => true) => {
    const tick = () => { if (!alive()) return; if (sceneRef.current?.showBusy?.()) setTimeout(tick, 120); else fn(); };
    tick();
  };

  const note = (text) => setLog((l) => [text, ...l].slice(0, 5));
  const say = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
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
      if (location.search.includes('debug')) { window.__scene = scene; window.__app = { get game() { return gameRef.current; }, setGame }; }
    });
    return () => { dead = true; scene?.dispose(); sceneRef.current = null; };
  }, [inGame]);

  function start() {
    sfx.unlock();
    const g = createGame(count, Math.random, { round: 1, rounds, totals: Array(count).fill(0) });
    startedGame.current = g;
    setLog([]);
    setChat([]);
    setSel([]);
    setShowResult(false);
    setGame(g);
  }

  function startNextRound() {
    const g = nextRound(game);
    comboRun.current++;
    setShowResult(false);
    setSel([]);
    setLog([]);
    sceneRef.current?.reset(g);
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
  useEffect(() => { sceneRef.current?.setSelected(sel); }, [sel]);
  useEffect(() => { setSel([]); }, [game?.turn, game?.center]);

  // Round over: bots react, then the results panel opens once the victory cinematic has had its moment.
  useEffect(() => {
    if (!game || game.winner === null) return;
    const w = game.winner;
    const line = w !== HUMAN ? pickLine(AVATARS[w].persona, 'win') || 'gg!' : 'gg, well played!';
    const t1 = setTimeout(() => addChat(w !== HUMAN ? w : 1, line), 800);
    let live = true;
    const t2 = setTimeout(() => afterShow(() => setShowResult(true), () => live), 2500 + extraDelay.current);
    return () => { live = false; clearTimeout(t1); clearTimeout(t2); };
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

  function showPop(lp) {
    const lines = [];
    if (lp.cards.length > 1) lines.push(`COMBO ×${lp.cards.length}`);
    if (lp.reverse) lines.push('REVERSE');
    if (lp.chain > 1) lines.push(`CHAIN ×${chainMult(lp.chain).toFixed(1)}`);
    if (!lines.length && lp.player !== HUMAN) return; // plain bot plays stay quiet
    setPop({ key: Date.now(), lines, pts: lp.points, who: lp.player, big: lines.length > 1 || lp.cards.length >= 3 });
    clearTimeout(popTimer.current);
    popTimer.current = setTimeout(() => setPop(null), 1700);
  }

  function commit(next, event, text) {
    setGame(next);
    note(text);
    const scene = sceneRef.current;
    let lead = 0;
    if (event.type === 'play' && event.cards.length > 1 && !event.cards.some(isShowcase)) {
      // a plain combo: the cards land one by one (with cinematic cards, they rise together in one sync instead), each step is an intermediate table state
      const p = event.player, cards = event.cards, prev = gameRef.current;
      const id = ++comboRun.current;
      const alive = () => comboRun.current === id;
      const run = (i) => {
        if (!alive()) return;
        if (i === cards.length - 1) { sceneRef.current?.sync(next, event); showPop(next.lastPlay); return; }
        const c = cards[i];
        const mid = { ...next, center: c, winner: null, turn: prev.turn, hands: next.hands.map((h, k) => (k === p ? sorted([...h, ...cards.slice(i + 1)]) : h)) };
        sceneRef.current?.sync(mid, { type: 'play', player: p, card: c, quick: !isShowcase(c) });
        setTimeout(() => afterShow(() => run(i + 1), alive), COMBO_STEP_MS);
      };
      run(0);
      lead = cards.slice(0, -1).reduce((t, c) => t + (isShowcase(c) ? showMs(c) : COMBO_STEP_MS), 0); // estimate only
    } else {
      scene?.sync(next, event);
      // after a cinematic, so the popup never covers it
      if (event.type === 'play') { if (event.cards.some(isShowcase)) setTimeout(() => afterShow(() => showPop(next.lastPlay)), 300); else showPop(next.lastPlay); }
      if (event.type === 'play' && event.cards.length > 1) lead = 1500 * (event.cards.length - 1); // estimate: the mixed cinematic runs longer
    }
    // rare cards play a longer animation, so everyone waits a little longer
    const tier = event.type === 'play' ? cardMeta(event.card).tier : 0;
    const extra = lead + (event.type === 'play' && isShowcase(event.card) ? showMs(event.card) : tier === 4 ? 600 : 0);
    extraDelay.current = extra;
    setBusy(true);
    clearTimeout(busyTimer.current);
    const busyId = ++busyRun.current;
    busyTimer.current = setTimeout(() => afterShow(() => setBusy(false), () => busyRun.current === busyId), BUSY_MS + extra);
  }

  function playEvent(state, next, cards, player) {
    const lp = next.lastPlay;
    return { type: 'play', player, card: cards[cards.length - 1], cards, reverse: lp.reverse, chain: lp.chain, points: lp.points };
  }
  const playText = (who, cards, lp) =>
    `${who} played ${cards.length > 1 ? `${cards[0]}→${cards[cards.length - 1]}` : cards[0]}${lp.reverse ? ' (reverse)' : ''} +${lp.points}`;

  // Bots think (longer when torn, depending on personality), then move.
  useEffect(() => {
    if (!game || game.winner !== null || game.turn === HUMAN) return;
    const who = game.turn, persona = AVATARS[who].persona;
    const d = botDecide(game, persona);
    const [lo, hi] = PERSONAS[persona].think;
    const think = lo + (hi - lo) * Math.min(1, (d.hard ?? 0.3) + Math.random() * 0.3);
    const startThinking = setTimeout(() => sceneRef.current?.think(who, d.hard ?? 0.3), extraDelay.current);
    let live = true;
    const t = setTimeout(() => afterShow(() => {
      const state = applyDecision(game, d);
      const nm = name(who);
      if (d.type === 'play') {
        commit(state, playEvent(game, state, d.cards, who), playText(nm, d.cards, state.lastPlay));
        const kind = d.reverse ? 'reverse' : d.cards.length > 1 ? 'combo' : null;
        if (kind && Math.random() < 0.45) setTimeout(() => addChat(who, pickLine(persona, kind)), 700 + (d.cards.length - 1) * COMBO_STEP_MS);
      } else {
        commit(state, { type: d.type, player: who }, d.type === 'draw' ? `${nm} drew a card` : `${nm} changed direction`);
        const kind = d.spoil ? 'spoil' : d.type === 'draw' ? 'draw' : null;
        if (kind && Math.random() < (d.spoil ? 0.9 : 0.3)) setTimeout(() => addChat(who, pickLine(persona, kind)), 500);
      }
    }, () => live && gameRef.current === game), think + extraDelay.current);
    return () => { live = false; clearTimeout(t); clearTimeout(startThinking); };
  }, [game]);

  function playHuman(cards) {
    const next = playCards(game, cards);
    setSel([]);
    setToast(null);
    commit(next, playEvent(game, next, cards, HUMAN), playText('You', cards, next.lastPlay));
  }

  // Clicking a card in 3D. A card that can start a combo is picked first: tap the next card to add it,
  // tap the last picked card again to play. Unplayable cards just explain why not.
  clickRef.current = (n) => {
    if (!game || game.winner !== null || busy) return;
    if (game.turn !== HUMAN) return say("It's not your turn.");
    const hand = game.hands[HUMAN];
    const step = game.direction === 'ascending' ? 1 : -1;
    if (sel.length) {
      const last = sel[sel.length - 1];
      if (n === last) return playHuman(sel);
      if (n === last + step) {
        const s2 = [...sel, n];
        if (!hand.includes(n + step)) return playHuman(s2); // nothing more to add: play right away
        setSel(s2);
        return say(`Combo ×${s2.length}. Tap ${n + step} to add, or ${n} again to play.`);
      }
      const at = sel.indexOf(n);
      if (at >= 0) return setSel(sel.slice(0, at + 1)); // shorten the combo
    }
    if (!isPlayable(game, n)) {
      sfx.play('bad');
      const dir = game.direction === 'ascending' ? 'higher' : 'lower';
      return say(`Can't play ${n}: it must be ${dir} than ${game.center} (or exactly ${game.center + (step > 0 ? -10 : 10)}).`);
    }
    if (!hand.includes(n + step)) return playHuman([n]);
    setSel([n]);
    say(`${isReverse(game, n) ? 'Reverse! ' : ''}Tap ${n + step} to start a combo, or ${n} again to play it alone.`);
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
        <p>Empty your hand first. Combos, reverse cards and chains score points.</p>
        <label>
          Players ({MIN_PLAYERS}-{MAX_PLAYERS}){' '}
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i).map((n) => (
              <option key={n} value={n}>{n} (you + {n - 1} bots)</option>
            ))}
          </select>
        </label>
        <label>
          Rounds{' '}
          <select value={rounds} onChange={(e) => { setRounds(Number(e.target.value)); localStorage.setItem('sb-rounds', e.target.value); }}>
            {ROUND_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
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
  const m = game.match;
  const over = isMatchOver(game);
  const selPts = sel.length ? playPoints(sel.length, isReverse(game, sel[0]), game.chain[HUMAN] + 1) : 0;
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
          <span className="win">{name(game.winner)} won the round!</span>
        ) : (
          <>
            <b>{myTurn ? 'Your turn' : `${name(game.turn)} is thinking...`}</b>
            {myTurn && timeLeft !== null && <span className={`timer ${timeLeft <= 5 ? 'low' : ''}`}>⏱ {timeLeft}s</span>}
            <span className="dir">{game.direction === 'ascending' ? '▲ ASCENDING · play higher than' : '▼ DESCENDING · play lower than'} <strong>{game.center}</strong></span>
            {game.chain[HUMAN] > 0 && <span className="chain-badge" title="Your chain multiplier for the next play">CHAIN ×{chainMult(game.chain[HUMAN] + 1).toFixed(1)}</span>}
          </>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
      {pop && (
        <div key={pop.key} className={`bonus-pop ${pop.big ? 'big' : ''} ${pop.who === HUMAN ? 'me' : ''}`}>
          {pop.who !== HUMAN && <small>{name(pop.who)}</small>}
          {pop.lines.map((l) => <b key={l}>{l}</b>)}
          <span>+{pop.pts}</span>
        </div>
      )}

      <div className="hud actions">
        {sel.length > 0 && (
          <>
            <button className="primary combo-btn" disabled={!myTurn || busy} onClick={() => playHuman(sel)}>
              Play {sel.length > 1 ? `${sel[0]}→${sel[sel.length - 1]}` : sel[0]} (+{selPts})
            </button>
            <button onClick={() => setSel([])} aria-label="Cancel selection">✕ Cancel</button>
          </>
        )}
        <button disabled={!myTurn || busy} onClick={onChange} aria-label="Change direction and skip turn">⇅ Change</button>
        <button disabled={!myTurn || busy} onClick={onDraw} aria-label="Draw one card and skip turn">＋ Draw 1</button>
      </div>

      <div className="scores" aria-label="Scores">
        <div className="scores-head">Round {m.round}/{m.rounds}</div>
        {game.hands.map((h, i) => (
          <div key={i} className={`score-row ${game.turn === i && game.winner === null ? 'on' : ''}`}>
            <span className="score-name">{name(i)}{i !== HUMAN && <em>{PERSONAS[AVATARS[i].persona].label}</em>}</span>
            <span className="score-cards" title="Cards in hand">{h.length}<i /></span>
            <span className="score-pts">{num(m.totals[i] + (game.roundResult ? 0 : game.scores[i]))}</span>
          </div>
        ))}
      </div>

      {showResult && game.roundResult && (
        <div className="result">
          <div className="result-card">
            <h2>{over ? `${name(matchLeader(game))} ${matchLeader(game) === HUMAN ? 'win' : 'wins'} the match!` : `Round ${m.round} of ${m.rounds}`}</h2>
            <table>
              <thead><tr><th /><th>Plays</th><th>Win</th><th>Left</th><th>Round</th><th>Total</th></tr></thead>
              <tbody>
                {game.roundResult.map((r, i) => (
                  <tr key={i} className={(over ? matchLeader(game) : game.winner) === i ? 'lead' : ''}>
                    <td>{name(i)}</td><td>+{r.play}</td><td>{r.bonus ? `+${r.bonus}` : '–'}</td><td>{r.penalty ? `−${r.penalty}` : '–'}</td>
                    <td><b>{signed(r.total)}</b></td><td><b>{num(m.totals[i])}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {over
              ? <button className="primary" onClick={() => setGame(null)}>New game</button>
              : <button className="primary" onClick={startNextRound}>Next round</button>}
          </div>
        </div>
      )}

      <div className={`chat ${chatOpen ? '' : 'closed'}`}>
        <button className="chat-toggle" onClick={() => setChatOpen((o) => !o)}>{chatOpen ? 'Chat ▾' : 'Chat ▸'}</button>
        {chatOpen && (
          <>
            <div className="chat-list">
              {chat.length === 0 && <div className="chat-empty">Say something to the table.</div>}
              {chat.map((c, i) => (
                <div key={i} className="chat-msg"><b className={c.from === HUMAN ? 'me' : ''}>{name(c.from)}:</b> {c.text}</div>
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
