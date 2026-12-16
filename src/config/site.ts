/**
 * Single source of truth for the public site URL and outbound links.
 * NEXT_PUBLIC_SITE_URL is set in Vercel (Production + Preview); the fallback
 * keeps local builds canonical to the live deployment.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://chaos-club-blue.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "CHAOS CLUB";

export const SITE_TAGLINE = "Your Friends. Your Rules. Your Chaos.";

/**
 * Outbound "Elsewhere" links. Null entries are placeholders awaiting the
 * owner's real URLs and are omitted from the footer until provided.
 * The GitHub repo is public, so it is linked for real.
 */
export const SOCIAL_LINKS: {
  label: string;
  href: string | null;
}[] = [
  { label: "Discord", href: null },
  { label: "GitHub", href: "https://github.com/ifazulhq/chaos-club" },
  { label: "Feedback", href: null },
];