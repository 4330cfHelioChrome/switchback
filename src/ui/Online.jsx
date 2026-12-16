import { useEffect, useState } from 'react';
import { Seg } from './Title.jsx';
import Portrait from './Portrait.jsx';

// The online screens: nickname + room list + create/join, and the room you are in before the game starts.
export default function Online({ status, name, setName, rooms, room, error, send, onBack, avatarOf, personaLabel }) {
  const [nick, setNick] = useState(name);
  const [code, setCode] = useState('');
  const [form, setForm] = useState(null); // create-room form values
  const [slow, setSlow] = useState(false);
  const [copied, setCopied] = useState(false);

  // a free server sleeps when nobody plays; the first connection can take a while
  useEffect(() => {
    if (status === 'open') { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 2500);
    return () => clearTimeout(t);
  }, [status]);

  const named = !!name;
  const saveNick = (e) => { e.preventDefault(); const n = nick.trim().slice(0, 14); if (n) setName(n); };
  const join = (c, watch = false) => send({ t: watch ? 'watch' : 'join', code: c.toUpperCase().trim() });
  const link = room ? `${location.origin}${location.pathname}?room=${room.code}` : '';
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* no clipboard */ } };

  const head = (
    <>
      <h1 className="logo small"><span className="w1">SWITCH</span><span className="w2">BACK</span></h1>
      <div className={`net-status ${status}`}>
        <i />{status === 'open' ? 'Online' : status === 'elsewhere' ? 'Opened in another tab' : slow ? 'Waking up the server... (up to a minute)' : 'Connecting...'}
      </div>
      {error && <div className="net-error">{error}</div>}
    </>
  );

  // ---- in a room (before the game) ----
  if (room) {
    const empty = room.size - room.seats.length;
    return (
      <main className="title online">
        <div className="title-front">
          {head}
          <div className="panel online-panel room-panel">
            <div className="room-head">
              <div><small>ROOM</small><b>{room.name}</b></div>
              <button className="room-code" onClick={copy} title="Copy invite link">{room.code}<small>{copied ? 'Link copied!' : 'Tap to copy invite link'}</small></button>
            </div>
            <ul className="seat-list">
              {room.seats.map((s, i) => (
                <li key={i} className={`${s.online ? '' : 'away'} ${i === room.you ? 'me' : ''}`}>
                  <Portrait av={avatarOf(s)} size={34} />
                  <span>{s.name}{i === room.you && ' (you)'}</span>
                  {s.host && <em className="tag-host">HOST</em>}
                  {!s.online && <em>away</em>}
                </li>
              ))}
              {Array.from({ length: empty }, (_, i) => <li key={`e${i}`} className="empty"><span className="bot-slot">BOT</span><span>Empty seat: a bot will play</span></li>)}
            </ul>
            {room.host ? (
              <>
                <Seg label="Players" value={room.size} options={[3, 4, 5, 6]} onChange={(v) => send({ t: 'settings', seats: v })} />
                <Seg label="Rounds" value={room.rounds} options={[1, 3, 5]} onChange={(v) => send({ t: 'settings', rounds: v })} />
                <label className="switch">
                  <input type="checkbox" checked={room.public} onChange={(e) => send({ t: 'settings', public: e.target.checked })} />
                  <span className="knob" />Show in the public room list
                </label>
                <button className="btn gold big-btn" onClick={() => send({ t: 'start' })}>START{empty > 0 ? ` (+${empty} bot${empty > 1 ? 's' : ''})` : ''}</button>
              </>
            ) : <p className="wait-host">{room.size} players · {room.rounds} round{room.rounds > 1 ? 's' : ''} · waiting for the host to start...</p>}
            {room.watchers > 0 && <p className="dim">{room.watchers} watching</p>}
            <button className="btn ghost" onClick={() => send({ t: 'leave' })}>Leave room</button>
          </div>
        </div>
      </main>
    );
  }

  // ---- nickname, create, join, public rooms ----
  return (
    <main className="title online">
      <div className="title-front">
        {head}
        <div className="panel online-panel">
          <form className="nick-row" onSubmit={saveNick}>
            <label htmlFor="nick">Nickname</label>
            <input id="nick" value={nick} maxLength={14} placeholder="Your name" onChange={(e) => setNick(e.target.value)} autoFocus={!named} />
            <button className="btn ghost" disabled={!nick.trim() || nick.trim() === name}>{named ? 'Change' : 'OK'}</button>
          </form>

          {named && !form && (
            <>
              <div className="menu-row">
                <button className="btn gold" disabled={status !== 'open'} onClick={() => setForm({ name: `${name}'s table`, seats: 4, rounds: 3, public: true })}>Create room</button>
              </div>
              <form className="code-row" onSubmit={(e) => { e.preventDefault(); if (code.trim().length === 5) join(code); }}>
                <input value={code} maxLength={5} placeholder="CODE" aria-label="Room code" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
                <button className="btn ghost" disabled={code.length !== 5 || status !== 'open'}>Join</button>
                <button type="button" className="btn ghost" disabled={code.length !== 5 || status !== 'open'} onClick={() => join(code, true)}>Watch</button>
              </form>
              <h3 className="list-head">Public rooms</h3>
              <ul className="room-list">
                {!rooms.length && <li className="dim">No public rooms right now. Create one!</li>}
                {rooms.map((r) => (
                  <li key={r.code}>
                    <div className="room-info">
                      <b>{r.name}</b>
                      <small>{r.state === 'playing' ? `Playing · round ${r.round}/${r.rounds}` : `Waiting · ${r.players}/${r.size} players`}{r.watchers ? ` · ${r.watchers} watching` : ''}</small>
                    </div>
                    {r.state === 'lobby' && r.players < r.size && <button className="btn gold sm" onClick={() => join(r.code)}>Join</button>}
                    <button className="btn ghost sm" onClick={() => join(r.code, true)}>Watch</button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {named && form && (
            <form className="create-form" onSubmit={(e) => { e.preventDefault(); send({ t: 'create', ...form }); setForm(null); }}>
              <label className="field">Room name<input value={form.name} maxLength={14} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <Seg label="Players" value={form.seats} options={[3, 4, 5, 6]} onChange={(v) => setForm({ ...form, seats: v })} />
              <Seg label="Rounds" value={form.rounds} options={[1, 3, 5]} onChange={(v) => setForm({ ...form, rounds: v })} />
              <label className="switch">
                <input type="checkbox" checked={form.public} onChange={(e) => setForm({ ...form, public: e.target.checked })} />
                <span className="knob" />Show in the public room list
              </label>
              <p className="dim">Empty seats are played by bots ({personaLabel}).</p>
              <div className="menu-row">
                <button className="btn gold" disabled={status !== 'open'}>Create</button>
                <button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
        <button className="btn ghost" onClick={onBack}>◂ Back</button>
      </div>
    </main>
  );
}
