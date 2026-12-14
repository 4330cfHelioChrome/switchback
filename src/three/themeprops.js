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
  crown.position.y = 2.3; group.add(crown);
  const light = new THREE.PointLight(0xffd070, 0, 12); light.position.set(0, 2.6, 0.5); group.add(light);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.035, 8, 80), emis(0xffd24a, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; group.add(ring);
  const pil = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 12), gold); p.position.set(Math.cos(a) * 3.3, 1.3, Math.sin(a) * 3.3); p.userData.d = i * 0.03; group.add(p); pil.push(p); }
  return { group, update(el, k, dt, out) {
    const g = grow(k, out); crown.scale.setScalar(g * 1.6); crown.rotation.y = el * 1.1; crown.position.y = 2.3 + Math.sin(el * 2) * 0.12;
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
const TAU = Math.PI * 2;
const lit = (c, e = 0.5, extra = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.7, flatShading: true, ...extra });
function ringOf(group, n, r0, r1, fn, arc = TAU, a0 = 0) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * arc + rnd(-0.05, 0.05), r = rnd(r0, r1), m = fn(i, a, r); m.position.set(Math.cos(a) * r, m.position.y, Math.sin(a) * r); m.userData.d = rnd(0, 0.25); group.add(m); out.push(m); }
  return out;
}
function vistaShell(group, parts, rise = 14) {
  // all parts rise from below the horizon; update(k,out) lifts them
  parts.forEach((m) => { m.userData.y0 = m.position.y; });
  return (k, out) => { for (const m of parts) { const g = sm(0.0 + m.userData.d * 0.5, 0.45 + m.userData.d * 0.5, k) * out; m.position.y = m.userData.y0 - (1 - g) * rise; } };
}
function peaks(group, { n = 30, h = [10, 24], w = [4, 9], col = 0xbfe6ff, cap = 0xffffff, e = 0.45, sides = 5, r0 = 34, r1 = 42 }) {
  return ringOf(group, n, r0, r1, () => {
    const hh = rnd(h[0], h[1]), ww = rnd(w[0], w[1]), g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(ww, hh, sides), lit(col, e)); body.position.y = hh / 2; g.add(body);
    const top = new THREE.Mesh(new THREE.ConeGeometry(ww * 0.42, hh * 0.38, sides), lit(cap, e + 0.35)); top.position.y = hh * 0.81; g.add(top);
    g.position.y = 0; g.rotation.y = rnd(0, 6); return g;
  });
}
function discGlow(group, color, size, x, y, z, op = 0.8) { const d = glowSprite(color, size, op); d.position.set(x, y, z); group.add(d); return d; }
function curtain(color, w, h, seg = 1) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uT,uA; void main(){ float r = 0.55+0.45*sin(vUv.x*18.0+uT*0.9)*sin(vUv.x*7.0-uT*0.5); float f = smoothstep(0.0,0.25,vUv.y)*(1.0-vUv.y); gl_FragColor = vec4(uC*r*1.4, f*r*uA*0.85); }' }));
}

function vistaIce(variant) {
  return () => {
    const group = new THREE.Group();
    const cfg = { 1: { col: 0x9fd8ff }, 2: { col: 0x8fa8ff }, 3: { col: 0x7a98c0, h: [16, 34] }, 4: { col: 0x7fe6ff }, 5: { col: 0xa8c0ff } }[variant];
    let parts = [], extra = [];
    if (variant === 4) {
      // colossal glacier wall ring with arches
      parts = ringOf(group, 16, 34, 40, (i) => { const g = new THREE.Group(), h = rnd(14, 26), w = rnd(9, 14); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, rnd(5, 8)), lit(cfg.col, 0.5, { transparent: true, opacity: 0.9 })); b.position.y = h / 2; g.add(b); const t = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, 1.4, 6), lit(0xffffff, 0.9)); t.position.y = h; g.add(t); g.lookAt(0, 0, 0); return g; });
    } else if (variant === 5) {
      const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(11, 1), lit(0xb8ccff, 0.7)); moon.position.set(-14, 22, -36); group.add(moon);
      const shards = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(rnd(0.8, 2.6)), lit(0xdbe8ff, 0.9)); const a = rnd(0, TAU), r = rnd(14, 18); m.userData = { a, r, y: rnd(-5, 5), sp: rnd(0.05, 0.2) }; moon.add(m); shards.push(m); }
      extra.push((el, k, dt, out) => { moon.rotation.y += dt * 0.06; moon.scale.setScalar(sm(0, 0.4, k) * out + 0.001); shards.forEach((m) => { const u = m.userData; m.position.set(Math.cos(u.a + el * u.sp) * u.r, u.y, Math.sin(u.a + el * u.sp) * u.r); m.rotation.x += dt; m.rotation.y += dt * 0.7; }); });
      parts = peaks(group, { n: 22, col: cfg.col, h: [8, 16] });
    } else {
      parts = peaks(group, { n: variant === 3 ? 20 : 30, col: cfg.col, h: cfg.h });
    }
    const lift = vistaShell(group, parts);
    if (variant === 1 || variant === 4) { const g = discGlow(group, 0xcff0ff, 46, 8, 20, -38, 0.65); extra.push((el, k, dt, out) => { g.material.opacity = 0.65 * sm(0, 0.4, k) * out; }); }
    if (variant === 2) { const cs = [0x66ffb0, 0x7a9bff, 0xd27aff].map((c, i) => { const m = curtain(c, 70, 34); m.position.set(-20 + i * 20, 24, -38 + i * 3); m.rotation.y = 0.15 * (i - 1); group.add(m); return m; }); extra.push((el, k, dt, out) => cs.forEach((m) => { m.material.uniforms.uT.value = el + m.position.x; m.material.uniforms.uA.value = sm(0, 0.35, k) * out; })); }
    if (variant === 3) { const sw = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(10 + i * 5, 2.4, 6, 40), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.y = 6 + i * 6; group.add(m); sw.push(m); } extra.push((el, k, dt, out) => sw.forEach((m, i) => { m.rotation.z += dt * (0.6 - i * 0.12); m.scale.setScalar(2.7 + i * 0.1); m.material.opacity = 0.16 * sm(0, 0.3, k) * out; })); }
    return { group, update(el, k, dt, out) { lift(k, out); extra.forEach((f) => f(el, k, dt, out)); } };
  };
}

