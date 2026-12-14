// Card look depends on distance from the middle (52/53):
// tier 0 = plain (near the middle) ... tier 4 = loud and unique (1-6, 99-104).
// Low side (1-52) is cool/blue, high side (53-104) is warm/red.
export function cardMeta(n) {
  const side = n <= 52 ? 'low' : 'high';
  const t = Math.abs(n - 52.5) / 51.5; // 0 (middle) .. 1 (edge)
  const tier = t < 0.22 ? 0 : t < 0.45 ? 1 : t < 0.7 ? 2 : t < 0.9 ? 3 : 4;
  const hue = side === 'low' ? Math.round(215 - t * 25) : Math.round(38 - t * 38);
  const glyph = ['', '', '✦', '★', side === 'low' ? '❄' : '♛'][tier];
  return { side, tier, hue, glyph };
}

export function cardInnerHTML(n) {
  const { glyph } = cardMeta(n);
  return (
    `<div class="face front"><span class="tl">${n}</span><span class="glyph">${glyph}</span>` +
    `<span class="mid">${n}</span><span class="br">${n}</span></div>` +
    `<div class="face back"><div class="emblem">SB</div></div>`
  );
}
