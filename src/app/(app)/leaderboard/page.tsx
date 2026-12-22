import type { Metadata } from "next";
import Link from "next/link";

import { LeaderboardPanel } from "@/components/app/LeaderboardPanel";
import { PageHero } from "@/components/app/PageHero";

type LeaderboardPageProps = {
  searchParams: Promise<{ crew?: string | string[] }>;
};

export const instant = false;

export const metadata: Metadata = {
  title: "Leaderboard",
  description:
    "The CHAOS CLUB global leaderboard and crew boards: points, wins and favourite games from finished server-counted matches.",
  robots: { index: false, follow: true },
};

function readCrewParam(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export default async function LeaderboardPage({ searchParams }: LeaderboardPageProps) {
  const { crew } = await searchParams;
  const crewCode = readCrewParam(crew);

  return (
    <div className="app-page">
      <PageHero
        eyebrow="LEADERBOARD"
        title={
          <>
            Every finished room
            <br />
            <span className="app-accent">counts here.</span>
          </>
        }
        copy="Server-counted points from finished matches across CHAOS CLUB. Switch to a crew board to see how your group stacks up on its own."
      >
        <Link href="/crews" className="app-btn app-btn-ghost">
          Your crews
        </Link>
        <Link href="/create-room" className="app-btn app-btn-primary">
          Create a room
        </Link>
      </PageHero>

      <LeaderboardPanel crewCode={crewCode} />
    </div>
  );
}
