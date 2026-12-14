// Stylised 3D people: lathe torso, shaped head, blinking eyes, expressive brows and mouth,
// jointed arms that reach for the cards, hair/hat/accessory variants, and a proper chair.
import * as THREE from 'three';
import { fabric } from './textures.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, rough = 0.78, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k);

function capsuleBetween(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, dir.length() - r * 2);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return m;
}
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

function buildArm(side, shirt, trim, skin) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.42, 0.7, 0);
  const elbow = V(side * 0.03, -0.36, 0.3);
  const hand = V(-side * 0.14, -0.58, 0.6);
  arm.add(mesh(new THREE.SphereGeometry(0.115, 16, 12), shirt));
  arm.add(capsuleBetween(V(0, 0, 0), elbow, 0.082, shirt));
  arm.add(mesh(new THREE.SphereGeometry(0.075, 12, 10), shirt, elbow.x, elbow.y, elbow.z));
  arm.add(capsuleBetween(elbow, hand, 0.066, shirt));
  arm.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 12), trim, ...hand.clone().lerp(elbow, 0.12).toArray())); // cuff
  const palm = mesh(new THREE.SphereGeometry(0.075, 14, 12), skin, hand.x, hand.y, hand.z + 0.03);
  palm.scale.set(1, 0.55, 1.15);
  arm.add(palm);
  for (let i = 0; i < 4; i++) {
    arm.add(mesh(new THREE.CapsuleGeometry(0.014, 0.05, 4, 6), skin, hand.x + (i - 1.5) * 0.026, hand.y - 0.012, hand.z + 0.115));
  }
  arm.add(mesh(new THREE.CapsuleGeometry(0.016, 0.045, 4, 6), skin, hand.x - side * 0.07, hand.y, hand.z + 0.06));
  arm.userData.side = side;
  return arm;
}

// Merge a group's static child meshes (per material) into one mesh each: far fewer draw calls.
function bake(group, exclude = []) {
  const byMat = new Map();
  for (const ch of [...group.children]) {
    if (!ch.isMesh || exclude.includes(ch)) continue;
    ch.updateMatrix();
    const geo = ch.geometry.clone().applyMatrix4(ch.matrix);
    const key = ch.material.uuid;
    if (!byMat.has(key)) byMat.set(key, { mat: ch.material, geos: [] });
    byMat.get(key).geos.push(geo);
    group.remove(ch);
  }
  for (const { mat, geos } of byMat.values()) {
    const merged = new THREE.Mesh(mergeGeometries(geos, false), mat);
    merged.castShadow = true;
    group.add(merged);
  }
}

