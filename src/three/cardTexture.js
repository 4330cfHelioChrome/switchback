// Ornate, glittering card faces drawn on a canvas. Every card is unique:
// hue, motif, ray count, sparkle layout and ornaments all derive from the number.
// The closer to 52/53, the calmer (pearl); the closer to 1 / 104, the wilder (holographic).
import { hasTheme, drawTheme } from './cardThemes.js';
import { cardMeta } from '../game/cardStyle.js';

export const CARD_PX_W = 256;
export const CARD_PX_H = 358;
const W = CARD_PX_W, H = CARD_PX_H;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const hueOf = (n) => (n <= 52 ? 170 + (n - 1) * (90 / 51) : 48 - (n - 53) * (48 / 51));
const hsl = (h, s, l, a = 1) => `hsl(${Math.round(((h % 360) + 360) % 360)} ${s}% ${l}% / ${a})`;
const SUITS = ['●', '■', '▲', '◆', '≡', '✚', '❖', '◎'];

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.22;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

function motifPath(ctx, kind, cx, cy, s) {
  ctx.beginPath();
  switch (kind) {
    case 0: ctx.arc(cx, cy, s, 0, Math.PI * 2); break;
    case 1: ctx.rect(cx - s, cy - s, s * 2, s * 2); break;
    case 2: ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy + s * 0.8); ctx.lineTo(cx - s, cy + s * 0.8); ctx.closePath(); break;
    case 3: ctx.moveTo(cx, cy - s * 1.2); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s * 1.2); ctx.lineTo(cx - s, cy); ctx.closePath(); break;
    case 4: for (let i = -1; i <= 1; i++) ctx.rect(cx - s, cy + i * s * 0.7 - s * 0.17, s * 2, s * 0.34); break;
    case 5: ctx.rect(cx - s * 0.25, cy - s, s * 0.5, s * 2); ctx.rect(cx - s, cy - s * 0.25, s * 2, s * 0.5); break;
    case 6: for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? s * 0.5 : s * 1.1; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath(); break;
    default: for (let i = 0; i < 6; i++) { ctx.moveTo(cx + s, cy); ctx.arc(cx, cy, s * (1 - i * 0.16), 0, Math.PI * 2); } break;
  }
}

const SPOTS = {
  1: [[0.5, 0.5]],
  2: [[0.5, 0.26], [0.5, 0.74]],
  3: [[0.5, 0.24], [0.27, 0.74], [0.73, 0.74]],
};

function drawSimpleFace(ctx, n, tier) {
  // Calm cards near 52/53: flat paper, thin frame, just the number. Tier 1 adds a soft tint.
  const h = hueOf(n);
  ctx.clearRect(0, 0, W, H);
  rr(ctx, 0, 0, W, H, 22);
  ctx.fillStyle = tier === 0 ? '#f6f5f0' : hsl(h, 30, 95);
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = tier === 0 ? '#cfccc0' : hsl(h, 35, 62);
  rr(ctx, 5, 5, W - 10, H - 10, 18); ctx.stroke();
  if (tier === 1) {
    ctx.fillStyle = hsl(h, 40, 88);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 74, 0, Math.PI * 2); ctx.fill();
  }
  const ink = tier === 0 ? '#4a4a46' : hsl(h, 45, 30);
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 104px system-ui, sans-serif';
  ctx.fillText(String(n), W / 2, H / 2 + 4);
  ctx.font = '800 46px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(n), 22, 62);
  ctx.save(); ctx.translate(W - 22, H - 62); ctx.rotate(Math.PI); ctx.fillText(String(n), 0, 0); ctx.restore();
}

