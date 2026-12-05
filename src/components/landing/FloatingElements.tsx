"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { Flame, MessageCircleQuestion, Timer, Zap } from "lucide-react";
import { useEffect } from "react";

type FloatingElementsProps = {
  compact?: boolean;
};

export function FloatingElements({ compact = false }: FloatingElementsProps) {
  const reduce = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 70, damping: 20, mass: 0.7 });
  const y = useSpring(rawY, { stiffness: 70, damping: 20, mass: 0.7 });

  useEffect(() => {
    if (compact || reduce) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const move = (event: PointerEvent) => {
      rawX.set((event.clientX / window.innerWidth - 0.5) * 18);
      rawY.set((event.clientY / window.innerHeight - 0.5) * 14);
    };

    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [compact, rawX, rawY, reduce]);

  if (compact) {
    return (
      <div className="deck-strip" aria-hidden="true">
        <span className="strip-chip strip-chip--violet">
          <MessageCircleQuestion className="size-3.5" />
          Would You Rather
        </span>
        <span className="strip-chip strip-chip--coral">
          <Flame className="size-3.5" />
          Most Likely To
        </span>
        <span className="strip-chip strip-chip--lime">
          <Timer className="size-3.5" />
          Rapid Fire
        </span>
      </div>
    );
  }

  return (
    <motion.div className="hero-deck" style={{ x, y }} aria-hidden="true">
      <div className="deck-card deck-card--wyr">
        <div className="deck-top">
          <span className="deck-kicker">Would you rather</span>
          <span className="deck-timer">12s</span>
        </div>
        <p className="deck-question">
          Unlimited snacks
          <br />
          or unlimited battery?
        </p>
        <div className="deck-options">
          <span className="deck-option deck-option--win">
            <span>A · Snacks</span>
            <b>62%</b>
          </span>
          <span className="deck-option">
            <span>B · Battery</span>
            <b>38%</b>
          </span>
        </div>
        <span className="deck-vote-count">7 votes locked</span>
      </div>

      <div className="deck-card deck-card--mlt">
        <span className="deck-kicker">Most likely to</span>
        <p className="deck-big">become famous</p>
        <div className="deck-voters">
          <span className="mini-avatar mini-avatar--1">N</span>
          <span className="mini-avatar mini-avatar--2">J</span>
          <span className="mini-avatar mini-avatar--3">M</span>
          <span className="deck-vote-pill">
            <Zap className="size-3" />
            +7 votes
          </span>
        </div>
        <span className="deck-crown">♛</span>
      </div>

      <div className="deck-card deck-card--trivia">
        <div className="deck-ring">
          <span>07</span>
          <small>sec</small>
        </div>
        <div className="deck-trivia-copy">
          <span className="deck-kicker">Rapid fire</span>
          <p>Fastest finger wins.</p>
          <span className="deck-chip">+50 speed bonus</span>
        </div>
      </div>
    </motion.div>
  );
}
