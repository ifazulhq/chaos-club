import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";
import { SOCIAL_LINKS } from "@/config/site";
import { GAME_COUNT_WORD } from "@/games/registry";

export function Footer() {
  return (
    <footer className="footer relative">
      <div className="container-page">
        <div className="footer-grid">
          <div className="footer-brand">
            <BrandMark />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
              The group chat, weaponised. {GAME_COUNT_WORD} social games, one room code and
              absolutely no chill.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[0.7rem] tracking-wide text-muted">
              <span className="live-dot" aria-hidden="true" />
              Built for the group chat
            </p>
          </div>

          <nav aria-label="Explore" className="footer-col">
            <p className="footer-heading">Explore</p>
            <a href="#games">Games</a>
            <a href="#how-it-works">How it works</a>
            <a href="#competition">The competition</a>
            <a href="#start">Start the chaos</a>
          </nav>

          <nav aria-label="Rooms" className="footer-col">
            <p className="footer-heading">Rooms</p>
            <Link href="/create-room">Create a room</Link>
            <Link href="/join">Join with a code</Link>
            <a href="#how-it-works">Invite friends</a>
          </nav>

          <nav aria-label="Elsewhere" className="footer-col">
            <p className="footer-heading">Elsewhere</p>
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
            <a href="#top">Back to top ↑</a>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>© 2026 CHAOS CLUB. All chaos reserved.</p>
          <p>Made for the group chat · Built with Next.js + Supabase</p>
        </div>
      </div>
    </footer>
  );
}
