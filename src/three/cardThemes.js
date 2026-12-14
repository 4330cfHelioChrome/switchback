// Theme art for the ten extreme cards (1-5, 100-104), painted on the card face behind the number.
// Each card shows the same world as its in-game cinematic, so the theme is readable before it is played.
const W = 256, H = 358;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const grad = (c, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };

function snowflake(c, x, y, r, col, w = 3) {
  c.save(); c.translate(x, y); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = w;
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.stroke();
    for (const k of [0.45, 0.7]) { c.beginPath(); c.moveTo(0, -r * k); c.lineTo(r * 0.22, -r * (k + 0.16)); c.moveTo(0, -r * k); c.lineTo(-r * 0.22, -r * (k + 0.16)); c.stroke(); }
  }
  c.restore();
}
function crystal(c, x, y, w, h, a, col1, col2) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = grad(c, [[0, col1], [1, col2]], -w, 0, w, -h);
  c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.7, -h * 0.7); c.lineTo(0, -h); c.lineTo(w * 0.7, -h * 0.7); c.lineTo(w, 0); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.moveTo(0, -h); c.lineTo(0, 0); c.moveTo(-w * 0.7, -h * 0.7); c.lineTo(0, 0); c.moveTo(w * 0.7, -h * 0.7); c.lineTo(0, 0); c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
  c.restore();
}
function bolt(c, x0, y0, x1, y1, R, col, glow, w) {
  const pts = [[x0, y0]]; const n = 9;
  for (let i = 1; i < n; i++) { const f = i / n; pts.push([x0 + (x1 - x0) * f + (R() - 0.5) * 70, y0 + (y1 - y0) * f]); }
  pts.push([x1, y1]);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.shadowColor = glow; c.shadowBlur = 24;
  c.strokeStyle = glow; c.lineWidth = w * 2.4; c.globalAlpha = 0.5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore();
}
function flame(c, x, base, w, h, col1, col2, R) {
  const g = grad(c, [[0, col1], [1, col2]], 0, base - h, 0, base);
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w, base);
  c.bezierCurveTo(x - w * 1.2, base - h * 0.4, x - w * 0.2 + (R() - 0.5) * 20, base - h * 0.55, x + (R() - 0.5) * 16, base - h);
  c.bezierCurveTo(x + w * 0.3, base - h * 0.55, x + w * 1.2, base - h * 0.4, x + w, base); c.closePath(); c.fill();
}

