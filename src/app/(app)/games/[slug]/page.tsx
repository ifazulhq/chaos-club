import { ArrowLeft, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GameIcon } from "@/components/app/GameIcon";
import { GAMES, getGame } from "@/games/registry";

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

const SERVER_RULES = [
  "Rounds advance on a server clock, never on a player's device.",
  "Submissions are accepted once and validated before they count.",
  "Scores are calculated server-side — the browser only renders them.",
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
        All games
      </Link>

      <div className="app-detail-grid">
        <div className="app-detail-main">
          <div className="app-detail-head">
            <GameIcon art={game.art} tone={game.tone} />
            <div>
              <p className="app-eyebrow">
                GAME {game.index} · {game.meta}
              </p>
              <h1 className="app-page-title">{game.name}</h1>
            </div>
          </div>

          <p className="app-lede">{game.description}</p>

          <div className="app-meta-row">
            <span>{game.players}</span>
            <span>{game.duration}</span>
            <span>Guest-friendly</span>
          </div>

          <section className="app-subsection" aria-labelledby="how-it-plays">
            <h2 id="how-it-plays" className="app-section-title-sm">
              How it plays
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
              What the server enforces
            </h2>
            <ul className="app-check-list">
              {SERVER_RULES.map((rule) => (
                <li key={rule}>
                  <Check aria-hidden="true" className="size-4" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="app-side-card">
          <p className="app-eyebrow">START A ROOM</p>
          <h2 className="app-side-title">Bring {game.shortName} to the group chat.</h2>
          <p className="app-hint">
            Pick your players and a nickname. The room code is generated when you create it.
          </p>

          <dl className="app-side-stats">
            <div>
              <dt>Players</dt>
              <dd>{game.players}</dd>
            </div>
            <div>
              <dt>Runs for</dt>
              <dd>{game.duration}</dd>
            </div>
            <div>
              <dt>Sign-up</dt>
              <dd>None required</dd>
            </div>
          </dl>

          <div className="app-side-actions">
            <Link
              href={`/create-room?game=${game.slug}`}
              className="app-btn app-btn-primary app-btn-lg"
            >
              Create a room
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <Link href="/join" className="app-btn app-btn-ghost">
              Join with a code
            </Link>
          </div>

          <p className="app-side-note">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Server-counted points. No client-submitted scores.
          </p>
        </aside>
      </div>

      <section className="app-more-games" aria-labelledby="more-games-title">
        <div className="app-section-head">
          <p className="app-eyebrow">KEEP THE CHAOS GOING</p>
          <h2 id="more-games-title" className="app-section-title-sm">
            More ways to start something.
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
