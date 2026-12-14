// Procedural 3D props for the cinematics: ice crystals, frost glaze, aurora ribbons, storm clouds,
// lightning tubes, meteor rocks, craters, a sun, lava rocks, and instanced gold coins.
import * as THREE from 'three';
import { frost, lava, coinFace } from './textures.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- ice ----------
const iceMat = new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x2a8fd0, emissiveIntensity: 0.55, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.85, flatShading: true });
iceMat.map = frost(); iceMat.bumpMap = frost(); iceMat.bumpScale = 1.5;
function crystalGeo(r, h) {
  const prof = [new THREE.Vector2(0.001, 0), new THREE.Vector2(r, 0), new THREE.Vector2(r, h * 0.68), new THREE.Vector2(r * 0.55, h * 0.9), new THREE.Vector2(0.001, h)];
  return new THREE.LatheGeometry(prof, 6);
}
export function iceCluster(scale = 1) {
  const g = new THREE.Group();
  const main = new THREE.Mesh(crystalGeo(0.16 * scale, 1.4 * scale), iceMat); g.add(main);
  const n = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(crystalGeo(rnd(0.07, 0.12) * scale, rnd(0.45, 0.95) * scale), iceMat);
    const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3);
    m.position.set(Math.cos(a) * 0.14 * scale, 0, Math.sin(a) * 0.14 * scale);
    m.rotation.set(Math.sin(a) * rnd(0.25, 0.6), rnd(0, 6), -Math.cos(a) * rnd(0.25, 0.6));
    g.add(m);
  }
  return g;
}

export function frostGlaze(radius = 3.15) {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.translate(S / 2, S / 2);
  const rim = c.createRadialGradient(0, 0, S * 0.18, 0, 0, S / 2);
  rim.addColorStop(0, 'rgba(180,230,255,0.10)'); rim.addColorStop(0.7, 'rgba(190,235,255,0.28)'); rim.addColorStop(1, 'rgba(235,250,255,0.75)');
  c.fillStyle = rim; c.beginPath(); c.arc(0, 0, S / 2, 0, Math.PI * 2); c.fill();
  const rng = Math.random;
  const crack = (x, y, a, len, w, depth) => {
    if (depth <= 0 || len < 6) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    crack(x2, y2, a + (rng() - 0.5) * 0.7, len * 0.78, w * 0.75, depth - 1);
    if (rng() < 0.55) crack(x2, y2, a + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.6), len * 0.6, w * 0.6, depth - 1);
  };
  c.strokeStyle = 'rgba(235,252,255,0.85)';
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rng() * 0.3; crack(Math.cos(a) * 20, Math.sin(a) * 20, a, 60 + rng() * 40, 2.4, 5); }
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${rng() * 0.5})`; const a = rng() * 6.28, r = (0.5 + rng() * 0.5) * S / 2; c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.018;
  return m;
}

// ---------- sky ribbons (aurora) ----------
export function auroraRibbon(color1, color2, width = 26, height = 5) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(color1) }, uB: { value: new THREE.Color(color2) }, uAmt: { value: 0 }, uSeed: { value: Math.random() * 10 } },
    vertexShader: `uniform float uTime, uSeed; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x*0.35 + uTime*0.5 + uSeed)*1.6 + sin(p.x*0.9 - uTime*0.8)*0.4; p.y += sin(p.x*0.5 + uTime*0.7 + uSeed)*0.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform vec3 uA, uB; uniform float uAmt, uTime; varying vec2 vUv; void main(){ float edge = smoothstep(0.0,0.35,vUv.y)*smoothstep(1.0,0.5,vUv.y); float streak = 0.55+0.45*sin(vUv.x*40.0 + uTime*1.5 + vUv.y*8.0); vec3 c = mix(uA,uB,vUv.y); gl_FragColor = vec4(c*streak*edge*uAmt, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 80, 1), mat);
  m.frustumCulled = false;
  return m;
}

