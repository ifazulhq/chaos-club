import type { Game } from "@/config/games";

export function GameArt({ game }: { game: Game }) {
  if (game.art === "wyr") {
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

  if (game.art === "mlt") {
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

  if (game.art === "gtf") {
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
