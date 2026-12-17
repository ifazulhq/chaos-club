import type { Metadata } from "next";
import Link from "next/link";

import { PageHero } from "@/components/app/PageHero";
import { ProfilePanel } from "@/components/app/ProfilePanel";

export const metadata: Metadata = {
  title: "Your profile",
  description:
    "Your CHAOS CLUB guest, lifetime scores, match history and the recovery key that keeps them on any device.",
  robots: { index: false, follow: true },
};

export default function ProfilePage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow="YOUR CORNER"
        title={
          <>
            The name the room
            <br />
            <span className="app-accent">remembers.</span>
          </>
        }
        copy="No email, no password. Your guest lives in this browser — until you save a recovery key, and then it lives wherever you take it."
      >
        <Link href="/recover" className="app-btn app-btn-ghost">
          Recover with a key
        </Link>
        <Link href="/create-room" className="app-btn app-btn-primary">
          Create a room
        </Link>
      </PageHero>

      <ProfilePanel />
    </div>
  );
}