export function Preview() {
  return (
    <div className="art art--gtf" aria-hidden="true">
      <div className="art-top">
        <span className="art-tag">Guess the friend</span>
        <span className="art-pill">Author hidden</span>
      </div>
      <div className="gtf-stack">
        <div className="gtf-bubble gtf-bubble--q">
          What is your most irrational fear?
        </div>
        <div className="gtf-bubble gtf-bubble--a">Spiders. Obviously.</div>
        <div className="gtf-bubble gtf-bubble--anon">
          <span>?</span>
          <span>?</span>
          <span>?</span>
        </div>
      </div>
      <p className="gtf-note">Authorship unlocks after guesses lock.</p>
    </div>
  );
}