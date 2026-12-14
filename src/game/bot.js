import { isPlayable, isReverse, canDraw, playCards, change, drawCard, comboFrom } from './rules.js';

// Bot personalities. Weights score each possible play:
//   n: per card played (combos), gap: per step of range the play burns, rev: bonus for a reverse card.
//   bail: if the best play burns more than this much range, Change instead (sometimes).
//   noise: chance to pick a random play instead of the best one.
//   spoil: chance to Change on purpose when the next player is about to win.
//   think: [min, max] thinking time in ms; the bot thinks longer when the choice is hard.
export const PERSONAS = {
  steady: { label: 'Steady', n: 3, gap: 0.15, rev: 4, bail: 99, noise: 0, think: [900, 1500] },
  aggro: { label: 'Aggressive', n: 6, gap: 0.04, rev: 2, bail: 99, noise: 0.05, think: [500, 900] },
  cautious: { label: 'Cautious', n: 2, gap: 0.3, rev: 5, bail: 28, noise: 0, think: [1500, 2800] },
  trickster: { label: 'Trickster', n: 3, gap: 0.12, rev: 12, bail: 99, noise: 0.1, spoil: 0.45, think: [900, 2000] },
  chill: { label: 'Chill', n: 2.5, gap: 0.1, rev: 3, bail: 99, noise: 0.3, think: [700, 1800] },
};

// Every play the current player can make: the longest combo from each playable card.
export function options(state) {
  const hand = state.hands[state.turn];
  return hand.filter((c) => isPlayable(state, c)).map((c) => {
    const cards = comboFrom(state, hand, c);
    const reverse = isReverse(state, c);
    const gap = reverse ? 0 : Math.abs(c - state.center) - 1;
    return { cards, reverse, gap };
  });
}

// Decides a move without making it: { type: 'play', cards } | { type: 'draw' } | { type: 'change' },
// plus `hard` (0..1, how torn the bot is) for the hesitation animation.
export function botDecide(state, persona = 'steady', rng = Math.random) {
  const P = PERSONAS[persona] || PERSONAS.steady;
  const opts = options(state);
  if (opts.length) {
    const val = (o) => o.cards.length * P.n - o.gap * P.gap + (o.reverse ? P.rev : 0);
    const sorted = [...opts].sort((a, b) => val(b) - val(a));
    let pick = sorted[0];
    if (P.noise && rng() < P.noise) pick = opts[Math.floor(rng() * opts.length)];
    // a close call between the top two is a hard choice
    const hard = sorted.length > 1 ? Math.max(0, 1 - (val(sorted[0]) - val(sorted[1])) / 4) : 0.1;
    // the cautious one would rather turn around than burn a lot of range
    if (pick.gap > P.bail && pick.cards.length === 1 && rng() < 0.6) return { type: 'change', hard: 0.8 };
    // the trickster flips the direction on a player about to win, if they can afford it
    const next = (state.turn + 1) % state.hands.length;
    if (P.spoil && state.hands[next].length <= 2 && state.hands[state.turn].length > 3 && rng() < P.spoil) return { type: 'change', hard: 0.5, spoil: true };
    return { type: 'play', cards: pick.cards, reverse: pick.reverse, hard };
  }
  if (canDraw(state)) return { type: 'draw', hard: 0.6 };
  return { type: 'change', hard: 0.6 };
}

export function applyDecision(state, d, rng = Math.random) {
  if (d.type === 'play') return playCards(state, d.cards, rng);
  if (d.type === 'draw') return drawCard(state);
  return change(state);
}

// Decide and apply in one go. Returns { state, action }; action.card is the last card played.
export function botMove(state, rng = Math.random, persona = 'steady') {
  const d = botDecide(state, persona, rng);
  return { state: applyDecision(state, d, rng), action: { ...d, card: d.cards?.[d.cards.length - 1] } };
}
