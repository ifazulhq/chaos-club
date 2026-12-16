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

Round timers are owned by the server per game (submission / reveal / scoring / prep / countdown), and any phase fast-forwards the moment every player has locked in — no dead time waiting on a clock.

## Screenshots

Round reveal, straight from the live production match:

![Would You Rather round reveal on the live deployment](docs/screenshots/reveal.png)

Final standings:

![Match complete screen with final standings](docs/screenshots/final.png)

## Highlights

- **Server-authoritative state machine** — `WAITING → STARTING → ROUND_SUBMISSION → ROUND_REVEAL → ROUND_SCORING → FINISHED`, advanced by the `tick_room` Postgres function with server-set deadlines.
- **Idempotent submissions and guesses** — unique database constraints make repeated locks safe; a round can never be scored twice.
- **Realtime with an honest fallback** — Supabase Realtime Broadcast keeps every client in step; if the channel drops, a 5s snapshot poll, 2s tick and 15s heartbeat carry the room.
- **Zero-trust scoring** — all points (majority bonuses, vote tallies, GTF guesses, trivia speed bonus) are computed in SQL. Clients never submit scores.
- **Reconnect-friendly** — identity is a signed HttpOnly guest cookie; late joins, expiries and disconnects all resolve from the same snapshot.
- **Defense in depth** — Postgres RLS per role, rate-limited room APIs, Zod-validated payloads, no secrets on the client.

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

## Project structure

```
src/
├─ app/                  # App Router pages + API route handlers
│  ├─ (app)/             # Landing, games, create/join, room lobby, /room/[code]/play
│  └─ api/rooms/         # join, start, submissions, guesses, tick, heartbeat, cancel
├─ components/
│  ├─ play/              # Round play UI + realtime sync hook per game
│  ├─ room/              # Lobby, presence, lifecycle controls
│  ├─ app/               # Forms, guest chip, identity fields
│  └─ landing/           # Cinematic landing page
├─ lib/
│  ├─ rooms/             # Room service, context, snapshot types
│  ├─ supabase/          # Browser + server (service-role) clients
│  └─ realtime/          # Broadcast helpers
└─ config/               # Game catalogue
supabase/migrations/     # Schema, engine functions, RLS, seeded prompts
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
| `NEXT_PUBLIC_SUPABASE_URL`  | `http://127.0.0.1:54321` locally, or your `*.supabase.co` project. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | From `npx supabase status` / project API settings.             |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only. Never expose to the browser.                          |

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
| `npm run test:e2e` | Playwright landing checks (set `PLAYWRIGHT_BASE_URL` to test a preview) |

## Deployment

The live deployment runs on Vercel with a hosted Supabase project.

1. **Database** — from the repo root:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote
   ```

2. **Hosting** — create the env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GUEST_COOKIE_SECRET`) and deploy:

   ```bash
   npx vercel link
   npx vercel env add NEXT_PUBLIC_SUPABASE_URL --environment production,preview
   # ...repeat for the remaining variables
   npx vercel deploy --prod
   ```

## Notes

- No accounts — guests are identified by a signed HttpOnly cookie holding nickname and avatar.
- If every client disconnects mid-round, the clock pauses; the next tick fast-forwards the room when someone returns.
- Verified end-to-end with multi-browser Puppeteer matches against both local Supabase and the production deployment.
