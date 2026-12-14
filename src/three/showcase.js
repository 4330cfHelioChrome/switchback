// Cinematic "showcase" for the ten extreme cards (1-5, 100-104):
// custom camera move + custom effects + animated background sky, all per card.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const col = (a) => new THREE.Color(a[0], a[1], a[2]);

export const SHOWS = {
  1: { title: 'ABSOLUTE ZERO', sub: 'the lowest of the low', css: '#7fd6ff', cam: 'dolly', sky: 5, a: [0.02, 0.08, 0.2], b: [0.45, 0.75, 0.95], c: [0.8, 0.95, 1], snow: 4, objs: ['crystals'], tint: 0x8fd0ff, dur: 4.4 },
  2: { title: 'DEEP FREEZE', sub: 'aurora over the ice', css: '#9fb8ff', cam: 'orbit', dir: 1, sky: 1, a: [0.01, 0.03, 0.12], b: [0.04, 0.12, 0.3], c: [0.2, 1, 0.7], snow: 1.5, objs: ['crystals'], tint: 0x8fb0ff, dur: 4.4 },
  3: { title: 'BLIZZARD', sub: 'nothing can be seen', css: '#d8f2ff', cam: 'whip', dir: 1, sky: 5, a: [0.05, 0.1, 0.2], b: [0.6, 0.7, 0.85], c: [1, 1, 1], snow: 6, objs: [], tint: 0xcfe6ff, dur: 3.6 },
  4: { title: 'GLACIER', sub: 'rising from below', css: '#7fe9ff', cam: 'crane', sky: 1, a: [0, 0.05, 0.1], b: [0.05, 0.22, 0.3], c: [0.3, 0.9, 1], snow: 1, objs: ['crystals'], tint: 0x7fe0ff, dur: 4.0 },
  5: { title: 'FROSTBITE', sub: 'a bitter low', css: '#a8c8ff', cam: 'low', dir: 1, sky: 5, a: [0.03, 0.06, 0.16], b: [0.35, 0.5, 0.8], c: [0.8, 0.9, 1], snow: 3, objs: ['crystals'], tint: 0x9fbfff, dur: 3.8 },
  100: { title: 'GOLD RUSH', sub: 'a shower of fortune', css: '#ffd96a', cam: 'orbit', dir: -1, sky: 6, a: [0.12, 0.07, 0], b: [0.6, 0.4, 0.05], c: [1, 0.85, 0.3], gold: 1, objs: [], tint: 0xe8c36a, dur: 4.2 },
  101: { title: 'THUNDERSTRIKE', sub: 'the sky answers', css: '#c8d4ff', cam: 'zoom', sky: 3, a: [0.02, 0.02, 0.06], b: [0.1, 0.1, 0.22], c: [0.8, 0.8, 1], objs: ['lightning'], tint: 0x6a78a8, dur: 4.2 },
  102: { title: 'METEOR SHOWER', sub: 'stars fall on the table', css: '#ffb070', cam: 'whip', dir: -1, sky: 7, a: [0.08, 0.02, 0.04], b: [0.4, 0.12, 0.08], c: [1, 0.4, 0.1], objs: ['meteors'], tint: 0x8a4a3a, dur: 4.4 },
  103: { title: 'INFERNO', sub: 'everything burns', css: '#ff8a3f', cam: 'low', dir: -1, sky: 4, a: [0.1, 0.01, 0], b: [0.55, 0.12, 0.02], c: [1, 0.5, 0.1], embers: 1, objs: ['fire'], tint: 0xb85a30, dur: 4.4 },
  104: { title: 'SUPERNOVA', sub: 'the highest of the high', css: '#ffb347', cam: 'pull', sky: 2, a: [0.15, 0.03, 0.02], b: [0.7, 0.25, 0.1], c: [1, 0.8, 0.4], embers: 1, objs: ['nova'], tint: 0xd07a40, dur: 4.6 },
};

