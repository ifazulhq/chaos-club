"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { GuestChip } from "@/components/app/GuestChip";
import { SoundToggle } from "@/components/app/SoundToggle";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { useT } from "@/i18n/LocaleProvider";
import type { MessageKey } from "@/i18n/messages";
import { cn } from "@/lib/utils";

const NAV: readonly { href: string; key: MessageKey }[] = [
  { href: "/games", key: "appHeader.nav.games" },
  { href: "/leaderboard", key: "appHeader.nav.leaderboard" },
  { href: "/crews", key: "appHeader.nav.crews" },
  { href: "/how-to-play", key: "appHeader.nav.howToPlay" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppHeader() {
  const pathname = usePathname();
  const t = useT();

  return (
    <header className="app-header">
      <div className="container-page app-header-inner">
        <BrandMark compact className="app-brand" />

        <nav className="app-nav" aria-label={t("appHeader.nav.primary")}>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn("app-nav-link", isActive(pathname, item.href) && "is-active")}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="app-header-actions">
          <GuestChip />
          <SoundToggle />
          <ThemeToggle />
          <LanguageToggle className="app-header-lang" />
          <Link href="/join" className="app-header-link">
            {t("appHeader.join")}
          </Link>
          <Link href="/create-room" className="app-btn app-btn-primary app-btn-sm">
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.2} />
            <span className="app-btn-label">{t("appHeader.createRoom")}</span>
            <span className="app-btn-label-short">{t("appHeader.createShort")}</span>
          </Link>
        </div>
      </div>

      <nav className="app-mobile-nav container-page" aria-label={t("appHeader.nav.mobile")}>
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn("app-mobile-link", isActive(pathname, item.href) && "is-active")}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
          >
            {t(item.key)}
          </Link>
        ))}
        <Link
          href="/join"
          className={cn("app-mobile-link", isActive(pathname, "/join") && "is-active")}
          aria-current={isActive(pathname, "/join") ? "page" : undefined}
        >
          {t("appHeader.joinRoom")}
        </Link>
        <LanguageToggle className="app-mobile-lang" />
      </nav>
    </header>
  );
}
