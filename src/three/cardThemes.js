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
  2(c, R) { // EVENT HORIZON: black hole with a glowing accretion disc
    c.fillStyle = grad(c, [[0, '#05010e'], [0.5, '#170630'], [1, '#05010e']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(${200 + R() * 55 | 0},${180 + R() * 75 | 0},255,${0.2 + R() * 0.8})`; c.fillRect(R() * W, R() * H, R() < 0.1 ? 2 : 1, R() < 0.1 ? 2 : 1); }
    const cx = W / 2, cy = H * 0.46;
    c.save(); c.translate(cx, cy); c.rotate(-0.18);
    // back half of the disc (lensed above the hole)
    for (let i = 0; i < 26; i++) { const r = 60 + i * 2.6; c.strokeStyle = `hsla(${280 - i * 4},100%,${78 - i * 1.6}%,${0.5 - i * 0.015})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, 0, r * 1.25, r * 0.55, 0, Math.PI, Math.PI * 2); c.stroke(); }
    c.restore();
    const g = c.createRadialGradient(cx, cy, 30, cx, cy, 70); g.addColorStop(0, 'rgba(255,230,255,0)'); g.addColorStop(0.55, 'rgba(255,230,255,.95)'); g.addColorStop(0.7, 'rgba(190,120,255,.6)'); g.addColorStop(1, 'rgba(120,40,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 70, 0, 6.3); c.fill();
    c.fillStyle = '#000'; c.beginPath(); c.arc(cx, cy, 40, 0, 6.3); c.fill();
    c.save(); c.translate(cx, cy); c.rotate(-0.18);
    for (let i = 0; i < 26; i++) { const r = 60 + i * 2.6; c.strokeStyle = `hsla(${300 - i * 5},100%,${82 - i * 1.6}%,${0.75 - i * 0.022})`; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, 0, r * 1.25, r * 0.22, 0, 0, Math.PI); c.stroke(); }
    c.restore();
  },
  3(c, R) { // PHANTOM: misty graveyard with drifting ghosts
    c.fillStyle = grad(c, [[0, '#0a1c22'], [0.6, '#24474c'], [1, '#6a8c88']]); c.fillRect(0, 0, W, H);
    const mg = c.createRadialGradient(W * 0.72, H * 0.2, 5, W * 0.72, H * 0.2, 60); mg.addColorStop(0, '#f4fffb'); mg.addColorStop(0.45, '#cfeee6'); mg.addColorStop(1, 'rgba(200,240,230,0)'); c.fillStyle = mg; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(210,240,235,${0.08 + R() * 0.08})`; c.beginPath(); c.ellipse(R() * W, H * (0.5 + R() * 0.4), 120, 18, 0, 0, 6.3); c.fill(); }
    c.fillStyle = '#071216';
    for (let i = 0; i < 6; i++) { const x = 14 + i * 44 + R() * 10, h = 30 + R() * 26, w = 22 + R() * 8; c.beginPath(); c.moveTo(x, H); c.lineTo(x, H - h); c.arc(x + w / 2, H - h, w / 2, Math.PI, 0); c.lineTo(x + w, H); c.fill(); }
    c.fillRect(0, H - 18, W, 18); for (let x = 4; x < W; x += 12) { c.fillRect(x, H - 64, 3, 50); c.beginPath(); c.moveTo(x - 2, H - 64); c.lineTo(x + 1.5, H - 72); c.lineTo(x + 5, H - 64); c.fill(); } c.fillRect(0, H - 56, W, 3);
    const ghost = (x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(235,255,250,.82)'; c.shadowColor = '#8affe8'; c.shadowBlur = 18; c.beginPath(); c.arc(0, 0, s, Math.PI, 0); c.lineTo(s, s * 1.6); for (let k = 0; k <= 6; k++) c.lineTo(s - (k / 6) * s * 2, s * 1.6 + (k % 2 ? -s * 0.3 : 0)); c.closePath(); c.fill(); c.shadowBlur = 0; c.fillStyle = '#0a1a24'; c.beginPath(); c.ellipse(-s * 0.35, -s * 0.1, s * 0.16, s * 0.26, 0, 0, 6.3); c.ellipse(s * 0.35, -s * 0.1, s * 0.16, s * 0.26, 0, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(0, s * 0.45, s * 0.14, s * 0.22, 0, 0, 6.3); c.fill(); c.restore(); };
    ghost(W * 0.32, H * 0.42, 34, -0.15); ghost(W * 0.7, H * 0.56, 22, 0.2); ghost(W * 0.18, H * 0.68, 15, 0.1);
  },
  4(c, R) { // BLOOD MOON: crimson night, dead trees, bats
    c.fillStyle = grad(c, [[0, '#1a0206'], [0.55, '#6a0a12'], [1, '#2a0408']]); c.fillRect(0, 0, W, H);
    const mx = W / 2, my = H * 0.36, mr = 72;
    const halo = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 2); halo.addColorStop(0, 'rgba(255,60,40,.55)'); halo.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = halo; c.fillRect(0, 0, W, H);
    const mg = c.createRadialGradient(mx - 20, my - 20, 8, mx, my, mr); mg.addColorStop(0, '#ff9a7a'); mg.addColorStop(0.6, '#d0281a'); mg.addColorStop(1, '#6a0608'); c.fillStyle = mg; c.beginPath(); c.arc(mx, my, mr, 0, 6.3); c.fill();
    for (let i = 0; i < 12; i++) { const a = R() * 6.3, d = R() * mr * 0.8; c.fillStyle = `rgba(90,0,0,${0.2 + R() * 0.25})`; c.beginPath(); c.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, 4 + R() * 12, 0, 6.3); c.fill(); }
    c.strokeStyle = '#0a0103'; c.fillStyle = '#0a0103'; c.lineCap = 'round';
    const br = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); if (d > 0) { br(x2, y2, a - 0.35 - R() * 0.4, l * 0.72, w * 0.65, d - 1); br(x2, y2, a + 0.3 + R() * 0.4, l * 0.7, w * 0.65, d - 1); } };
    br(30, H, -Math.PI / 2 + 0.1, 70, 9, 5); br(W - 30, H, -Math.PI / 2 - 0.12, 80, 10, 5);
    c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, H - 22 - Math.sin(x * 0.05) * 8); c.lineTo(W, H); c.fill();
    const bat = (x, y, s) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.5, y - s * 0.6, x - s * 1.4, y - s * 0.2); c.quadraticCurveTo(x - s * 1.0, y, x - s * 0.9, y + s * 0.3); c.quadraticCurveTo(x - s * 0.5, y + s * 0.05, x, y + s * 0.35); c.quadraticCurveTo(x + s * 0.5, y + s * 0.05, x + s * 0.9, y + s * 0.3); c.quadraticCurveTo(x + s, y, x + s * 1.4, y - s * 0.2); c.quadraticCurveTo(x + s * 0.5, y - s * 0.6, x, y); c.fill(); };
    for (let i = 0; i < 7; i++) bat(30 + R() * (W - 60), 30 + R() * H * 0.5, 7 + R() * 9);
  },
  5(c, R) { // TOXIC: glowing hazard sign over bubbling ooze
    c.fillStyle = grad(c, [[0, '#0c1404'], [0.6, '#1e3008'], [1, '#3a5a0a']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { const x = 20 + R() * (W - 40), l = 30 + R() * 70; c.fillStyle = 'rgba(150,255,40,.75)'; c.beginPath(); c.moveTo(x - 6, 0); c.lineTo(x + 6, 0); c.lineTo(x + 3, l); c.arc(x, l, 4, 0, Math.PI); c.closePath(); c.fill(); }
    const cx = W / 2, cy = H * 0.44;
    const gl = c.createRadialGradient(cx, cy, 10, cx, cy, 110); gl.addColorStop(0, 'rgba(190,255,60,.55)'); gl.addColorStop(1, 'rgba(190,255,60,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c8ff3a'; c.shadowColor = '#a8ff3a'; c.shadowBlur = 20;
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; c.beginPath(); c.moveTo(cx + Math.cos(a - 0.5) * 22, cy + Math.sin(a - 0.5) * 22); c.arc(cx, cy, 70, a - 0.5, a + 0.5); c.arc(cx, cy, 22, a + 0.5, a - 0.5, true); c.fill(); }
    c.beginPath(); c.arc(cx, cy, 14, 0, 6.3); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = '#c8ff3a'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, 84, 0, 6.3); c.stroke();
    c.fillStyle = grad(c, [[0, '#9aff2a'], [1, '#3a8a0a']], 0, H - 70, 0, H); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, H - 52 - Math.sin(x * 0.07) * 7 - Math.sin(x * 0.19) * 4); c.lineTo(W, H); c.fill();
    for (let i = 0; i < 16; i++) { const x = R() * W, y = H - 30 - R() * 80, r = 3 + R() * 9; c.strokeStyle = 'rgba(210,255,120,.85)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - r * 0.4, y - r * 0.5, 2, 2); }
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

function gear(c, x, y, r, teeth, col1, col2, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = grad(c, [[0, col1], [1, col2]], -r, -r, r, r); c.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.82 : r; const a2 = a + Math.PI / teeth * 0.5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); c.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); }
  c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,35,10,.7)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(40,22,6,.85)'; c.beginPath(); c.arc(0, 0, r * 0.28, 0, 6.3); c.fill();
  c.strokeStyle = 'rgba(255,230,160,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 0.55, 0, 6.3); c.stroke();
  c.restore();
}
function petal5(c, x, y, r, col, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col;
  for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.38, r * 0.55, 0, 0, 6.3); c.fill(); }
  c.fillStyle = '#ffd6e4'; c.beginPath(); c.arc(0, 0, r * 0.18, 0, 6.3); c.fill(); c.restore();
}
function jelly(c, x, y, r, col1, col2, R) {
  c.save(); c.shadowColor = col1; c.shadowBlur = 22;
  c.fillStyle = grad(c, [[0, col1], [1, col2]], x, y - r, x, y + r * 0.2); c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.quadraticCurveTo(x, y + r * 0.45, x - r, y); c.fill();
  c.lineWidth = 2.2; c.strokeStyle = col1; c.shadowBlur = 10;
  for (let i = 0; i < 6; i++) { const tx = x - r * 0.8 + i * (r * 1.6 / 5); c.beginPath(); c.moveTo(tx, y + 6); c.bezierCurveTo(tx + (R() - 0.5) * 30, y + r, tx - (R() - 0.5) * 30, y + r * 1.7, tx + (R() - 0.5) * 24, y + r * 2.3); c.stroke(); }
  c.restore();
}
function tree(c, x, base, h, col) { c.fillStyle = col; c.fillRect(x - h * 0.04, base - h, h * 0.08, h); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x, base - h * (0.95 - i * 0.14), h * (0.22 + i * 0.04), h * 0.13, 0, 0, 6.3); c.fill(); } }

Object.assign(ART, {
  6(c, R) { // DEEP SEA
    c.fillStyle = grad(c, [[0, '#04557a'], [0.45, '#012a4a'], [1, '#00070f']]); c.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(120,220,255,.1)'; c.beginPath(); c.moveTo(30 + i * 50, 0); c.lineTo(60 + i * 50, 0); c.lineTo(i * 50 - 40, H); c.lineTo(i * 50 - 80, H); c.fill(); } c.restore();
    jelly(c, 70, 110, 34, '#ff6ad5', 'rgba(120,40,200,.5)', R); jelly(c, 190, 190, 26, '#4dfff0', 'rgba(20,100,200,.5)', R); jelly(c, 150, 60, 18, '#b58bff', 'rgba(60,40,160,.5)', R);
    c.strokeStyle = 'rgba(190,240,255,.7)'; c.lineWidth = 1.5; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(R() * W, R() * H, 2 + R() * 7, 0, 6.3); c.stroke(); }
    c.fillStyle = '#00070f'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 14) c.lineTo(x, H - 36 - R() * 40); c.lineTo(W, H); c.fill();
  },
  7(c, R) { // CRYSTAL CAVE
    c.fillStyle = grad(c, [[0, '#14062e'], [1, '#3a1466']]); c.fillRect(0, 0, W, H);
    const cols = [['#7dffe9', '#0aa'], ['#ff7ad9', '#a0a'], ['#a98bff', '#52c'], ['#7db6ff', '#26a']];
    for (let i = 0; i < 9; i++) { const [a, b] = cols[i % 4]; crystal(c, 10 + i * 30 + R() * 10, H + 8, 16 + R() * 12, 90 + R() * 130, (R() - 0.5) * 0.7, a, b); }
    c.save(); c.translate(0, 0); c.scale(1, -1); c.translate(0, -2); for (let i = 0; i < 6; i++) { const [a, b] = cols[(i + 1) % 4]; crystal(c, 20 + i * 45 + R() * 10, 0, 12 + R() * 8, 40 + R() * 60, (R() - 0.5) * 0.4, a, b); } c.restore();
  },
  8(c, R) { // SPIRIT FOREST
    c.fillStyle = grad(c, [[0, '#031a1a'], [0.6, '#0b3b33'], [1, '#021210']]); c.fillRect(0, 0, W, H);
    for (const [col, n, hh] of [['rgba(5,40,40,.6)', 6, 200], ['rgba(3,28,28,.8)', 5, 250], ['#020f0f', 4, 310]]) for (let i = 0; i < n; i++) tree(c, (i + R() * 0.6) * (W / n) + 10, H, hh * (0.8 + R() * 0.4), col);
    for (let i = 0; i < 6; i++) { const x = 20 + R() * 216, y = H - 24 - R() * 36, r = 8 + R() * 10; c.fillStyle = '#103'; c.fillRect(x - 2, y, 4, 22); c.fillStyle = grad(c, [[0, '#aaffee'], [1, '#12c4b0']], x, y - r, x, y); c.shadowColor = '#5ffcd8'; c.shadowBlur = 18; c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, Math.PI, 0); c.fill(); c.shadowBlur = 0; }
  },
  9(c, R) { // MOONLIGHT
    c.fillStyle = grad(c, [[0, '#050b24'], [1, '#27407a']]); c.fillRect(0, 0, W, H);
    c.fillStyle = grad(c, [[0, '#ffffff'], [1, '#bcd0f0']], 100, 60, 180, 160); c.shadowColor = '#cfe0ff'; c.shadowBlur = 50; c.beginPath(); c.arc(W / 2, 120, 62, 0, 6.3); c.fill(); c.shadowBlur = 0;
    for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(150,170,210,${0.25 + R() * 0.25})`; c.beginPath(); c.arc(W / 2 + (R() - 0.5) * 100, 120 + (R() - 0.5) * 100, 5 + R() * 11, 0, 6.3); c.fill(); }
    for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(120,140,190,${0.35 - i * 0.05})`; c.beginPath(); c.ellipse(40 + i * 70, 150 + i * 28, 70, 14, 0, 0, 6.3); c.fill(); }
    c.fillStyle = '#060a1c'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, H - 70 - Math.abs(Math.sin(x * 0.03)) * 60); c.lineTo(W, H); c.fill();
    for (let i = 0; i < 9; i++) { const x = 8 + i * 30, h = 30 + R() * 36; c.beginPath(); c.moveTo(x, H - 50); c.lineTo(x - 11, H - 50); c.lineTo(x, H - 50 - h); c.lineTo(x + 11, H - 50); c.fill(); }
  },
  10(c, R) { // CLOCKWORK
    c.fillStyle = grad(c, [[0, '#3a2410'], [1, '#8a5a24']]); c.fillRect(0, 0, W, H);
    gear(c, 70, 90, 70, 14, '#ffe0a0', '#a06a2a', 0.2); gear(c, 200, 150, 52, 11, '#ffd48a', '#8a5a24', 0.5); gear(c, 60, 260, 56, 12, '#f2c880', '#7a4e1e', 0.1); gear(c, 190, 300, 66, 13, '#ffe0a0', '#9a6228', 0.3); gear(c, 128, 190, 40, 9, '#ffd070', '#8a5a24', 0.7);
    c.strokeStyle = 'rgba(255,230,160,.55)'; c.lineWidth = 3; for (const r of [30, 46]) { c.beginPath(); c.arc(128, 190, r, 0, 6.3); c.stroke(); }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,235,180,.8)'; c.beginPath(); c.arc(10 + R() * 236, 10 + R() * 338, 1.8, 0, 6.3); c.fill(); }
  },
  95(c, R) { // DESERT SUNSET
    c.fillStyle = grad(c, [[0, '#2a0f4a'], [0.4, '#d4486a'], [0.7, '#ff9a3a'], [1, '#ffe08a']]); c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff3b0'; c.shadowColor = '#ffcf6a'; c.shadowBlur = 60; c.beginPath(); c.arc(W / 2, H * 0.55, 54, 0, 6.3); c.fill(); c.shadowBlur = 0;
    for (const [col, y0, amp] of [['#8a3a3a', 0.62, 30], ['#5a2236', 0.72, 40], ['#2a1020', 0.84, 36]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, H * y0 + Math.sin(x * 0.02 + y0 * 9) * amp); c.lineTo(W, H); c.fill(); }
    c.fillStyle = '#1a0a14'; c.fillRect(48, H - 130, 9, 60); c.fillRect(34, H - 112, 12, 7); c.fillRect(34, H - 124, 7, 19); c.fillRect(57, H - 104, 12, 7); c.fillRect(62, H - 118, 7, 21);
    c.strokeStyle = '#2a1020'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = 150 + i * 18, y = 70 + (i % 2) * 14; c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x, y - 7, x + 8, y); c.stroke(); }
  },
  96(c, R) { // SAKURA
    c.fillStyle = grad(c, [[0, '#ffd6e8'], [1, '#d96aa0']]); c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(200, 70, 34, 0, 6.3); c.fill();
    c.strokeStyle = '#3a1a28'; c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(-10, 300); c.bezierCurveTo(60, 230, 120, 250, 200, 150); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(100, 245); c.bezierCurveTo(130, 200, 150, 190, 150, 130); c.stroke(); c.beginPath(); c.moveTo(60, 270); c.bezierCurveTo(60, 220, 40, 200, 30, 170); c.stroke();
    for (let i = 0; i < 46; i++) { const t = R(); const x = t < 0.5 ? R() * 220 : 80 + R() * 170, y = 120 + R() * 190 - (x * 0.3); petal5(c, x, Math.max(30, y), 9 + R() * 11, `rgba(255,${170 + R() * 50 | 0},${200 + R() * 40 | 0},.95)`, R() * 6); }
  },
  97(c, R) { // SYNTHWAVE
    c.fillStyle = grad(c, [[0, '#12012e'], [0.55, '#6a1a8a'], [0.62, '#ff3ea5'], [1, '#12012e']]); c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.arc(W / 2, H * 0.4, 78, 0, 6.3); c.clip(); c.fillStyle = grad(c, [[0, '#ffe45e'], [1, '#ff3ea5']], 0, H * 0.4 - 78, 0, H * 0.4 + 78); c.fillRect(0, 0, W, H);
    c.fillStyle = '#6a1a8a'; for (let i = 0; i < 7; i++) c.fillRect(0, H * 0.4 + 6 + i * 11, W, 2 + i * 1.1); c.restore();
    c.fillStyle = '#0b0120'; c.fillRect(0, H * 0.62, W, H); c.strokeStyle = '#37e6ff'; c.shadowColor = '#37e6ff'; c.shadowBlur = 8; c.lineWidth = 1.5;
    for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(W / 2 + i * 12, H * 0.62); c.lineTo(W / 2 + i * 70, H); c.stroke(); }
    for (let i = 0; i < 9; i++) { const y = H * 0.62 + Math.pow(i / 8, 2) * (H * 0.38); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.shadowBlur = 0; c.fillStyle = '#12012e'; c.beginPath(); c.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += 20) c.lineTo(x, H * 0.62 - (x % 40 ? 26 : 50)); c.lineTo(W, H * 0.62); c.fill();
    stars(c, R, 40, H * 0.35, '255,200,255');
  },
  98(c, R) { // ROYAL
    c.fillStyle = grad(c, [[0, '#2a0a50'], [1, '#12042a']]); c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,215,110,.2)'; c.lineWidth = 1.5; for (let y = 0; y < H + 30; y += 38) for (let x = (y / 38 % 2) * 19; x < W + 30; x += 38) { c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 10, y); c.lineTo(x, y + 14); c.lineTo(x - 10, y); c.closePath(); c.stroke(); c.beginPath(); c.arc(x, y, 3, 0, 6.3); c.stroke(); }
    glow(c, W / 2, 110, 120, 'rgba(255,200,80,1)', 0.45);
    const gold = grad(c, [[0, '#fff2a8'], [0.5, '#e8a800'], [1, '#8a5a00']], 60, 60, 200, 170);
    c.fillStyle = gold; c.shadowColor = '#ffcf4a'; c.shadowBlur = 20; c.beginPath(); c.moveTo(58, 160); c.lineTo(50, 78); c.lineTo(92, 112); c.lineTo(128, 60); c.lineTo(164, 112); c.lineTo(206, 78); c.lineTo(198, 160); c.closePath(); c.fill(); c.shadowBlur = 0;
    c.fillRect(58, 158, 140, 18); c.strokeStyle = '#8a5a00'; c.lineWidth = 2; c.strokeRect(58, 158, 140, 18);
    for (const [x, y, col] of [[128, 62, '#ff5a7a'], [50, 78, '#5ad2ff'], [206, 78, '#5aff9a'], [92, 114, '#ffe05a'], [164, 114, '#ffe05a']]) { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12; c.beginPath(); c.arc(x, y, 7, 0, 6.3); c.fill(); c.shadowBlur = 0; }
    for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff5a7a', '#5ad2ff', '#ffe05a'][i % 3]; c.beginPath(); c.arc(76 + i * 17, 167, 4, 0, 6.3); c.fill(); }
  },
  99(c, R) { // MATRIX
    c.fillStyle = grad(c, [[0, '#001a08'], [1, '#000a03']]); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) { const x = 6 + i * 11.5, head = R() * H, len = 70 + R() * 190; for (let j = 0; j < len; j += 9) { const a = 1 - j / len; c.fillStyle = `rgba(60,255,120,${a * (0.35 + R() * 0.4)})`; c.fillRect(x, head - j, 6, 6); } c.fillStyle = '#d6ffe0'; c.shadowColor = '#3cff78'; c.shadowBlur = 10; c.fillRect(x, head, 6, 7); c.shadowBlur = 0; }
    c.strokeStyle = 'rgba(60,255,120,.3)'; c.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const y = 40 + R() * 280, x = R() * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40, y); c.lineTo(x + 40, y + 30); c.lineTo(x + 70, y + 30); c.stroke(); c.beginPath(); c.arc(x + 70, y + 30, 3, 0, 6.3); c.stroke(); }
  },
});

const EXTRA = {
  1(c, R) { glow(c, W / 2, H * 0.42, 130, 'rgba(190,235,255,1)', 0.55); for (let i = 0; i < 26; i++) glow(c, R() * W, R() * H, 4 + R() * 9, 'rgba(255,255,255,1)', 0.7); stars(c, R, 60, H, '220,245,255'); },
  2(c, R) { glow(c, W / 2, H * 0.46, 120, 'rgba(170,90,255,1)', 0.35); for (let i = 0; i < 14; i++) glow(c, R() * W, R() * H, 2 + R() * 5, 'rgba(230,200,255,1)', 0.8); },
  3(c, R) { glow(c, W * 0.32, H * 0.42, 90, 'rgba(140,255,230,1)', 0.3); for (let i = 0; i < 12; i++) glow(c, R() * W, H * 0.4 + R() * H * 0.5, 3 + R() * 5, 'rgba(170,255,235,1)', 0.7); },
  4(c, R) { glow(c, W / 2, H * 0.36, 140, 'rgba(255,40,30,1)', 0.3); },
  5(c, R) { glow(c, W / 2, H * 0.44, 120, 'rgba(170,255,50,1)', 0.25); },
  100(c, R) { glow(c, W / 2, H * 0.42, 140, 'rgba(255,240,150,1)', 0.8); for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * H; glow(c, x, y, 5 + R() * 8, 'rgba(255,250,200,1)', 0.8); } },
  101(c, R) { glow(c, 140, H * 0.4, 130, 'rgba(150,170,255,1)', 0.6); glow(c, 150, 70, 60, 'rgba(255,255,255,1)', 0.7); stars(c, R, 25, H * 0.5, '200,210,255'); },
  102(c, R) { glow(c, W * 0.5, H * 0.95, 160, 'rgba(255,120,30,1)', 0.7); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,${160 + R() * 90 | 0},60,${R()})`; c.fillRect(R() * W, R() * H, 1.5, 1.5); } stars(c, R, 25, H * 0.5, '255,220,200'); },
  103(c, R) { glow(c, W / 2, H, 220, 'rgba(255,140,20,1)', 0.8); glow(c, W / 2, H * 0.7, 100, 'rgba(255,220,100,1)', 0.35); for (let i = 0; i < 50; i++) glow(c, R() * W, R() * H * 0.85, 2 + R() * 4, 'rgba(255,200,80,1)', 0.9); },
  104(c, R) { glow(c, W / 2, H / 2, 160, 'rgba(255,200,120,1)', 0.65); glow(c, W / 2, H / 2, 50, 'rgba(255,255,255,1)', 0.9); },
};


