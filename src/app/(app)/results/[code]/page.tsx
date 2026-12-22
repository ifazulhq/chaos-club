import { Crown, Flame, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RecapActions } from "@/components/app/RecapActions";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { getGame } from "@/games/registry";
import {
  formatRecapDate,
  formatRecapDuration,
  recapHeadline,
  recapWinners,
} from "@/lib/recaps/format";
import { getMatchRecap } from "@/lib/recaps/service";
import type { MatchRecap } from "@/lib/recaps/types";
import { RoomApiError } from "@/lib/rooms/errors";
import { cn } from "@/lib/utils";

type ResultsPageProps = {
  params: Promise<{ code: string }>;
};

export const instant = false;

function readCode(value: string) {
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export async function generateMetadata({ params }: ResultsPageProps): Promise<Metadata> {
  const normalized = readCode((await params).code);
  if (!normalized) {
    return { title: "Recap not found", robots: { index: false, follow: false } };
  }

  const robots = { index: false, follow: true };
  try {
    const recap = await getMatchRecap(normalized);
    const gameName = getGame(recap.gameSlug)?.name ?? "CHAOS CLUB";
    const winner = recap.winner;
    const title = winner
      ? `${winner.nickname} takes ${gameName} · room ${normalized}`
      : `${gameName} recap · room ${normalized}`;
    const description = winner
      ? `${winner.score} points across ${recap.roundsPlayed} ${
          recap.roundsPlayed === 1 ? "round" : "rounds"
        } of ${gameName}. See the final standings and share the card.`
      : `Final standings for room ${normalized} of ${gameName}.`;

    return {
      title,
      description,
      robots,
      openGraph: { title: `CHAOS CLUB · ${title}`, description, type: "website" },
      twitter: { card: "summary_large_image", title: `CHAOS CLUB · ${title}`, description },
    };
  } catch {
    return { title: `Recap ${normalized}`, robots };
  }
}

function RecapUnavailable({ code, mode }: { code: string; mode: "unfinished" | "error" }) {
  const unfinished = mode === "unfinished";
  return (
    <div className="app-page">
      <div className="room-closed">
        <p className="app-eyebrow">{unfinished ? "RECAP NOT READY" : "RECAP UNAVAILABLE"}</p>
        <h1 className="app-page-title">
          {unfinished ? (
            <>
              This match is
              <br />
              still running.
            </>
          ) : (
            <>
              The recap
              <br />
              didn&apos;t load.
            </>
          )}
        </h1>
        <p className="app-lede">
          {unfinished
            ? `Room ${code} hasn't finished yet. The recap unlocks the moment the last round is scored — open the room to follow along.`
            : "Something stalled between the app and the room server. Give it another go in a moment."}
        </p>
        <div className="app-page-actions">
          {unfinished ? (
            <Link href={`/room/${code}`} className="app-btn app-btn-primary app-btn-lg">
              Open the room
            </Link>
          ) : (
            <Link href={`/results/${code}`} className="app-btn app-btn-primary app-btn-lg">
              Try again
            </Link>
          )}
          <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
            Browse games
          </Link>
        </div>
      </div>
    </div>
  );
}

function RecapView({ recap }: { recap: MatchRecap }) {
  const game = getGame(recap.gameSlug);
  const gameName = game?.name ?? "CHAOS CLUB";
  const gameAccent = game?.accentHex ?? "#9270ff";
  const winners = recapWinners(recap.standings);
  const tied = winners.length > 1;
  const headline = recapHeadline(recap);
  const roundLeader = [...recap.standings].sort((a, b) => b.roundWins - a.roundWins)[0];
  const metaParts = [
    gameName,
    `${recap.roundsPlayed} ${recap.roundsPlayed === 1 ? "round" : "rounds"}`,
    formatRecapDuration(recap.durationMs),
    formatRecapDate(recap.finishedAt),
  ].filter((part): part is string => Boolean(part));

  return (
    <div className="app-page recap-page">
      <section className="recap-hero" aria-labelledby="recap-title">
        <span className="play-trophy">
          <Trophy aria-hidden="true" className="size-7" />
        </span>
        <p className="app-eyebrow">
          <span aria-hidden="true" className="app-eyebrow-dot" />
          MATCH RECAP · ROOM {recap.code}
        </p>
        <h1 id="recap-title" className="recap-title">
          {headline}
        </h1>
        <p className="recap-hero-meta">
          <span
            aria-hidden="true"
            className="recap-game-dot"
            style={{ backgroundColor: gameAccent }}
          />
          {metaParts.join(" · ")}
        </p>

        {(recap.winner || (roundLeader && roundLeader.roundWins > 0) || recap.highlight) && (
          <div className="play-awards">
            {recap.winner && (
              <span className="play-award">
                <Trophy aria-hidden="true" className="size-3.5" />
                Top score · {recap.winner.score} pts
              </span>
            )}
            {roundLeader && roundLeader.roundWins > 0 && (
              <span className="play-award">
                <Crown aria-hidden="true" className="size-3.5" />
                {roundLeader.nickname} · {roundLeader.roundWins}{" "}
                {roundLeader.roundWins === 1 ? "round win" : "round wins"}
              </span>
            )}
            {recap.highlight && (
              <span className="play-award">
                <Flame aria-hidden="true" className="size-3.5" />
                Round {recap.highlight.roundNumber} · {recap.highlight.nickname} dropped{" "}
                {recap.highlight.points}
              </span>
            )}
          </div>
        )}

        {recap.crew && (
          <Link href={`/crews/${recap.crew.code}`} className="room-crew-chip">
            <Avatar
              name={recap.crew.name}
              index={avatarIndex(recap.crew.emblem)}
              size="sm"
            />
            <span className="room-crew-chip-body">
              <span className="room-crew-chip-label">CREW MATCH</span>
              <span className="room-crew-chip-name">
                {recap.crew.name} · {recap.crew.code}
              </span>
            </span>
          </Link>
        )}

        <RecapActions code={recap.code} gameName={gameName} headline={headline} />
      </section>

      <div className="recap-grid">
        <section className="recap-panel" aria-labelledby="recap-standings-title">
          <div className="recap-panel-head">
            <div>
              <p className="app-eyebrow">FINAL STANDINGS</p>
              <h2 id="recap-standings-title" className="recap-panel-title">
                How room {recap.code} finished.
              </h2>
            </div>
            <span className="app-chip">
              {recap.standings.length} {recap.standings.length === 1 ? "player" : "players"}
            </span>
          </div>

          {recap.standings.length === 0 ? (
            <p className="recap-empty">No standings were recorded for this room.</p>
          ) : (
            <ol className="play-final-list recap-standings">
              {recap.standings.map((standing) => (
                <li
                  key={`${standing.place}-${standing.nickname}`}
                  className={cn(standing.place === 1 && "is-champion")}
                >
                  <span className="play-rank">{String(standing.place).padStart(2, "0")}</span>
                  <Avatar
                    name={standing.nickname}
                    index={avatarIndex(standing.avatar)}
                    size="md"
                  />
                  <span className="play-final-name">
                    {standing.nickname}
                    {standing.isHost && (
                      <span className="room-tag room-tag--host">
                        <Crown aria-hidden="true" className="size-3" />
                        Host
                      </span>
                    )}
                    {tied && standing.score === winners[0]?.score && (
                      <span className="room-tag">Tied</span>
                    )}
                  </span>
                  <span className="play-final-wins">
                    {standing.roundWins}{" "}
                    {standing.roundWins === 1 ? "round win" : "round wins"}
                  </span>
                  <span className="play-final-score">{standing.score} pts</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="recap-side">
          {recap.highlight && (
            <section className="recap-panel recap-highlight">
              <p className="app-eyebrow">MOMENT OF THE MATCH</p>
              <h2 className="recap-panel-title">
                Round {recap.highlight.roundNumber}, {recap.highlight.nickname} went off.
              </h2>
              <p className="recap-copy">
                {recap.highlight.points} points in a single round — the biggest haul of the
                match.
              </p>
            </section>
          )}

          {recap.crew && (
            <section className="recap-panel">
              <p className="app-eyebrow">CREW MATCH</p>
              <div className="recap-crew-line">
                <Avatar
                  name={recap.crew.name}
                  index={avatarIndex(recap.crew.emblem)}
                  size="md"
                />
                <div>
                  <h2 className="recap-panel-title">{recap.crew.name}</h2>
                  <p className="recap-copy recap-copy-tight">
                    This match counts on the crew board for code {recap.crew.code}.
                  </p>
                </div>
              </div>
              <div className="app-page-actions recap-panel-actions">
                <Link
                  href={`/leaderboard?crew=${recap.crew.code}`}
                  className="app-btn app-btn-primary"
                >
                  Open crew board
                </Link>
                <Link href={`/crews/${recap.crew.code}`} className="app-btn app-btn-ghost">
                  Crew sheet
                </Link>
              </div>
            </section>
          )}

          <section className="recap-panel">
            <p className="app-eyebrow">NEXT ROOM</p>
            <h2 className="recap-panel-title">Run it back with your group.</h2>
            <p className="recap-copy">
              Host a new room, send the six-character code and let the server keep score.
            </p>
            <div className="app-page-actions recap-panel-actions">
              <Link
                href={`/create-room?game=${recap.gameSlug}`}
                className="app-btn app-btn-primary"
              >
                Host a room
              </Link>
              <Link href="/join" className="app-btn app-btn-ghost">
                Join with a code
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default async function ResultsPage({ params }: ResultsPageProps) {
  const code = readCode((await params).code);
  if (!code) notFound();

  let recap: MatchRecap | null = null;
  let failure: "unfinished" | "error" | null = null;

  try {
    recap = await getMatchRecap(code);
  } catch (error) {
    if (error instanceof RoomApiError && error.code === "ROOM_NOT_FOUND") {
      notFound();
    }
    failure =
      error instanceof RoomApiError && error.code === "MATCH_NOT_FINISHED"
        ? "unfinished"
        : "error";
  }

  if (failure || !recap) {
    return <RecapUnavailable code={code} mode={failure ?? "error"} />;
  }

  return <RecapView recap={recap} />;
}
