// First-person 3D table. Imperative three.js scene driven by game state from App.jsx.
// You sit at the near edge of the table; bots sit around the far side.
import * as THREE from 'three';
import { cardMeta, isShowcase } from '../game/cardStyle.js';
import { pfxUniforms, CW, CH, makeCard, setOnTop, setFace, sheenTex, applyVisibility, texture } from './cardMesh.js';
import { Showcase, buildSky } from './showcase.js';
import { sfx } from '../audio.js';
import { felt, wood } from './textures.js';
import { buildRoom as buildLounge, seatProps } from './room.js';
import { Post } from './post.js';
import { makePerson, animatePerson } from './people.js';
import { buildArrow, Effects } from './fx.js';

const HUMAN = 0;
const TABLE_R = 3.2;
const SEAT_R = 3.8;
const HAND_DIST = 2.3; // distance from camera to the hand plane
const SPACING = 0.19; // gap between hand cards (px of overlap)
const DECK_POS = new THREE.Vector3(-1.4, 0, -0.1);
const FLY = 0.7; // seconds

const qx = (a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0));
const qy = (a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---- particles: one pool of additive glowing points ----
class Particles {
  constructor(scene, size = 2600) {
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
    // pixel-art sprite: a 9x9 glint (bright core, cross arms), drawn crisp with nearest filtering
    const c = document.createElement('canvas'); c.width = c.height = 9;
    const x = c.getContext('2d');
    const px = (px_, py, a) => { x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(px_, py, 1, 1); };
    px(4, 4, 1); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(4 + dx, 4 + dy, 1);
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) px(4 + dx, 4 + dy, 0.8);
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [1, 1], [-1, -1], [1, -1], [-1, 1]]) px(4 + dx, 4 + dy, 0.45);
    const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    this.points = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.15, map: tex, vertexColors: true, transparent: true,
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
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      alive++;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -100; this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0; continue; }
      this.vel[i * 3 + 1] += this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const f = this.life[i] / this.max[i];
      this.col[i * 3] = this.base[i * 3] * f; this.col[i * 3 + 1] = this.base[i * 3 + 1] * f; this.col[i * 3 + 2] = this.base[i * 3 + 2] * f;
    }
    if (alive || this.dirty) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.color.needsUpdate = true;
    }
    this.dirty = alive > 0;
  }
}

const hueColor = (hue, l = 0.6) => new THREE.Color().setHSL(((hue % 360) + 360) % 360 / 360, 1, l);

