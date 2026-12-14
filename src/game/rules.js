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

export const ROUND_WIN_BONUS = 10; // the player who empties their hand
export const LEFTOVER_PENALTY = 1; // per card still in hand when the round ends
export const MAX_MULT = 3;

// Chain multiplier: x1 on the first play, +0.5 for each of your own turns in a row that you played, up to x3.
export const chainMult = (chain) => Math.min(MAX_MULT, 1 + 0.5 * (chain - 1));

// Points for one play: 1 per card, +1 per extra combo card, +2 for a reverse card; all times the chain multiplier.
export function playPoints(count, reverse, chain) {
  return Math.round((count + (count - 1) + (reverse ? 2 : 0)) * chainMult(chain));
}

// match = { round, rounds, totals }: carried from round to round.
export function createGame(playerCount, rng = Math.random, match = null) {
  if (!HAND_SIZES[playerCount]) throw new Error(`Players must be ${MIN_PLAYERS}-${MAX_PLAYERS}`);
  const size = HAND_SIZES[playerCount];
  let deck = shuffle(Array.from({ length: TOTAL_CARDS }, (_, i) => i + 1), rng);
  const hands = [];
  for (let p = 0; p < playerCount; p++) hands.push(sortHand(deck.splice(0, size)));
  const center = deck.pop();
  const zeros = () => Array(playerCount).fill(0);
  return {
    deck,
    hands,
    center,
    direction: center <= 52 ? 'descending' : 'ascending',
    turn: 0,
    lastWasDraw: Array(playerCount).fill(false), // per player: did they Draw 1 on their previous turn?
    winner: null,
    chain: zeros(), // per player: own turns in a row with a play
    scores: zeros(), // this round's points so far
    lastPlay: null, // { player, cards, reverse, chain, points }
    roundResult: null, // set when the round ends: per player { play, bonus, penalty, total }
    match: match || { round: 1, rounds: 1, totals: zeros() },
  };
}

// Reverse card: exactly 10 against the direction. The direction does not change.
export function isReverse(state, card) {
  return state.direction === 'ascending' ? card === state.center - 10 : card === state.center + 10;
}

export function isPlayable(state, card) {
  const fits = state.direction === 'ascending' ? card > state.center : card < state.center;
  return fits || isReverse(state, card);
}

export function canDraw(state) {
  return state.winner === null && state.deck.length > 0 && !state.lastWasDraw[state.turn];
}

const nextTurn = (s) => (s.turn + 1) % s.hands.length;
const setFlag = (flags, i, v) => flags.map((f, k) => (k === i ? v : f));
const step = (s) => (s.direction === 'ascending' ? 1 : -1);

// The longest combo in `hand` that starts with `first`: first, first±1, first±2, ... (in the direction).
export function comboFrom(state, hand, first) {
  const out = [first];
  while (hand.includes(out[out.length - 1] + step(state))) out.push(out[out.length - 1] + step(state));
  return out;
}

// A combo: the first card is playable (normal or reverse), each next card is exactly one step on in the direction.
export function isValidCombo(state, cards) {
  if (!cards.length || new Set(cards).size !== cards.length) return false;
  const hand = state.hands[state.turn];
  if (!cards.every((c) => hand.includes(c))) return false;
  if (!isPlayable(state, cards[0])) return false;
  for (let i = 1; i < cards.length; i++) if (cards[i] !== cards[i - 1] + step(state)) return false;
  return true;
}

function endRound(s, winner) {
  const res = s.hands.map((h, i) => {
    const bonus = i === winner ? ROUND_WIN_BONUS : 0;
    const penalty = h.length * LEFTOVER_PENALTY;
    return { play: s.scores[i], bonus, penalty, total: s.scores[i] + bonus - penalty };
  });
  return { ...s, roundResult: res, match: { ...s.match, totals: s.match.totals.map((t, i) => t + res[i].total) } };
}

// Each action returns a new state, or throws on an illegal move.
export function playCards(state, cards, rng = Math.random) {
  if (state.winner !== null) throw new Error('Game is over.');
  const hand = state.hands[state.turn];
  if (!cards.every((c) => hand.includes(c))) throw new Error('You do not have that card.');
  if (!isValidCombo(state, cards)) throw new Error(cards.length > 1 ? 'Not a valid combo.' : 'Card does not fit the direction.');
  const p = state.turn;
  const reverse = isReverse(state, cards[0]);
  const newHand = hand.filter((c) => !cards.includes(c));
  const hands = state.hands.map((h, i) => (i === p ? newHand : h));
  // The old center card and the combo cards under the last one go back into the deck, shuffled in randomly.
  const deck = shuffle([...state.deck, state.center, ...cards.slice(0, -1)], rng);
  const chain = state.chain.map((c, i) => (i === p ? c + 1 : c));
  const points = playPoints(cards.length, reverse, chain[p]);
  const won = newHand.length === 0;
  const next = {
    ...state,
    deck,
    hands,
    center: cards[cards.length - 1],
    lastWasDraw: setFlag(state.lastWasDraw, p, false),
    chain,
    scores: state.scores.map((s, i) => (i === p ? s + points : s)),
    lastPlay: { player: p, cards, reverse, chain: chain[p], points },
    winner: won ? p : null,
    turn: won ? p : nextTurn(state),
  };
  return won ? endRound(next, p) : next;
}

export function playCard(state, card, rng = Math.random) {
  return playCards(state, [card], rng);
}

// The next deal of a match, keeping the totals.
export function nextRound(state, rng = Math.random) {
  if (state.winner === null) throw new Error('The round is not over.');
  const m = state.match;
  if (m.round >= m.rounds) throw new Error('The match is over.');
  const g = createGame(state.hands.length, rng, { ...m, round: m.round + 1 });
  return { ...g, turn: (m.round) % state.hands.length }; // a different player starts each round
}

export const isMatchOver = (state) => state.winner !== null && state.match.round >= state.match.rounds;

// Index of the match leader (ties: lowest seat).
export const matchLeader = (state) => state.match.totals.indexOf(Math.max(...state.match.totals));

export function change(state) {
  if (state.winner !== null) throw new Error('Game is over.');
  return {
    ...state,
    direction: state.direction === 'ascending' ? 'descending' : 'ascending',
    lastWasDraw: setFlag(state.lastWasDraw, state.turn, false),
    chain: setFlag(state.chain, state.turn, 0),
    lastPlay: null,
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
    chain: setFlag(state.chain, state.turn, 0),
    lastPlay: null,
    turn: nextTurn(state),
  };
}
