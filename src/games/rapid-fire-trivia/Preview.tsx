export function Preview() {
  return (
    <div className="art art--trivia" aria-hidden="true">
      <div className="trivia-ring">
        <svg viewBox="0 0 120 120" className="size-full">
          <circle cx="60" cy="60" r="52" className="trivia-ring-track" />
          <circle cx="60" cy="60" r="52" className="trivia-ring-value" />
        </svg>
        <span className="trivia-ring-label">
          <strong>07</strong>
          <small>sec</small>
        </span>
      </div>
      <div className="trivia-body">
        <span className="art-tag">Rapid fire · Space</span>
        <p className="trivia-question">Which planet has the most moons?</p>
        <div className="trivia-options">
          <span className="trivia-option">Saturn</span>
          <span className="trivia-option">Jupiter</span>
        </div>
        <span className="trivia-bonus">+50 speed bonus</span>
      </div>
    </div>
  );
}