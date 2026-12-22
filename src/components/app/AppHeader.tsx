"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { GuestChip } from "@/components/app/GuestChip";
import { SoundToggle } from "@/components/app/SoundToggle";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/games", label: "Games" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/crews", label: "Crews" },
  { href: "/how-to-play", label: "How to play" },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="app-header">
      <div className="container-page app-header-inner">
        <BrandMark compact className="app-brand" />

        <nav className="app-nav" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn("app-nav-link", isActive(pathname, item.href) && "is-active")}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="app-header-actions">
          <GuestChip />
          <SoundToggle />
          <ThemeToggle />
          <Link href="/join" className="app-header-link">
            Join
          </Link>
          <Link href="/create-room" className="app-btn app-btn-primary app-btn-sm">
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.2} />
            <span className="app-btn-label">Create room</span>
            <span className="app-btn-label-short">Create</span>
          </Link>
        </div>
      </div>

      <nav className="app-mobile-nav container-page" aria-label="Mobile">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn("app-mobile-link", isActive(pathname, item.href) && "is-active")}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
        <Link
          href="/join"
          className={cn("app-mobile-link", isActive(pathname, "/join") && "is-active")}
          aria-current={isActive(pathname, "/join") ? "page" : undefined}
        >
          Join a room
        </Link>
      </nav>
    </header>
  );
}
