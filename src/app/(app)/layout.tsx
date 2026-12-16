import type { ReactNode } from "react";

import "@/styles/app.css";

import { AppFooter } from "@/components/app/AppFooter";
import { AppHeader } from "@/components/app/AppHeader";
import { GuestProvider } from "@/components/app/GuestProvider";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <GuestProvider>
      <div className="app flex min-h-svh flex-col">
        <div className="grain-overlay" aria-hidden="true" />
        <AppHeader />
        <main id="main" className="app-main flex-1">
          {children}
        </main>
        <AppFooter />
      </div>
    </GuestProvider>
  );
}
