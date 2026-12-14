// Pixel-art particle sprites, hand-built procedurally (no external assets), drawn by one instanced
// billboard shader per kind (crisp NEAREST filtering, many sprites in a single draw call).
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const dot = (c, x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };

const DEFS = {
  snow: { fw: 15, fh: 15, frames: 6 },
  ember: { fw: 7, fh: 7, frames: 4 },
  coin: { fw: 14, fh: 14, frames: 6 },
  spark: { fw: 11, fh: 11, frames: 4 },
  flame: { fw: 20, fh: 32, frames: 4 },
  rain: { fw: 3, fh: 16, frames: 1 },
  ash: { fw: 8, fh: 8, frames: 4 },
  shard: { fw: 12, fh: 22, frames: 4 },
};

function drawSnow(c, f) {
  const R = mulberry(f * 17 + 3), len = 4 + (f % 3) * 1, branch = 2 + (f % 2) * 2;
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    for (let r = 0; r <= len + 2; r++) dot(c, Math.round(7 + Math.cos(a) * r), Math.round(7 + Math.sin(a) * r), r > len ? '#bfe6ff' : '#ffffff');
    for (const side of [-1, 1]) for (let r = 1; r <= (f % 2 ? 2 : 1); r++) {
      const ba = a + side * (Math.PI / 3);
      dot(c, Math.round(7 + Math.cos(a) * branch + Math.cos(ba) * r), Math.round(7 + Math.sin(a) * branch + Math.sin(ba) * r), '#dff3ff');
    }
  }
  dot(c, 7, 7, '#ffffff'); void R;
}
function drawEmber(c, f) {
  const R = mulberry(f * 7 + 1);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const d = Math.hypot(x - 3, y - 3) + (R() - 0.5) * 0.9;
    const col = d < 1.0 ? '#fff6c0' : d < 1.9 ? '#ffc23a' : d < 2.7 ? '#ff6a1a' : d < 3.3 ? '#b02a10' : null;
    if (col) dot(c, x, y, col);
  }
}
function drawCoin(c, f) {
  const w = [12, 10, 6, 2, 6, 10][f], cx = 7;
  for (let y = 1; y < 13; y++) {
    const yy = (y - 6.5) / 5.7, half = (w / 2) * Math.sqrt(Math.max(0, 1 - yy * yy));
    for (let x = Math.ceil(cx - half); x < Math.floor(cx + half); x++) {
      const edge = x === Math.ceil(cx - half) || x === Math.floor(cx + half) - 1 || y === 1 || y === 12;
      dot(c, x, y, edge ? '#a8740a' : (x + y) % 5 === 0 && w > 5 ? '#ffe680' : '#ffcf3a');
    }
  }
  if (w > 6) { for (let y = 5; y < 9; y++) dot(c, 6, y, '#b8860b'); dot(c, 8, 4, '#fff3b0'); dot(c, 4, 3, '#fff3b0'); }
}
function drawSpark(c, f) {
  const L = 2 + f, m = 5;
  for (let r = 0; r <= L; r++) {
    const col = r === 0 ? '#ffffff' : r < 3 ? '#fff0b0' : '#ffd24d';
    dot(c, m + r, m, col); dot(c, m - r, m, col); dot(c, m, m + r, col); dot(c, m, m - r, col);
  }
  dot(c, m + 1, m + 1, '#fff6d0'); dot(c, m - 1, m - 1, '#fff6d0'); dot(c, m + 1, m - 1, '#fff6d0'); dot(c, m - 1, m + 1, '#fff6d0');
}
function drawFlame(c, f) {
  const R = mulberry(f * 31 + 5), W = 20, H = 32;
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1); // 0 top .. 1 bottom
    const half = t < 0.7 ? Math.pow(t / 0.7, 0.85) * 7.5 : Math.sqrt(Math.max(0, 1 - (t - 0.7) / 0.3)) * 7.5;
    const sway = Math.sin(t * 6 + f * 1.7) * (1 - t) * 3;
    for (let x = 0; x < W; x++) {
      const dx = x - 9.5 - sway;
      const d = Math.abs(dx) / Math.max(0.5, half) + (R() - 0.5) * 0.35;
      if (d > 1) continue;
      const core = d + (1 - t) * 0.25;
      const col = core < 0.28 ? '#fffbe0' : core < 0.5 ? '#ffe36a' : core < 0.75 ? '#ff9a1f' : t < 0.25 ? '#c02510' : '#e8481a';
      dot(c, x, y, col);
    }
  }
}
function drawRain(c) { for (let y = 0; y < 16; y++) dot(c, 1, y, y < 4 ? '#7a95b8' : y < 12 ? '#cfe8ff' : '#ffffff'); }
function drawAsh(c, f) { const R = mulberry(f * 13 + 9); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5) + R() * 1.6; if (d < 3.6) dot(c, x, y, d < 2 ? '#8a8a8a' : '#4a4a4a'); } }
function drawShard(c, f) {
  const R = mulberry(f * 5 + 2);
  for (let y = 0; y < 22; y++) { const half = (1 - Math.abs(y - 11) / 11) * (3.5 + (f % 2)); for (let x = 0; x < 12; x++) { const dx = Math.abs(x - 5.5); if (dx <= half) dot(c, x, y, dx < half * 0.35 ? '#ffffff' : R() > 0.2 ? '#9fe3ff' : '#5fb6e8'); } }
}
const DRAW = { snow: drawSnow, ember: drawEmber, coin: drawCoin, spark: drawSpark, flame: drawFlame, rain: drawRain, ash: drawAsh, shard: drawShard };

