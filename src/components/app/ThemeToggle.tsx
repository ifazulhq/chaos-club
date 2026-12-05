"use client";

import { Moon, Sun } from "lucide-react";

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
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="app-icon-btn"
      aria-label="Toggle color theme"
      title="Toggle color theme"
    >
      <Sun aria-hidden="true" className="theme-sun size-4" strokeWidth={1.8} />
      <Moon aria-hidden="true" className="theme-moon size-4" strokeWidth={1.8} />
    </button>
  );
}