Object.assign(EXTRA, {
  6(c, R) { glow(c, W / 2, 20, 150, 'rgba(120,230,255,1)', 0.45); for (let i = 0; i < 30; i++) glow(c, R() * W, R() * H, 3 + R() * 6, 'rgba(180,255,255,1)', 0.5); },
  7(c, R) { glow(c, W / 2, H * 0.6, 140, 'rgba(180,120,255,1)', 0.45); for (let i = 0; i < 24; i++) glow(c, R() * W, R() * H, 3 + R() * 7, 'rgba(255,255,255,1)', 0.8); },
  8(c, R) { glow(c, W / 2, H * 0.5, 130, 'rgba(80,255,200,1)', 0.25); for (let i = 0; i < 24; i++) glow(c, R() * W, R() * H * 0.9, 3 + R() * 6, 'rgba(220,255,120,1)', 0.95); },
  9(c, R) { glow(c, W / 2, 120, 150, 'rgba(200,220,255,1)', 0.55); stars(c, R, 70, H * 0.55, '220,230,255'); },
  10(c, R) { glow(c, W / 2, H * 0.4, 150, 'rgba(255,200,100,1)', 0.45); },
  95(c, R) { glow(c, W / 2, H * 0.55, 160, 'rgba(255,200,100,1)', 0.6); },
  96(c, R) { glow(c, 200, 70, 90, 'rgba(255,255,255,1)', 0.6); },
  97(c, R) { glow(c, W / 2, H * 0.4, 130, 'rgba(255,100,200,1)', 0.55); },
  98(c, R) { stars(c, R, 40, H, '255,230,150'); },
  99(c, R) { glow(c, W / 2, H / 2, 140, 'rgba(60,255,120,1)', 0.2); },
});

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

