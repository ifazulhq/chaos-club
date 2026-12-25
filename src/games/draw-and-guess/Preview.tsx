export function Preview() {
  return (
    <div className="art art--draw" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Draw and guess</span>
        <span className="art-pill">Secret word · 4 letters</span>
      </div>
      <div className="draw-art-stage">
        <svg viewBox="0 0 1000 1000" className="draw-art-canvas">
          <polyline
            points="120,760 300,340 520,720 700,360 890,760"
            fill="none"
            stroke="#2563eb"
            strokeWidth="34"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="390,250 510,130 640,250"
            fill="none"
            stroke="#1f2937"
            strokeWidth="30"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="510" cy="560" r="34" fill="#dc2626" />
        </svg>
        <div className="draw-art-guesses">
          <span className="draw-art-bubble draw-art-bubble--wrong">mountain?</span>
          <span className="draw-art-bubble draw-art-bubble--right">tent!</span>
        </div>
      </div>
      <p className="draw-art-note">One artist. Everyone else racing to type.</p>
    </div>
  );
}
