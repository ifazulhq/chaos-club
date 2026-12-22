"use client";

import { Check } from "lucide-react";

import { AVATARS, type AvatarId } from "@/config/avatars";
import { useT } from "@/i18n/LocaleProvider";

export function AvatarPicker({
  value,
  onChange,
}: {
  value: AvatarId;
  onChange: (avatar: AvatarId) => void;
}) {
  const t = useT();

  return (
    <div className="app-avatar-picker" role="radiogroup" aria-label={t("identity.avatarColor")}>
      {AVATARS.map((avatar) => {
        const selected = avatar.id === value;
        return (
          <button
            key={avatar.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={avatar.label}
            title={avatar.label}
            className="app-avatar-option"
            data-selected={selected}
            style={{ backgroundImage: avatar.gradient }}
            onClick={() => onChange(avatar.id)}
          >
            {selected && <Check aria-hidden="true" className="size-4" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}
