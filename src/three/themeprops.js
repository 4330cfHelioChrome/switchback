// 3D scenery for the ten "mini" themes (cards 6-10, 95-99). Each builder returns { group, update(el, k, dt, out) }:
// k = progress 0..1 of the show, out = fade-out factor 1..0.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const emis = (color, ei = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: ei, roughness: 0.4, metalness: 0.1, ...extra });
const grow = (k, out, d = 0) => Math.max(0.001, sm(0.04 + d, 0.3 + d, k) * out);

function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = () => canvasTex(128, (x, S) => { const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); });
function glowSprite(color, scale, op = 0.8) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.scale.setScalar(scale); return m;
}
function face(mesh, cam) { mesh.quaternion.copy(cam.quaternion); }

// ---------- 6 DEEP SEA ----------
function deepSea(c) {
  const group = new THREE.Group(), jellies = [], shafts = [];
  const cols = [0xff6ad5, 0x4dfff0, 0xb58bff, 0xffa0e8, 0x6affc8];
  for (let i = 0; i < 6; i++) {
    const col = cols[i % cols.length], g = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, transparent: true, opacity: 0.6, roughness: 0.2, side: THREE.DoubleSide }));
    g.add(bell);
    const tents = [];
    for (let t = 0; t < 9; t++) { const a = (t / 9) * Math.PI * 2, tn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.004, 1.1, 5), emis(col, 1.2)); tn.geometry.translate(0, -0.55, 0); tn.position.set(Math.cos(a) * 0.28, -0.02, Math.sin(a) * 0.28); g.add(tn); tents.push(tn); }
    g.add(glowSprite(col, 1.8, 0.35));
    const a = (i / 6) * Math.PI * 2 + rnd(-0.3, 0.3), r = rnd(2.4, 4.2);
    g.userData = { bx: Math.cos(a) * r, bz: Math.sin(a) * r - 0.5, by: rnd(1.0, 2.8), ph: rnd(0, 6), bell, tents, s: rnd(0.8, 1.5) };
    group.add(g); jellies.push(g);
  }
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 14), new THREE.MeshBasicMaterial({ color: 0x7adfff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); s.position.set(-5 + i * 2.6, 6, -4 - i * 0.6); s.rotation.z = 0.35; group.add(s); shafts.push(s); }
  return { group, update(el, k, dt, out) {
    for (const j of jellies) { const u = j.userData, g = grow(k, out) * u.s, p = Math.sin(el * 2.2 + u.ph);
      j.position.set(u.bx + Math.sin(el * 0.4 + u.ph) * 0.5, u.by + Math.sin(el * 0.8 + u.ph) * 0.3, u.bz); j.scale.setScalar(g); u.bell.scale.set(1 + 0.12 * p, 1 - 0.18 * p, 1 + 0.12 * p);
      u.tents.forEach((t, i) => { t.rotation.z = Math.sin(el * 2 + i + u.ph) * 0.25; t.rotation.x = Math.cos(el * 1.7 + i) * 0.25; }); }
    shafts.forEach((s, i) => { s.material.opacity = 0.13 * sm(0.05, 0.3, k) * out * (0.7 + 0.3 * Math.sin(el * 1.2 + i)); });
  } };
}

// ---------- 7 CRYSTAL CAVE ----------
function crystalCave() {
  const group = new THREE.Group(), prisms = [], gems = [];
  const cols = [0x7dffe9, 0xff7ad9, 0xa98bff, 0x7db6ff];
  const mats = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88, flatShading: true }));
  for (let i = 0; i < 18; i++) {
    const h = rnd(0.9, 2.4), r = rnd(0.1, 0.2), geo = new THREE.CylinderGeometry(0.0, r, h, 6, 1); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, mats[i % 4]); const a = (i / 18) * Math.PI * 2 + rnd(-0.1, 0.1), rr = rnd(2.6, 3.3);
    m.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); m.rotation.set(Math.sin(a) * rnd(0.2, 0.55), rnd(0, 6), -Math.cos(a) * rnd(0.2, 0.55)); m.userData.d = rnd(0, 0.2); group.add(m); prisms.push(m);
  }
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(rnd(0.08, 0.16)), mats[i % 4]); m.userData = { a: rnd(0, 6.3), r: rnd(1.2, 3), y: rnd(0.8, 2.6), sp: rnd(0.3, 0.8) * (i % 2 ? 1 : -1) }; group.add(m); gems.push(m); }
  const light = new THREE.PointLight(0xb08bff, 0, 12); light.position.set(0, 1.5, 0); group.add(light);
  return { group, update(el, k, dt, out) {
    for (const m of prisms) { const g = grow(k, out, m.userData.d); m.scale.set(1, g, 1); }
    for (const m of gems) { const u = m.userData, g = grow(k, out); m.position.set(Math.cos(u.a + el * u.sp) * u.r, u.y + Math.sin(el * 1.5 + u.a) * 0.15, Math.sin(u.a + el * u.sp) * u.r); m.rotation.x += dt * 1.2; m.rotation.y += dt * 1.6; m.scale.setScalar(g); }
    light.intensity = 25 * sm(0.05, 0.3, k) * out * (0.8 + 0.2 * Math.sin(el * 3));
  } };
}

// ---------- 8 SPIRIT FOREST ----------
function spiritForest() {
  const group = new THREE.Group(), shrooms = [], trees = [];
  const dark = new THREE.MeshStandardMaterial({ color: 0x082a24, roughness: 1, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const t = new THREE.Group(), h = rnd(4, 7); const a = -Math.PI * 0.95 + (i / 15) * Math.PI * 0.9 + rnd(-0.05, 0.05), r = rnd(7, 11);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, h * 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1 })); trunk.position.y = h * 0.2; t.add(trunk);
    for (let k = 0; k < 3; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5 - k * 0.35, h * 0.38, 7), dark); cone.position.y = h * (0.42 + k * 0.2); t.add(cone); }
    t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); t.userData.d = rnd(0, 0.2); group.add(t); trees.push(t);
  }
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(), r = rnd(0.12, 0.26), a = (i / 12) * Math.PI * 2 + rnd(-0.2, 0.2), rr = rnd(2.4, 3.2);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.32, r * 1.6, 8), new THREE.MeshStandardMaterial({ color: 0xe8f6ee, emissive: 0x2a5a4a, emissiveIntensity: 0.4 })); stem.position.y = r * 0.8; g.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), emis(i % 3 ? 0x5ffcd8 : 0xa8ff6a, 1.3)); cap.position.y = r * 1.6; cap.scale.y = 0.75; g.add(cap);
    g.add(glowSprite(i % 3 ? 0x5ffcd8 : 0xa8ff6a, r * 7, 0.45)); g.children[2].position.y = r * 1.6;
    g.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); g.userData = { d: rnd(0, 0.25), ph: rnd(0, 6) }; group.add(g); shrooms.push(g);
  }
  return { group, update(el, k, dt, out, cam) {
    for (const t of trees) { const g = grow(k, out, t.userData.d); t.scale.set(1, g, 1); }
    for (const s of shrooms) { const g = grow(k, out, s.userData.d) * (1 + 0.06 * Math.sin(el * 3 + s.userData.ph)); s.scale.setScalar(g); s.children[2].quaternion.copy(cam.quaternion); }
  } };
}

// ---------- 9 MOONLIGHT ----------
function moonlight() {
  const group = new THREE.Group();
  const moonTex = canvasTex(256, (x, S) => { const g = x.createRadialGradient(S * 0.4, S * 0.4, 10, S / 2, S / 2, S / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bcd0f0'); x.fillStyle = g; x.fillRect(0, 0, S, S); for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(120,140,180,${0.15 + Math.random() * 0.25})`; x.beginPath(); x.arc(Math.random() * S, Math.random() * S, 8 + Math.random() * 26, 0, 6.3); x.fill(); } });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 20), new THREE.MeshBasicMaterial({ map: moonTex })); moon.position.set(-3.5, 6.5, -14); group.add(moon);
  const halo = glowSprite(0xbfd4ff, 14, 0.7); halo.position.copy(moon.position); halo.position.z += 0.5; group.add(halo);
  const sp = new Float32Array(300 * 3); for (let i = 0; i < 300; i++) { const a = rnd(0, 6.28), e = rnd(0.1, 1.3), r = 38; sp[i * 3] = Math.cos(a) * Math.cos(e) * r; sp[i * 3 + 1] = Math.sin(e) * r; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0, depthWrite: false })); group.add(stars);
  const cloudTex = canvasTex(128, (x, S) => { for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); const px = 20 + Math.random() * 88, py = 44 + Math.random() * 40; x.save(); x.translate(px, py); g.addColorStop(0, 'rgba(200,215,245,.5)'); g.addColorStop(1, 'rgba(200,215,245,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 30, 0, 6.3); x.fill(); x.restore(); } });
  const clouds = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0, depthWrite: false })); m.position.set(rnd(-10, 10), rnd(3, 8), -10 - i); m.userData.sp = rnd(0.15, 0.4); group.add(m); clouds.push(m); }
  return { group, update(el, k, dt, out) {
    const a = sm(0.02, 0.3, k) * out; moon.scale.setScalar(0.6 + 0.4 * a); halo.material.opacity = 0.7 * a * (0.85 + 0.15 * Math.sin(el * 1.5)); stars.material.opacity = a;
    for (const m of clouds) { m.position.x += m.userData.sp * dt; if (m.position.x > 12) m.position.x = -12; m.material.opacity = 0.7 * a; }
  } };
}

