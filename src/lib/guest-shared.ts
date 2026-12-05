import type { AvatarId } from "@/config/avatars";

export type Guest = {
  id: string;
  nickname: string;
  avatar: AvatarId;
  createdAt: number;
};

export type GuestProfileInput = {
  nickname: string;
  avatar: AvatarId;
};

export type GuestSaveResult =
  | { ok: true; guest: Guest }
  | { ok: false; error: string };
