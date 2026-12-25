import type { Metadata } from "next";

import { JoinRoomForm } from "@/components/app/JoinRoomForm";
import { PageHero } from "@/components/app/PageHero";
import { BootLoader } from "@/components/boot/BootLoader";
import { T } from "@/i18n/T";

export const metadata: Metadata = {
  title: "Join a room",
  description: "Enter a six-character CHAOS CLUB room code and join your group chat's game.",
};

export default function JoinPage() {
  return (
    <div className="app-page">
      <BootLoader variant="mini" />
      <PageHero
        eyebrow={<T k="joinPage.eyebrow" />}
        title={
          <>
            <T k="joinPage.titleLine1" />
            <br />
            <span className="app-accent">
              <T k="joinPage.titleLine2" />
            </span>
          </>
        }
        copy={<T k="joinPage.copy" />}
      />

      <JoinRoomForm />
    </div>
  );
}
