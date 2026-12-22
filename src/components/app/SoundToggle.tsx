"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { useT } from "@/i18n/LocaleProvider";
import { isSoundEnabled, setSoundEnabled, subscribeSound, unlockAudio } from "@/lib/sound";

const serverSnapshot = () => false;

export function SoundToggle() {
  const t = useT();
  const enabled = useSyncExternalStore(subscribeSound, isSoundEnabled, serverSnapshot);

  useEffect(() => {
    if (!enabled) return;
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [enabled]);

  const label = enabled ? t("sound.mute") : t("sound.enable");

  return (
    <button
      type="button"
      className="app-icon-btn"
      aria-pressed={enabled}
      aria-label={label}
      title={label}
      onClick={() => setSoundEnabled(!enabled)}
    >
      {enabled ? (
        <Volume2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
      ) : (
        <VolumeX aria-hidden="true" className="size-4" strokeWidth={1.8} />
      )}
    </button>
  );
}