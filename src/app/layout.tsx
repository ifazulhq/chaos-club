import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CHAOS CLUB — Your Friends. Your Rules. Your Chaos.",
    template: "%s · CHAOS CLUB",
  },
  description:
    "The ultimate playground for your group chat. Challenge your friends, expose their personalities and find out who actually deserves bragging rights.",
  applicationName: "CHAOS CLUB",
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
      "Four social games for your group chat. Create a room, send the code and find out who actually deserves bragging rights.",
    siteName: "CHAOS CLUB",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "CHAOS CLUB — Your Friends. Your Rules. Your Chaos.",
    description:
      "Four social games for your group chat. Create a room, send the code and let the chaos begin.",
  },
};

export const viewport: Viewport = {
  themeColor: "#11111b",
  colorScheme: "dark light",
};

const themeScript = `(function(){try{var stored=localStorage.getItem("chaos-theme");var theme=stored==="light"||stored==="dark"?stored:"dark";document.documentElement.dataset.theme=theme;}catch(error){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh bg-ink font-body text-paper antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <noscript>
          <style>{`[data-reveal],.hero-word{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}
