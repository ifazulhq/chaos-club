import type { Metadata } from "next";
import Link from "next/link";

import { CrewsPanel } from "@/components/app/CrewsPanel";
import { PageHero } from "@/components/app/PageHero";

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
        eyebrow="CREWS"
        title={
          <>
            Your group chat,
            <br />
            <span className="app-accent">on the record.</span>
          </>
        }
        copy="A crew is a six-character code and a shared board. Tag a room with your crew when you host and every finished match counts toward it."
      >
        <Link href="/leaderboard" className="app-btn app-btn-ghost">
          Global leaderboard
        </Link>
        <Link href="/create-room" className="app-btn app-btn-primary">
          Host a crew room
        </Link>
      </PageHero>

      <CrewsPanel />
    </div>
  );
}
