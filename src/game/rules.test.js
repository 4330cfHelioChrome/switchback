import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, isPlayable, isReverse, canDraw, playCard, playCards, change, drawCard, nextRound, isMatchOver, playPoints, chainMult, HAND_SIZES, TOTAL_CARDS, ROUND_WIN_BONUS } from './rules.js';
import { botMove } from './bot.js';

const total = (s) => s.deck.length + 1 + s.hands.reduce((n, h) => n + h.length, 0);

test('setup: hand sizes and card conservation', () => {
  for (const n of [3, 4, 5, 6]) {
    const s = createGame(n);
    assert.equal(s.hands.length, n);
    s.hands.forEach((h) => assert.equal(h.length, HAND_SIZES[n]));
    assert.equal(total(s), TOTAL_CARDS);
  }
});

test('setup: direction from starting card', () => {
  for (let i = 0; i < 50; i++) {
    const s = createGame(4);
    assert.equal(s.direction, s.center <= 52 ? 'descending' : 'ascending');
  }
});

test('playing: strict comparison, equal not allowed', () => {
  const s = { ...createGame(3), center: 50, direction: 'ascending' };
  assert.equal(isPlayable(s, 51), true);
  assert.equal(isPlayable(s, 50), false);
  assert.equal(isPlayable(s, 49), false);
  assert.equal(isPlayable({ ...s, direction: 'descending' }, 49), true);
});

test('play: old center returns to deck, turn advances, cards conserved', () => {
  let s = { ...createGame(3), center: 10, direction: 'ascending' };
  s.hands[0] = [20, 30];
  s = playCard(s, 20);
  assert.equal(s.center, 20);
  assert.ok(s.deck.includes(10));
  assert.equal(s.turn, 1);
  assert.throws(() => playCard({ ...s, turn: 0 }, 5));
});

test('win: empty hand ends game', () => {
  let s = { ...createGame(3), center: 10, direction: 'ascending' };
  s.hands[0] = [20];
  s = playCard(s, 20);
  assert.equal(s.winner, 0);
});

test('change flips direction and skips turn', () => {
  const s = change({ ...createGame(3), direction: 'ascending' });
  assert.equal(s.direction, 'descending');
  assert.equal(s.turn, 1);
});

test('draw: +1 card, and not twice in a row', () => {
  let s = createGame(3);
  const before = s.hands[0].length;
  s = drawCard(s);
  assert.equal(s.hands[0].length, before + 1);
  s = { ...s, turn: 0 }; // back to the same player
  assert.equal(canDraw(s), false);
  assert.throws(() => drawCard(s));
  s = change(s); // change resets restriction
  s = { ...s, turn: 0 };
  assert.equal(canDraw(s), true);
});

test('play resets draw restriction', () => {
  let s = { ...createGame(3), center: 10, direction: 'ascending' };
  s.hands[0] = [20, 30];
  s = drawCard(s);
  s = { ...s, turn: 0 };
  s = playCard(s, 20);
  assert.equal(s.lastWasDraw[0], false);
});

test('draw impossible when deck empty', () => {
  const s = { ...createGame(3), deck: [] };
  assert.equal(canDraw(s), false);
  assert.throws(() => drawCard(s));
});

test('bots finish full games without errors and conserve cards', () => {
  for (let g = 0; g < 200; g++) {
    let s = createGame(3 + (g % 4));
    let moves = 0;
    while (s.winner === null && moves < 5000) {
      s = botMove(s).state;
      assert.equal(total(s), TOTAL_CARDS);
      moves++;
    }
    assert.ok(moves < 5000, 'game should terminate');
  }
});

// a fixed table: player 0 holds `hand`, the others hold a few far-away cards
const table = (hand, center, direction) => {
  const s = createGame(3);
  const others = [[100], [101]];
  return { ...s, hands: [hand, ...others], center, direction, deck: [1, 2, 3] };
};

test('reverse: exactly 10 against the direction, direction unchanged', () => {
  const s = table([40, 41, 60], 50, 'ascending');
  assert.equal(isReverse(s, 40), true);
  assert.equal(isPlayable(s, 40), true);
  assert.equal(isPlayable(s, 41), false);
  const n = playCard(s, 40);
  assert.equal(n.center, 40);
  assert.equal(n.direction, 'ascending');
  assert.equal(n.lastPlay.reverse, true);
  const d = table([60], 50, 'descending');
  assert.equal(isPlayable(d, 60), true);
  assert.equal(playCard(d, 60).direction, 'descending');
});

test('combo: consecutive cards in the direction, all in one turn', () => {
  const s = table([51, 52, 53, 70], 50, 'ascending');
  assert.throws(() => playCards(s, [51, 53]));
  assert.throws(() => playCards(s, [53, 52]));
  const n = playCards(s, [51, 52, 53]);
  assert.equal(n.center, 53);
  assert.deepEqual(n.hands[0], [70]);
  assert.equal(n.turn, 1);
  assert.equal(n.lastPlay.points, playPoints(3, false, 1));
  const d = playCards(table([49, 48, 10], 50, 'descending'), [49, 48]);
  assert.equal(d.center, 48);
  // combo after a reverse card
  const r = playCards(table([40, 41, 42, 99], 50, 'ascending'), [40, 41, 42]);
  assert.equal(r.center, 42);
  assert.equal(r.lastPlay.reverse, true);
});

test('combo: cards conserved', () => {
  const s = createGame(4);
  const t = { ...s, center: 50, direction: 'ascending', hands: [[51, 52, 53, ...s.hands[0].filter((c) => c < 50 || c > 53)].slice(0, 20), ...s.hands.slice(1)] };
  const before = t.deck.length + 1 + t.hands.flat().length;
  const n = playCards(t, [51, 52, 53]);
  assert.equal(n.deck.length + 1 + n.hands.flat().length, before);
});

test('chain: grows with own consecutive plays, resets on change or draw', () => {
  let s = table([51, 60, 70, 80], 50, 'ascending');
  s = playCard(s, 51); assert.equal(s.chain[0], 1);
  s = { ...s, turn: 0 }; s = playCard(s, 60); assert.equal(s.chain[0], 2);
  assert.equal(s.lastPlay.points, Math.round(1 * chainMult(2)));
  s = { ...s, turn: 0 }; s = change(s); assert.equal(s.chain[0], 0);
  assert.equal(chainMult(1), 1); assert.equal(chainMult(3), 2); assert.equal(chainMult(99), 3);
});

test('round end: winner bonus, leftover penalty, totals carried to the next round', () => {
  let s = { ...table([51], 50, 'ascending'), match: { round: 1, rounds: 2, totals: [0, 0, 0] } };
  s = playCard(s, 51);
  assert.equal(s.winner, 0);
  assert.equal(s.roundResult[0].bonus, ROUND_WIN_BONUS);
  assert.equal(s.roundResult[1].penalty, 1);
  assert.equal(s.match.totals[0], s.roundResult[0].total);
  assert.equal(isMatchOver(s), false);
  const r2 = nextRound(s);
  assert.equal(r2.match.round, 2);
  assert.deepEqual(r2.match.totals, s.match.totals);
  assert.equal(r2.winner, null);
  assert.equal(r2.deck.length + 1 + r2.hands.flat().length, TOTAL_CARDS);
  assert.equal(r2.turn, 1); // a different player starts each round
  const end = playCard({ ...table([51], 50, 'ascending'), match: r2.match }, 51);
  assert.equal(isMatchOver(end), true);
  assert.throws(() => nextRound(end));
});
