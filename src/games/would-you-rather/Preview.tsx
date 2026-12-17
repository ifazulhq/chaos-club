export function Preview() {
  return (
    <div className="art art--wyr" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Would you rather</span>
        <span className="art-pill">Round 3 / 5</span>
      </div>
      <p className="wyr-question">
        Unlimited snacks
        <br />
        or unlimited battery?
      </p>
      <div className="wyr-board">
        <div className="wyr-side wyr-side--a">
          <span className="wyr-key">A</span>
          <span className="wyr-label">Snacks</span>
          <span className="wyr-pct">62%</span>
          <span className="wyr-bar">
            <i style={{ width: "62%" }} />
          </span>
        </div>
        <div className="wyr-side wyr-side--b">
          <span className="wyr-key">B</span>
          <span className="wyr-label">Battery</span>
          <span className="wyr-pct">38%</span>
          <span className="wyr-bar">
            <i style={{ width: "38%" }} />
          </span>
        </div>
      </div>
      <div className="wyr-footer">
        <span className="mini-avatar mini-avatar--1">N</span>
        <span className="mini-avatar mini-avatar--2">J</span>
        <span className="mini-avatar mini-avatar--3">M</span>
        <span className="wyr-locked">7 votes locked</span>
      </div>
    </div>
  );
}