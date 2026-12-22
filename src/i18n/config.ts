export const LOCALES = ["en", "bn"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "chaos-locale";
export const LOCALE_STORAGE_KEY = "chaos-locale";

export function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  if (lower === "bn" || lower.startsWith("bn-") || lower.startsWith("bn_")) return "bn";
  if (lower === "en" || lower.startsWith("en-") || lower.startsWith("en_")) return "en";
  return null;
}

/** Bengali when the browser's preferred language is Bengali; English otherwise. */
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)]);
}

export function detectBrowserLocale(
  languages: readonly string[] | undefined,
  fallback?: string,
): Locale {
  const preferred = languages?.[0] ?? fallback ?? "";
  return normalizeLocale(preferred) ?? DEFAULT_LOCALE;
}