export class Scene3D {
  constructor(canvas, overlay, { avatars, onCardClick, onReady, safe = false }) {
    this.onReady = onReady; this.safe = safe;
    this.canvas = canvas;
    this.overlay = overlay;
    this.avatars = avatars;
    this.onCardClick = onCardClick;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false; // refreshed every few frames (see tick)
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Graphics fallback chain (0 full, 1 no shadows, 2 simple lighting, 3 unlit). Triggered by shader errors or by a
    // self-check that finds the table missing from the picture.
    this.fallback = 0; this._fbBusy = false; this._checkAt = 0;
    this.renderer.debug.onShaderError = (gl, program) => {
      console.error('Shader error:', (gl.getProgramInfoLog(program) || '').slice(0, 300));
      if (!this._fbBusy) { this._fbBusy = true; setTimeout(() => { this._fbBusy = false; this.downgrade('shader error'); }, 0); }
    };
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1512);
    this.camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 100);
    this.camera.position.set(0, 1.35, 4.7);
    this.camera.lookAt(0, -0.05, 0.3);
    this.camera.updateMatrixWorld(true);
    // the hand has its own fixed camera so it stays put (and visible) while the main camera moves in cinematics
    this.handCam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 100);
    this.handCam.layers.set(1);
    this.scene.add(new THREE.AmbientLight(0xfff0e0, 0.55));
    const fill = new THREE.PointLight(0xffc890, 10, 9, 1.5); fill.position.set(0, 2.6, -1.2); this.scene.add(fill);
    this.scene.add(new THREE.HemisphereLight(0xffe8d0, 0x2a1810, 0.7));
    const sun = new THREE.DirectionalLight(0xffe6c8, 1.9);
    sun.position.set(2.5, 7, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 20 });
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
    this.handFrame = new THREE.Object3D();
    this.handFrame.position.copy(this.camera.position);
    this.handFrame.quaternion.copy(this.camera.quaternion);
    this.handFrame.updateMatrixWorld(true);
    this.handCam.position.copy(this.handFrame.position); this.handCam.quaternion.copy(this.handFrame.quaternion); this.handCam.updateMatrixWorld(true);
    this.baseFov = 50; this.handFov = 50;
    this.shakeAmp = 0;
    this.fovPunch = null;
    this.sway = null;
    this.rainUntil = 0; this.handOff = 0; this.pendingVictory = null;
    this.sun = sun;
    this.sky = buildSky();
    this.scene.add(this.sky.mesh);
    this.buildRoom();
    this.fx = new Effects(this.scene);
    this._v = new THREE.Vector3();
    this.frame = 0;
    this.quality = 0; // 0 high, 1 medium, 2 low (auto-lowered when frames are slow)
    this.slow = 0;
    this.showcase = new Showcase(this);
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
    const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    this.lounge = buildLounge(this.scene, { tableR: TABLE_R });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_R, TABLE_R, 0.2, 72), std(0x2f6b50, 0.95)); top.material.map = felt();
    top.position.y = -0.1; top.receiveShadow = true; this.scene.add(top);
    this.tableMat = top.material; this.tableBase = top.material.color.clone();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R, 0.11, 20, 128), std(0x6a4a34, 0.35)); rim.material.map = wood(24, 1);
    rim.rotation.x = Math.PI / 2; rim.castShadow = true; this.scene.add(rim);
    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(TABLE_R - 0.25, 0.014, 8, 128), new THREE.MeshStandardMaterial({ color: 0xe8c36a, metalness: 0.85, roughness: 0.3, emissive: 0x3a2a08 }));
    trimRing.rotation.x = Math.PI / 2; trimRing.position.y = 0.004; this.scene.add(trimRing);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.0, 24), std(0x4a3a2c, 0.6)); leg.material.map = wood(4, 2);
    leg.position.y = -0.7; this.scene.add(leg);
    // direction arrow
    this.arrow = buildArrow();
    this.arrow.root.position.set(1.7, 0.55, 0.3);
    this.arrow.root.scale.setScalar(0.5);
    this.scene.add(this.arrow.root);
  }

  resetState() {
    this.showcase?.stop(); this.pendingVictory = null; this.vicWait = false; this.selected = new Set();
    // dispose previous game objects
    for (const o of [...(this.cards || [])]) this.scene.remove(o);
    for (const p of this.persons || []) if (p) this.scene.remove(p);
    for (const p of this.seatProps || []) this.scene.remove(p);
    this.seatProps = [];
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

  moveCard(mesh, pos, quat, { dur = FLY, delay = 0, arc = 0.6, spin = 0 } = {}) {
    mesh.userData.anim = {
      from: mesh.position.clone(), fromQ: mesh.quaternion.clone(),
      to: pos.clone(), toQ: quat.clone(),
      start: this.clock.elapsedTime + delay, dur, arc, spin,
    };
    mesh.userData.home = pos.clone();
    mesh.userData.homeQ = quat.clone();
  }

  placeCard(mesh, pos, quat) {
    mesh.position.copy(pos); mesh.quaternion.copy(quat);
    mesh.userData.anim = null; mesh.userData.home = pos.clone(); mesh.userData.homeQ = quat.clone();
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
    const cam = this.handFrame;
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(this.handFov / 2)) * HAND_DIST;
    const vw = vh * this.handCam.aspect;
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
      const y = -vh * 0.5 + CH * 0.5 + (this.portrait ? 0.16 : 0.1) + r * (CH * 0.5);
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
    // tell the page how tall the hand is on screen (CSS --hand-h), so buttons can sit right above it
    if (t.length) {
      const hc = this.handCam;
      hc.position.copy(this.handFrame.position); hc.quaternion.copy(this.handFrame.quaternion); hc.updateMatrixWorld(true);
      const top = t[0].pos.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(this.handFrame.quaternion), CH * 0.55).project(hc);
      document.documentElement.style.setProperty('--hand-h', `${(((top.y + 1) / 2) * 100).toFixed(1)}%`);
    } else document.documentElement.style.setProperty('--hand-h', '4%');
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
  newCardAt(n, pos, quat, role = 'front') {
    const m = this.add(makeCard(n));
    m.userData.role = role;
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
      const sp = seatProps(pos, th); this.scene.add(sp); this.seatProps.push(sp);
      this.addLabel(i);
      this.fans[i] = [];
    }
    this.addLabel('deck');
    this.centerN = game.center;
    this.centerMesh = this.newCardAt(game.center, new THREE.Vector3(0, 0.02, 0), this.upQ(rnd(-0.15, 0.15)));
    for (let i = 1; i < count; i++) {
      const c = Math.min(game.hands[i].length, 10);
      for (let k = 0; k < c; k++) { const t = this.fanTarget(i, count, k, c); this.fans[i].push(this.newCardAt(0, t.pos, t.quat, 'back')); }
    }
    for (const n of game.hands[HUMAN]) this.handMap.set(n, this.newCardAt(n, new THREE.Vector3(), new THREE.Quaternion()));
    this.layoutHand(false);
    this.syncDeck();
    this.updateTags();
    if (this.safe) { this.fallback = 1; this.renderer.shadowMap.enabled = false; this.sun.castShadow = false; this.fallback = 2; this.simplifyMaterials(); }
    this.prewarm();
    // compile every shader program before the first visible frame (otherwise lit objects pop in after seconds of black)
    const done = () => { if (this._readyDone) return; this._readyDone = true; this.onReady?.(); };
    const p = this.renderer.compileAsync ? this.renderer.compileAsync(this.scene, this.camera).then(() => this.renderer.compileAsync(this.scene, this.handCam)) : Promise.resolve();
    p.catch(() => {}).then(() => setTimeout(done, 250));
    setTimeout(done, 6000);
  }

  syncDeck() {
    const want = Math.min(5, Math.ceil(this.game.deck.length / 10));
    while (this.deckStack.length < want) {
      const k = this.deckStack.length;
      this.deckStack.push(this.newCardAt(0, this.deckPos(k), this.downQ(), 'back'));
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
        while (this.under.length > 6) {
          const gone = this.under.shift(); gone.userData.role = 'both';
          this.moveCard(gone, this.deckPos(this.deckStack.length), this.downQ(), { dur: 0.55, arc: 0.25 }); // returns to the deck
          setTimeout(() => this.remove(gone), 650);
        }
        this.layoutPile();
      }
      // the player's card for number n: from the human hand, or from the bot's fan
      const take = (n) => {
        let m = this.handMap.get(n);
        if (m) { this.handMap.delete(n); setOnTop(m, false); return m; }
        const f = this.fans[ev?.player ?? 1];
        m = f && f.length ? f.pop() : this.newCardAt(0, this.deckPos(0), this.downQ());
        setFace(m, n);
        m.userData.role = 'front';
        return m;
      };
      // a combo with cinematic cards: all its cards rise together and play one mixed cinematic
      const group = ev?.type === 'play' && !ev.quick && ev.cards?.length > 1 && ev.cards.some(isShowcase) ? ev.cards : null;
      const extras = group ? group.slice(0, -1).map(take) : [];
      const mesh = take(game.center);
      this.centerMesh = mesh;
      this.centerN = game.center;
      const tier = cardMeta(game.center).tier;
      const show = group ? true : isShowcase(game.center) && !ev?.quick;
      const opts = show ? { dur: 1.0, arc: 0.3, spin: Math.PI * 2 } : tier === 5 ? { dur: 1.6, arc: 1.7, spin: Math.PI * 4 } : tier === 4 ? { dur: 1.0, arc: 1.2, spin: Math.PI * 2 } : { dur: FLY, arc: tier === 0 ? 0.5 : 0.9 };
      const centerPos = new THREE.Vector3(0, 0.006 + (this.under.length + extras.length) * 0.009 + 0.012, 0), centerQ = this.upQ(rnd(-0.15, 0.15));
      if (show) {
        // the card floats up above the table, the camera circles it, then it slams down in the middle
        mesh.userData.hold = true;
        const hp = new THREE.Vector3(0, 1.5, 0), faceQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(this.camera.position, hp, new THREE.Vector3(0, 1, 0)));
        this.moveCard(mesh, hp, faceQ, opts); // rises while turning smoothly to face the viewer
        extras.forEach((m, i) => { m.userData.hold = true; this.moveCard(m, hp, faceQ, { ...opts, delay: 0.05 * (extras.length - i) }); });
        const toPile = (m) => { const u = m.userData; u.jx = rnd(-0.14, 0.14); u.jz = rnd(-0.1, 0.1); u.jr = rnd(-0.5, 0.5); this.under.push(m); };
        // a big moment (winning card, long chain, combo) rolls a wilder version
        const boost = game.winner !== null || (ev?.chain || 0) >= 3 || !!group;
        this.showcase.beginHover(group || game.center, mesh, centerPos, centerQ, extras, toPile, { boost });
      } else this.moveCard(mesh, centerPos, centerQ, opts);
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
      // cards only fly from the deck on the deal or when this bot draws; otherwise the fan simply stays full
      const fromDeck = !ev || (ev.type === 'draw' && ev.player === i);
      while (f.length < c) {
        if (fromDeck) f.push(this.newCardAt(0, this.deckPos(this.deckStack.length), this.downQ(), 'back'));
        else { const t = this.fanTarget(i, count, f.length, c); f.push(this.newCardAt(0, t.pos, t.quat, 'back')); }
      }
      while (f.length > c) this.remove(f.pop());
    }
    this.layoutFans(true);

    this.syncDeck();
    this.updateTags();
    if (ev?.type === 'change') {
      this.particles.emit(this.arrow.root.position, 70, { color: game.direction === 'ascending' ? 0xe07a3f : 0x3f8fe0, speed: 1.6, life: 1.1, gravity: -0.4, spread: 1.6, up: 0.2 });
    }
    if (ev) {
      if (ev.type === 'play') { sfx.play('play'); if (cardMeta(ev.card).tier >= 2) setTimeout(() => sfx.play('sparkle'), 300); }
      else if (ev.type === 'draw') sfx.play('draw');
      else if (ev.type === 'change') sfx.play('change');
    } else sfx.play('deal');
    if (ev && (ev.type === 'play' || ev.type === 'draw') && this.persons[ev.player]) this.persons[ev.player].userData.act = { t0: this.clock.elapsedTime };
    if (game.winner !== null) { this.confettiUntil = this.clock.elapsedTime + 6; if (ev?.type === 'play') this.pendingVictory = game.winner; }
    if (ev && this.persons[ev.player]) this.persons[ev.player].userData.hesitate = null;
    if ((ev?.type === 'play' && !ev.quick) || ev?.type === 'draw' || ev?.type === 'change') {
      const n = ev.cards?.length || 1;
      this.bubble(ev.player, ev.type === 'play' ? (n > 1 ? `${ev.cards[0]}→${ev.card}!` : `${ev.card}!`) : ev.type === 'draw' ? '+1' : '⇅');
    }
    if (ev?.type === 'play' && !ev.quick) this.bonusFx(ev);
    if (ev?.type === 'draw') this.emote(ev.player, 'annoyed', 1.3);
    void old;
  }

  // ---------- combo / chain / reverse: the bigger the play, the bigger the effect ----------
  bonusFx(ev) {
    const combo = ev.cards?.length || 1, chain = ev.chain || 1;
    const power = (combo - 1) + (chain - 1) * 0.7 + (ev.reverse ? 1.2 : 0);
    if (power <= 0) return;
    const at = new THREE.Vector3(0, 0.1, 0);
    const col = ev.reverse ? 0xff4ad2 : combo > 1 ? 0x4ad8ff : 0xffb43a;
    setTimeout(() => {
      this.particles.emit(at, Math.min(260, 40 + power * 45), { color: col, hueJitter: 0.12, speed: 1.2 + power * 0.3, life: 1 + power * 0.1, spread: 1.6, up: 0.7 });
      for (let i = 0; i < Math.min(4, 1 + Math.floor(power)); i++) this.fx.ring(at, i % 2 ? 0xffffff : col, { size: 1.6 + i * 1.1, dur: 0.9, delay: i * 0.1 });
      this.shakeAmp = Math.max(this.shakeAmp, Math.min(0.06, 0.012 * power));
      sfx.play('sparkle');
    }, 380);
    // reactions: the player cheers on a big play, the others are taken aback
    if (power >= 1.5) {
      this.emote(ev.player, 'excited', 1.8);
      for (const p of this.persons) if (p && p.userData.index !== ev.player && Math.random() < 0.7) this.emote(p.userData.index, 'surprised', 0.9 + Math.random() * 0.5);
    }
  }

  emote(player, kind, secs) {
    const p = this.persons[player];
    if (p) p.userData.emote = { kind, until: this.clock.elapsedTime + secs };
  }

  // a bot is making up its mind: hard (0..1) = how torn it is
  think(player, hard) {
    const p = this.persons[player];
    if (p) p.userData.hesitate = { t0: this.clock.elapsedTime, hard };
  }

  // true while a card cinematic (hover, show or victory) owns the table
  showBusy() { return this.showcase.active || this.pendingVictory != null || !!this.vicWait; }

  // cards picked for a combo stay lifted in the hand
  setSelected(nums) {
    this.selected = new Set(nums);
  }

  // ---------- special effects when rare cards land ----------
  landFx(n) {
    const meta = cardMeta(n);
    if (meta.tier < 1) return; // 40s-60s: nothing at all
    const f = this.showcase.follow;
    if (f && f.ns.length > 1 && f.ns.includes(n) && this.showcase.play(f.ns)) return; // a combo's mixed cinematic
    if (isShowcase(n) && this.showcase.play(n)) return; // 1-5 and 100-104 get their own cinematic
    const c = hueColor(meta.hue, 0.6), t = this.clock.elapsedTime;
    const origin = new THREE.Vector3(0, 0, 0);
    // the further from 52/53, the stronger the camera move: tiny nudge -> sway -> push-in + shake
    const amt = [0, 1.2, 2.5, 4, 6, 8][meta.tier] * (n % 3 === 0 ? -0.8 : 1); // some cards push in, some pull out
    this.fovPunch = { t0: t, dur: 0.35 + meta.tier * 0.08, amt };
    // each number picks its own move: drift, bob, roll, pan or push, in its own direction and speed
    this.sway = { t0: t, dur: (0.6 + meta.tier * 0.15) * (0.85 + (n % 4) * 0.1), amp: 0.012 * meta.tier * (0.8 + (n % 5) * 0.12), kind: n % 5, dir: n % 2 ? 1 : -1 };
    if (meta.tier >= 2) this.shakeAmp = Math.max(this.shakeAmp, 0.006 * meta.tier);
    this.fx.ring(origin, c, { size: 1 + meta.tier * 0.5 });
    if (meta.tier < 3) return;
    this.fx.ring(origin, c, { delay: 0.12, size: 3.2 });
    if (meta.tier < 4) return;
    this.fx.light(origin, c);
    this.fx.pillar(origin, c, { dur: 1.1, height: 5 });
    this.shakeAmp = Math.max(this.shakeAmp, 0.035);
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
      if (l.player !== undefined) continue; // speech bubbles are not seat tags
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
      const danger = g.hands.some((h, k) => k !== i && h.length <= 2) && g.hands[i].length > 5; // someone else is about to win
      p.userData.mood = g.winner === i ? 'happy' : g.winner !== null ? 'sad' : p.userData.active ? 'think' : danger ? 'worried' : g.hands[i].length === fewest ? 'smug' : 'calm';
    }
    this.arrow.setDirection(g.direction === 'ascending');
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

  downgrade(why) {
    if (this.fallback >= 3) return;
    this.fallback++;
    console.warn(`Graphics fallback ${this.fallback}: ${why}`);
    if (this.fallback === 1) {
      this.renderer.shadowMap.enabled = false; this.sun.castShadow = false;
      this.scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    } else this.simplifyMaterials();
    this._checkAt = this.frame + 90;
    if (!this._fbNote) {
      this._fbNote = document.createElement('div'); this._fbNote.className = 'fbnote'; this.overlay.appendChild(this._fbNote);
    }
    this._fbNote.textContent = `Compatibility graphics mode ${this.fallback}`;
  }
  simplifyMaterials() {
    const C = this.fallback >= 3 ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    this._conv = this._conv || new Map();
    const conv = (m) => {
      if (!m || !(m.isMeshStandardMaterial || (this.fallback >= 3 && m.isMeshLambertMaterial))) return m;
      if (this._conv.has(m)) return this._conv.get(m);
      const o = { color: m.color, map: m.map, transparent: m.transparent, opacity: m.opacity, side: m.side, blending: m.blending, depthWrite: m.depthWrite };
      if (this.fallback < 3) { o.flatShading = m.flatShading; o.emissive = m.emissive; o.emissiveMap = m.emissiveMap; o.emissiveIntensity = m.emissiveIntensity; }
      else { o.color = m.color.clone(); if (m.emissive) o.color.add(m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1)); o.color.r = Math.min(1, o.color.r); o.color.g = Math.min(1, o.color.g); o.color.b = Math.min(1, o.color.b); }
      const n = new C(o); this._conv.set(m, n);
      if (this.tableMat === m) { this.tableMat = n; }
      return n;
    };
    this.scene.traverse((o) => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
    this._convTick = true;
  }

  // Self-check: the felt (green) must be visible at a known spot; a sky-colored pixel there means lit objects failed to draw.
  checkPicture() {
    if (this.showcase.active || this.frame < this._checkAt || this.frame < 100) return;
    if (this.frame > 700) { this.tableCheckOk = true; return; } // only a start-up check
    this._checkAt = this.frame + 120;
    const gl = this.renderer.getContext(), c = this.renderer.domElement, px = new Uint8Array(4);
    let green = false, last = '';
    for (const [x, z] of [[1.2, 0.4], [-1.2, 0.4], [0, -1.4], [2, -0.8]]) {
      const v = new THREE.Vector3(x, 0, z).project(this.camera);
      gl.readPixels(Math.round(((v.x + 1) / 2) * c.width), Math.round(((v.y + 1) / 2) * c.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      last = `${px[0]},${px[1]},${px[2]}`;
      if (px[1] > px[2] + 6 && px[1] > px[0] + 6) { green = true; break; }
    }
    if (green) this.tableCheckOk = true;
    else if (this.fallback < 3) this.downgrade(`table not visible (pixel ${last})`);
  }

  lowerQuality() {
    this.quality += 1;
    if (this.quality === 1) { this.dpr = 1; this.renderer.setPixelRatio(1); this.resize(); }
    if (this.quality === 2) this.sun.castShadow = false; // keep the shadow code path; just stop rendering the shadow map
  }

  // Build + upload card textures a few per frame so drawing a card never stutters.
  prewarm() {
    let n = 1;
    const step = () => {
      if (!this.game || n > 104) return;
      for (let i = 0; i < 2 && n <= 104; i++, n++) this.renderer.initTexture(texture(n));
      setTimeout(step, 16);
    };
    this.renderer.initTexture(texture(0));
    setTimeout(step, 400);
  }

  // ---------- interaction ----------
  pick() {
    this.raycaster.layers.enable(1);
    this.raycaster.setFromCamera(this.pointer, this.handCam);
    const hits = this.raycaster.intersectObjects([...this.handMap.values()], false);
    return hits.length ? hits[0].object : null;
  }

  resize() {
    const p = this.canvas.parentElement;
    const w = p.clientWidth || 800, h = p.clientHeight || 600;
    this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h, this.dpr);
    // Phones held upright: the camera sits further back and higher with a wider view, so the whole table
    // and everyone at it still fit; the hand gets its own wider view so all cards fit across the screen.
    const a = w / h, tall = a < 0.9;
    const deg = THREE.MathUtils.radToDeg, rad = THREE.MathUtils.degToRad;
    this.baseFov = tall ? Math.min(92, 2 * deg(Math.atan(Math.tan(rad(31)) / a))) : a < 1.3 ? 58 : 50;
    this.handFov = tall ? Math.min(100, 2 * deg(Math.atan(Math.tan(rad(23)) / a))) : this.baseFov;
    this.portrait = tall;
    pfxUniforms.uPx.value = (h * this.dpr) / (2 * Math.tan((this.baseFov * Math.PI) / 360));
    this.handFrame.position.set(0, tall ? 1.8 : 1.35, tall ? 5.5 : 4.7);
    this.handFrame.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(this.handFrame.position, new THREE.Vector3(0, tall ? -0.25 : -0.05, 0.3), new THREE.Vector3(0, 1, 0)));
    this.handFrame.updateMatrixWorld(true);
    this.camera.aspect = a; this.handCam.aspect = a; this.handCam.fov = this.handFov; this.handCam.updateProjectionMatrix();
    if (!this.showcase?.active) { this.camera.position.copy(this.handFrame.position); this.camera.quaternion.copy(this.handFrame.quaternion); }
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    if (this.game) this.layoutHand(false);
  }

  // ---------- render loop ----------
  tick() {
    const raw = this.clock.getDelta();
    // hit-stop then slow-motion right after a big impact (virtual time: the clock is wound back by the slowed part)
    let ts = 1;
    if (this.slowmo) { const r = (performance.now() - this.slowmo) / 1000; if (r > 0.95) this.slowmo = null; else ts = r < 0.1 ? 0.03 : 0.3 + 0.7 * Math.pow((r - 0.1) / 0.85, 1.5); }
    const dt = Math.min(raw, 0.05) * ts;
    this.clock.elapsedTime -= raw * (1 - ts);
    const t = this.clock.elapsedTime;

    // hover (calm lift of 0.07, only on hand cards)
    this.frame++;
    const show = this.showcase.active;
    const hov = this.pointer.x > -2 && !show && this.frame % 2 === 0 ? this.pick() : (this._hov && !show ? this._hov : null);
    this._hov = hov;
    this.canvas.style.cursor = hov ? 'pointer' : 'default';
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.handFrame.quaternion);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.handFrame.quaternion);
    for (const m of this.cards) {
      const u = m.userData;
      applyVisibility(m);
      const a = u.anim;
      if (a) {
        let k = (t - a.start) / a.dur;
        if (k < 0) continue;
        if (k >= 1) {
          m.position.copy(a.to); m.quaternion.copy(a.toQ); u.anim = null;
          if (m === this.centerMesh && u.n && !u.hold) {
            const meta = cardMeta(u.n);
            if (meta.tier >= 1) this.particles.emit(new THREE.Vector3(m.position.x, 0.08, m.position.z), meta.tier === 1 ? 10 : 26 + meta.tier * 24, { color: hueColor(meta.hue), speed: 1.4 + meta.tier * 0.35, life: 0.9 + meta.tier * 0.12, spread: 1.4, up: 0.5 });
            this.landFx(u.n);
            if (this.pendingVictory != null) { // the winning card: play the victory cinematic after its own effect
              const w = this.pendingVictory; this.pendingVictory = null;
              const wait = this.showcase.cur ? this.showcase.cur.cfg.dur * 1000 + 250 : meta.tier >= 3 ? 1000 : 500;
              this.vicWait = true;
              setTimeout(() => { this.vicWait = false; if (this.game?.winner === w) this.showcase.victory(w); }, wait);
            }
          } else if (u.fresh) {
            u.fresh = false;
            if (cardMeta(u.n).tier >= 2) this.particles.emit(m.position, 14, { color: 0xffd96a, speed: 0.8, life: 0.7, gravity: -0.6, spread: 0.6 });
          }
        } else {
          const e = ease(k);
          m.position.lerpVectors(a.from, a.to, e);
          m.position.y += Math.sin(Math.PI * e) * a.arc;
          m.quaternion.slerpQuaternions(a.fromQ, a.toQ, e);
          if (a.spin) m.quaternion.premultiply(qy(a.spin * e));
          if (u.n && cardMeta(u.n).tier >= 3 && Math.random() < 0.8) {
            this.particles.emit(m.position, cardMeta(u.n).tier >= 5 ? 6 : 2, { color: hueColor(cardMeta(u.n).hue), speed: 0.35, life: 0.6, gravity: -0.3, spread: 0.5, up: 0.1 });
          }
        }
      }
      if (u.halo) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3 + u.n);
        u.halo.material.color.setHSL(u.haloHue, 1, (0.16 + 0.2 * pulse) * (u.haloBase || 0.6));
      }
      if (this.handMap.get(u.n) === m && !u.anim) {
        u.lift += (Math.max(this.selected?.has(u.n) ? 0.16 : 0, hov === m ? 0.07 : 0) - u.lift) * Math.min(1, dt * 9);
        m.position.copy(u.home).addScaledVector(up, u.lift).addScaledVector(fwd, u.lift * 0.3);
        // face the mouse when it is near: the closer, the more the card turns toward it
        let tx = 0, ty = 0;
        if (this.pointer.x > -2) {
          const c = this._v.copy(u.home).project(this.handCam);
          const dx = this.pointer.x - c.x, dy = this.pointer.y - c.y;
          const near = Math.max(0, 1 - Math.hypot(dx * this.handCam.aspect, dy) / 0.85);
          const w = Math.pow(near, 1.4) * (hov === m ? 1 : 0.8);
          ty = THREE.MathUtils.clamp(dx * this.handCam.aspect * 1.4, -1, 1) * 1.0 * w;
          tx = THREE.MathUtils.clamp(-dy * 1.4, -1, 1) * 1.0 * w;
        }
        u.tx = (u.tx || 0) + (tx - (u.tx || 0)) * Math.min(1, dt * 10);
        u.ty = (u.ty || 0) + (ty - (u.ty || 0)) * Math.min(1, dt * 10);
        if (u.homeQ) m.quaternion.copy(u.homeQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(u.tx, u.ty, 0)));
      }
    }

    // people + arrow + effects
    for (const p of this.persons) if (p) animatePerson(p, t, dt);
    this.arrow.update(t, dt);
    this.fx.update(dt);

    // camera: showcase owns it while playing; otherwise shake + fov punch (the hand stays on its own frame)
    const controlled = this.showcase.update(t, dt);
    const swaying = !controlled && this.sway && t - this.sway.t0 < this.sway.dur;
    if (controlled) { /* showcase drives the camera */ } else if (this.shakeAmp > 0.0015 || swaying) {
      const a = this.shakeAmp;
      let sx = 0, sy = 0, sz = 0, yaw = 0, roll = 0;
      if (swaying) {
        const S = this.sway, k = (t - S.t0) / S.dur, w = Math.sin(Math.PI * 2 * k) * Math.sin(Math.PI * k) * S.amp * 6 * S.dir, e = Math.sin(Math.PI * k) * S.amp * 6;
        if (S.kind === 0) { sx = w; yaw = -w * 0.1; }
        else if (S.kind === 1) { sy = e * 0.5 * S.dir; }
        else if (S.kind === 2) { roll = w * 0.12; }
        else if (S.kind === 3) { yaw = w * 0.12; }
        else { sz = -e * 0.8 * S.dir; }
      }
      this.camera.position.set(this.handFrame.position.x + sx + rnd(-a, a), this.handFrame.position.y + sy + rnd(-a, a), this.handFrame.position.z + sz + rnd(-a, a));
      this.camera.quaternion.copy(this.handFrame.quaternion).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, roll + rnd(-a, a) * 0.3)));
      this.shakeAmp *= Math.pow(0.04, dt);
      if (!swaying) this.sway = null;
    } else if (this.shakeAmp !== 0) {
      this.shakeAmp = 0;
      this.camera.position.copy(this.handFrame.position); this.camera.quaternion.copy(this.handFrame.quaternion);
    }
    if (!controlled && this.fovPunch) {
      const k = (t - this.fovPunch.t0) / this.fovPunch.dur;
      this.camera.fov = this.baseFov - this.fovPunch.amt * Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
      this.camera.updateProjectionMatrix();
      if (k >= 1) { this.fovPunch = null; this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix(); }
    }
    // snow / embers during mythic cards
    if (t < this.rainUntil) {
      for (let k = 0; k < 4; k++) {
        const pos = new THREE.Vector3((Math.random() - 0.5) * 7, this.rain.rise ? 0.1 : 3.4, (Math.random() - 0.5) * 6);
        this.particles.emit(pos, 1, { color: this.rain.color, hueJitter: 0.03, speed: 0.25, life: 3, gravity: this.rain.rise ? 0.5 : -0.25, spread: 0.6, up: this.rain.rise ? 0.8 : -0.3 });
      }
    }

    // sheen sweep on rare cards
    pfxUniforms.uTime.value = t;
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

    // shadows refresh every few frames (people move slowly); adapt quality if frames are slow
    const every = this.quality === 0 ? 3 : 8;
    // the shadow map must exist before the first lit draw (an unrendered one makes every lit object fail to draw on real GPUs)
    if (this.quality < 2 && (this.frame < 8 || this.frame % every === 0)) this.renderer.shadowMap.needsUpdate = true;
    this.slow = this.slow * 0.97 + dt * 0.03;
    if (this.frame > 120 && this.frame % 60 === 0 && this.slow > 0.032 && this.quality < 2) this.lowerQuality();
    // the hand slides out of the picture while a cinematic plays
    this.handOff += ((this.showcase.active ? 1 : 0) - this.handOff) * Math.min(1, raw * 7);
    this.handCam.position.copy(this.handFrame.position).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(this.handFrame.quaternion), this.handOff * 1.9);
    this.handCam.updateMatrixWorld(true);
    this.lounge.setOpen(Math.min(1, this.sky.mat.uniforms.uMix.value * 1.6)); this.lounge.update(t, dt);
    const usePost = !this.safe && this.fallback === 0 && this.quality === 0 && !this.noPost;
    if (usePost && !this.post) { try { this.post = new Post(this.renderer, this.scene, this.camera); this.resize(); } catch (e) { console.warn('post off', e); this.noPost = true; } }
    if (usePost && this.post) this.post.render(t, dt, show); else this.renderer.render(this.scene, this.camera);
    const bg = this.scene.background; this.scene.background = null; // second pass must not repaint the background
    this.renderer.autoClear = false; this.renderer.clearDepth(); this.renderer.render(this.scene, this.handCam); this.renderer.autoClear = true;
    this.scene.background = bg;
    if (this.fallback < 3 && !this.tableCheckOk) this.checkPicture();
    if (this._convTick && this.frame % 40 === 0) this.simplifyMaterials(); // props created later (ice, rocks, coins) get converted too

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
    this.scene.traverse((o) => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose?.(); }
    });
    this.post?.dispose();
    this.renderer.dispose();
  }
}
