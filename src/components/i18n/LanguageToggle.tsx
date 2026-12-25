"use client";

import { useLocale } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "en", label: "EN", name: "English" },
  { value: "bn", label: "বাং", name: "বাংলা" },
] as const;

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLocale();

  return (
    <div
      className={cn("lang-toggle", className)}
      role="group"
      aria-label={t("lang.label")}
    >
      {OPTIONS.map((option) => {
        const active = locale === option.value;
        return (
          <button
            key={option.value}
            type="button"
            lang={option.value}
            className={cn("lang-toggle-btn", active && "is-active")}
            aria-pressed={active}
            aria-label={option.name}
            onClick={() => setLocale(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
