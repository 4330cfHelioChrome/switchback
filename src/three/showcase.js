// Cinematic "showcase" for the ten extreme cards (1-5, 100-104):
// custom camera move + custom effects + animated background sky, all per card.
import * as THREE from 'three';
import { PixelField } from './pixelfx.js';
import { sfx } from '../audio.js';
import { THEME_PROPS } from './themeprops.js';
import { crackDecal, iceCluster, frostGlaze, auroraRibbon, stormClouds, boltTube, rock, crater, sunObject, CoinShower } from './props3d.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const col = (a) => new THREE.Color(a[0], a[1], a[2]);

export const SHOWS = {
  1: { snd: 'ice', rar: 'MYTHIC', title: 'ABSOLUTE ZERO', sub: 'the lowest of the low', css: '#7fd6ff', cam: 'dolly', orb: { r0: 3.2, r1: 1.5, h0: 2.6, h1: 1.0, rev: 0.55, dir: 1, a0: 0.6 }, trail: 'shard', sky: 5, a: [0.02, 0.08, 0.2], b: [0.45, 0.75, 0.95], c: [0.8, 0.95, 1], snow: 4, objs: ['vista1', 'ice', 'glaze'], tint: 0x8fd0ff, dur: 4.4 },
  2: { snd: 'void', rar: 'MYTHIC', title: 'EVENT HORIZON', sub: 'nothing escapes', css: '#c08aff', cam: 'orbit', dir: 1, mode: 'pullback', orb: { r0: 2.0, r1: 1.6, h0: 1.3, h1: 1.6, rev: 1.1, dir: -1, a0: 1.6 }, trail: 'rune', sky: 8, a: [0.03, 0, 0.08], b: [0.15, 0.04, 0.3], c: [0.7, 0.35, 1], wx: [{ k: 'rune', rate: 22, tint: [0.85, 0.6, 1], vy: [-0.1, 0.3], vx: [-0.3, 0.3], size: [0.14, 0.26], life: 2.6, drag: 0.1 }, { k: 'spark', rate: 30, tint: [0.75, 0.45, 1], vy: [0.2, 0.8], vx: [-0.4, 0.4], size: [0.08, 0.16], life: 2 }], objs: ['vista2', 'blackhole'], burst: { k: 'rune', tint: [0.85, 0.55, 1], n: 90 }, tint: 0x7a4ac0, dur: 4.4 },
  3: { snd: 'ghost', rar: 'LEGENDARY', title: 'PHANTOM', sub: 'the dead are restless', css: '#bff8ee', cam: 'whip', dir: 1, mode: 'dutch', orb: { r0: 1.6, r1: 2.2, h0: 1.6, h1: 0.9, rev: 1.2, dir: 1, a0: 0.2, roll: 0.15 }, trail: 'wisp', sky: 9, a: [0.04, 0.08, 0.1], b: [0.2, 0.32, 0.36], c: [0.75, 1, 0.95], wx: [{ k: 'wisp', rate: 26, tint: [0.85, 1, 0.95], bottom: 1, vy: [0.3, 0.8], vx: [-0.2, 0.2], size: [0.2, 0.4], life: 3 }], objs: ['vista3', 'phantom'], burst: { k: 'wisp', tint: [0.85, 1, 0.95], n: 80 }, tint: 0x6a9a9a, dur: 3.8 },
  4: { snd: 'blood', rar: 'LEGENDARY', title: 'BLOOD MOON', sub: 'the night turns red', css: '#ff4a4a', cam: 'crane', mode: 'rise', orb: { r0: 2.6, r1: 1.8, h0: 0.25, h1: 2.0, rev: 0.45, dir: 1, a0: 1.2 }, trail: 'ember', sky: 10, a: [0.08, 0, 0.02], b: [0.3, 0.02, 0.05], c: [1, 0.25, 0.2], wx: [{ k: 'bat', rate: 9, tint: [1, 1, 1], vy: [0.1, 0.6], vx: [1.5, 3], size: [0.22, 0.4], life: 4, drag: 0 }, { k: 'ash', rate: 30, tint: [0.7, 0.08, 0.1], vy: [-0.4, -0.1], vx: [-0.2, 0.2], size: [0.07, 0.14], life: 4 }], objs: ['vista4', 'bloodmoon'], burst: { k: 'ember', tint: [1, 0.25, 0.2], n: 90 }, tint: 0x8a1a20, dur: 4.0 },
  5: { snd: 'toxic', rar: 'LEGENDARY', title: 'TOXIC', sub: 'do not breathe', css: '#a8ff3a', cam: 'spiral', dir: 1, mode: 'topdown', orb: { r0: 1.8, r1: 1.0, h0: 3.4, h1: 1.9, rev: 0.9, dir: -1, a0: 0.8 }, trail: 'bubble', sky: 11, a: [0.03, 0.06, 0.01], b: [0.12, 0.3, 0.04], c: [0.6, 1, 0.2], wx: [{ k: 'bubble', rate: 40, tint: [1, 1, 1], bottom: 1, vy: [0.4, 1.1], vx: [-0.15, 0.15], size: [0.12, 0.3], life: 2.5 }, { k: 'dust', rate: 20, tint: [0.5, 0.9, 0.2], vy: [0.1, 0.4], vx: [-0.2, 0.2], size: [0.08, 0.16], life: 3 }], objs: ['vista5', 'toxic'], burst: { k: 'bubble', tint: [1, 1, 1], n: 90 }, tint: 0x4a7a1a, dur: 3.8 },
  100: { snd: 'gold', rar: 'LEGENDARY', title: 'GOLD RUSH', sub: 'a shower of fortune', css: '#ffd96a', cam: 'topdown', dir: -1, mode: 'dollyzoom', orb: { r0: 2.4, r1: 1.4, h0: 1.2, h1: 1.9, rev: 0.8, dir: 1, a0: 0 }, trail: 'coin', sky: 6, a: [0.12, 0.07, 0], b: [0.6, 0.4, 0.05], c: [1, 0.85, 0.3], objs: ['vista100', 'coins'], tint: 0xe8c36a, dur: 4.2 },
  101: { snd: 'storm', rar: 'LEGENDARY', title: 'THUNDERSTRIKE', sub: 'the sky answers', css: '#c8d4ff', cam: 'zoom', mode: 'handheld', orb: { r0: 2.8, r1: 2.0, h0: 0.3, h1: 0.5, rev: 0.35, dir: -1, a0: 0.5 }, trail: 'spark', sky: 3, a: [0.02, 0.02, 0.06], b: [0.1, 0.1, 0.22], c: [0.8, 0.8, 1], rain: 1, objs: ['vista101', 'storm', 'lightning', 'arcs'], tint: 0x6a78a8, dur: 4.2 },
  102: { snd: 'meteor', rar: 'LEGENDARY', title: 'METEOR SHOWER', sub: 'stars fall on the table', css: '#ffb070', cam: 'dutch', dir: -1, mode: 'flyby', orb: { r0: 1.6, r1: 2.6, h0: 1.0, h1: 2.2, rev: 1.0, dir: 1, a0: 2 }, trail: 'flame', sky: 7, a: [0.08, 0.02, 0.04], b: [0.4, 0.12, 0.08], c: [1, 0.4, 0.1], ash: 1, objs: ['vista102', 'meteors'], tint: 0x8a4a3a, dur: 4.4 },
  103: { snd: 'fire', rar: 'MYTHIC', title: 'INFERNO', sub: 'everything burns', css: '#ff8a3f', cam: 'low', dir: -1, mode: 'handheld', orb: { r0: 2.2, r1: 1.4, h0: 0.4, h1: 1.1, rev: 0.7, dir: -1, a0: 1 }, trail: 'flame', sky: 4, a: [0.1, 0.01, 0], b: [0.55, 0.12, 0.02], c: [1, 0.5, 0.1], embers: 1, ash: 0.6, objs: ['vista103', 'fire'], tint: 0xb85a30, dur: 4.4 },
  104: { snd: 'nova', rar: 'MYTHIC', title: 'SUPERNOVA', sub: 'the highest of the high', css: '#ffb347', cam: 'pull', mode: 'pullback', orb: { r0: 3.0, r1: 1.2, h0: 1.8, h1: 1.2, rev: 1.3, dir: 1, a0: 0 }, trail: 'spark', sky: 2, a: [0.15, 0.03, 0.02], b: [0.7, 0.25, 0.1], c: [1, 0.8, 0.4], embers: 1, objs: ['vista104', 'nova'], tint: 0xd07a40, dur: 4.6 },

  6: { mini: 1, snd: 'ice', rar: 'EPIC', title: 'DEEP SEA', sub: 'glowing in the dark', css: '#4dd8ff', cam: 'crane', mode: 'rise', orb: { r0: 2.4, r1: 1.6, h0: 0.3, h1: 1.8, rev: 0.4, dir: 1, a0: 0.8 }, trail: 'ember', sky: 1, a: [0, 0.06, 0.16], b: [0, 0.22, 0.34], c: [0.2, 0.9, 1], rib: [0x2dd8ff, 0xff6ad5, 0x4dfff0], wx: [{ k: 'ember', rate: 46, tint: [0.5, 0.9, 1], bottom: 1, vy: [0.5, 1.2], vx: [-0.1, 0.1], size: [0.1, 0.22], life: 3.4, drag: 0.1 }, { k: 'spark', rate: 18, tint: [0.6, 1, 1], vy: [-0.1, 0.2], vx: [-0.2, 0.2], size: [0.08, 0.16], life: 2.2 }], objs: ['aurora', 'deepsea'], tint: 0x2a7fa0, burst: { k: 'ember', tint: [0.5, 0.9, 1], n: 70 }, dur: 3.4 },
  7: { mini: 1, snd: 'ice', rar: 'EPIC', title: 'CRYSTAL CAVE', sub: 'gems in the dark', css: '#c58bff', cam: 'spiral', dir: 1, orb: { r0: 2.2, r1: 1.4, h0: 1.8, h1: 1.2, rev: 0.8, dir: -1, a0: 0.4 }, trail: 'shard', sky: 2, a: [0.08, 0.02, 0.18], b: [0.3, 0.12, 0.5], c: [0.7, 0.5, 1], wx: [{ k: 'shard', rate: 16, tint: [0.7, 0.6, 1], bottom: 1, vy: [0.2, 0.6], vx: [-0.2, 0.2], size: [0.25, 0.5], life: 3 }, { k: 'spark', rate: 30, tint: [0.7, 1, 0.95], vy: [-0.1, 0.1], vx: [-0.1, 0.1], size: [0.1, 0.22], life: 2.2 }, { k: 'shard', rate: 10, tint: [1, 0.6, 0.9], bottom: 1, vy: [0.3, 0.8], vx: [-0.3, 0.3], size: [0.2, 0.4], life: 3 }], objs: ['cave'], tint: 0x6a4a9a, burst: { k: 'shard', tint: [0.8, 0.6, 1], n: 60 }, dur: 3.4 },
  8: { mini: 1, snd: 'wind', rar: 'EPIC', title: 'SPIRIT FOREST', sub: 'fireflies wake', css: '#9cff6a', cam: 'low', dir: 1, mode: 'handheld', orb: { r0: 2.2, r1: 1.6, h0: 0.5, h1: 1.2, rev: 0.6, dir: 1, a0: 1.5 }, trail: 'spark', sky: 7, a: [0, 0.08, 0.06], b: [0.05, 0.3, 0.2], c: [0.5, 1, 0.5], wx: [{ k: 'spark', rate: 44, tint: [0.85, 1, 0.4], vy: [-0.1, 0.25], vx: [-0.25, 0.25], size: [0.12, 0.25], life: 3.2 }, { k: 'ember', rate: 20, tint: [0.5, 1, 0.6], bottom: 1, vy: [0.1, 0.4], vx: [-0.2, 0.2], size: [0.06, 0.12], life: 4 }], objs: ['forest'], tint: 0x2e7a50, burst: { k: 'spark', tint: [0.8, 1, 0.4], n: 70 }, dur: 3.4 },
  9: { mini: 1, snd: 'wind', rar: 'EPIC', title: 'MOONLIGHT', sub: 'a silver night', css: '#cfe0ff', cam: 'pull', mode: 'pullback', orb: { r0: 2.6, r1: 2.0, h0: 1.2, h1: 1.5, rev: 0.3, dir: -1, a0: 0 }, trail: 'spark', sky: 7, a: [0.02, 0.05, 0.18], b: [0.2, 0.3, 0.6], c: [0.7, 0.8, 1], wx: [{ k: 'dust', rate: 22, tint: [0.9, 0.95, 1], vy: [-0.25, -0.1], vx: [-0.1, 0.1], size: [0.08, 0.16], life: 4 }, { k: 'spark', rate: 16, tint: [0.85, 0.92, 1], vy: [-0.05, 0.1], vx: [-0.1, 0.1], size: [0.1, 0.2], life: 3 }, { k: 'spark', rate: 3, tint: [1, 1, 1], vy: [-3, -2], vx: [3, 4.5], size: [0.2, 0.34], life: 0.6 }], objs: ['moon'], tint: 0x6a80b0, burst: { k: 'spark', tint: [0.9, 0.95, 1], n: 60 }, dur: 3.4 },
  10: { mini: 1, snd: 'gold', rar: 'EPIC', title: 'CLOCKWORK', sub: 'gears turn', css: '#e0a85a', cam: 'dolly', mode: 'dutch', orb: { r0: 2.2, r1: 1.5, h0: 1.3, h1: 1.1, rev: 0.7, dir: 1, a0: 0 }, trail: 'coin', sky: 6, a: [0.15, 0.09, 0.03], b: [0.5, 0.32, 0.12], c: [1, 0.75, 0.4], wx: [{ k: 'coin', rate: 14, tint: [0.75, 0.62, 0.45], vy: [-0.6, -0.3], vx: [-0.2, 0.2], size: [0.25, 0.4], life: 4 }, { k: 'spark', rate: 20, tint: [1, 0.8, 0.45], vy: [-0.1, 0.2], vx: [-0.2, 0.2], size: [0.1, 0.2], life: 2 }, { k: 'ash', rate: 24, tint: [1, 1, 1], bottom: 1, vy: [0.4, 0.9], vx: [-0.2, 0.2], size: [0.16, 0.3], life: 2.4 }], objs: ['clockwork'], tint: 0x8a6030, burst: { k: 'coin', tint: [0.8, 0.65, 0.45], n: 40 }, dur: 3.4 },
  95: { mini: 1, snd: 'meteor', rar: 'EPIC', title: 'DESERT SUNSET', sub: 'wind and sand', css: '#ffae4a', cam: 'orbit', dir: 1, mode: 'flyby', orb: { r0: 2.4, r1: 2.0, h0: 0.8, h1: 1.2, rev: 0.5, dir: 1, a0: 0 }, trail: 'spark', sky: 7, a: [0.2, 0.06, 0.15], b: [0.8, 0.35, 0.15], c: [1, 0.6, 0.2], wx: [{ k: 'dust', rate: 70, tint: [1, 0.75, 0.4], vy: [-0.1, 0.1], vx: [2, 4.5], size: [0.06, 0.14], life: 2.2, drag: 0.05 }, { k: 'ember', rate: 14, tint: [1, 0.6, 0.2], bottom: 1, vy: [0.2, 0.6], vx: [0.5, 1.5], size: [0.06, 0.12], life: 3 }], objs: ['desert'], tint: 0xa86a3a, burst: { k: 'dust', tint: [1, 0.75, 0.4], n: 80 }, dur: 3.4 },
  96: { mini: 1, snd: 'wind', rar: 'EPIC', title: 'SAKURA', sub: 'petals on the wind', css: '#ff9ccb', cam: 'dutch', dir: -1, mode: 'topdown', orb: { r0: 2, r1: 1.4, h0: 3.2, h1: 2.2, rev: 0.6, dir: 1, a0: 0.5 }, trail: 'petal', sky: 2, a: [0.35, 0.12, 0.25], b: [1, 0.55, 0.7], c: [1, 0.7, 0.85], wx: [{ k: 'petal', rate: 50, tint: [1, 0.55, 0.75], vy: [-0.7, -0.35], vx: [0.2, 0.7], size: [0.12, 0.24], life: 4.5, drag: 0.1 }, { k: 'spark', rate: 14, tint: [1, 0.85, 0.9], vy: [-0.1, 0.2], vx: [-0.2, 0.2], size: [0.1, 0.2], life: 2.4 }], objs: ['sakura'], tint: 0xc07090, burst: { k: 'petal', tint: [1, 0.55, 0.75], n: 90 }, dur: 3.4 },
  97: { mini: 1, snd: 'storm', rar: 'EPIC', title: 'SYNTHWAVE', sub: 'neon horizon', css: '#ff4dc8', cam: 'whip', dir: 1, mode: 'whip', orb: { r0: 1.6, r1: 2.2, h0: 1.2, h1: 0.8, rev: 1.2, dir: -1, a0: 1 }, trail: 'spark', sky: 1, a: [0.1, 0.01, 0.2], b: [0.7, 0.1, 0.55], c: [0.2, 0.9, 1], rib: [0xff4dc8, 0x37e6ff, 0xffe45e], wx: [{ k: 'spark', rate: 44, tint: [1, 0.4, 0.85], bottom: 1, vy: [0.4, 1.1], vx: [-0.2, 0.2], size: [0.1, 0.22], life: 3 }, { k: 'spark', rate: 20, tint: [0.3, 0.9, 1], bottom: 1, vy: [0.3, 0.9], vx: [-0.2, 0.2], size: [0.1, 0.2], life: 3 }, { k: 'shard', rate: 8, tint: [0.4, 0.95, 1], bottom: 1, vy: [1.5, 3], vx: [0, 0], size: [0.3, 0.6], life: 1.2 }], objs: ['synth'], tint: 0x8a2a8a, burst: { k: 'spark', tint: [1, 0.4, 0.85], n: 80 }, dur: 3.4 },
  98: { mini: 1, snd: 'gold', rar: 'EPIC', title: 'ROYAL', sub: 'fit for a crown', css: '#e8c35a', cam: 'regal', look: [0, 1.4, 0], dir: 1, mode: 'dollyzoom', orb: { r0: 2.4, r1: 1.4, h0: 1.4, h1: 1.8, rev: 0.7, dir: 1, a0: 0 }, trail: 'coin', sky: 6, a: [0.2, 0.05, 0.4], b: [0.6, 0.3, 0.8], c: [1, 0.85, 0.4], wx: [{ k: 'coin', rate: 22, tint: [1, 0.9, 0.6], vy: [-1.2, -0.7], vx: [-0.2, 0.2], size: [0.25, 0.4], life: 4 }, { k: 'spark', rate: 30, tint: [0.8, 0.6, 1], vy: [-0.1, 0.2], vx: [-0.2, 0.2], size: [0.1, 0.22], life: 2.4 }, { k: 'spark', rate: 24, tint: [1, 0.9, 0.5], vy: [-0.1, 0.2], vx: [-0.2, 0.2], size: [0.1, 0.2], life: 2.4 }], objs: ['royal'], tint: 0x7a4aa0, burst: { k: 'coin', tint: [1, 0.9, 0.6], n: 50 }, dur: 3.4 },
  99: { mini: 1, snd: 'storm', rar: 'EPIC', title: 'MATRIX', sub: 'wake up', css: '#3cff78', cam: 'zoom', mode: 'handheld', orb: { r0: 2.2, r1: 1.6, h0: 1, h1: 1.2, rev: 0.5, dir: -1, a0: 2 }, trail: 'rain', sky: 4, a: [0, 0.06, 0.02], b: [0, 0.3, 0.1], c: [0.2, 1, 0.4], wx: [{ k: 'rain', rate: 170, tint: [0.3, 1, 0.5], vy: [-9, -6], vx: [0, 0], size: [0.4, 0.8], life: 0.9 }, { k: 'spark', rate: 22, tint: [0.3, 1, 0.5], vy: [-0.1, 0.1], vx: [-0.3, 0.3], size: [0.1, 0.22], life: 1.2 }], objs: ['matrix'], tint: 0x1a6a30, burst: { k: 'spark', tint: [0.3, 1, 0.5], n: 70 }, dur: 3.4 },
};

