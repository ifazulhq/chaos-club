"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";

import { useGuest } from "@/components/app/GuestProvider";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex } from "@/config/avatars";
import { useT } from "@/i18n/LocaleProvider";

export function GuestChip() {
  const { guest, loading } = useGuest();
  const t = useT();

  if (loading) {
    return <span className="app-guest-chip app-guest-chip--loading" aria-hidden="true" />;
  }

  if (!guest) {
    return (
      <Link
        href="/join"
        className="app-guest-chip"
        aria-label={t("guestChip.setNickname")}
        title={t("guestChip.setNickname")}
      >
        <UserRound aria-hidden="true" className="size-4" strokeWidth={1.8} />
      </Link>
    );
  }

  return (
    <Link
      href="/profile"
      className="app-guest-chip"
      title={t("guestChip.playingAs", { name: guest.nickname })}
      aria-label={t("guestChip.playingAs", { name: guest.nickname })}
    >
      <Avatar name={guest.nickname} index={avatarIndex(guest.avatar)} size="sm" />
      <span className="app-guest-name">{guest.nickname}</span>
    </Link>
  );
}