// ---- animated sky dome (always present; blends in a themed look during a showcase) ----
export function buildSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uTime: { value: 0 }, uMix: { value: 0 }, uFlash: { value: 0 }, uMode: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float uTime, uMix, uFlash, uMode; uniform vec3 uA, uB, uC; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*n(p); p *= 2.0; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vDir);
        vec3 base = mix(vec3(0.03,0.06,0.05), vec3(0.07,0.13,0.11), smoothstep(-0.1, 0.7, d.y));
        float y = smoothstep(-0.2, 0.8, d.y);
        vec3 show = mix(uA, uB, 1.0 - y);
        int m = int(uMode + 0.5);
        if (m == 1) {
          float w = sin(d.x*5.0 + uTime*0.6 + sin(d.z*3.0 + uTime*0.4)*1.5)*0.5+0.5;
          float band = smoothstep(0.28, 0.0, abs(d.y - 0.3 - 0.22*w));
          show += uC * band * (0.7 + 0.3*sin(uTime + d.x*4.0)) * 1.4;
        } else if (m == 2 || m == 6) {
          float ang = atan(d.x, d.z);
          float r = pow(abs(sin(ang*8.0 + uTime*0.8)), 8.0) * smoothstep(-0.3, 0.6, d.y + 0.2);
          show += uC * r * 0.9 + uC * 0.25 * smoothstep(0.5, 1.0, 1.0 - abs(d.y - 0.25) * 2.0);
        } else if (m == 3) {
          float c = fbm(d.xz * 3.0 / (d.y + 1.3) + uTime * 0.12);
          show = mix(show, vec3(0.04,0.04,0.09), c*0.9);
          show += vec3(0.7,0.8,1.0) * uFlash * (0.4 + 0.6*c);
        } else if (m == 4) {
          float f = fbm(vec2(d.x*6.0, d.y*4.0 - uTime*1.6));
          show += uC * f * smoothstep(0.9, -0.1, d.y) * 1.3;
        } else if (m == 5) {
          float s = fbm(vec2(d.x*25.0 + uTime*5.0, d.y*5.0 + uTime*0.5));
          show = mix(show, vec3(0.9,0.97,1.0), s*s*0.75);
        } else if (m == 7) {
          show += uC * fbm(d.xz*4.0 + uTime*0.12) * 0.55;
        }
        gl_FragColor = vec4(mix(base, show, uMix) + vec3(uFlash) * 0.22 * uMix, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 20), mat);
  mesh.renderOrder = -1000; mesh.frustumCulled = false;
  return { mesh, mat };
}

// ---- camera moves (return pose for eased progress e in 0..1) ----
const LOOK = new THREE.Vector3(0, 0.1, 0);
function pose(type, e, dir) {
  const p = new THREE.Vector3(), look = LOOK.clone();
  let fov = 0, roll = 0;
  switch (type) {
    case 'dolly': p.set(0, 1.2 - 0.3 * e, 4.7 - 2.5 * e); fov = -8 * e; break;
    case 'orbit': { const a = dir * e * 0.95, r = 4.7 - 0.9 * e; p.set(Math.sin(a) * r, 1.5 + 0.5 * e, Math.cos(a) * r); break; }
    case 'crane': p.set(0, 1.35 + 4.4 * e, 4.7 - 3.1 * e); break;
    case 'low': p.set(dir * 1.2 * e, 0.2, 3.5 - 0.6 * e); look.set(0, 0.5, 0); fov = 6 * e; break;
    case 'whip': p.set(dir * (-3.2 + 6.4 * e), 1.2, 4.2); fov = 12 * Math.sin(Math.PI * e); roll = dir * 0.12 * Math.sin(Math.PI * e); break;
    case 'zoom': p.set(0, 1.35, 4.7); fov = -26 * e; roll = 0.28 * Math.sin(2 * Math.PI * e); break;
    default: p.set(0, 1.35 + 0.9 * e, 4.7 + 3.2 * e); fov = 18 * e; // pull
  }
  return { p, look, fov, roll };
}

export class Showcase {
  constructor(ctx) {
    this.ctx = ctx;
    this.cur = null;
    this.bolts = [];
    this.meteors = [];
  }
  get active() { return !!this.cur; }