// ---------- 10 CLOCKWORK ----------
function gearGeo(r, teeth, thick) {
  const s = new THREE.Shape(), n = teeth * 2;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = i % 2 ? r * 0.82 : r, a2 = a + Math.PI / n * 0.5; const x1 = Math.cos(a) * rr, y1 = Math.sin(a) * rr, x2 = Math.cos(a2) * rr, y2 = Math.sin(a2) * rr; if (i === 0) s.moveTo(x1, y1); else s.lineTo(x1, y1); s.lineTo(x2, y2); }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true); s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.15, bevelThickness: thick * 0.15, bevelSegments: 1 });
}
function clockwork() {
  const group = new THREE.Group(), gears = [];
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89a4a, emissive: 0x3a1c00, emissiveIntensity: 0.6, metalness: 0.85, roughness: 0.35 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb8683a, emissive: 0x2a0e00, emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.4 });
  const spec = [[-5.2, 3.2, -6, 2.4, 14, 1], [-1.9, 2.0, -6.2, 1.6, 10, -1], [3.2, 3.6, -7, 3.0, 18, -1], [6.4, 1.4, -5.2, 1.5, 9, 1], [-6.8, 0.8, -3.5, 1.2, 8, -1], [0.5, 5.6, -9, 3.4, 20, 1], [7.2, 4.8, -4, 1.1, 8, 1]];
  spec.forEach(([x, y, z, r, t, dir], i) => { const m = new THREE.Mesh(gearGeo(r, t, 0.35), i % 2 ? copper : brass); m.position.set(x, y, z); m.userData = { dir, sp: 0.9 / r, base: new THREE.Vector3(x, y, z), d: i * 0.03 }; group.add(m); gears.push(m); });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.04, 8, 90), emis(0xffc060, 1)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; group.add(ring);
  return { group, update(el, k, dt, out) {
    for (const g of gears) { const s = grow(k, out, g.userData.d); g.scale.set(s, s, s); g.rotation.z += g.userData.dir * g.userData.sp * dt * 2; g.position.y = g.userData.base.y - (1 - s) * 2; }
    ring.material.emissiveIntensity = 0.6 + 0.5 * Math.sin(el * 3); ring.scale.setScalar(grow(k, out));
  } };
}

// ---------- 95 DESERT SUNSET ----------
function desert() {
  const group = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshBasicMaterial({ color: 0xffd27a })); sun.position.set(0, 2.2, -17); group.add(sun);
  const halo = glowSprite(0xffa040, 16, 0.8); halo.position.set(0, 2.2, -16.5); group.add(halo);
  const sand = new THREE.MeshStandardMaterial({ color: 0xa8502a, roughness: 1, flatShading: true });
  const dunes = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), sand); const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.9; m.scale.set(rnd(5, 8), rnd(1.2, 2.2), rnd(2.5, 4)); m.position.set(Math.cos(a) * 11, -0.6, Math.sin(a) * 11); m.userData.d = rnd(0, 0.15); group.add(m); dunes.push(m); }
  const cactus = []; const cmat = new THREE.MeshStandardMaterial({ color: 0x1f4a2a, roughness: 0.9 });
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.8, 10), cmat); body.position.y = 0.9; g.add(body); for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 8), cmat); arm.position.set(s * 0.38, 1.1 + s * 0.15, 0); g.add(arm); const up = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), cmat); up.position.set(s * 0.58, 1.5 + s * 0.15, 0); g.add(up); }
    const a = -Math.PI * 0.8 + i * 0.5; g.position.set(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5 - 1); g.userData.d = rnd(0, 0.2); group.add(g); cactus.push(g); }
  const weed = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshBasicMaterial({ color: 0x6a3a1a, wireframe: true })); weed.position.set(-6, 0.4, 2.6); group.add(weed);
  return { group, update(el, k, dt, out) {
    sun.scale.setScalar(0.5 + 0.5 * sm(0, 0.3, k)); sun.position.y = 2.2 - 1.8 * sm(0.2, 1, k); halo.position.y = sun.position.y; halo.material.opacity = 0.8 * out;
    for (const d of dunes) d.scale.y = Math.max(0.01, d.userData.d * 0 + d.scale.y * 1) ; // static ridge
    for (const c of cactus) { const g = grow(k, out, c.userData.d); c.scale.set(1, g, 1); }
    weed.position.x = -6 + 12 * (k * 1.1); weed.rotation.z -= dt * 6; weed.position.y = 0.4 + Math.abs(Math.sin(el * 6)) * 0.25; weed.visible = out > 0.05;
  } };
}

// ---------- 96 SAKURA ----------
function sakura() {
  const group = new THREE.Group(), blooms = [];
  const bark = new THREE.MeshStandardMaterial({ color: 0x3a1a28, roughness: 1 });
  const pinks = [0xffb0d0, 0xff8fbd, 0xffd0e4].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.8, flatShading: true }));
  for (const side of [-1, 1]) {
    const t = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 3.6, 8), bark); trunk.position.y = 1.8; trunk.rotation.z = -side * 0.12; t.add(trunk);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 2.2, 6), bark); br.position.set(-side * 0.9, 3.4, 0); br.rotation.z = side * 1.0; t.add(br);
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(0.7, 1.3), 1), pinks[i % 3]); b.position.set(rnd(-1.8, 1.0) * -side * -1, 3.4 + rnd(-0.2, 1.2), rnd(-0.9, 0.9)); b.userData = { s: b.scale.x, d: rnd(0, 0.2) }; t.add(b); blooms.push(b); }
    t.position.set(side * 6.2, 0, -2.2); t.userData = { side }; group.add(t);
  }
  return { group, update(el, k, dt, out) {
    group.children.forEach((t, i) => { const g = grow(k, out, i * 0.05); t.scale.setScalar(g); });
    for (const b of blooms) b.rotation.y += dt * 0.3;
  } };
}

// ---------- 97 SYNTHWAVE ----------
function synthwave() {
  const group = new THREE.Group();
  const sunMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uT,uA; void main(){ vec2 p = vUv-0.5; if(length(p)>0.5) discard; float y = vUv.y; float stripe = step(0.5, fract(y*14.0 - uT*0.3)); float cut = mix(1.0, stripe, smoothstep(0.55,0.1,y)); vec3 c = mix(vec3(1.0,0.2,0.6), vec3(1.0,0.9,0.3), y); gl_FragColor = vec4(c, cut*uA); }' });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), sunMat); sun.position.set(0, 4.2, -18); group.add(sun);
  const pts = []; const N = 40, S = 40; for (let i = -N / 2; i <= N / 2; i++) { pts.push(i * 1, 0, -S / 2, i * 1, 0, S / 2, -S / 2, 0, i * 1, S / 2, 0, i * 1); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const grid = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x37e6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); grid.position.y = -1.02; group.add(grid);
  const mts = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(2, 3.5), rnd(2.5, 5), 4), new THREE.MeshBasicMaterial({ color: 0xff3ea5, wireframe: true, transparent: true, opacity: 0 })); m.position.set(-14 + i * 4.6 + rnd(-1, 1), 0.6, -15); m.rotation.y = Math.PI / 4; group.add(m); mts.push(m); }
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.05, 8, 90), emis(0xff4dc8, 1.6)), r2 = new THREE.Mesh(new THREE.TorusGeometry(3.75, 0.04, 8, 90), emis(0x37e6ff, 1.6));
  for (const r of [r1, r2]) { r.rotation.x = Math.PI / 2; r.position.y = 0.03; group.add(r); }
  return { group, update(el, k, dt, out) {
    const a = sm(0.02, 0.25, k) * out; sunMat.uniforms.uA.value = a; sunMat.uniforms.uT.value = el;
    grid.material.opacity = 0.7 * a; grid.position.z = (el * 2) % 1; for (const m of mts) m.material.opacity = 0.8 * a;
    r1.scale.setScalar(grow(k, out)); r2.scale.setScalar(grow(k, out, 0.05)); r1.material.emissiveIntensity = 1.2 + Math.sin(el * 6); r2.material.emissiveIntensity = 1.2 + Math.sin(el * 6 + 2);
  } };
}