for (const c of Object.values(SHOWS)) for (const k of ['a', 'b']) c[k] = c[k].map((v) => Math.min(1, v * 2 + 0.06)); // brighter: never a black screen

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
        vec3 base = mix(vec3(0.30,0.36,0.44), vec3(0.08,0.12,0.24), smoothstep(-0.05, 0.75, d.y));
        base += vec3(0.25,0.15,0.08) * smoothstep(0.25, 0.0, abs(d.y - 0.02));
        vec2 sgp = vec2(atan(d.x, d.z) * 40.0, d.y * 60.0); vec2 sg = floor(sgp);
        float st = step(0.985, h(sg)) * smoothstep(0.1, 0.5, d.y) * smoothstep(0.32, 0.0, length(fract(sgp) - 0.5)); // round points, not cells
        base += vec3(st) * (0.6 + 0.4 * sin(uTime * 2.0 + h(sg + 3.0) * 30.0));
        float y = smoothstep(-0.2, 0.8, d.y);
        vec3 show = mix(uA, uB, 1.0 - y);
        int m = int(uMode + 0.5);
        // shared majesty layers: domain-warped nebula, fine twinkling stars, a soft galactic band and horizon glow
        vec2 q = d.xz / (abs(d.y) + 0.35) * 1.4;
        vec2 wv = vec2(fbm(q * 0.8 + uTime * 0.015), fbm(q * 0.8 + vec2(5.2, 1.3) - uTime * 0.012));
        float neb = fbm(q * 1.3 + wv * 2.2);
        float hi = smoothstep(-0.05, 0.45, d.y);
        show += mix(uC, uB, wv.x) * pow(neb, 2.2) * 0.75 * hi;
        show += uC * 0.22 * smoothstep(0.25, 0.0, abs(dot(d, normalize(vec3(0.6, 0.55, -0.6))) )) * (0.5 + neb) * hi;
        vec2 sg2 = floor(q * 55.0); float r2 = h(sg2);
        float tw = 0.55 + 0.45 * sin(uTime * (2.0 + r2 * 3.0) + r2 * 60.0);
        show += vec3(0.9, 0.95, 1.0) * step(0.985, r2) * tw * hi * (m == 5 ? 0.2 : 1.0) * smoothstep(0.6, 0.0, length(fract(q * 55.0) - 0.5) * 2.0);
        show += uB * 0.55 * exp(-abs(d.y - 0.02) * 12.0);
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
        } else if (m == 8) { // void: everything spirals into a dark eye overhead
          float r = length(d.xz) + 0.0001; float an = atan(d.z, d.x);
          float sw = fbm(vec2(an * 2.0 + r * 9.0 - uTime * 0.9, r * 6.0));
          float eye = smoothstep(0.18, 0.42, r);
          show = mix(show, uC * (0.4 + 1.4 * sw * sw), smoothstep(0.0, 0.9, d.y) * 0.85) * mix(0.0, 1.0, eye * 0.85 + 0.15 * (1.0 - smoothstep(-0.1, 0.2, d.y)));
        } else if (m == 9) { // phantom: pale drifting fog veils
          float f1 = fbm(vec2(d.x * 3.0 + uTime * 0.08, d.y * 6.0 - uTime * 0.15));
          float f2 = fbm(vec2(d.z * 3.0 - uTime * 0.06, d.y * 5.0 + 3.0));
          show += uC * pow(f1 * f2 * 2.2, 2.0) * 0.8;
        } else if (m == 10) { // blood: crimson clouds lit from a low moon
          float c = fbm(d.xz * 2.5 / (d.y + 1.2) + vec2(uTime * 0.04, 0.0));
          show = mix(show, vec3(0.08, 0.0, 0.02), c * 0.75);
          show += uC * pow(max(0.0, dot(d, normalize(vec3(0.0, 0.32, -1.0)))), 18.0) * 1.2;
        } else if (m == 11) { // toxic: sickly green vapour rising
          float f = fbm(vec2(d.x * 5.0 + sin(uTime * 0.3), d.y * 3.0 - uTime * 0.6));
          show += uC * f * f * smoothstep(0.8, -0.2, d.y) * 1.4;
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
    case 'spiral': { const a = dir * e * 5.2, r = 3.6 - 2.2 * e; p.set(Math.sin(a) * r, 3.2 - 2.4 * e, Math.cos(a) * r + 0.4); fov = 8 * e; break; }
    case 'topdown': p.set(0.01 * dir, 5.6 - 2.6 * e, 0.6 + 0.6 * e); look.set(0, 0, 0); roll = dir * e * 0.9; break;
    case 'dutch': { const a = dir * (0.3 + e * 0.8); p.set(Math.sin(a) * 3.2, 0.9 + 0.5 * e, Math.cos(a) * 3.2); roll = dir * 0.38; fov = -6 * e; break; }
    case 'regal': p.set(dir * 0.8 * (1 - e), 1.5 + 0.5 * e, 4.8 - 1.5 * e); break; // stays outside a prop hovering over the table
    case 'zoom': p.set(0, 1.35, 4.7); fov = -26 * e; roll = 0.28 * Math.sin(2 * Math.PI * e); break;
    default: p.set(0, 1.35 + 0.9 * e, 4.7 + 3.2 * e); fov = 18 * e; // pull
  }
  return { p, look, fov, roll };
}