  play(n) {
    const cfg = SHOWS[n];
    if (!cfg) return false;
    this.stop();
    const c = this.ctx;
    const t0 = c.clock.elapsedTime;
    const sky = c.sky.mat.uniforms;
    sky.uMode.value = cfg.sky; sky.uA.value.copy(col(cfg.a)); sky.uB.value.copy(col(cfg.b)); sky.uC.value.copy(col(cfg.c));
    this.cur = { n, cfg, t0, objs: [], nextBolt: 0.4, nextMeteor: 0.3, hidden: [] };
    for (const m of c.handMap.values()) { m.visible = false; this.cur.hidden.push(m); }
    for (const kind of cfg.objs) this.build(kind);
    this.banner(n, cfg);
    c.particles.emit(new THREE.Vector3(0, 0.1, 0), 120, { color: new THREE.Color(cfg.css), speed: 2.4, life: 1.3, spread: 1.8, up: 0.4 });
    return true;
  }

  banner(n, cfg) {
    const o = this.ctx.overlay;
    const flash = document.createElement('div');
    flash.className = 'screen-flash'; flash.style.background = cfg.css;
    const b = document.createElement('div');
    b.className = 'special'; b.style.setProperty('--c', cfg.css);
    b.innerHTML = `<div>${cfg.title}</div><small>${n} · ${cfg.sub}</small>`;
    o.append(flash, b);
    setTimeout(() => { flash.remove(); b.remove(); }, 2800);
  }

