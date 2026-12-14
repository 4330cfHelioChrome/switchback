// Procedural canvas textures (no image files): felt, wood, floor, fabric, ice, lava rock, coin.
import * as THREE from 'three';

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function make(size, draw, { repeat = [1, 1], srgb = true } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d'); draw(c, size, rng(size * 7 + 3));
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const cache = {};
const once = (k, f) => (cache[k] ||= f());

// light-grey base so the material colour still tints it
export const felt = () => once('felt', () => make(256, (c, S, R) => {
  c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const v = 170 + R() * 85; c.fillStyle = `rgba(${v},${v},${v},${0.25 + R() * 0.3})`; c.fillRect(R() * S, R() * S, 1 + R() * 2, 1); }
  c.strokeStyle = 'rgba(0,0,0,0.05)'; c.lineWidth = 1;
  for (let i = 0; i < S; i += 4) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, S); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(S, i); c.stroke(); }
}, { repeat: [7, 7] }));

export const wood = (rx = 10, ry = 1) => make(256, (c, S, R) => {
  c.fillStyle = '#c9b6a2'; c.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) { const v = 150 + Math.sin(y * 0.35 + R() * 0.6) * 25 + R() * 20; c.fillStyle = `rgba(${v},${v * 0.82},${v * 0.62},0.55)`; c.fillRect(0, y, S, 1); }
  for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S; c.strokeStyle = 'rgba(60,35,20,0.35)'; c.beginPath(); c.ellipse(x, y, 12 + R() * 20, 2 + R() * 3, 0, 0, 6.3); c.stroke(); }
}, { repeat: [rx, ry] });

export const floorTiles = () => once('floor', () => make(256, (c, S, R) => {
  c.fillStyle = '#9aa59f'; c.fillRect(0, 0, S, S);
  const n = 4, w = S / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 120 + R() * 50; c.fillStyle = `rgb(${v},${v + 6},${v})`; c.fillRect(x * w + 2, y * w + 2, w - 4, w - 4); }
  for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(0,0,0,${R() * 0.12})`; c.fillRect(R() * S, R() * S, 2, 2); }
}, { repeat: [14, 14] }));

// knit / woven cloth
export const fabric = (kind = 'knit') => once('fab' + kind, () => make(128, (c, S, R) => {
  c.fillStyle = '#e4e4e4'; c.fillRect(0, 0, S, S);
  if (kind === 'knit') {
    for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 8) { c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 1, y + 7); c.lineTo(x + 4, y + 1); c.lineTo(x + 7, y + 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x + 2, y + 6); c.lineTo(x + 4, y + 2); c.lineTo(x + 6, y + 6); c.stroke(); }
  } else {
    for (let i = 0; i < S; i += 3) { c.fillStyle = `rgba(0,0,0,${0.06 + R() * 0.1})`; c.fillRect(i, 0, 1, S); c.fillStyle = `rgba(255,255,255,${0.04 + R() * 0.08})`; c.fillRect(0, i, S, 1); }
  }
}, { repeat: [3, 3] }));

export const frost = () => once('frost', () => make(128, (c, S, R) => {
  const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#cfeaff'); g.addColorStop(1, '#ffffff');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  c.strokeStyle = 'rgba(120,190,240,0.5)'; c.lineWidth = 1;
  for (let i = 0; i < 22; i++) { let x = R() * S, y = R() * S, a = R() * 6.3; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 12; y += Math.sin(a) * 12; c.lineTo(x, y); } c.stroke(); }
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${R() * 0.7})`; c.fillRect(R() * S, R() * S, 1, 1); }
}, { repeat: [1, 1] }));

// dark rock with glowing cracks; the second texture is the emissive (cracks only)
export const lava = () => once('lava', () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const em = document.createElement('canvas'); em.width = em.height = 128;
  const c = cv.getContext('2d'), e = em.getContext('2d'), R = rng(77);
  c.fillStyle = '#3a2d28'; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) { const v = 30 + R() * 45; c.fillStyle = `rgb(${v + 10},${v},${v - 6})`; c.fillRect(R() * 128, R() * 128, 2 + R() * 3, 2 + R() * 3); }
  e.fillStyle = '#000'; e.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) { let x = R() * 128, y = R() * 128, a = R() * 6.3; e.strokeStyle = i % 2 ? '#ff7a1a' : '#ffc23a'; e.lineWidth = 1 + R() * 2; e.beginPath(); e.moveTo(x, y); for (let k = 0; k < 8; k++) { a += (R() - 0.5) * 1.6; x += Math.cos(a) * 14; y += Math.sin(a) * 14; e.lineTo(x, y); } e.stroke(); }
  const t = (cvs, srgb) => { const x = new THREE.CanvasTexture(cvs); x.wrapS = x.wrapT = THREE.RepeatWrapping; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
  return { map: t(cv, true), emissive: t(em, true) };
});

export const coinFace = () => once('coin', () => make(128, (c, S) => {
  c.fillStyle = '#ffd24a'; c.fillRect(0, 0, S, S);
  c.strokeStyle = '#b8860b'; c.lineWidth = 6; c.beginPath(); c.arc(S / 2, S / 2, S * 0.42, 0, 6.3); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(S / 2, S / 2, S * 0.34, 0, 6.3); c.stroke();
  c.fillStyle = '#b8860b'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', S / 2, S / 2 + 3);
}));
