import type { Metadata } from "next";
import Link from "next/link";

import { CrewsPanel } from "@/components/app/CrewsPanel";
import { PageHero } from "@/components/app/PageHero";
import { T } from "@/i18n/T";

export const metadata: Metadata = {
  title: "Crews",
  description:
    "Start a CHAOS CLUB crew, share its six-character code and keep a shared leaderboard for the group chat you actually play with.",
  robots: { index: false, follow: true },
};

export default function CrewsPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow={<T k="crewsPage.eyebrow" />}
        title={
          <>
            <T k="crewsPage.titleLine1" />
            <br />
            <span className="app-accent">
              <T k="crewsPage.titleLine2" />
            </span>
          </>
        }
        copy={<T k="crewsPage.copy" />}
      >
        <Link href="/leaderboard" className="app-btn app-btn-ghost">
          <T k="crewsPage.global" />
        </Link>
        <Link href="/create-room" className="app-btn app-btn-primary">
          <T k="crewsPage.host" />
        </Link>
      </PageHero>

      <CrewsPanel />
    </div>
  );
}
