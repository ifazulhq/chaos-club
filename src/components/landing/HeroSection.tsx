"use client";

import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import Link from "next/link";

import { Magnetic } from "@/components/animations/Magnetic";
import { useBootReady } from "@/components/boot/useBootReady";
import { FloatingElements } from "@/components/landing/FloatingElements";
import { FlowField } from "@/components/landing/FlowField";
import { ScrollIndicator } from "@/components/landing/ScrollIndicator";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GAME_COUNT_WORD } from "@/games/registry";
import { useT } from "@/i18n/LocaleProvider";
import { CHAOS_EASE } from "@/lib/motion";

const headlineContainer = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.075, delayChildren: 0.1 },
  },
};

const wordVariant = {
  hidden: { y: "118%", rotate: 3 },
  show: {
    y: "0%",
    rotate: 0,
    transition: { duration: 0.95, ease: CHAOS_EASE },
  },
};

function Word({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className="hero-word-mask">
      <motion.span variants={wordVariant} className={`hero-word ${className ?? ""}`}>
        {children}
      </motion.span>
    </span>
  );
}

export function HeroSection() {
  const bootReady = useBootReady();
  const t = useT();

  return (
    <section id="top" className="hero relative isolate">
      <div className="hero-atmosphere" aria-hidden="true" />
      <FlowField />
      <div className="hero-gridlines" aria-hidden="true" />
      <div className="hero-particles" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, index) => (
          <span key={index} />
        ))}
      </div>

      <div className="container-page relative z-10 flex min-h-svh flex-col justify-center pb-20 pt-28 sm:pb-16 sm:pt-32">
        <div className="hero-badge">
          <span className="live-dot" aria-hidden="true" />
          <span>{t("hero.badge", { count: GAME_COUNT_WORD })}</span>
        </div>

        <motion.h1
          className="hero-type mt-6 sm:mt-8"
          aria-label={t("hero.headlineAria")}
          variants={headlineContainer}
          initial="hidden"
          animate={bootReady ? "show" : "hidden"}
        >
          <span className="hero-line">
            <Word>{t("hero.word.your")}</Word>
            <Word className="hero-word--violet">{t("hero.word.friends")}</Word>
          </span>
          <span className="hero-line">
            <Word>{t("hero.word.your")}</Word>
            <Word className="hero-word--coral">{t("hero.word.rules")}</Word>
          </span>
          <span className="hero-line">
            <Word>{t("hero.word.your")}</Word>
            <Word className="hero-word--chaos">{t("hero.word.chaos")}</Word>
          </span>
          <span className="hero-spark" aria-hidden="true">
            <Sparkles className="size-full" strokeWidth={1.4} />
          </span>
        </motion.h1>

        <div className="mt-8 grid items-end gap-10 sm:mt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div className="max-w-xl">
            <p className="text-[0.98rem] leading-relaxed text-muted sm:text-[1.08rem]">
              {t("hero.sub")}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Magnetic>
                <ButtonLink href="/create-room" size="large">
                  {t("hero.ctaCreate")}
                </ButtonLink>
              </Magnetic>
              <Magnetic strength={6}>
                <ButtonLink href="/join" variant="ghost" size="large" icon={false}>
                  {t("hero.ctaJoin")}
                  <span aria-hidden="true" className="ml-1 text-highlight">
                    →
                  </span>
                </ButtonLink>
              </Magnetic>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted/90">
              <span>{t("hero.fact.noSignup")}</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-muted/50" />
              <span>{t("hero.fact.rooms")}</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-muted/50" />
              <span>{t("hero.fact.phones")}</span>
            </p>

            <Link
              href="/arcade"
              className="group mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-paper/[0.03] px-4 py-2 font-display text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-paper transition-colors hover:border-primary-soft/60 hover:bg-primary/10"
            >
              <Sparkles
                aria-hidden="true"
                className="size-3.5 text-highlight"
                strokeWidth={1.6}
              />
              <span>{t("hero.arcade")}</span>
              <span
                aria-hidden="true"
                className="text-highlight transition-transform group-hover:translate-x-0.5"
              >
                →
              </span>
            </Link>
          </div>

          <div className="hidden lg:block">
            <FloatingElements />
          </div>
        </div>

        <div className="mt-10 lg:hidden">
          <FloatingElements compact />
        </div>
      </div>

      <ScrollIndicator />
    </section>
  );
}
