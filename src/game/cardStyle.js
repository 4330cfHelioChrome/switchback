// Card look depends on distance from the middle (52/53):
// tier 0 = calm (near the middle) ... tier 4 = wild (3-6, 99-102), tier 5 = mythic (1, 2, 103, 104).
// Low side (1-52) is cool/blue, high side (53-104) is warm/red.
export function cardMeta(n) {
  const side = n <= 52 ? 'low' : 'high';
  const t = Math.abs(n - 52.5) / 51.5; // 0 (middle) .. 1 (edge)
  const tier = t < 0.22 ? 0 : t < 0.45 ? 1 : t < 0.7 ? 2 : t < 0.9 ? 3 : t < 0.975 ? 4 : 5;
  const hue = side === 'low' ? Math.round(215 - t * 25) : Math.round(38 - t * 38);
  const crown = side === 'low' ? '❄' : '♛';
  const glyph = ['', '', '✦', '★', crown, crown][tier];
  return { side, tier, hue, glyph, t };
}

export function cardInnerHTML(n) {
  const { glyph } = cardMeta(n);
  return (
    `<div class="face front"><span class="tl">${n}</span><span class="glyph">${glyph}</span>` +
    `<span class="mid">${n}</span><span class="br">${n}</span></div>` +
    `<div class="face back"><div class="emblem">SB</div></div>`
  );
}

// Cards with a cinematic when played: 1-5 and 100-104 (full), 6-10 and 95-99 (shorter, lighter).
export const isShowcase = (n) => n <= 10 || n >= 95;
export const isMini = (n) => (n >= 6 && n <= 10) || (n >= 95 && n <= 99);
