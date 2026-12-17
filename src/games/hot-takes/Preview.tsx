export function Preview() {
  return (
    <div className="art art--hottakes" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Hot takes</span>
        <span className="art-pill">Vote open</span>
      </div>
      <p className="wyr-question">
        Pineapple belongs
        <br />
        on pizza.
      </p>
      <div className="wyr-board">
        <div className="wyr-side wyr-side--a">
          <span className="wyr-key">A</span>
          <span className="wyr-label">Agree</span>
          <span className="wyr-pct">44%</span>
          <span className="wyr-bar">
            <i style={{ width: "44%" }} />
          </span>
        </div>
        <div className="wyr-side wyr-side--b">
          <span className="wyr-key">B</span>
          <span className="wyr-label">Disagree</span>
          <span className="wyr-pct">56%</span>
          <span className="wyr-bar">
            <i style={{ width: "56%" }} />
          </span>
        </div>
      </div>
      <div className="wyr-footer">
        <span className="mini-avatar mini-avatar--1">N</span>
        <span className="mini-avatar mini-avatar--2">J</span>
        <span className="mini-avatar mini-avatar--3">M</span>
        <span className="wyr-locked">6 votes locked</span>
      </div>
    </div>
  );
}