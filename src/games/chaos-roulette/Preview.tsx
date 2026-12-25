const MODE_DOTS = [
  { label: "Would You Rather", color: "var(--color-game-wyr)" },
  { label: "Hot Takes", color: "var(--color-game-hottakes)" },
  { label: "Superlatives", color: "var(--color-game-superlatives)" },
  { label: "Rapid Fire Trivia", color: "var(--color-game-trivia)" },
];

export function Preview() {
  return (
    <div className="art art--roulette" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Chaos roulette</span>
        <span className="art-pill">Mixed mode · 6 rounds</span>
      </div>
      <div className="roulette-art-stage">
        <div className="roulette-art-wheel">
          <span className="roulette-art-disc" />
          <span className="roulette-art-hub" />
        </div>
        <div className="roulette-art-readout">
          <span className="mini-label">Landed on</span>
          <strong className="roulette-art-mode">Hot Takes</strong>
          <p className="roulette-art-quote">&ldquo;Pineapple belongs on pizza.&rdquo;</p>
          <ul className="roulette-art-modes">
            {MODE_DOTS.map((mode) => (
              <li key={mode.label}>
                <i style={{ background: mode.color }} />
                {mode.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="roulette-art-note">The wheel picks the mini-game. You just play.</p>
    </div>
  );
}