export function makeAtlas(kind) {
  const d = DEFS[kind];
  const cv = document.createElement('canvas');
  cv.width = d.fw * d.frames; cv.height = d.fh;
  const ctx = cv.getContext('2d');
  for (let f = 0; f < d.frames; f++) { ctx.save(); ctx.translate(f * d.fw, 0); DRAW[kind](ctx, f); ctx.restore(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, ...d };
}

const VS = `
attribute vec3 aPos; attribute vec2 aSize; attribute float aFrame, aAlpha, aRot; attribute vec3 aTint;
varying vec2 vUv; varying float vA, vF; varying vec3 vT;
void main(){
  vUv = uv; vF = aFrame; vT = aTint;
  vec4 mv = viewMatrix * modelMatrix * vec4(aPos, 1.0);
  vA = aAlpha * smoothstep(0.7, 2.2, -mv.z); // fade sprites that pass close to the camera
  float c = cos(aRot), s = sin(aRot);
  vec2 p = position.xy * aSize; p = vec2(p.x*c - p.y*s, p.x*s + p.y*c);
  mv.xy += p;
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
uniform sampler2D uMap; uniform float uFrames;
varying vec2 vUv; varying float vA, vF; varying vec3 vT;
void main(){
  vec2 uv = vec2((floor(vF + 0.5) + vUv.x) / uFrames, vUv.y);
  vec4 c = texture2D(uMap, uv);
  if (c.a < 0.05 || vA < 0.01) discard;
  gl_FragColor = vec4(c.rgb * vT, c.a * vA);
}`;

export class PixelField {
  constructor(scene, kind, cap, { additive = false } = {}) {
    this.kind = kind; this.cap = cap; this.cursor = 0;
    const atlas = makeAtlas(kind);
    this.atlas = atlas;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    const mk = (n) => new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n).setUsage(THREE.DynamicDrawUsage);
    this.aPos = mk(3); this.aSize = mk(2); this.aFrame = mk(1); this.aAlpha = mk(1); this.aRot = mk(1); this.aTint = mk(3);
    g.setAttribute('aPos', this.aPos); g.setAttribute('aSize', this.aSize); g.setAttribute('aFrame', this.aFrame);
    g.setAttribute('aAlpha', this.aAlpha); g.setAttribute('aRot', this.aRot); g.setAttribute('aTint', this.aTint);
    g.instanceCount = cap;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uMap: { value: atlas.tex }, uFrames: { value: atlas.frames } },
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 450;
    scene.add(this.mesh);
    // simulation state
    this.p = new Float32Array(cap * 3); this.v = new Float32Array(cap * 3);
    this.life = new Float32Array(cap); this.max = new Float32Array(cap);
    this.size = new Float32Array(cap); this.rot = new Float32Array(cap); this.rotv = new Float32Array(cap);
    this.frame = new Float32Array(cap); this.fps = new Float32Array(cap);
    this.grav = new Float32Array(cap); this.drag = new Float32Array(cap);
    this.tint = new Float32Array(cap * 3);
    this.bounce = new Float32Array(cap);
    this.mesh.visible = false;
  }
  // size is in world units of the sprite's height; the width follows the sprite aspect ratio.
  spawn({ pos, vel = [0, 0, 0], life = 2, size = 0.12, rot = 0, rotv = 0, frame = null, fps = 0, gravity = 0, drag = 0, tint = [1, 1, 1], bounce = 0 }) {
    const i = this.cursor; this.cursor = (this.cursor + 1) % this.cap;
    this.p.set([pos.x ?? pos[0], pos.y ?? pos[1], pos.z ?? pos[2]], i * 3);
    this.v.set(vel, i * 3);
    this.life[i] = this.max[i] = life; this.size[i] = size; this.rot[i] = rot; this.rotv[i] = rotv;
    this.frame[i] = frame ?? Math.floor(Math.random() * this.atlas.frames); this.fps[i] = fps;
    this.grav[i] = gravity; this.drag[i] = drag; this.bounce[i] = bounce;
    this.tint.set(tint, i * 3);
    this.mesh.visible = true;
  }
  clear() { this.life.fill(0); this.aAlpha.array.fill(0); this.aAlpha.needsUpdate = true; this.mesh.visible = false; }
  update(dt) {
    if (!this.mesh.visible) return;
    const { atlas } = this; const asp = atlas.fw / atlas.fh;
    let alive = 0;
    for (let i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) { this.aAlpha.array[i] = 0; continue; }
      alive++;
      this.life[i] -= dt;
      const i3 = i * 3;
      this.v[i3 + 1] += this.grav[i] * dt;
      if (this.drag[i]) { const k = Math.exp(-this.drag[i] * dt); this.v[i3] *= k; this.v[i3 + 1] *= k; this.v[i3 + 2] *= k; }
      this.p[i3] += this.v[i3] * dt; this.p[i3 + 1] += this.v[i3 + 1] * dt; this.p[i3 + 2] += this.v[i3 + 2] * dt;
      if (this.bounce[i] && this.p[i3 + 1] < 0.03) { this.p[i3 + 1] = 0.03; this.v[i3 + 1] *= -this.bounce[i]; this.v[i3] *= 0.8; this.v[i3 + 2] *= 0.8; }
      this.rot[i] += this.rotv[i] * dt;
      const age = 1 - this.life[i] / this.max[i];
      const a = Math.min(1, age / 0.12, (1 - age) / 0.3);
      this.aPos.array.set([this.p[i3], this.p[i3 + 1], this.p[i3 + 2]], i3);
      this.aSize.array[i * 2] = this.size[i] * asp; this.aSize.array[i * 2 + 1] = this.size[i];
      this.aFrame.array[i] = (this.frame[i] + (this.fps[i] ? age * this.max[i] * this.fps[i] : 0)) % atlas.frames;
      this.aAlpha.array[i] = Math.max(0, a); this.aRot.array[i] = this.rot[i];
      this.aTint.array.set([this.tint[i3], this.tint[i3 + 1], this.tint[i3 + 2]], i3);
    }
    for (const at of [this.aPos, this.aSize, this.aFrame, this.aAlpha, this.aRot, this.aTint]) at.needsUpdate = true;
    if (!alive) this.mesh.visible = false;
  }
}