// ---------- 98 ROYAL ----------
function royal() {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0x6a4400, emissiveIntensity: 0.7, metalness: 0.95, roughness: 0.25 });
  const crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 0.32, 40, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band);
  const gemCols = [0xff3a5a, 0x3ad2ff, 0x4aff8a, 0xffe05a, 0xc06aff];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 6), gold); sp.position.set(Math.cos(a) * 0.6, 0.38, Math.sin(a) * 0.6); crown.add(sp);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075), emis(gemCols[i], 1.4)); gem.position.set(Math.cos(a) * 0.6, 0.68, Math.sin(a) * 0.6); crown.add(gem);
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), emis(gemCols[(i + 2) % 5], 1.2)); j.position.set(Math.cos(a + 0.6) * 0.6, 0, Math.sin(a + 0.6) * 0.6); crown.add(j); }
  crown.position.y = 1.6; group.add(crown);
  const light = new THREE.PointLight(0xffd070, 0, 12); light.position.set(0, 1.9, 1.2); group.add(light);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.035, 8, 80), emis(0xffd24a, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; group.add(ring);
  const pil = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 12), gold); p.position.set(Math.cos(a) * 3.3, 1.3, Math.sin(a) * 3.3); p.userData.d = i * 0.03; group.add(p); pil.push(p); }
  return { group, update(el, k, dt, out) {
    const g = grow(k, out); crown.scale.setScalar(g * 1.3); crown.rotation.y = el * 1.1; crown.position.y = 1.6 + Math.sin(el * 2) * 0.12;
    light.intensity = 40 * sm(0.04, 0.3, k) * out; ring.scale.setScalar(g); ring.material.emissiveIntensity = 0.8 + 0.5 * Math.sin(el * 4);
    for (const p of pil) p.scale.set(1, grow(k, out, p.userData.d), 1);
  } };
}

// ---------- 99 MATRIX ----------
function matrix() {
  const group = new THREE.Group(), N = 320;
  const geo = new THREE.BoxGeometry(0.06, 0.28, 0.06);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x4dff88, transparent: true, opacity: 0.85 }), N);
  mesh.frustumCulled = false; group.add(mesh);
  const st = Array.from({ length: N }, () => ({ x: rnd(-7, 7), y: rnd(0, 8), z: rnd(-8, 3), v: rnd(3, 8), s: rnd(0.5, 1.6) }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0x4dff88, wireframe: true, transparent: true, opacity: 0.8 })); cube.position.y = 1.8; group.add(cube);
  const cube2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xd6ffe0, wireframe: true, transparent: true, opacity: 0.9 })); cube2.position.y = 1.8; group.add(cube2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.04, 8, 90), new THREE.MeshBasicMaterial({ color: 0x4dff88 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; group.add(ring);
  return { group, update(el, k, dt, out) {
    const a = sm(0.02, 0.2, k) * out;
    st.forEach((s, i) => { s.y -= s.v * dt; if (s.y < -0.5) { s.y = 8; s.x = rnd(-7, 7); s.z = rnd(-8, 3); } m4.compose(ps.set(s.x, s.y, s.z), q.identity(), sc.set(a, a * s.s, a)); mesh.setMatrixAt(i, m4); });
    mesh.instanceMatrix.needsUpdate = true;
    cube.rotation.x = el * 0.8; cube.rotation.y = el * 1.1; cube2.rotation.x = -el * 1.3; cube2.rotation.z = el; cube.scale.setScalar(a * (1 + 0.08 * Math.sin(el * 5))); cube2.scale.setScalar(a); ring.scale.setScalar(a);
  } };
}


// ======================= distant grand vistas for the ten extreme themes =======================
// Layered ridge silhouettes (canvas-painted, hazier with distance), drifting mist, twinkling stars and one landmark each.
const TAU = Math.PI * 2;
const lit = (c, e = 0.5, extra = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.7, ...extra });
const hex = (c) => '#' + new THREE.Color(c).getHexString();

function wideTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function ridgeTex(base, rim, rough, seed, haze) {
  return wideTex(4096, 512, (x, W, H) => {
    const ph = [seed, seed * 1.7, seed * 2.9, seed * 4.1];
    const prof = (u) => { const r = rough; let v = 0.15 + 0.05 * Math.sin(u * TAU * 3 + ph[0]) + 0.09 * r * Math.sin(u * TAU * 7 + ph[1]) + 0.07 * r * Math.sin(u * TAU * 13 + ph[2]) + 0.045 * r * Math.sin(u * TAU * 29 + ph[3]) + 0.022 * r * Math.sin(u * TAU * 61 + ph[1]) + 0.012 * r * Math.sin(u * TAU * 113 + ph[2]) + 0.006 * r * Math.sin(u * TAU * 241 + ph[3]) + 0.003 * r * Math.sin(u * TAU * 523 + ph[0]); return Math.abs(v); };
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hex(rim)); g.addColorStop(0.1, hex(base)); g.addColorStop(0.8, hex(base)); g.addColorStop(1, hex(haze));
    x.fillStyle = g; x.beginPath(); x.moveTo(0, H);
    for (let px = 0; px <= W; px += 4) { const u = px / W; x.lineTo(px, H * (1 - prof(u))); }
    x.lineTo(W, H); x.closePath(); x.fill();
    // glowing rim along the crest
    x.save(); x.strokeStyle = hex(rim); x.lineWidth = 2.5; x.shadowColor = hex(rim); x.shadowBlur = 14; x.globalAlpha = 0.8; x.beginPath();
    for (let px = 0; px <= W; px += 4) { const u = px / W; x.lineTo(px, H * (1 - prof(u)) + 1); }
    x.stroke(); x.restore();
    // soft valley haze over the lower half
    const hz = x.createLinearGradient(0, H * 0.7, 0, H); hz.addColorStop(0, hex(haze) + '00'); hz.addColorStop(1, hex(haze) + 'ff'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = hz; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  });
}
function ridgeLayer(base, rim, haze, r, h, rough, seed, y = -1.5) {
  const tex = ridgeTex(base, rim, rough, seed, haze); tex.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 72, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false }));
  m.position.y = y + h / 2; m.rotation.y = seed; m.userData = { y0: m.position.y, h }; return m;
}
const ridges = (group, pal, over = {}) => [[pal.far, pal.rimFar, 44, 34, 0.7, 1.1], [pal.mid, pal.rimMid, 39, 26, 1, 2.3], [pal.near, pal.rimNear, 34, 17, 1.25, 3.7]].map(([b, r2, rad, h, rg, sd]) => {
  const m = ridgeLayer(b, r2, pal.haze, rad, h * (over.h || 1), rg * (over.rough || 1), sd); group.add(m); return m;
});
function mist(group, color, n = 14, y = [1, 7], op = 0.2, size = [18, 34]) {
  const t = glowTex(), arr = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending, fog: false })); m.scale.set(rnd(size[0], size[1]), rnd(size[0], size[1]) * 0.45, 1); m.userData = { a: rnd(0, TAU), r: rnd(24, 40), y: rnd(y[0], y[1]), sp: rnd(0.01, 0.035) * (i % 2 ? 1 : -1), o: op * rnd(0.6, 1) }; group.add(m); arr.push(m); }
  return arr;
}
function starField(group, n = 260, color = 0xffffff, size = 0.16) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), e = rnd(0.12, 1.35), r = 56; p[i * 3] = Math.cos(a) * Math.cos(e) * r; p[i * 3 + 1] = Math.sin(e) * r; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 3, sizeAttenuation: false, map: glowTex(), transparent: true, opacity: 0, depthWrite: false, fog: false, alphaTest: 0.02 })); group.add(pts); return pts;
}
// shared per-frame logic: rise + fade layers, drift mist, twinkle stars
function atmosUpdate(layers, mists, stars) {
  return (el, k, dt, out, cam) => {
    layers.forEach((m, i) => { const a = sm(0.0 + i * 0.07, 0.4 + i * 0.07, k) * out; m.material.opacity = a; m.position.y = m.userData.y0 - (1 - a) * 6; m.rotation.y += dt * 0.004 * (i + 1); });
    mists.forEach((m) => { const u = m.userData; u.a += u.sp * dt; m.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(el * 0.2 + u.a * 3) * 0.6, Math.sin(u.a) * u.r); m.quaternion.copy(cam.quaternion); m.material.opacity = u.o * sm(0.05, 0.5, k) * out; });
    if (stars) { stars.material.opacity = (0.75 + 0.25 * Math.sin(el * 2.4)) * sm(0, 0.4, k) * out; stars.rotation.y += dt * 0.01; }
  };
}
function discGlow(group, color, size, x, y, z, op = 0.8) { const d = glowSprite(color, size, op); d.position.set(x, y, z); d.material.fog = false; group.add(d); return d; }
function curtain(color, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h, 24, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; uniform float uT; void main(){ vUv=uv; vec3 p = position; p.x += sin(uv.y*3.0+uT*0.4+position.x*0.05)*3.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uT,uA; void main(){ float r = 0.5+0.5*sin(vUv.x*26.0+uT*0.7+sin(vUv.x*5.0+uT*0.3)*2.0); r = r*r*0.8+0.2; float f = smoothstep(0.0,0.2,vUv.y)*pow(1.0-vUv.y,1.5); gl_FragColor = vec4(uC*(0.6+r), f*r*uA*0.7); }' }));
}

const PAL = {
  1: { far: 0x8fc0e4, rimFar: 0xeaf8ff, mid: 0x4f86b8, rimMid: 0xcdeeff, near: 0x1f4468, rimNear: 0x9fd6ff, haze: 0xb4dcf5 },
  2: { far: 0x3a1a5a, rimFar: 0xe08aff, mid: 0x220c3a, rimMid: 0xb05aff, near: 0x0e0418, rimNear: 0x7a3ad0, haze: 0x2a0e4a },
  3: { far: 0x7a9098, rimFar: 0xe8fffa, mid: 0x4a5e68, rimMid: 0xb8f0e8, near: 0x22303a, rimNear: 0x8ad8d0, haze: 0xa8c4c8 },
  4: { far: 0x4a0e18, rimFar: 0xff6a5a, mid: 0x2a060e, rimMid: 0xe0302a, near: 0x100206, rimNear: 0x9a1418, haze: 0x3a0610 },
  5: { far: 0x3a4a1a, rimFar: 0xd8ff6a, mid: 0x22300e, rimMid: 0xa8ff3a, near: 0x101806, rimNear: 0x6ac81a, haze: 0x4a6a1a },
  100: { far: 0xc99238, rimFar: 0xfff0b0, mid: 0x9a6a20, rimMid: 0xffd870, near: 0x5a3a10, rimNear: 0xffc850, haze: 0xe8b860 },
  101: { far: 0x4a5478, rimFar: 0x9aa8d8, mid: 0x2a3250, rimMid: 0x6a78b0, near: 0x121828, rimNear: 0x4a5888, haze: 0x3a4466 },
  102: { far: 0x7a3a2e, rimFar: 0xffa070, mid: 0x4a2220, rimMid: 0xd06a48, near: 0x241010, rimNear: 0x9a3a28, haze: 0x6a2a28 },
  103: { far: 0x5a2418, rimFar: 0xff8a3a, mid: 0x30120c, rimMid: 0xff5a1a, near: 0x160806, rimNear: 0xc83a0a, haze: 0x7a2a10 },
  104: { far: 0x7a2a48, rimFar: 0xffc890, mid: 0x4a1636, rimMid: 0xff8a60, near: 0x220a22, rimNear: 0xc8486a, haze: 0x8a2a3a },
};
const MIST = { 1: 0xdff2ff, 2: 0x8a4ac8, 3: 0xe0f4f0, 4: 0x8a1a28, 5: 0x9acc3a, 100: 0xffd890, 101: 0x6a78a8, 102: 0xc07a5a, 103: 0xff7a3a, 104: 0xff9a70 };


// ---------- majesty layers shared by the ten extreme vistas ----------
const runeTex = () => canvasTex(1024, (x, S) => {
  const c = S / 2; x.translate(c, c); x.strokeStyle = '#fff'; x.fillStyle = '#fff';
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
  ring(500, 6); ring(470, 2); ring(392, 3); ring(370, 1.5); ring(250, 4); ring(232, 1.5); ring(120, 3);
  for (let i = 0; i < 36; i++) { // glyphs between the outer rings
    x.save(); x.rotate((i / 36) * TAU); x.translate(0, -432); x.lineWidth = 3; x.beginPath();
    const g = (i * 7919) % 13;
    x.moveTo(-12, -18); x.lineTo(g % 2 ? 12 : -12, 18); if (g % 3) { x.moveTo(-12, 0); x.lineTo(12, 0); } if (g % 4 < 2) { x.moveTo(12, -18); x.lineTo(12, g % 5 ? 18 : 0); } if (g % 5 === 0) x.arc(0, 0, 9, 0, TAU);
    x.stroke(); x.restore();
  }
  for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * TAU); x.lineWidth = 2; x.beginPath(); x.moveTo(0, -250); x.lineTo(0, -370); x.stroke(); x.beginPath(); x.arc(0, -311, 16, 0, TAU); x.stroke(); x.restore(); }
  x.lineWidth = 3; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU + k * Math.PI / 6 - Math.PI / 2; x.lineTo(Math.cos(a) * 232, Math.sin(a) * 232); } x.stroke(); }
  for (let i = 0; i < 8; i++) { x.save(); x.rotate((i / 8) * TAU); x.beginPath(); x.moveTo(0, -120); x.lineTo(8, -60); x.lineTo(0, -20); x.lineTo(-8, -60); x.closePath(); x.fill(); x.restore(); }
});
function runeDisc(group, color, size, pos, look) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: runeTex(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.scale.setScalar(size); m.position.copy(pos); if (look) m.lookAt(look); else m.rotation.x = Math.PI / 2; group.add(m); return m;
}
function godRays(group, color, pos, size) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uT, uA; void main(){ vec2 p = vUv - 0.5; float r = length(p); float a = atan(p.y, p.x); float s = pow(0.5+0.5*sin(a*13.0 + uT*0.15) * sin(a*7.0 - uT*0.11 + 1.3), 3.0) + 0.35*pow(0.5+0.5*sin(a*31.0 + uT*0.3), 6.0); float f = smoothstep(0.5, 0.06, r) * smoothstep(0.0, 0.06, r); gl_FragColor = vec4(uC, s * f * uA * 0.55); }' }));
  m.position.copy(pos); m.lookAt(0, pos.y * 0.4, 0); group.add(m); return m;
}
// displace vertices by a hash of their position (shared positions move together, so no cracks)
function roughen(geo, amt, seed = 1) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  const hsh = (x, y, z) => { const t = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453; return t - Math.floor(t); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = [v.x, v.y, v.z].map((c) => Math.round(c * 100) / 100);
    v.x += (hsh(...k) - 0.5) * amt; v.y += (hsh(k[1], k[2], k[0]) - 0.5) * amt * 0.6; v.z += (hsh(k[2], k[0], k[1]) - 0.5) * amt;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}
