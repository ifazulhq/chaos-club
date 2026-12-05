import type { Metadata } from "next";

import { CreateRoomForm } from "@/components/app/CreateRoomForm";
import { PageHero } from "@/components/app/PageHero";

export const metadata: Metadata = {
  title: "Create a room",
  description:
    "Pick a game, set the player limit and open a CHAOS CLUB room for your group chat.",
};

export default function CreateRoomPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow="NEW ROOM"
        title={
          <>
            Build the room.
            <br />
            <span className="app-accent">Let it burn.</span>
          </>
        }
        copy="Pick the game, set the limit and claim a name. The room code is generated when you create it — then you can drop it straight into the group chat."
      />

      <CreateRoomForm />
    </div>
  );
}
