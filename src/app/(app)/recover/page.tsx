import type { Metadata } from "next";

import { PageHero } from "@/components/app/PageHero";
import { RecoverForm } from "@/components/app/RecoverForm";
import { T } from "@/i18n/T";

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
        eyebrow={<T k="recoverPage.eyebrow" />}
        title={
          <>
            <T k="recoverPage.titleLine1" />
            <br />
            <span className="app-accent">
              <T k="recoverPage.titleLine2" />
            </span>
          </>
        }
        copy={<T k="recoverPage.copy" />}
      />

      <RecoverForm />
    </div>
  );
}