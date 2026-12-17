"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  Guest,
  GuestProfileInput,
  GuestSaveResult,
} from "@/lib/guest-shared";

type GuestContextValue = {
  guest: Guest | null;
  loading: boolean;
  save: (input: GuestProfileInput) => Promise<GuestSaveResult>;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const GuestContext = createContext<GuestContextValue | null>(null);

export function GuestProvider({ children }: { children: ReactNode }) {
  const [guest, setGuest] = useState<Guest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetch("/api/guest", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as {
          guest?: Guest | null;
        } | null;
        if (active) setGuest(data?.guest ?? null);
      })
      .catch(() => {
        if (active) setGuest(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const save = useCallback(async (input: GuestProfileInput): Promise<GuestSaveResult> => {
    try {
      const response = await fetch("/api/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await response.json().catch(() => null)) as {
        guest?: Guest;
        error?: string;
      } | null;

      if (!response.ok || !data?.guest) {
        return {
          ok: false,
          error: data?.error ?? "Could not save your guest profile.",
        };
      }

      setGuest(data.guest);
      return { ok: true, guest: data.guest };
    } catch {
      return {
        ok: false,
        error: "Network error. Check your connection and try again.",
      };
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/guest", { cache: "no-store" });
      const data = (await response.json().catch(() => null)) as {
        guest?: Guest | null;
      } | null;
      setGuest(data?.guest ?? null);
    } catch {
      setGuest(null);
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/guest", { method: "DELETE" }).catch(() => null);
    setGuest(null);
  }, []);

  const value = useMemo(
    () => ({ guest, loading, save, refresh, signOut }),
    [guest, loading, save, refresh, signOut],
  );

  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>;
}

export function useGuest() {
  const context = useContext(GuestContext);
  if (!context) {
    throw new Error("useGuest must be used inside GuestProvider.");
  }
  return context;
}
