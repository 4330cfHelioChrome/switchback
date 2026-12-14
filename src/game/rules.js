// Pure game logic. No React, no browser APIs: reusable by a server later.
// Rules: see RULES.md.

export const TOTAL_CARDS = 104;
export const HAND_SIZES = { 3: 30, 4: 20, 5: 15, 6: 12 };
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;
export const TURN_SECONDS = 20; // no move within this time = automatic Change

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sortHand = (h) => [...h].sort((a, b) => a - b);

export function createGame(playerCount, rng = Math.random) {
  if (!HAND_SIZES[playerCount]) throw new Error(`Players must be ${MIN_PLAYERS}-${MAX_PLAYERS}`);
  const size = HAND_SIZES[playerCount];
  let deck = shuffle(Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1), rng);
  const hands = [];
  for (let p = 0; p < playerCount; p++) hands.push(sortHand(deck.splice(0, size)));
  const center = deck.pop();
  return {
    deck,
    hands,
    center,
    direction: center <= 52 ? 'descending' : 'ascending',
    turn: 0,
    lastWasDraw: Array(playerCount).fill(false), // per player: did they Draw 1 on their previous turn?
    winner: null,
  };
}

export function isPlayable(state, card) {
  return state.direction === 'ascending' ? card > state.center : card < state.center;
}

export function canDraw(state) {
  return state.winner === null && state.deck.length > 0 && !state.lastWasDraw[state.turn];
}

const nextTurn = (s) => (s.turn + 1) % s.hands.length;
const setFlag = (flags, i, v) => flags.map((f, k) => (k === i ? v : f));

// Each action returns a new state, or throws on an illegal move.
export function playCard(state, card, rng = Math.random) {
  if (state.winner !== null) throw new Error('Game is over.');
  const hand = state.hands[state.turn];
  if (!hand.includes(card)) throw new Error('You do not have that card.');
  if (!isPlayable(state, card)) throw new Error('Card does not fit the direction.');
  const newHand = hand.filter((c) => c !== card);
  const hands = state.hands.map((h, i) => (i === state.turn ? newHand : h));
  // Old center card goes back into the deck, shuffled in randomly.
  const deck = shuffle([...state.deck, state.center], rng);
  return {
    ...state,
    deck,
    hands,
    center: card,
    lastWasDraw: setFlag(state.lastWasDraw, state.turn, false),
    winner: newHand.length === 0 ? state.turn : null,
    turn: newHand.length === 0 ? state.turn : nextTurn(state),
  };
}

export function change(state) {
  if (state.winner !== null) throw new Error('Game is over.');
  return {
    ...state,
    direction: state.direction === 'ascending' ? 'descending' : 'ascending',
    lastWasDraw: setFlag(state.lastWasDraw, state.turn, false),
    turn: nextTurn(state),
  };
}

export function drawCard(state) {
  if (state.deck.length === 0) throw new Error('The deck is empty.');
  if (state.lastWasDraw[state.turn]) throw new Error('Cannot draw twice in a row.');
  if (state.winner !== null) throw new Error('Game is over.');
  const deck = state.deck.slice(0, -1);
  const card = state.deck[state.deck.length - 1];
  const hands = state.hands.map((h, i) => (i === state.turn ? sortHand([...h, card]) : h));
  return {
    ...state,
    deck,
    hands,
    lastWasDraw: setFlag(state.lastWasDraw, state.turn, true),
    turn: nextTurn(state),
  };
}
