import { isPlayable, canDraw, playCard, change, drawCard } from './rules.js';

// Simple bot: play the card closest to the center (keeps big jumps for later).
// If nothing fits: Draw 1 if allowed, otherwise Change.
// Returns { state, action } where action describes what happened (for the log).
export function botMove(state, rng = Math.random) {
  const hand = state.hands[state.turn];
  const playable = hand.filter((c) => isPlayable(state, c));
  if (playable.length > 0) {
    const card =
      state.direction === 'ascending' ? Math.min(...playable) : Math.max(...playable);
    return { state: playCard(state, card, rng), action: { type: 'play', card } };
  }
  if (canDraw(state)) return { state: drawCard(state), action: { type: 'draw' } };
  return { state: change(state), action: { type: 'change' } };
}
