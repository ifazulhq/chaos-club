export function Preview() {
  return (
    <div className="art art--mlt" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Most likely to</span>
        <span className="art-pill">Vote open</span>
      </div>
      <div className="mlt-stage">
        <span className="mlt-ring mlt-ring--1" />
        <span className="mlt-ring mlt-ring--2" />
        <span className="mlt-ring mlt-ring--3" />
        <span className="mlt-avatar">N</span>
        <span className="mlt-crown">♛</span>
      </div>
      <p className="mlt-caption">become famous</p>
      <div className="mlt-footer">
        <span className="deck-vote-pill">+7 votes</span>
        <span className="mlt-note">Self-votes blocked</span>
      </div>
    </div>
  );
}