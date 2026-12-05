"use client";

import { motion } from "motion/react";
import { Crown, ShieldCheck, Sparkles, Trophy, Users, Wifi } from "lucide-react";

import { CountUp } from "@/components/animations/CountUp";
import { Reveal } from "@/components/animations/Reveal";
import { Avatar } from "@/components/ui/Avatar";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CHAOS_EASE } from "@/lib/motion";

const PLAYERS = [
  { name: "Nova", tag: "Round leader", score: 1240, pct: 100, delta: "+320" },
  { name: "Jules", tag: "Mind reader", score: 980, pct: 79, delta: "+180" },
  { name: "Mika", tag: "Chaos agent", score: 760, pct: 61, delta: "+120" },
  { name: "Theo", tag: "Wildcard", score: 540, pct: 44, delta: "+60" },
] as const;

const STATS = [
  { value: 4, label: "games at launch", icon: Sparkles, format: "pad" },
  { value: 0, label: "sign-ups required", icon: Users, format: "pad" },
  { value: 100, label: "server-counted points", icon: ShieldCheck, format: "percent" },
  { value: 0, label: "downloads", icon: Wifi, format: "zero" },
] as const;

export function CompetitionPreview() {
  return (
    <section id="competition" className="landing-section relative">
      <div className="section-glow section-glow--lime" aria-hidden="true" />

      <div className="container-page relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              eyebrow="03 — The competition"
              title={
                <>
                  Bragging rights,
                  <br />
                  <span className="text-secondary">server-counted.</span>
                </>
              }
              description="Every round settles the argument. Points are validated by the server, never by the loudest person in the group chat."
            />
          </Reveal>

          <Reveal delay={0.1}>
            <span className="demo-badge">
              <span className="demo-dot" aria-hidden="true" />
              Demo preview · sample data
            </span>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <div className="scoreboard">
              <div className="scoreboard-head">
                <div>
                  <p className="mini-label">Most Likely To · Round 4 / 5</p>
                  <h3 className="scoreboard-title">Who is taking this?</h3>
                </div>
                <div className="scoreboard-live">
                  <span className="live-dot" aria-hidden="true" />
                  Live demo
                </div>
              </div>

              <div className="scoreboard-rows">
                {PLAYERS.map((player, index) => (
                  <div
                    key={player.name}
                    className={`score-row ${index === 0 ? "is-leader" : ""}`}
                  >
                    <span className="score-rank">0{index + 1}</span>
                    <Avatar name={player.name} index={index} />
                    <div className="score-identity">
                      <strong>{player.name}</strong>
                      <span>{player.tag}</span>
                    </div>
                    <div className="score-bar" aria-hidden="true">
                      <motion.span
                        initial={{ width: 0 }}
                        whileInView={{ width: `${player.pct}%` }}
                        viewport={{ once: true, amount: 0.5 }}
                        transition={{
                          duration: 1.1,
                          delay: 0.15 + index * 0.08,
                          ease: CHAOS_EASE,
                        }}
                      />
                    </div>
                    <div className="score-value">
                      <CountUp value={player.score} />
                      <span>{player.delta}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="scoreboard-foot">
                <span>4 players · 1 round left</span>
                <span className="scoreboard-verified">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Verified by the server
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="lg:col-span-4">
            <div className="winner-card">
              <div className="winner-confetti" aria-hidden="true">
                {Array.from({ length: 14 }).map((_, index) => (
                  <span key={index} />
                ))}
              </div>

              <div className="winner-top">
                <span className="winner-crown">
                  <Crown className="size-4" aria-hidden="true" />
                </span>
                <span className="mini-label">Round winner</span>
              </div>

              <Avatar name="Nova" size="lg" className="winner-avatar" />

              <h3 className="winner-title">Nova takes it.</h3>
              <p className="winner-caption">Most likely to become famous</p>

              <div className="winner-tags">
                <span>
                  <Trophy className="size-3" aria-hidden="true" /> +100 pts
                </span>
                <span>7 votes</span>
              </div>

              <div className="achievement-list">
                <span className="achievement">Mind reader</span>
                <span className="achievement">Chaos agent</span>
                <span className="achievement">Speed demon</span>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.08}>
          <div className="stats-strip">
            {STATS.map((stat) => (
              <div key={stat.label} className="stat-cell">
                <stat.icon
                  aria-hidden="true"
                  className="stat-icon size-4"
                />
                <span className="stat-value">
                  {stat.format === "zero" ? (
                    "0"
                  ) : stat.format === "percent" ? (
                    <CountUp value={stat.value} suffix="%" />
                  ) : (
                    <CountUp
                      value={stat.value}
                      prefix={stat.value < 10 ? "0" : ""}
                    />
                  )}
                </span>
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
            <div className="stat-cell">
              <Users aria-hidden="true" className="stat-icon size-4" />
              <span className="stat-value">3–8</span>
              <span className="stat-label">players per room</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