  build(kind) {
    const c = this.ctx, g = new THREE.Group();
    c.scene.add(g);
    const o = { kind, g, parts: [] };
    if (kind === 'crystals') {
      const geo = new THREE.ConeGeometry(0.15, 1, 5); geo.translate(0, 0.5, 0);
      const mat = new THREE.MeshStandardMaterial({ color: 0x9fe3ff, emissive: 0x2a8fd0, emissiveIntensity: 0.7, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(geo, mat); const a = rnd(0, Math.PI * 2), r = rnd(1.5, 3.0);
        m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(rnd(-0.25, 0.25), 0, rnd(-0.25, 0.25));
        m.userData.h = rnd(0.7, 1.9); m.userData.delay = rnd(0, 0.25); g.add(m); o.parts.push(m);
      }
    } else if (kind === 'fire') {
      const geo = new THREE.CylinderGeometry(0.4, 0.12, 1, 14, 1, true); geo.translate(0, 0.5, 0);
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7a1a : 0xffb347, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        const a = (i / 14) * Math.PI * 2, r = 3.45;
        m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.userData.seed = rnd(0, 6); g.add(m); o.parts.push(m);
      }
    } else if (kind === 'nova') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const x = cv.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,200,120,.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
      m.position.set(0, 0.8, 0); m.renderOrder = 400; g.add(m); o.parts.push(m);
    }
    this.cur.objs.push(o);
  }

  stop() {
    if (!this.cur) return;
    const c = this.ctx;
    for (const o of this.cur.objs) { c.scene.remove(o.g); o.g.traverse((x) => { x.geometry?.dispose?.(); }); }
    for (const b of this.bolts) c.scene.remove(b.line);
    for (const m of this.meteors) c.scene.remove(m.mesh);
    this.bolts = []; this.meteors = [];
    for (const m of this.cur.hidden) m.visible = true;
    for (const m of c.handMap.values()) m.visible = true;
    const u = c.sky.mat.uniforms; u.uMix.value = 0; u.uFlash.value = 0;
    c.tableMat.color.copy(c.tableBase);
    c.camera.position.copy(c.handFrame.position); c.camera.quaternion.copy(c.handFrame.quaternion);
    c.camera.fov = c.baseFov; c.camera.updateProjectionMatrix();
    this.cur = null;
  }

  // Returns true while the showcase owns the camera.
  update(t, dt) {
    const c = this.ctx, u = c.sky.mat.uniforms;
    u.uTime.value = t;
    if (!this.cur) { u.uFlash.value *= 0.9; return false; }
    const { cfg, t0 } = this.cur;
    const el = t - t0, k = el / cfg.dur;
    if (k >= 1) { this.stop(); return false; }
    const mix = sm(0, 0.1, k) * (1 - sm(0.86, 1, k));
    u.uMix.value = mix;
    u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
    c.tableMat.color.lerpColors(c.tableBase, new THREE.Color(cfg.tint), mix * 0.55);

    // camera
    const w = sm(0, 0.12, k) * (1 - sm(0.8, 1, k));
    const e = easeIO(Math.min(1, k / 0.82));
    const ps = pose(cfg.cam, e, cfg.dir || 1);
    const bp = c.handFrame.position, base = new THREE.Vector3(0, -0.05, 0.3);
    c.camera.position.lerpVectors(bp, ps.p, w);
    c.camera.lookAt(base.lerp(ps.look, w));
    if (ps.roll) c.camera.rotateZ(ps.roll * w);
    if (c.shakeAmp > 0.0015) { const a = c.shakeAmp; c.camera.position.x += rnd(-a, a); c.camera.position.y += rnd(-a, a); c.shakeAmp *= Math.pow(0.04, dt); }
    c.camera.fov = c.baseFov + ps.fov * w;
    c.camera.updateProjectionMatrix();

    // weather
    const P = c.particles;
    const snow = (cfg.snow || 0) * mix;
    for (let i = 0; i < snow * 2; i++) P.emit(new THREE.Vector3(rnd(-4, 4), rnd(3, 5), rnd(-4, 4)), 1, { color: 0xdff4ff, hueJitter: 0.02, speed: cfg.snow > 3 ? 1.2 : 0.3, life: 2.6, gravity: -0.35, spread: 0.8, up: -0.4 });
    if (cfg.embers) for (let i = 0; i < 4; i++) P.emit(new THREE.Vector3(rnd(-3.4, 3.4), 0.05, rnd(-3.4, 3.4)), 1, { color: 0xff9a4a, hueJitter: 0.04, speed: 0.4, life: 2.4, gravity: 0.6, spread: 0.5, up: 0.9 });
    if (cfg.gold) for (let i = 0; i < 5; i++) P.emit(new THREE.Vector3(rnd(-3.2, 3.2), rnd(3, 4.4), rnd(-3, 3)), 1, { color: 0xffd34d, hueJitter: 0.03, speed: 0.4, life: 2.4, gravity: -1.2, spread: 0.8, up: -0.3 });

    for (const o of this.cur.objs) this.animate(o, k, el, dt, cfg);
    return true;
  }

  animate(o, k, el, dt, cfg) {
    const c = this.ctx, P = c.particles;
    if (o.kind === 'crystals') {
      const out = 1 - sm(0.82, 0.98, k);
      for (const m of o.parts) { const g = sm(0.05 + m.userData.delay, 0.3 + m.userData.delay, k) * out; m.scale.set(1 + 0.1 * g, Math.max(0.001, m.userData.h * g), 1 + 0.1 * g); }
    } else if (o.kind === 'fire') {
      const g = sm(0.04, 0.22, k) * (1 - sm(0.84, 0.98, k));
      for (const m of o.parts) {
        const f = 1 + 0.35 * Math.sin(el * 9 + m.userData.seed) + 0.2 * Math.sin(el * 17 + m.userData.seed * 2);
        m.scale.set(1 + 0.2 * Math.sin(el * 6 + m.userData.seed), 2.4 * g * f, 1); m.visible = g > 0.01;
        if (Math.random() < 0.5) P.emit(new THREE.Vector3(m.position.x, 0.1, m.position.z), 1, { color: 0xff8a2a, speed: 0.5, life: 1.2, gravity: 0.9, spread: 0.4, up: 1 });
      }
    } else if (o.kind === 'nova') {
      const f = o.parts[0];
      const s = 1 + 15 * sm(0, 0.5, k); f.scale.set(s, s, 1);
      f.material.opacity = (1 - sm(0.45, 0.95, k));
      f.quaternion.copy(c.camera.quaternion);
      if (k < 0.05 && !o.fired) { o.fired = true; c.sky.mat.uniforms.uFlash.value = 1.6; c.shakeAmp = 0.16; }
      if (k > 0.2 && !o.ring2) { o.ring2 = true; c.fx.ring(new THREE.Vector3(), 0xffd8a0, { size: 6, dur: 1.6 }); c.fx.ring(new THREE.Vector3(), 0xff7a3f, { size: 8, dur: 2 }); }
    } else if (o.kind === 'lightning') {
      if (el > this.cur.nextBolt && k < 0.85) { this.cur.nextBolt = el + rnd(0.25, 0.55); this.bolt(); }
    } else if (o.kind === 'meteors') {
      if (el > this.cur.nextMeteor && k < 0.75) { this.cur.nextMeteor = el + rnd(0.1, 0.22); this.meteor(); }
    }
    if (o.kind === 'lightning') this.updateBolts(dt);
    if (o.kind === 'meteors') this.updateMeteors(dt);
  }

  bolt() {
    const c = this.ctx;
    const x0 = rnd(-3, 3), z0 = rnd(-3, 1), x1 = x0 + rnd(-0.8, 0.8), z1 = z0 + rnd(-0.8, 0.8);
    const pts = [];
    for (let i = 0; i <= 12; i++) { const f = i / 12; pts.push(new THREE.Vector3(x0 + (x1 - x0) * f + (i && i < 12 ? rnd(-0.35, 0.35) : 0), 9 - 8.95 * f, z0 + (z1 - z0) * f + (i && i < 12 ? rnd(-0.35, 0.35) : 0))); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    c.scene.add(line); this.bolts.push({ line, life: 0.22 });
    c.sky.mat.uniforms.uFlash.value = 1.2;
    c.shakeAmp = Math.max(c.shakeAmp, 0.05);
    c.particles.emit(new THREE.Vector3(x1, 0.05, z1), 40, { color: 0xbfd0ff, speed: 2, life: 0.8, spread: 1.4, up: 0.6 });
    c.fx.ring(new THREE.Vector3(x1, 0, z1), 0xbfd0ff, { size: 1.4, dur: 0.6 });
    c.fx.light(new THREE.Vector3(x1, 0, z1), 0xaab8ff, { dur: 0.35, intensity: 40 });
  }
  updateBolts(dt) {
    for (const b of this.bolts) { b.life -= dt; b.line.material.opacity = Math.max(0, b.life / 0.22); }
    this.bolts = this.bolts.filter((b) => { if (b.life > 0) return true; this.ctx.scene.remove(b.line); b.line.geometry.dispose(); return false; });
  }

  meteor() {
    const c = this.ctx;
    const to = new THREE.Vector3(rnd(-2.6, 2.6), 0.05, rnd(-2.2, 1.6));
    const from = new THREE.Vector3(to.x + rnd(-4, -1.5), 7.5, to.z - rnd(3, 5));
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc07a }));
    mesh.position.copy(from); c.scene.add(mesh);
    this.meteors.push({ mesh, from, to, t: 0, dur: rnd(0.7, 1.0) });
  }
  updateMeteors(dt) {
    const c = this.ctx;
    for (const m of this.meteors) {
      m.t += dt; const k = Math.min(1, m.t / m.dur);
      m.mesh.position.lerpVectors(m.from, m.to, k * k);
      c.particles.emit(m.mesh.position, 3, { color: 0xff8a3a, speed: 0.3, life: 0.7, gravity: -0.2, spread: 0.4, up: 0.1 });
      if (k >= 1 && !m.hit) {
        m.hit = true;
        c.particles.emit(m.to, 60, { color: 0xffb070, speed: 2.2, life: 1, spread: 1.6, up: 0.6 });
        c.fx.ring(m.to, 0xffa050, { size: 1.6, dur: 0.7 });
        c.shakeAmp = Math.max(c.shakeAmp, 0.05);
      }
    }
    this.meteors = this.meteors.filter((m) => { if (!m.hit) return true; c.scene.remove(m.mesh); return false; });
  }
}
