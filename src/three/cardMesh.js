// Card as a rounded 3D object: thin rounded slab (edge) + rounded front/back faces + optional shine and halo.
import * as THREE from 'three';
import { makeCardCanvas } from './cardTexture.js';
import { cardMeta } from '../game/cardStyle.js';
import { PFX, hasTheme } from './cardThemes.js';

export const CW = 0.34, CH = 0.476;
const RAD = (CW * 22) / 256; // matches the 22px corner radius of the texture
const T = 0.008;

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false); s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
const shape = roundedShape(CW, CH, RAD);
const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 10 });
slabGeo.translate(0, 0, -T / 2);
const faceGeo = new THREE.ShapeGeometry(shape, 10);
{
  const pos = faceGeo.attributes.position, uv = faceGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + CW / 2) / CW, (pos.getY(i) + CH / 2) / CH);
}
const hiddenCap = new THREE.MeshBasicMaterial({ visible: false });

const texCache = new Map();
export function texture(n) {
  if (!texCache.has(n)) {
    const t = new THREE.CanvasTexture(makeCardCanvas(n));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texCache.set(n, t);
  }
  return texCache.get(n);
}

// Shared sweeping shine (animated through its offset in the render loop).
const sheenCanvas = document.createElement('canvas');
sheenCanvas.width = sheenCanvas.height = 128;
{
  const c = sheenCanvas.getContext('2d');
  const g = c.createLinearGradient(0, 0, 128, 128);
  g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.65, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}
export const sheenTex = new THREE.CanvasTexture(sheenCanvas);
sheenTex.wrapS = sheenTex.wrapT = THREE.RepeatWrapping;
sheenTex.repeat.set(0.45, 0.45);

const haloCanvas = document.createElement('canvas');
haloCanvas.width = haloCanvas.height = 128;
{
  const c = haloCanvas.getContext('2d');
  const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}
const haloTex = new THREE.CanvasTexture(haloCanvas);
const haloGeo = new THREE.PlaneGeometry(CW * 1.9, CH * 1.7);
const sheenGeo = faceGeo; // same rounded outline

export function makeCard(n) {
  const front = new THREE.MeshBasicMaterial({ map: texture(n || 0) });
  const back = new THREE.MeshBasicMaterial({ map: texture(0) });
  const edge = new THREE.MeshBasicMaterial({ color: 0xe9e6dc });
  const mesh = new THREE.Mesh(slabGeo, [hiddenCap, edge]);
  const frontMesh = new THREE.Mesh(faceGeo, front); frontMesh.position.z = T / 2 + 0.0004;
  const backMesh = new THREE.Mesh(faceGeo, back); backMesh.position.z = -(T / 2 + 0.0004); backMesh.rotation.y = Math.PI;
  mesh.add(frontMesh, backMesh);
  mesh.userData = { n, front, back, edge, frontMesh, backMesh, anim: null, lift: 0 };
  updateExtras(mesh);
  return mesh;
}

