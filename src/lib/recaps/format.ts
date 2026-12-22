import type { MatchRecap, RecapStanding } from "@/lib/recaps/types";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatRecapDate(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : DATE_FORMAT.format(date);
}

export function formatRecapDuration(ms: number | null) {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return null;
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `${minutes}m` : `${minutes}m ${seconds}s`;
}

export function recapWinners(standings: readonly RecapStanding[]) {
  const top = standings[0];
  if (!top) return [];
  return standings.filter((standing) => standing.score === top.score);
}

// Plain-text sentence used for the headline on the page and the OG card.
export function recapHeadline(recap: Pick<MatchRecap, "standings">) {
  const winners = recapWinners(recap.standings);
  if (winners.length === 0) return "Match finished.";
  const names = winners.map((winner) => winner.nickname).join(" & ");
  return winners.length > 1 ? `It ends in a tie: ${names}.` : `${names} takes it.`;
}
