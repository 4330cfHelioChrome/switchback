// The card lounge around the table: plank floor, patterned rug, panelled walls with damask wallpaper,
// warm wall sconces with bokeh glow, framed art, a brass pendant lamp with a soft volumetric light cone and dust in it.
// Walls fade away while a cinematic shows its own sky (setOpen).
import * as THREE from 'three';

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function tex(w, h, draw, repeat = [1, 1]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h, rng(w * 13 + h));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = 8;
  return t;
}
const glowTex = () => tex(128, 128, (c, S) => { const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); });

const planks = () => tex(512, 512, (c, S, _, R) => {
  c.fillStyle = '#5a3a26'; c.fillRect(0, 0, S, S);
  const rows = 8, h = S / rows;
  for (let r = 0; r < rows; r++) {
    let x = -R() * 200;
    while (x < S) {
      const w = 160 + R() * 180, v = 0.75 + R() * 0.35;
      c.fillStyle = `rgb(${Math.round(96 * v)},${Math.round(62 * v)},${Math.round(40 * v)})`; c.fillRect(x, r * h, w, h);
      for (let k = 0; k < 9; k++) { c.strokeStyle = `rgba(40,22,12,${0.12 + R() * 0.15})`; c.lineWidth = 1; c.beginPath(); const y = r * h + R() * h; c.moveTo(x, y); c.bezierCurveTo(x + w * 0.3, y + (R() - 0.5) * 8, x + w * 0.7, y + (R() - 0.5) * 8, x + w, y); c.stroke(); }
      c.fillStyle = 'rgba(20,10,5,.7)'; c.fillRect(x, r * h, 2, h);
      x += w;
    }
    c.fillStyle = 'rgba(20,10,5,.8)'; c.fillRect(0, r * h, S, 2);
  }
}, [10, 10]);

const rugTex = () => tex(1024, 1024, (c, S, _, R) => {
  const cx = S / 2;
  c.fillStyle = '#4a0f16'; c.fillRect(0, 0, S, S);
  const ring = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(cx, cx, r, 0, 6.3); c.stroke(); };
  ring(500, 26, '#2a070c'); ring(478, 6, '#c9a04a'); ring(440, 40, '#6a1820'); ring(412, 4, '#c9a04a'); ring(300, 3, '#c9a04a');
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; c.save(); c.translate(cx + Math.cos(a) * 440, cx + Math.sin(a) * 440); c.rotate(a); c.fillStyle = '#d9b25a'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(0, -14); c.lineTo(10, 0); c.lineTo(0, 14); c.closePath(); c.fill(); c.restore(); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.save(); c.translate(cx, cx); c.rotate(a); c.strokeStyle = 'rgba(201,160,74,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 310); c.quadraticCurveTo(40, 360, 0, 400); c.quadraticCurveTo(-40, 360, 0, 310); c.stroke(); c.restore(); }
  for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,220,200'},${R() * 0.06})`; c.fillRect(R() * S, R() * S, 2, 2); }
  // round outline only: outside the rug is transparent
  c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(cx, cx, 511, 0, 6.3); c.fill();
});