// ---- particles floating on the card face (themed cards: their own style; other tier 3+ cards: a golden shimmer) ----
export const pfxUniforms = { uTime: { value: 0 }, uPx: { value: 700 } };
const PFX_VS = `
attribute vec4 aSeed; uniform float uTime, uPx, uSize, uWob; uniform vec2 uVel, uCard; varying float vA;
void main(){
  vec2 p = aSeed.xy + uVel * uTime * (0.5 + aSeed.z);
  p = fract(p);
  p.x += sin(uTime * 1.3 + aSeed.z * 6.28) * uWob;
  vec3 local = vec3((p - 0.5) * uCard * 0.9, 0.003);
  vec4 mv = modelViewMatrix * vec4(local, 1.0);
  float life = fract(aSeed.w + uTime * 0.25);
  vA = sin(3.14159 * life);
  gl_PointSize = uSize * 1.7 * (0.6 + aSeed.w * 0.8) * uPx / max(0.2, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PFX_FS = `uniform vec3 uCol; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(uCol * (0.6 + a), a * vA); }`;
const pfxSeed = (() => { const n = 30, a = new Float32Array(n * 4); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < n * 4; i++) a[i] = r(); return a; })();
function pfxConfig(n) {
  if (hasTheme(n)) return PFX[n];
  const m = cardMeta(n);
  if (m.tier < 3) return null;
  const c = new THREE.Color().setHSL(((m.hue % 360) + 360) % 360 / 360, 1, 0.7);
  return { col: [c.r, c.g, c.b], vel: [0, 0.05], size: 0.009, n: 10 + m.tier * 2, wob: 0.03 };
}
function updateParticles(mesh) {
  const u = mesh.userData, cfg = u.n ? pfxConfig(u.n) : null;
  if (!cfg) { if (u.pfx) { mesh.remove(u.pfx); u.pfx.geometry.dispose(); u.pfx.material.dispose(); u.pfx = null; } return; }
  if (!u.pfx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30 * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(pfxSeed, 4));
    const mat = new THREE.ShaderMaterial({
      vertexShader: PFX_VS, fragmentShader: PFX_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: pfxUniforms.uTime, uPx: pfxUniforms.uPx, uSize: { value: 0.01 }, uWob: { value: 0.03 }, uVel: { value: new THREE.Vector2() }, uCard: { value: new THREE.Vector2(CW, CH) }, uCol: { value: new THREE.Color() } },
    });
    u.pfx = new THREE.Points(g, mat); u.pfx.frustumCulled = false; mesh.add(u.pfx);
  }
  const m = u.pfx.material.uniforms;
  m.uSize.value = cfg.size; m.uWob.value = cfg.wob; m.uVel.value.set(cfg.vel[0], cfg.vel[1]); m.uCol.value.setRGB(...cfg.col);
  u.pfx.geometry.setDrawRange(0, Math.min(30, cfg.n));
  u.pfx.position.z = T / 2 + 0.002;
}

// Shine for tier 3+, glowing halo for tier 4+.
export function updateExtras(mesh) {
  const u = mesh.userData;
  const meta = u.n ? cardMeta(u.n) : null;
  const wantSheen = meta && meta.tier >= 3;
  if (wantSheen && !u.sheen) {
    u.sheen = new THREE.Mesh(sheenGeo, new THREE.MeshBasicMaterial({ map: sheenTex, transparent: false, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
    u.sheen.position.z = T / 2 + 0.0009;
    mesh.add(u.sheen);
  } else if (!wantSheen && u.sheen) { mesh.remove(u.sheen); u.sheen = null; }
  const wantHalo = meta && meta.tier >= 4;
  if (wantHalo) {
    if (!u.halo) {
      u.halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ map: haloTex, transparent: false, blending: THREE.AdditiveBlending, depthWrite: false }));
      u.halo.position.z = -T / 2 - 0.002;
      mesh.add(u.halo);
    }
    u.haloHue = ((meta.hue % 360) + 360) % 360 / 360;
    u.halo.material.color.setHSL(u.haloHue, 1, 0.4);
    u.haloBase = meta.tier === 5 ? 1.0 : 0.6;
  } else if (u.halo) { mesh.remove(u.halo); u.halo = null; }
  updateParticles(mesh);
  applyOrder(mesh);
}

export function setFace(mesh, n) {
  mesh.userData.n = n;
  mesh.userData.front.map = texture(n);
  mesh.userData.front.needsUpdate = true;
  updateExtras(mesh);
}

// Hand cards are drawn on top of the table so the rim never clips them.
export function setOnTop(mesh, on, order = 0) {
  mesh.userData.onTop = on;
  mesh.userData.order = order;
  mesh.traverse((o) => o.layers.set(on ? 1 : 0)); // layer 1 = hand: drawn by its own fixed camera, on top of every effect
  applyOrder(mesh);
}
function applyOrder(mesh) {
  const u = mesh.userData;
  const on = !!u.onTop;
  const R = on ? 100 + (u.order || 0) * 1.0 : 0;
  for (const m of [u.front, u.back, u.edge, u.sheen?.material, u.halo?.material, u.pfx?.material]) if (m) m.depthTest = !on;
  mesh.renderOrder = R;
  u.backMesh.renderOrder = R + 0.1;
  u.frontMesh.renderOrder = R + 0.2;
  if (u.sheen) u.sheen.renderOrder = R + 0.3;
  if (u.pfx) u.pfx.renderOrder = R + 0.4;
  if (u.halo) u.halo.renderOrder = R - 0.5;
}

// Draw only the faces that can be seen (big draw-call saving with ~100 cards on screen).
// role: 'front' (face up), 'back' (face down), or 'both'. Moving cards show both.
export function applyVisibility(mesh) {
  const u = mesh.userData;
  const moving = !!u.anim;
  const role = u.role || 'front';
  const front = moving || role === 'front' || role === 'both';
  const back = moving || role === 'back' || role === 'both';
  u.frontMesh.visible = front;
  u.backMesh.visible = back;
  u.edge.visible = moving || !!u.onTop;
  if (u.sheen) u.sheen.visible = front;
  if (u.pfx) u.pfx.visible = front;
  if (u.halo) u.halo.visible = front;
}
