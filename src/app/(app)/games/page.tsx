import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/animations/Reveal";
import { GameIcon } from "@/components/app/GameIcon";
import { PageHero } from "@/components/app/PageHero";
import { GAMES, GAME_COUNT_WORD } from "@/games/registry";
import { T } from "@/i18n/T";

export const metadata: Metadata = {
  title: "Games",
  description: `${GAME_COUNT_WORD} social party games for your group chat: ${GAMES.map((game) => game.name).join(", ")}.`,
};

export default function GamesPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow={<T k="gamesPage.eyebrow" />}
        title={
          <>
            <T k="gamesPage.titleLead" vars={{ count: GAME_COUNT_WORD }} />
            <br />
            <span className="app-accent">
              <T k="gamesPage.titleAccent" />
            </span>
          </>
        }
        copy={<T k="gamesPage.copy" />}
      >
        <Link href="/create-room" className="app-btn app-btn-primary">
          <T k="common.createRoom" />
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <Link href="/how-to-play" className="app-btn app-btn-ghost">
          <T k="common.howItWorks" />
        </Link>
      </PageHero>

      <section className="app-section" aria-labelledby="game-list-title">
        <div className="app-section-head">
          <p className="app-eyebrow">
            <T
              k="gamesPage.allEyebrow"
              vars={{ count: GAME_COUNT_WORD.toUpperCase() }}
            />
          </p>
          <h2 id="game-list-title" className="app-section-title">
            <T k="gamesPage.pickTitle" />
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
                    <T k="gamesPage.viewGame" />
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
          <p className="app-eyebrow">
            <T k="gamesPage.ctaEyebrow" />
          </p>
          <h2 className="app-cta-title">
            <T k="gamesPage.ctaTitle" />
          </h2>
          <p className="app-lede">
            <T k="gamesPage.ctaLede" vars={{ count: GAME_COUNT_WORD }} />
          </p>
        </div>
        <div className="app-page-actions">
          <Link href="/create-room" className="app-btn app-btn-lime app-btn-lg">
            <T k="common.createRoom" />
          </Link>
          <Link href="/join" className="app-btn app-btn-ghost app-btn-lg">
            <T k="common.joinWithCode" />
          </Link>
        </div>
      </section>
    </div>
  );
}
