"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";

import { useGuest } from "@/components/app/GuestProvider";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";

export function GuestChip() {
  const { guest, loading } = useGuest();

  if (loading) {
    return <span className="app-guest-chip app-guest-chip--loading" aria-hidden="true" />;
  }

  if (!guest) {
    return (
      <Link
        href="/join"
        className="app-guest-chip"
        aria-label="Set your guest nickname"
        title="Set your guest nickname"
      >
        <UserRound aria-hidden="true" className="size-4" strokeWidth={1.8} />
      </Link>
    );
  }

  return (
    <Link
      href="/profile"
      className="app-guest-chip"
      title={`Playing as ${guest.nickname} — open your profile`}
      aria-label={`Playing as ${guest.nickname} — open your profile`}
    >
      <Avatar name={guest.nickname} index={avatarIndex(guest.avatar)} size="sm" />
      <span className="app-guest-name">{guest.nickname}</span>
    </Link>
  );
}
