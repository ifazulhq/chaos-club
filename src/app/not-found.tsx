"use client";

import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";
import { useT } from "@/i18n/LocaleProvider";

export default function NotFound() {
  const t = useT();

  return (
    <main
      id="main"
      className="grid min-h-svh place-items-center px-6 py-24 text-center"
    >
      <div>
        <BrandMark className="mx-auto" />
        <p className="mt-12 font-display text-sm uppercase tracking-[0.3em] text-secondary">
          {t("notFound.kicker")}
        </p>
        <h1 className="mt-4 font-display text-5xl font-bold uppercase leading-[0.9] tracking-[-0.05em] sm:text-7xl">
          {t("notFound.titleLine1")}
          <br />
          {t("notFound.titleLine2")}
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-muted">
          {t("notFound.copy")}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            {t("notFound.home")}
          </Link>
          <Link href="/join" className="btn btn-ghost">
            {t("common.joinRoom")}
          </Link>
        </div>
      </div>
    </main>
  );
}
