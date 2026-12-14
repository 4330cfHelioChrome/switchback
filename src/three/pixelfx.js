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
  snow: { fw: 21, fh: 21, frames: 6 },
  ember: { fw: 11, fh: 11, frames: 6 },
  coin: { fw: 16, fh: 16, frames: 8 },
  spark: { fw: 15, fh: 15, frames: 6 },
  flame: { fw: 24, fh: 40, frames: 6 },
  rain: { fw: 3, fh: 20, frames: 1 },
  ash: { fw: 10, fh: 10, frames: 4 },
  shard: { fw: 14, fh: 28, frames: 6 },
};
// per kind: soft glow halo strength + colour, twinkle amount, shrink over life, colour it cools toward
export const LOOK = {
  snow: { glow: 0.35, gc: [0.75, 0.9, 1], tw: 0.35, shrink: 0.2, cool: null },
  ember: { glow: 0.9, gc: [1, 0.55, 0.2], tw: 0.25, shrink: 0.75, cool: [1, 0.35, 0.15] },
  coin: { glow: 0.3, gc: [1, 0.85, 0.35], tw: 0.3, shrink: 0.1, cool: null },
  spark: { glow: 1.0, gc: [1, 0.9, 0.55], tw: 0.5, shrink: 0.7, cool: [1, 0.6, 0.3] },
  flame: { glow: 0.55, gc: [1, 0.5, 0.15], tw: 0.1, shrink: 0.55, cool: [0.9, 0.3, 0.15] },
  rain: { glow: 0, gc: [1, 1, 1], tw: 0, shrink: 0, cool: null },
  ash: { glow: 0.12, gc: [1, 0.5, 0.2], tw: 0, shrink: 0.3, cool: null },
  shard: { glow: 0.45, gc: [0.6, 0.9, 1], tw: 0.45, shrink: 0.25, cool: null },
};

