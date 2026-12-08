import { ArcadeHeroSection } from "@/components/arcade/ArcadeHeroSection";
import { CompetitionPreview } from "@/components/landing/CompetitionPreview";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { GameShowcase } from "@/components/landing/GameShowcase";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { ScrollProgress } from "@/components/landing/ScrollProgress";

import "@/styles/landing.css";
import "@/styles/arcade.css";

export default function HomePage() {
  return (
    <div className="landing arcade-landing">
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
