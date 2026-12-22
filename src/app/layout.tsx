import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";

import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { SITE_URL } from "@/config/site";
import { GAME_COUNT_WORD } from "@/games/registry";

import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CHAOS CLUB — Your Friends. Your Rules. Your Chaos.",
    template: "%s · CHAOS CLUB",
  },
  description:
    "The ultimate playground for your group chat. Challenge your friends, expose their personalities and find out who actually deserves bragging rights.",
  applicationName: "CHAOS CLUB",
  appleWebApp: {
    capable: true,
    title: "CHAOS CLUB",
    statusBarStyle: "black-translucent",
  },
  keywords: [
    "party games",
    "multiplayer games",
    "group chat games",
    "would you rather",
    "most likely to",
    "trivia",
  ],
  openGraph: {
    title: "CHAOS CLUB — Your Friends. Your Rules. Your Chaos.",
    description:
      `${GAME_COUNT_WORD} social games for your group chat. Create a room, send the code and find out who actually deserves bragging rights.`,
    siteName: "CHAOS CLUB",
    type: "website",
    locale: "en_US",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "CHAOS CLUB — Your Friends. Your Rules. Your Chaos.",
    description:
      `${GAME_COUNT_WORD} social games for your group chat. Create a room, send the code and let the chaos begin.`,
  },
};

export const viewport: Viewport = {
  themeColor: "#11111b",
  colorScheme: "dark light",
};

const themeScript = `(function(){try{var stored=localStorage.getItem("chaos-theme");var theme=stored==="light"||stored==="dark"?stored:"dark";document.documentElement.dataset.theme=theme;}catch(error){document.documentElement.dataset.theme="dark";}})();`;

const bootScript = `(function(){try{if(sessionStorage.getItem("chaos-booted")==="1")document.documentElement.dataset.booted="1";}catch(error){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${inter.variable} ${jetbrains.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh bg-ink font-body text-paper antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <PwaRegister />
        {children}
        <noscript>
          <style>{`[data-reveal],.hero-word{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}
