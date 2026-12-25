# CHAOS CLUB

> The group chat, weaponised.

CHAOS CLUB is a server-authoritative multiplayer party game platform. Up to eight friends join one room, and every vote, guess and point is computed on the server — no client ever decides the score.

**Play it live: [chaos-club-blue.vercel.app](https://chaos-club-blue.vercel.app)**

## Current live release

**Phase 6 is live as of 25 December 2026**, released through [PR #7](https://github.com/ifazulhq/chaos-club/pull/7).

- **Eight multiplayer games**, including the rotating-artist **Draw and Guess** and mixed-mode **Chaos Roulette**.
- **Installable PWA** with a cached offline fallback. Multiplayer matches still require an internet connection.
- **English + Bengali interface** for the landing page, navigation, page headings and create/join forms. Gameplay content and some account/crew panels remain English.
- **First-party analytics** in the existing Supabase project, with no third-party analytics script.

Choose a game, create a room and share its 6-character code. No account is required to play; recovery-key accounts are optional.

## Landing pages

| Route     | What it is                                                                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`       | Editorial home landing — headline, game showcase, how it works, competition preview and CTAs.                                                                                                     |
| `/arcade` | Gaming arcade trail landing — sweep the cursor across the arena and a trail of hand-drawn gaming doodles follows your path; tap to preview on touch devices, with reduced-motion and low-power fallbacks. |

## The games

| Game                     | Players | Rounds | What happens                                                          |
| ------------------------ | ------- | ------ | --------------------------------------------------------------------- |
| **Would You Rather?**    | 3–8     | 8      | Two cursed options, one group vote, a bonus for backing the majority. |
| **Most Likely To**       | 4–8     | 8      | Vote for the most likely culprit; the most-voted takes the round.     |
| **Guess the Friend**     | 3–8     | 6      | Anonymous answers, shuffled order, guess the author before exposure.  |
| **Rapid Fire Trivia**    | 2–8     | 10     | Server-checked answers with a speed bonus for fast brains.            |
| **Hot Takes**            | 3–8     | 8      | Agree or disagree with a spicy take, and back the room's majority.    |
| **Superlatives**         | 4–8     | 8      | Vote for the friend most likely to own the ridiculous award.          |
| **Draw and Guess**       | 3–8     | 6      | One rotating artist draws a secret word; everyone else races to guess. |
| **Chaos Roulette**       | 3–8     | 6      | A wheel spins a random mini-game each round — WYR, Hot Takes, Superlatives or Trivia. |

Round timers are owned by the server per game (submission / reveal / scoring / prep / countdown). Submission phases can advance early when all required submissions are in; Draw and Guess also advances early when every active guesser has solved the drawing.

## Screenshots

These captures show features available on the live site. The [Phase 6 gallery](docs/screenshots/phase-6) contains 24 reviewed captures from a local production build: Bengali landing and the eight-game index at 360 / 390 / 430 / 768 / 1024 / 1440px, gameplay at 390 / 1280px and the offline shell. They are not captures from the production host.

Would You Rather round reveal, captured from a live production match:

![Would You Rather round reveal on the live deployment](docs/screenshots/reveal.png)

Final standings:

![Match complete screen with final standings](docs/screenshots/final.png)

Shareable match recap:

![Match recap page with standings, crew tag and share actions](docs/screenshots/phase-5/results-1440.png)

Draw and Guess and Chaos Roulette (Phase 6):

![Draw and Guess artist canvas on a phone](docs/screenshots/phase-6/draw-drawer-390.png)

![Chaos Roulette spin and reveal](docs/screenshots/phase-6/roulette-prompt-390.png)

Bengali UI:

![CHAOS CLUB landing page in Bengali](docs/screenshots/phase-6/home-bn-1440.png)

## Highlights

- **Server-authoritative state machine** — `WAITING → STARTING → ROUND_SUBMISSION → ROUND_REVEAL → ROUND_SCORING → FINISHED`, advanced by the `tick_room` Postgres function with server-set deadlines.
- **Idempotent submissions and guesses** — unique database constraints make repeated locks safe; a round can never be scored twice.
- **Realtime with an honest fallback** — Supabase Realtime Broadcast keeps every client in step; if the channel drops, a 5s snapshot poll, 2s tick and 15s heartbeat carry the room.
- **Zero-trust scoring** — all points (majority bonuses, vote tallies, GTF guesses, trivia speed bonus) are computed in SQL. Clients never submit scores.
- **Reconnect-friendly** — identity is a signed HttpOnly guest cookie; late joins, expiries and disconnects all resolve from the same snapshot.
- **Recovery-key accounts** — claiming an account shows a 16-character key once; only a peppered HMAC is stored. Recovering on another device re-signs the same guest id, so lifetime stats, history and crews follow. No email, no password, no Supabase auth.
- **Crews and leaderboards** — create or join a crew with a 6-character code, tag rooms with your crew before the first round, and track lifetime standings on the global board and per-crew boards.
- **Shareable recap cards** — every finished match has a public `/results/[code]` page (nicknames and scores only, no guest ids, `noindex`) plus a generated 1200×630 Open Graph / Twitter card you can copy, share or download.
- **Draw and Guess** — the artist rotates every round, only the drawer sees the secret word, and strokes are validated and stored server-side; guesses are normalised server-side before scoring.
- **Chaos Roulette** — each round the server picks a mini-game (Would You Rather, Hot Takes, Superlatives or Rapid-Fire Trivia) with no back-to-back repeats; per-engine scoring keeps points comparable across the wheel.
- **Installable PWA** — web app manifest, four icons, a production service worker with versioned caches and an offline fallback page (`/offline.html`) that works with zero network after precaching. API responses are never cached; offline multiplayer is not supported.
- **English + Bengali UI** — translated landing copy, navigation, page headings and create/join forms with a header language switcher; Bengali auto-detects from the browser, falls back to English, and persists via cookie/localStorage. Gameplay, game content and some account/crew panels remain English.
- **First-party analytics** — page views use `POST /api/events`; room lifecycle events (created, joined, started, finished) are recorded directly by the server in Supabase `analytics_events`. The client uses a random first-party visitor id, no third-party script, and skips localhost / Do Not Track traffic.
- **Defense in depth** — Postgres RLS per role, rate-limited APIs, Zod-validated payloads, no secrets on the client.

## Tech stack

| Layer      | Choice                                                                     |
| ---------- | -------------------------------------------------------------------------- |
| Frontend   | Next.js 16.5 (App Router), React 19, TypeScript strict, Tailwind CSS v4    |
| Motion     | Motion (Framer Motion), Lucide icons                                       |
| Backend    | Next.js Route Handlers, Zod, React Hook Form                               |
| Data       | Supabase Postgres + Realtime Broadcast, RLS, idempotent migrations         |

## How a match flows

1. The host creates a room (6-character code); friends join with the code.
2. `get_room_snapshot` is the single source of truth for every client.
3. Broadcast events only **signal a refetch** — state never travels through Realtime.
4. Clients drive `tick_room` every 2s; deadlines in the snapshot drive all countdowns, so no client-side phase logic exists.
5. `score_round` runs in SQL at each phase boundary.

Scoring per game:

- **Would You Rather?** — 50 for the vote + 100 for backing the majority.
- **Most Likely To** — 100 for the top-voted player + 25 for everyone who voted the winner.
- **Guess the Friend** — 150 per correct guess + 25 for each correct guess of *your* answer.
- **Rapid Fire Trivia** — 100 per correct answer + `round(50 × (1 − response_ms / 15000))` speed bonus.
- **Hot Takes** — 50 for the vote + 100 for backing the majority.
- **Superlatives** — 100 for the top-voted player + 25 for everyone who voted the winner.
- **Draw and Guess** — 100 per correct guess + up to 100 speed bonus; the artist earns 50 for every player who solves the drawing.
- **Chaos Roulette** — each round uses its mini-game's scoring: WYR/Hot Takes (vote +50, majority +100), Superlatives (lead +100, caller +25) and Trivia (+100 correct, up to +50 speed).

## Project structure

```
src/
├─ app/                  # App Router pages + API route handlers
│  ├─ (app)/             # Landing, games, create/join, room lobby, /room/[code]/play,
│  │                     # /crews, /leaderboard, /profile, /recover, /results/[code]
│  └─ api/rooms/         # join, start, submissions, guesses, draw-guesses, tick, heartbeat, cancel, crew
│     api/account/       # claim, rotate, recover
│     api/crews/         # create, join, leave, disband
│     api/leaderboard/   # global and per-crew boards
│     api/events/        # first-party page-view beacon
├─ components/
│  ├─ play/              # Round play UI + realtime sync hook per game
│  ├─ room/              # Lobby, presence, lifecycle controls
│  ├─ app/               # Forms, guest chip, identity fields, crews, profile, recap actions
│  ├─ landing/           # Cinematic landing page
│  ├─ pwa/               # Production service-worker registration
│  ├─ analytics/         # Client page-view tracker
│  └─ i18n/              # Language switcher
├─ games/                # Per-game registry entries: draw-and-guess, chaos-roulette, etc.
├─ i18n/                 # English + Bengali dictionaries, locale provider, <T /> helper
├─ lib/
│  ├─ rooms/             # Room service, context, snapshot types
│  ├─ accounts/          # Recovery-key hashing + account service
│  ├─ crews/             # Crews, leaderboard and room-tag service
│  ├─ recaps/            # Match recap schema, service and formatting
│  ├─ analytics/         # First-party event recording service
│  ├─ supabase/          # Browser + server (service-role) clients
│  └─ realtime/          # Broadcast helpers
└─ config/               # Game catalogue
assets/fonts/            # OFL display fonts read only by the recap OG image route
public/                  # PWA manifest icons, service worker, offline shell, arcade doodles
supabase/migrations/     # Schema, engine functions, RLS, seeded prompts
supabase/rollback/       # Manual rollback scripts for every migration
docs/screenshots/        # Reviewed live-site and local-production captures
docs/ASSETS.md           # Font, icon and artwork license inventory
```

## Run it locally

```bash
git clone https://github.com/ifazulhq/chaos-club.git
cd chaos-club
npm install
```

Start a local Supabase stack and apply the migrations (schema, engine, RLS, prompts). The Supabase local stack requires Docker:

```bash
npx supabase start
npx supabase db reset
```

`db reset` is for the disposable local stack only; never use it against the shared hosted database.

Configure `.env.local` (copy from `.env.example`):

| Variable                    | Notes                                                              |
| --------------------------- | ------------------------------------------------------------------ |
| `GUEST_COOKIE_SECRET`       | Any 32+ character random string. Never commit.                     |
| `ACCOUNT_RECOVERY_PEPPER`   | 32+ character random string. Must match across every environment sharing the database, or keys claimed on one deploy won't recover on another. Never commit. |
| `NEXT_PUBLIC_SUPABASE_URL`  | `http://127.0.0.1:54321` locally, or your `*.supabase.co` project. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | From `npx supabase status` / project API settings.             |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only. Never expose to the browser.                          |
| `NEXT_PUBLIC_SITE_URL`      | Canonical origin for metadata and OG cards; defaults to `https://chaos-club-blue.vercel.app`. Keep this production URL in the existing project's preview and production environments. |

Generate a cookie secret with:

```bash
node -e "console.log(crypto.randomUUID() + crypto.randomUUID())"
```

Then:

```bash
npm run dev   # http://localhost:3000
```

## Scripts

| Script             | Purpose                                         |
| ------------------ | ----------------------------------------------- |
| `npm run dev`      | Start the dev server                            |
| `npm run build`    | Production build                                |
| `npm run start`    | Serve the production build                      |
| `npm run lint`     | ESLint                                          |
| `npm run typecheck`| TypeScript type-check                           |
| `npm run test:e2e` | Playwright end-to-end suites (set `PLAYWRIGHT_BASE_URL` to test a preview or production) |

## Release verification

The following gates passed for the Phase 6 release on **25 December 2026**:

| Target | Checks | Result |
| ------ | ------ | ------ |
| Vercel preview | Full Playwright suite: accounts, crews, recaps, all eight games, responsive UI, motion, PWA, i18n and analytics | **49/49 passed** · 20.2m |
| Local production build | Phase 6 browser suite: Draw and Guess, Roulette, i18n, PWA and analytics | **6/6 passed** · 1.0m |
| Live production | Six Phase 6 checks, five account/crew/recap checks and four legacy live-game checks | **15/15 passed** · 9.3m |
| Live production PWA | Manifest/icons/metadata, service-worker activation, caches, offline fallback, API cache exclusion and reconnect recovery | **30/30 passed** |

TypeScript, ESLint and the production build also passed. The full preview and 15-test production browser gates ran serially with **zero retries and zero skips**, using isolated Chromium contexts. The local production Phase 6 gate used the shared hosted Supabase project, not a local database. Explicitly marked E2E data was cleaned afterwards; unmarked user data was preserved.

To run the browser suite against your own local server:

```bash
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e -- --workers=1
```

Use `npm run build` followed by `npm run start` in another terminal when testing production-only service-worker registration. Tests use real room flows and create E2E-marked data; use a disposable local database, or an explicitly authorized preview/production environment with scoped cleanup.

## Deployment

The live site uses the existing **`chaos-club` Vercel project** and hosted **Supabase project**. Vercel's GitHub integration builds branch previews and automatically deploys approved merges into **`master`** to **https://chaos-club-blue.vercel.app**. The Phase 6 release was published through this integration; no manual production deploy was needed.

For changes to this repository:

1. Work on a feature/docs branch, commit logical steps and push the branch. Do not push directly to `master`.
2. For database changes, back up the existing database and apply approved expand-only migrations before the application release. Keep a manual rollback for every migration in `supabase/rollback/`; never reset the shared hosted database.
3. Pass typecheck, lint and build, then verify the Vercel preview with Playwright and review responsive screenshots before merging application changes.
4. Open a pull request and merge only after approval. The existing Vercel integration publishes the merge automatically.
5. Verify production and remove only explicitly marked test data, preserving real users, rooms and crews.

Keep the existing Vercel project, Supabase project and domain configuration; do not recreate or re-link them for a release. Keep `NEXT_PUBLIC_SITE_URL=https://chaos-club-blue.vercel.app` in both preview and production. All other environment variables are listed above; the service-role key, guest-cookie secret and recovery pepper must remain server-only and must never be committed.

## Notes

- Guests are identified by a signed HttpOnly cookie holding nickname and avatar; there are no passwords or emails. Claiming a recovery key is the only way to make a guest portable across browsers.
- The recovery key is shown once and stored only as a peppered HMAC-SHA256 digest. Account, crew and recap endpoints never return key material or other players' guest ids.
- Recap cards read their display fonts from `assets/fonts/` at request time in the OG route only; they are never served as web fonts. See [docs/ASSETS.md](docs/ASSETS.md).
- Server deadlines continue to elapse during a disconnect; the next successful `tick_room` processes overdue phases or cancels an empty room.
- The service worker (`public/sw.js`) registers only in production builds; it precaches the offline shell, manifest and icons, never caches `/api/` responses, and serves `/offline.html` for failed navigations.
- Analytics are first-party only: the client beacon posts `page_view` to `POST /api/events` (skipped on localhost and when Do Not Track is set), while room lifecycle events are recorded server-side. The visitor id is a random local UUID stored in `localStorage`/cookie (`chaos-visitor`), with no third-party script.
- i18n scope: landing copy, navigation, page headings, FAQ, steps and create/join forms are translated (English + Bengali). Game registry data, prompt/word content, gameplay HUD, Crew/Profile/Leaderboard panel bodies, recovery-form internals and some guest errors remain English.
- Release verification used real multiplayer flows in isolated Playwright Chromium contexts against the Vercel preview and live production deployment; see [Release verification](#release-verification) for the exact gate scope.
