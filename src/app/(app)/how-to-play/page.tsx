import { ArrowUpRight, Check, Clock3, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHero } from "@/components/app/PageHero";

export const metadata: Metadata = {
  title: "How to play",
  description:
    "Create a room, share the code and play four social party games. Guest-friendly, server-timed and built for phones.",
};

const STEPS = [
  {
    index: "01",
    title: "Create",
    copy: "Pick a game, set the player limit and choose a nickname. The six-character room code is generated the moment you create the room.",
  },
  {
    index: "02",
    title: "Invite",
    copy: "Send the code or the join link. Everyone lands in the same lobby as a guest — no account, no download, no friction.",
  },
  {
    index: "03",
    title: "Play",
    copy: "Rounds run on a server clock. Everyone submits together, results land together and every point is counted server-side.",
  },
] as const;

const SCORING = [
  {
    game: "Would You Rather",
    points: [
      { label: "Lock a vote", value: "+50" },
      { label: "Predict the majority", value: "+100" },
    ],
    note: "A tied majority pays no prediction bonus.",
  },
  {
    game: "Most Likely To",
    points: [
      { label: "Most votes in the round", value: "+100" },
      { label: "Vote for a round leader", value: "+25" },
    ],
    note: "Self-votes are rejected. Ties share the leader points.",
  },
  {
    game: "Guess the Friend",
    points: [
      { label: "Correct author guess", value: "+150" },
      { label: "Someone guesses your answer", value: "+25" },
    ],
    note: "Authorship and answer order stay hidden until the reveal.",
  },
  {
    game: "Rapid Fire Trivia",
    points: [
      { label: "Correct answer", value: "+100" },
      { label: "Speed bonus", value: "up to +50" },
    ],
    note: "Answers are checked against the server-side question bank.",
  },
] as const;

const FAIR_PLAY = [
  {
    icon: ShieldCheck,
    title: "The server keeps score",
    copy: "The browser never submits a score. Every point is calculated from validated answers on the server.",
  },
  {
    icon: Clock3,
    title: "Deadlines are absolute",
    copy: "Round timers are set by the server. Refreshing or pausing the page does not stop the clock.",
  },
  {
    icon: Users,
    title: "One submission per round",
    copy: "Votes and answers are accepted once. Double taps and reconnects cannot duplicate a score.",
  },
  {
    icon: Check,
    title: "Ties have an order",
    copy: "Total points, then round wins, then average response time, then who joined the room first.",
  },
] as const;

const FAQ = [
  {
    question: "Do I need an account?",
    answer:
      "No. A nickname and an avatar color are enough. Your guest profile is stored in a signed cookie in this browser so the room can recognise you.",
  },
  {
    question: "Can I play on my phone?",
    answer:
      "Yes. Every entry screen, lobby and game surface is designed mobile-first. Six characters is easier to paste into a group chat than a download link.",
  },
  {
    question: "What if I refresh or drop out?",
    answer:
      "Your guest profile survives a refresh. Rooms are designed to keep your seat and state so rejoining with the same code puts you back where you were.",
  },
  {
    question: "Can someone fake a score?",
    answer:
      "No. Scores are never written by the browser. The server validates every submission and calculates the points before the result is shown.",
  },
] as const;

export default function HowToPlayPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow="THE RULEBOOK"
        title={
          <>
            <span className="app-accent">Create.</span> <span className="app-coral">Invite.</span>{" "}
            <span className="app-lime">Play.</span>
          </>
        }
        copy="No downloads, no accounts and no twenty-minute setup. The room exists before the group chat finishes arguing about what to play."
      >
        <Link href="/create-room" className="app-btn app-btn-primary">
          Create a room
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
        <Link href="/join" className="app-btn app-btn-ghost">
          I have a code
        </Link>
      </PageHero>

      <section className="app-section" aria-labelledby="flow-title">
        <div className="app-section-head">
          <p className="app-eyebrow">THE FLOW</p>
          <h2 id="flow-title" className="app-section-title">
            Three moves. Then chaos.
          </h2>
        </div>
        <div className="app-steps">
          {STEPS.map((step) => (
            <article key={step.index} className="app-step">
              <span className="app-step-index">{step.index}</span>
              <h3 className="app-step-title">{step.title}</h3>
              <p>{step.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="app-section" aria-labelledby="scoring-title">
        <div className="app-section-head">
          <p className="app-eyebrow">PLANNED RULESET · SERVER-COUNTED</p>
          <h2 id="scoring-title" className="app-section-title">
            How points land.
          </h2>
          <p className="app-section-copy">
            These are the rules the game server enforces once rooms go live. No client-submitted
            scores, no host favouritism.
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
          <p className="app-eyebrow">FAIR PLAY</p>
          <h2 id="fair-play-title" className="app-section-title">
            The group chat argues. The server decides.
          </h2>
        </div>
        <div className="app-fair-grid">
          {FAIR_PLAY.map((item) => (
            <article key={item.title} className="app-fair-card">
              <item.icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="app-section" aria-labelledby="faq-title">
        <div className="app-faq-layout">
          <div className="app-section-head">
            <p className="app-eyebrow">QUESTIONS</p>
            <h2 id="faq-title" className="app-section-title">
              Before you ask.
            </h2>
            <p className="app-section-copy">
              Everything else can be settled by playing. That is rather the point.
            </p>
          </div>

          <div className="app-faq">
            {FAQ.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="app-cta-band">
        <div>
          <p className="app-eyebrow">YOUR MOVE</p>
          <h2 className="app-cta-title">Start the chaos.</h2>
          <p className="app-lede">
            Open a room, send the code and let the group chat decide who actually deserves
            bragging rights.
          </p>
        </div>
        <div className="app-page-actions">
          <Link href="/create-room" className="app-btn app-btn-lime app-btn-lg">
            Create a room
          </Link>
          <Link href="/games" className="app-btn app-btn-ghost app-btn-lg">
            Browse the games
          </Link>
        </div>
      </section>
    </div>
  );
}