function islands(group, n, rockCol, topCol, glowCol) {
  const rock = new THREE.MeshStandardMaterial({ color: rockCol, roughness: 1, flatShading: true, emissive: glowCol, emissiveIntensity: 0.12 });
  const top = new THREE.MeshStandardMaterial({ color: topCol, roughness: 0.7, flatShading: true, emissive: topCol, emissiveIntensity: 0.35 });
  const out = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), s = rnd(1.4, 3.6);
    const body = new THREE.Mesh(roughen(new THREE.ConeGeometry(s, s * 2.4, 11, 5), s * 0.45, i), rock); body.rotation.x = Math.PI; body.position.y = -s * 1.2; g.add(body);
    const body2 = new THREE.Mesh(roughen(new THREE.ConeGeometry(s * 0.55, s * 1.4, 8, 3), s * 0.3, i + 7), rock); body2.rotation.x = Math.PI; body2.position.set(s * 0.35, -s * 0.9, s * 0.2); g.add(body2);
    const cap = new THREE.Mesh(roughen(new THREE.CylinderGeometry(s * 1.05, s * 0.98, s * 0.3, 11, 1), s * 0.18, i + 3), top); g.add(cap);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(s * rnd(0.06, 0.14), s * rnd(0.4, 1.2), 5), top); sp.position.set(rnd(-0.6, 0.6) * s, s * 0.35, rnd(-0.6, 0.6) * s); sp.rotation.set(rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2)); g.add(sp); }
    const veinMat = new THREE.MeshBasicMaterial({ color: glowCol, fog: false });
    for (let k = 0; k < 4; k++) { const a = rnd(0, TAU), vein = new THREE.Mesh(new THREE.BoxGeometry(s * 0.06, s * rnd(0.6, 1.4), s * 0.06), veinMat); vein.position.set(Math.cos(a) * s * 0.55, -s * 0.7, Math.sin(a) * s * 0.55); vein.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(vein); }
    const gl = glowSprite(glowCol, s * 3, 0.5); gl.material.fog = false; gl.position.y = -s * 2.2; g.add(gl);
    const a = rnd(0, TAU), r = rnd(26, 36); g.position.set(Math.cos(a) * r, rnd(8, 18), Math.sin(a) * r); g.rotation.y = rnd(0, 6);
    g.userData = { y0: g.position.y, ph: rnd(0, 6), gl }; group.add(g); out.push(g);
  }
  return out;
}
function lightPillars(group, color, n) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uA, uT; void main(){ float x = 1.0 - abs(vUv.x - 0.5) * 2.0; float f = pow(x, 3.0) * pow(1.0 - vUv.y, 1.4) * (0.8 + 0.2*sin(vUv.y*30.0 - uT*2.0)); gl_FragColor = vec4(uC, f * uA * 0.5); }' });
  const out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.2, 0.2), r = rnd(34, 40); const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(1.2, 2.4), 60), mat); m.position.set(Math.cos(a) * r, 28, Math.sin(a) * r); m.lookAt(0, 28, 0); group.add(m); out.push(m); }
  return mat;
}
function cloudSea(group, color) {
  const m = new THREE.Mesh(new THREE.RingGeometry(13.5, 55, 96, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform vec3 uC; uniform float uA, uT;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*n(p); p *= 2.0; a *= 0.5; } return v; }
      void main(){ vec2 p = vP.xy * 0.09; float c = fbm(p + vec2(uT*0.05, uT*0.02) + fbm(p*0.7 - uT*0.03)); float r = length(vP.xy);
        float fade = smoothstep(13.5, 18.0, r) * smoothstep(55.0, 38.0, r);
        gl_FragColor = vec4(uC * (0.55 + 0.7 * c), smoothstep(0.3, 0.75, c) * fade * uA); }` }));
  m.rotation.x = -Math.PI / 2; m.position.y = -1.6; group.add(m); return m;
}
const MAJ = {
  1: { c: 0xbfeaff, sun: [10, 22, -40], rune: 1, isl: [5, 0x5a7a9a, 0xeaf6ff, 0x9fdcff], pil: 0, sea: 0xcfe8ff },
  2: { c: 0xc08aff, sun: [0, 22, -40], rune: 1, isl: [6, 0x1a0c2a, 0x4a2a6a, 0xc05aff], pil: 6, sea: 0x3a1a5a },
  3: { c: 0xc8fff4, sun: [8, 20, -40], rune: 1, isl: [0], pil: 5, sea: 0xb8d8e0 },
  4: { c: 0xff3a3a, sun: [0, 14, -40], rune: 1, isl: [5, 0x14060a, 0x3a0a10, 0xff2a2a], pil: 0, sea: 0x5a0a14 },
  5: { c: 0xa8ff3a, sun: [-6, 18, -40], rune: 1, isl: [6, 0x1a2410, 0x6aff2a, 0xa8ff3a], pil: 6, sea: 0x5a8a1a },
  100: { c: 0xffd870, sun: [0, 16, -40], rune: 1, isl: [6, 0x7a5a20, 0xffd24a, 0xffc040], pil: 8, sea: 0xffd890 },
  101: { c: 0xaab8ff, over: 1, isl: [5, 0x2a2e48, 0x5a648a, 0x8aa0ff], pil: 0, sea: 0x4a5478 },
  102: { c: 0xffb080, sun: [-12, 20, -38], rune: 0, isl: [7, 0x4a2420, 0x8a4a3a, 0xff8a50], pil: 0, sea: 0x8a4a3a },
  103: { c: 0xff7a2a, sun: [8, 30, -36], rune: 1, isl: [6, 0x1a0a08, 0x3a1006, 0xff5a1a], pil: 5, sea: 0x8a2a10 },
  104: { c: 0xffc080, sun: [0, 24, -40], rune: 1, isl: [5, 0x3a1430, 0x8a3a5a, 0xff9a60], pil: 7, sea: 0xa83a4a },
};
function majesty(group, n) {
  const M = MAJ[n], parts = [];
  let runes = [], rays = null, isl = [], pil = null;
  if (M.over) { runes = [runeDisc(group, M.c, 46, new THREE.Vector3(0, 30, 0)), runeDisc(group, M.c, 24, new THREE.Vector3(0, 29.5, 0))]; }
  else if (M.sun) {
    const sp = new THREE.Vector3(...M.sun), back = sp.clone().multiplyScalar(1.02);
    if (M.rune) runes = [runeDisc(group, M.c, 34, back, new THREE.Vector3(0, sp.y * 0.6, 0)), runeDisc(group, M.c, 18, back.clone().multiplyScalar(0.995), new THREE.Vector3(0, sp.y * 0.6, 0))];
    rays = godRays(group, M.c, back.clone().multiplyScalar(1.01), 90);
  }
  if (M.isl[0]) isl = islands(group, ...M.isl);
  if (M.pil) pil = lightPillars(group, M.c, M.pil);
  const sea = cloudSea(group, M.sea);
  return (el, k, dt, out) => {
    const a = sm(0.05, 0.5, k) * out;
    runes.forEach((r, i) => { r.material.opacity = (i ? 0.5 : 0.32) * a * (0.85 + 0.15 * Math.sin(el * 1.4 + i)); r.rotateZ(dt * (i ? -0.12 : 0.05)); r.scale.setScalar((r.userData.s0 ??= r.scale.x) * (0.9 + 0.1 * sm(0, 0.6, k))); });
    if (rays) { rays.material.uniforms.uT.value = el; rays.material.uniforms.uA.value = a; }
    isl.forEach((g) => { const u = g.userData; g.position.y = u.y0 + Math.sin(el * 0.5 + u.ph) * 0.6 - (1 - a) * 8; g.rotation.y += dt * 0.04; u.gl.material.opacity = 0.5 * a; });
    if (pil) { pil.uniforms.uA.value = a; pil.uniforms.uT.value = el; }
    sea.material.uniforms.uA.value = a * 0.9; sea.material.uniforms.uT.value = el;
  };
}

function vista(n, landmark) {
  return () => {
    const group = new THREE.Group(), pal = PAL[n];
    const layers = ridges(group, pal, n === 3 ? { h: 1.25, rough: 1.2 } : n === 100 ? { h: 0.6, rough: 0.5 } : n === 4 ? { h: 1.1 } : {});
    const mists = mist(group, MIST[n], n === 3 ? 22 : 14, n === 103 || n === 101 ? [2, 12] : [1, 7], n === 3 ? 0.3 : 0.2);
    const stars = [2, 3, 4, 101, 102, 104].includes(n) ? starField(group, 420, n === 102 ? 0xffd8c0 : 0xffffff) : null;
    const base = atmosUpdate(layers, mists, stars), lm = landmark ? landmark(group) : null, mj = majesty(group, n);
    return { group, update(el, k, dt, out, cam) { base(el, k, dt, out, cam); lm && lm(el, k, dt, out, cam); mj(el, k, dt, out); } };
  };
}

const lmGlowSun = (color, size, y = 20, z = -40, x = 0) => (group) => { const g = discGlow(group, color, size, x, y, z, 0.7), c = discGlow(group, 0xffffff, size * 0.18, x, y, z + 0.5, 0.8); return (el, k, dt, out) => { const a = sm(0, 0.4, k) * out; g.material.opacity = 0.7 * a * (0.9 + 0.1 * Math.sin(el * 1.3)); c.material.opacity = 0.8 * a; }; };
const lmAurora = (group) => { const cs = [0x66ffb0, 0x7a9bff, 0xd27aff, 0x66ffd8].map((c, i) => { const m = curtain(c, 60, 30); const a = (i / 4) * TAU + 0.5; m.position.set(Math.cos(a) * 36, 22, Math.sin(a) * 36); m.lookAt(0, 22, 0); group.add(m); return m; }); return (el, k, dt, out) => cs.forEach((m, i) => { m.material.uniforms.uT.value = el + i * 3; m.material.uniforms.uA.value = sm(0, 0.35, k) * out; }); };
const lmStorm = (group) => {
  const t = glowTex(), puffs = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color().setHSL(0.63, 0.25, rnd(0.2, 0.35)), transparent: true, opacity: 0, depthWrite: false, fog: false })); const a = rnd(0, TAU); m.scale.setScalar(rnd(18, 34)); m.userData = { a, r: rnd(32, 42), y: rnd(20, 36), sp: rnd(0.005, 0.02) }; group.add(m); puffs.push(m); }
  const bolts = []; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; const pts = [new THREE.Vector3(0, 30, 0)]; for (let j = 1; j < 10; j++) pts.push(new THREE.Vector3(rnd(-2, 2) + j * 0.1, 30 - j * 3, rnd(-1, 1))); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xe8eeff, transparent: true, opacity: 0, fog: false })); l.position.set(Math.cos(a) * 38, 0, Math.sin(a) * 38); l.lookAt(0, 0, 0); group.add(l); bolts.push(l); }
  const glow = bolts.map(() => null);
  return (el, k, dt, out, cam) => { const a = sm(0, 0.4, k) * out; puffs.forEach((m) => { const u = m.userData; u.a += u.sp * dt; m.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r); m.quaternion.copy(cam.quaternion); m.material.opacity = 0.75 * a; });
    bolts.forEach((b, i) => { const ph = (el * 0.9 + i * 1.7) % 4; b.material.opacity = ph < 0.18 && Math.floor(el * 30) % 2 ? 0.95 * out : 0; }); };
};
const lmSpace = (group) => {
  const planet = new THREE.Mesh(new THREE.SphereGeometry(12, 40, 24), new THREE.MeshStandardMaterial({ color: 0xb8683c, emissive: 0x5a2410, emissiveIntensity: 0.8, roughness: 0.9 })); planet.position.set(-12, 20, -38); group.add(planet);
  const atm = discGlow(group, 0xff9a60, 36, -12, 20, -38.5, 0.5);
  const ring = new THREE.Mesh(new THREE.RingGeometry(16, 26, 96), new THREE.MeshBasicMaterial({ color: 0xe8b890, side: THREE.DoubleSide, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); ring.rotation.set(1.25, 0.2, 0.3); planet.add(ring);
  const rocks = []; for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.5, 1.8), 0), lit(0x8a4a3a, 0.6, { flatShading: true })); m.userData = { a: rnd(0, TAU), r: rnd(30, 44), y: rnd(10, 32), sp: rnd(0.015, 0.06) }; group.add(m); rocks.push(m); }
  const streaks = []; for (let i = 0; i < 6; i++) { const s = glowSprite(0xffb070, 4, 0.9); s.material.fog = false; s.userData = { x: rnd(-40, 20), y: rnd(20, 38), v: rnd(0.08, 0.16), ph: rnd(0, 1) }; group.add(s); streaks.push(s); }
  return (el, k, dt, out, cam) => { const a = sm(0, 0.4, k) * out; planet.scale.setScalar(Math.max(0.001, a)); planet.rotation.y += dt * 0.03; atm.material.opacity = 0.5 * a; ring.material.opacity = 0.5 * a;
    rocks.forEach((m) => { const u = m.userData; m.position.set(Math.cos(u.a + el * u.sp) * u.r, u.y, Math.sin(u.a + el * u.sp) * u.r); m.rotation.x += dt * 0.2; m.scale.setScalar(Math.max(0.001, a)); });
    streaks.forEach((s) => { const u = s.userData, t = (el * u.v + u.ph) % 1; s.position.set(u.x + t * 34, u.y - t * 20, -37); s.quaternion.copy(cam.quaternion); s.material.opacity = 0.9 * a * Math.sin(t * Math.PI); }); };
};
const lmVolcano = (group) => {
  const rock = new THREE.MeshStandardMaterial({ color: 0x24100c, emissive: 0x3a1006, emissiveIntensity: 0.8, roughness: 1 });
  const big = new THREE.Group(); const body = new THREE.Mesh(roughen(new THREE.ConeGeometry(17, 26, 36, 10, true), 2.6, 5), rock); rock.flatShading = true; body.position.y = 13; big.add(body);
  const lava = new THREE.Mesh(new THREE.CircleGeometry(3.6, 28), new THREE.MeshBasicMaterial({ color: 0xffa040, fog: false })); lava.rotation.x = -Math.PI / 2; lava.position.y = 25.2; big.add(lava);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + rnd(-0.25, 0.25); const s = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 22), new THREE.MeshBasicMaterial({ color: 0xff6a1a, side: THREE.DoubleSide, transparent: true, opacity: 0.85, fog: false })); s.position.set(Math.cos(a) * 8.6, 14.2, Math.sin(a) * 8.6); s.lookAt(0, 14.2, 0); s.rotateX(0.38); big.add(s); }
  big.position.set(8, -1, -37); group.add(big);
  const glow = discGlow(group, 0xff7a2a, 44, 8, 30, -36, 0.7), plume = discGlow(group, 0x3a1a14, 40, 8, 44, -36, 0.55); plume.material.blending = THREE.NormalBlending;
  const bombs = []; for (let i = 0; i < 16; i++) { const b = glowSprite(0xffb050, 1.8, 1); b.material.fog = false; b.userData = { vx: rnd(-14, 14), vy: rnd(14, 22), ph: rnd(0, 1) }; group.add(b); bombs.push(b); }
  return (el, k, dt, out, cam) => { const a = sm(0, 0.4, k) * out; big.scale.setScalar(Math.max(0.001, a)); glow.material.opacity = 0.7 * a * (0.8 + 0.2 * Math.sin(el * 4)); plume.material.opacity = 0.55 * a; plume.position.x = 8 + Math.sin(el * 0.3) * 3;
    bombs.forEach((b) => { const u = b.userData, t = (el * 0.3 + u.ph) % 1, T = t * 2.4; b.position.set(8 + u.vx * T * 0.8, 26 + u.vy * T - 9 * T * T, -37); b.material.opacity = a * (1 - t); b.quaternion.copy(cam.quaternion); }); };
};
const lmStar = (group) => {
  const star = new THREE.Mesh(new THREE.SphereGeometry(8, 36, 24), new THREE.MeshBasicMaterial({ color: 0xffe6b8, fog: false })); star.position.set(0, 24, -40); group.add(star);
  const halos = [[0xffa040, 90, 0.6], [0xff5a30, 160, 0.35], [0xffffff, 30, 0.9]].map(([c, s, o]) => { const h = discGlow(group, c, s, 0, 24, -41, o); h.userData = { o, s0: s }; return h; });
  const disc = new THREE.Mesh(new THREE.RingGeometry(10, 30, 128, 4), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { opacity: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vP; uniform float opacity, uT; void main(){ float r = length(vP); float a = atan(vP.y, vP.x); float sw = 0.5 + 0.5*sin(a*3.0 - r*0.55 + uT*0.8) * sin(a*7.0 + r*0.3 - uT*0.5); float band = smoothstep(10.0, 13.0, r) * smoothstep(30.0, 18.0, r); vec3 c = mix(vec3(1.0,0.9,0.6), vec3(1.0,0.35,0.2), smoothstep(12.0, 28.0, r)); gl_FragColor = vec4(c, band * (0.25 + 0.75*sw*sw) * opacity); }' })); disc.position.copy(star.position); disc.rotation.x = 1.3; group.add(disc);
  const neb = []; for (let i = 0; i < 12; i++) { const n = discGlow(group, [0xff5a3a, 0xff9a40, 0xc03a6a, 0x7a3aa8][i % 4], rnd(34, 64), 0, 0, 0, 0.22); const a = rnd(0, TAU); n.position.set(Math.cos(a) * 44, rnd(4, 36), Math.sin(a) * 44); n.userData = { o: 0.22 }; neb.push(n); }
  return (el, k, dt, out, cam) => { const a = sm(0, 0.35, k) * out, boom = 1 + 2.6 * sm(0.78, 1, k);
    star.scale.setScalar(Math.max(0.001, a * (1 + 0.03 * Math.sin(el * 7)) * boom)); halos.forEach((h) => { h.material.opacity = h.userData.o * a; h.scale.setScalar(h.userData.s0 * boom); h.quaternion.copy(cam.quaternion); });
    disc.material.uniforms.uT.value = el; disc.scale.setScalar(boom); disc.material.uniforms.opacity.value = 0.55 * a; neb.forEach((n) => { n.material.opacity = n.userData.o * a * (0.8 + 0.2 * Math.sin(el * 0.5 + n.position.x)); n.quaternion.copy(cam.quaternion); }); };
};

// ---------- landmarks for the new low themes ----------
const lmBlackHole = (group) => {
  const pos = new THREE.Vector3(0, 22, -40);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })); hole.position.copy(pos); group.add(hole);
  const lens = discGlow(group, 0xd08aff, 40, pos.x, pos.y, pos.z - 1, 0.7);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.25, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffe0ff, transparent: true, opacity: 0, fog: false })); ringM.position.copy(pos); group.add(ringM);
  const disc = new THREE.Mesh(new THREE.RingGeometry(7, 22, 128, 4), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { opacity: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vP; uniform float opacity, uT; void main(){ float r = length(vP); float a = atan(vP.y, vP.x); float sw = 0.5 + 0.5*sin(a*4.0 - r*0.8 + uT*1.6) * sin(a*9.0 + r*0.4 - uT); float band = smoothstep(7.0, 9.0, r) * smoothstep(22.0, 12.0, r); vec3 c = mix(vec3(1.0,0.85,1.0), vec3(0.55,0.2,1.0), smoothstep(8.0, 20.0, r)); gl_FragColor = vec4(c, band * (0.2 + 0.8*sw*sw) * opacity); }' }));
  disc.position.copy(pos); disc.rotation.x = 1.25; disc.rotation.y = 0.2; group.add(disc);
  return (el, k, dt, out) => { const a = sm(0, 0.4, k) * out; hole.scale.setScalar(Math.max(0.001, a)); lens.material.opacity = 0.7 * a; ringM.material.opacity = 0.85 * a; ringM.lookAt(0, 4, 4); disc.material.uniforms.uT.value = el; disc.material.uniforms.opacity.value = 0.9 * a; };
};
const lmBloodMoon = (group) => {
  const tex = canvasTex(256, (x, S) => { const g = x.createRadialGradient(S * 0.42, S * 0.4, 10, S / 2, S / 2, S / 2); g.addColorStop(0, '#ff8a6a'); g.addColorStop(0.7, '#b81a14'); g.addColorStop(1, '#5a0408'); x.fillStyle = g; x.fillRect(0, 0, S, S); for (let i = 0; i < 22; i++) { x.fillStyle = `rgba(60,0,0,${0.15 + Math.random() * 0.25})`; x.beginPath(); x.arc(Math.random() * S, Math.random() * S, 6 + Math.random() * 26, 0, 6.3); x.fill(); } });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), new THREE.MeshBasicMaterial({ map: tex, fog: false })); moon.position.set(0, 14, -40); group.add(moon);
  const halo = discGlow(group, 0xff2a1a, 60, 0, 14, -41, 0.65), halo2 = discGlow(group, 0xff6a3a, 30, 0, 14, -40.5, 0.4);
  // thin clouds drifting across the moon
  const ct = glowTex(), clouds = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ct, color: 0x1a0406, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.scale.set(rnd(14, 26), rnd(3, 5), 1); m.position.set(rnd(-30, 30), rnd(10, 20), -38); m.userData.v = rnd(0.6, 1.4); group.add(m); clouds.push(m); }
  return (el, k, dt, out) => { const a = sm(0, 0.4, k) * out; moon.scale.setScalar(Math.max(0.001, a)); moon.rotation.y += dt * 0.02; halo.material.opacity = 0.65 * a * (0.9 + 0.1 * Math.sin(el * 1.2)); halo2.material.opacity = 0.4 * a;
    clouds.forEach((m) => { m.position.x += m.userData.v * dt; if (m.position.x > 34) m.position.x = -34; m.material.opacity = 0.75 * a; }); };
};
const lmPhantom = (group) => {
  const sun = lmGlowSun(0xd8fff4, 44, 20, -40, 8)(group);
  const lights = []; for (let i = 0; i < 18; i++) { const s = glowSprite(0xaefff0, rnd(1.2, 2.6), 0); s.material.fog = false; const a = rnd(0, TAU), r = rnd(18, 32); s.userData = { a, r, y: rnd(0.5, 6), sp: rnd(0.02, 0.06), ph: rnd(0, 6) }; group.add(s); lights.push(s); }
  return (el, k, dt, out, cam) => { sun(el, k, dt, out); const a = sm(0.05, 0.5, k) * out;
    lights.forEach((s) => { const u = s.userData; u.a += u.sp * dt; s.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(el * 0.7 + u.ph) * 0.8, Math.sin(u.a) * u.r); s.quaternion.copy(cam.quaternion); s.material.opacity = a * (0.4 + 0.5 * Math.max(0, Math.sin(el * 1.3 + u.ph))); }); };
};
const lmToxic = (group) => {
  const sun = lmGlowSun(0xc8ff4a, 52, 18, -40, -6)(group);
  const stacks = []; const mat = new THREE.MeshStandardMaterial({ color: 0x1a2010, roughness: 0.9, emissive: 0x2a4a0a, emissiveIntensity: 0.3 });
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.35, r = 33, h = rnd(10, 18); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, h, 12), mat); m.position.set(Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r); group.add(m);
    const plume = []; for (let k = 0; k < 6; k++) { const p = glowSprite(0x8acc2a, 5, 0); p.material.fog = false; p.userData = { k, base: m.position.clone().setY(h - 1), ph: rnd(0, 1) }; group.add(p); plume.push(p); } stacks.push(plume); }
  return (el, k, dt, out, cam) => { sun(el, k, dt, out); const a = sm(0.05, 0.5, k) * out;
    stacks.forEach((pl) => pl.forEach((p) => { const u = p.userData, t = (el * 0.12 + u.k / 6 + u.ph) % 1; p.position.copy(u.base).add(new THREE.Vector3(t * 6, t * 14, 0)); p.scale.setScalar(4 + t * 12); p.quaternion.copy(cam.quaternion); p.material.opacity = 0.45 * a * (1 - t); })); };
};

// ---------- 3D props for the new low themes (around the table) ----------
function blackHole() {
  const group = new THREE.Group(); group.position.set(0, 2.6, -0.4);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })); group.add(core);
  const photon = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffe8ff })); group.add(photon);
  const lens = glowSprite(0xb06aff, 3.2, 0.7); group.add(lens);
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.7, 2.2, 96, 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { opacity: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vP; uniform float opacity, uT; void main(){ float r = length(vP); float a = atan(vP.y, vP.x); float sw = 0.5 + 0.5*sin(a*5.0 - r*7.0 + uT*4.0); float band = smoothstep(0.7, 0.85, r) * smoothstep(2.2, 1.2, r); vec3 c = mix(vec3(1.0,0.9,1.0), vec3(0.6,0.2,1.0), smoothstep(0.8, 2.0, r)); gl_FragColor = vec4(c, band * (0.25 + 0.75*sw) * opacity); }' }));
  disc.rotation.x = -1.2; group.add(disc);
  // matter spiralling in
  const N = 240, pos = new Float32Array(N * 3), st = Array.from({ length: N }, () => ({ a: rnd(0, TAU), r: rnd(0.8, 3.4), h: rnd(-0.3, 0.3) }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), color: 0xd8a0ff, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(pts);
  return { group, update(el, k, dt, out, cam) {
    const s = Math.max(0.001, sm(0.0, 0.35, k) * out * (1 + 0.04 * Math.sin(el * 9))); group.scale.setScalar(s);
    lens.quaternion.copy(cam.quaternion); photon.quaternion.copy(cam.quaternion); disc.material.uniforms.uT.value = el; disc.material.uniforms.opacity.value = out;
    st.forEach((p, i) => { p.a += dt * (2.4 / p.r); p.r -= dt * 0.6 * (1.2 / p.r); if (p.r < 0.6) { p.r = rnd(2.6, 3.4); p.a = rnd(0, TAU); } pos.set([Math.cos(p.a) * p.r, p.h * p.r * 0.3, Math.sin(p.a) * p.r], i * 3); });
    g.attributes.position.needsUpdate = true; pts.rotation.x = 0.35;
  } };
}
function ghostGeo() {
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; const y = 1 - t * 1.6; const r = t < 0.35 ? Math.sin((t / 0.35) * Math.PI / 2) * 0.38 : 0.38 + (t - 0.35) * 0.25; pts.push(new THREE.Vector2(Math.max(0.001, r), y)); }
  const geo = new THREE.LatheGeometry(pts, 24); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.3) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y + Math.sin(a * 6) * 0.08 * (-0.3 - y) * 2); } } // ragged hem
  geo.computeVertexNormals(); return geo;
}
function phantom() {
  const group = new THREE.Group(), ghosts = [], geo = ghostGeo();
  const mat = new THREE.MeshStandardMaterial({ color: 0xe8fffa, emissive: 0x6af0d8, emissiveIntensity: 0.55, transparent: true, opacity: 0.6, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const eye = new THREE.MeshBasicMaterial({ color: 0x0a1a24 });
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(), body = new THREE.Mesh(geo, mat); g.add(body);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), eye); e.scale.set(1, 1.5, 0.5); e.position.set(sd * 0.13, 0.78, 0.33); g.add(e); }
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), eye); m.scale.set(1.2, 1.8, 0.5); m.position.set(0, 0.6, 0.36); g.add(m);
    const gl = glowSprite(0x8affe8, 2.4, 0.35); g.add(gl);
    g.userData = { a: (i / 7) * TAU, r: rnd(2.6, 3.6), y: rnd(0.8, 2.2), sp: rnd(0.25, 0.45) * (i % 2 ? 1 : -1), ph: rnd(0, 6), gl };
    group.add(g); ghosts.push(g);
  }
  const candles = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xe8e0d0 })); g.add(wax); const fl = glowSprite(0x9affe8, 0.5, 0.9); fl.position.y = 0.24; g.add(fl); g.userData = { a: (i / 9) * TAU, ph: rnd(0, 6), fl }; group.add(g); candles.push(g); }
  return { group, update(el, k, dt, out, cam) {
    const a = sm(0.05, 0.35, k) * out;
    ghosts.forEach((g) => { const u = g.userData; u.a += u.sp * dt; g.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(el * 1.4 + u.ph) * 0.25 - (1 - a) * 2, Math.sin(u.a) * u.r); g.lookAt(cam.position.x, g.position.y, cam.position.z); g.rotation.z = Math.sin(el * 1.1 + u.ph) * 0.12; g.scale.setScalar(Math.max(0.001, a)); u.gl.quaternion.copy(cam.quaternion); });
    mat.opacity = 0.6 * a * (0.8 + 0.2 * Math.sin(el * 3));
    candles.forEach((g) => { const u = g.userData; g.position.set(Math.cos(u.a + el * 0.15) * 2.0, 1.0 + Math.sin(el + u.ph) * 0.15, Math.sin(u.a + el * 0.15) * 2.0); g.scale.setScalar(Math.max(0.001, a)); u.fl.quaternion.copy(cam.quaternion); u.fl.scale.setScalar(0.5 * (0.85 + 0.15 * Math.sin(el * 14 + u.ph))); });
  } };
}
function deadTree(h, mat) {
  const g = new THREE.Group();
  const branch = (from, dir, len, r, d) => {
    const to = from.clone().addScaledVector(dir, len);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r, len, 6), mat); m.position.copy(from).lerp(to, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); g.add(m);
    if (d <= 0) return;
    for (let i = 0; i < 2 + (d > 2 ? 1 : 0); i++) { const nd = dir.clone().add(new THREE.Vector3(rnd(-0.9, 0.9), rnd(-0.1, 0.5), rnd(-0.9, 0.9))).normalize(); branch(to, nd, len * rnd(0.55, 0.75), r * 0.62, d - 1); }
  };
  branch(new THREE.Vector3(), new THREE.Vector3(rnd(-0.1, 0.1), 1, rnd(-0.1, 0.1)).normalize(), h * 0.4, h * 0.05, 3);
  return g;
}
function bloodMoon() {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x120608, roughness: 1, emissive: 0x2a0004, emissiveIntensity: 0.4 });
  const trees = []; for (let i = 0; i < 9; i++) { const t = deadTree(rnd(3.5, 6), mat); const a = -Math.PI * 0.95 + (i / 8) * Math.PI * 0.9 + rnd(-0.05, 0.05), r = rnd(6, 8.5); t.position.set(Math.cos(a) * r, -1.1, Math.sin(a) * r); t.rotation.y = rnd(0, 6); group.add(t); trees.push(t); }
  const light = new THREE.PointLight(0xff2a1a, 0, 16, 1.4); light.position.set(0, 4, -4); group.add(light);
  const fog = []; for (let i = 0; i < 10; i++) { const f = glowSprite(0x6a0a14, rnd(4, 7), 0); f.userData = { a: rnd(0, TAU), r: rnd(3.6, 5), ph: rnd(0, 6) }; group.add(f); fog.push(f); }
  return { group, update(el, k, dt, out, cam) {
    const a = sm(0.05, 0.4, k) * out;
    trees.forEach((t, i) => t.scale.setScalar(Math.max(0.001, sm(0.02 + i * 0.02, 0.35 + i * 0.02, k) * out)));
    light.intensity = 30 * a * (0.85 + 0.15 * Math.sin(el * 1.7));
    fog.forEach((f) => { const u = f.userData; u.a += dt * 0.05; f.position.set(Math.cos(u.a) * u.r, 0.1 + Math.sin(el * 0.6 + u.ph) * 0.2, Math.sin(u.a) * u.r); f.quaternion.copy(cam.quaternion); f.material.opacity = 0.45 * a; });
  } };
}
function toxic() {
  const group = new THREE.Group();
  const pools = []; for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3, r = 2.5; const m = new THREE.Mesh(new THREE.CircleGeometry(rnd(0.35, 0.55), 32), new THREE.MeshBasicMaterial({ color: 0x8aff2a, transparent: true, opacity: 0.85 }));
    m.rotation.x = -Math.PI / 2; m.position.set(Math.cos(a) * r, 0.015, Math.sin(a) * r); group.add(m);
    const gl = glowSprite(0x9aff3a, 2.2, 0); gl.position.copy(m.position).setY(0.3); group.add(gl); pools.push({ m, gl, ph: rnd(0, 6) });
  }
  const stripe = canvasTex(128, (x, S) => { x.fillStyle = '#3a4a1a'; x.fillRect(0, 0, S, S); x.fillStyle = '#e8c81a'; for (let i = -S; i < S * 2; i += 24) { x.beginPath(); x.moveTo(i, S * 0.38); x.lineTo(i + 12, S * 0.38); x.lineTo(i + 22, S * 0.62); x.lineTo(i + 10, S * 0.62); x.fill(); } x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 300; i++) x.fillRect(Math.random() * S, Math.random() * S, 3, 3); });
  const barrels = []; for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(), a = -Math.PI / 2 + (i - 2) * 0.55, r = 4.3;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.1, 20), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6, metalness: 0.4 })); g.add(b);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ color: 0xb8ff3a })); top.rotation.x = -Math.PI / 2; top.position.y = 0.56; g.add(top);
    const gl = glowSprite(0xa8ff3a, 1.8, 0.6); gl.position.y = 0.8; g.add(gl);
    g.position.set(Math.cos(a) * r, -0.55, Math.sin(a) * r); g.rotation.z = i === 1 ? 0.25 : 0; g.userData.gl = gl; group.add(g); barrels.push(g);
  }
  const light = new THREE.PointLight(0x8aff2a, 0, 12, 1.4); light.position.set(0, 1.5, 0); group.add(light);
  return { group, update(el, k, dt, out, cam) {
    const a = sm(0.05, 0.35, k) * out;
    pools.forEach((p) => { p.m.scale.setScalar(Math.max(0.001, a * (1 + 0.06 * Math.sin(el * 4 + p.ph)))); p.gl.quaternion.copy(cam.quaternion); p.gl.material.opacity = 0.45 * a * (0.7 + 0.3 * Math.sin(el * 3 + p.ph)); });
    barrels.forEach((b, i) => { b.position.y = -0.55 - (1 - sm(0.02 + i * 0.03, 0.3 + i * 0.03, k) * out) * 1.4; b.userData.gl.quaternion.copy(cam.quaternion); });
    light.intensity = 25 * a * (0.8 + 0.2 * Math.sin(el * 5));
  } };
}

export const THEME_PROPS = { deepsea: deepSea, cave: crystalCave, forest: spiritForest, moon: moonlight, clockwork, desert, sakura, synth: synthwave, royal, matrix,
  vista1: vista(1, (g) => { const a = lmGlowSun(0xcff0ff, 50, 22, -40, 10)(g), b = lmAurora(g); return (...x) => { a(...x); b(...x); }; }), vista2: vista(2, lmBlackHole), vista3: vista(3, lmPhantom), vista4: vista(4, lmBloodMoon), vista5: vista(5, lmToxic),
  blackhole: blackHole, phantom, bloodmoon: bloodMoon, toxic,
  vista100: vista(100, lmGlowSun(0xffe08a, 64, 16, -40, 0)), vista101: vista(101, lmStorm), vista102: vista(102, lmSpace), vista103: vista(103, lmVolcano), vista104: vista(104, lmStar) };
