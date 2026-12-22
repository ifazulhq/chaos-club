"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { CHAOS_EASE } from "@/lib/motion";
import { useT } from "@/i18n/LocaleProvider";
import type { MessageKey } from "@/i18n/messages";
import { cn } from "@/lib/utils";

const LINKS: readonly { id: string; key: MessageKey }[] = [
  { id: "games", key: "nav.games" },
  { id: "how-it-works", key: "nav.howItWorks" },
  { id: "competition", key: "nav.competition" },
];

export function Navbar() {
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("");

  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sections = LINKS.map((link) => document.getElementById(link.id)).filter(
      (node): node is HTMLElement => Boolean(node),
    );

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLAnchorElement>("a[href]")
        ?.focus({ preventScroll: true });
    }, 60);

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  function trapFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;

    const nodes = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      ),
    ).filter((node) => node.offsetParent !== null);

    if (!nodes.length) return;

    const first = nodes[0];
    const last = nodes[nodes.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <header
        className={cn(
          "nav-shell fixed inset-x-0 top-0 z-50",
          scrolled && "nav-shell--scrolled",
          open && "nav-shell--open",
        )}
      >
        <div className="container-page flex h-[4.5rem] items-center justify-between gap-5">
          <BrandMark />

          <nav
            aria-label={t("nav.primary")}
            className="hidden items-center gap-1 lg:flex"
          >
            {LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                aria-current={active === link.id ? "true" : undefined}
                className={cn("nav-link", active === link.id && "is-active")}
              >
                {t(link.key)}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <Link href="/join" className="btn btn-ghost nav-cta">
              {t("nav.joinRoom")}
            </Link>
            <LanguageToggle />
            <Link href="/create-room" className="btn btn-primary nav-cta">
              {t("nav.createRoom")}
            </Link>
          </div>

          <button
            ref={toggleRef}
            type="button"
            className="icon-button lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("nav.menuLabel")}
            className="mobile-menu fixed inset-0 z-40 lg:hidden"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: CHAOS_EASE }}
            onKeyDown={trapFocus}
          >
            <div className="absolute inset-0 bg-ink/95 backdrop-blur-2xl" />
            <div className="mobile-menu-grid absolute inset-0" aria-hidden="true" />

            <div className="relative flex h-svh flex-col px-5 pb-8 pt-24">
              <nav aria-label={t("nav.mobile")} className="mt-6 flex flex-col">
                {LINKS.map((link, index) => (
                  <motion.a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={() => setOpen(false)}
                    initial={reduce ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.42,
                      delay: 0.05 + index * 0.06,
                      ease: CHAOS_EASE,
                    }}
                    className="mobile-menu-link group flex items-baseline justify-between border-b border-line py-5"
                  >
                    <span className="font-display text-4xl font-bold uppercase tracking-[-0.04em]">
                      {t(link.key)}
                    </span>
                    <span className="font-display text-xs text-muted">
                      0{index + 1}
                    </span>
                  </motion.a>
                ))}
              </nav>

              <div className="mt-auto grid gap-3 pt-10">
                <div className="mb-2 flex justify-center">
                  <LanguageToggle />
                </div>
                <Link
                  href="/create-room"
                  className="btn btn-primary btn-large w-full"
                >
                  {t("common.createRoom")}
                </Link>
                <Link
                  href="/join"
                  className="btn btn-ghost btn-large w-full"
                >
                  {t("common.joinWithCode")}
                </Link>
                <p className="pt-2 text-center text-xs leading-relaxed text-muted">
                  {t("nav.mobileNote")}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
