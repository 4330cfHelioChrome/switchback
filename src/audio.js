// Synthesized sound effects (WebAudio, no files). Call sfx.unlock() from a click once; sfx.play(name) afterwards.
let ctx = null, master = null, noiseBuf = null;
let muted = typeof localStorage !== 'undefined' && localStorage.getItem('sb-mute') === '1';
const rnd = (a, b) => a + Math.random() * (b - a);

function init() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
  master.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
const ok = () => ctx && ctx.state !== 'closed' && !muted;
function env(g, t, a, peak, dur) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(f0, dur, { type = 'sine', vol = 0.3, to = null, at = 0, attack = 0.005 } = {}) {
  if (!ok()) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, attack, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, { vol = 0.3, f0 = 1000, f1 = null, q = 1, type = 'bandpass', at = 0, attack = 0.005 } = {}) {
  if (!ok()) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, attack, vol, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

const SOUNDS = {
  click: () => tone(520, 0.06, { type: 'triangle', vol: 0.15 }),
  hover: () => tone(1250, 0.025, { type: 'sine', vol: 0.04 }),
  whoosh: () => { noise(0.45, { vol: 0.16, f0: 400, f1: 3200, q: 0.9, attack: 0.12 }); tone(220, 0.4, { type: 'triangle', vol: 0.08, to: 440, at: 0.05 }); },
  bad: () => { tone(180, 0.14, { type: 'square', vol: 0.12, to: 120 }); },
  turn: () => { tone(660, 0.12, { type: 'sine', vol: 0.18 }); tone(990, 0.18, { type: 'sine', vol: 0.15, at: 0.09 }); },
  deal: () => noise(0.07, { vol: 0.12, f0: 3500, f1: 1800, q: 0.8 }),
  play: () => { noise(0.14, { vol: 0.22, f0: 2800, f1: 900, q: 0.7 }); tone(150, 0.12, { type: 'sine', vol: 0.3, to: 70, at: 0.1 }); },
  draw: () => { noise(0.1, { vol: 0.18, f0: 2200, f1: 3800, q: 0.7 }); tone(900, 0.05, { type: 'triangle', vol: 0.1, at: 0.08 }); },
  change: () => { tone(330, 0.16, { type: 'triangle', vol: 0.2, to: 660 }); tone(660, 0.2, { type: 'triangle', vol: 0.16, to: 330, at: 0.14 }); },
  sparkle: () => { for (let i = 0; i < 4; i++) tone(rnd(2200, 4200), 0.18, { vol: 0.07, at: i * 0.05 }); },
  boom: () => { tone(110, 0.5, { vol: 0.5, to: 32 }); noise(0.35, { vol: 0.3, f0: 900, f1: 80, type: 'lowpass' }); },
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.2, at: i * 0.11 })); },
  lose: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.45, { type: 'triangle', vol: 0.16, at: i * 0.18 })); },
  zap: () => { noise(0.22, { vol: 0.5, f0: 5000, f1: 700, q: 0.6, type: 'highpass' }); tone(90, 0.3, { type: 'sawtooth', vol: 0.25, to: 40 }); },
  coin: () => { const f = rnd(1500, 2600); tone(f, 0.22, { type: 'triangle', vol: 0.1 }); tone(f * 1.5, 0.3, { type: 'sine', vol: 0.07, at: 0.04 }); },
  glass: () => { for (let i = 0; i < 5; i++) tone(rnd(2500, 6000), 0.25, { vol: 0.07, at: i * 0.03 }); noise(0.12, { vol: 0.2, f0: 7000, q: 2, type: 'highpass' }); },
  rumble: () => noise(0.9, { vol: 0.4, f0: 220, f1: 60, type: 'lowpass' }),
  whistle: () => tone(2400, 0.7, { type: 'sine', vol: 0.12, to: 300 }),
};

