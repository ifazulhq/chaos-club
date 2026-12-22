"use client";

import { Moon, Sun } from "lucide-react";

import { useT } from "@/i18n/LocaleProvider";

function toggleTheme() {
  const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const next = current === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("chaos-theme", next);
  } catch {
    // Storage can be unavailable in private mode; the theme still applies for this page.
  }
}

export function ThemeToggle() {
  const t = useT();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="app-icon-btn"
      aria-label={t("theme.toggle")}
      title={t("theme.toggle")}
    >
      <Sun aria-hidden="true" className="theme-sun size-4" strokeWidth={1.8} />
      <Moon aria-hidden="true" className="theme-moon size-4" strokeWidth={1.8} />
    </button>
  );
}
