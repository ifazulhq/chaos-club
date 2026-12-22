import type { Metadata } from "next";

import { PageHero } from "@/components/app/PageHero";
import { RecoverForm } from "@/components/app/RecoverForm";

export const metadata: Metadata = {
  title: "Recover your profile",
  description:
    "Paste your 16-character CHAOS CLUB recovery key to bring your nickname, scores, crews and match history to this device.",
  robots: { index: false, follow: true },
};

export default function RecoverPage() {
  return (
    <div className="app-page">
      <PageHero
        eyebrow="NEW DEVICE?"
        title={
          <>
            One key.
            <br />
            <span className="app-accent">Same you.</span>
          </>
        }
        copy="Recovery keys are the whole account system: 16 characters, shown once, never emailed. Paste yours and this browser picks up your guest."
      />

      <RecoverForm />
    </div>
  );
}