// ---------- storm clouds ----------
export function stormClouds() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uTime, uAmt, uFlash; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.1; a*=.5; } return v; }
      void main(){ vec2 p = vUv*5.0 + vec2(uTime*0.05, uTime*0.03); float c = fbm(p + fbm(p*0.7 + uTime*0.04));
        float edge = smoothstep(0.0,0.2,vUv.x)*smoothstep(1.0,0.8,vUv.x)*smoothstep(0.0,0.2,vUv.y)*smoothstep(1.0,0.8,vUv.y);
        vec3 col = mix(vec3(0.05,0.06,0.1), vec3(0.28,0.3,0.42), c) + vec3(0.6,0.7,1.0)*uFlash*c;
        gl_FragColor = vec4(col, smoothstep(0.3,0.75,c)*edge*uAmt); }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), mat);
  m.frustumCulled = false; m.renderOrder = 300;
  return m;
}

// ---------- lightning ----------
export function boltTube(from, to) {
  const pts = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const f = i / N, j = i && i < N ? 0.5 * (1 - f * 0.4) : 0;
    pts.push(new THREE.Vector3(from.x + (to.x - from.x) * f + rnd(-j, j), from.y + (to.y - from.y) * f, from.z + (to.z - from.z) * f + rnd(-j, j)));
  }
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035, 5, false), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const glow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.16, 6, false), new THREE.MeshBasicMaterial({ color: 0x7a98ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(glow, core);
  for (let b = 0; b < 2; b++) {
    const s = pts[3 + b * 4], e = new THREE.Vector3(s.x + rnd(-1.4, 1.4), s.y - rnd(1.5, 3), s.z + rnd(-1.4, 1.4));
    const bp = [s, new THREE.Vector3((s.x + e.x) / 2 + rnd(-0.3, 0.3), (s.y + e.y) / 2, (s.z + e.z) / 2 + rnd(-0.3, 0.3)), e];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp), 12, 0.02, 4, false), core.material));
  }
  return g;
}

// ---------- rocks / craters / lava ----------
const lavaTex = lava;
const rockMat = new THREE.MeshStandardMaterial({ color: 0x3a2a24, emissive: 0xff5a1a, emissiveIntensity: 0.7, roughness: 0.9, flatShading: true });
export function rock(size = 0.25, lava = 0.7) {
  const geo = new THREE.IcosahedronGeometry(size, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.75 + Math.random() * 0.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = rockMat.clone(); const lv = lavaTex(); m.map = lv.map; m.emissiveMap = lv.emissive; m.emissive.set(0xffffff); m.emissiveIntensity = lava;
  return new THREE.Mesh(geo, m);
}
export function crater() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'); const g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(15,8,5,0.95)'); g.addColorStop(0.55, 'rgba(40,20,10,0.8)'); g.addColorStop(0.75, 'rgba(255,120,30,0.85)'); g.addColorStop(1, 'rgba(255,80,10,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02;
  return m;
}

// ---------- sun (supernova) ----------
const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 128;
{ const c = glowCv.getContext('2d'); const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,210,140,.7)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
const glowTex = new THREE.CanvasTexture(glowCv);
const rayCv = document.createElement('canvas'); rayCv.width = rayCv.height = 256;
{ const c = rayCv.getContext('2d'); c.translate(128, 128); for (let i = 0; i < 24; i++) { c.rotate((Math.PI * 2) / 24); const g = c.createLinearGradient(0, 0, 0, -128); g.addColorStop(0, 'rgba(255,230,170,.9)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(0, -(60 + (i % 3) * 30 + 38)); c.fill(); } }
const rayTex = new THREE.CanvasTexture(rayCv);
export function sunObject() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
  g.add(core);
  const mk = (tex, s, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); m.scale.setScalar(s); m.renderOrder = 420; return m; };
  const halo = mk(glowTex, 6, 1), rays1 = mk(rayTex, 9, 0.9), rays2 = mk(rayTex, 6.5, 0.7);
  g.add(halo, rays1, rays2);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.2 + i * 0.7, 0.025, 8, 80), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffe0a0 : 0xff9a4a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    r.rotation.set(Math.PI / 2 + rnd(-0.5, 0.5), rnd(0, 1), rnd(0, 3)); g.add(r); rings.push(r);
  }
  return { group: g, core, halo, rays1, rays2, rings };
}

