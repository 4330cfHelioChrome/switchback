# SwitchBack Rules

Source of truth: behavior of `switchback-l2` (`server/server.js`). Items marked **(gap)** are known mismatches or missing behavior to fix.

## Overview

Turn-based shedding card game. Play cards onto a shared center pile. The first player to empty their hand wins.

## Players

- Max players: set by host (default 5).
- Spectators may join any room, including games in progress.
- Players cannot join once the game has started.

## Setup

1. Deck: every integer card from `1` to `T` (`T` = total cards, set by host, default 104). Each number appears once.
2. Shuffle the deck.
3. Deal 8 cards to each player (hands are sorted ascending).
4. Flip one card from the deck as the starting center card.
5. Direction (**ascending** or **descending**) is chosen at random.
6. Seat 1 (the first player in the room, normally the host) goes first. Turns pass in seat order.

## Turn

On your turn, do exactly one of:

### 1. Play a card

The card must be in your hand and legal for the current direction:

| Direction | Legal card |
| --- | --- |
| Ascending | `card > center` **or** `card == center - 10` |
| Descending | `card < center` **or** `card == center + 10` |

The played card becomes the new center card. The turn passes.

The "exactly 10 away" card is the **switchback**: it goes against the current direction.

### 2. Draw a card

Take one card from the deck into your hand. The turn passes. If the deck is empty, you cannot draw.

### 3. Change direction

Flip direction (ascending <-> descending). Announced to all players.
**(gap)** Server does not end the turn after this, so the player may still play or draw afterward, and may flip repeatedly for free. Intended cost is undecided.

### Pass

**(gap)** The README lists "Pass", but the server has no pass handler. Not currently possible.

## Winning

The first player whose hand reaches 0 cards wins; the game ends immediately.

## Known gaps

- No handling for a player with no legal play when the deck is empty (can be stuck).
- Disconnected players are removed; they cannot rejoin their seat. A disconnect mid-game does not adjust `turnIndex`.
- Kicked players are removed without adjusting state beyond the room list.
- No tie or stalemate rule.
- Rules above should be decided and finalized before changing the code.
