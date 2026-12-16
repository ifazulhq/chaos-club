import { BootLoader } from "@/components/boot/BootLoader";
import { CursorGlow } from "@/components/landing/CursorGlow";
import { CompetitionPreview } from "@/components/landing/CompetitionPreview";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { GameShowcase } from "@/components/landing/GameShowcase";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { SmoothScroll } from "@/components/landing/SmoothScroll";

import "@/styles/landing.css";

export default function HomePage() {
  return (
    <div className="landing">
      <BootLoader />
      <div className="grain-overlay" aria-hidden="true" />
      <ScrollProgress />
      <SmoothScroll />
      <CursorGlow />
      <Navbar />

      <main id="main">
        <HeroSection />
        <GameShowcase />
        <HowItWorks />
        <CompetitionPreview />
        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}