const wallTex = () => tex(512, 512, (c, S, _, R) => {
  // upper wallpaper: deep teal damask; lower third: wood wainscot with panels
  c.fillStyle = '#16302f'; c.fillRect(0, 0, S, S);
  c.fillStyle = 'rgba(70,120,110,.22)';
  for (let y = 0; y < S * 0.62; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < S; x += 64) {
    c.beginPath(); c.moveTo(x + 32, y + 6); c.bezierCurveTo(x + 52, y + 20, x + 52, y + 44, x + 32, y + 58); c.bezierCurveTo(x + 12, y + 44, x + 12, y + 20, x + 32, y + 6); c.fill();
    c.fillRect(x + 31, y, 2, 64);
  }
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(0,0,0,${R() * 0.08})`; c.fillRect(R() * S, R() * S * 0.62, 2, 2); }
  const wy = S * 0.62;
  c.fillStyle = '#3a2418'; c.fillRect(0, wy, S, S - wy);
  c.fillStyle = '#7a5530'; c.fillRect(0, wy, S, 10); c.fillStyle = '#c9a04a'; c.fillRect(0, wy + 10, S, 2);
  for (let x = 8; x < S; x += 128) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 4; c.strokeRect(x + 6, wy + 30, 112, S - wy - 60); c.strokeStyle = 'rgba(255,200,140,.12)'; c.lineWidth = 2; c.strokeRect(x + 10, wy + 34, 104, S - wy - 68); }
  for (let y = wy; y < S; y += 3) { c.fillStyle = `rgba(0,0,0,${R() * 0.08})`; c.fillRect(0, y, S, 1); }
}, [10, 1]);

const artTex = (seed) => tex(256, 320, (c, W, H) => {
  const R = rng(seed);
  const hue = Math.floor(R() * 360);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `hsl(${hue},45%,30%)`); g.addColorStop(1, `hsl(${(hue + 40) % 360},50%,12%)`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = `hsla(${(hue + 180) % 360},70%,70%,.85)`; c.beginPath(); c.arc(W * (0.3 + R() * 0.4), H * 0.35, 30 + R() * 30, 0, 6.3); c.fill();
  for (let k = 0; k < 3; k++) { c.fillStyle = `hsla(${hue},40%,${10 + k * 6}%,1)`; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 16) c.lineTo(x, H * (0.55 + k * 0.12) + Math.sin(x * 0.03 + R() * 6) * 20); c.lineTo(W, H); c.fill(); }
  c.strokeStyle = '#c9a04a'; c.lineWidth = 16; c.strokeRect(0, 0, W, H); c.strokeStyle = '#6a4a20'; c.lineWidth = 4; c.strokeRect(10, 10, W - 20, H - 20);
});

export function buildRoom(scene, { tableR = 3.2 } = {}) {
  const root = new THREE.Group(); scene.add(root);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
  const glow = glowTex();

  // floor + rug
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), std({ color: 0xffffff, map: planks(), roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.1; floor.receiveShadow = true; root.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(tableR + 2.3, 96), std({ color: 0xffffff, map: rugTex(), transparent: true, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = -1.09; rug.receiveShadow = true; root.add(rug);

  // walls (fade during cinematics)
  const wallMat = std({ color: 0xffffff, map: wallTex(), side: THREE.BackSide, roughness: 0.9, transparent: true });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 9, 96, 1, true), wallMat);
  walls.position.y = 3.4; root.add(walls);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(13, 64), std({ color: 0x120d0b, side: THREE.DoubleSide, transparent: true }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 7.9; root.add(ceil);
  const fade = [wallMat, ceil.material];

  // sconces + framed art around the wall
  const sconces = [], brass = std({ color: 0xc9a04a, metalness: 0.9, roughness: 0.3, transparent: true }); fade.push(brass);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31, r = 12.85;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 2.6, Math.sin(a) * r); g.lookAt(0, 2.6, 0); root.add(g);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), brass); plate.rotation.x = Math.PI / 2; g.add(plate);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8), brass); arm.rotation.x = Math.PI / 2; arm.position.z = 0.15; g.add(arm);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.28, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc27a, side: THREE.DoubleSide, transparent: true })); shade.position.set(0, 0.12, 0.3); g.add(shade); fade.push(shade.material);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glow, color: 0xffb060, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    b.scale.setScalar(2.2); b.position.set(0, 0.15, 0.35); g.add(b); sconces.push(b);
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glow, color: 0xff9a50, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    wash.scale.set(3.2, 4.2, 1); wash.position.set(0, 0.4, 0.06); g.add(wash); sconces.push(wash);
    if (i % 2 === 0) {
      const art = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshStandardMaterial({ map: artTex(i * 31 + 7), roughness: 0.6, transparent: true }));
      const a2 = a + Math.PI / 10; art.position.set(Math.cos(a2) * 12.9, 3.0, Math.sin(a2) * 12.9); art.lookAt(0, 3.0, 0); root.add(art); fade.push(art.material);
    }
  }

  // pendant lamp over the table
  const lamp = new THREE.Group(); lamp.position.set(0, 4.6, 0); root.add(lamp);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.4, 6), std({ color: 0x111111 })); cord.position.y = 1.7; lamp.add(cord);
  const shadeOut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 1.05, 0.55, 48, 1, true), std({ color: 0x1d3a30, metalness: 0.5, roughness: 0.35, side: THREE.FrontSide }));
  lamp.add(shadeOut);
  const shadeIn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 1.05, 0.55, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2b0, side: THREE.BackSide }));
  shadeIn.scale.setScalar(0.995); lamp.add(shadeIn);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.025, 8, 64), std({ color: 0xc9a04a, metalness: 0.9, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = -0.275; lamp.add(rim);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff4dc })); bulb.position.y = -0.12; lamp.add(bulb);
  const bulbGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glow, color: 0xffd8a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  bulbGlow.scale.setScalar(1.6); bulbGlow.position.y = -0.25; lamp.add(bulbGlow);

  const spot = new THREE.SpotLight(0xffdcae, 22, 14, 0.66, 0.6, 1.4);
  spot.position.set(0, 4.45, 0); spot.target.position.set(0, 0, 0); root.add(spot, spot.target);

  // volumetric cone: additive, fades along its length and toward its silhouette
  const coneH = 4.6;
  const coneGeo = new THREE.CylinderGeometry(0.95, 3.4, coneH, 64, 1, true); coneGeo.translate(0, -coneH / 2, 0);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(0xffd29a) }, uA: { value: 1 }, uT: { value: 0 } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying float vY; varying vec3 vN; varying vec3 vV; uniform vec3 uC; uniform float uA, uT; void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float len = pow(vY, 1.3); float flick = 0.94 + 0.06*sin(uT*1.7); gl_FragColor = vec4(uC, edge*len*0.13*uA*flick); }',
  });
  const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.y = 4.35; root.add(cone);

  // dust drifting in the light
  const N = 160, dpos = new Float32Array(N * 3), dseed = [];
  for (let i = 0; i < N; i++) { const y = Math.random() * 4.2, r = Math.sqrt(Math.random()) * (0.9 + (4.2 - y) * 0.55); const a = Math.random() * 6.28; dpos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); dseed.push([a, r, y, Math.random() * 6.28]); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, color: 0xffe6c0, size: 0.05, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  root.add(dust);

  // faint back light so people separate from the dark wall
  const rimLight = new THREE.DirectionalLight(0x8fb8ff, 1.1); rimLight.position.set(-2, 3.5, -7); root.add(rimLight);

  let open = 0;
  return {
    root, spot, cone,
    setOpen(k) { open = k; },
    update(t, dt) {
      const vis = 1 - open;
      for (const m of fade) { m.opacity = vis; m.depthWrite = vis > 0.99; }
      walls.visible = ceil.visible = vis > 0.01;
      for (const s of sconces) { s.visible = vis > 0.01; s.material.opacity = (s.scale.x > 3 ? 0.3 : 0.55) * vis * (0.93 + 0.07 * Math.sin(t * 3 + s.id)); }
      coneMat.uniforms.uA.value = 0.35 + 0.65 * vis; coneMat.uniforms.uT.value = t;
      lamp.rotation.z = Math.sin(t * 0.4) * 0.012; lamp.rotation.x = Math.cos(t * 0.33) * 0.01;
      const p = dg.attributes.position;
      for (let i = 0; i < N; i++) { const s = dseed[i]; s[0] += dt * 0.05; s[2] += dt * 0.06; if (s[2] > 4.2) s[2] = 0; p.setXYZ(i, Math.cos(s[0]) * s[1] + Math.sin(t * 0.3 + s[3]) * 0.1, s[2], Math.sin(s[0]) * s[1]); }
      p.needsUpdate = true;
    },
  };
}

// Small props on the table edge in front of each bot: a drink and a stack of chips.
export function seatProps(seatPos, th) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xdff0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  glass.position.y = 0.1; g.add(glass);
  const drink = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.12, 20), new THREE.MeshStandardMaterial({ color: [0xc8741e, 0x7a1830, 0x2a8a5a][Math.floor(Math.random() * 3)], roughness: 0.2, transparent: true, opacity: 0.85 }));
  drink.position.y = 0.065; g.add(drink);
  const ice = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.6 })); ice.position.set(0.01, 0.12, 0); ice.rotation.set(0.4, 0.6, 0); g.add(ice);
  const cols = [0xc0392b, 0x1f5fa8, 0xf4f1e8, 0x1d1d1d];
  for (let s = 0; s < 2; s++) {
    const n = 4 + Math.floor(Math.random() * 6);
    for (let k = 0; k < n; k++) {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.018, 24), new THREE.MeshStandardMaterial({ color: cols[(k + s) % 4], roughness: 0.45 }));
      chip.position.set(0.2 + s * 0.16, 0.01 + k * 0.019, s * 0.05); chip.rotation.y = Math.random(); chip.castShadow = true; g.add(chip);
    }
  }
  g.position.set(seatPos.x, 0.0, seatPos.z);
  g.rotation.y = -th;
  g.translateZ(0.95); g.translateX(-0.55);
  return g;
}