// Rising "charge" sweep and big impact, flavored per theme
const THEME = {
  ice: { rise: () => { tone(300, 2.4, { type: 'sine', vol: 0.18, to: 2400 }); for (let i = 0; i < 9; i++) tone(rnd(3000, 6500), 0.3, { vol: 0.05, at: i * 0.25 }); }, hit: () => { SOUNDS.boom(); SOUNDS.glass(); } },
  wind: { rise: () => { noise(2.6, { vol: 0.35, f0: 300, f1: 2200, q: 0.8 }); }, hit: () => { SOUNDS.boom(); noise(1.4, { vol: 0.4, f0: 2000, f1: 400, q: 0.7 }); } },
  gold: { rise: () => { for (let i = 0; i < 16; i++) setTimeout(() => SOUNDS.coin(), i * 140); tone(220, 2.4, { type: 'triangle', vol: 0.15, to: 880 }); }, hit: () => { SOUNDS.boom(); for (let i = 0; i < 10; i++) setTimeout(() => SOUNDS.coin(), i * 70); } },
  storm: { rise: () => { noise(2.6, { vol: 0.3, f0: 120, f1: 500, type: 'lowpass' }); setTimeout(() => SOUNDS.rumble(), 1200); }, hit: () => { SOUNDS.boom(); SOUNDS.zap(); setTimeout(() => SOUNDS.zap(), 120); } },
  meteor: { rise: () => { SOUNDS.rumble(); SOUNDS.whistle(); setTimeout(() => SOUNDS.whistle(), 900); }, hit: () => { SOUNDS.boom(); SOUNDS.rumble(); } },
  fire: { rise: () => { noise(2.6, { vol: 0.35, f0: 200, f1: 900, type: 'lowpass', attack: 0.8 }); tone(70, 2.5, { type: 'sawtooth', vol: 0.12, to: 140 }); }, hit: () => { SOUNDS.boom(); noise(1.6, { vol: 0.5, f0: 1500, f1: 200, type: 'lowpass' }); } },
  void: { rise: () => { tone(900, 2.6, { type: 'sine', vol: 0.14, to: 45 }); tone(60, 2.6, { type: 'sawtooth', vol: 0.08, to: 30 }); noise(2.6, { vol: 0.25, f0: 3000, f1: 120, type: 'lowpass', attack: 1.2 }); }, hit: () => { SOUNDS.boom(); tone(40, 2.2, { vol: 0.5, to: 18 }); noise(1.2, { vol: 0.3, f0: 200, f1: 4000, q: 0.5 }); } },
  ghost: { rise: () => { [440, 466, 523].forEach((f, i) => tone(f, 2.4, { type: 'sine', vol: 0.07, to: f * 1.5, at: i * 0.35 })); noise(2.4, { vol: 0.15, f0: 600, f1: 1400, q: 3, attack: 1 }); }, hit: () => { SOUNDS.boom(); tone(1200, 1.4, { type: 'sine', vol: 0.12, to: 200 }); tone(1270, 1.4, { type: 'sine', vol: 0.08, to: 230 }); } },
  blood: { rise: () => { for (let i = 0; i < 5; i++) { tone(58, 0.16, { vol: 0.45, to: 40, at: i * 0.55 }); tone(52, 0.14, { vol: 0.35, to: 36, at: i * 0.55 + 0.18 }); } [220, 261, 330].forEach((f) => tone(f, 2.6, { type: 'sawtooth', vol: 0.04, attack: 1.5 })); }, hit: () => { SOUNDS.boom(); [110, 131, 165, 196].forEach((f) => tone(f, 1.8, { type: 'sawtooth', vol: 0.08 })); } },
  toxic: { rise: () => { for (let i = 0; i < 26; i++) tone(rnd(180, 520), 0.09, { type: 'sine', vol: 0.12, to: rnd(600, 1100), at: i * 0.095 }); noise(2.5, { vol: 0.15, f0: 400, f1: 1200, q: 2 }); }, hit: () => { SOUNDS.boom(); noise(1.4, { vol: 0.45, f0: 6000, f1: 1500, type: 'highpass' }); for (let i = 0; i < 10; i++) tone(rnd(200, 600), 0.08, { vol: 0.12, to: 1000, at: 0.1 + i * 0.05 }); } },
  nova: { rise: () => { tone(110, 2.6, { type: 'sawtooth', vol: 0.12, to: 880 }); tone(220, 2.6, { type: 'sine', vol: 0.15, to: 1760 }); noise(2.6, { vol: 0.2, f0: 500, f1: 6000, q: 0.5, attack: 1.8 }); }, hit: () => { SOUNDS.boom(); tone(55, 1.8, { vol: 0.5, to: 25 }); [262, 330, 392, 523].forEach((f) => tone(f, 1.6, { type: 'sawtooth', vol: 0.07 })); SOUNDS.sparkle(); } },
};

export const sfx = {
  unlock() { if (init() && ctx.state === 'suspended') ctx.resume(); },
  play(name) { if (!ok() || !SOUNDS[name]) return; try { SOUNDS[name](); } catch { /* audio is optional */ } },
  rise(theme) { if (ok() && THEME[theme]) try { THEME[theme].rise(); } catch { /* optional */ } },
  hit(theme) { if (ok() && THEME[theme]) try { THEME[theme].hit(); } catch { /* optional */ } },
  get muted() { return muted; },
  setMuted(m) { muted = m; localStorage.setItem('sb-mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.7; },
};