export function drawCardFace(ctx, n) {
  const { tier, t } = cardMeta(n);
  if (tier <= 1) return drawSimpleFace(ctx, n, tier);
  const R = rng(n * 7919 + 13);
  const h = hueOf(n);
  const h2 = h + 40 + (n % 5) * 22;
  const kind = n % 8;
  const count = 1 + (n % 3);
  const glow = [4, 8, 14, 22, 34, 50][tier];
  const rays = 10 + (n % 14);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  rr(ctx, 0, 0, W, H, 22); ctx.clip();

  // 1. base gradient
  const base = ctx.createLinearGradient(0, 0, W, H);
  if (tier === 0) { base.addColorStop(0, '#ffffff'); base.addColorStop(1, hsl(h, 25, 88)); }
  else if (tier === 1) { base.addColorStop(0, hsl(h, 55, 97)); base.addColorStop(1, hsl(h2, 60, 82)); }
  else if (tier === 2) { base.addColorStop(0, hsl(h, 80, 62)); base.addColorStop(1, hsl(h2, 85, 38)); }
  else if (tier === 3) { base.addColorStop(0, hsl(h, 70, 28)); base.addColorStop(1, hsl(h2, 75, 10)); }
  else if (tier === 4) { base.addColorStop(0, hsl(h, 90, 22)); base.addColorStop(0.5, '#10001f'); base.addColorStop(1, hsl(h2, 90, 18)); }
  else { base.addColorStop(0, hsl(h, 100, 30)); base.addColorStop(0.35, '#05000d'); base.addColorStop(0.65, '#12002a'); base.addColorStop(1, hsl(h2, 100, 28)); }
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);

  // 2. radiating rays + concentric rings
  const light = tier <= 1 ? hsl(h, 40, 70, 0.14) : hsl(h2, 100, 80, tier === 4 ? 0.22 : 0.16);
  ctx.fillStyle = light;
  for (let i = 0; i < rays; i += 2) {
    const a0 = (i / rays) * Math.PI * 2, a1 = ((i + 1) / rays) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(a0) * 400, H / 2 + Math.sin(a0) * 400); ctx.lineTo(W / 2 + Math.cos(a1) * 400, H / 2 + Math.sin(a1) * 400); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = tier <= 1 ? hsl(h, 30, 60, 0.25) : hsl(h2, 100, 85, 0.22);
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 7; i++) { ctx.beginPath(); ctx.arc(W / 2, H / 2, i * 24, 0, Math.PI * 2); ctx.stroke(); }

  if (tier >= 4) {
    const aura = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 210);
    aura.addColorStop(0, hsl(h2, 100, 80, tier === 5 ? 0.75 : 0.5)); aura.addColorStop(0.5, hsl(h, 100, 55, 0.25)); aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura; ctx.fillRect(0, 0, W, H);
  }
  if (tier === 5) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hsl(h2 + 120, 100, 70, 0.18);
    for (let i = 0; i < 16; i += 2) { const a0 = ((i + 0.5) / 16) * Math.PI * 2, a1 = ((i + 1.5) / 16) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(a0) * 420, H / 2 + Math.sin(a0) * 420); ctx.lineTo(W / 2 + Math.cos(a1) * 420, H / 2 + Math.sin(a1) * 420); ctx.closePath(); ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
  }

  // 3. motifs with glow + gradient fill
  const sizeBase = [0, 56, 56, 58, 62, 68][tier];
  if (tier >= 1) {
    const spots = tier === 1 ? SPOTS[1] : SPOTS[count];
    for (const [x, y] of spots) {
      const s = sizeBase * (spots.length === 1 ? 1.25 : 0.8);
      const g = ctx.createLinearGradient(x * W - s, y * H - s, x * W + s, y * H + s);
      g.addColorStop(0, hsl(h2, 100, tier === 3 || tier === 4 ? 78 : 88)); g.addColorStop(1, hsl(h, 95, tier <= 1 ? 62 : 52));
      ctx.save();
      ctx.shadowColor = hsl(h2, 100, 70); ctx.shadowBlur = glow;
      ctx.fillStyle = g; ctx.strokeStyle = g; ctx.lineWidth = s * 0.16;
      motifPath(ctx, kind, x * W, y * H, s);
      if (kind === 7) ctx.stroke(); else ctx.fill('evenodd');
      ctx.restore();
    }
  }

  // 4. sparkles (more of them the further from the middle)
  const sparkles = [3, 7, 12, 20, 34, 70][tier] + Math.round(t * 14);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < sparkles; i++) {
    star(ctx, 14 + R() * (W - 28), 14 + R() * (H - 28), 3 + R() * (3 + tier * 2), hsl(h2 + R() * 60, 100, 85, 0.5 + R() * 0.5));
  }
  ctx.globalCompositeOperation = 'source-over';

  // 5. holographic rainbow overlay (tier 3 faint, tier 4 strong)
  if (tier >= 3) {
    const hg = ctx.createLinearGradient(0, H, W, 0);
    ['#ff4d8d', '#ffd84d', '#4dff9d', '#4dc3ff', '#b04dff', '#ff4d8d'].forEach((c, i) => hg.addColorStop(i / 5, c));
    ctx.globalCompositeOperation = tier >= 4 ? 'overlay' : 'soft-light';
    ctx.globalAlpha = tier === 5 ? 0.9 : tier === 4 ? 0.7 : 0.35;
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // 6. glossy diagonal highlight
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.75, 0); ctx.lineTo(0, H * 0.55); ctx.closePath(); ctx.fill();
  ctx.restore();

  // 7. ornate frame
  const gold = ctx.createLinearGradient(0, 0, W, H);
  ['#fff3b0', '#d4a017', '#fff3b0', '#b8860b', '#ffe066'].forEach((c, i) => gold.addColorStop(i / 4, c));
  const silver = ctx.createLinearGradient(0, 0, W, H);
  ['#ffffff', '#9aa5b1', '#ffffff', '#c4ccd4'].forEach((c, i) => silver.addColorStop(i / 3, c));
  ctx.save();
  ctx.shadowColor = tier >= 2 ? hsl(h2, 100, 65) : 'transparent'; ctx.shadowBlur = glow;
  let frameStroke = tier === 0 ? silver : gold;
  if (tier === 5) { const rb = ctx.createLinearGradient(0, 0, W, H); ['#ff4d8d', '#ffd84d', '#4dff9d', '#4dc3ff', '#b04dff', '#ff4d8d'].forEach((c, i) => rb.addColorStop(i / 5, c)); frameStroke = rb; }
  ctx.strokeStyle = frameStroke; ctx.lineWidth = 5 + tier * 1.8;
  rr(ctx, 6, 6, W - 12, H - 12, 18); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = tier === 0 ? '#9aa5b199' : '#ffe9a8aa'; ctx.lineWidth = 1.5;
  rr(ctx, 16, 16, W - 32, H - 32, 12); ctx.stroke();
  for (const [x, y] of [[16, 16], [W - 16, 16], [16, H - 16], [W - 16, H - 16]]) {
    ctx.fillStyle = tier === 0 ? '#9aa5b1' : '#ffd96a';
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  }

  if (tier >= 4) {
    ctx.save();
    ctx.font = `${tier === 5 ? 54 : 40}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = hsl(h2, 100, 70); ctx.shadowBlur = glow; ctx.fillStyle = '#fff';
    ctx.fillText(cardMeta(n).glyph, W / 2, 50); ctx.fillText(cardMeta(n).glyph, W / 2, H - 50);
    ctx.restore();
  }

  // 7b. the ten extreme cards show their cinematic theme
  if (hasTheme(n)) {
    ctx.save(); rr(ctx, 7, 7, W - 14, H - 14, 17); ctx.clip();
    drawTheme(ctx, n);
    ctx.restore();
  }

  // 8. number: big, gradient-filled, outlined, glowing
  const dark = tier <= 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const size = tier === 0 ? 100 : tier === 5 ? 132 : 116;
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  const ng = ctx.createLinearGradient(0, H / 2 - size / 2, 0, H / 2 + size / 2);
  if (dark) { ng.addColorStop(0, hsl(h, 55, 38)); ng.addColorStop(1, hsl(h, 70, 20)); }
  else { ng.addColorStop(0, '#ffffff'); ng.addColorStop(0.5, '#ffe9a8'); ng.addColorStop(1, hsl(h2, 100, 70)); }
  ctx.save();
  ctx.shadowColor = dark ? 'rgba(255,255,255,.9)' : hsl(h2, 100, 60); ctx.shadowBlur = dark ? 6 : glow;
  ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.95)' : tier >= 3 ? 'rgba(10,0,25,.9)' : hsl(h, 80, 26, 0.9);
  ctx.strokeText(String(n), W / 2, H / 2 + 4);
  ctx.fillStyle = ng; ctx.fillText(String(n), W / 2, H / 2 + 4);
  ctx.restore();

  // 9. corner indices with suit symbol
  ctx.fillStyle = dark ? hsl(h, 60, 28) : '#fff6d6';
  ctx.font = '900 50px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = dark ? 'rgba(255,255,255,.85)' : 'rgba(10,0,25,.75)';
  ctx.strokeText(String(n), 22, 66); ctx.fillText(String(n), 22, 66);
  ctx.font = '24px system-ui, sans-serif'; ctx.fillText(SUITS[kind], 26, 94);
  ctx.save(); ctx.translate(W - 22, H - 66); ctx.rotate(Math.PI);
  ctx.font = '900 50px system-ui, sans-serif'; ctx.strokeText(String(n), 0, 0); ctx.fillText(String(n), 0, 0);
  ctx.font = '24px system-ui, sans-serif'; ctx.fillText(SUITS[kind], 4, 28); ctx.restore();
}

export function drawCardBack(ctx) {
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#8e1b32'); g.addColorStop(1, '#3d0716');
  rr(ctx, 0, 0, W, H, 22); ctx.fillStyle = g; ctx.fill();
  ctx.save(); rr(ctx, 0, 0, W, H, 22); ctx.clip();
  ctx.strokeStyle = 'rgba(255,217,106,.35)'; ctx.lineWidth = 1.5;
  for (let i = -H; i < W + H; i += 22) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + H, 0); ctx.stroke(); }
  ctx.restore();
  const gold = ctx.createLinearGradient(0, 0, W, H);
  ['#fff3b0', '#d4a017', '#fff3b0', '#b8860b'].forEach((c, i) => gold.addColorStop(i / 3, c));
  ctx.strokeStyle = gold; ctx.lineWidth = 8; rr(ctx, 8, 8, W - 16, H - 16, 16); ctx.stroke();
  ctx.save(); ctx.shadowColor = '#ffd96a'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 62, 0, Math.PI * 2); ctx.fillStyle = '#2a0510'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = gold; ctx.stroke(); ctx.restore();
  ctx.fillStyle = gold; ctx.font = '900 54px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('SB', W / 2, H / 2 + 3);
}

export function makeCardCanvas(n) {
  const c = document.createElement('canvas');
  const k = n && hasTheme(n) ? 2 : 1; // the ten themed cards are painted at double resolution for crisp art
  c.width = W * k; c.height = H * k;
  const ctx = c.getContext('2d');
  ctx.scale(k, k);
  if (n) drawCardFace(ctx, n); else drawCardBack(ctx);
  return c;
}
