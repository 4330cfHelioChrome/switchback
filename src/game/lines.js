// What each bot personality says about its own moves (shared by the local game and the online server).
export const LINES = {
  steady: { combo: ['Nice and tidy.', 'In order.'], reverse: ['Exactly ten.', 'By the book.'], draw: ['Hmm.', 'One more.'], spoil: ['Not so fast.'], win: ['Steady wins.'] },
  cautious: { combo: ['Oh! That worked.', 'Phew.'], reverse: ['Is that allowed? Yes.', 'Careful...'], draw: ['Better safe.', 'Just in case.'], spoil: ['Sorry!'], win: ['I... won?'] },
  aggro: { combo: ['COMBO!', 'Take that!', 'Boom!'], reverse: ['Backwards. Deal with it.'], draw: ['Ugh.', 'Whatever.'], spoil: ['Nope.'], win: ['Too easy!'] },
  trickster: { combo: ['Ta-da!', 'Magic.'], reverse: ['Surprise!', 'Hehe, reverse.', 'Did not see that coming?'], draw: ['All part of the plan.'], spoil: ['Oops, turned it around~', 'Not today!'], win: ['Gotcha!'] },
  chill: { combo: ['Oh nice, a combo.', 'Cool cool.'], reverse: ['Wait, that counts?', 'Lucky.'], draw: ['Eh.', 'Sure.'], spoil: ['Whoops.'], win: ['Oh hey, I won.'] },
};
export const pickLine = (persona, kind, rng = Math.random) => { const l = LINES[persona]?.[kind]; return l ? l[Math.floor(rng() * l.length)] : null; };
