"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

import { AvatarPicker } from "@/components/app/AvatarPicker";
import { Avatar } from "@/components/ui/Avatar";
import { avatarIndex, type AvatarId } from "@/config/avatars";
import { useT } from "@/i18n/LocaleProvider";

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
  const t = useT();

  return (
    <div className="app-identity">
      <div className="app-identity-preview">
        <Avatar name={nickname || "?"} index={avatarIndex(avatar)} size="lg" />
        <div>
          <p className="app-eyebrow">{t("identity.eyebrow")}</p>
          <p className="app-identity-name">{nickname.trim() || t("identity.pickName")}</p>
          <p className="app-hint">{t("identity.hint")}</p>
        </div>
      </div>

      <div className="app-field">
        <label className="app-label" htmlFor="nickname">
          {t("identity.nickname")}
        </label>
        <input
          id="nickname"
          className="app-input"
          placeholder={t("identity.nicknamePlaceholder")}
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
        <span className="app-label">{t("identity.avatarColor")}</span>
        <AvatarPicker value={avatar} onChange={onAvatarChange} />
        <p className="app-hint">{t("identity.avatarHint")}</p>
      </div>
    </div>
  );
}
