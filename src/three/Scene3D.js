// First-person 3D table. Imperative three.js scene driven by game state from App.jsx.
// You sit at the near edge of the table; bots sit around the far side.
import * as THREE from 'three';
import { makeCardCanvas } from './cardTexture.js';
import { cardMeta } from '../game/cardStyle.js';

const HUMAN = 0;
const CW = 0.4, CH = 0.56; // hand card size (world units)
const TABLE_R = 3.2;
const SEAT_R = 3.8;
const HAND_DIST = 2.3; // distance from camera to the hand plane
const SPACING = 0.22; // gap between hand cards (px of overlap)
const DECK_POS = new THREE.Vector3(-1.4, 0, -0.1);
const FLY = 0.7; // seconds

const qx = (a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0));
const qy = (a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const rnd = (a, b) => a + Math.random() * (b - a);

const texCache = new Map();
function texture(n) {
  if (!texCache.has(n)) {
    const t = new THREE.CanvasTexture(makeCardCanvas(n));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texCache.set(n, t);
  }
  return texCache.get(n);
}

// Shared sweeping shine for rare cards (tier 3-4).
const sheenCanvas = document.createElement('canvas');
sheenCanvas.width = 128; sheenCanvas.height = 128;
{
  const c = sheenCanvas.getContext('2d');
  const g = c.createLinearGradient(0, 0, 128, 128);
  g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.65, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}
const sheenTex = new THREE.CanvasTexture(sheenCanvas);
sheenTex.wrapS = sheenTex.wrapT = THREE.RepeatWrapping;
sheenTex.repeat.set(0.45, 0.45);
const sheenGeo = new THREE.PlaneGeometry(CW * 0.96, CH * 0.96);

const cardGeo = new THREE.BoxGeometry(CW, CH, 0.008);
const edgeMat = new THREE.MeshBasicMaterial({ color: 0xe9e6dc });

function makeCard(n) {
  const front = new THREE.MeshBasicMaterial({ map: texture(n || 0) });
  const back = new THREE.MeshBasicMaterial({ map: texture(0) });
  const edge = edgeMat.clone();
  const mesh = new THREE.Mesh(cardGeo, [edge, edge, edge, edge, front, back]);
  mesh.userData = { n, front, back, edge, anim: null, lift: 0 };
  updateSheen(mesh);
  return mesh;
}
// Hand cards are drawn on top of the table so the table rim never clips them.
function setOnTop(mesh, on, order = 0) {
  const u = mesh.userData;
  for (const m of [u.front, u.back, u.edge]) m.depthTest = !on;
  mesh.renderOrder = on ? 100 + order : 0;
  if (u.sheen) { u.sheen.material.depthTest = !on; u.sheen.renderOrder = mesh.renderOrder + 1; }
}
function updateSheen(mesh) {
  const u = mesh.userData;
  const rare = u.n && cardMeta(u.n).tier >= 3;
  if (rare && !u.sheen) {
    u.sheen = new THREE.Mesh(sheenGeo, new THREE.MeshBasicMaterial({ map: sheenTex, transparent: false, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
    u.sheen.position.z = 0.0048;
    mesh.add(u.sheen);
  } else if (!rare && u.sheen) { mesh.remove(u.sheen); u.sheen = null; }
}
function setFace(mesh, n) {
  mesh.userData.n = n;
  mesh.userData.front.map = texture(n);
  mesh.userData.front.needsUpdate = true;
  updateSheen(mesh);
}

function limb(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 10), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

function makePerson(av) {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: av.skin });
  const shirt = new THREE.MeshLambertMaterial({ color: av.shirt });
  const hair = new THREE.MeshLambertMaterial({ color: av.hair });
  const dark = new THREE.MeshLambertMaterial({ color: 0x23282b });
  const body = new THREE.Group();
  g.add(body);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.8, 0.4), shirt);
  torso.position.set(0, 0.35, 0);
  body.add(torso);
  const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.72, 16), shirt);
  shoulders.rotation.z = Math.PI / 2; shoulders.position.set(0, 0.72, 0);
  body.add(shoulders);
  body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 10), skin).translateY(0.84));
  // arms reach forward to the table
  for (const s of [-1, 1]) {
    const sh = new THREE.Vector3(s * 0.4, 0.68, 0);
    const el = new THREE.Vector3(s * 0.42, 0.3, 0.3);
    const hd = new THREE.Vector3(s * 0.27, 0.1, 0.58);
    body.add(limb(sh, el, 0.075, shirt), limb(el, hd, 0.065, shirt));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), skin);
    hand.position.copy(hd); body.add(hand);
  }
  // legs + chair
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.7), dark); seat.position.set(0, -0.12, 0.1); body.add(seat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.95, 0.08), dark); chairBack.position.set(0, 0.45, -0.3); body.add(chairBack);
  for (const s of [-1, 1]) {
    body.add(limb(new THREE.Vector3(s * 0.2, -0.05, 0.1), new THREE.Vector3(s * 0.2, -0.05, 0.62), 0.1, dark));
    body.add(limb(new THREE.Vector3(s * 0.2, -0.05, 0.62), new THREE.Vector3(s * 0.2, -0.95, 0.66), 0.09, dark));
  }
  // head
  const head = new THREE.Group();
  head.position.set(0, 1.05, 0.02);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), skin));
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeM); e.position.set(s * 0.08, 0.02, 0.2); head.add(e); }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0x7a2e2e }));
  mouth.position.set(0, -0.09, 0.21); head.add(mouth);
  if (av.style === 'cap') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xc0392b }));
    cap.position.y = 0.03; head.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.2), new THREE.MeshLambertMaterial({ color: 0x8e2a20 }));
    brim.position.set(0, 0.07, 0.26); head.add(brim);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
    cap.position.y = 0.02; cap.rotation.x = -0.25; head.add(cap);
    if (av.style === 'long') {
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.14), hair);
      back.position.set(0, -0.12, -0.16); head.add(back);
    }
  }
  body.add(head);
  g.userData = { body, head, seed: Math.random() * 6, mood: 'calm', active: false };
  return g;
}