export function makePerson(av) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: av.skin, roughness: 0.5, emissive: new THREE.Color(av.skin).multiplyScalar(0.12) });
  const shirt = std(av.shirt, 0.85); shirt.map = fabric('knit');
  const trim = std(shade(av.shirt, 0.55), 0.8); trim.map = fabric('knit');
  const hairM = std(av.hair, 0.55);
  const dark = std(0x23282b, 0.7);
  const white = std(0xf6f6f2, 0.4);
  const black = new THREE.MeshBasicMaterial({ color: 0x15110f });
  const iris = new THREE.MeshBasicMaterial({ color: av.eyes ?? [0x5a3a22, 0x3a6a8a, 0x3a6a3a][Math.floor(Math.random() * 3)] });
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blush = new THREE.MeshBasicMaterial({ color: 0xff7a7a, transparent: true, opacity: 0.22, depthWrite: false });
  const body = new THREE.Group();
  g.add(body);

  // torso (lathe -> smooth chest/waist), flattened front-to-back
  const prof = [[0.0, -0.26], [0.3, -0.26], [0.34, 0.0], [0.34, 0.3], [0.31, 0.56], [0.22, 0.7], [0.1, 0.78], [0.0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(prof, 28), shirt, 0, 0.1, 0);
  torso.scale.set(1.18, 1, 0.62);
  body.add(torso);
  // collar / outfit details
  const collar = mesh(new THREE.TorusGeometry(0.115, 0.03, 8, 20), trim, 0, 0.88, 0.02); collar.rotation.x = Math.PI / 2; body.add(collar);
  if (av.outfit === 'hoodie') {
    const hood = mesh(new THREE.TorusGeometry(0.19, 0.06, 10, 24, Math.PI * 1.25), shirt, 0, 0.9, -0.08); hood.rotation.set(Math.PI / 2.4, 0, Math.PI * 0.4); body.add(hood);
    for (const s of [-1, 1]) body.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), white, s * 0.06, 0.62, 0.25));
  } else if (av.outfit === 'jacket') {
    for (const s of [-1, 1]) { const lap = mesh(new THREE.BoxGeometry(0.08, 0.4, 0.02), trim, s * 0.1, 0.62, 0.225); lap.rotation.z = s * 0.35; body.add(lap); }
    body.add(mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), white, 0, 0.6, 0.226));
  } else {
    for (let i = 0; i < 4; i++) body.add(mesh(new THREE.SphereGeometry(0.017, 8, 8), white, 0, 0.34 + i * 0.14, 0.222));
  }
  // neck
  body.add(mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 14), skin, 0, 0.9, 0.01));

  // arms (pivot at the shoulder so they can reach)
  const armL = buildArm(-1, shirt, trim, skin);
  const armR = buildArm(1, shirt, trim, skin);
  body.add(armL, armR);

  // chair
  body.add(mesh(new THREE.BoxGeometry(0.8, 0.09, 0.78), dark, 0, -0.14, 0.08));
  body.add(mesh(new THREE.BoxGeometry(0.82, 0.95, 0.08), dark, 0, 0.42, -0.33));
  body.add(mesh(new THREE.BoxGeometry(0.9, 0.07, 0.1), dark, 0, 0.93, -0.33));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), dark, sx * 0.34, -0.6, 0.08 + sz * 0.3));
  // legs
  const pants = std(0x2b3440, 0.85); pants.map = fabric('weave'); const shoe = std(0x16110e, 0.5);
  for (const s of [-1, 1]) {
    body.add(capsuleBetween(V(s * 0.19, -0.05, 0.05), V(s * 0.2, -0.05, 0.66), 0.1, pants));
    body.add(capsuleBetween(V(s * 0.2, -0.05, 0.66), V(s * 0.2, -0.92, 0.72), 0.085, pants));
    const sh = mesh(new THREE.BoxGeometry(0.16, 0.08, 0.3), shoe, s * 0.2, -1.02, 0.82); body.add(sh);
  }

  // head
  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.03);
  const skull = mesh(new THREE.SphereGeometry(0.22, 40, 28), skin); skull.scale.set(0.92, 1.05, 0.98); head.add(skull);
  const jaw = mesh(new THREE.SphereGeometry(0.17, 20, 14), skin, 0, -0.08, 0.04); jaw.scale.set(1, 0.8, 0.95); head.add(jaw);
  for (const s of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(0.045, 10, 8), skin, s * 0.205, -0.01, 0); ear.scale.set(0.5, 1, 0.8); head.add(ear); }
  const nose = mesh(new THREE.SphereGeometry(0.036, 12, 10), skin, 0, -0.03, 0.215); nose.scale.set(0.9, 1, 1.25); head.add(nose);
  const lids = [], brows = [];
  for (const s of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.04, 14, 10), white, s * 0.082, 0.035, 0.187); eye.scale.set(1, 1.1, 0.5); head.add(eye);
    head.add(mesh(new THREE.SphereGeometry(0.024, 12, 10), iris, s * 0.082, 0.033, 0.203));
    head.add(mesh(new THREE.SphereGeometry(0.013, 10, 8), black, s * 0.082, 0.033, 0.214));
    head.add(mesh(new THREE.SphereGeometry(0.0065, 6, 6), shine, s * 0.082 + 0.008, 0.043, 0.222));
    const cheek = mesh(new THREE.CircleGeometry(0.035, 16), blush, s * 0.12, -0.05, 0.19); cheek.rotation.y = s * 0.55; head.add(cheek);
    const lid = mesh(new THREE.CircleGeometry(0.046, 14), skin, s * 0.082, 0.035, 0.214); lid.scale.y = 0; head.add(lid); lids.push(lid);
    const brow = mesh(new THREE.BoxGeometry(0.075, 0.014, 0.014), hairM, s * 0.085, 0.105, 0.2); head.add(brow); brows.push(brow);
  }
  // mouths (only one visible, chosen by mood)
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x7a2e2e });
  const mk = (geo, rz = 0) => { const m = new THREE.Mesh(geo, mouthMat); m.position.set(0, -0.105, 0.208); m.rotation.z = rz; head.add(m); return m; };
  const mouths = {
    smile: mk(new THREE.TorusGeometry(0.048, 0.008, 6, 16, Math.PI), Math.PI),
    frown: mk(new THREE.TorusGeometry(0.04, 0.008, 6, 16, Math.PI), 0),
    flat: mk(new THREE.BoxGeometry(0.075, 0.012, 0.012)),
    o: mk(new THREE.TorusGeometry(0.018, 0.007, 6, 12)),
  };
  mouths.frown.position.y = -0.125; mouths.smile.position.y = -0.085;
  // hair / hat
  if (av.style === 'cap') {
    const cap = mesh(new THREE.SphereGeometry(0.236, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), std(0xc0392b, 0.7), 0, 0.045, 0); head.add(cap);
    const brim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20, 1, false, -Math.PI * 0.5, Math.PI), std(0x8e2a20, 0.7), 0, 0.075, 0.2); brim.scale.z = 0.9; brim.rotation.y = 0; head.add(brim);
    head.add(mesh(new THREE.SphereGeometry(0.028, 8, 8), std(0x8e2a20), 0, 0.275, 0));
  } else {
    const hc = mesh(new THREE.SphereGeometry(0.235, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM, 0, 0.025, -0.012); hc.rotation.x = -0.28; head.add(hc);
    head.add(mesh(new THREE.SphereGeometry(0.11, 12, 10), hairM, 0.06, 0.2, 0.1)); // fringe tuft
    if (av.style === 'long') {
      const back = mesh(new THREE.SphereGeometry(0.24, 18, 14), hairM, 0, -0.12, -0.07); back.scale.set(1, 1.35, 0.82); head.add(back);
      for (const s of [-1, 1]) head.add(capsuleBetween(V(s * 0.2, 0.05, 0.02), V(s * 0.22, -0.28, 0.0), 0.04, hairM));
    }
  }
  if (av.acc === 'glasses') {
    for (const s of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(0.058, 0.008, 6, 20), std(0x222222, 0.3, 0.6), s * 0.082, 0.035, 0.222));
    head.add(mesh(new THREE.BoxGeometry(0.04, 0.008, 0.008), std(0x222222), 0, 0.045, 0.222));
  } else if (av.acc === 'headphones') {
    const band = mesh(new THREE.TorusGeometry(0.245, 0.016, 8, 24, Math.PI), std(0x333333, 0.4, 0.5), 0, 0.02, 0); band.rotation.z = 0; head.add(band);
    for (const s of [-1, 1]) { const cup = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16), std(0xe74c3c, 0.4), s * 0.245, 0, 0); cup.rotation.z = Math.PI / 2; head.add(cup); }
  }
  bake(head, [...lids, ...brows, ...Object.values(mouths)]);
  bake(armL); bake(armR);
  body.add(head);
  bake(body);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.scale.setScalar(1.12);
  g.userData = { body, head, armL, armR, lids, brows, mouths, seed: Math.random() * 10, mood: 'calm', active: false, act: null };
  return g;
}

