import Link from "next/link";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  compact?: boolean;
};

export function BrandMark({ className, compact = false }: BrandMarkProps) {
  return (
    <Link
      href="/"
      aria-label="CHAOS CLUB home"
      className={cn(
        "brand-mark group inline-flex items-center gap-2.5 rounded-full",
        className,
      )}
    >
      <span className="brand-spark relative grid size-8 shrink-0 place-items-center">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-7 transition-transform duration-500 group-hover:rotate-90"
        >
          <path
            d="M12 0c.55 6.55 5.45 11.45 12 12-6.55.55-11.45 5.45-12 12C11.45 17.45 6.55 12.55 0 12 6.55 11.45 11.45 6.55 12 0Z"
            fill="currentColor"
          />
          <circle cx="19.2" cy="4.8" r="2.3" fill="var(--color-secondary)" />
        </svg>
      </span>
      <span className="brand-wordmark flex items-baseline gap-1.5 font-display text-[1.05rem] font-bold uppercase leading-none tracking-[-0.04em]">
        <span>Chaos</span>
        <span className="brand-mark-accent">Club</span>
        {!compact && (
          <span className="brand-mark-beta ml-1 hidden rounded-full border px-1.5 py-0.5 text-[0.55rem] font-medium tracking-[0.16em] sm:inline">
            BETA
          </span>
        )}
      </span>
    </Link>
  );
}