// ---- particles: one pool of additive glowing points ----
class Particles {
  constructor(scene, size = 1200) {
    this.n = size;
    this.pos = new Float32Array(size * 3);
    this.col = new Float32Array(size * 3);
    this.vel = new Float32Array(size * 3);
    this.life = new Float32Array(size);
    this.max = new Float32Array(size);
    this.base = new Float32Array(size * 3);
    this.grav = new Float32Array(size);
    this.cursor = 0;
    for (let i = 0; i < size; i++) this.pos[i * 3 + 1] = -100;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const rg = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = rg; x.fillRect(0, 0, 64, 64);
    this.points = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.11, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 500;
    this.geo = g;
    scene.add(this.points);
    this.tmp = new THREE.Color();
  }
  emit(origin, count, { color = 0xffffff, hueJitter = 0.05, speed = 1.2, life = 0.9, gravity = -1.5, spread = 1, up = 0.6 } = {}) {
    for (let k = 0; k < count; k++) {
      const i = this.cursor; this.cursor = (this.cursor + 1) % this.n;
      const a = Math.random() * Math.PI * 2, e = Math.random();
      const sp = speed * (0.3 + Math.random() * 0.7);
      this.pos[i * 3] = origin.x; this.pos[i * 3 + 1] = origin.y; this.pos[i * 3 + 2] = origin.z;
      this.vel[i * 3] = Math.cos(a) * sp * spread * e; this.vel[i * 3 + 1] = sp * (up + Math.random() * 0.8); this.vel[i * 3 + 2] = Math.sin(a) * sp * spread * e;
      this.tmp.set(color); const hsl = {}; this.tmp.getHSL(hsl);
      this.tmp.setHSL((hsl.h + (Math.random() - 0.5) * hueJitter * 2 + 1) % 1, Math.min(1, hsl.s + 0.1), Math.min(0.85, hsl.l + 0.15));
      this.base[i * 3] = this.tmp.r; this.base[i * 3 + 1] = this.tmp.g; this.base[i * 3 + 2] = this.tmp.b;
      this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.6);
      this.grav[i] = gravity;
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -100; this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0; continue; }
      this.vel[i * 3 + 1] += this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const f = this.life[i] / this.max[i];
      this.col[i * 3] = this.base[i * 3] * f; this.col[i * 3 + 1] = this.base[i * 3 + 1] * f; this.col[i * 3 + 2] = this.base[i * 3 + 2] * f;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

const hueColor = (hue, l = 0.6) => new THREE.Color().setHSL(((hue % 360) + 360) % 360 / 360, 1, l);

export class Scene3D {
  constructor(canvas, overlay, { avatars, onCardClick }) {
    this.canvas = canvas;
    this.overlay = overlay;
    this.avatars = avatars;
    this.onCardClick = onCardClick;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111a16);
    this.camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 60);
    this.camera.position.set(0, 1.35, 4.7);
    this.camera.lookAt(0, -0.05, 0.3);
    this.camera.updateMatrixWorld(true);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(2, 6, 3);
    this.scene.add(sun);
    this.buildRoom();
    this.particles = new Particles(this.scene);
    this.confettiUntil = 0;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-9, -9);
    this.hover = null;
    this.clock = new THREE.Clock();
    this.labels = [];
    this.resetState();

    this._move = (e) => {
      const r = canvas.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    this._leave = () => this.pointer.set(-9, -9);
    this._down = (e) => { this._move(e); const m = this.pick(); if (m) this.onCardClick(m.userData.n); };
    canvas.addEventListener('pointermove', this._move);
    canvas.addEventListener('pointerleave', this._leave);
    canvas.addEventListener('pointerdown', this._down);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement);
    this.resize();
    this.raf = requestAnimationFrame(() => this.tick());
  }

  buildRoom() {
    const flat = (c) => new THREE.MeshLambertMaterial({ color: c });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), flat(0x16221c));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.1; this.scene.add(floor);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.2, 64), flat(0x2f6b50));
    top.position.y = -0.1; this.scene.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R, 0.09, 12, 64), flat(0x4a3424));
    rim.rotation.x = Math.PI / 2; this.scene.add(rim);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.0, 20), flat(0x2a2018));
    leg.position.y = -0.7; this.scene.add(leg);
    // direction arrow floating on the table
    this.arrow = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4), new THREE.MeshLambertMaterial({ color: 0xe07a3f }));
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.16), cone.material);
    stem.position.y = -0.45; cone.position.y = 0.1;
    this.arrow.add(cone, stem);
    this.arrow.position.set(1.3, 0.45, 1.1);
    this.arrow.scale.setScalar(0.7);
    this.arrowMat = cone.material;
    this.arrowRot = 0;
    this.scene.add(this.arrow);
  }

  resetState() {
    // dispose previous game objects
    for (const o of [...(this.cards || [])]) this.scene.remove(o);
    for (const p of this.persons || []) if (p) this.scene.remove(p);
    for (const l of this.labels) l.el.remove();
    this.labels = [];
    this.cards = new Set();
    this.handMap = new Map();
    this.fans = [];
    this.persons = [];
    this.under = [];
    this.deckStack = [];
    this.centerMesh = null;
    this.centerN = null;
    this.game = null;
  }

  // ---------- helpers ----------
  add(mesh) { this.scene.add(mesh); this.cards.add(mesh); return mesh; }
  remove(mesh) { this.scene.remove(mesh); this.cards.delete(mesh); }

  moveCard(mesh, pos, quat, { dur = FLY, delay = 0, arc = 0.6 } = {}) {
    mesh.userData.anim = {
      from: mesh.position.clone(), fromQ: mesh.quaternion.clone(),
      to: pos.clone(), toQ: quat.clone(),
      start: this.clock.elapsedTime + delay, dur, arc,
    };
    mesh.userData.home = pos.clone();
  }

  placeCard(mesh, pos, quat) {
    mesh.position.copy(pos); mesh.quaternion.copy(quat);
    mesh.userData.anim = null; mesh.userData.home = pos.clone();
  }

  seatAngle(i, count) {
    const m = count - 1;
    return THREE.MathUtils.degToRad(-75 + (150 * i) / (m + 1)); // i is 1-based bot index
  }
  seatBase(i, count, r) {
    const th = this.seatAngle(i, count);
    return { th, p: new THREE.Vector3(r * Math.sin(th), 0, -r * Math.cos(th)) };
  }

  deckPos(level = 0) { return new THREE.Vector3(DECK_POS.x, 0.006 + level * 0.009, DECK_POS.z); }
  downQ() { return qx(Math.PI / 2); }
  upQ(jit = 0) { return qy(jit).multiply(qx(-Math.PI / 2)); }

  // ---------- layout targets ----------
  handTargets(n) {
    const cam = this.camera;
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * HAND_DIST;
    const vw = vh * cam.aspect;
    const perRow = Math.max(5, Math.floor((vw * 0.94 - CW) / SPACING) + 1);
    const rows = Math.max(1, Math.ceil(n / perRow));
    const size = Math.ceil(n / rows);
    const out = [];
    for (let i = 0; i < n; i++) {
      const chunk = Math.floor(i / size); // 0 = back row (low numbers)
      const k = i - chunk * size;
      const len = Math.min(size, n - chunk * size);
      const r = rows - 1 - chunk; // 0 = front row
      const x = (k - (len - 1) / 2) * SPACING;
      const y = -vh * 0.5 + CH * 0.5 + 0.1 + r * (CH * 0.5);
      const z = -HAND_DIST - r * 0.04 + k * 0.003;
      const pos = cam.localToWorld(new THREE.Vector3(x, y, z));
      const quat = cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, -(k - (len - 1) / 2) * 0.012)));
      out.push({ pos, quat });
    }
    return out;
  }

  layoutHand(animate = true, newOnes = new Set()) {
    const nums = [...this.handMap.keys()].sort((a, b) => a - b);
    const t = this.handTargets(nums.length);
    nums.forEach((n, i) => {
      const m = this.handMap.get(n);
      setOnTop(m, true, i);
      if (animate) this.moveCard(m, t[i].pos, t[i].quat, newOnes.has(n) ? { dur: FLY, delay: 0.1, arc: 0.5 } : { dur: 0.4, arc: 0.05 });
      else this.placeCard(m, t[i].pos, t[i].quat);
    });
  }

  fanTarget(i, count, k, total) {
    const { th, p } = this.seatBase(i, count, 2.7);
    const o = k - (total - 1) / 2;
    const tangent = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
    const pos = p.clone().addScaledVector(tangent, o * 0.17).setY(0.008 + k * 0.002);
    const quat = qy(-th - o * 0.1).multiply(this.downQ());
    return { pos, quat };
  }

  layoutFans(animate = true) {
    const count = this.game.hands.length;
    for (let i = 1; i < count; i++) {
      const f = this.fans[i];
      f.forEach((m, k) => {
        const t = this.fanTarget(i, count, k, f.length);
        if (animate) this.moveCard(m, t.pos, t.quat, { dur: 0.4, arc: 0.05 }); else this.placeCard(m, t.pos, t.quat);
      });
    }
  }

  layoutPile(animate = true) {
    this.under.forEach((m, i) => {
      const u = m.userData;
      const pos = new THREE.Vector3(u.jx, 0.006 + i * 0.009, u.jz);
      const q = this.upQ(u.jr);
      if (animate) this.moveCard(m, pos, q, { dur: 0.35, arc: 0 }); else this.placeCard(m, pos, q);
    });
  }

  // ---------- state sync ----------
  newCardAt(n, pos, quat) {
    const m = this.add(makeCard(n));
    this.placeCard(m, pos, quat);
    return m;
  }

  reset(game) {
    this.resetState();
    this.game = game;
    const count = game.hands.length;
    for (let i = 1; i < count; i++) {
      const p = makePerson(this.avatars[i]);
      const { th, p: pos } = this.seatBase(i, count, SEAT_R);
      p.position.copy(pos); p.rotation.y = -th;
      p.userData.index = i;
      this.scene.add(p);
      this.persons[i] = p;
      this.addLabel(i);
      this.fans[i] = [];
    }
    this.addLabel('deck');
    this.centerN = game.center;
    this.centerMesh = this.newCardAt(game.center, new THREE.Vector3(0, 0.02, 0), this.upQ(rnd(-0.15, 0.15)));
    for (let i = 1; i < count; i++) {
      const c = Math.min(game.hands[i].length, 10);
      for (let k = 0; k < c; k++) { const t = this.fanTarget(i, count, k, c); this.fans[i].push(this.newCardAt(0, t.pos, t.quat)); }
    }
    for (const n of game.hands[HUMAN]) this.handMap.set(n, this.newCardAt(n, new THREE.Vector3(), new THREE.Quaternion()));
    this.layoutHand(false);
    this.syncDeck();
    this.updateTags();
  }

  syncDeck() {
    const want = Math.min(5, Math.ceil(this.game.deck.length / 10));
    while (this.deckStack.length < want) {
      const k = this.deckStack.length;
      this.deckStack.push(this.newCardAt(0, this.deckPos(k), this.downQ()));
    }
    while (this.deckStack.length > want) this.remove(this.deckStack.pop());
  }

  sync(game, ev) {
    const old = this.game;
    this.game = game;
    const count = game.hands.length;

    // 1. center card
    if (game.center !== this.centerN) {
      if (this.centerMesh) {
        const u = this.centerMesh.userData;
        u.jx = rnd(-0.14, 0.14); u.jz = rnd(-0.1, 0.1); u.jr = rnd(-0.5, 0.5);
        this.under.push(this.centerMesh);
        while (this.under.length > 6) this.remove(this.under.shift());
        this.layoutPile();
      }
      let mesh = this.handMap.get(game.center);
      if (mesh) { this.handMap.delete(game.center); setOnTop(mesh, false); }
      else {
        const p = ev?.player ?? 1;
        const f = this.fans[p];
        mesh = f && f.length ? f.pop() : this.newCardAt(0, this.deckPos(0), this.downQ());
        setFace(mesh, game.center);
      }
      this.centerMesh = mesh;
      this.centerN = game.center;
      this.moveCard(mesh, new THREE.Vector3(0, 0.006 + this.under.length * 0.009 + 0.012, 0), this.upQ(rnd(-0.15, 0.15)), { dur: FLY, arc: 0.9 });
    }

    // 2. human hand
    const fresh = new Set();
    for (const n of game.hands[HUMAN]) {
      if (!this.handMap.has(n)) {
        const m = this.newCardAt(n, this.deckPos(this.deckStack.length), this.downQ());
        this.handMap.set(n, m);
        m.userData.fresh = true;
        fresh.add(n);
      }
    }
    this.layoutHand(true, fresh);

    // 3. bot fans
    for (let i = 1; i < count; i++) {
      const c = Math.min(game.hands[i].length, 10);
      const f = this.fans[i];
      while (f.length < c) f.push(this.newCardAt(0, this.deckPos(this.deckStack.length), this.downQ()));
      while (f.length > c) this.remove(f.pop());
    }
    this.layoutFans(true);

    this.syncDeck();
    this.updateTags();
    if (ev?.type === 'change') {
      this.particles.emit(this.arrow.position, 70, { color: game.direction === 'ascending' ? 0xe07a3f : 0x3f8fe0, speed: 1.6, life: 1.1, gravity: -0.4, spread: 1.6, up: 0.2 });
    }
    if (game.winner !== null) this.confettiUntil = this.clock.elapsedTime + 6;
    if (ev?.type === 'play' || ev?.type === 'draw' || ev?.type === 'change') {
      this.bubble(ev.player, ev.type === 'play' ? `${ev.card}!` : ev.type === 'draw' ? '+1' : '⇅');
    }
    void old;
  }

  // ---------- labels (DOM overlay projected from 3D) ----------
  addLabel(key) {
    const el = document.createElement('div');
    el.className = 'tag';
    this.overlay.appendChild(el);
    this.labels.push({ key, el });
  }

  labelWorld(key) {
    if (key === 'deck') return new THREE.Vector3(DECK_POS.x, 0.25, DECK_POS.z + 0.45);
    const { p } = this.seatBase(key, this.game.hands.length, SEAT_R);
    return p.clone().setY(1.55);
  }

  updateTags() {
    const g = this.game;
    for (const l of this.labels) {
      if (l.key === 'deck') l.el.textContent = `Deck ${g.deck.length}`;
      else {
        l.el.textContent = `${this.avatars[l.key].name}  ${g.hands[l.key].length}`;
        l.el.classList.toggle('active', g.turn === l.key && g.winner === null);
      }
    }
    for (const p of this.persons) if (p) {
      const i = p.userData.index;
      const fewest = Math.min(...g.hands.map((h) => h.length));
      p.userData.active = g.turn === i && g.winner === null;
      p.userData.mood = g.winner === i ? 'happy' : g.winner !== null ? 'sad' : p.userData.active ? 'think' : g.hands[i].length === fewest ? 'smug' : 'calm';
    }
    this.targetArrow = g.direction === 'ascending' ? 0 : Math.PI;
    this.arrowMat.color.set(g.direction === 'ascending' ? 0xe07a3f : 0x3f8fe0);
  }

  bubble(player, text) {
    if (player === HUMAN || !this.persons[player]) return;
    const el = document.createElement('div');
    el.className = 'bubble3d';
    el.textContent = text;
    this.overlay.appendChild(el);
    const entry = { key: `b${player}`, el, player, born: performance.now() };
    this.labels.push(entry);
    setTimeout(() => { el.remove(); this.labels = this.labels.filter((l) => l !== entry); }, 1600);
  }

  // ---------- interaction ----------
  pick() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects([...this.handMap.values()], false);
    return hits.length ? hits[0].object : null;
  }

  resize() {
    const p = this.canvas.parentElement;
    const w = p.clientWidth || 800, h = p.clientHeight || 600;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 62 : 50;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    if (this.game) this.layoutHand(false);
  }

  // ---------- render loop ----------
  tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // hover (calm lift of 0.07, only on hand cards)
    const hov = this.pointer.x > -2 ? this.pick() : null;
    this.canvas.style.cursor = hov ? 'pointer' : 'default';
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.camera.quaternion);
    for (const m of this.cards) {
      const u = m.userData;
      const a = u.anim;
      if (a) {
        let k = (t - a.start) / a.dur;
        if (k < 0) continue;
        if (k >= 1) {
          m.position.copy(a.to); m.quaternion.copy(a.toQ); u.anim = null;
          if (m === this.centerMesh && u.n) {
            const meta = cardMeta(u.n);
            this.particles.emit(new THREE.Vector3(m.position.x, 0.08, m.position.z), 26 + meta.tier * 18, { color: hueColor(meta.hue), speed: 1.4 + meta.tier * 0.3, life: 0.9, spread: 1.4, up: 0.5 });
          } else if (u.fresh) {
            u.fresh = false;
            this.particles.emit(m.position, 14, { color: 0xffd96a, speed: 0.8, life: 0.7, gravity: -0.6, spread: 0.6 });
          }
        } else {
          const e = ease(k);
          m.position.lerpVectors(a.from, a.to, e);
          m.position.y += Math.sin(Math.PI * e) * a.arc;
          m.quaternion.slerpQuaternions(a.fromQ, a.toQ, e);
          if (u.n && cardMeta(u.n).tier >= 3 && Math.random() < 0.8) {
            this.particles.emit(m.position, 2, { color: hueColor(cardMeta(u.n).hue), speed: 0.35, life: 0.6, gravity: -0.3, spread: 0.5, up: 0.1 });
          }
        }
      }
      if (this.handMap.get(u.n) === m && !u.anim) {
        u.lift += ((hov === m ? 0.07 : 0) - u.lift) * Math.min(1, dt * 9);
        m.position.copy(u.home).addScaledVector(up, u.lift).addScaledVector(fwd, u.lift * 0.3);
      }
    }

    // people: idle sway, lean when thinking, hop when happy
    for (const p of this.persons) if (p) {
      const d = p.userData;
      d.head.rotation.y = Math.sin(t * 0.8 + d.seed) * 0.25;
      d.head.rotation.x = d.mood === 'sad' ? 0.35 : Math.sin(t * 1.3 + d.seed) * 0.04;
      const lean = d.active ? 0.2 : 0;
      d.body.rotation.x += (lean - d.body.rotation.x) * Math.min(1, dt * 5);
      p.position.y = d.mood === 'happy' ? Math.abs(Math.sin(t * 6)) * 0.2 : 0;
    }

    // direction arrow
    this.arrowRot += ((this.targetArrow ?? 0) - this.arrowRot) * Math.min(1, dt * 6);
    this.arrow.rotation.z = this.arrowRot;
    this.arrow.position.y = 0.45 + Math.sin(t * 2) * 0.04;

    // sheen sweep on rare cards
    sheenTex.offset.x = (t * 0.22) % 1;
    sheenTex.offset.y = 0.2;

    // ambient floating motes over the table
    if (Math.random() < 0.45) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 3;
      this.particles.emit(new THREE.Vector3(Math.cos(a) * r, 0.05, Math.sin(a) * r), 1, { color: 0xffe9a8, speed: 0.18, life: 3.2, gravity: 0.02, spread: 0.4, up: 0.5 });
    }
    // confetti rain when someone wins
    if (t < this.confettiUntil) {
      for (let k = 0; k < 5; k++) {
        this.particles.emit(new THREE.Vector3((Math.random() - 0.5) * 6, 3.2, (Math.random() - 0.5) * 5), 1, { color: hueColor(Math.random() * 360), hueJitter: 0.02, speed: 0.4, life: 2.2, gravity: -1.4, spread: 1, up: -0.3 });
      }
    }
    this.particles.update(dt);

    this.renderer.render(this.scene, this.camera);

    // project labels
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    for (const l of this.labels) {
      const world = l.key.toString().startsWith('b')
        ? this.labelWorld(l.player).setY(1.85)
        : this.labelWorld(l.key);
      world.project(this.camera);
      l.el.style.transform = `translate(-50%,-50%) translate(${((world.x + 1) / 2) * w}px,${((1 - world.y) / 2) * h}px)`;
    }
    this.raf = requestAnimationFrame(() => this.tick());
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('pointermove', this._move);
    this.canvas.removeEventListener('pointerleave', this._leave);
    this.canvas.removeEventListener('pointerdown', this._down);
    this.renderer.dispose();
  }
}
