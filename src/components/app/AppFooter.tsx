"use client";

import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";
import { useT } from "@/i18n/LocaleProvider";

export function AppFooter() {
  const t = useT();

  return (
    <footer className="app-footer">
      <div className="container-page app-footer-inner">
        <div className="app-footer-brand">
          <BrandMark compact />
          <p className="app-footer-tagline">{t("appFooter.tagline")}</p>
        </div>

        <nav className="app-footer-links" aria-label={t("appFooter.linksLabel")}>
          <Link href="/games">{t("appFooter.games")}</Link>
          <Link href="/how-to-play">{t("appFooter.howToPlay")}</Link>
          <Link href="/create-room">{t("appFooter.createRoom")}</Link>
          <Link href="/join">{t("appFooter.join")}</Link>
        </nav>

        <p className="app-footer-note">{t("footer.copyright")}</p>
      </div>
    </footer>
  );
}