function vistaGold() {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0xb07a10, emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.3, flatShading: true });
  const parts = ringOf(group, 14, 32, 42, (i) => { const g = new THREE.Group(), h = rnd(14, 28); const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 4), gold); m.position.y = h / 2; m.rotation.y = Math.PI / 4; g.add(m); return g; });
  const cols = ringOf(group, 10, 26, 30, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 20, 12), gold); m.position.y = 10; return m; });
  const lift = vistaShell(group, parts.concat(cols));
  const sun = discGlow(group, 0xffe08a, 60, 0, 22, -38, 0.8), sun2 = discGlow(group, 0xffffff, 18, 0, 22, -37, 0.8);
  return { group, update(el, k, dt, out) { lift(k, out); const a = sm(0, 0.4, k) * out; sun.material.opacity = 0.8 * a; sun2.material.opacity = 0.8 * a; sun.scale.setScalar(60 + Math.sin(el * 2) * 2); } };
}

function vistaStorm() {
  const group = new THREE.Group(), puffs = [];
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a5270, emissive: 0x20243c, emissiveIntensity: 0.6, roughness: 1, flatShading: true });
  for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), r = rnd(30, 42), s = rnd(5, 11), m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), mat); m.position.set(Math.cos(a) * r, rnd(14, 30), Math.sin(a) * r); m.scale.y = 0.55; m.userData = { y0: m.position.y, d: rnd(0, 0.3) }; group.add(m); puffs.push(m); }
  const bolts = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, r = 36; const pts = [new THREE.Vector3(0, 28, 0)]; for (let j = 1; j < 8; j++) pts.push(new THREE.Vector3(rnd(-2, 2), 28 - j * 3.6, rnd(-2, 2))); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0 })); l.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); l.scale.setScalar(1.6); group.add(l); bolts.push(l); }
  const light = new THREE.PointLight(0x8aa0ff, 0, 80); light.position.set(0, 22, -20); group.add(light);
  return { group, update(el, k, dt, out) {
    for (const m of puffs) { const g = sm(m.userData.d, 0.4 + m.userData.d, k) * out; m.scale.setScalar(Math.max(0.001, g)); m.scale.y *= 0.55; m.rotation.y += dt * 0.05; }
    const fl = Math.sin(el * 13) > 0.8 || Math.sin(el * 5.3) > 0.93; bolts.forEach((b, i) => { b.material.opacity = fl && (Math.floor(el * 7) + i) % 3 === 0 ? 0.95 * out : 0; }); light.intensity = fl ? 1800 * out : 0; } };
}

function vistaSpace() {
  const group = new THREE.Group();
  const planet = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 20), lit(0xb86a3a, 0.5)); planet.position.set(-10, 20, -38); group.add(planet);
  const ring = new THREE.Mesh(new THREE.RingGeometry(18, 28, 64), new THREE.MeshBasicMaterial({ color: 0xe8b890, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })); ring.rotation.x = 1.2; ring.rotation.y = 0.3; planet.add(ring);
  const rocks = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.8, 2.4), 0), lit(0x8a4a3a, 0.7)); m.userData = { a: rnd(0, TAU), r: rnd(30, 44), y: rnd(8, 30), sp: rnd(0.02, 0.08) }; group.add(m); rocks.push(m); }
  const streaks = []; for (let i = 0; i < 8; i++) { const s = glowSprite(0xffa060, 5, 0.9); s.userData = { x: rnd(-40, 40), y: rnd(15, 38), z: -36, v: rnd(14, 26), ph: rnd(0, 6) }; group.add(s); streaks.push(s); }
  return { group, update(el, k, dt, out, cam) {
    const a = sm(0, 0.4, k) * out; planet.scale.setScalar(Math.max(0.001, a)); planet.rotation.y += dt * 0.05;
    rocks.forEach((m) => { const u = m.userData; m.position.set(Math.cos(u.a + el * u.sp) * u.r, u.y, Math.sin(u.a + el * u.sp) * u.r); m.rotation.x += dt * 0.3; m.scale.setScalar(Math.max(0.001, a)); });
    streaks.forEach((s) => { const u = s.userData, t = (el * u.v * 0.05 + u.ph) % 1; s.position.set(u.x + t * 30, u.y - t * 22, u.z); s.quaternion.copy(cam.quaternion); s.material.opacity = 0.9 * a * (1 - t); });
  } };
}

