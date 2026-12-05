import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";

export function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="container-page app-footer-inner">
        <div className="app-footer-brand">
          <BrandMark compact />
          <p className="app-footer-tagline">The group chat, weaponised.</p>
        </div>

        <nav className="app-footer-links" aria-label="Footer">
          <Link href="/games">Games</Link>
          <Link href="/how-to-play">How to play</Link>
          <Link href="/create-room">Create a room</Link>
          <Link href="/join">Join with a code</Link>
        </nav>

        <p className="app-footer-note">© 2026 CHAOS CLUB. All chaos reserved.</p>
      </div>
    </footer>
  );
}
