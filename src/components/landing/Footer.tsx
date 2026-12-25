"use client";

import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";
import { SOCIAL_LINKS } from "@/config/site";
import { GAME_COUNT_WORD } from "@/games/registry";
import { useT } from "@/i18n/LocaleProvider";

export function Footer() {
  const t = useT();

  return (
    <footer className="footer relative">
      <div className="container-page">
        <div className="footer-grid">
          <div className="footer-brand">
            <BrandMark />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
              {t("footer.about", { count: GAME_COUNT_WORD })}
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[0.7rem] tracking-wide text-muted">
              <span className="live-dot" aria-hidden="true" />
              {t("footer.badge")}
            </p>
          </div>

          <nav aria-label={t("footer.explore")} className="footer-col">
            <p className="footer-heading">{t("footer.explore")}</p>
            <a href="#games">{t("footer.explore.games")}</a>
            <a href="#how-it-works">{t("footer.explore.how")}</a>
            <a href="#competition">{t("footer.explore.competition")}</a>
            <a href="#start">{t("footer.explore.start")}</a>
          </nav>

          <nav aria-label={t("footer.rooms")} className="footer-col">
            <p className="footer-heading">{t("footer.rooms")}</p>
            <Link href="/create-room">{t("footer.rooms.create")}</Link>
            <Link href="/join">{t("footer.rooms.join")}</Link>
            <a href="#how-it-works">{t("footer.rooms.invite")}</a>
          </nav>

          <nav aria-label={t("footer.elsewhere")} className="footer-col">
            <p className="footer-heading">{t("footer.elsewhere")}</p>
            {SOCIAL_LINKS.filter((link) => link.href).map((link) => (
              <a
                key={link.label}
                href={link.href ?? "#"}
                target="_blank"
                rel="noreferrer"
              >
                {link.label}
              </a>
            ))}
            <a href="#top">{t("footer.backToTop")}</a>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>{t("footer.copyright")}</p>
          <p>{t("footer.built")}</p>
        </div>
      </div>
    </footer>
  );
}
