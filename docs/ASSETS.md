# Asset inventory and licenses

Every visual asset shipped by CHAOS CLUB is either original project artwork, a
licensed open-source asset, or a local procedural graphic. No external images are
fetched at runtime, and the cursor trail only uses files served from this
repository.

## Fonts

Currently loaded (self-hosted at build time via `next/font/google` in
`src/app/layout.tsx`; no font files are committed):

| Font          | Source                                                            | License                   | Used in                     |
| ------------- | ----------------------------------------------------------------- | ------------------------- | --------------------------- |
| Space Grotesk | [Google Fonts](https://fonts.google.com/specimen/Space+Grotesk)   | SIL Open Font License 1.1 | Display type (`--font-display`) |
| Inter         | [Google Fonts](https://fonts.google.com/specimen/Inter)           | SIL Open Font License 1.1 | Body type (`--font-body`)   |

Approved for the Phase 1 design-system upgrade (owner sign-off 2026-12-17).
These replace/augment the faces above when Phase 1 lands; all are free and
self-hosted through `next/font/google`:

| Font               | Source                                                                  | License                   | Planned use                          |
| ------------------ | ----------------------------------------------------------------------- | ------------------------- | ------------------------------------ |
| Bricolage Grotesque | [Google Fonts](https://fonts.google.com/specimen/Bricolage+Grotesque)   | SIL Open Font License 1.1 | Expressive display (`--font-display`) |
| Inter              | [Google Fonts](https://fonts.google.com/specimen/Inter)                 | SIL Open Font License 1.1 | Body (`--font-body`, unchanged)       |
| JetBrains Mono     | [Google Fonts](https://fonts.google.com/specimen/JetBrains+Mono)        | SIL Open Font License 1.1 | Timers & room codes (`--font-mono`)   |

### Font files committed for generated images

Match recap Open Graph cards (`src/app/(app)/results/[code]/opengraph-image.tsx`)
are rendered at request time with `next/og` (Satori), which needs the font bytes
locally. These two static-weight files are the same approved Bricolage Grotesque
family, downloaded from Google Fonts and committed under the SIL Open Font
License 1.1. They are only read by the OG image route, never shipped to the
browser as web fonts.

| Font                                | File                                                    | Source                                                              | License                   | Used in                                             |
| ----------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------- | --------------------------------------------------- |
| Bricolage Grotesque ExtraBold (800) | `assets/fonts/BricolageGrotesque-ExtraBold.ttf`         | [Google Fonts](https://fonts.google.com/specimen/Bricolage+Grotesque) | SIL Open Font License 1.1 | Recap OG card headlines, names, scores, room code   |
| Bricolage Grotesque Medium (500)    | `assets/fonts/BricolageGrotesque-Medium.ttf`            | [Google Fonts](https://fonts.google.com/specimen/Bricolage+Grotesque) | SIL Open Font License 1.1 | Recap OG card labels, metadata and fallback copy    |

### Bengali text (Phase 6)

No Bengali webfont is bundled. When the UI is switched to Bengali, Bengali
glyphs render through the operating system's fallback fonts (via the existing
`ui-sans-serif, system-ui, sans-serif` stacks in `src/app/globals.css`), so no
additional font files or licenses are added. Typography spacing overrides for
Bengali script live in `src/app/globals.css` under `:root[data-locale="bn"]`.

## Icons

| Asset       | Source                                     | License | Notes                                             |
| ----------- | ------------------------------------------ | ------- | ------------------------------------------------- |
| Lucide icons | [`lucide-react`](https://lucide.dev)      | ISC     | Rendered as inline SVG components at runtime.     |
| PWA icons (`icon-192.png`, `icon-512.png`, `maskable-192.png`, `maskable-512.png`) | `public/icons/` | Original raster renders generated for CHAOS CLUB from the project-owned mark | Project-owned original artwork. Generated procedurally in-project (no external images); used by the web app manifest and install prompts. |

## Illustrations and imagery

| Asset                                                                 | Location                 | Source                                                                 | License / usage                                                                 |
| --------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 26 hand-drawn gaming doodles (`01-gamepad.svg` … `26-dragon-crest.svg`) | `public/gaming-doodles/` | Original vector artwork created for CHAOS CLUB; no third-party source   | Project-owned original artwork. Used by the `/arcade` cursor trail, gallery reel, and reduced-motion spotlight. |
| CHAOS CLUB mark / favicon                                             | `src/app/icon.svg`       | Original vector artwork created for CHAOS CLUB                         | Project-owned original artwork.                                                  |
| Landing "floating" game cards                                         | `src/components/landing/GameArt.tsx`, `FloatingElements.tsx` | Original code-drawn UI artwork (HTML/CSS/inline SVG)  | Project-owned original artwork.                                                  |
| Grain and grid textures                                               | `src/styles/landing.css`, `src/styles/arcade.css` | Procedural CSS gradients and an inline SVG noise data URI | Generated in code; no external files.                                    |
| README screenshots (`reveal.png`, `final.png`)                        | `docs/screenshots/`      | Captured from the live CHAOS CLUB production app                       | Project-owned captures of the app UI.                                           |
| Landing-page screenshots (`trail-landing/*.png`)                      | `docs/screenshots/trail-landing/` | Captured by the Playwright suite from the Vercel preview deployment | Project-owned captures of the app UI.                                           |
| Phase 6 screenshots (`phase-6/*.png`) — Bengali landing, games index, Draw and Guess, Chaos Roulette, offline shell | `docs/screenshots/phase-6/` | Captured by the Playwright suite from a local production build | Project-owned captures of the app UI. |
| Next.js starter placeholders (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) | `public/` | Created by the `create-next-app` starter template | Unused by application pages; left untouched from the starter (MIT-licensed Vercel template assets). |

### Removed assets

The earlier raster photo set in `public/gaming-trail/*.jpg` was removed in commit
`99aafef` and is no longer shipped or referenced by the app. It remains only in
git history and must not be reintroduced without a documented license.

## Audio

No audio files are shipped. All sound is **procedurally generated at runtime** with the
Web Audio API (`src/lib/sound.ts`): short oscillator envelopes for the countdown tick,
GO, prompt, submit, reveal, round-win and emote cues. These are original synthesis code,
not recordings, so there is no third-party audio license to track. Sound is **muted by
default**; the header toggle (`SoundToggle`) persists the choice in `localStorage`
(`chaos-sound`) and also gates haptics (`src/lib/haptics.ts`, `navigator.vibrate`).

## Runtime dependencies (reference)

Open-source packages keep their own licenses as declared in `node_modules`: Next.js
(MIT), React (MIT), Motion (MIT), Lucide (ISC), Supabase JS (Apache-2.0), Zod (MIT),
React Hook Form (MIT), Tailwind CSS (MIT), `clsx` (MIT), `tailwind-merge` (MIT),
`@hookform/resolvers` (MIT), `server-only` (MIT). Dev tooling: TypeScript (Apache-2.0),
ESLint (MIT), Playwright (Apache-2.0).

## Policy

- New imagery must come from this repository's original assets or a documented,
  royalty-free/generated source; add it to this file before or alongside the
  commit that introduces it.
- Never reference external image URLs at runtime.
- Any future audio must be original, generated, or royalty-free, and listed here
  with its license.
