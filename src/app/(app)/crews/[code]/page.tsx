import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CrewPanel } from "@/components/app/CrewPanel";
import { PageHero } from "@/components/app/PageHero";

type CrewPageProps = {
  params: Promise<{ code: string }>;
};

export const instant = false;

function normalizeCode(value: string) {
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

export async function generateMetadata({ params }: CrewPageProps): Promise<Metadata> {
  const { code } = await params;
  const normalized = normalizeCode(code);
  return {
    title: normalized ? `Crew ${normalized}` : "Crew",
    description: "A CHAOS CLUB crew: roster, shared board and every crew-tagged match.",
    robots: { index: false, follow: true },
  };
}

export default async function CrewPage({ params }: CrewPageProps) {
  const { code } = await params;
  const normalized = normalizeCode(code);
  if (!normalized) notFound();

  return (
    <div className="app-page">
      <PageHero
        eyebrow="CREW"
        title={
          <>
            The crew
            <br />
            <span className="app-accent">sheet.</span>
          </>
        }
        copy="Roster, shared points and every finished match tagged with this crew. Share the code in your group chat so the rest can join."
      />

      <CrewPanel code={normalized} />
    </div>
  );
}
