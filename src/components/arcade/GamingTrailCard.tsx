"use client";

import { motion } from "motion/react";
import Image from "next/image";

import type { GamingTrailImage } from "@/config/gaming-trail";
import { CHAOS_EASE } from "@/lib/motion";

export type TrailItem = {
  id: number;
  image: GamingTrailImage;
  x: number;
  y: number;
  rotate: number;
  driftX: number;
  driftY: number;
  zIndex: number;
  exiting: boolean;
};

type GamingTrailCardProps = {
  item: TrailItem;
  isLowPower: boolean;
  isMobile?: boolean;
};

export function GamingTrailCard({
  item,
  isLowPower,
  isMobile = false,
}: GamingTrailCardProps) {
  const { image, x, y, rotate, driftX, driftY, zIndex, exiting } = item;
  const enterDuration = isLowPower ? 0.2 : 0.28;
  const exitDuration = isLowPower ? 0.28 : 0.38;
  const enterTransition = isLowPower
    ? { duration: enterDuration, ease: CHAOS_EASE }
    : {
        default: { type: "spring" as const, stiffness: 210, damping: 20, mass: 0.7 },
        opacity: { duration: 0.2, ease: CHAOS_EASE },
      };
  const exitTransition = isLowPower
    ? { duration: exitDuration, ease: CHAOS_EASE }
    : {
        default: { type: "spring" as const, stiffness: 300, damping: 28, mass: 0.6 },
        opacity: { duration: exitDuration, ease: CHAOS_EASE },
      };

  return (
    <div
      className="trail-card-anchor"
      style={{
        transform: `translate3d(${x}px, ${y}px, 0)`,
        zIndex,
      }}
      aria-hidden="true"
    >
      <motion.figure
        className={`trail-card tone-${image.tone} ${isMobile ? "trail-card--mobile" : ""}`}
        initial={{
          opacity: 0,
          scale: 0.84,
          x: -driftX * 0.45,
          y: -driftY * 0.45 + 6,
          rotate: rotate * 0.65,
        }}
        animate={
          exiting
            ? {
                opacity: 0,
                scale: 0.93,
                x: driftX * 0.75,
                y: driftY * 0.75 + 12,
                rotate: rotate * 1.15,
                transition: exitTransition,
              }
            : {
                opacity: 1,
                scale: 1,
                x: driftX * 0.35,
                y: driftY * 0.35,
                rotate,
                transition: enterTransition,
              }
        }
      >
        <div className="trail-card-frame">
          <Image
            src={image.src}
            alt=""
            width={image.width}
            height={image.height}
            unoptimized
            decoding="async"
            loading="eager"
            draggable={false}
            className="trail-card-img"
          />
          <div className="trail-card-scrim" />
          <figcaption className="trail-card-caption">
            <span className="trail-card-index">{image.index}</span>
            <span className="trail-card-title">{image.title}</span>
          </figcaption>
        </div>
      </motion.figure>
    </div>
  );
}
