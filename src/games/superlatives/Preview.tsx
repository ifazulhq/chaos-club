export function Preview() {
  return (
    <div className="art art--superlatives" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Superlatives</span>
        <span className="art-pill">Awards night</span>
      </div>
      <div className="mlt-stage">
        <span className="mlt-ring mlt-ring--1" />
        <span className="mlt-ring mlt-ring--2" />
        <span className="mlt-ring mlt-ring--3" />
        <span className="mlt-avatar">N</span>
        <span className="mlt-crown">♛</span>
      </div>
      <p className="mlt-caption">most likely to win</p>
      <div className="mlt-footer">
        <span className="deck-vote-pill">+5 votes</span>
        <span className="mlt-note">Self-nominations blocked</span>
      </div>
    </div>
  );
}