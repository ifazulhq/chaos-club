import { ArrowLeft, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GameIcon } from "@/components/app/GameIcon";
import { GAMES, getGame } from "@/games/registry";
import { T } from "@/i18n/T";
import type { MessageKey } from "@/i18n/messages";

type GamePageProps = {
  params: Promise<{ slug: string }>;
};

export const instant = false;

export function generateStaticParams() {
  return GAMES.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) return { title: "Game not found" };
  return {
    title: game.name,
    description: game.description,
  };
}

const SERVER_RULES: readonly MessageKey[] = [
  "gameDetail.serverRule1",
  "gameDetail.serverRule2",
  "gameDetail.serverRule3",
];

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();

  const otherGames = GAMES.filter((item) => item.slug !== game.slug);

  return (
    <div className="app-page app-detail-page">
      <Link href="/games" className="app-back">
        <ArrowLeft aria-hidden="true" className="size-4" />
        <T k="gameDetail.allGames" />
      </Link>

      <div className="app-detail-grid">
        <div className="app-detail-main">
          <div className="app-detail-head">
            <GameIcon art={game.art} tone={game.tone} />
            <div>
              <p className="app-eyebrow">
                <T k="gameDetail.gameLabel" vars={{ index: game.index, meta: game.meta }} />
              </p>
              <h1 className="app-page-title">{game.name}</h1>
            </div>
          </div>

          <p className="app-lede">{game.description}</p>

          <div className="app-meta-row">
            <span>{game.players}</span>
            <span>{game.duration}</span>
            <span>
              <T k="gameDetail.guestFriendly" />
            </span>
          </div>

          <section className="app-subsection" aria-labelledby="how-it-plays">
            <h2 id="how-it-plays" className="app-section-title-sm">
              <T k="gameDetail.howItPlays" />
            </h2>
            <ol className="app-rule-list">
              {game.rules.map((rule, index) => (
                <li key={rule}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <p>{rule}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="app-subsection" aria-labelledby="server-rules">
            <h2 id="server-rules" className="app-section-title-sm">
              <T k="gameDetail.serverRules" />
            </h2>
            <ul className="app-check-list">
              {SERVER_RULES.map((rule) => (
                <li key={rule}>
                  <Check aria-hidden="true" className="size-4" />
                  <span>
                    <T k={rule} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="app-side-card">
          <p className="app-eyebrow">
            <T k="gameDetail.startRoom" />
          </p>
          <h2 className="app-side-title">
            <T k="gameDetail.bring" vars={{ name: game.shortName }} />
          </h2>
          <p className="app-hint">
            <T k="gameDetail.hint" />
          </p>

          <dl className="app-side-stats">
            <div>
              <dt>
                <T k="gameDetail.players" />
              </dt>
              <dd>{game.players}</dd>
            </div>
            <div>
              <dt>
                <T k="gameDetail.runsFor" />
              </dt>
              <dd>{game.duration}</dd>
            </div>
            <div>
              <dt>
                <T k="gameDetail.signup" />
              </dt>
              <dd>
                <T k="gameDetail.noneRequired" />
              </dd>
            </div>
          </dl>

          <div className="app-side-actions">
            <Link
              href={`/create-room?game=${game.slug}`}
              className="app-btn app-btn-primary app-btn-lg"
            >
              <T k="common.createRoom" />
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <Link href="/join" className="app-btn app-btn-ghost">
              <T k="common.joinWithCode" />
            </Link>
          </div>

          <p className="app-side-note">
            <ShieldCheck aria-hidden="true" className="size-4" />
            <T k="gameDetail.sideNote" />
          </p>
        </aside>
      </div>

      <section className="app-more-games" aria-labelledby="more-games-title">
        <div className="app-section-head">
          <p className="app-eyebrow">
            <T k="gameDetail.moreEyebrow" />
          </p>
          <h2 id="more-games-title" className="app-section-title-sm">
            <T k="gameDetail.moreTitle" />
          </h2>
        </div>
        <div className="app-more-grid">
          {otherGames.map((item) => (
            <Link key={item.slug} href={`/games/${item.slug}`} className="app-more-card">
              <GameIcon art={item.art} tone={item.tone} />
              <div>
                <p className="app-more-name">{item.name}</p>
                <p className="app-more-meta">
                  {item.players} · {item.duration}
                </p>
              </div>
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
