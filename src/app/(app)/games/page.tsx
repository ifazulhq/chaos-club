import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/animations/Reveal";
import { GameIcon } from "@/components/app/GameIcon";
import { PageHero } from "@/components/app/PageHero";
import { GAMES, GAME_COUNT_WORD } from "@/games/registry";

export const metadata: Metadata = {
  title: "Games",
  description:
    "Six social party games for your group chat: Would You Rather, Most Likely To, Guess the Friend, Rapid Fire Trivia, Hot Takes and Superlatives.",
};

export default function GamesPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow="THE LINEUP"
        title={
          <>
            {GAME_COUNT_WORD} ways to expose
            <br />
            <span className="app-accent">your friends.</span>
          </>
        }
        copy="Every game is built to start an argument, settle a score and give the group chat material for weeks. Pick one and open a room."
      >
        <Link href="/create-room" className="app-btn app-btn-primary">
          Create a room
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <Link href="/how-to-play" className="app-btn app-btn-ghost">
          How it works
        </Link>
      </PageHero>

      <section className="app-section" aria-labelledby="game-list-title">
        <div className="app-section-head">
          <p className="app-eyebrow">ALL {GAME_COUNT_WORD.toUpperCase()} GAMES</p>
          <h2 id="game-list-title" className="app-section-title">
            Pick the damage.
          </h2>
        </div>

        <div className="app-game-grid">
          {GAMES.map((game, index) => (
            <Reveal key={game.slug} delay={index * 0.05}>
              <article className="app-game-card" data-tone={game.tone}>
                <div className="app-game-top">
                  <span className="app-game-index">{game.index}</span>
                  <span className="app-game-tone">{game.meta}</span>
                </div>

                <GameIcon art={game.art} tone={game.tone} />

                <h3 className="app-game-name">
                  <Link href={`/games/${game.slug}`}>{game.name}</Link>
                </h3>
                <p className="app-game-tagline">{game.tagline}</p>
                <p className="app-game-description">{game.description}</p>

                <div className="app-game-footer">
                  <span>
                    {game.players} · {game.duration}
                  </span>
                  <Link href={`/games/${game.slug}`} className="app-link-arrow">
                    View game
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="app-cta-band">
        <div>
          <p className="app-eyebrow">READY WHEN YOU ARE</p>
          <h2 className="app-cta-title">Open a room. Send the code.</h2>
          <p className="app-lede">
            No downloads, no accounts. {GAME_COUNT_WORD} games, one group chat and a server that keeps score.
          </p>
        </div>
        <div className="app-page-actions">
          <Link href="/create-room" className="app-btn app-btn-lime app-btn-lg">
            Create a room
          </Link>
          <Link href="/join" className="app-btn app-btn-ghost app-btn-lg">
            Join with a code
          </Link>
        </div>
      </section>
    </div>
  );
}
