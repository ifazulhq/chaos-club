import Link from "next/link";

import { BrandMark } from "@/components/ui/BrandMark";

export default function NotFound() {
  return (
    <main
      id="main"
      className="grid min-h-svh place-items-center px-6 py-24 text-center"
    >
      <div>
        <BrandMark className="mx-auto" />
        <p className="mt-12 font-display text-sm uppercase tracking-[0.3em] text-secondary">
          404 · Wrong turn
        </p>
        <h1 className="mt-4 font-display text-5xl font-bold uppercase leading-[0.9] tracking-[-0.05em] sm:text-7xl">
          This room
          <br />
          went dark.
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-muted">
          The page you were looking for does not exist. Let&apos;s get you back
          to the chaos.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Back to CHAOS CLUB
          </Link>
          <Link href="/join" className="btn btn-ghost">
            Join a room
          </Link>
        </div>
      </div>
    </main>
  );
}
