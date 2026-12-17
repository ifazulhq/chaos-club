import type { Metadata } from "next";

import { JoinRoomForm } from "@/components/app/JoinRoomForm";
import { PageHero } from "@/components/app/PageHero";
import { BootLoader } from "@/components/boot/BootLoader";

export const metadata: Metadata = {
  title: "Join a room",
  description: "Enter a six-character CHAOS CLUB room code and join your group chat's game.",
};

export default function JoinPage() {
  return (
    <div className="app-page">
      <BootLoader variant="mini" />
      <PageHero
        eyebrow="GOT A CODE?"
        title={
          <>
            One code.
            <br />
            <span className="app-accent">Straight in.</span>
          </>
        }
        copy="Six characters, a nickname and you are in the lobby. Your guest profile is remembered in this browser — no account required."
      />

      <JoinRoomForm />
    </div>
  );
}