const ART = {
  1(c, R) { // ABSOLUTE ZERO: deep ice, giant snowflake, crystal spikes
    c.fillStyle = grad(c, [[0, '#06204a'], [0.55, '#2d7ec9'], [1, '#d8f4ff']]); c.fillRect(0, 0, W, H);
    snowflake(c, W / 2, H / 2, 112, 'rgba(230,248,255,.55)', 5);
    for (let i = 0; i < 9; i++) crystal(c, 20 + i * 27, H + 6, 14 + R() * 8, 40 + R() * 60, (R() - 0.5) * 0.4, 'rgba(255,255,255,.9)', 'rgba(120,200,255,.8)');
  },
  2(c, R) { // DEEP FREEZE: aurora over ice
    c.fillStyle = grad(c, [[0, '#02061a'], [1, '#0b2a4a']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.fillRect(R() * W, R() * H * 0.6, 1.5, 1.5); }
    for (const [y0, a, b] of [[90, '#2dffb0', '#00b4ff'], [150, '#b06bff', '#2dffb0'], [215, '#00e0ff', '#6a5cff']]) {
      c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.75;
      c.fillStyle = grad(c, [[0, 'transparent'], [0.5, a], [1, 'transparent']], 0, y0 - 50, 0, y0 + 50);
      c.beginPath(); c.moveTo(0, y0);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, y0 + Math.sin(x * 0.04 + y0) * 26);
      for (let x = W; x >= 0; x -= 8) c.lineTo(x, y0 + 60 + Math.sin(x * 0.05 + y0) * 18);
      c.closePath(); c.fill(); c.restore(); void b;
    }
    c.fillStyle = grad(c, [[0, '#cfeaff'], [1, '#ffffff']], 0, H - 60, 0, H); c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, H - 30 - R() * 26); c.lineTo(W, H); c.fill();
  },
  3(c, R) { // BLIZZARD: howling white-out
    c.fillStyle = grad(c, [[0, '#5b6c80'], [1, '#d7e2ee']], 0, 0, W, H); c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = R() * W * 1.3, y = R() * H, l = 20 + R() * 50; c.lineWidth = 1 + R() * 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - l, y + l * 0.35); c.stroke(); }
    for (let i = 0; i < 18; i++) snowflake(c, R() * W, R() * H, 6 + R() * 12, 'rgba(255,255,255,.9)', 1.6);
  },
  4(c, R) { // GLACIER: faceted ice wall
    c.fillStyle = grad(c, [[0, '#0a4a6e'], [1, '#6fe0ff']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      const x = R() * W, y = H * (0.3 + R() * 0.7), s = 40 + R() * 70;
      c.fillStyle = `rgba(${150 + R() * 100 | 0},${220 + R() * 35 | 0},255,${0.25 + R() * 0.35})`;
      c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.6, y + s * 0.3); c.lineTo(x - s * 0.5, y + s * 0.5); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.stroke();
    }
    for (let i = 0; i < 6; i++) crystal(c, 30 + i * 40, H + 4, 20, 90 + R() * 70, (R() - 0.5) * 0.3, 'rgba(230,250,255,.95)', 'rgba(60,190,240,.9)');
  },
  5(c, R) { // FROSTBITE: shattered ice
    c.fillStyle = grad(c, [[0, '#1b1650'], [1, '#6a8cff']], 0, 0, W, H); c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(235,245,255,.85)'; c.lineCap = 'round'; c.shadowColor = '#bcd4ff'; c.shadowBlur = 8;
    const crack = (x, y, a, l, w, d) => { if (d <= 0) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); crack(x2, y2, a + (R() - 0.5), l * 0.78, w * 0.8, d - 1); if (R() < 0.6) crack(x2, y2, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.5), l * 0.6, w * 0.6, d - 1); };
    for (let i = 0; i < 12; i++) crack(W / 2, H / 2, (i / 12) * 6.28 + R() * 0.3, 40 + R() * 20, 3, 4);
    c.shadowBlur = 0;
    for (let i = 0; i < 16; i++) { const x = R() * W, y = R() * H, s = 8 + R() * 22, a = R() * 6.28; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgba(200,225,255,${0.35 + R() * 0.5})`; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.35, 0); c.lineTo(0, s * 0.7); c.lineTo(-s * 0.35, 0); c.closePath(); c.fill(); c.restore(); }
  },
  100(c, R) { // GOLD RUSH: coins and rays
    c.fillStyle = grad(c, [[0, '#7a4a00'], [0.5, '#e8a800'], [1, '#fff0a0']]); c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H * 0.42); for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.fillStyle = 'rgba(255,255,200,.22)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -300); c.lineTo(14, -300); c.fill(); } c.restore();
    for (let i = 0; i < 20; i++) {
      const x = R() * W, y = R() * H, r = 12 + R() * 16, sq = 0.45 + R() * 0.55;
      c.save(); c.translate(x, y); c.rotate((R() - 0.5) * 1.2); c.scale(1, sq);
      c.fillStyle = grad(c, [[0, '#fff2a0'], [1, '#d99a00']], -r, -r, r, r); c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.fill();
      c.strokeStyle = '#8a5a00'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.68, 0, 6.3); c.stroke();
      c.fillStyle = '#8a5a00'; c.font = `900 ${r}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 1); c.restore();
    }
  },
  101(c, R) { // THUNDERSTRIKE: storm and bolt
    c.fillStyle = grad(c, [[0, '#0b0b2e'], [1, '#3a3f8a']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * 90, r = 40 + R() * 40; c.fillStyle = `rgba(${30 + R() * 30 | 0},${30 + R() * 30 | 0},${70 + R() * 30 | 0},.85)`; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
    bolt(c, 150, 70, 110, H - 20, R, '#ffffff', '#8fa4ff', 7); bolt(c, 120, 170, 40, H - 90, R, '#e8eeff', '#8fa4ff', 3.5); bolt(c, 135, 200, 220, H - 70, R, '#e8eeff', '#8fa4ff', 3.5);
    c.fillStyle = 'rgba(180,200,255,.18)'; c.fillRect(0, 0, W, H);
  },
  102(c, R) { // METEOR SHOWER: burning rocks
    c.fillStyle = grad(c, [[0, '#14040a'], [0.6, '#6a1a10'], [1, '#d4601a']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const x = 40 + R() * 200, y = 30 + R() * 250, l = 70 + R() * 80, r = 8 + R() * 10;
      c.save(); c.translate(x, y); c.rotate(0.9);
      c.fillStyle = grad(c, [[0, 'rgba(255,120,30,0)'], [1, 'rgba(255,200,90,.95)']], -l, 0, 0, 0); c.beginPath(); c.moveTo(-l, 0); c.lineTo(0, -r); c.lineTo(0, r); c.closePath(); c.fill();
      c.shadowColor = '#ff8a2a'; c.shadowBlur = 16; c.fillStyle = '#3a2418'; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.fill(); c.strokeStyle = '#ffb060'; c.lineWidth = 2; c.stroke(); c.restore();
    }
    for (let i = 0; i < 4; i++) { const x = 30 + R() * 200; c.fillStyle = 'rgba(20,8,4,.8)'; c.beginPath(); c.ellipse(x, H - 24 - R() * 20, 28 + R() * 14, 8, 0, 0, 6.3); c.fill(); c.strokeStyle = '#ff8a2a'; c.lineWidth = 2; c.stroke(); }
  },
  103(c, R) { // INFERNO: wall of fire
    c.fillStyle = grad(c, [[0, '#1a0000'], [0.5, '#7a1200'], [1, '#ff7a1a']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) flame(c, 15 + i * 28, H + 10, 26 + R() * 12, 160 + R() * 110, 'rgba(255,60,0,.9)', 'rgba(255,120,20,.9)', R);
    for (let i = 0; i < 8; i++) flame(c, 20 + i * 32 + R() * 10, H + 10, 18 + R() * 8, 100 + R() * 70, 'rgba(255,190,40,.95)', 'rgba(255,230,120,.95)', R);
    for (let i = 0; i < 6; i++) flame(c, 40 + i * 36, H + 10, 10, 60 + R() * 40, 'rgba(255,255,220,.95)', 'rgba(255,255,255,.95)', R);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,${150 + R() * 100 | 0},40,${0.4 + R() * 0.6})`; c.fillRect(R() * W, R() * H * 0.8, 2, 2); }
  },
  104(c, R) { // SUPERNOVA: exploding sun
    c.fillStyle = grad(c, [[0, '#050008'], [1, '#2a0a10']]); c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2);
    for (let i = 0; i < 28; i++) { c.rotate((Math.PI * 2) / 28); c.fillStyle = `rgba(255,${180 + (i % 3) * 25},90,${0.35 + (i % 2) * 0.25})`; c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, 0); c.lineTo(0, -(130 + (i % 4) * 30)); c.fill(); }
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 100); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#ffe9a0'); g.addColorStop(0.6, 'rgba(255,140,40,.8)'); g.addColorStop(1, 'rgba(255,60,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 100, 0, 6.3); c.fill();
    for (const r of [78, 110, 142]) { c.strokeStyle = 'rgba(255,220,160,.5)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0.3, 0, 6.3); c.stroke(); }
    c.restore();
    for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(255,255,255,${R()})`; c.fillRect(R() * W, R() * H, 1.5, 1.5); }
  },
};

export const hasTheme = (n) => !!ART[n];

// additive soft light
function glow(c, x, y, r, col, a = 0.6) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function stars(c, R, n, ymax = H, col = '255,255,255') {
  for (let i = 0; i < n; i++) { const x = R() * W, y = R() * ymax, s = R(); c.fillStyle = `rgba(${col},${0.35 + s * 0.65})`; c.fillRect(x, y, 1 + s * 1.5, 1 + s * 1.5); if (s > 0.9) glow(c, x, y, 9, `rgba(${col},1)`, 0.6); }
}
// extra depth per theme, drawn after the base art
const EXTRA = {
  1(c, R) { glow(c, W / 2, H * 0.42, 130, 'rgba(190,235,255,1)', 0.55); for (let i = 0; i < 26; i++) glow(c, R() * W, R() * H, 4 + R() * 9, 'rgba(255,255,255,1)', 0.7); stars(c, R, 60, H, '220,245,255'); },
  2(c, R) { glow(c, W / 2, H * 0.28, 120, 'rgba(60,255,190,1)', 0.35); stars(c, R, 40, H * 0.5);
    c.fillStyle = '#04101e'; c.beginPath(); c.moveTo(0, H - 86); for (let x = 0; x <= W; x += 12) c.lineTo(x, H - 96 - Math.abs(Math.sin(x * 0.045 + 1)) * 54); c.lineTo(W, H - 86); c.fill(); },
  3(c, R) { glow(c, W * 0.2, H * 0.2, 150, 'rgba(255,255,255,1)', 0.5); for (let i = 0; i < 9; i++) glow(c, R() * W, R() * H, 16 + R() * 26, 'rgba(255,255,255,1)', 0.35);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.beginPath(); const y = 40 + i * 62; c.moveTo(-10, y); c.bezierCurveTo(W * 0.3, y - 40, W * 0.6, y + 50, W + 10, y - 20); c.stroke(); } },
  4(c, R) { glow(c, W * 0.7, H * 0.18, 140, 'rgba(210,250,255,1)', 0.6);
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(200,245,255,.12)'; c.beginPath(); c.moveTo(W * 0.65 + i * 10, 0); c.lineTo(W * 0.65 + i * 10 + 40, 0); c.lineTo(W * 0.1 + i * 50, H); c.lineTo(-30 + i * 50, H); c.fill(); } c.restore(); },
  5(c, R) { glow(c, W / 2, H / 2, 100, 'rgba(170,200,255,1)', 0.7);
    for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) { const g = c.createRadialGradient(x, y, 0, x, y, 120); g.addColorStop(0, 'rgba(235,245,255,.95)'); g.addColorStop(1, 'rgba(235,245,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    stars(c, R, 30, H, '200,225,255'); },
  100(c, R) { glow(c, W / 2, H * 0.42, 140, 'rgba(255,240,150,1)', 0.8); for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * H; glow(c, x, y, 5 + R() * 8, 'rgba(255,250,200,1)', 0.8); } },
  101(c, R) { glow(c, 140, H * 0.4, 130, 'rgba(150,170,255,1)', 0.6); glow(c, 150, 70, 60, 'rgba(255,255,255,1)', 0.7); stars(c, R, 25, H * 0.5, '200,210,255'); },
  102(c, R) { glow(c, W * 0.5, H * 0.95, 160, 'rgba(255,120,30,1)', 0.7); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,${160 + R() * 90 | 0},60,${R()})`; c.fillRect(R() * W, R() * H, 1.5, 1.5); } stars(c, R, 25, H * 0.5, '255,220,200'); },
  103(c, R) { glow(c, W / 2, H, 220, 'rgba(255,140,20,1)', 0.8); glow(c, W / 2, H * 0.7, 100, 'rgba(255,220,100,1)', 0.35); for (let i = 0; i < 50; i++) glow(c, R() * W, R() * H * 0.85, 2 + R() * 4, 'rgba(255,200,80,1)', 0.9); },
  104(c, R) { glow(c, W / 2, H / 2, 160, 'rgba(255,200,120,1)', 0.65); glow(c, W / 2, H / 2, 50, 'rgba(255,255,255,1)', 0.9); },
};

// shared polish: depth vignette, glossy sweep, grain and rim light
function polish(c, R) {
  c.save();
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  const gl = c.createLinearGradient(0, 0, W, H * 0.55); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(0.45, 'rgba(255,255,255,.05)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)');
  c.fillStyle = gl; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(0, H * 0.6); c.fill();
  for (let i = 0; i < 1400; i++) { const x = R() * W, y = R() * H; c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; c.fillRect(x, y, 1, 1); }
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.strokeRect(10, 10, W - 20, H - 20);
  c.restore();
}

// Paints the theme art inside the card (clip is applied by the caller). No text: the art alone says what the card is.
export function drawTheme(c, n) {
  const R = rng(n * 977 + 13);
  ART[n](c, R);
  EXTRA[n]?.(c, R);
  polish(c, R);
}
