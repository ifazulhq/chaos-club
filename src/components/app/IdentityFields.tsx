"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

import { AvatarPicker } from "@/components/app/AvatarPicker";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex, type AvatarId } from "@/config/avatars";

type IdentityFieldsProps = {
  nicknameField: UseFormRegisterReturn;
  nicknameError?: string;
  nickname: string;
  avatar: AvatarId;
  onAvatarChange: (avatar: AvatarId) => void;
};

export function IdentityFields({
  nicknameField,
  nicknameError,
  nickname,
  avatar,
  onAvatarChange,
}: IdentityFieldsProps) {
  return (
    <div className="app-identity">
      <div className="app-identity-preview">
        <Avatar name={nickname || "?"} index={avatarIndex(avatar)} size="lg" />
        <div>
          <p className="app-eyebrow">Your guest</p>
          <p className="app-identity-name">{nickname.trim() || "Pick a name"}</p>
          <p className="app-hint">No account. Just a name the room can call you.</p>
        </div>
      </div>

      <div className="app-field">
        <label className="app-label" htmlFor="nickname">
          Nickname
        </label>
        <input
          id="nickname"
          className="app-input"
          placeholder="e.g. Nova"
          autoComplete="nickname"
          maxLength={16}
          aria-invalid={Boolean(nicknameError)}
          aria-describedby={nicknameError ? "nickname-error" : undefined}
          {...nicknameField}
        />
        {nicknameError && (
          <p id="nickname-error" className="app-error-text">
            {nicknameError}
          </p>
        )}
      </div>

      <div className="app-field">
        <span className="app-label">Avatar color</span>
        <AvatarPicker value={avatar} onChange={onAvatarChange} />
        <p className="app-hint">Your initials do the rest.</p>
      </div>
    </div>
  );
}
