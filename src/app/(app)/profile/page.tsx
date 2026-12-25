import type { Metadata } from "next";
import Link from "next/link";

import { PageHero } from "@/components/app/PageHero";
import { ProfilePanel } from "@/components/app/ProfilePanel";
import { T } from "@/i18n/T";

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
        eyebrow={<T k="profilePage.eyebrow" />}
        title={
          <>
            <T k="profilePage.titleLine1" />
            <br />
            <span className="app-accent">
              <T k="profilePage.titleLine2" />
            </span>
          </>
        }
        copy={<T k="profilePage.copy" />}
      >
        <Link href="/recover" className="app-btn app-btn-ghost">
          <T k="profilePage.recover" />
        </Link>
        <Link href="/create-room" className="app-btn app-btn-primary">
          <T k="common.createRoom" />
        </Link>
      </PageHero>

      <ProfilePanel />
    </div>
  );
}