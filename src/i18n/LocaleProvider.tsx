"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import {
  DEFAULT_LOCALE,
  detectBrowserLocale,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  normalizeLocale,
  type Locale,
} from "./config";
import { formatMessage, MESSAGES, type MessageKey } from "./messages";

export type Translate = (
  key: MessageKey,
  vars?: Record<string, string | number>,
) => string;

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translate;
} | null>(null);

const listeners = new Set<() => void>();
let cachedLocale: Locale | null = null;

function readCookieLocale(): Locale | null {
  const match = document.cookie.match(/(?:^|;\s*)chaos-locale=(bn|en)(?:;|$)/);
  return normalizeLocale(match?.[1]);
}

function detectInitialLocale(): Locale {
  const stored = readCookieLocale();
  if (stored) return stored;
  try {
    const saved = normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // private mode: fall through to browser detection
  }
  return detectBrowserLocale(navigator.languages, navigator.language);
}

function getClientSnapshot(): Locale {
  if (!cachedLocale) cachedLocale = detectInitialLocale();
  return cachedLocale;
}

function getServerSnapshot(): Locale {
  return DEFAULT_LOCALE;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function persistLocale(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dataset.locale = locale;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // storage unavailable: the cookie still carries the choice
  }
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function storeLocale(next: Locale) {
  cachedLocale = next;
  persistLocale(next);
  listeners.forEach((listener) => listener());
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    persistLocale(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    storeLocale(next);
  }, []);

  const t = useCallback<Translate>(
    (key, vars) => formatMessage(MESSAGES[locale][key] ?? MESSAGES.en[key] ?? key, vars),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used inside LocaleProvider.");
  }
  return context;
}

export function useT(): Translate {
  return useLocale().t;
}
