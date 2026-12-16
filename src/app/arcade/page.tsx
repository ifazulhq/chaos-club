import type { Metadata } from "next";

import { ArcadeHeroSection } from "@/components/arcade/ArcadeHeroSection";
import { BootLoader } from "@/components/boot/BootLoader";
import { CompetitionPreview } from "@/components/landing/CompetitionPreview";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { GameShowcase } from "@/components/landing/GameShowcase";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { ScrollProgress } from "@/components/landing/ScrollProgress";

import "@/styles/landing.css";
import "@/styles/arcade.css";

export const metadata: Metadata = {
  title: "Gaming Arcade Trail",
  description:
    "Sweep your cursor across the CHAOS CLUB gaming arena to trail hand-drawn gaming doodles, then open a six-character room and play with your squad.",
};

export default function ArcadeLandingPage() {
  return (
    <div className="landing arcade-landing">
      <BootLoader />
      <div className="grain-overlay" aria-hidden="true" />
      <ScrollProgress />
      <Navbar />

      <main id="main">
        <ArcadeHeroSection />
        <GameShowcase />
        <HowItWorks />
        <CompetitionPreview />
        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}