// Called every frame.
// d.mood: calm | think | smug | happy | sad (from the game state)
// d.emote: { kind, until } short reaction that overrides the mood: excited | surprised | annoyed | worried
// d.hesitate: { t0, hard } while a bot is making up its mind (hand hovers, head tilts, hand to chin)
export function animatePerson(p, t, dt) {
  const d = p.userData;
  const s = d.seed;
  if (d.emote && t > d.emote.until) d.emote = null;
  const m = d.emote ? d.emote.kind : d.mood;
  const hz = d.hesitate && d.active ? d.hesitate : null;
  const hk = hz ? t - hz.t0 : 0;
  const ease = (v, to, r = 6) => v + (to - v) * Math.min(1, dt * r);
  // head
  let hy = Math.sin(t * 0.7 + s) * 0.22, hx = Math.sin(t * 1.1 + s) * 0.04, hzr = Math.sin(t * 0.5 + s) * 0.02;
  if (m === 'sad') hx = 0.35;
  else if (d.active) hx = 0.12;
  if (m === 'smug') hzr = 0.1;
  if (hz) { hx = 0.28 + Math.sin(hk * 1.7) * 0.05; hy = Math.sin(hk * 0.9 + s) * 0.35; hzr = 0.14 * Math.sin(hk * 0.6 + 1); } // looks down at the cards, glances around
  if (m === 'surprised') { hx = -0.18; hzr = 0; }
  if (m === 'annoyed') { hy = Math.sin(t * 9) * 0.18; hx = 0.1; } // shakes the head
  if (m === 'worried') { hx = 0.2; hy = Math.sin(t * 2.4 + s) * 0.3; }
  if (m === 'excited') { hx = -0.12; hy = Math.sin(t * 5) * 0.12; }
  d.head.rotation.y = ease(d.head.rotation.y, hy, 8);
  d.head.rotation.x = ease(d.head.rotation.x, hx, 8);
  d.head.rotation.z = ease(d.head.rotation.z, hzr, 8);
  // breathing
  d.body.scale.y = 1 + Math.sin(t * (m === 'worried' || hz ? 3.2 : 1.6) + s) * 0.008;
  // lean forward on their turn, back when surprised
  const lean = m === 'surprised' ? -0.12 : hz ? 0.24 : d.active ? 0.18 : m === 'excited' ? 0.05 : 0;
  d.body.rotation.x = ease(d.body.rotation.x, lean, 5);
  // blink (wide eyes when surprised)
  const blink = m !== 'surprised' && ((t * 0.9 + s) % 4.2) < 0.14 ? 1 : 0;
  d.lids.forEach((l) => { l.scale.y = blink; });
  // brows + mouth
  const look = m === 'excited' ? 'happy' : m;
  d.brows.forEach((b, i) => {
    const sd = i === 0 ? -1 : 1;
    const rz = look === 'think' || hz ? sd * -0.25 : look === 'sad' ? sd * 0.35 : look === 'happy' ? sd * -0.1 : look === 'smug' ? sd * (sd > 0 ? -0.3 : 0.05)
      : look === 'annoyed' ? sd * -0.4 : look === 'worried' ? sd * 0.4 : 0;
    b.rotation.z = ease(b.rotation.z, rz, 10);
    b.position.y = ease(b.position.y, 0.105 + (look === 'happy' ? 0.02 : look === 'surprised' ? 0.04 : look === 'worried' ? 0.02 : look === 'annoyed' ? -0.01 : 0), 10);
  });
  d.mouths.smile.visible = look === 'happy' || look === 'smug' || (look === 'calm' && !hz);
  d.mouths.smile.scale.setScalar(look === 'happy' ? (m === 'excited' ? 1.6 : 1.35) : look === 'calm' ? 0.55 : 0.95);
  d.mouths.smile.rotation.z = Math.PI + (look === 'smug' ? 0.25 : 0);
  d.mouths.frown.visible = look === 'sad' || look === 'annoyed';
  d.mouths.o.visible = look === 'think' || look === 'surprised';
  d.mouths.o.scale.setScalar(look === 'surprised' ? 1.6 : 1);
  d.mouths.flat.visible = look === 'worried' || (!!hz && look === 'calm');
  // arms: idle sway + reach when acting (play / draw)
  let reach = 0;
  if (d.act) {
    const k = (t - d.act.t0) / 0.75;
    if (k >= 1) d.act = null; else if (k >= 0) reach = Math.sin(Math.PI * k);
  }
  let rx = -reach * 0.95 + Math.sin(t * 1.2 + s) * 0.03, lx = Math.sin(t * 1.1 + s + 1) * 0.03, lz = 0, rz = 0;
  if (hz && !d.act) {
    // the hand drifts toward the cards and pulls back; on a hard choice it comes up to the chin for a while
    const hover = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(hk * (2.2 + hz.hard) + s));
    rx = -hover;
    if (hz.hard > 0.45 && Math.sin(hk * 0.8 + s) > -0.2) { lx = -1.25; lz = 0.5; }
  }
  if (m === 'excited' && !d.act) { const pump = Math.abs(Math.sin(t * 8)); rx = -2.4 - pump * 0.4; rz = 0.2; lx = -2.4 - (1 - pump) * 0.4; lz = -0.2; } // arms up
  if (m === 'annoyed' && !d.act) { lx = -0.5; rx = -0.5; lz = 0.5; rz = -0.5; } // arms folded-ish
  if (m === 'surprised' && !d.act) { rx = -1.2; lx = -1.2; }
  d.armR.rotation.x = ease(d.armR.rotation.x, rx, 10); d.armR.rotation.z = ease(d.armR.rotation.z, rz, 10);
  d.armL.rotation.x = ease(d.armL.rotation.x, lx, 10); d.armL.rotation.z = ease(d.armL.rotation.z, lz, 10);
  p.position.y = m === 'happy' || m === 'excited' ? Math.abs(Math.sin(t * 6)) * (m === 'excited' ? 0.12 : 0.2) : 0;
}
