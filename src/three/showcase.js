// Cinematic "showcase" for the ten extreme cards (1-5, 100-104):
// custom camera move + custom effects + animated background sky, all per card.
import * as THREE from 'three';
import { PixelField } from './pixelfx.js';
import { iceCluster, frostGlaze, auroraRibbon, stormClouds, boltTube, rock, crater, sunObject, CoinShower } from './props3d.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const col = (a) => new THREE.Color(a[0], a[1], a[2]);

export const SHOWS = {
  1: { title: 'ABSOLUTE ZERO', sub: 'the lowest of the low', css: '#7fd6ff', cam: 'dolly', follow: 'chase', trail: 'shard', sky: 5, a: [0.02, 0.08, 0.2], b: [0.45, 0.75, 0.95], c: [0.8, 0.95, 1], snow: 4, objs: ['ice', 'glaze'], tint: 0x8fd0ff, dur: 4.4 },
  2: { title: 'DEEP FREEZE', sub: 'aurora over the ice', css: '#9fb8ff', cam: 'orbit', dir: 1, follow: 'orbit', trail: 'snow', sky: 1, a: [0.01, 0.03, 0.12], b: [0.04, 0.12, 0.3], c: [0.2, 1, 0.7], snow: 1.5, objs: ['ice', 'aurora'], tint: 0x8fb0ff, dur: 4.4 },
  3: { title: 'BLIZZARD', sub: 'nothing can be seen', css: '#d8f2ff', cam: 'whip', dir: 1, follow: 'rider', trail: 'snow', sky: 5, a: [0.05, 0.1, 0.2], b: [0.6, 0.7, 0.85], c: [1, 1, 1], snow: 7, wind: 5, objs: [], tint: 0xcfe6ff, dur: 3.6 },
  4: { title: 'GLACIER', sub: 'rising from below', css: '#7fe9ff', cam: 'crane', follow: 'low', trail: 'shard', sky: 1, a: [0, 0.05, 0.1], b: [0.05, 0.22, 0.3], c: [0.3, 0.9, 1], snow: 1, objs: ['ice', 'aurora', 'glaze'], tint: 0x7fe0ff, dur: 4.0 },
  5: { title: 'FROSTBITE', sub: 'a bitter low', css: '#a8c8ff', cam: 'low', dir: 1, follow: 'top', trail: 'snow', sky: 5, a: [0.03, 0.06, 0.16], b: [0.35, 0.5, 0.8], c: [0.8, 0.9, 1], snow: 3, objs: ['ice'], tint: 0x9fbfff, dur: 3.8 },
  100: { title: 'GOLD RUSH', sub: 'a shower of fortune', css: '#ffd96a', cam: 'orbit', dir: -1, follow: 'chase', trail: 'coin', sky: 6, a: [0.12, 0.07, 0], b: [0.6, 0.4, 0.05], c: [1, 0.85, 0.3], objs: ['coins'], tint: 0xe8c36a, dur: 4.2 },
  101: { title: 'THUNDERSTRIKE', sub: 'the sky answers', css: '#c8d4ff', cam: 'zoom', follow: 'top', trail: 'spark', sky: 3, a: [0.02, 0.02, 0.06], b: [0.1, 0.1, 0.22], c: [0.8, 0.8, 1], rain: 1, objs: ['storm', 'lightning'], tint: 0x6a78a8, dur: 4.2 },
  102: { title: 'METEOR SHOWER', sub: 'stars fall on the table', css: '#ffb070', cam: 'whip', dir: -1, follow: 'rider', trail: 'flame', sky: 7, a: [0.08, 0.02, 0.04], b: [0.4, 0.12, 0.08], c: [1, 0.4, 0.1], ash: 1, objs: ['meteors'], tint: 0x8a4a3a, dur: 4.4 },
  103: { title: 'INFERNO', sub: 'everything burns', css: '#ff8a3f', cam: 'low', dir: -1, follow: 'low', trail: 'flame', sky: 4, a: [0.1, 0.01, 0], b: [0.55, 0.12, 0.02], c: [1, 0.5, 0.1], embers: 1, ash: 0.6, objs: ['fire'], tint: 0xb85a30, dur: 4.4 },
  104: { title: 'SUPERNOVA', sub: 'the highest of the high', css: '#ffb347', cam: 'pull', follow: 'orbit', trail: 'spark', sky: 2, a: [0.15, 0.03, 0.02], b: [0.7, 0.25, 0.1], c: [1, 0.8, 0.4], embers: 1, objs: ['nova'], tint: 0xd07a40, dur: 4.6 },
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

const CAPS = { snow: 700, ember: 400, spark: 400, flame: 120, rain: 360, ash: 200, shard: 160, coin: 160 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Showcase {
  constructor(ctx) {
    this.ctx = ctx;
    this.cur = null;
    this.follow = null;
    this.fields = {};
    this.acc = {};
    this.bolts = [];
    this.meteors = [];
    this.followPos = V(); this.followLook = V();
  }
  get active() { return !!this.cur || !!this.follow; }

  F(kind) {
    return (this.fields[kind] ||= new PixelField(this.ctx.scene, kind, CAPS[kind], { additive: kind === 'flame' || kind === 'spark' || kind === 'ember' }));
  }
  // spawn `rate` particles per second, accumulating the fraction between frames
  rate(key, perSec, dt, fn) {
    this.acc[key] = (this.acc[key] || 0) + perSec * dt;
    while (this.acc[key] >= 1) { this.acc[key]--; fn(); }
  }

  // ---------- follow cam: the camera chases the flying card until it lands ----------
  beginFollow(n, mesh, dur) {
    const cfg = SHOWS[n]; const c = this.ctx;
    if (!cfg) return;
    this.stop();
    for (const f of Object.values(this.fields)) f.clear();
    this.follow = { n, cfg, mesh, t0: c.clock.elapsedTime, dur, prev: mesh.position.clone(), dir: V(0, 0, -1), cam: c.camera.position.clone(), look: V(0, -0.05, 0.3) };
    this.followHidden = [];
    for (const m of c.handMap.values()) { m.visible = false; this.followHidden.push(m); }
    const u = c.sky.mat.uniforms;
    u.uMode.value = cfg.sky; u.uA.value.copy(col(cfg.a)); u.uB.value.copy(col(cfg.b)); u.uC.value.copy(col(cfg.c));
  }
  updateFollow(t, dt) {
    const f = this.follow, c = this.ctx, cfg = f.cfg;
    const el = t - f.t0, k = Math.min(1, el / f.dur);
    const pos = f.mesh.position;
    const v = pos.clone().sub(f.prev); f.prev.copy(pos);
    if (v.lengthSq() > 1e-8) { v.y = 0; if (v.lengthSq() > 1e-8) f.dir.lerp(v.normalize(), Math.min(1, dt * 6)).normalize(); }
    const d = f.dir, side = V(-d.z, 0, d.x);
    let tp = V(), look = pos.clone();
    switch (cfg.follow) {
      case 'chase': tp.copy(pos).addScaledVector(d, -1.7).add(V(0, 0.8 + pos.y * 0.3, 0)); break;
      case 'orbit': { const a = k * 4.2 + 0.6; tp.set(pos.x + Math.cos(a) * 1.5, 0.55 + pos.y * 0.5, pos.z + Math.sin(a) * 1.5); break; }
      case 'rider': tp.copy(pos).add(V(0, 0.5, 0)).addScaledVector(d, -0.35); look.copy(pos).addScaledVector(d, 2.2); break;
      case 'low': tp.copy(pos).addScaledVector(side, 1.15).add(V(0, 0.25 + pos.y * 0.2, 0)); break;
      default: tp.copy(pos).add(V(0, 2.5, 0.65)); // top
    }
    tp.y = Math.max(0.18, tp.y);
    const kk = 1 - Math.exp(-dt * 7);
    f.cam.lerp(tp, kk); f.look.lerp(look, 1 - Math.exp(-dt * 9));
    const w = sm(0, 0.18, k);
    c.camera.position.lerpVectors(c.handFrame.position, f.cam, w);
    c.camera.lookAt(V(0, -0.05, 0.3).lerp(f.look, w));
    c.camera.fov = c.baseFov - 8 * Math.sin(Math.PI * k) * w;
    c.camera.updateProjectionMatrix();
    this.followPos.copy(c.camera.position); this.followLook.copy(f.look);
    // trail
    const P = this.F(cfg.trail);
    const tint = cfg.trail === 'coin' || cfg.trail === 'flame' ? [1, 1, 1] : [1, 1, 1];
    this.rate('trail', 70, dt, () => {
      P.spawn({ pos: [pos.x + rnd(-0.1, 0.1), pos.y + rnd(-0.05, 0.1), pos.z + rnd(-0.1, 0.1)], vel: [rnd(-0.3, 0.3), rnd(-0.1, 0.4), rnd(-0.3, 0.3)], life: rnd(0.5, 0.9), size: cfg.trail === 'flame' ? rnd(0.3, 0.5) : rnd(0.1, 0.2), gravity: cfg.trail === 'coin' ? -2 : cfg.trail === 'flame' ? 0.6 : -0.2, rotv: rnd(-2, 2), fps: 8, tint });
    });
  }

  play(n) {
    const cfg = SHOWS[n];
    if (!cfg) return false;
    const fol = this.follow && this.follow.n === n ? { pos: this.followPos.clone(), look: this.followLook.clone() } : null;
    const hidden = this.followHidden || [];
    this.follow = null; this.followHidden = null;
    this.stop();
    const c = this.ctx;
    const t0 = c.clock.elapsedTime;
    const sky = c.sky.mat.uniforms;
    sky.uMode.value = cfg.sky; sky.uA.value.copy(col(cfg.a)); sky.uB.value.copy(col(cfg.b)); sky.uC.value.copy(col(cfg.c));
    this.cur = { n, cfg, t0, objs: [], nextBolt: 0.4, nextMeteor: 0.3, hidden, start: fol };
    for (const m of c.handMap.values()) { m.visible = false; if (!hidden.includes(m)) hidden.push(m); }
    for (const kind of cfg.objs) this.build(kind);
    this.banner(n, cfg);
    const sp = this.F('spark');
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), s = rnd(1, 3.2); sp.spawn({ pos: [0, 0.15, 0], vel: [Math.cos(a) * s, rnd(0.5, 2.4), Math.sin(a) * s], life: rnd(0.7, 1.4), size: rnd(0.12, 0.26), gravity: -2.2, drag: 0.8, tint: [1, 1, 1] }); }
    c.particles.emit(V(0, 0.1, 0), 90, { color: new THREE.Color(cfg.css), speed: 2.4, life: 1.3, spread: 1.8, up: 0.4 });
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
    if (kind === 'ice') {
      for (let i = 0; i < 15; i++) {
        const m = iceCluster(rnd(0.7, 1.5)); const a = (i / 15) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(2.2, 3.15);
        m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.y = rnd(0, 6);
        m.userData.delay = rnd(0, 0.25); m.scale.setScalar(0.001); g.add(m); o.parts.push(m);
      }
    } else if (kind === 'glaze') {
      o.glaze = frostGlaze(); g.add(o.glaze);
    } else if (kind === 'aurora') {
      for (let i = 0; i < 3; i++) {
        const m = auroraRibbon(i ? 0x33ffaa : 0x44ccff, i === 1 ? 0xaa66ff : 0x66ffdd, 34, 6 + i);
        m.position.set(0, 5 + i * 1.4, -11 - i * 2); m.rotation.x = -0.15; g.add(m); o.parts.push(m);
      }
    } else if (kind === 'storm') {
      const m = stormClouds(); m.rotation.x = 0; m.position.set(0, 8, -14); m.scale.setScalar(1.7); g.add(m); o.parts.push(m);
      const m2 = stormClouds(); m2.position.set(0, 7, 0); m2.scale.setScalar(1.2); g.add(m2); o.parts.push(m2);
    } else if (kind === 'fire') {
      o.light = new THREE.PointLight(0xff7a2a, 0, 12); o.light.position.set(0, 1.2, 0); g.add(o.light);
    } else if (kind === 'nova') {
      o.sun = sunObject(); o.sun.group.position.set(0, 0.5, -0.6); g.add(o.sun.group);
      o.light = new THREE.PointLight(0xffc27a, 0, 16); o.light.position.set(0, 1.5, 0); g.add(o.light);
    } else if (kind === 'coins') {
      o.coins = new CoinShower(g, 110);
    } else if (kind === 'meteors') {
      o.craters = [];
    }
    this.cur.objs.push(o);
  }

  stop() {
    const c = this.ctx;
    if (this.follow) { for (const m of this.followHidden || []) m.visible = true; this.follow = null; this.followHidden = null; }
    if (!this.cur) return;
    for (const o of this.cur.objs) { c.scene.remove(o.g); o.coins?.clear(); o.g.traverse((x) => { x.geometry?.dispose?.(); }); }
    for (const b of this.bolts) { c.scene.remove(b.g); b.g.traverse((x) => x.geometry?.dispose?.()); }
    for (const m of this.meteors) { c.scene.remove(m.mesh); m.mesh.geometry.dispose(); }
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
    for (const f of Object.values(this.fields)) f.update(dt);
    if (this.follow) {
      if (t - this.follow.t0 > this.follow.dur + 1.2) this.stop(); // landing never came (reset): bail out
      else { u.uMix.value = sm(0, 0.8, (t - this.follow.t0) / this.follow.dur) * 0.35; this.updateFollow(t, dt); return true; }
    }
    if (!this.cur) { u.uFlash.value *= 0.9; return false; }
    const { cfg, t0, start } = this.cur;
    const el = t - t0, k = el / cfg.dur;
    if (k >= 1) { this.stop(); return false; }
    const mix = Math.max(sm(0, 0.1, k), start ? 0.35 : 0) * (1 - sm(0.86, 1, k));
    u.uMix.value = mix;
    u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
    c.tableMat.color.lerpColors(c.tableBase, new THREE.Color(cfg.tint), mix * 0.55);

    // camera: start (follow end pose or the hand frame) -> show pose -> hand frame
    const win = sm(0, start ? 0.18 : 0.12, k), wout = sm(0.8, 1, k);
    const e = easeIO(Math.min(1, k / 0.82));
    const ps = pose(cfg.cam, e, cfg.dir || 1);
    const p0 = start ? start.pos : c.handFrame.position, l0 = start ? start.look : V(0, -0.05, 0.3);
    const pos = V().lerpVectors(p0, ps.p, win).lerp(c.handFrame.position, wout);
    const look = l0.clone().lerp(ps.look, win).lerp(V(0, -0.05, 0.3), wout);
    c.camera.position.copy(pos); c.camera.lookAt(look);
    if (ps.roll) c.camera.rotateZ(ps.roll * win * (1 - wout));
    if (c.shakeAmp > 0.0015) { const a = c.shakeAmp; c.camera.position.x += rnd(-a, a); c.camera.position.y += rnd(-a, a); c.shakeAmp *= Math.pow(0.04, dt); }
    c.camera.fov = c.baseFov + ps.fov * win * (1 - wout);
    c.camera.updateProjectionMatrix();

    // weather (pixel sprites)
    if (cfg.snow) {
      const S = this.F('snow'), wind = cfg.wind || 0.3;
      this.rate('snow', cfg.snow * 38 * mix, dt, () => S.spawn({ pos: [rnd(-6, 6), rnd(2.5, 6), rnd(-5, 4)], vel: [wind * rnd(0.6, 1.3), rnd(-1.4, -0.6), rnd(-0.2, 0.2)], life: rnd(2.6, 4), size: cfg.snow > 3 ? rnd(0.12, 0.26) : rnd(0.09, 0.18), rotv: rnd(-1, 1), drag: 0.2 }));
    }
    if (cfg.rain) {
      const R = this.F('rain');
      this.rate('rain', 220 * mix, dt, () => R.spawn({ pos: [rnd(-6, 6), rnd(4, 7), rnd(-5, 4)], vel: [0.5, -11, 0], life: 0.55, size: rnd(0.45, 0.75), rot: 0.045 }));
    }
    if (cfg.embers) {
      const E = this.F('ember');
      this.rate('ember', 55 * mix, dt, () => { const a = rnd(0, 6.28), r = rnd(0.3, 3.4); E.spawn({ pos: [Math.cos(a) * r, 0.05, Math.sin(a) * r], vel: [rnd(-0.3, 0.3), rnd(0.5, 1.4), rnd(-0.3, 0.3)], life: rnd(1.6, 2.8), size: rnd(0.07, 0.14), gravity: 0.15, rotv: rnd(-2, 2), fps: 6 }); });
    }
    if (cfg.ash) {
      const A = this.F('ash');
      this.rate('ash', 28 * cfg.ash * mix, dt, () => A.spawn({ pos: [rnd(-5, 5), rnd(3, 5), rnd(-4, 3)], vel: [rnd(-0.2, 0.2), rnd(-0.7, -0.3), rnd(-0.1, 0.1)], life: rnd(3, 4.5), size: rnd(0.07, 0.14), rotv: rnd(-1, 1), drag: 0.3 }));
    }

    for (const o of this.cur.objs) this.animate(o, k, el, dt, cfg, mix);
    return true;
  }

  animate(o, k, el, dt, cfg, mix) {
    const c = this.ctx, out = 1 - sm(0.82, 0.98, k);
    const sp = () => this.F('spark'), em = () => this.F('ember');
    if (o.kind === 'ice') {
      for (const m of o.parts) {
        const g = sm(0.05 + m.userData.delay, 0.3 + m.userData.delay, k) * out;
        const s = Math.max(0.001, g); m.scale.set(s, s, s);
        if (g > 0.05 && g < 0.95 && Math.random() < 0.12) sp().spawn({ pos: [m.position.x, 0.2, m.position.z], vel: [rnd(-0.5, 0.5), rnd(0.6, 1.6), rnd(-0.5, 0.5)], life: 0.7, size: rnd(0.1, 0.18), gravity: -1.5, tint: [0.7, 0.9, 1] });
      }
    } else if (o.kind === 'glaze') {
      o.glaze.material.opacity = sm(0.05, 0.3, k) * out * 0.9;
    } else if (o.kind === 'aurora') {
      for (const m of o.parts) { m.material.uniforms.uTime.value = el; m.material.uniforms.uAmt.value = mix * 1.3; }
    } else if (o.kind === 'storm') {
      for (const m of o.parts) { m.material.uniforms.uTime.value = el; m.material.uniforms.uAmt.value = mix; m.material.uniforms.uFlash.value = c.sky.mat.uniforms.uFlash.value; }
    } else if (o.kind === 'fire') {
      const g = sm(0.04, 0.22, k) * out;
      const F = this.F('flame');
      o.light.intensity = 30 * g * (0.8 + 0.2 * Math.sin(el * 20));
      this.rate('flame', 70 * g, dt, () => {
        const a = rnd(0, 6.28), r = 3.1 + rnd(-0.2, 0.5);
        F.spawn({ pos: [Math.cos(a) * r, 0.02, Math.sin(a) * r], vel: [rnd(-0.1, 0.1), rnd(0.25, 0.6), rnd(-0.1, 0.1)], life: rnd(0.5, 0.8), size: rnd(0.9, 1.6) * (0.6 + 0.4 * g), fps: 6, tint: [1, 0.85 + Math.random() * 0.15, 0.8], rot: rnd(-0.05, 0.05) });
      });
      this.rate('flameIn', 14 * g, dt, () => { const a = rnd(0, 6.28), r = rnd(0.4, 2.8); F.spawn({ pos: [Math.cos(a) * r, 0.02, Math.sin(a) * r], vel: [0, 0.3, 0], life: 0.5, size: rnd(0.3, 0.6), fps: 6 }); });
    } else if (o.kind === 'nova') {
      const S = o.sun, sc = 0.1 + 2.2 * sm(0, 0.25, k) * (1 - 0.3 * sm(0.5, 0.95, k));
      S.group.position.y = 0.4 + 1.9 * easeIO(sm(0, 0.55, k));
      S.group.scale.setScalar(sc * (1 + 0.06 * Math.sin(el * 12)));
      S.halo.quaternion.copy(c.camera.quaternion); S.rays1.quaternion.copy(c.camera.quaternion); S.rays2.quaternion.copy(c.camera.quaternion);
      S.rays1.rotateZ(el * 0.35); S.rays2.rotateZ(-el * 0.5);
      S.group.traverse((x) => { if (x.material && x !== S.core) x.material.opacity = (x.userData.base ??= x.material.opacity) * out; });
      S.rings.forEach((r, i) => { const g = sm(0.1 + i * 0.1, 0.7 + i * 0.1, k); r.scale.setScalar(0.4 + g * 3.5); r.material.opacity = (1 - g) * 0.8 * out; r.rotation.z += dt * (0.6 + i * 0.3); r.rotation.x += dt * 0.2; });
      o.light.intensity = 120 * sm(0, 0.2, k) * out;
      if (!o.fired) { o.fired = true; c.sky.mat.uniforms.uFlash.value = 1.8; c.shakeAmp = 0.16; for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), b = rnd(-0.6, 1), s = rnd(2, 6); sp().spawn({ pos: [0, 0.6, 0], vel: [Math.cos(a) * s, 1.5 + b * 3, Math.sin(a) * s], life: rnd(0.9, 1.8), size: rnd(0.12, 0.3), gravity: -1.8, drag: 0.5 }); } }
      if (k > 0.2 && !o.ring2) { o.ring2 = true; c.fx.ring(V(), 0xffd8a0, { size: 6, dur: 1.6 }); c.fx.ring(V(), 0xff7a3f, { size: 8, dur: 2 }); }
      this.rate('novaSpark', 50 * out, dt, () => { const a = rnd(0, 6.28), s = rnd(0.8, 2.4); sp().spawn({ pos: [0, S.group.position.y, 0], vel: [Math.cos(a) * s, rnd(-0.5, 1.2), Math.sin(a) * s], life: rnd(0.8, 1.4), size: rnd(0.1, 0.22), gravity: -0.6, drag: 0.6 }); });
    } else if (o.kind === 'coins') {
      if (k < 0.7) this.rate('coin3d', 38, dt, () => o.coins.spawn());
      o.coins.update(dt, out);
      const C = this.F('coin');
      this.rate('coinPx', 26 * (k < 0.75 ? 1 : 0), dt, () => C.spawn({ pos: [rnd(-6, 6), rnd(5, 7), rnd(-6, 0)], vel: [0, rnd(-2.5, -1), 0], life: 2.6, size: rnd(0.28, 0.45), fps: 8, gravity: -1.5, drag: 0.1 }));
      this.rate('glint', 18 * out, dt, () => sp().spawn({ pos: [rnd(-3, 3), rnd(0.1, 0.8), rnd(-3, 2)], life: rnd(0.25, 0.5), size: rnd(0.14, 0.3), tint: [1, 0.9, 0.5] }));
    } else if (o.kind === 'lightning') {
      if (el > this.cur.nextBolt && k < 0.85) { this.cur.nextBolt = el + rnd(0.25, 0.55); this.bolt(); }
      this.updateBolts(dt);
    } else if (o.kind === 'meteors') {
      if (el > this.cur.nextMeteor && k < 0.75) { this.cur.nextMeteor = el + rnd(0.1, 0.22); this.meteor(o); }
      this.updateMeteors(dt, o, out);
    }
  }

  bolt() {
    const c = this.ctx;
    const x1 = rnd(-3, 3), z1 = rnd(-3, 1.5);
    const g = boltTube(V(x1 + rnd(-1.2, 1.2), 9, z1 + rnd(-1.2, 1.2)), V(x1, 0.04, z1));
    g.traverse((x) => { if (x.material) x.userData.base = x.material.opacity; });
    c.scene.add(g); this.bolts.push({ g, life: 0.28 });
    c.sky.mat.uniforms.uFlash.value = 1.2;
    c.shakeAmp = Math.max(c.shakeAmp, 0.05);
    const sp = this.F('spark');
    for (let i = 0; i < 22; i++) { const a = rnd(0, 6.28), s = rnd(0.8, 2.8); sp.spawn({ pos: [x1, 0.06, z1], vel: [Math.cos(a) * s, rnd(0.8, 2.4), Math.sin(a) * s], life: rnd(0.4, 0.9), size: rnd(0.1, 0.22), gravity: -3, tint: [0.75, 0.85, 1] }); }
    c.fx.ring(V(x1, 0, z1), 0xbfd0ff, { size: 1.4, dur: 0.6 });
    c.fx.light(V(x1, 0, z1), 0xaab8ff, { dur: 0.35, intensity: 40 });
  }
  updateBolts(dt) {
    for (const b of this.bolts) { b.life -= dt; const f = Math.max(0, b.life / 0.28) * (Math.random() < 0.3 ? 0.4 : 1); b.g.traverse((x) => { if (x.material) x.material.opacity = (x.userData.base ?? 1) * f; }); }
    this.bolts = this.bolts.filter((b) => { if (b.life > 0) return true; this.ctx.scene.remove(b.g); b.g.traverse((x) => x.geometry?.dispose?.()); return false; });
  }

  meteor(o) {
    const c = this.ctx;
    const to = V(rnd(-2.6, 2.6), 0.05, rnd(-2.2, 1.6));
    const from = V(to.x + rnd(-4, -1.5), 7.5, to.z - rnd(3, 5));
    const mesh = rock(rnd(0.1, 0.17), 1.2);
    mesh.position.copy(from); c.scene.add(mesh);
    this.meteors.push({ mesh, from, to, t: 0, dur: rnd(0.7, 1.0), spin: V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)) });
  }
  updateMeteors(dt, o, out) {
    const c = this.ctx, F = this.F('flame'), E = this.F('ember'), A = this.F('ash'), S = this.F('spark');
    for (const m of this.meteors) {
      m.t += dt;
      if (!m.hit) {
        const k = Math.min(1, m.t / m.dur);
        m.mesh.position.lerpVectors(m.from, m.to, k * k);
        m.mesh.rotation.x += m.spin.x * dt; m.mesh.rotation.y += m.spin.y * dt;
        const p = m.mesh.position;
        F.spawn({ pos: [p.x, p.y, p.z], vel: [rnd(-0.2, 0.2), rnd(0.2, 0.6), rnd(-0.2, 0.2)], life: 0.5, size: rnd(0.4, 0.7), fps: 6 });
        E.spawn({ pos: [p.x, p.y, p.z], vel: [rnd(-0.5, 0.5), rnd(-0.3, 0.5), rnd(-0.5, 0.5)], life: 0.8, size: rnd(0.06, 0.12), gravity: -1 });
        if (k >= 1) {
          m.hit = true; m.hitAt = m.t;
          m.mesh.position.y = 0.06;
          const cr = crater(); cr.position.set(m.to.x, 0.02, m.to.z); const cs = rnd(0.7, 1.2); cr.scale.set(cs, cs, 1); o.g.add(cr);
          for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), s = rnd(1, 3.4); E.spawn({ pos: [m.to.x, 0.08, m.to.z], vel: [Math.cos(a) * s, rnd(1, 3.4), Math.sin(a) * s], life: rnd(0.7, 1.4), size: rnd(0.08, 0.16), gravity: -4, bounce: 0.4 }); }
          for (let i = 0; i < 10; i++) { const a = rnd(0, 6.28), s = rnd(0.6, 1.8); S.spawn({ pos: [m.to.x, 0.1, m.to.z], vel: [Math.cos(a) * s, rnd(0.5, 1.6), Math.sin(a) * s], life: rnd(0.4, 0.8), size: rnd(0.12, 0.24), gravity: -2 }); A.spawn({ pos: [m.to.x, 0.1, m.to.z], vel: [Math.cos(a) * s * 0.5, rnd(0.6, 1.4), Math.sin(a) * s * 0.5], life: rnd(1, 2), size: rnd(0.1, 0.2), gravity: -0.5, drag: 0.5 }); }
          c.fx.ring(m.to, 0xffa050, { size: 1.6, dur: 0.7 });
          c.fx.light(m.to, 0xff8a3a, { dur: 0.4, intensity: 30 });
          c.shakeAmp = Math.max(c.shakeAmp, 0.05);
        }
      } else {
        // the rock lies glowing in its crater, cooling and sinking
        const s = Math.max(0.001, 1 - (m.t - m.hitAt) / 1.8);
        m.mesh.scale.setScalar(s * out);
        m.mesh.material.emissiveIntensity = 1.2 * s;
        if (Math.random() < 0.15) A.spawn({ pos: [m.to.x, 0.12, m.to.z], vel: [rnd(-0.1, 0.1), rnd(0.3, 0.7), rnd(-0.1, 0.1)], life: 1.5, size: 0.12, drag: 0.5 });
      }
    }
    this.meteors = this.meteors.filter((m) => { if (!m.hit || m.t - m.hitAt < 1.8) return true; c.scene.remove(m.mesh); m.mesh.geometry.dispose(); return false; });
  }
}
