import { ArrowUpRight, Check, Clock3, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHero } from "@/components/app/PageHero";
import { GAMES, GAME_COUNT_WORD } from "@/games/registry";
import { T } from "@/i18n/T";
import type { MessageKey } from "@/i18n/messages";

export const metadata: Metadata = {
  title: "How to play",
  description: `Create a room, share the code and play ${GAME_COUNT_WORD.toLowerCase()} social party games. Guest-friendly, server-timed and built for phones.`,
};

const STEPS: readonly { index: string; title: MessageKey; copy: MessageKey }[] = [
  { index: "01", title: "howTo.step1.title", copy: "howTo.step1.copy" },
  { index: "02", title: "howTo.step2.title", copy: "howTo.step2.copy" },
  { index: "03", title: "howTo.step3.title", copy: "howTo.step3.copy" },
];

const SCORING = GAMES.map((game) => ({
  game: game.name,
  points: game.scoring.points,
  note: game.scoring.note,
}));

const FAIR_PLAY: readonly {
  icon: typeof ShieldCheck;
  title: MessageKey;
  copy: MessageKey;
}[] = [
  { icon: ShieldCheck, title: "howTo.fair1.title", copy: "howTo.fair1.copy" },
  { icon: Clock3, title: "howTo.fair2.title", copy: "howTo.fair2.copy" },
  { icon: Users, title: "howTo.fair3.title", copy: "howTo.fair3.copy" },
  { icon: Check, title: "howTo.fair4.title", copy: "howTo.fair4.copy" },
];

const FAQ: readonly { question: MessageKey; answer: MessageKey }[] = [
  { question: "howTo.q1", answer: "howTo.a1" },
  { question: "howTo.q2", answer: "howTo.a2" },
  { question: "howTo.q3", answer: "howTo.a3" },
  { question: "howTo.q4", answer: "howTo.a4" },
];

export default function HowToPlayPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow={<T k="howTo.eyebrow" />}
        title={
          <>
            <span className="app-accent">
              <T k="howTo.titleCreate" />
            </span>{" "}
            <span className="app-coral">
              <T k="howTo.titleInvite" />
            </span>{" "}
            <span className="app-lime">
              <T k="howTo.titlePlay" />
            </span>
          </>
        }
        copy={<T k="howTo.copy" />}
      >
        <Link href="/create-room" className="app-btn app-btn-primary">
          <T k="common.createRoom" />
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <Link href="/join" className="app-btn app-btn-ghost">
          <T k="common.haveCode" />
        </Link>
      </PageHero>

      <section className="app-section" aria-labelledby="flow-title">
        <div className="app-section-head">
          <p className="app-eyebrow">
            <T k="howTo.flowEyebrow" />
          </p>
          <h2 id="flow-title" className="app-section-title">
            <T k="howTo.flowTitle" />
          </h2>
        </div>
        <div className="app-steps">
          {STEPS.map((step) => (
            <article key={step.index} className="app-step">
              <span className="app-step-index">{step.index}</span>
              <h3 className="app-step-title">
                <T k={step.title} />
              </h3>
              <p>
                <T k={step.copy} />
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="app-section" aria-labelledby="scoring-title">
        <div className="app-section-head">
          <p className="app-eyebrow">
            <T k="howTo.scoringEyebrow" />
          </p>
          <h2 id="scoring-title" className="app-section-title">
            <T k="howTo.scoringTitle" />
          </h2>
          <p className="app-section-copy">
            <T k="howTo.scoringCopy" />
          </p>
        </div>

        <div className="app-scoring-grid">
          {SCORING.map((item) => (
            <article key={item.game} className="app-scoring-card">
              <h3>{item.game}</h3>
              <dl>
                {item.points.map((point) => (
                  <div key={point.label}>
                    <dt>{point.label}</dt>
                    <dd>{point.value}</dd>
                  </div>
                ))}
              </dl>
              <p>{item.note}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="app-section" aria-labelledby="fair-play-title">
        <div className="app-section-head">
          <p className="app-eyebrow">
            <T k="howTo.fairEyebrow" />
          </p>
          <h2 id="fair-play-title" className="app-section-title">
            <T k="howTo.fairTitle" />
          </h2>
        </div>
        <div className="app-fair-grid">
          {FAIR_PLAY.map((item) => (
            <article key={item.title} className="app-fair-card">
              <item.icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
              <h3>
                <T k={item.title} />
              </h3>
              <p>
                <T k={item.copy} />
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="app-section" aria-labelledby="faq-title">
        <div className="app-faq-layout">
          <div className="app-section-head">
            <p className="app-eyebrow">
              <T k="howTo.faqEyebrow" />
            </p>
            <h2 id="faq-title" className="app-section-title">
              <T k="howTo.faqTitle" />
            </h2>
            <p className="app-section-copy">
              <T k="howTo.faqCopy" />
            </p>
          </div>

          <div className="app-faq">
            {FAQ.map((item) => (
              <details key={item.question}>
                <summary>
                  <T k={item.question} />
                </summary>
                <p>
                  <T k={item.answer} />
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="app-cta-band">
        <div>
          <p className="app-eyebrow">
            <T k="howTo.ctaEyebrow" />
          </p>
          <h2 className="app-cta-title">
            <T k="howTo.ctaTitle" />
          </h2>
          <p className="app-lede">
            <T k="howTo.ctaLede" />
          </p>
        </div>
        <div className="app-page-actions">
          <Link href="/create-room" className="app-btn app-btn-lime app-btn-lg">
            <T k="common.createRoom" />
          </Link>
          <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
            <T k="howTo.browseGames" />
          </Link>
        </div>
      </section>
    </div>
  );
}
