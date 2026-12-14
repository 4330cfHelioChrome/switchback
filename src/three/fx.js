// Direction arrow + one-shot effects (shockwave rings, light pillar, flashes).
import * as THREE from 'three';

function arrowShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.55); s.lineTo(0.34, 0.12); s.lineTo(0.15, 0.12); s.lineTo(0.15, -0.5);
  s.lineTo(-0.15, -0.5); s.lineTo(-0.15, 0.12); s.lineTo(-0.34, 0.12); s.closePath();
  return s;
}
function chevronShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.1); s.lineTo(0.14, -0.04); s.lineTo(0.1, -0.08); s.lineTo(0, 0.02);
  s.lineTo(-0.1, -0.08); s.lineTo(-0.14, -0.04); s.closePath();
  return s;
}
const glowCanvas = document.createElement('canvas');
glowCanvas.width = glowCanvas.height = 128;
{
  const c = glowCanvas.getContext('2d');
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}
const glowTex = new THREE.CanvasTexture(glowCanvas);

export function buildArrow() {
  const root = new THREE.Group(); // positioned on the table
  const float = new THREE.Group(); // floats + rotates for direction
  root.add(float);

  const mat = new THREE.MeshStandardMaterial({ color: 0xe07a3f, emissive: 0xe07a3f, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.35 });
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(arrowShape(), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 4 }), mat);
  body.position.z = -0.05; body.castShadow = true;
  float.add(body);

  const chevMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const chevGeo = new THREE.ExtrudeGeometry(chevronShape(), { depth: 0.03, bevelEnabled: false });
  const chevrons = [];
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(chevGeo, chevMat.clone());
    c.userData.side = i < 3 ? -1 : 1;
    c.userData.phase = (i % 3) / 3;
    float.add(c); chevrons.push(c);
  }

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xe07a3f, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.z = -0.12; float.add(glow);

  // base ring on the table + soft spotlight disc
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48), new THREE.MeshBasicMaterial({ color: 0xe07a3f, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.43; root.add(ring);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xe07a3f, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -0.425; root.add(pool);

  return {
    root, float, mat, ring, pool, glow, chevrons, rot: 0, target: 0,
    setDirection(ascending) {
      this.target = ascending ? 0 : Math.PI;
      const c = ascending ? 0xe07a3f : 0x3f8fe0;
      mat.color.set(c); mat.emissive.set(c);
      ring.material.color.set(c); pool.material.color.set(c); glow.material.color.set(c);
      chevrons.forEach((ch) => ch.material.color.set(c));
    },
    update(t, dt) {
      this.rot += (this.target - this.rot) * Math.min(1, dt * 6);
      float.rotation.z = this.rot;
      float.rotation.x = -0.25;
      float.position.y = Math.sin(t * 2) * 0.04;
      mat.emissiveIntensity = 0.45 + Math.sin(t * 3) * 0.2;
      ring.rotation.z = t * 0.6;
      ring.material.opacity = 0.55 + Math.sin(t * 3) * 0.25;
      chevrons.forEach((ch) => {
        const k = (t * 0.7 + ch.userData.phase) % 1; // flows along the arrow's pointing direction
        ch.position.set(ch.userData.side * 0.5, -0.45 + k * 0.9, -0.02);
        ch.material.opacity = Math.sin(Math.PI * k) * 0.85;
      });
    },
  };
}

// ---- one-shot effect list (rings, pillars...) ----
export class Effects {
  constructor(scene) { this.scene = scene; this.list = []; }
  add(obj, dur, update, delay = 0) {
    obj.visible = delay === 0;
    this.scene.add(obj);
    this.list.push({ obj, dur, update, delay, t: 0 });
  }
  ring(pos, color, { delay = 0, size = 3.4, dur = 1.1 } = {}) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.03, pos.z);
    this.add(m, dur, (k) => { const e = 1 - Math.pow(1 - k, 3); m.scale.setScalar(0.2 + e * size); m.material.opacity = 0.9 * (1 - k); }, delay);
  }
  pillar(pos, color, { dur = 1.6, height = 7 } = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, height, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(pos.x, height / 2, pos.z);
    this.add(m, dur, (k) => { const w = k < 0.15 ? k / 0.15 : 1 + (k - 0.15) * 0.8; m.scale.set(w, 1, w); m.material.opacity = 0.5 * (1 - k) * (k < 0.15 ? k / 0.15 : 1); });
  }
  light(pos, color, { dur = 1.2, intensity = 30 } = {}) {
    const l = new THREE.PointLight(color, 0, 12, 1.6);
    l.position.set(pos.x, 1.2, pos.z);
    this.add(l, dur, (k) => { l.intensity = intensity * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k * 0.5); });
  }
  update(dt) {
    for (const e of this.list) {
      if (e.delay > 0) { e.delay -= dt; if (e.delay <= 0) e.obj.visible = true; else continue; }
      e.t += dt;
      const k = Math.min(1, e.t / e.dur);
      e.update(k);
      if (k >= 1) e.done = true;
    }
    this.list = this.list.filter((e) => {
      if (!e.done) return true;
      this.scene.remove(e.obj);
      if (e.obj.geometry) e.obj.geometry.dispose();
      if (e.obj.material) e.obj.material.dispose();
      return false;
    });
  }
}
