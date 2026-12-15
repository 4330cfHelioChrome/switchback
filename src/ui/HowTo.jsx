// Rules at a glance, with small card chips as pictures.
const Chip = ({ n, hot }) => <span className={`chip ${hot ? 'hot' : ''}`}>{n}</span>;

export default function HowTo({ onClose }) {
  return (
    <div className="modal" role="dialog" aria-label="How to play" onClick={onClose}>
      <div className="panel howto" onClick={(e) => e.stopPropagation()}>
        <h2>How to play</h2>
        <div className="howto-grid">
          <section>
            <h3>Goal</h3>
            <p>Be the first to empty your hand. Cards are numbered 1 to 104.</p>
          </section>
          <section>
            <h3>Your turn</h3>
            <p><b className="up">▲ Ascending</b>: play higher than the center card. <b className="down">▼ Descending</b>: play lower.</p>
            <p className="pic"><Chip n={50} /> <span className="up">▲</span> <Chip n={63} hot /></p>
          </section>
          <section>
            <h3>Reverse card</h3>
            <p>A card exactly 10 against the direction also fits. The direction stays.</p>
            <p className="pic"><Chip n={50} /> <span className="up">▲</span> <Chip n={40} hot /></p>
          </section>
          <section>
            <h3>Combo</h3>
            <p>Play cards that follow by 1 in one turn: tap the first, then the next ones, then tap the last again.</p>
            <p className="pic"><Chip n={50} /> <span className="up">▲</span> <Chip n={51} hot /><Chip n={52} hot /><Chip n={53} hot /></p>
          </section>
          <section>
            <h3>Change / Draw 1</h3>
            <p>Instead of playing: flip the direction, or draw a card (not twice in a row). Either ends your turn. 20 seconds per turn.</p>
          </section>
          <section>
            <h3>Score</h3>
            <p>1 point a card, more for combos and reverse cards. Play on your turns in a row for a <b className="hotx">CHAIN</b> up to ×3. Round winner +10, −1 per card left.</p>
          </section>
        </div>
        <p className="keys"><kbd>C</kbd> Change · <kbd>D</kbd> Draw 1 · <kbd>Enter</kbd> Play combo · <kbd>Esc</kbd> Pause</p>
        <button className="btn gold" onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}
