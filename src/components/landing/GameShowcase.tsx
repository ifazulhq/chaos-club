"use client";

import { ArrowUpRight } from "lucide-react";
import { useState, type CSSProperties } from "react";

import { Reveal } from "@/components/animations/Reveal";
import { TiltCard } from "@/components/animations/TiltCard";
import { GameArt } from "@/components/landing/GameArt";
import { GameDetailDialog } from "@/components/landing/GameDetailDialog";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { GAMES, GAME_COUNT_PADDED, GAME_COUNT_WORD, type Game } from "@/games/registry";
import { useT } from "@/i18n/LocaleProvider";

export function GameShowcase() {
  const t = useT();
  const [selected, setSelected] = useState<Game | null>(null);

  return (
    <section id="games" className="landing-section relative">
      <div className="section-glow section-glow--violet" aria-hidden="true" />

      <div className="container-page relative">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <Reveal>
            <SectionHeading
              eyebrow={t("showcase.eyebrow")}
              title={
                <>
                  {t("showcase.titleLead", { count: GAME_COUNT_WORD })}
                  <br />
                  <span className="text-primary">{t("showcase.titleAccent")}</span>
                </>
              }
              description={t("showcase.description")}
            />
          </Reveal>

          <Reveal delay={0.1} className="hidden sm:block">
            <div className="games-stat">
              <span className="games-stat-value">{GAME_COUNT_PADDED}</span>
              <span className="games-stat-label">
                {t("showcase.statLine1")}
                <br />
                {t("showcase.statLine2")}
              </span>
            </div>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-12">
          {GAMES.map((game, index) => (
            <Reveal
              key={game.slug}
              delay={index * 0.06}
              className={game.span === "wide" ? "lg:col-span-7" : "lg:col-span-5"}
            >
              <TiltCard className="h-full">
                <article
                  className={`game-card scanlines group h-full tone-${game.tone}`}
                  style={{ "--accent": game.accent } as CSSProperties}
                >
                  <div className="game-card-art">
                    <GameArt game={game} />
                  </div>
                  <div className="game-card-body">
                    <div className="game-card-meta">
                      <span>
                        {game.index} / {game.meta}
                      </span>
                      <span>
                        {game.players} · {game.duration}
                      </span>
                    </div>
                    <h3 className="game-card-title">{game.name}</h3>
                    <p className="game-card-tagline">{game.tagline}</p>
                    <button
                      type="button"
                      className="game-card-cta"
                      onClick={() => setSelected(game)}
                    >
                      {t("showcase.explore")}
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </button>
                  </div>
                </article>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>

      <GameDetailDialog game={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
