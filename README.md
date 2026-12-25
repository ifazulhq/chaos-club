# CHAOS CLUB

> The group chat, weaponised.

CHAOS CLUB is a server-authoritative multiplayer party game platform. Up to eight friends join one room, and every vote, guess and point is computed on the server — no client ever decides the score.

**Play it live: [chaos-club-blue.vercel.app](https://chaos-club-blue.vercel.app)**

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

Round timers are owned by the server per game (submission / reveal / scoring / prep / countdown), and any phase fast-forwards the moment every player has locked in — no dead time waiting on a clock.

## Screenshots

Round reveal, straight from the live production match:

![Would You Rather round reveal on the live deployment](docs/screenshots/reveal.png)

Final standings:

![Match complete screen with final standings](docs/screenshots/final.png)

Shareable match recap (Phase 5):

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
- **Installable PWA** — web app manifest, four icons, a production service worker with versioned caches and an offline fallback page (`/offline.html`) that works with zero network.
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

1. The host creates a room (6-letter code); friends join with the code.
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
docs/screenshots/        # Live deployment captures used in this README
docs/ASSETS.md           # Font, icon and artwork license inventory
```

## Run it locally

```bash
git clone https://github.com/ifazulhq/chaos-club.git
cd chaos-club
npm install
```

Start a local Supabase stack and apply the migrations (schema, engine, RLS, prompts):

```bash
npx supabase start
npx supabase db reset
```

Configure `.env.local` (copy from `.env.example`):

| Variable                    | Notes                                                              |
| --------------------------- | ------------------------------------------------------------------ |
| `GUEST_COOKIE_SECRET`       | Any 32+ character random string. Never commit.                     |
| `ACCOUNT_RECOVERY_PEPPER`   | 32+ character random string. Must match across every environment sharing the database, or keys claimed on one deploy won't recover on another. Never commit. |
| `NEXT_PUBLIC_SUPABASE_URL`  | `http://127.0.0.1:54321` locally, or your `*.supabase.co` project. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | From `npx supabase status` / project API settings.             |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only. Never expose to the browser.                          |
| `NEXT_PUBLIC_SITE_URL`      | Optional; canonical origin for metadata and OG cards (defaults to the production URL). |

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

## Deployment

The live deployment runs on Vercel with a hosted Supabase project.

1. **Database** — from the repo root:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote
   ```

2. **Hosting** — create the env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GUEST_COOKIE_SECRET`, `ACCOUNT_RECOVERY_PEPPER`, `NEXT_PUBLIC_SITE_URL`) and deploy:

   ```bash
   npx vercel link
   npx vercel env add NEXT_PUBLIC_SUPABASE_URL --environment production,preview
   # ...repeat for the remaining variables
   npx vercel deploy --prod
   ```

## Notes

- Guests are identified by a signed HttpOnly cookie holding nickname and avatar; there are no passwords or emails. Claiming a recovery key is the only way to make a guest portable across browsers.
- The recovery key is shown once and stored only as a peppered HMAC-SHA256 digest. Account, crew and recap endpoints never return key material or other players' guest ids.
- Recap cards read their display fonts from `assets/fonts/` at request time in the OG route only; they are never served as web fonts. See [docs/ASSETS.md](docs/ASSETS.md).
- If every client disconnects mid-round, the clock pauses; the next tick fast-forwards the room when someone returns.
- The service worker (`public/sw.js`) registers only in production builds; it precaches the offline shell, manifest and icons, never caches `/api/` responses, and serves `/offline.html` for failed navigations.
- Analytics are first-party only: the client beacon posts `page_view` to `POST /api/events` (skipped on localhost and when Do Not Track is set), while room lifecycle events are recorded server-side. The visitor id is a random local UUID stored in `localStorage`/cookie (`chaos-visitor`), with no third-party script.
- i18n scope: landing copy, navigation, page headings, FAQ, steps and create/join forms are translated (English + Bengali). Game registry data, prompt/word content, gameplay HUD, Crew/Profile/Leaderboard panel bodies, recovery-form internals and some guest errors remain English.
- Verified end-to-end with multi-browser Playwright matches against local Supabase, the Vercel preview and the production deployment.
