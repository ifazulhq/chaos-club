import type { Metadata } from "next";

import { CreateRoomForm } from "@/components/app/CreateRoomForm";
import { PageHero } from "@/components/app/PageHero";
import { T } from "@/i18n/T";

export const metadata: Metadata = {
  title: "Create a room",
  description:
    "Pick a game, set the player limit and open a CHAOS CLUB room for your group chat.",
};

export default function CreateRoomPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow={<T k="createRoomPage.eyebrow" />}
        title={
          <>
            <T k="createRoomPage.titleLine1" />
            <br />
            <span className="app-accent">
              <T k="createRoomPage.titleLine2" />
            </span>
          </>
        }
        copy={<T k="createRoomPage.copy" />}
      />

      <CreateRoomForm />
    </div>
  );
}