const CAPS = { dust: 260, petal: 220, snow: 700, ember: 400, spark: 400, flame: 120, rain: 360, ash: 200, shard: 160, coin: 160, wisp: 220, bubble: 260, bat: 120, rune: 200 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Several cinematic cards played together (a combo): one show that mixes them all.
// The strongest card (a full cinematic beats a mini one; ties go to the later card) leads the sky, camera and backdrop;
// every card adds its props, weather, burst and sound.
export function mergeShows(ns) {
  const list = ns.filter((n) => SHOWS[n]);
  if (!list.length) return null;
  const lead = list.reduce((a, b) => (SHOWS[a].mini && !SHOWS[b].mini ? b : !SHOWS[a].mini && SHOWS[b].mini ? a : b));
  const P = SHOWS[lead], rest = list.filter((n) => n !== lead).map((n) => SHOWS[n]);
  if (ns.length < 2) return P;
  const objs = [...new Set([...P.objs, ...rest.flatMap((c) => c.objs.filter((o) => !o.startsWith('vista')))])]; // one backdrop only
  const wx = [...(P.wx || []), ...rest.flatMap((c) => c.wx || [])].map((w) => ({ ...w, rate: w.rate * (list.length > 1 ? 0.75 : 1) }));
  const any = (k) => P[k] || rest.find((c) => c[k])?.[k];
  return {
    ...P, objs, wx, snow: any('snow'), rain: any('rain'), embers: any('embers'), ash: any('ash'),
    mini: list.every((n) => SHOWS[n].mini) ? 1 : 0,
    dur: Math.max(...list.map((n) => SHOWS[n].dur)) + 0.5 * (list.length - 1),
    rar: `COMBO ×${ns.length}`,
    sub: rest.length ? `+ ${rest.map((c) => c.title).join(' + ')}` : P.sub,
    parts: list.map((n) => SHOWS[n]),
    cards: ns,
  };
}
// ---------- every play rolls its own version of a card's cinematic ----------
const LAND_CAMS = ['dolly', 'orbit', 'crane', 'low', 'whip', 'spiral', 'topdown', 'dutch', 'zoom', 'pull'];
const HOVER_MODES = ['orbit', 'rise', 'flyby', 'pullback', 'topdown', 'whip', 'dollyzoom', 'handheld', 'dutch'];
const TALL = new Set(['royal', 'blackhole', 'nova', 'clockwork', 'phantom']); // big props over the middle: keep the camera outside
const TWISTS = ['slowmo', 'double', 'blackout', 'spin', 'punch', 'quake', 'tilt'];
const BANNERS = ['slam', 'wave', 'spread', 'glitch'];
const seen = {}; // per card: how often played, last camera choices
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

// boost: a winning card, a long chain or a combo: more twists, better odds of a CRITICAL
export function vary(cfg, key, boost = false) {
  const m = (seen[key] ||= { n: 0, cam: null, mode: null, banner: null }); m.n++;
  const tall = !!cfg.look || cfg.objs.some((o) => TALL.has(o));
  const fresh = (own, pool, last) => {
    const opts = pool.filter((x) => x !== last);
    return own !== last && Math.random() < 0.3 ? own : pickOne(opts); // the card's signature shot now and then, never twice in a row
  };
  const cam = cfg.look ? cfg.cam : fresh(cfg.cam, tall ? LAND_CAMS.filter((c) => c !== 'topdown' && c !== 'spiral') : LAND_CAMS, m.cam);
  const mode = fresh(cfg.mode, tall ? HOVER_MODES.filter((x) => x !== 'topdown') : HOVER_MODES, m.mode);
  const sign = Math.random() < 0.5 ? -1 : 1;
  const o = cfg.orb, grow = tall ? rnd(1, 1.2) : rnd(0.9, 1.15);
  const orb = { ...o, dir: sign, a0: rnd(0, Math.PI * 2), rev: o.rev * rnd(0.7, 1.35), r0: o.r0 * grow, r1: o.r1 * grow, h0: o.h0 * rnd(0.85, 1.2), h1: o.h1 * rnd(0.85, 1.2) };
  const twists = new Set();
  const nT = 1 + (boost ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0);
  while (twists.size < nT) twists.add(pickOne(TWISTS));
  const crit = Math.random() < (boost ? 0.3 : 0.1);
  if (crit) { twists.add('slowmo'); twists.add('punch'); }
  const banner = pickOne(BANNERS.filter((b) => b !== m.banner));
  const hue = rnd(-0.05, 0.05); // a slightly different shade each time, same theme
  const shade = (c) => { const k = new THREE.Color(...c); const h = {}; k.getHSL(h); k.setHSL((h.h + hue + 1) % 1, h.s, h.l); return [k.r, k.g, k.b]; };
  m.cam = cam; m.mode = mode; m.banner = banner;
  return {
    ...cfg, cam, mode, orb, dir: sign * (cfg.dir || 1), twists, crit, banner,
    a: shade(cfg.a), b: shade(cfg.b), c: shade(cfg.c),
    burstMul: crit ? 2 : rnd(0.8, 1.3),
    hoverMul: (m.n >= 3 ? 0.75 : 1) * rnd(0.9, 1.1), // repeats get to the point faster
    dur: cfg.dur * (crit ? 1.15 : rnd(0.92, 1.08)),
    varied: true,
  };
}

const showKey = (n) => (Array.isArray(n) ? n.join(',') : String(n));
const showCfg = (n) => (Array.isArray(n) ? mergeShows(n) : SHOWS[n]);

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
  get active() { return !!this.cur || !!this.follow || !!this.vic; }

  F(kind) {
    return (this.fields[kind] ||= new PixelField(this.ctx.scene, kind, CAPS[kind], { additive: kind === 'flame' || kind === 'spark' || kind === 'ember' || kind === 'wisp' || kind === 'rune' }));
  }
  // spawn `rate` particles per second, accumulating the fraction between frames
  rate(key, perSec, dt, fn) {
    this.acc[key] = (this.acc[key] || 0) + perSec * dt;
    while (this.acc[key] >= 1) { this.acc[key]--; fn(); }
  }

  // ---------- hover phase: the card floats up, the camera circles it, then it slams into the middle ----------
  // n: a card number, or the cards of a combo (then `mesh` is the last card and `extras` the ones before it)
  beginHover(n, mesh, centerPos, centerQ, extras = [], onExtraLand = null, { boost = false } = {}) {
    const base = showCfg(n); const c = this.ctx;
    if (!base) return;
    const cfg = vary(base, showKey(n), boost);
    this.stop();
    for (const f of Object.values(this.fields)) f.clear();
    const t0 = c.clock.elapsedTime;
    (cfg.parts || [cfg]).forEach((p, i) => setTimeout(() => sfx.rise(p.snd), i * 140));
    this.follow = { n: showKey(n), ns: Array.isArray(n) ? n : [n], cfg, mesh, extras, onExtraLand, t0, hoverT: (cfg.mini ? 1.6 : 2.6) * cfg.hoverMul, dur: (cfg.mini ? 1.9 : 2.9) * cfg.hoverMul, released: false, centerPos, centerQ, cam: c.camera.position.clone(), look: V(0, -0.05, 0.3), nextRing: 0.9 };
    this.followHidden = []; // the hand stays visible (it has its own camera)
    for (const m of [mesh, ...extras]) m.userData.hq = null;
    const u = c.sky.mat.uniforms;
    u.uMode.value = cfg.sky; u.uA.value.copy(col(cfg.a)); u.uB.value.copy(col(cfg.b)); u.uC.value.copy(col(cfg.c));
  }
  releaseHover() {
    const f = this.follow; if (!f || f.released) return;
    f.released = true;
    // the combo cards slam down together: the earlier ones just under the last
    f.extras.forEach((m, i) => {
      m.userData.hold = false; m.scale.setScalar(1);
      const p = f.centerPos.clone(); p.y -= (f.extras.length - i) * 0.009; p.x += rnd(-0.12, 0.12); p.z += rnd(-0.1, 0.1);
      this.ctx.moveCard(m, p, this.ctx.upQ(rnd(-0.5, 0.5)), { dur: 0.26, arc: 0 });
      f.onExtraLand?.(m);
    });
    f.mesh.userData.hold = false; f.mesh.scale.setScalar(1);
    for (const m of [f.mesh, ...f.extras]) m.userData.hq = null;
    this.ctx.moveCard(f.mesh, f.centerPos, f.centerQ, { dur: 0.3, arc: 0, delay: f.extras.length ? 0.06 : 0 });
  }
  updateFollow(t, dt) {
    const f = this.follow, c = this.ctx, cfg = f.cfg, o = cfg.orb;
    const el = t - f.t0, k = Math.min(1, el / f.hoverT);
    if (el >= f.hoverT) this.releaseHover();
    // twist: the lights go out just before the hit
    if (cfg.twists?.has('blackout') && !f.released) {
      const b = sm(f.hoverT - 0.75, f.hoverT - 0.05, el);
      if (b > 0) {
        if (!this.blackout) { this.blackout = document.createElement('div'); this.blackout.className = 'blackout'; c.overlay.append(this.blackout); }
        this.blackout.style.opacity = String(b * 0.88);
      }
    }
    const all = [...f.extras, f.mesh], N = all.length;
    const pos = N > 1 ? V(0, 1.5, 0) : f.mesh.position; // the camera aims at the middle of the group
    const e = easeIO(k);
    const right = V(1, 0, 0).applyQuaternion(c.camera.quaternion).setY(0).normalize();
    all.forEach((mesh, i) => {
      const o = i - (N - 1) / 2; // side by side, the last card of the combo on the right (ascending order)
      // hovering cards: bob, grow, and turn to face the camera
      if (!f.released && !mesh.userData.anim) {
        mesh.position.set(0, 1.5 + Math.sin(el * 3 + i * 0.9) * 0.06 + Math.abs(o) * -0.05, 0).addScaledVector(right, o * 0.62);
        mesh.scale.setScalar((N > 1 ? 1.05 : 1.25) + 0.06 * Math.sin(el * 5 + i));
      }
      if (!f.released) {
        // turn toward the camera gradually (never a sudden snap); the outer cards fan out a little
        const face = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(c.camera.position, mesh.position, V(0, 1, 0)));
        face.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.sin(el * 2 + i) * 0.12 - o * 0.12));
        if (!mesh.userData.anim) {
          const u = mesh.userData;
          u.hq = (u.hq || mesh.quaternion.clone()).slerp(face, 1 - Math.exp(-dt * 4));
          mesh.quaternion.copy(u.hq);
          // twist: the card spins twice before it drops
          if (cfg.twists?.has('spin')) mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), easeIO(sm(f.hoverT * 0.4, f.hoverT * 0.95, el)) * Math.PI * 4));
        }
        if (mesh.userData.anim) mesh.scale.setScalar(1 + (N > 1 ? 0.05 : 0.25) * Math.min(1, el / 0.8));
      }
    });
    // camera circles the card
    const push = f.released ? 0.55 : 1;
    const a = o.a0 + o.dir * o.rev * Math.PI * 2 * e;
    const r = (o.r0 + (o.r1 - o.r0) * e) * push * (1 + 0.3 * (N - 1)); // back off to fit the whole group
    const h = o.h0 + (o.h1 - o.h0) * e;
    let tp = V(pos.x + Math.cos(a) * r, Math.max(0.2, h), pos.z + Math.sin(a) * r);
    const md = cfg.mode;
    if (md === 'rise') tp = V(Math.sin(a) * 0.8, 0.2 + 3.2 * e, 2.6 - 0.8 * e);        // straight up the front, looking at the card
    else if (md === 'flyby') tp = V(-3.5 + 7 * e, 0.6 + 1.2 * Math.sin(Math.PI * e), 1.6);   // sweeps past from left to right
    else if (md === 'pullback') tp = V(pos.x, 1.5, 0.9 + 3.2 * e);                      // starts right at the card, pulls away
    else if (md === 'topdown') tp = V(Math.cos(a) * r * 0.35, 3.8, Math.sin(a) * r * 0.35 + 0.3);
    else if (md === 'whip') tp.y = Math.max(0.2, h + Math.sin(el * 7) * 0.25);
    let shake = md === 'handheld' ? 0.05 : md === 'whip' ? 0.025 : 0;
    f.cam.lerp(tp, 1 - Math.exp(-dt * 8)); f.look.lerp(f.released && N > 1 ? f.mesh.position : pos, 1 - Math.exp(-dt * 12));
    const w = sm(0, 0.15, k);
    c.camera.position.lerpVectors(c.handFrame.position, f.cam, w);
    c.camera.lookAt(V(0, -0.05, 0.3).lerp(f.look, w));
    if (o.roll) c.camera.rotateZ(o.roll * Math.sin(el * 2) * w);
    if (md === 'dutch') c.camera.rotateZ(0.35 * w);
    if (shake) { c.camera.position.x += rnd(-shake, shake) * w; c.camera.position.y += rnd(-shake, shake) * w; }
    c.camera.fov = c.baseFov - (8 * Math.sin(Math.PI * k) + (f.released ? 8 : 0)) * w;
    if (md === 'dollyzoom') c.camera.fov = c.baseFov + (-20 + 38 * e) * w;
    c.camera.updateProjectionMatrix();
    this.followPos.copy(c.camera.position); this.followLook.copy(f.look);
    // aura around the card
    // each card's aura uses its own sprite, tinted like that card's weather or burst
    const trails = (cfg.parts || [cfg]).map((p) => ({ k: p.trail, tint: (p.wx || []).find((w) => w.k === p.trail)?.tint || (p.burst?.k === p.trail ? p.burst.tint : p.trail === 'spark' ? new THREE.Color(p.css).toArray() : undefined) }));
    this.rate('trail', 90 * Math.min(2, N), dt, () => {
      const i = Math.floor(Math.random() * N), cp = all[i].position, tr0 = trails[Math.min(i, trails.length - 1)], P = this.F(tr0.k || cfg.trail);
      const pos = cp, aa = rnd(0, 6.28), rr = rnd(0.15, 0.5);
      const tr = P.kind;
      P.spawn({ pos: [pos.x + Math.cos(aa) * rr, pos.y + rnd(-0.3, 0.3), pos.z + Math.sin(aa) * rr], vel: [Math.cos(aa + 1.6) * 0.8, rnd(-0.1, 0.5), Math.sin(aa + 1.6) * 0.8], life: rnd(0.5, 0.9), size: tr === 'flame' ? rnd(0.3, 0.5) : rnd(0.1, 0.2), gravity: tr === 'coin' ? -2 : tr === 'flame' ? 0.6 : -0.2, rotv: rnd(-2, 2), fps: 8, tint: tr0.tint });
    });
    if (el > f.nextRing && !f.released) { f.nextRing = el + 0.55; c.fx.ring(V(0, 0, 0), new THREE.Color(cfg.css), { size: 1.2 + el, dur: 0.9 }); }
  }

  play(n) {
    const cfg = this.follow && this.follow.n === showKey(n) ? this.follow.cfg : (showCfg(n) && vary(showCfg(n), showKey(n)));
    if (!cfg) return false;
    this.blackout?.remove(); this.blackout = null;
    const fol = this.follow && this.follow.n === showKey(n) ? { pos: this.followPos.clone(), look: this.followLook.clone() } : null;
    const hidden = this.followHidden || [];
    this.follow = null; this.followHidden = null;
    this.stop();
    const c = this.ctx;
    const t0 = c.clock.elapsedTime;
    const sky = c.sky.mat.uniforms;
    sky.uMode.value = cfg.sky; sky.uA.value.copy(col(cfg.a)); sky.uB.value.copy(col(cfg.b)); sky.uC.value.copy(col(cfg.c));
    this.cur = { n: showKey(n), cfg, t0, objs: [], nextBolt: 0.4, nextMeteor: 0.3, hidden, start: fol, punch: cfg.twists.has('punch') ? 1 : 0, doubled: false };
    for (const kind of cfg.objs) this.build(kind);
    this.banner(Array.isArray(n) ? null : n, cfg);
    const sp = this.F('spark');
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), s = rnd(1, 3.2); sp.spawn({ pos: [0, 0.15, 0], vel: [Math.cos(a) * s, rnd(0.5, 2.4), Math.sin(a) * s], life: rnd(0.7, 1.4), size: rnd(0.12, 0.26), gravity: -2.2, drag: 0.8, tint: [1, 1, 1] }); }
    c.particles.emit(V(0, 0.1, 0), 140, { color: new THREE.Color(cfg.css), speed: 3, life: 1.5, spread: 2, up: 0.5 });
    c.fx.ring(V(), new THREE.Color(cfg.css), { size: 4, dur: 1.0 }); c.fx.ring(V(), 0xffffff, { size: 6.5, dur: 1.4, delay: 0.1 });
    c.fx.pillar(V(), new THREE.Color(cfg.css), { dur: 1.0, height: 6 }); c.fx.light(V(), new THREE.Color(cfg.css));
    sky.uFlash.value = 1.6; c.shakeAmp = Math.max(c.shakeAmp, cfg.mini ? 0.1 : 0.22);
    // --- maximum impact: hit-stop + slow-motion, sound, haptics, screen punch, speed lines, shockwaves, floor cracks ---
    (cfg.parts || [cfg]).forEach((p, i) => setTimeout(() => sfx.hit(p.snd), i * 110));
    if (!cfg.mini || cfg.twists.has('slowmo')) { c.slowmo = performance.now(); this.impactOverlay(cfg); }
    if (cfg.crit) this.critical(cfg);
    if (cfg.twists.has('quake')) c.shakeAmp = Math.max(c.shakeAmp, 0.3);
    try { navigator.vibrate?.(cfg.mini ? [40] : [60, 30, 120]); } catch { /* optional */ }
    for (let i = 0; i < 4; i++) c.fx.ring(V(), i % 2 ? 0xffffff : new THREE.Color(cfg.css), { size: 5 + i * 2.5, dur: 1.1 + i * 0.3, delay: i * 0.12 });
    c.particles.emit(V(0, 0.1, 0), 260, { color: new THREE.Color(cfg.css), speed: 4.2, life: 1.8, spread: 2.4, up: 0.8 });
    c.particles.emit(V(0, 0.1, 0), 120, { color: 0xffffff, speed: 5, life: 1.2, spread: 2.8, up: 0.5 });
    const ck = crackDecal(cfg.css); c.scene.add(ck); this.cur.objs.push({ kind: 'crack', g: ck, parts: [ck] });
    for (const p of cfg.parts || [cfg]) this.themeBurst(p, cfg.burstMul);
    return true;
  }

  // CRITICAL: a rare, bigger version of the hit
  critical(cfg) {
    const c = this.ctx, col = new THREE.Color(cfg.css);
    const el = document.createElement('div'); el.className = 'crit-stamp'; el.textContent = 'CRITICAL!';
    c.overlay.append(el); setTimeout(() => el.remove(), 2200);
    for (let i = 0; i < 4; i++) c.fx.ring(V(), i % 2 ? 0xffd96a : col, { size: 8 + i * 3, dur: 1.4 + i * 0.25, delay: 0.1 + i * 0.1 });
    c.fx.pillar(V(), 0xffd96a, { dur: 1.4, height: 9 });
    c.shakeAmp = Math.max(c.shakeAmp, 0.32); c.sky.mat.uniforms.uFlash.value = 2.4;
    setTimeout(() => sfx.play('boom'), 120);
  }

  // second shockwave in the middle of the show
  doubleHit(cfg) {
    const c = this.ctx, col = new THREE.Color(cfg.css);
    c.sky.mat.uniforms.uFlash.value = 1.3; c.shakeAmp = Math.max(c.shakeAmp, 0.18);
    for (let i = 0; i < 3; i++) c.fx.ring(V(), i % 2 ? 0xffffff : col, { size: 5 + i * 2.5, dur: 1 + i * 0.2, delay: i * 0.08 });
    c.particles.emit(V(0, 0.1, 0), 180, { color: col, speed: 4, life: 1.4, spread: 2.4, up: 0.8 });
    this.impactOverlay(cfg);
    sfx.hit(cfg.snd);
  }

  impactOverlay(cfg) {
    const o = this.ctx.overlay;
    const lines = document.createElement('div'); lines.className = 'impact-lines'; lines.style.setProperty('--c', cfg.css);
    const vig = document.createElement('div'); vig.className = 'impact-vig'; vig.style.setProperty('--c', cfg.css);
    o.append(lines, vig);
    setTimeout(() => { lines.remove(); vig.remove(); }, 1400);
    const cv = this.ctx.canvas; cv.classList.remove('punch'); void cv.offsetWidth; cv.classList.add('punch');
    setTimeout(() => cv.classList.remove('punch'), 600);
  }

  // card-specific explosion at the moment of impact
  themeBurst(cfg, mul = 1) {
    const c = this.ctx, o = (k) => this.cur.objs.find((x) => x.kind === k);
    const sp = this.F('spark'), F = this.F('flame'), S = this.F('shard'), sn = this.F('snow');
    const radial = (n, fn) => { for (let i = 0; i < Math.round(n * mul); i++) fn(rnd(0, 6.28), rnd(1.2, 5)); };
    if (cfg.burst) { const B = this.F(cfg.burst.k); radial(cfg.burst.n, (a, sp2) => B.spawn({ pos: [0, 0.3, 0], vel: [Math.cos(a) * sp2 * 1.3, rnd(1, 4.5), Math.sin(a) * sp2 * 1.3], life: rnd(0.9, 1.8), size: rnd(0.14, 0.34), gravity: -2.2, drag: 0.3, tint: cfg.burst.tint, rotv: rnd(-4, 4) })); return; }
    switch (cfg.snd) {
      case 'ice': radial(70, (a, s) => S.spawn({ pos: [0, 0.2, 0], vel: [Math.cos(a) * s, rnd(2, 5), Math.sin(a) * s], life: rnd(0.9, 1.6), size: rnd(0.3, 0.7), gravity: -5, rotv: rnd(-6, 6), bounce: 0.3 })); break;
      case 'wind': radial(160, (a, s) => sn.spawn({ pos: [0, 0.3, 0], vel: [Math.cos(a) * s * 2, rnd(0.5, 3), Math.sin(a) * s * 2], life: rnd(1.5, 3), size: rnd(0.14, 0.3), drag: 0.6 })); break;
      case 'gold': o('coins')?.coins.burst(70); radial(60, (a, s) => sp.spawn({ pos: [0, 0.3, 0], vel: [Math.cos(a) * s, rnd(1, 4), Math.sin(a) * s], life: rnd(0.6, 1.2), size: rnd(0.15, 0.3), gravity: -3, tint: [1, 0.9, 0.5] })); break;
      case 'storm': for (let i = 0; i < 4; i++) this.bolt(); break;
      case 'meteor': { const m = o('meteors'); if (m) for (let i = 0; i < 6; i++) this.meteor(m); break; }
      case 'fire': radial(46, (a, s) => F.spawn({ pos: [Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4], vel: [Math.cos(a) * s * 0.7, rnd(1.5, 4), Math.sin(a) * s * 0.7], life: rnd(0.7, 1.2), size: rnd(1, 1.9), fps: 6 })); break;
      default: radial(80, (a, s) => sp.spawn({ pos: [0, 0.8, 0], vel: [Math.cos(a) * s * 1.4, rnd(0, 3), Math.sin(a) * s * 1.4], life: rnd(0.8, 1.6), size: rnd(0.15, 0.35), gravity: -1, drag: 0.4 }));
    }
  }

  // ---------- game-winning card: victory (or defeat) cinematic ----------
  victory(w) {
    const c = this.ctx;
    this.stop();
    const human = w === 0, name = (c.avatars[w]?.name || 'Player');
    const css = human ? '#ffd96a' : '#9fb8ff';
    this.vic = { t0: c.clock.elapsedTime, dur: 6.5, w, human, css, cam: c.camera.position.clone(), look: V(0, -0.05, 0.3), nextFw: 0.3 };
    const u = c.sky.mat.uniforms;
    u.uMode.value = human ? 6 : 7;
    u.uA.value.copy(col(human ? [0.5, 0.35, 0.05] : [0.1, 0.15, 0.4])); u.uB.value.copy(col(human ? [1, 0.8, 0.3] : [0.35, 0.5, 0.9])); u.uC.value.copy(col(human ? [1, 0.9, 0.5] : [0.6, 0.7, 1]));
    this.banner(null, { css, title: human ? 'VICTORY' : `${name.toUpperCase()} WINS`, sub: human ? 'you emptied your hand first' : 'so close. next game!', rar: 'GAME OVER', hold: 5200 });
    sfx.play(human ? 'win' : 'lose'); if (human) setTimeout(() => sfx.play('boom'), 50);
    c.slowmo = performance.now(); u.uFlash.value = 1.4; c.shakeAmp = Math.max(c.shakeAmp, human ? 0.2 : 0.08);
    this.impactOverlay({ css });
    try { if (human) navigator.vibrate?.([80, 40, 80, 40, 200]); } catch { /* optional */ }
    c.confettiUntil = c.clock.elapsedTime + 7;
    const at = human ? V() : (c.persons[w]?.position.clone() || V());
    for (let i = 0; i < 3; i++) c.fx.ring(at, i % 2 ? 0xffffff : new THREE.Color(css), { size: 3 + i * 2, dur: 1.2, delay: i * 0.15 });
    c.fx.pillar(at, new THREE.Color(css), { dur: 2.2, height: 7 }); c.fx.light(at, new THREE.Color(css));
  }
  updateVictory(t, dt) {
    const v = this.vic, c = this.ctx, u = c.sky.mat.uniforms;
    const el = t - v.t0, k = el / v.dur;
    if (k >= 1) { this.stop(); return; }
    const mix = sm(0, 0.12, k) * (1 - sm(0.88, 1, k));
    u.uMix.value = mix * 0.85; u.uFlash.value = Math.max(0, u.uFlash.value - dt * 2.5);
    const e = easeIO(Math.min(1, k / 0.9)), win = sm(0, 0.12, k), wout = sm(0.88, 1, k);
    let tp, look;
    if (v.human) { const a = e * 1.1; tp = V(Math.sin(a) * 4.2, 1.5 + 2.2 * e, Math.cos(a) * 4.4); look = V(0, 0.6, 0); }
    else {
      const P = c.persons[v.w]?.position || V(0, 0, -3), d = V(-P.x, 0, -P.z).normalize();
      tp = V(P.x + d.x * (2.8 - 1.2 * e) + Math.sin(el * 0.9) * 0.4, 1.5 + 0.25 * e, P.z + d.z * (2.8 - 1.2 * e)); look = V(P.x, 1.15, P.z);
    }
    const pos = V().lerpVectors(c.handFrame.position, tp, win).lerp(c.handFrame.position, wout);
    const lk = V(0, -0.05, 0.3).lerp(look, win).lerp(V(0, -0.05, 0.3), wout);
    c.camera.position.copy(pos); c.camera.lookAt(lk);
    if (c.shakeAmp > 0.0015) { const a = c.shakeAmp; c.camera.position.x += rnd(-a, a); c.camera.position.y += rnd(-a, a); c.shakeAmp *= Math.pow(0.04, dt); }
    c.camera.fov = c.baseFov - 6 * win * (1 - wout); c.camera.updateProjectionMatrix();
    // fireworks
    if (el > v.nextFw && k < 0.85) {
      v.nextFw = el + (v.human ? rnd(0.22, 0.4) : rnd(0.5, 0.8));
      const p = V(rnd(-4, 4), rnd(2.5, 5), rnd(-4.5, -0.5)), col2 = new THREE.Color().setHSL(Math.random(), 1, 0.6);
      c.particles.emit(p, 110, { color: col2, speed: 3.6, life: 1.6, spread: 1.6, up: 0.1, gravity: -2.2 });
      const sp = this.F('spark');
      for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), b = rnd(-1, 1), s = rnd(1.5, 3.5); sp.spawn({ pos: [p.x, p.y, p.z], vel: [Math.cos(a) * s, b * s, Math.sin(a) * s], life: rnd(0.8, 1.5), size: rnd(0.14, 0.28), gravity: -1.8, drag: 0.5, tint: [col2.r, col2.g, col2.b] }); }
      sfx.play(Math.random() < 0.5 ? 'sparkle' : 'deal');
      c.fx.light(p, col2, { dur: 0.3, intensity: 25 });
    }
  }

  banner(n, cfg) {
    const o = this.ctx.overlay;
    const flash = document.createElement('div');
    flash.className = 'screen-flash'; flash.style.background = cfg.css;
    const b = document.createElement('div');
    b.className = `special v-${cfg.banner || 'slam'}`; b.style.setProperty('--c', cfg.css);
    const letters = [...cfg.title].map((ch, i) => `<span class="l" style="--i:${i};animation-delay:${i * 45}ms">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    b.innerHTML = `<div class="rar">${cfg.rar}${n ? ` · CARD ${n}` : ''}</div><div>${letters}</div><small>${cfg.sub}</small>`;
    o.append(flash, b);
    setTimeout(() => { flash.remove(); b.remove(); }, cfg.hold || 2800);
  }

  build(kind) {
    const c = this.ctx, g = new THREE.Group();
    c.scene.add(g);
    const o = { kind, g, parts: [] };
    if (THEME_PROPS[kind]) { o.api = THEME_PROPS[kind](c); g.add(o.api.group); }
    else if (kind === 'ice') {
      for (let i = 0; i < 15; i++) {
        const m = iceCluster(rnd(0.7, 1.5)); const a = (i / 15) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(2.2, 3.15);
        m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.y = rnd(0, 6);
        m.userData.delay = rnd(0, 0.25); m.scale.setScalar(0.001); g.add(m); o.parts.push(m);
      }
    } else if (kind === 'pillars') {
      for (let i = 0; i < 9; i++) {
        const m = iceCluster(rnd(1.9, 2.8)); const a = (i / 9) * Math.PI * 2 + rnd(-0.15, 0.15), r = rnd(2.7, 3.3);
        m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.y = rnd(0, 6);
        m.userData.delay = rnd(0, 0.15); m.scale.setScalar(0.001); g.add(m); o.parts.push(m);
      }
    } else if (kind === 'arcs') {
      for (let i = 0; i < 9; i++) {
        const l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xcfdcff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        l.frustumCulled = false; g.add(l); o.parts.push(l);
      }
      o.next = 0;
    } else if (kind === 'glaze') {
      o.glaze = frostGlaze(); g.add(o.glaze);
    } else if (kind === 'aurora') {
      for (let i = 0; i < 3; i++) {
        const rb = this.cur.cfg.rib; const m = auroraRibbon(rb ? rb[i % rb.length] : i ? 0x33ffaa : 0x44ccff, rb ? rb[(i + 1) % rb.length] : i === 1 ? 0xaa66ff : 0x66ffdd, 34, 6 + i);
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
    this.blackout?.remove(); this.blackout = null;
    if (this.vic) { this.vic = null; const u = c.sky.mat.uniforms; u.uMix.value = 0; u.uFlash.value = 0; c.camera.position.copy(c.handFrame.position); c.camera.quaternion.copy(c.handFrame.quaternion); c.camera.fov = c.baseFov; c.camera.updateProjectionMatrix(); }
    if (this.follow) {
      const f = this.follow;
      for (const m of this.followHidden || []) m.visible = true;
      if (f.mesh.userData.hold) {
        for (const m of f.extras) { m.userData.hold = false; m.scale.setScalar(1); c.moveCard(m, f.centerPos.clone().setY(f.centerPos.y - 0.009), c.upQ(rnd(-0.5, 0.5)), { dur: 0.2, arc: 0 }); f.onExtraLand?.(m); }
        f.mesh.userData.hold = false; f.mesh.scale.setScalar(1); c.moveCard(f.mesh, f.centerPos, f.centerQ, { dur: 0.2, arc: 0 });
      }
      this.follow = null; this.followHidden = null;
    }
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
      if (t - this.follow.t0 > this.follow.dur + 1.2) { this.releaseHover(); this.stop(); } // landing never came (reset): bail out
      else { u.uMix.value = sm(0, 0.8, (t - this.follow.t0) / this.follow.dur) * 0.55; this.updateFollow(t, dt); return true; }
    }
    if (this.vic) { this.updateVictory(t, dt); return true; }
    if (!this.cur) { u.uFlash.value *= 0.9; return false; }
    const { cfg, t0, start } = this.cur;
    const el = t - t0, k = el / cfg.dur;
    if (k >= 1) { this.stop(); return false; }
    const mix = Math.max(sm(0, 0.1, k), start ? 0.55 : 0) * (1 - sm(0.86, 1, k));
    u.uMix.value = mix;
    u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
    c.tableMat.color.lerpColors(c.tableBase, new THREE.Color(cfg.tint), mix * 0.55);

    // camera: start (follow end pose or the hand frame) -> show pose -> hand frame
    const win = sm(0, start ? 0.18 : 0.12, k), wout = sm(0.8, 1, k);
    const e = easeIO(Math.min(1, k / 0.82));
    const ps = pose(cfg.cam, e, cfg.dir || 1);
    if (cfg.look) ps.look.set(...cfg.look);
    const p0 = start ? start.pos : c.handFrame.position, l0 = start ? start.look : V(0, -0.05, 0.3);
    const pos = V().lerpVectors(p0, ps.p, win).lerp(c.handFrame.position, wout);
    const look = l0.clone().lerp(ps.look, win).lerp(V(0, -0.05, 0.3), wout);
    c.camera.position.copy(pos); c.camera.lookAt(look);
    if (ps.roll) c.camera.rotateZ(ps.roll * win * (1 - wout));
    if (cfg.twists?.has('tilt')) c.camera.rotateZ(Math.sin(el * 1.7) * 0.13 * win * (1 - wout)); // twist: the horizon sways
    if (cfg.twists?.has('double') && !this.cur.doubled && k > 0.45) { this.cur.doubled = true; this.doubleHit(cfg); } // twist: a second shockwave
    if (c.shakeAmp > 0.0015) { const a = c.shakeAmp; c.camera.position.x += rnd(-a, a); c.camera.position.y += rnd(-a, a); c.shakeAmp *= Math.pow(0.04, dt); }
    c.camera.fov = c.baseFov + ps.fov * win * (1 - wout) - 24 * this.cur.punch; // twist: zoom punch on impact
    this.cur.punch *= Math.pow(0.015, dt);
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

    (cfg.wx || []).forEach((w, i) => {
      const F = this.F(w.k), rg = (r) => rnd(r[0], r[1]);
      this.rate('wx' + i, w.rate * mix, dt, () => F.spawn({ pos: [rnd(-6, 6), w.bottom ? rnd(0.1, 1.2) : rnd(0.4, 6), rnd(-5, 3)], vel: [rg(w.vx), rg(w.vy), rnd(-0.2, 0.2)], life: w.life || 3, size: rg(w.size), tint: w.tint, rotv: rnd(-1.5, 1.5), drag: w.drag ?? 0.2, fps: 5 }));
    });
    for (const o of this.cur.objs) this.animate(o, k, el, dt, cfg, mix);
    return true;
  }

  animate(o, k, el, dt, cfg, mix) {
    const c = this.ctx, out = 1 - sm(0.82, 0.98, k);
    const sp = () => this.F('spark'), em = () => this.F('ember');
    if (o.api) o.api.update(el, k, dt, out, c.camera);
    else if (o.kind === 'crack') {
      o.parts[0].material.opacity = Math.max(0, 1 - k * 2.4);
    } else if (o.kind === 'ice' || o.kind === 'pillars') {
      for (const m of o.parts) {
        const g = sm(0.05 + m.userData.delay, 0.3 + m.userData.delay, k) * out;
        const s = Math.max(0.001, g); m.scale.set(s, s, s);
        if (g > 0.05 && g < 0.95 && Math.random() < 0.12) sp().spawn({ pos: [m.position.x, 0.2, m.position.z], vel: [rnd(-0.5, 0.5), rnd(0.6, 1.6), rnd(-0.5, 0.5)], life: 0.7, size: rnd(0.1, 0.18), gravity: -1.5, tint: [0.7, 0.9, 1] });
      }
    } else if (o.kind === 'arcs') {
      if (el > o.next) {
        o.next = el + 0.06;
        for (const l of o.parts) {
          l.visible = Math.random() < 0.7 * out;
          if (!l.visible) continue;
          const a0 = rnd(0, 6.28), a1 = a0 + rnd(0.6, 2.4), r0 = 3.15, top = Math.random() < 0.4;
          const A = V(Math.cos(a0) * r0, 0.05, Math.sin(a0) * r0), B = top ? V(rnd(-0.6, 0.6), rnd(1.5, 3), rnd(-0.6, 0.6)) : V(Math.cos(a1) * r0, 0.05, Math.sin(a1) * r0);
          const pa = l.geometry.attributes.position;
          for (let i = 0; i < 16; i++) { const f = i / 15, j = i && i < 15 ? 0.22 : 0; pa.setXYZ(i, A.x + (B.x - A.x) * f + rnd(-j, j), A.y + (B.y - A.y) * f + Math.sin(f * Math.PI) * (top ? 0 : 0.9) + rnd(-j, j), A.z + (B.z - A.z) * f + rnd(-j, j)); }
          pa.needsUpdate = true;
          if (Math.random() < 0.5) sp().spawn({ pos: [A.x, 0.08, A.z], vel: [rnd(-1, 1), rnd(0.5, 1.5), rnd(-1, 1)], life: 0.4, size: rnd(0.1, 0.2), gravity: -3, tint: [0.75, 0.85, 1] });
        }
      }
    } else if (o.kind === 'orbitshards') {
      const S = this.F('shard');
      this.rate('orbit', 55 * out * sm(0.02, 0.2, k), dt, () => { const a = el * 2.2 + rnd(0, 6.28), r = rnd(1.2, 3.1); S.spawn({ pos: [Math.cos(a) * r, rnd(0.2, 2.2), Math.sin(a) * r], vel: [-Math.sin(a) * 3.2, rnd(-0.3, 0.3), Math.cos(a) * 3.2], life: rnd(0.9, 1.6), size: rnd(0.25, 0.6), rotv: rnd(-4, 4), rot: rnd(0, 6) }); });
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
      const S = o.sun, sc = (0.1 + 2.2 * sm(0, 0.25, k) * (1 - 0.3 * sm(0.5, 0.95, k))) * (1 + 5 * sm(0.78, 1, k));
      S.group.position.y = 0.4 + 1.9 * easeIO(sm(0, 0.55, k));
      S.group.scale.setScalar(sc * (1 + 0.06 * Math.sin(el * 12)));
      S.halo.quaternion.copy(c.camera.quaternion); S.rays1.quaternion.copy(c.camera.quaternion); S.rays2.quaternion.copy(c.camera.quaternion);
      S.rays1.rotateZ(el * 0.35); S.rays2.rotateZ(-el * 0.5);
      S.group.traverse((x) => { if (x.material && x !== S.core) x.material.opacity = (x.userData.base ??= x.material.opacity) * out; });
      S.rings.forEach((r, i) => { const g = sm(0.1 + i * 0.1, 0.7 + i * 0.1, k); r.scale.setScalar(0.4 + g * 3.5); r.material.opacity = (1 - g) * 0.8 * out; r.rotation.z += dt * (0.6 + i * 0.3); r.rotation.x += dt * 0.2; });
      o.light.intensity = 120 * sm(0, 0.2, k) * out;
      if (k > 0.8 && !o.white) { o.white = true; c.shakeAmp = 0.5; c.sky.mat.uniforms.uFlash.value = 4; const w = document.createElement('div'); w.className = 'whiteout'; c.overlay.append(w); setTimeout(() => w.remove(), 3600); sfx.play('boom'); }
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
    if (Math.random() < 0.6) sfx.play('zap');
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
          m.hit = true; m.hitAt = m.t; if (Math.random() < 0.5) sfx.play('boom');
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
