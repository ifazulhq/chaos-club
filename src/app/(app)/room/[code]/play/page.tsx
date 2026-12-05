import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PlayRoom } from "@/components/play/PlayRoom";
import { hasSupabaseServerEnv } from "@/lib/env";
import { readGuest } from "@/lib/guest";
import { getRoomGate, getRoomSnapshot } from "@/lib/rooms/service";
import type { RoomGate as RoomGateValue, RoomSnapshot } from "@/lib/rooms/types";

type PlayPageProps = {
  params: Promise<{ code: string }>;
};

export const instant = false;

function readCode(value: string) {
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export async function generateMetadata({ params }: PlayPageProps): Promise<Metadata> {
  const code = readCode((await params).code);
  return {
    title: code ? `Playing ${code}` : "Match not found",
    robots: { index: false, follow: false },
  };
}

function PlayUnavailable({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="app-page play-page">
      <div className="room-closed">
        <p className="app-eyebrow">MATCH UNAVAILABLE</p>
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

export default async function PlayPage({ params }: PlayPageProps) {
  const code = readCode((await params).code);
  if (!code) notFound();

  if (!hasSupabaseServerEnv()) {
    return (
      <PlayUnavailable
        title="Matches aren't live yet."
        copy="The game server isn't connected in this environment."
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
      <PlayUnavailable
        title="The room server didn't answer."
        copy="Something stalled between the app and the database. Refresh in a moment."
      />
    );
  }

  if (!gate) notFound();
  if (!gate.isMember) redirect(`/room/${code}`);

  let snapshot: RoomSnapshot | null = null;
  try {
    snapshot = await getRoomSnapshot(gate.id, guest.id);
  } catch {
    snapshot = null;
  }

  if (!snapshot) {
    return (
      <PlayUnavailable
        title="We couldn't load this match."
        copy="Your seat is still safe. Head back and open the room again."
      />
    );
  }

  if (snapshot.room.status === "WAITING") redirect(`/room/${code}`);

  return <PlayRoom initialSnapshot={snapshot} />;
}
