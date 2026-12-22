"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";

import { Reveal } from "@/components/animations/Reveal";
import { CopyRoomCode } from "@/components/landing/CopyRoomCode";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useT } from "@/i18n/LocaleProvider";
import type { MessageKey } from "@/i18n/messages";

const STEPS: readonly { index: string; label: MessageKey; title: MessageKey; copy: MessageKey }[] = [
  { index: "01", label: "how.step1.label", title: "how.step1.title", copy: "how.step1.copy" },
  { index: "02", label: "how.step2.label", title: "how.step2.title", copy: "how.step2.copy" },
  { index: "03", label: "how.step3.label", title: "how.step3.title", copy: "how.step3.copy" },
];

const QR_CELLS = new Set([
  0, 1, 2, 4, 5, 6, 7, 9, 11, 13, 14, 16, 18, 20, 21, 22, 24, 25, 26, 28, 30, 32, 33, 35, 36, 38,
  40, 41, 42, 43, 45, 47, 48,
]);

export function HowItWorks() {
  const t = useT();
  const stepsRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: stepsRef,
    offset: ["start 72%", "end 55%"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const next = value < 0.34 ? 0 : value < 0.68 ? 1 : 2;
    setActive((current) => (current === next ? current : next));
  });

  return (
    <section id="how-it-works" className="landing-section relative">
      <div className="section-glow section-glow--coral" aria-hidden="true" />

      <div className="container-page relative grid gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <SectionHeading
              eyebrow={t("how.eyebrow")}
              title={
                <>
                  {t("how.titleCreate")}
                  <br />
                  {t("how.titleInvite")}
                  <br />
                  <span className="text-highlight">{t("how.titlePlay")}</span>
                </>
              }
              description={t("how.description")}
            />
          </Reveal>

          <Reveal delay={0.12} className="mt-9 hidden lg:block">
            <ol className="how-toc" aria-label={t("how.tocLabel")}>
              {STEPS.map((step, index) => (
                <li
                  key={step.label}
                  className={active === index ? "is-active" : undefined}
                  aria-current={active === index ? "step" : undefined}
                >
                  <span className="how-toc-index">{step.index}</span>
                  <span>{t(step.label)}</span>
                  <span className="how-toc-line" aria-hidden="true" />
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.18} className="mt-10 hidden lg:block">
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {t("how.footnote")}
            </p>
          </Reveal>
        </div>

        <div ref={stepsRef} className="flex flex-col gap-5">
          {STEPS.map((step, index) => (
            <Reveal key={step.label} delay={index * 0.05} amount={0.15}>
              <article className={`step-card ${active === index ? "is-active" : ""}`}>
                <div className="step-head">
                  <span className="step-number">{step.index}</span>
                  <div>
                    <p className="step-eyebrow">{t(step.label)}</p>
                    <h3 className="step-title">{t(step.title)}</h3>
                  </div>
                </div>
                <p className="step-copy">{t(step.copy)}</p>

                {index === 0 && (
                  <div className="step-visual step-visual--create" aria-hidden="true">
                    <div className="mini-panel">
                      <div className="mini-panel-top">
                        <span>New room</span>
                        <span className="mini-pill">private</span>
                      </div>
                      <div className="mini-field">
                        <span>Game</span>
                        <strong>Would You Rather?</strong>
                      </div>
                      <div className="mini-chips">
                        <span className="is-active">WYR</span>
                        <span>MLT</span>
                        <span>GTF</span>
                        <span>Trivia</span>
                      </div>
                      <div className="mini-field">
                        <span>Players</span>
                        <strong>Up to 8</strong>
                      </div>
                      <div className="mini-cta">
                        Create room
                        <Plus className="size-3.5" />
                      </div>
                    </div>
                  </div>
                )}

                {index === 1 && (
                  <div className="step-visual step-visual--invite">
                    <CopyRoomCode />
                    <div className="invite-share" aria-hidden="true">
                      <div className="mini-qr">
                        {Array.from({ length: 49 }).map((_, cell) => (
                          <span
                            key={cell}
                            className={QR_CELLS.has(cell) ? "is-on" : undefined}
                          />
                        ))}
                      </div>
                      <div>
                        <span className="mini-label">Share anywhere</span>
                        <p className="invite-note">
                          WhatsApp, iMessage, Discord — whatever the group
                          actually uses.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {index === 2 && (
                  <div className="step-visual step-visual--play" aria-hidden="true">
                    <div className="live-round">
                      <div className="live-round-top">
                        <span className="mini-label">Round 2 / 5</span>
                        <span className="live-timer">12</span>
                      </div>
                      <p className="live-question">
                        Unlimited snacks or unlimited battery?
                      </p>
                      <div className="live-options">
                        <span className="is-picked">
                          <b>A</b> Snacks
                        </span>
                        <span>
                          <b>B</b> Battery
                        </span>
                      </div>
                      <div className="live-votes">
                        <span style={{ width: "62%" }} />
                        <span style={{ width: "38%" }} />
                      </div>
                      <div className="live-score">
                        <span className="mini-avatar mini-avatar--1">N</span>
                        <span>Nova leads</span>
                        <strong>+120</strong>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
