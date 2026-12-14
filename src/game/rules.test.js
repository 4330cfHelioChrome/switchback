import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, isPlayable, canDraw, playCard, change, drawCard, HAND_SIZES, TOTAL_CARDS } from './rules.js';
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