function vistaVolcano() {
  const group = new THREE.Group();
  const rock = new THREE.MeshStandardMaterial({ color: 0x2a1410, emissive: 0x3a0e04, emissiveIntensity: 0.7, roughness: 1, flatShading: true });
  const range = ringOf(group, 22, 34, 44, () => { const h = rnd(10, 22), g = new THREE.Group(), m = new THREE.Mesh(new THREE.ConeGeometry(rnd(6, 10), h, 6), rock); m.position.y = h / 2; g.add(m); return g; });
  const big = new THREE.Group(); const body = new THREE.Mesh(new THREE.ConeGeometry(18, 24, 12, 1, true), rock); body.position.y = 12; big.add(body);
  const lava = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); lava.rotation.x = -Math.PI / 2; lava.position.y = 24.1; big.add(lava);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + rnd(-0.2, 0.2), s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 22, 0.6), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); s.position.set(Math.cos(a) * 9.6, 12.5, Math.sin(a) * 9.6); s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); big.add(s); }
  big.position.set(6, 0, -38); group.add(big);
  const col = glowSprite(0xff7a2a, 40, 0.8); col.position.set(6, 34, -37); group.add(col);
  const bombs = []; for (let i = 0; i < 18; i++) { const b = glowSprite(0xffb050, 2.4, 1); b.userData = { v: rnd(10, 18), a: rnd(-0.6, 0.6), ph: rnd(0, 1) }; group.add(b); bombs.push(b); }
  const lift = vistaShell(group, range);
  return { group, update(el, k, dt, out, cam) { lift(k, out); const a = sm(0, 0.4, k) * out; big.scale.setScalar(Math.max(0.001, a)); col.material.opacity = 0.8 * a * (0.8 + 0.2 * Math.sin(el * 5));
    bombs.forEach((b) => { const u = b.userData, t = (el * 0.45 + u.ph) % 1; b.position.set(6 + u.a * t * 40, 25 + u.v * t - 22 * t * t * 1.2, -37 + u.a * 6); b.material.opacity = a * (1 - t * 0.5); b.quaternion.copy(cam.quaternion); }); } };
}

function vistaStar() {
  const group = new THREE.Group();
  const star = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); star.position.set(0, 24, -40); group.add(star);
  const halos = [[0xffa040, 90, 0.7], [0xff6a30, 150, 0.4], [0xffffff, 34, 0.9]].map(([c, s, o]) => { const h = glowSprite(c, s, o); h.position.copy(star.position); h.position.z += 1; group.add(h); h.userData.o = o; return h; });
  const disc = new THREE.Mesh(new THREE.RingGeometry(13, 26, 80), new THREE.MeshBasicMaterial({ color: 0xff9a50, side: THREE.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); disc.position.copy(star.position); disc.rotation.x = 1.25; group.add(disc);
  const neb = []; for (let i = 0; i < 14; i++) { const n = glowSprite([0xff5a3a, 0xff9a40, 0xc03a6a][i % 3], rnd(30, 60), 0.28); const a = rnd(0, TAU); n.position.set(Math.cos(a) * 42, rnd(4, 34), Math.sin(a) * 42); n.userData.o = n.material.opacity; group.add(n); neb.push(n); }
  return { group, update(el, k, dt, out, cam) { const a = sm(0, 0.35, k) * out, boom = 1 + 2.4 * sm(0.78, 1, k);
    star.scale.setScalar(Math.max(0.001, a * (1 + 0.04 * Math.sin(el * 9)) * boom)); halos.forEach((h) => { h.material.opacity = h.userData.o * a; h.scale.setScalar(h.userData.s0 ??= h.scale.x); h.scale.multiplyScalar(boom); h.quaternion.copy(cam.quaternion); });
    disc.rotation.z += dt * 0.25; disc.scale.setScalar(boom); disc.material.opacity = 0.45 * a; neb.forEach((n) => { n.material.opacity = n.userData.o * a; n.quaternion.copy(cam.quaternion); }); } };
}

export const THEME_PROPS = { deepsea: deepSea, cave: crystalCave, forest: spiritForest, moon: moonlight, clockwork, desert, sakura, synth: synthwave, royal, matrix,
  vista1: vistaIce(1), vista2: vistaIce(2), vista3: vistaIce(3), vista4: vistaIce(4), vista5: vistaIce(5),
  vista100: vistaGold, vista101: vistaStorm, vista102: vistaSpace, vista103: vistaVolcano, vista104: vistaStar };
