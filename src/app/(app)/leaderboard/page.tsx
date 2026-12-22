import type { Metadata } from "next";
import Link from "next/link";

import { LeaderboardPanel } from "@/components/app/LeaderboardPanel";
import { PageHero } from "@/components/app/PageHero";
import { T } from "@/i18n/T";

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
        eyebrow={<T k="leaderboardPage.eyebrow" />}
        title={
          <>
            <T k="leaderboardPage.titleLine1" />
            <br />
            <span className="app-accent">
              <T k="leaderboardPage.titleLine2" />
            </span>
          </>
        }
        copy={<T k="leaderboardPage.copy" />}
      >
        <Link href="/crews" className="app-btn app-btn-ghost">
          <T k="leaderboardPage.crews" />
        </Link>
        <Link href="/create-room" className="app-btn app-btn-primary">
          <T k="common.createRoom" />
        </Link>
      </PageHero>

      <LeaderboardPanel crewCode={crewCode} />
    </div>
  );
}