function drawSnow(c, f) {
  const m = 10, len = 7 + (f % 3), br1 = 3, br2 = 5 + (f % 2);
  const ray = (a, r0, r1, col) => { for (let r = r0; r <= r1; r++) dot(c, Math.round(m + Math.cos(a) * r), Math.round(m + Math.sin(a) * r), typeof col === 'function' ? col(r) : col); };
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + (f % 2 ? 0 : Math.PI / 6) * 0;
    ray(a, 0, len + 1, (r) => (r > len ? '#7fc4f0' : r > len - 2 ? '#e8f8ff' : '#ffffff'));
    for (const side of [-1, 1]) {
      const ba = a + side * (Math.PI / 3);
      for (const [at, bl] of [[br1, 2], [br2, f % 3 === 0 ? 3 : 2]]) for (let r = 1; r <= bl; r++) dot(c, Math.round(m + Math.cos(a) * at + Math.cos(ba) * r), Math.round(m + Math.sin(a) * at + Math.sin(ba) * r), r === bl ? '#9fd6ff' : '#dff3ff');
    }
  }
  for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) dot(c, m + x, m + y, x || y ? '#bfe6ff' : '#ffffff');
  if (f % 2) dot(c, m + 3, m - 4, '#ffffff');
}
function drawEmber(c, f) {
  const R = mulberry(f * 7 + 1), m = 5;
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const d = Math.hypot((x - m) * 1.05, (y - m) * 0.95) + (R() - 0.5) * 1.1;
    const col = d < 1.2 ? '#ffffff' : d < 2.1 ? '#fff2a8' : d < 3.0 ? '#ffc23a' : d < 3.9 ? '#ff7a1a' : d < 4.6 ? '#c8300e' : d < 5.1 && R() > 0.5 ? '#6a1408' : null;
    if (col) dot(c, x, y, col);
  }
}
function drawCoin(c, f) {
  const w = [14, 13, 10, 5, 2, 5, 10, 13][f], cx = 8, H = 14;
  const half0 = w / 2;
  if (w <= 3) { for (let y = 1; y < 15; y++) { dot(c, 7, y, '#a8740a'); dot(c, 8, y, y % 3 ? '#ffd84a' : '#fff0a0'); } return; }
  for (let y = 1; y < 15; y++) {
    const yy = (y - 7.5) / (H / 2), half = half0 * Math.sqrt(Math.max(0, 1 - yy * yy));
    const x0 = Math.ceil(cx - half), x1 = Math.floor(cx + half) - 1;
    for (let x = x0; x <= x1; x++) {
      const u = (x - cx) / Math.max(1, half), edge = x === x0 || x === x1 || y === 1 || y === 14;
      const inner = Math.hypot(u * 7, (y - 7.5)) > 5.2;
      const lit = u < -0.2 && y < 8;
      dot(c, x, y, edge ? '#8a5a06' : inner ? (lit ? '#ffe680' : '#d89a1a') : lit ? '#fff3b0' : y > 10 ? '#e8a828' : '#ffcf3a');
    }
  }
  if (w >= 10) { // embossed star
    for (const [x, y] of [[0, -3], [0, -2], [-1, -1], [0, -1], [1, -1], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [2, 2], [-2, 3], [2, 3]]) dot(c, cx + Math.round(x * w / 14), 8 + y, '#b8780a');
    dot(c, cx - 3, 4, '#ffffff'); dot(c, cx - 4, 5, '#fff8d0');
  }
}
function drawSpark(c, f) {
  const m = 7, L = [3, 5, 7, 6, 4, 2][f], D = Math.max(1, Math.floor(L / 2.5));
  for (let r = 0; r <= L; r++) {
    const col = r === 0 ? '#ffffff' : r < 2 ? '#fffbe0' : r < L - 1 ? '#ffe680' : '#ffb84d';
    dot(c, m + r, m, col); dot(c, m - r, m, col); dot(c, m, m + r, col); dot(c, m, m - r, col);
  }
  for (let r = 1; r <= D; r++) { const col = r === 1 ? '#fff6d0' : '#ffd24d'; dot(c, m + r, m + r, col); dot(c, m - r, m - r, col); dot(c, m + r, m - r, col); dot(c, m - r, m + r, col); }
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(c, m + x, m + y, '#ffffff');
}
function drawFlame(c, f) {
  const R = mulberry(f * 31 + 5), W = 24, H = 40;
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const half = t < 0.72 ? Math.pow(t / 0.72, 0.8) * 9.5 : Math.sqrt(Math.max(0, 1 - (t - 0.72) / 0.28)) * 9.5;
    const sway = Math.sin(t * 7 + f * 1.1) * (1 - t) * 3.5 + Math.sin(t * 17 + f * 2.3) * (1 - t) * 0.8;
    for (let x = 0; x < W; x++) {
      const dx = x - 11.5 - sway;
      const d = Math.abs(dx) / Math.max(0.5, half) + (R() - 0.5) * 0.3;
      if (d > 1) continue;
      const tongue = Math.sin(x * 1.3 + f * 2 + t * 9) * 0.12 * (1 - t);
      const core = d + (1 - t) * 0.3 + tongue;
      const col = d > 0.9 ? (t < 0.3 ? '#7a1408' : '#a82a0c') : core < 0.26 ? '#ffffff' : core < 0.42 ? '#fff4b8' : core < 0.6 ? '#ffd24a' : core < 0.8 ? '#ff8a1a' : '#e8481a';
      dot(c, x, y, col);
    }
  }
  for (let i = 0; i < 3; i++) dot(c, Math.round(8 + R() * 8), Math.round(R() * 6), '#ffb04a');
}
function drawRain(c) { for (let y = 0; y < 20; y++) { dot(c, 1, y, y < 5 ? '#6a85a8' : y < 15 ? '#cfe8ff' : '#ffffff'); if (y > 12) dot(c, 0, y, '#8fb0d0'); } }
function drawAsh(c, f) { const R = mulberry(f * 13 + 9); for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const d = Math.hypot(x - 4.5, y - 4.5) + R() * 1.8; if (d < 4.4) dot(c, x, y, d < 1.6 && f % 2 ? '#ff8a3a' : d < 2.4 ? '#a0a0a0' : d < 3.4 ? '#6a6a6a' : '#3a3a3a'); } }
function drawShard(c, f) {
  const R = mulberry(f * 5 + 2), W = 14, H = 28, m = 6.5, wid = 4.2 + (f % 3) * 0.7, tip = 4 + (f % 2) * 3;
  for (let y = 0; y < H; y++) {
    const half = y < tip ? (y / tip) * wid : y > H - 6 ? ((H - 1 - y) / 5) * wid : wid - (y - tip) * 0.06;
    for (let x = 0; x < W; x++) {
      const dx = x - m; if (Math.abs(dx) > half) continue;
      const edge = Math.abs(dx) > half - 1;
      const col = edge ? '#3f8ac8' : dx < -half * 0.3 ? '#e8f8ff' : dx < 0.3 ? (R() > 0.85 ? '#ffffff' : '#bfeaff') : dx < half * 0.6 ? '#7fcaf0' : '#5aa8dc';
      dot(c, x, y, col);
    }
  }
  for (let y = tip; y < H - 7; y += 2) dot(c, Math.round(m - 1), y, '#ffffff');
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

const PAD = 1.8; // quad is larger than the sprite: the extra area carries the soft glow halo
const VS = `
attribute vec3 aPos; attribute vec2 aSize; attribute float aFrame, aAlpha, aRot, aSeed; attribute vec3 aTint;
uniform float uTime, uTw;
varying vec2 vUv; varying float vA, vF, vTw; varying vec3 vT;
void main(){
  vUv = uv; vF = aFrame; vT = aTint;
  vec4 mv = viewMatrix * modelMatrix * vec4(aPos, 1.0);
  vA = aAlpha * smoothstep(0.7, 2.2, -mv.z); // fade sprites that pass close to the camera
  vTw = 1.0 - uTw + uTw * (0.5 + 0.5 * sin(uTime * (5.0 + aSeed * 6.0) + aSeed * 40.0));
  float c = cos(aRot), s = sin(aRot);
  vec2 p = position.xy * aSize * ${PAD.toFixed(2)}; p = vec2(p.x*c - p.y*s, p.x*s + p.y*c);
  mv.xy += p;
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
uniform sampler2D uMap; uniform float uFrames, uGlow; uniform vec3 uGc;
varying vec2 vUv; varying float vA, vF, vTw; varying vec3 vT;
void main(){
  if (vA < 0.01) discard;
  vec2 q = (vUv - 0.5) * ${PAD.toFixed(2)} + 0.5;
  vec4 c = vec4(0.0);
  if (q.x >= 0.0 && q.x <= 1.0 && q.y >= 0.0 && q.y <= 1.0) c = texture2D(uMap, vec2((mod(floor(vF + 0.5), uFrames) + clamp(q.x, 0.001, 0.999)) / uFrames, q.y));
  float r = length((vUv - 0.5) * 2.0);
  float halo = uGlow * exp(-r * r * 5.0) * vTw;
  if (c.a > 0.05) { gl_FragColor = vec4(c.rgb * vT * (0.85 + 0.3 * vTw), c.a * vA); return; }
  if (halo < 0.01) discard;
  gl_FragColor = vec4(uGc * vT, halo * 0.55 * vA);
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
    this.aPos = mk(3); this.aSize = mk(2); this.aFrame = mk(1); this.aAlpha = mk(1); this.aRot = mk(1); this.aTint = mk(3); this.aSeed = mk(1);
    g.setAttribute('aPos', this.aPos); g.setAttribute('aSize', this.aSize); g.setAttribute('aFrame', this.aFrame);
    g.setAttribute('aAlpha', this.aAlpha); g.setAttribute('aRot', this.aRot); g.setAttribute('aTint', this.aTint); g.setAttribute('aSeed', this.aSeed);
    g.instanceCount = cap;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uMap: { value: atlas.tex }, uFrames: { value: atlas.frames }, uTime: { value: 0 }, uTw: { value: LOOK[kind].tw }, uGlow: { value: LOOK[kind].glow }, uGc: { value: new THREE.Color(...LOOK[kind].gc) } },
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
    this.aSeed.array[i] = Math.random(); this.aSeed.needsUpdate = true;
    this.mesh.visible = true;
  }
  clear() { this.life.fill(0); this.aAlpha.array.fill(0); this.aAlpha.needsUpdate = true; this.mesh.visible = false; }
  update(dt) {
    if (!this.mesh.visible) return;
    const { atlas } = this; const asp = atlas.fw / atlas.fh, look = LOOK[this.kind];
    this.mesh.material.uniforms.uTime.value = (performance.now() / 1000) % 1000;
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
      const a = Math.min(1, age / 0.08, (1 - age) / 0.3);
      // pop in with a little overshoot, then shrink toward the end of life
      const pe = Math.min(1, age / 0.09), pop = 1 + 2.2 * Math.pow(pe - 1, 3) + 1.2 * Math.pow(pe - 1, 2);
      const sz = this.size[i] * pop * (1 - look.shrink * age * age);
      this.aPos.array.set([this.p[i3], this.p[i3 + 1], this.p[i3 + 2]], i3);
      this.aSize.array[i * 2] = sz * asp; this.aSize.array[i * 2 + 1] = sz;
      this.aFrame.array[i] = (this.frame[i] + (this.fps[i] ? age * this.max[i] * this.fps[i] : 0)) % atlas.frames;
      this.aAlpha.array[i] = Math.max(0, a); this.aRot.array[i] = this.rot[i];
      if (look.cool) { const k = age * age; this.aTint.array.set([this.tint[i3] * (1 - k + k * look.cool[0]), this.tint[i3 + 1] * (1 - k + k * look.cool[1]), this.tint[i3 + 2] * (1 - k + k * look.cool[2])], i3); }
      else this.aTint.array.set([this.tint[i3], this.tint[i3 + 1], this.tint[i3 + 2]], i3);
    }
    for (const at of [this.aPos, this.aSize, this.aFrame, this.aAlpha, this.aRot, this.aTint]) at.needsUpdate = true;
    if (!alive) this.mesh.visible = false;
  }
}
