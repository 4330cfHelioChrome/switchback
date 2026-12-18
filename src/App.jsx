import { sfx } from './audio.js';
import { useEffect, useRef, useState } from 'react';
import {
  createGame, isPlayable, isReverse, canDraw, playCards, change, drawCard, nextRound, isMatchOver, matchLeader,
  chainMult, playPoints, TURN_SECONDS,
} from './game/rules.js';
import { botDecide, applyDecision, PERSONAS } from './game/bot.js';
import { cardMeta, isShowcase, isMini } from './game/cardStyle.js';
import Title from './ui/Title.jsx';
import HowTo from './ui/HowTo.jsx';
import Portrait from './ui/Portrait.jsx';
import Online from './ui/Online.jsx';
import { connect } from './net/net.js';
import { pickLine } from './game/lines.js';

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
// Looks for people in online games (bots keep their own look).
const LOOKS = [
  { skin: 0xf1c9a5, hair: 0x5a3a1a, style: 'short', shirt: 0x1abc9c, outfit: 'hoodie' },
  { skin: 0xd9a47a, hair: 0x111111, style: 'long', shirt: 0xe84393, outfit: 'jacket' },
  { skin: 0x8d5a3b, hair: 0x1a1a1a, style: 'short', shirt: 0xf1c40f, outfit: 'shirt', acc: 'glasses' },
  { skin: 0xf6d9c0, hair: 0xe0b050, style: 'long', shirt: 0x3498db, outfit: 'hoodie', acc: 'headphones' },
  { skin: 0xb87b53, hair: 0x2b1b14, style: 'cap', shirt: 0x9b59b6, outfit: 'jacket' },
  { skin: 0xf1c9a5, hair: 0x8e2f1f, style: 'short', shirt: 0x2c3e50, outfit: 'shirt' },
  { skin: 0x6b4630, hair: 0x0e0e0e, style: 'long', shirt: 0xd35400, outfit: 'hoodie', acc: 'glasses' },
  { skin: 0xe8b894, hair: 0x3a2a1a, style: 'cap', shirt: 0x16a085, outfit: 'shirt', acc: 'headphones' },
];
const avatarOf = (s) => (s.bot ? { ...AVATARS.find((a) => a?.persona === s.persona), name: s.name } : { ...LOOKS[(s.look ?? 0) % LOOKS.length], name: s.name });
const TIPS = [
  'A card exactly 10 against the direction always fits: a reverse card.',
  'Cards that follow by 1 can go down together as a combo.',
  'Play on your own turns in a row to build a CHAIN, up to ×3.',
  'Change flips the direction for everyone. Use it to block a player about to win.',
  'Cards 1 to 10 and 95 to 104 have their own cinematic.',
  'Press Esc to pause, C to Change, D to Draw 1.',
];
const MEDALS = ['🥇', '🥈', '🥉'];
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
  const [howTo, setHowTo] = useState(false);
  const [paused, setPaused] = useState(false);
  const [splash, setSplash] = useState(null); // { key, big, small, kind }
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const timerRef = useRef({ game: null, left: null });
  const splashTimer = useRef(null);
  const keyRef = useRef(() => {});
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
  // ---- online ----
  const [screen, setScreen] = useState(() => (new URLSearchParams(location.search).get('room') ? 'online' : 'title'));
  const online = screen === 'online';
  const [nick, setNick] = useState(() => localStorage.getItem('sb-name') || '');
  const [netStatus, setNetStatus] = useState('closed');
  const [rooms, setRooms] = useState([]);
  const [room, setRoom] = useState(null);
  const [netErr, setNetErr] = useState(null);
  const [netTurn, setNetTurn] = useState(null); // { turn, end, bot }: whose move the server is waiting for
  const [resultInfo, setResultInfo] = useState(null); // { over, waiting, sent }
  const netRef = useRef(null);
  const onNet = useRef(() => {});
  const seqRef = useRef(0); // the last table update from the server
  const ackSeq = useRef(null); // "done showing" owed to the server for this update
  const dealAck = useRef(null);
  const joinCode = useRef(new URLSearchParams(location.search).get('room'));
  const avRef = useRef([...AVATARS]); // who sits where, as the 3D scene sees it (seat 0 = this screen)
  const spectator = online && room?.you === null;
  const name = (i) => (i === HUMAN && !spectator ? 'You' : i < 0 ? '?' : avRef.current[i]?.name || '?');
  const label = (i) => {
    if (i === HUMAN && !spectator) return null;
    if (!online) return PERSONAS[AVATARS[i].persona].label;
    const st = room && room.seats[(i + (room.you ?? 0)) % room.seats.length];
    return !st ? null : st.bot ? 'Bot' : !st.online ? 'Away · bot plays' : null;
  };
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
        avatars: avRef.current,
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
    avRef.current.splice(0, avRef.current.length, ...AVATARS);
    const g = createGame(count, Math.random, { round: 1, rounds, totals: Array(count).fill(0) });
    startedGame.current = g;
    setLog([]);
    setChat([]);
    setSel([]);
    setShowResult(false);
    setPaused(false);
    setGame(g);
  }

  function startNextRound() {
    if (online) { netRef.current?.send({ t: 'next' }); setResultInfo((r) => ({ ...r, sent: true })); return; }
    const g = nextRound(game);
    comboRun.current++;
    setShowResult(false);
    setSel([]);
    setLog([]);
    sceneRef.current?.reset(g);
    setGame(g);
  }

  function addChat(from, text, nm = null) {
    setChat((c) => [...c, { from, text, nm }].slice(-60));
    if (from > HUMAN) sceneRef.current?.bubble(from, text.length > 18 ? `${text.slice(0, 17)}…` : text);
  }

  function sendChat(e) {
    e.preventDefault();
    const text = chatText.trim().slice(0, 120);
    if (!text) return;
    setChatText('');
    if (online) { netRef.current?.send({ t: 'chat', text }); return; } // the server sends it back to everyone
    addChat(HUMAN, text);
    // Bots answer sometimes (real player-to-player chat arrives with online play).
    if (game && Math.random() < 0.7) {
      const bot = 1 + Math.floor(Math.random() * (game.hands.length - 1));
      const lines = REPLIES[bot];
      setTimeout(() => addChat(bot, lines[Math.floor(Math.random() * lines.length)]), 900 + Math.random() * 1200);
    }
  }

  const [muted, setMuted] = useState(sfx.muted);
  useEffect(() => { if (game && game.winner === null && game.turn === HUMAN && !spectator) sfx.play('turn'); }, [game?.turn, game?.winner]);
  useEffect(() => { if (game && game.winner !== null) sfx.play(game.winner === HUMAN && !spectator ? 'win' : 'lose'); }, [game?.winner]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'end' }); }, [chat, chatOpen]);
  useEffect(() => { sceneRef.current?.setSelected(sel); }, [sel]);
  useEffect(() => { setSel([]); }, [game?.turn, game?.center]);

  // Round over: bots react, then the results panel opens once the victory cinematic has had its moment.
  useEffect(() => {
    if (!game || game.winner === null || online) return; // online: the server says when results open
    const w = game.winner;
    const line = w !== HUMAN ? pickLine(AVATARS[w].persona, 'win') || 'gg!' : 'gg, well played!';
    const t1 = setTimeout(() => addChat(w !== HUMAN ? w : 1, line), 800);
    let live = true;
    const t2 = setTimeout(() => afterShow(() => setShowResult(true), () => live), 2500 + extraDelay.current);
    return () => { live = false; clearTimeout(t1); clearTimeout(t2); };
  }, [game?.winner]);

  // 20-second turn timer: no move in time means automatic Change.
  useEffect(() => {
    if (online) {
      // the server keeps the clock; this only shows it
      if (!game || game.winner !== null || !netTurn || netTurn.turn !== HUMAN || spectator) { setTimeLeft(null); return; }
      const tick = () => setTimeLeft(Math.max(0, Math.ceil((netTurn.end - Date.now()) / 1000)));
      tick();
      const id = setInterval(tick, 250);
      return () => clearInterval(id);
    }
    if (!game || game.winner !== null || game.turn !== HUMAN) { setTimeLeft(null); return; }
    if (busyRef.current || loading) { setTimeLeft(TURN_SECONDS); return; } // the clock starts when animations are over
    if (paused) return; // frozen; resumes from where it stopped
    const from = timerRef.current.game === game && timerRef.current.left ? timerRef.current.left : TURN_SECONDS;
    timerRef.current = { game, left: from };
    const end = Date.now() + from * 1000;
    setTimeLeft(from);
    const id = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      timerRef.current.left = left;
      if (left <= 0) {
        clearInterval(id);
        if (gameRef.current !== game) return; // a move already happened: never auto-change on a stale turn
        say("Time's up: automatic Change.");
        commit(change(game), { type: 'change', player: HUMAN }, 'You ran out of time: auto Change');
      } else setTimeLeft(left);
    }, 250);
    return () => clearInterval(id);
  }, [game, busy, loading, paused, netTurn]);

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
    busyTimer.current = setTimeout(() => afterShow(() => {
      setBusy(false);
      // online: tell the server this screen has finished showing the move
      if (ackSeq.current !== null) { netRef.current?.send({ t: 'idle', seq: ackSeq.current }); ackSeq.current = null; }
    }, () => busyRun.current === busyId), BUSY_MS + extra);
  }

  function playEvent(state, next, cards, player) {
    const lp = next.lastPlay;
    return { type: 'play', player, card: cards[cards.length - 1], cards, reverse: lp.reverse, chain: lp.chain, points: lp.points };
  }
  const playText = (who, cards, lp) =>
    `${who} played ${cards.length > 1 ? `${cards[0]}→${cards[cards.length - 1]}` : cards[0]}${lp.reverse ? ' (reverse)' : ''} +${lp.points}`;

  // Bots think (longer when torn, depending on personality), then move.
  useEffect(() => {
    if (!game || game.winner !== null || game.turn === HUMAN || paused || online) return;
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
  }, [game, paused]);

  function playHuman(cards) {
    if (online) { netRef.current?.send({ t: 'play', cards }); setSel([]); setToast(null); setNetTurn(null); return; }
    const next = playCards(game, cards);
    setSel([]);
    setToast(null);
    commit(next, playEvent(game, next, cards, HUMAN), playText('You', cards, next.lastPlay));
  }

  // Clicking a card in 3D. A card that can start a combo is picked first: tap the next card to add it,
  // tap the last picked card again to play. Unplayable cards just explain why not.
  clickRef.current = (n) => {
    if (!game || game.winner !== null || busy || paused || spectator) return;
    if (!myTurnNow()) return say("It's not your turn.");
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
    if (!myTurnNow() || paused) return;
    if (online) { netRef.current?.send({ t: 'change' }); setSel([]); setNetTurn(null); return; }
    commit(change(game), { type: 'change', player: HUMAN }, 'You changed direction');
  };
  const onDraw = () => {
    if (!myTurnNow() || paused) return;
    if (game.deck.length === 0) return say('The deck is empty.');
    if (!canDraw(game)) return say("You can't draw twice in a row.");
    if (online) { netRef.current?.send({ t: 'draw' }); setSel([]); setNetTurn(null); return; }
    commit(drawCard(game), { type: 'draw', player: HUMAN }, 'You drew a card');
  };

  const splashUntil = useRef(0);
  const flash = (big, small, kind = '', ms = 1300) => {
    splashUntil.current = Date.now() + ms;
    setSplash({ key: Date.now(), big, small, kind });
    clearTimeout(splashTimer.current);
    splashTimer.current = setTimeout(() => setSplash(null), ms);
  };
  // round start
  useEffect(() => {
    if (!game || loading) return;
    const r = game.match.round, R = game.match.rounds;
    sfx.play('whoosh');
    flash(R > 1 ? `ROUND ${r}` : 'DEAL!', R > 1 ? (r === R ? 'FINAL ROUND' : `OF ${R}`) : 'EMPTY YOUR HAND FIRST', 'round', 1700);
  }, [game?.match.round, game?.match.rounds, loading, inGame]);
  // your turn (once the table is free)
  const ready = !!game && game.turn === HUMAN && game.winner === null && !busy && !loading && !spectator && (!online || netTurn?.turn === HUMAN);
  const wasReady = useRef(false);
  useEffect(() => {
    let t;
    if (ready && !wasReady.current) {
      // after the round splash if one is showing
      const g = game, wait = Math.max(0, splashUntil.current - Date.now());
      t = setTimeout(() => { if (gameRef.current === g) flash('YOUR TURN', g.direction === 'ascending' ? `▲ HIGHER THAN ${g.center}` : `▼ LOWER THAN ${g.center}`, 'turn', 1000); }, wait);
    }
    wasReady.current = ready;
    return () => clearTimeout(t);
  }, [ready]);

  // keyboard: C change, D draw, Enter play the picked cards, Esc cancel / pause
  keyRef.current = (e) => {
    if (!game || e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (howTo) setHowTo(false); else if (sel.length) setSel([]); else if (!showResult) setPaused((v) => !v); }
    else if (spectator) return;
    else if (paused) return;
    else if (k === 'c') onChange();
    else if (k === 'd') onDraw();
    else if (k === 'enter' && sel.length && myTurnNow()) playHuman(sel);
  };
  const myTurnNow = () => game && game.turn === HUMAN && game.winner === null && !busy && !spectator && (!online || netTurn?.turn === HUMAN);
  useEffect(() => {
    const onKey = (e) => keyRef.current(e);
    // button sounds: a soft tick on hover, a click on press
    let last = null;
    const over = (e) => { const b = e.target.closest?.('button'); if (b && b !== last && !b.disabled) { last = b; sfx.play('hover'); } if (!b) last = null; };
    const down = (e) => { sfx.unlock(); const b = e.target.closest?.('button'); if (b && !b.disabled) sfx.play('click'); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', down);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerover', over); window.removeEventListener('pointerdown', down); };
  }, []);

  // ---- online: messages from the server ----
  const setSeats = (r) => {
    const n = r.seats.length, v = r.you ?? 0;
    // turned so that this screen's seat is 0 (a spectator sits behind the first player)
    const list = r.seats.map((_, k) => (k === 0 && r.you !== null ? null : avatarOf(r.seats[(k + v) % n])));
    avRef.current.splice(0, avRef.current.length, ...list);
  };
  const eventText = (ev, view) => {
    const nm = name(ev.player);
    if (ev.type === 'play') return playText(nm, ev.cards, view.lastPlay);
    if (ev.type === 'draw') return `${nm} drew a card`;
    return ev.auto ? `${nm} ran out of time: auto Change` : `${nm} changed direction`;
  };
  const tryJoin = (n = nick) => {
    if (!joinCode.current || !n) return;
    netRef.current?.send({ t: 'join', code: joinCode.current.toUpperCase() });
    joinCode.current = null;
    history.replaceState(null, '', location.pathname);
  };
  onNet.current = (m) => {
    switch (m.t) {
      case 'welcome':
        if (!m.room && (gameRef.current || room)) {
          // the server no longer has our room (it restarted): don't stay on a table that is not running any more
          setGame(null); setRoom(null); setShowResult(false); setNetTurn(null);
          setNetErr('The game was lost because the server restarted. Please create or join a room again.');
        }
        tryJoin();
        break;
      case 'rooms': setRooms(m.rooms); break;
      case 'room':
        setRoom(m.room); setNetErr(null);
        if (!gameRef.current || m.room.seats.length === avRef.current.length) setSeats(m.room);
        if (m.room.state === 'lobby' && gameRef.current) { setGame(null); setShowResult(false); setNetTurn(null); } // match over: back to the room
        break;
      case 'left': setRoom(null); setGame(null); setShowResult(false); setNetTurn(null); break;
      case 'error': if (gameRef.current) { sfx.play('bad'); say(m.msg); } else setNetErr(m.msg); break;
      case 'game': {
        seqRef.current = m.seq;
        setNetTurn(m.phase === 'turn' ? { turn: m.view.turn, end: Date.now() + (m.left ?? 0), bot: false } : null);
        const ev = m.event;
        if (!ev || ev.type === 'deal' || !gameRef.current) {
          // a new deal, or joining a game already running
          dealAck.current = m.phase === 'show' ? m.seq : null;
          comboRun.current++;
          setShowResult(false); setSel([]); setResultInfo(null);
          if (!gameRef.current) { startedGame.current = m.view; setLog([]); setChat([]); }
          else { if (ev) setLog([]); sceneRef.current?.reset(m.view); }
          setGame(m.view);
          if (m.phase === 'result') { setResultInfo({ over: isMatchOver(m.view), waiting: null, sent: false }); setShowResult(true); }
          break;
        }
        ackSeq.current = m.seq;
        commit(m.view, ev, eventText(ev, m.view));
        if (ev.type === 'change' && ev.auto && ev.player === HUMAN && !spectator) say("Time's up: automatic Change.");
        break;
      }
      case 'turn':
        if (m.seq !== seqRef.current) break;
        setNetTurn({ turn: m.turn, end: Date.now() + m.left, bot: m.bot });
        if (m.turn !== HUMAN) sceneRef.current?.think(m.turn, 0.4);
        break;
      case 'result':
        setResultInfo({ over: m.over, waiting: null, sent: false });
        afterShow(() => setShowResult(true));
        break;
      case 'ready': setResultInfo((r) => r && { ...r, waiting: m.waiting }); break;
      case 'chat': addChat(m.me ? HUMAN : m.seat ?? -1, m.text, m.name); break;
      default:
    }
  };
  // the connection is open while the online screens or an online game are showing
  useEffect(() => {
    if (!online) return;
    const net = connect(nick, (m) => onNet.current(m), setNetStatus);
    netRef.current = net;
    return () => { net.close(); netRef.current = null; setRoom(null); setRooms([]); setNetStatus('closed'); };
  }, [online]);
  // a new deal: say "done" once the table is ready and the round splash has been seen
  useEffect(() => {
    if (!online || loading || dealAck.current === null) return;
    const seq = dealAck.current;
    const t = setTimeout(() => { if (dealAck.current === seq) { netRef.current?.send({ t: 'idle', seq }); dealAck.current = null; } }, 1800);
    return () => clearTimeout(t);
  }, [online, loading, game]);
  const setNickname = (n) => {
    setNick(n); localStorage.setItem('sb-name', n);
    netRef.current?.setName(n);
    tryJoin(n);
  };
  const leaveOnline = () => { setPaused(false); netRef.current?.send({ t: 'leave' }); };

  const toggleMute = () => { sfx.unlock(); sfx.setMuted(!muted); setMuted(!muted); };

  if (!game && online) {
    return (
      <Online
        status={netStatus} name={nick} setName={setNickname} rooms={rooms} room={room} error={netErr}
        send={(m) => { setNetErr(null); netRef.current?.send(m); }} onBack={() => setScreen('title')}
        avatarOf={avatarOf} personaLabel={Object.values(PERSONAS).map((p) => p.label).join(', ')}
      />
    );
  }

  if (!game) {
    return (
      <>
        <Title
          count={count} setCount={setCount}
          rounds={rounds} setRounds={(r) => { setRounds(r); localStorage.setItem('sb-rounds', String(r)); }} roundOptions={ROUND_OPTIONS}
          safe={safe} setSafe={(v) => { setSafe(v); localStorage.setItem('sb-safe', v ? '1' : '0'); }}
          muted={muted} toggleMute={toggleMute} onPlay={start} onHowTo={() => setHowTo(true)} onOnline={() => { sfx.unlock(); setScreen('online'); }}
        />
        {howTo && <HowTo onClose={() => setHowTo(false)} />}
      </>
    );
  }

  const myTurn = game.turn === HUMAN && game.winner === null && !spectator && (!online || netTurn?.turn === HUMAN);
  const m = game.match;
  const over = isMatchOver(game);
  const selPts = sel.length ? playPoints(sel.length, isReverse(game, sel[0]), game.chain[HUMAN] + 1) : 0;
  const order = game.hands.map((_, i) => i).sort((a, b) => (game.roundResult ? m.totals[b] - m.totals[a] : 0));
  const total = (i) => m.totals[i] + (game.roundResult ? 0 : game.scores[i]);
  const leader = game.hands.length && Math.max(...game.hands.map((_, i) => total(i))) > 0 ? game.hands.map((_, i) => total(i)).indexOf(Math.max(...game.hands.map((_, i) => total(i)))) : -1;
  const asc = game.direction === 'ascending';
  const humanWon = over && matchLeader(game) === HUMAN && !spectator;
  const cards = (i) => game.counts?.[i] ?? game.hands[i].length;
  return (
    <main className={`game ${paused && !online ? "is-paused" : ""}`}>
      <div className="viewport">
        <canvas ref={canvasRef} />
        {loading && (
          <div className="loading">
            <h1 className="logo small"><span className="w1">SWITCH</span><span className="w2">BACK</span></h1>
            <div className="bar"><i /></div>
            <p>Setting the table...</p>
            <p className="tip">TIP · {tip}</p>
          </div>
        )}
        <div className="overlay" ref={overlayRef} />
      </div>

      <div className="topbar">
        {game.winner !== null ? (
          <div className="turnbox done"><b>{name(game.winner)} {game.winner === HUMAN && !spectator ? 'win' : 'wins'} the round!</b></div>
        ) : (
          <div className={`turnbox ${myTurn ? 'mine' : ''}`}>
            <div className={`ring ${myTurn && timeLeft !== null && timeLeft <= 5 ? 'low' : ''}`} style={{ '--p': myTurn && timeLeft !== null ? timeLeft / TURN_SECONDS : 1 }} title="Time left">
              <svg viewBox="0 0 36 36" aria-hidden="true"><circle className="track" cx="18" cy="18" r="15.5" /><circle className="arc" cx="18" cy="18" r="15.5" /></svg>
              <span>{myTurn && timeLeft !== null ? timeLeft : <Portrait av={avRef.current[game.turn]} you={game.turn === HUMAN && !spectator} size={26} />}</span>
            </div>
            <div className="turn-text">
              <small>{game.turn === HUMAN && !spectator ? 'YOUR TURN' : `${name(game.turn).toUpperCase()}'S TURN`}</small>
              <b>{myTurn ? (asc ? 'Play higher' : 'Play lower') : game.turn === HUMAN && !spectator ? 'Get ready...' : 'is thinking...'}</b>
            </div>
            <div className={`dirbadge ${asc ? 'up' : 'down'}`} title={asc ? 'Ascending' : 'Descending'}>
              <span className="arrow">{asc ? '▲' : '▼'}</span>
              <span className="center-card">{game.center}</span>
            </div>
            {spectator && <span className="watch-badge">WATCHING</span>}
            {game.chain[HUMAN] > 0 && !spectator && <span className="chain-badge" title="Your chain multiplier for the next play">CHAIN ×{chainMult(game.chain[HUMAN] + 1).toFixed(1)}</span>}
          </div>
        )}
      </div>

      <div className="corner-btns">
        <button className="icon-btn" title="Sound" aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute}>{muted ? '🔇' : '🔊'}</button>
        <button className="icon-btn" title={online ? 'Menu (Esc)' : 'Pause (Esc)'} aria-label={online ? 'Menu' : 'Pause'} onClick={() => setPaused(true)}><span className="pause-ico" /></button>
      </div>

      {toast && <div className="toast">{toast}</div>}
      {online && netStatus !== 'open' && (
        <div className="net-banner">{netStatus === 'elsewhere' ? 'This game is open in another tab.' : 'Connection lost. Reconnecting...'}</div>
      )}
      {splash && (
        <div key={splash.key} className={`splash ${splash.kind}`}>
          <b>{splash.big}</b>{splash.small && <small>{splash.small}</small>}
        </div>
      )}
      {pop && (
        <div key={pop.key} className={`bonus-pop ${pop.big ? 'big' : ''} ${pop.who === HUMAN ? 'me' : ''}`}>
          {pop.who !== HUMAN && <small>{name(pop.who)}</small>}
          {pop.lines.map((l) => <b key={l}>{l}</b>)}
          <span>+{pop.pts}</span>
        </div>
      )}

      {!spectator && <div className="hud actions">
        {sel.length > 0 && (
          <>
            <button className="act gold combo-btn" disabled={!myTurn || busy} onClick={() => playHuman(sel)}>
              <span className="act-ico">✦</span><span className="act-txt">Play {sel.length > 1 ? `${sel[0]}→${sel[sel.length - 1]}` : sel[0]}<small>+{selPts} pts</small></span><kbd>↵</kbd>
            </button>
            <button className="act ghost" onClick={() => setSel([])} aria-label="Cancel selection"><span className="act-ico">✕</span><span className="act-txt">Cancel</span><kbd>Esc</kbd></button>
          </>
        )}
        <button className="act change" disabled={!myTurn || busy} onClick={onChange} aria-label="Change direction and skip turn">
          <span className="act-ico">⇅</span><span className="act-txt">Change<small>flip direction</small></span><kbd>C</kbd>
        </button>
        <button className="act draw" disabled={!myTurn || busy || !canDraw(game)} onClick={onDraw} aria-label="Draw one card and skip turn">
          <span className="act-ico">＋</span><span className="act-txt">Draw 1<small>{game.deck.length} left</small></span><kbd>D</kbd>
        </button>
      </div>}

      <div className="scores panel" aria-label="Scores">
        <div className="scores-head"><span>ROUND {m.round}<em>/{m.rounds}</em></span><span>PTS</span></div>
        {game.hands.map((h, i) => (
          <div key={i} className={`score-row ${game.turn === i && game.winner === null ? 'on' : ''}`}>
            <Portrait av={avRef.current[i]} you={i === HUMAN && !spectator} size={28} />
            <span className="score-name">{name(i)}{leader === i && <i className="crown" title="Leader">♛</i>}{label(i) && <em>{label(i)}</em>}</span>
            <span className="score-cards" title="Cards in hand">{cards(i)}<i /></span>
            <span className="score-pts">{num(total(i))}</span>
          </div>
        ))}
      </div>

      {showResult && game.roundResult && (
        <div className="modal result">
          <div className={`panel result-card ${over ? (humanWon ? 'victory' : 'defeat') : ''}`}>
            <small className="result-kicker">{over ? 'MATCH OVER' : `ROUND ${m.round} OF ${m.rounds}`}</small>
            <h2>{over ? (humanWon ? 'VICTORY!' : `${name(matchLeader(game)).toUpperCase()} WINS`) : `${name(game.winner).toUpperCase()} ${game.winner === HUMAN && !spectator ? 'WIN' : 'WINS'} THE ROUND`}</h2>
            <table>
              <thead><tr><th /><th /><th>Plays</th><th>Win</th><th>Left</th><th>Round</th><th>Total</th></tr></thead>
              <tbody>
                {order.map((i, rank) => {
                  const r = game.roundResult[i];
                  return (
                    <tr key={i} className={`${rank === 0 ? 'lead' : ''} ${i === HUMAN ? 'me' : ''}`} style={{ animationDelay: `${0.15 + rank * 0.12}s` }}>
                      <td className="medal">{MEDALS[rank] || rank + 1}</td>
                      <td className="who"><Portrait av={avRef.current[i]} you={i === HUMAN && !spectator} size={26} />{name(i)}</td>
                      <td>+{r.play}</td><td>{r.bonus ? `+${r.bonus}` : '–'}</td><td>{r.penalty ? `−${r.penalty}` : '–'}</td>
                      <td><b>{signed(r.total)}</b></td><td className="tot"><b>{num(m.totals[i])}</b></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {online
              ? (
                <div className="menu-row">
                  <button className="btn gold" disabled={resultInfo?.sent || spectator} onClick={startNextRound}>
                    {resultInfo?.sent ? `Waiting for ${resultInfo.waiting ?? '...'} player${resultInfo.waiting === 1 ? '' : 's'}` : over ? 'Back to room' : 'Next round ▸'}
                  </button>
                  {over && <button className="btn ghost" onClick={leaveOnline}>Leave</button>}
                </div>
              )
              : over
              ? <div className="menu-row"><button className="btn gold" onClick={() => { setGame(null); setTimeout(start, 0); }}>Play again</button><button className="btn ghost" onClick={() => setGame(null)}>Title screen</button></div>
              : <button className="btn gold" onClick={startNextRound}>Next round ▸</button>}
          </div>
        </div>
      )}

      {paused && (
        <div className="modal pause" onClick={() => setPaused(false)}>
          <div className="panel pause-card" onClick={(e) => e.stopPropagation()}>
            <h2>{online ? 'MENU' : 'PAUSED'}</h2>
            {online && <p className="dim">{spectator ? 'Watching' : 'The game keeps going'} · room {room?.code}</p>}
            <button className="btn gold" onClick={() => setPaused(false)}>{online ? 'Back to the game' : 'Resume'}</button>
            <button className="btn ghost" onClick={() => setHowTo(true)}>How to play</button>
            <button className="btn ghost" onClick={toggleMute}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
            {online
              ? <button className="btn danger" onClick={leaveOnline}>{spectator ? 'Stop watching' : 'Leave game (a bot takes your seat)'}</button>
              : <button className="btn danger" onClick={() => { setPaused(false); setGame(null); }}>Quit to title</button>}
          </div>
        </div>
      )}
      {howTo && <HowTo onClose={() => setHowTo(false)} />}

      <div className={`chat ${chatOpen ? '' : 'closed'}`}>
        <button className="chat-toggle" onClick={() => setChatOpen((o) => !o)}>💬 {chatOpen ? 'Chat ▾' : 'Chat'}</button>
        {chatOpen && (
          <>
            <div className="chat-list">
              {chat.length === 0 && <div className="chat-empty">Say something to the table.</div>}
              {chat.map((c, i) => (
                <div key={i} className="chat-msg"><b className={c.from === HUMAN && !spectator ? 'me' : ''}>{c.from === HUMAN && !spectator ? 'You' : c.nm || name(c.from)}:</b> {c.text}</div>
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
