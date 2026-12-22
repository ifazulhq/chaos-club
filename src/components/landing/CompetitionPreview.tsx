"use client";

import { motion } from "motion/react";
import { Crown, ShieldCheck, Sparkles, Trophy, Users, Wifi } from "lucide-react";

import { CountUp } from "@/components/animations/CountUp";
import { Reveal } from "@/components/animations/Reveal";
import { Avatar } from "@/components/ui/Avatar";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { GAME_COUNT } from "@/games/registry";
import { useT } from "@/i18n/LocaleProvider";
import type { MessageKey } from "@/i18n/messages";
import { CHAOS_EASE } from "@/lib/motion";

const PLAYERS: readonly { name: string; tag: MessageKey; score: number; pct: number; delta: string }[] = [
  { name: "Nova", tag: "competition.tag.leader", score: 1240, pct: 100, delta: "+320" },
  { name: "Jules", tag: "competition.achievement.mindReader", score: 980, pct: 79, delta: "+180" },
  { name: "Mika", tag: "competition.achievement.chaosAgent", score: 760, pct: 61, delta: "+120" },
  { name: "Theo", tag: "competition.tag.wildcard", score: 540, pct: 44, delta: "+60" },
];

const STATS = [
  { value: GAME_COUNT, label: "competition.stat.games", icon: Sparkles, format: "pad" },
  { value: 0, label: "competition.stat.signups", icon: Users, format: "pad" },
  { value: 100, label: "competition.stat.points", icon: ShieldCheck, format: "percent" },
  { value: 0, label: "competition.stat.downloads", icon: Wifi, format: "zero" },
] as const;

export function CompetitionPreview() {
  const t = useT();

  return (
    <section id="competition" className="landing-section relative">
      <div className="section-glow section-glow--lime" aria-hidden="true" />

      <div className="container-page relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <SectionHeading
              eyebrow={t("competition.eyebrow")}
              title={
                <>
                  {t("competition.titleLead")}
                  <br />
                  <span className="text-secondary">{t("competition.titleAccent")}</span>
                </>
              }
              description={t("competition.description")}
            />
          </Reveal>

          <Reveal delay={0.1}>
            <span className="demo-badge">
              <span className="demo-dot" aria-hidden="true" />
              {t("competition.demoBadge")}
            </span>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <div className="scoreboard">
              <div className="scoreboard-head">
                <div>
                  <p className="mini-label">Most Likely To · Round 4 / 5</p>
                  <h3 className="scoreboard-title">{t("competition.scoreboardTitle")}</h3>
                </div>
                <div className="scoreboard-live">
                  <span className="live-dot" aria-hidden="true" />
                  {t("competition.live")}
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
                      <span>{t(player.tag)}</span>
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
                <span>{t("competition.foot")}</span>
                <span className="scoreboard-verified">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {t("competition.verified")}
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
                <span className="mini-label">{t("competition.winnerLabel")}</span>
              </div>

              <Avatar name="Nova" size="lg" className="winner-avatar" />

              <h3 className="winner-title">{t("competition.winnerTitle")}</h3>
              <p className="winner-caption">Most likely to become famous</p>

              <div className="winner-tags">
                <span>
                  <Trophy className="size-3" aria-hidden="true" /> {t("competition.winnerPoints")}
                </span>
                <span>{t("competition.winnerVotes")}</span>
              </div>

              <div className="achievement-list">
                <span className="achievement">{t("competition.achievement.mindReader")}</span>
                <span className="achievement">{t("competition.achievement.chaosAgent")}</span>
                <span className="achievement">{t("competition.achievement.speedDemon")}</span>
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
                <span className="stat-label">{t(stat.label)}</span>
              </div>
            ))}
            <div className="stat-cell">
              <Users aria-hidden="true" className="stat-icon size-4" />
              <span className="stat-value">3–8</span>
              <span className="stat-label">{t("competition.stat.players")}</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
