import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { RoomLobby } from "@/components/room/RoomLobby";
import { RoomGate } from "@/components/room/RoomGate";
import { hasSupabaseServerEnv } from "@/lib/env";
import { readGuest } from "@/lib/guest";
import { getRoomGate, getRoomSnapshot } from "@/lib/rooms/service";
import type { RoomGate as RoomGateValue, RoomSnapshot } from "@/lib/rooms/types";

type RoomPageProps = {
  params: Promise<{ code: string }>;
};

export const instant = false;

function readCode(value: string) {
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const code = readCode((await params).code);
  return {
    title: code ? `Room ${code}` : "Room not found",
    robots: { index: false, follow: false },
  };
}

function RoomUnavailable({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="app-page room-page">
      <div className="room-closed">
        <p className="app-eyebrow">ROOM UNAVAILABLE</p>
        <h1 className="app-page-title">{title}</h1>
        <p className="app-lede">{copy}</p>
        <div className="app-page-actions">
          <Link href="/games" className="app-btn app-btn-primary app-btn-lg">
            Browse games
          </Link>
          <Link href="/join" className="app-btn app-btn-ghost app-btn-lg">
            Join with a code
          </Link>
        </div>
      </div>
    </div>
  );
}

export default async function RoomPage({ params }: RoomPageProps) {
  const code = readCode((await params).code);
  if (!code) notFound();

  if (!hasSupabaseServerEnv()) {
    return (
      <RoomUnavailable
        title="Rooms aren't live yet."
        copy="The game server isn't connected in this environment. Your guest profile still works."
      />
    );
  }

  const guest = await readGuest();
  if (!guest) redirect(`/join?code=${code}`);

  let gate: RoomGateValue | null;
  try {
    gate = await getRoomGate(code, guest.id);
  } catch {
    return (
      <RoomUnavailable
        title="The room server didn't answer."
        copy="Something stalled between the app and the database. Refresh in a moment."
      />
    );
  }

  if (!gate) notFound();

  if (!gate.isMember) {
    return <RoomGate gate={gate} />;
  }

  let snapshot: RoomSnapshot | null = null;
  try {
    snapshot = await getRoomSnapshot(gate.id, guest.id);
  } catch {
    snapshot = null;
  }

  if (!snapshot) {
    return (
      <RoomUnavailable
        title="We couldn't load this room."
        copy="Your seat is still safe. Head back and open the room again."
      />
    );
  }

  return <RoomLobby initialSnapshot={snapshot} />;
}
