import { useEffect, useState } from 'react';
import { MIN_PLAYERS, MAX_PLAYERS } from '../game/rules.js';

// Cards that drift behind the logo: [card, x %, y %, size, tilt, delay s]
const FLOAT = [
  [104, 8, 18, 1.15, -14, 0], [1, 84, 14, 1.05, 12, 1.2], [98, 15, 64, 0.95, 9, 2.1], [3, 78, 62, 1.1, -10, 0.6],
  [101, 31, 6, 0.7, 6, 3], [50, 66, 4, 0.65, -6, 1.7], [7, 3, 42, 0.75, 18, 2.6], [100, 93, 40, 0.8, -16, 0.3],
  [77, 40, 80, 0.6, -4, 1.1], [2, 60, 82, 0.7, 8, 2.4],
];
const VERSION = 'v0.30.1';

export function Seg({ value, options, onChange, label, fmt = (v) => v }) {
  return (
    <div className="seg-row">
      <span className="seg-label">{label}</span>
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o} role="radio" aria-checked={value === o} className={value === o ? 'on' : ''} onClick={() => onChange(o)}>{fmt(o)}</button>
        ))}
      </div>
    </div>
  );
}

export default function Title({ count, setCount, rounds, setRounds, roundOptions, safe, setSafe, muted, toggleMute, onPlay, onHowTo, onOnline }) {
  const [art, setArt] = useState({});
  // real card faces, drawn by the same code as the 3D cards (no 3D engine needed)
  useEffect(() => {
    let dead = false;
    import('../three/cardTexture.js').then(({ makeCardCanvas }) => {
      if (dead) return;
      const out = {};
      for (const [n] of FLOAT) { try { out[n] = makeCardCanvas(n).toDataURL('image/webp', 0.85); } catch { /* skip */ } }
      setArt(out);
    });
    return () => { dead = true; };
  }, []);

  return (
    <main className="title">
      <div className="title-bg" aria-hidden="true">
        <div className="rays" />
        {FLOAT.map(([n, x, y, s, r, d]) => (
          <div key={n} className="float-card" style={{ left: `${x}%`, top: `${y}%`, '--s': s, '--r': `${r}deg`, animationDelay: `${-d * 2}s`, filter: s < 0.8 ? 'blur(1.5px) brightness(.7)' : 'none' }}>
            {art[n] ? <img src={art[n]} alt="" /> : <div className="card-ph">{n}</div>}
          </div>
        ))}
        <div className="vignette" />
      </div>

      <div className="title-front">
        <h1 className="logo" aria-label="SwitchBack">
          <span className="w1">SWITCH</span><span className="w2">BACK</span>
        </h1>
        <p className="tagline">Higher. Lower. Switch it back.</p>

        <div className="panel menu-panel">
          <Seg label="Players" value={count} onChange={setCount} options={Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)} />
          <Seg label="Rounds" value={rounds} onChange={setRounds} options={roundOptions} />
          <button className="btn gold play-btn big-btn" onClick={onPlay}>PLAY</button>
          <button className="btn online-btn" onClick={onOnline}>PLAY ONLINE<small>with friends · invite code</small></button>
          <div className="menu-row">
            <button className="btn ghost" onClick={onHowTo}>How to play</button>
            <button className="btn ghost" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
          </div>
          <label className="switch">
            <input type="checkbox" checked={safe} onChange={(e) => setSafe(e.target.checked)} />
            <span className="knob" />
            Compatibility graphics <small>(if the table or people are invisible)</small>
          </label>
        </div>
        <p className="vs">You vs {count - 1} bots · {rounds} round{rounds > 1 ? 's' : ''}</p>
      </div>
      <footer className="title-foot"><span>{VERSION}</span><span>Made with three.js</span></footer>
    </main>
  );
}
