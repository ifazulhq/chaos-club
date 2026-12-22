"use client";

import { Magnetic } from "@/components/animations/Magnetic";
import { Reveal } from "@/components/animations/Reveal";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { useT } from "@/i18n/LocaleProvider";

const MARQUEE = [
  "Would You Rather",
  "Most Likely To",
  "Guess the Friend",
  "Rapid Fire Trivia",
  "Hot Takes",
  "Superlatives",
  "Draw & Guess",
  "Chaos Roulette",
] as const;

export function FinalCTA() {
  const t = useT();

  return (
    <section id="start" className="final-cta relative isolate overflow-hidden">
      <div className="final-glow" aria-hidden="true" />
      <div className="marquee mask-fade-x" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div className="marquee-group" key={copy}>
              {MARQUEE.map((name) => (
                <span key={`${copy}-${name}`} className="marquee-item">
                  {name}
                  <span className="marquee-star">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="container-page relative py-28 text-center sm:py-36">
        <Reveal>
          <p className="section-eyebrow justify-center">
            <span aria-hidden="true" className="section-eyebrow-dot" />
            {t("final.eyebrow")}
          </p>
          <h2 className="final-title mt-6">
            {t("final.titleLead")}
            <br />
            <span className="text-gradient-chaos">{t("final.titleAccent")}</span>
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            {t("final.copy")}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Magnetic>
              <ButtonLink href="/create-room" variant="lime" size="large">
                {t("final.cta")}
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="/join" variant="ghost" size="large" icon={false}>
              {t("common.haveCode")}
              <span aria-hidden="true" className="ml-1 text-highlight">
                →
              </span>
            </ButtonLink>
          </div>

          <p className="mt-6 text-xs tracking-wide text-muted/80">
            {t("final.note")}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
