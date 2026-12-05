-- CHAOS CLUB core schema.
-- Server-authoritative rooms, rounds, submissions, guesses and scores.

create type public.room_status as enum (
  'WAITING',
  'STARTING',
  'IN_PROGRESS',
  'ROUND_SUBMISSION',
  'ROUND_REVEAL',
  'ROUND_SCORING',
  'FINISHED',
  'CANCELLED'
);

create type public.player_status as enum ('ACTIVE', 'LEFT', 'KICKED');

create type public.game_slug as enum (
  'would-you-rather',
  'most-likely-to',
  'guess-the-friend',
  'rapid-fire-trivia'
);

create table public.guests (
  id uuid primary key,
  nickname text not null check (char_length(nickname) between 2 and 16),
  avatar text not null check (avatar in ('violet', 'coral', 'lime', 'sky', 'amber')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table public.game_rules (
  game_slug public.game_slug primary key,
  min_players smallint not null check (min_players between 2 and 8),
  max_players smallint not null check (max_players between 2 and 8),
  total_rounds smallint not null check (total_rounds between 1 and 20),
  submission_seconds smallint not null check (submission_seconds between 5 and 120),
  reveal_seconds smallint not null check (reveal_seconds between 3 and 120),
  scoring_seconds smallint not null default 5 check (scoring_seconds between 2 and 30),
  prep_seconds smallint not null default 3 check (prep_seconds between 0 and 30),
  countdown_seconds smallint not null default 3 check (countdown_seconds between 1 and 10),
  constraint game_players_range check (min_players <= max_players)
);

insert into public.game_rules (
  game_slug,
  min_players,
  max_players,
  total_rounds,
  submission_seconds,
  reveal_seconds,
  scoring_seconds,
  prep_seconds,
  countdown_seconds
) values
  ('would-you-rather', 3, 8, 8, 20, 8, 5, 3, 3),
  ('most-likely-to', 4, 8, 8, 20, 8, 5, 3, 3),
  ('guess-the-friend', 3, 8, 6, 25, 20, 6, 3, 3),
  ('rapid-fire-trivia', 2, 8, 10, 15, 6, 4, 3, 3);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  game_slug public.game_slug not null references public.game_rules(game_slug),
  host_guest_id uuid not null references public.guests(id) on delete restrict,
  status public.room_status not null default 'WAITING',
  min_players smallint not null check (min_players between 2 and 8),
  max_players smallint not null check (max_players between 2 and 8),
  total_rounds smallint not null check (total_rounds between 1 and 20),
  current_round smallint not null default 0 check (current_round between 0 and total_rounds),
  state_version integer not null default 1 check (state_version > 0),
  deadline_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  cancelled_at timestamptz,
  idle_expires_at timestamptz not null default (now() + interval '30 minutes'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rooms_players_range check (min_players <= max_players)
);

create table public.room_players (
  room_id uuid not null references public.rooms(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  status public.player_status not null default 'ACTIVE',
  score integer not null default 0 check (score >= 0),
  round_wins smallint not null default 0 check (round_wins >= 0),
  total_response_ms bigint not null default 0 check (total_response_ms >= 0),
  answers_count integer not null default 0 check (answers_count >= 0),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (room_id, guest_id)
);

create table public.game_prompts (
  id bigint generated always as identity primary key,
  game_slug public.game_slug not null references public.game_rules(game_slug),
  public_payload jsonb not null check (jsonb_typeof(public_payload) = 'object'),
  secret_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(secret_payload) = 'object'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round_number smallint not null check (round_number > 0),
  prompt_id bigint references public.game_prompts(id) on delete set null,
  public_payload jsonb not null check (jsonb_typeof(public_payload) = 'object'),
  secret_payload jsonb not null default '{}'::jsonb check (jsonb_typeof(secret_payload) = 'object'),
  opened_at timestamptz not null default now(),
  submission_deadline_at timestamptz not null,
  reveal_deadline_at timestamptz,
  scored_at timestamptz,
  created_at timestamptz not null default now(),
  unique (room_id, round_number)
);

create table public.round_options (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  author_guest_id uuid not null references public.guests(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 180),
  display_order smallint not null check (display_order >= 0),
  created_at timestamptz not null default now(),
  unique (round_id, author_guest_id),
  unique (round_id, display_order)
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  submitted_at timestamptz not null default now(),
  response_ms integer not null default 0 check (response_ms >= 0),
  is_correct boolean,
  unique (round_id, guest_id)
);

create table public.round_scores (
  round_id uuid not null references public.rounds(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  points integer not null default 0 check (points >= 0),
  won boolean not null default false,
  breakdown jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (round_id, guest_id)
);

create table public.gtf_guesses (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  guesser_guest_id uuid not null references public.guests(id) on delete cascade,
  option_id uuid not null references public.round_options(id) on delete cascade,
  guessed_author_guest_id uuid not null references public.guests(id) on delete cascade,
  is_correct boolean,
  created_at timestamptz not null default now(),
  unique (round_id, guesser_guest_id, option_id),
  constraint gtf_no_self_guess check (guesser_guest_id <> guessed_author_guest_id)
);

create table public.room_events (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null check (count > 0)
);

create index rooms_status_deadline_idx on public.rooms (status, deadline_at);
create index rooms_idle_expires_idx on public.rooms (idle_expires_at);
create index room_players_room_status_idx on public.room_players (room_id, status);
create index room_players_guest_idx on public.room_players (guest_id);
create index game_prompts_game_active_idx on public.game_prompts (game_slug, active);
create index rounds_room_round_idx on public.rounds (room_id, round_number);
create index round_options_round_idx on public.round_options (round_id, display_order);
create index submissions_round_idx on public.submissions (round_id);
create index submissions_guest_idx on public.submissions (guest_id);
create index round_scores_round_idx on public.round_scores (round_id);
create index gtf_guesses_round_idx on public.gtf_guesses (round_id);
create index gtf_guesses_guesser_idx on public.gtf_guesses (guesser_guest_id);
create index room_events_room_created_idx on public.room_events (room_id, created_at desc);
create index rate_limits_window_idx on public.rate_limits (window_start);

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

create trigger rooms_set_updated_at
before update on public.rooms
for each row
execute function public.set_updated_at();