// ---------- gold coins (instanced, with simple physics) ----------
export class CoinShower {
  constructor(scene, count = 90) {
    this.n = count;
    const geo = new THREE.CylinderGeometry(0.1, 0.1, 0.022, 20); geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffcf3a, emissive: 0x7a5200, emissiveIntensity: 0.6, roughness: 0.28, metalness: 0.55 });
    mat.map = coinFace();
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.p = new Float32Array(count * 3); this.v = new Float32Array(count * 3);
    this.r = new Float32Array(count * 3); this.w = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.s = new THREE.Vector3(); this.pos = new THREE.Vector3();
    this.cursor = 0;
    scene.add(this.mesh);
  }
  burst(n) {
    for (let k = 0; k < n; k++) {
      const i = this.cursor; this.cursor = (this.cursor + 1) % this.n;
      const a = rnd(0, 6.28), sp = rnd(1.5, 4.5);
      this.p.set([0, 0.2, 0], i * 3); this.v.set([Math.cos(a) * sp, rnd(5, 9), Math.sin(a) * sp], i * 3);
      this.r.set([rnd(0, 6), rnd(0, 6), rnd(0, 6)], i * 3); this.w.set([rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)], i * 3);
      this.life[i] = 3.2;
    }
    this.mesh.visible = true;
  }
  spawn() {
    const i = this.cursor; this.cursor = (this.cursor + 1) % this.n;
    this.p.set([rnd(-2.6, 2.6), rnd(4, 6.5), rnd(-2.4, 1.8)], i * 3);
    this.v.set([rnd(-0.3, 0.3), rnd(-1.5, 0), rnd(-0.3, 0.3)], i * 3);
    this.r.set([rnd(0, 6), rnd(0, 6), rnd(0, 6)], i * 3); this.w.set([rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)], i * 3);
    this.life[i] = 3.4;
    this.mesh.visible = true;
  }
  update(dt, fade = 1) {
    if (!this.mesh.visible) return;
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      const i3 = i * 3;
      if (this.life[i] <= 0) { this.s.set(0, 0, 0); this.m.compose(this.pos.set(0, -9, 0), this.q.identity(), this.s); this.mesh.setMatrixAt(i, this.m); continue; }
      alive++; this.life[i] -= dt;
      this.v[i3 + 1] -= 9 * dt;
      this.p[i3] += this.v[i3] * dt; this.p[i3 + 1] += this.v[i3 + 1] * dt; this.p[i3 + 2] += this.v[i3 + 2] * dt;
      if (this.p[i3 + 1] < 0.04) { this.p[i3 + 1] = 0.04; this.v[i3 + 1] *= -0.45; this.v[i3] *= 0.7; this.v[i3 + 2] *= 0.7; this.w[i3] *= 0.6; this.w[i3 + 1] *= 0.6; this.w[i3 + 2] *= 0.6; }
      this.r[i3] += this.w[i3] * dt; this.r[i3 + 1] += this.w[i3 + 1] * dt; this.r[i3 + 2] += this.w[i3 + 2] * dt;
      const sc = Math.min(1, this.life[i] / 0.5) * fade;
      this.e.set(this.r[i3], this.r[i3 + 1], this.r[i3 + 2]);
      this.m.compose(this.pos.set(this.p[i3], this.p[i3 + 1], this.p[i3 + 2]), this.q.setFromEuler(this.e), this.s.set(sc, sc, sc));
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (!alive) this.mesh.visible = false;
  }
  clear() { this.life.fill(0); this.update(0); this.mesh.visible = false; }
}
// glowing impact cracks on the table, tinted per card
export function crackDecal(css = '#ffffff', radius = 3.1) {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'); c.translate(S / 2, S / 2); c.lineCap = 'round';
  const crack = (x, y, a, len, w, d) => {
    if (d <= 0 || len < 8) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    c.strokeStyle = '#ffffff'; c.shadowColor = css; c.shadowBlur = 14; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    crack(x2, y2, a + (Math.random() - 0.5) * 0.8, len * 0.8, w * 0.8, d - 1);
    if (Math.random() < 0.6) crack(x2, y2, a + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.7), len * 0.6, w * 0.6, d - 1);
  };
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + Math.random() * 0.2; crack(Math.cos(a) * 10, Math.sin(a) * 10, a, 55 + Math.random() * 40, 4, 5); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 90); g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 90, 0, 6.3); c.fill();
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 5;
  return m;
}
export { rnd, sm };