// Floating particles shown on the card face: color, velocity (card heights per second), size (world units), count, wobble.
export const PFX = {
  1: { col: [0.9, 0.97, 1], vel: [0.02, -0.09], size: 0.012, n: 22, wob: 0.03 },
  2: { col: [0.8, 0.55, 1], vel: [0, 0.04], size: 0.011, n: 24, wob: 0.06 },
  3: { col: [0.75, 1, 0.95], vel: [0.02, 0.06], size: 0.012, n: 22, wob: 0.07 },
  4: { col: [1, 0.25, 0.2], vel: [0.01, -0.05], size: 0.011, n: 22, wob: 0.03 },
  5: { col: [0.65, 1, 0.25], vel: [0, 0.1], size: 0.012, n: 24, wob: 0.04 },
  6: { col: [0.6, 0.95, 1], vel: [0, 0.14], size: 0.014, n: 22, wob: 0.05 },
  7: { col: [0.85, 0.7, 1], vel: [0, 0.04], size: 0.011, n: 24, wob: 0.03 },
  8: { col: [0.85, 1, 0.45], vel: [0.01, 0.02], size: 0.012, n: 22, wob: 0.09 },
  9: { col: [0.85, 0.92, 1], vel: [0.01, 0.02], size: 0.009, n: 22, wob: 0.03 },
  10: { col: [1, 0.8, 0.45], vel: [0, 0.06], size: 0.011, n: 22, wob: 0.03 },
  95: { col: [1, 0.78, 0.4], vel: [0.18, 0.01], size: 0.009, n: 30, wob: 0.02 },
  96: { col: [1, 0.7, 0.85], vel: [-0.05, -0.1], size: 0.014, n: 22, wob: 0.07 },
  97: { col: [1, 0.4, 0.85], vel: [0, 0.1], size: 0.011, n: 22, wob: 0.02 },
  98: { col: [1, 0.85, 0.4], vel: [0, 0.05], size: 0.012, n: 24, wob: 0.03 },
  99: { col: [0.3, 1, 0.5], vel: [0, -0.3], size: 0.01, n: 26, wob: 0.0 },
  100: { col: [1, 0.85, 0.35], vel: [0, 0.07], size: 0.013, n: 26, wob: 0.04 },
  101: { col: [0.75, 0.85, 1], vel: [0.02, 0.0], size: 0.011, n: 22, wob: 0.14 },
  102: { col: [1, 0.55, 0.2], vel: [-0.08, -0.14], size: 0.012, n: 24, wob: 0.02 },
  103: { col: [1, 0.6, 0.15], vel: [0, 0.22], size: 0.012, n: 28, wob: 0.05 },
  104: { col: [1, 0.8, 0.45], vel: [0, 0.1], size: 0.013, n: 28, wob: 0.06 },
};
