-- Phase 6 expand step: two new engines + first-party analytics.
-- Draw and Guess ("draw-guess") and Chaos Roulette ("roulette") reuse the
-- existing round state machine. Everything here is additive: new nullable
-- columns, new tables, new game rows, and redefined functions whose old
-- bodies are preserved in supabase/rollback/. Existing games keep their exact
-- behaviour because every engine branch now reads coalesce(round.engine, rules.engine).

alter table public.game_rules drop constraint game_rules_engine_check;
alter table public.game_rules add constraint game_rules_engine_check
  check (engine in ('binary-vote', 'player-vote', 'author-guess', 'trivia', 'draw-guess', 'roulette'));

-- Per-round engine + source. NULL on existing rounds means "use game_rules".
-- For Chaos Roulette each round stores the mini-game it spun (source_slug) and
-- that mini-game's engine; for Draw and Guess the drawer rotates per round.
alter table public.rounds add column engine text;
alter table public.rounds add column source_slug text;
alter table public.rounds add column drawer_guest_id uuid references public.guests(id) on delete set null;

alter table public.rounds add constraint rounds_engine_check
  check (engine is null or engine in ('binary-vote', 'player-vote', 'author-guess', 'trivia', 'draw-guess'));
alter table public.rounds add constraint rounds_source_slug_format_check
  check (source_slug is null or source_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

create index rounds_drawer_idx on public.rounds (drawer_guest_id) where drawer_guest_id is not null;

-- Draw and Guess ---------------------------------------------------------------

create table public.draw_guesses (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  guesser_guest_id uuid not null references public.guests(id) on delete cascade,
  guess_text text not null check (char_length(guess_text) between 1 and 40),
  normalized_guess text not null,
  is_correct boolean not null default false,
  response_ms integer not null default 0 check (response_ms >= 0),
  created_at timestamptz not null default now()
);

create index draw_guesses_round_idx on public.draw_guesses (round_id, created_at);
create index draw_guesses_round_guesser_idx on public.draw_guesses (round_id, guesser_guest_id);
create unique index draw_guesses_one_correct_idx
  on public.draw_guesses (round_id, guesser_guest_id) where is_correct;

alter table public.draw_guesses enable row level security;
revoke all on public.draw_guesses from anon, authenticated;
grant select, insert, update, delete on public.draw_guesses to service_role;

-- First-party analytics ---------------------------------------------------------
-- Anonymous, first-party event log: no IPs, no cookies beyond a random local id.

create table public.analytics_events (
  id bigint generated always as identity primary key,
  name text not null check (name in ('page_view', 'room_created', 'room_joined', 'room_started', 'match_finished')),
  path text check (path is null or char_length(path) <= 200),
  visitor_id text check (visitor_id is null or visitor_id ~ '^[A-Za-z0-9-]{8,64}$'),
  locale text check (locale is null or locale in ('en', 'bn')),
  game_slug text check (game_slug is null or (char_length(game_slug) between 2 and 40 and game_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')),
  room_code text check (room_code is null or room_code ~ '^[A-Z0-9]{6}$'),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index analytics_events_name_created_idx on public.analytics_events (name, created_at desc);
create index analytics_events_room_code_idx on public.analytics_events (room_code) where room_code is not null;

alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from anon, authenticated;
grant select, insert on public.analytics_events to service_role;
grant usage, select on sequence public.analytics_events_id_seq to service_role;

-- Rules + prompt bank for the two new games ---------------------------------------

insert into public.game_rules (
  game_slug, engine, min_players, max_players, total_rounds,
  submission_seconds, reveal_seconds, scoring_seconds, prep_seconds, countdown_seconds
) values
  ('draw-and-guess', 'draw-guess', 3, 8, 6, 60, 30, 5, 3, 3),
  ('chaos-roulette', 'roulette', 3, 8, 6, 20, 8, 5, 3, 3);

insert into public.game_prompts (game_slug, public_payload, secret_payload) values
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"pizza","aliases":["pizza pie"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"birthday cake","aliases":["cake"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"ice cream cone","aliases":["ice cream","icecream"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"hamburger","aliases":["burger"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"popcorn","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"banana","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"taco","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Food"}$j$::jsonb, $j${"word":"cupcake","aliases":["cup cake"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"penguin","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"jellyfish","aliases":["jelly fish"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"octopus","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"snail","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"dinosaur","aliases":["dino","t rex","trex"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"bat","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"peacock","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Animals"}$j$::jsonb, $j${"word":"goldfish","aliases":["gold fish"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"umbrella","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"toothbrush","aliases":["tooth brush"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"guitar","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"candle","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"kite","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"alarm clock","aliases":["clock"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"key","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Objects"}$j$::jsonb, $j${"word":"lantern","aliases":["lamp"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Places"}$j$::jsonb, $j${"word":"lighthouse","aliases":["light house"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Places"}$j$::jsonb, $j${"word":"volcano","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Places"}$j$::jsonb, $j${"word":"sandcastle","aliases":["sand castle"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Places"}$j$::jsonb, $j${"word":"waterfall","aliases":["water fall"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Places"}$j$::jsonb, $j${"word":"bridge","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Places"}$j$::jsonb, $j${"word":"igloo","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Actions"}$j$::jsonb, $j${"word":"skiing","aliases":["ski"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Actions"}$j$::jsonb, $j${"word":"swimming","aliases":["swim"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Actions"}$j$::jsonb, $j${"word":"riding a bike","aliases":["bicycle","bike","cycling"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Actions"}$j$::jsonb, $j${"word":"fishing","aliases":["fish"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Actions"}$j$::jsonb, $j${"word":"juggling","aliases":["juggle"]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Characters"}$j$::jsonb, $j${"word":"robot","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Characters"}$j$::jsonb, $j${"word":"ghost","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Characters"}$j$::jsonb, $j${"word":"dragon","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Characters"}$j$::jsonb, $j${"word":"mermaid","aliases":[]}$j$::jsonb),
  ('draw-and-guess', $j${"category":"Characters"}$j$::jsonb, $j${"word":"snowman","aliases":["snow man"]}$j$::jsonb);

-- Guess normalisation: lowercase, strip punctuation, collapse whitespace. ---------

create or replace function public.normalize_guess(p_text text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select btrim(regexp_replace(lower(coalesce(p_text, '')), '[^a-z0-9]+', ' ', 'g'));
$$;

-- Deal a round: rotating drawer for draw-guess, mixed-mode wheel for roulette. -----

create or replace function public.deal_round(
  p_room uuid,
  p_round_number integer
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_rules public.game_rules%rowtype;
  v_source_rules public.game_rules%rowtype;
  v_prompt public.game_prompts%rowtype;
  v_opened_at timestamptz := clock_timestamp();
  v_deadline timestamptz;
  v_engine text;
  v_source text;
  v_drawer uuid;
  v_drawers uuid[];
  v_active integer;
  v_prev_source text;
  v_public jsonb;
  v_candidates text[];
  v_mode text;
begin
  select * into v_room from public.rooms where id = p_room;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  select * into v_rules from public.game_rules where game_slug = v_room.game_slug;
  v_engine := v_rules.engine;
  v_source := v_room.game_slug;

  if v_rules.engine = 'draw-guess' then
    -- Rotating drawer: active players in join order, cycling every round.
    select array_agg(rp.guest_id order by rp.joined_at, rp.guest_id)
    into v_drawers
    from public.room_players rp
    where rp.room_id = p_room and rp.status = 'ACTIVE';

    v_active := coalesce(array_length(v_drawers, 1), 0);
    if v_active = 0 then
      raise exception 'NO_PLAYERS';
    end if;

    v_drawer := v_drawers[((p_round_number - 1) % v_active) + 1];

    select * into v_prompt
    from public.game_prompts
    where game_slug = v_room.game_slug
      and active
      and id not in (
        select prompt_id from public.rounds
        where room_id = p_room and prompt_id is not null
      )
    order by random()
    limit 1;

    if not found then
      select * into v_prompt
      from public.game_prompts
      where game_slug = v_room.game_slug and active
      order by random()
      limit 1;
    end if;

    if not found then
      raise exception 'NO_PROMPTS';
    end if;

    v_public := v_prompt.public_payload || jsonb_build_object(
      'wordLength', char_length(coalesce(v_prompt.secret_payload->>'word', ''))
    );

  elsif v_rules.engine = 'roulette' then
    -- Mixed-mode wheel: one of four mini-games, never the same twice in a row.
    select r.source_slug into v_prev_source
    from public.rounds r
    where r.room_id = p_room and r.round_number = p_round_number - 1;

    select array_agg(m.slug order by random())
    into v_candidates
    from unnest(array['would-you-rather', 'hot-takes', 'superlatives', 'rapid-fire-trivia']) as m(slug)
    where m.slug is distinct from coalesce(v_prev_source, '');

    if v_candidates is null then
      v_candidates := array['would-you-rather', 'hot-takes', 'superlatives', 'rapid-fire-trivia'];
    end if;

    v_mode := null;
    foreach v_source in array v_candidates loop
      select * into v_prompt
      from public.game_prompts
      where game_slug = v_source
        and active
        and id not in (
          select prompt_id from public.rounds
          where room_id = p_room and prompt_id is not null
        )
      order by random()
      limit 1;

      if not found then
        select * into v_prompt
        from public.game_prompts
        where game_slug = v_source and active
        order by random()
        limit 1;
      end if;

      if found then
        v_mode := v_source;
        exit;
      end if;
    end loop;

    if v_mode is null then
      raise exception 'NO_PROMPTS';
    end if;

    v_source := v_mode;
    select * into v_source_rules from public.game_rules where game_slug = v_source;
    v_engine := v_source_rules.engine;
    v_public := v_prompt.public_payload;

  else
    select * into v_prompt
    from public.game_prompts
    where game_slug = v_room.game_slug
      and active
      and id not in (
        select prompt_id from public.rounds
        where room_id = p_room and prompt_id is not null
      )
    order by random()
    limit 1;

    if not found then
      select * into v_prompt
      from public.game_prompts
      where game_slug = v_room.game_slug and active
      order by random()
      limit 1;
    end if;

    if not found then
      raise exception 'NO_PROMPTS';
    end if;

    v_public := v_prompt.public_payload;
  end if;

  v_deadline := v_opened_at + make_interval(secs => v_rules.submission_seconds);

  insert into public.rounds (
    room_id,
    round_number,
    prompt_id,
    public_payload,
    secret_payload,
    opened_at,
    submission_deadline_at,
    engine,
    source_slug,
    drawer_guest_id
  )
  values (
    p_room,
    p_round_number,
    v_prompt.id,
    v_public,
    v_prompt.secret_payload,
    v_opened_at,
    v_deadline,
    v_engine,
    v_source,
    v_drawer
  );

  update public.rooms
  set
    status = 'ROUND_SUBMISSION',
    current_round = p_round_number,
    deadline_at = v_deadline,
    idle_expires_at = clock_timestamp() + interval '2 hours',
    state_version = state_version + 1
  where id = p_room;

  insert into public.room_events (room_id, event_type, payload)
  values (
    p_room,
    'ROUND_STARTED',
    jsonb_build_object(
      'round', p_round_number,
      'deadlineAt', v_deadline,
      'engine', v_engine,
      'sourceSlug', v_source,
      'drawerGuestId', v_drawer
    )
  );
end;
$$;

-- Scoring: engine-keyed branches read the round's engine first. -------------------

create or replace function public.score_round(
  p_room uuid,
  p_round uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_round public.rounds%rowtype;
  v_rules public.game_rules%rowtype;
  v_engine text;
  v_a integer;
  v_b integer;
  v_majority text;
begin
  select * into v_round from public.rounds where id = p_round;
  if not found then
    raise exception 'ROUND_NOT_FOUND';
  end if;

  if v_round.scored_at is not null then
    return;
  end if;

  select * into v_room from public.rooms where id = p_room;
  select * into v_rules from public.game_rules where game_slug = v_room.game_slug;
  v_engine := coalesce(v_round.engine, v_rules.engine);

  delete from public.round_scores where round_id = p_round;

  if v_engine = 'binary-vote' then
    select
      count(*) filter (where s.payload->>'choice' = 'A'),
      count(*) filter (where s.payload->>'choice' = 'B')
    into v_a, v_b
    from public.submissions s
    join public.room_players rp
      on rp.room_id = p_room
      and rp.guest_id = s.guest_id
      and rp.status = 'ACTIVE'
    where s.round_id = p_round;

    v_majority := case when v_a > v_b then 'A' when v_b > v_a then 'B' else null end;

    insert into public.round_scores (round_id, guest_id, points, breakdown)
    select
      p_round,
      rp.guest_id,
      case
        when s.id is null then 0
        else 50 + case
          when v_majority is not null and s.payload->>'choice' = v_majority then 100
          else 0
        end
      end,
      jsonb_build_object('vote', s.payload->>'choice', 'majority', v_majority)
    from public.room_players rp
    left join public.submissions s
      on s.round_id = p_round and s.guest_id = rp.guest_id
    where rp.room_id = p_room and rp.status = 'ACTIVE';

  elsif v_engine = 'player-vote' then
    with votes as (
      select
        s.payload->>'targetGuestId' as target,
        count(*)::integer as n
      from public.submissions s
      join public.room_players rp
        on rp.room_id = p_room
        and rp.guest_id = s.guest_id
        and rp.status = 'ACTIVE'
      where s.round_id = p_round
        and s.payload->>'targetGuestId' <> s.guest_id::text
      group by 1
    ), top as (
      select coalesce(max(n), 0) as n from votes
    ), winners as (
      select target from votes where n = (select n from top) and n > 0
    )
    insert into public.round_scores (round_id, guest_id, points, breakdown)
    select
      p_round,
      rp.guest_id,
      (case when rp.guest_id::text in (select target from winners) then 100 else 0 end)
      + (case when (
          select s.payload->>'targetGuestId'
          from public.submissions s
          where s.round_id = p_round and s.guest_id = rp.guest_id
        ) in (select target from winners) then 25 else 0 end),
      jsonb_build_object(
        'received', coalesce((select n from votes v where v.target = rp.guest_id::text), 0),
        'top', (select n from top)
      )
    from public.room_players rp
    where rp.room_id = p_room and rp.status = 'ACTIVE';

  elsif v_engine = 'author-guess' then
    update public.gtf_guesses g
    set is_correct = (g.guessed_author_guest_id = ro.author_guest_id)
    from public.round_options ro
    where g.round_id = p_round and ro.id = g.option_id;

    insert into public.round_scores (round_id, guest_id, points, breakdown)
    select
      p_round,
      rp.guest_id,
      coalesce((
        select count(*) from public.gtf_guesses g
        where g.round_id = p_round
          and g.guesser_guest_id = rp.guest_id
          and g.is_correct
      ), 0) * 150
      + coalesce((
        select count(*) from public.gtf_guesses g
        join public.round_options ro on ro.id = g.option_id
        where g.round_id = p_round
          and ro.author_guest_id = rp.guest_id
          and g.is_correct
      ), 0) * 25,
      jsonb_build_object(
        'correctGuesses', coalesce((
          select count(*) from public.gtf_guesses g
          where g.round_id = p_round
            and g.guesser_guest_id = rp.guest_id
            and g.is_correct
        ), 0),
        'timesGuessed', coalesce((
          select count(*) from public.gtf_guesses g
          join public.round_options ro on ro.id = g.option_id
          where g.round_id = p_round
            and ro.author_guest_id = rp.guest_id
            and g.is_correct
        ), 0)
      )
    from public.room_players rp
    where rp.room_id = p_room and rp.status = 'ACTIVE';

  elsif v_engine = 'trivia' then
    insert into public.round_scores (round_id, guest_id, points, breakdown)
    select
      p_round,
      rp.guest_id,
      case
        when s.is_correct then
          100 + greatest(0, round(50 * (1 - (s.response_ms::numeric / (v_rules.submission_seconds * 1000)))))::integer
        else 0
      end,
      jsonb_build_object(
        'correct', coalesce(s.is_correct, false),
        'speedBonus', case
          when s.is_correct then
            greatest(0, round(50 * (1 - (s.response_ms::numeric / (v_rules.submission_seconds * 1000)))))::integer
          else 0
        end
      )
    from public.room_players rp
    left join public.submissions s
      on s.round_id = p_round and s.guest_id = rp.guest_id
    where rp.room_id = p_room and rp.status = 'ACTIVE';

  elsif v_engine = 'draw-guess' then
    -- First correct guess per guesser scores 100 + up to 100 speed bonus.
    -- The drawer earns 50 per solver, capped at 250.
    with first_correct as (
      select distinct on (dg.guesser_guest_id) dg.guesser_guest_id, dg.response_ms
      from public.draw_guesses dg
      where dg.round_id = p_round and dg.is_correct
      order by dg.guesser_guest_id, dg.created_at, dg.id
    ), solved as (
      select
        fc.guesser_guest_id,
        greatest(
          0,
          round(100 * (1 - (least(fc.response_ms, v_rules.reveal_seconds * 1000)::numeric / (v_rules.reveal_seconds * 1000))))
        )::integer as speed
      from first_correct fc
    ), totals as (
      select count(*)::integer as n from solved
    )
    insert into public.round_scores (round_id, guest_id, points, breakdown)
    select
      p_round,
      rp.guest_id,
      case
        when rp.guest_id = v_round.drawer_guest_id
          then least((select n from totals) * 50, 250)
        else coalesce(100 + (select s.speed from solved s where s.guesser_guest_id = rp.guest_id), 0)
      end,
      case
        when rp.guest_id = v_round.drawer_guest_id then
          jsonb_build_object(
            'correctGuesses', (select n from totals),
            'drawerBonus', least((select n from totals) * 50, 250)
          )
        else
          jsonb_build_object(
            'correct', exists (select 1 from solved s where s.guesser_guest_id = rp.guest_id),
            'speedBonus', coalesce((select s.speed from solved s where s.guesser_guest_id = rp.guest_id), 0)
          )
      end
    from public.room_players rp
    where rp.room_id = p_room and rp.status = 'ACTIVE';

  else
    raise exception 'GAME_NOT_SUPPORTED';
  end if;

  update public.round_scores rs
  set won = rs.points > 0 and rs.points = (
    select max(inner_rs.points)
    from public.round_scores inner_rs
    where inner_rs.round_id = p_round
  )
  where rs.round_id = p_round;

  update public.room_players rp
  set
    score = rp.score + rs.points,
    round_wins = rp.round_wins + case when rs.won then 1 else 0 end,
    total_response_ms = rp.total_response_ms + coalesce(s.response_ms, 0),
    answers_count = rp.answers_count + case when s.id is not null then 1 else 0 end
  from public.round_scores rs
  left join public.submissions s
    on s.round_id = rs.round_id and s.guest_id = rs.guest_id
  where rp.room_id = p_room
    and rp.guest_id = rs.guest_id
    and rs.round_id = p_round;

  update public.rounds set scored_at = clock_timestamp() where id = p_round;
end;
$$;

-- Advance the state machine. Draw-guess ends submission when the drawer submits
-- and ends reveal early once every other active player has guessed correctly. ---

create or replace function public.tick_room(p_room uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_rules public.game_rules%rowtype;
  v_round public.rounds%rowtype;
  v_engine text;
  v_now timestamptz;
  v_anchor timestamptz;
  v_active integer;
  v_submitted integer;
  v_next_host uuid;
  v_changed boolean := false;
  v_iteration integer;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_room.status = 'FINISHED' or v_room.status = 'CANCELLED' then
    return jsonb_build_object('changed', false, 'room', to_jsonb(v_room));
  end if;

  select * into v_rules from public.game_rules where game_slug = v_room.game_slug;
  v_now := clock_timestamp();

  if v_room.idle_expires_at <= v_now then
    update public.rooms
    set
      status = 'CANCELLED',
      deadline_at = null,
      cancelled_at = v_now,
      state_version = state_version + 1
    where id = p_room
    returning * into v_room;

    insert into public.room_events (room_id, event_type)
    values (p_room, 'ROOM_EXPIRED');

    return jsonb_build_object('changed', true, 'room', to_jsonb(v_room));
  end if;

  if not exists (
    select 1 from public.guests g
    where g.id = v_room.host_guest_id
      and g.last_seen_at > v_now - interval '30 seconds'
  ) then
    select rp.guest_id into v_next_host
    from public.room_players rp
    where rp.room_id = p_room
      and rp.status = 'ACTIVE'
      and rp.guest_id <> v_room.host_guest_id
    order by rp.joined_at, rp.guest_id
    limit 1;

    if v_next_host is not null then
      update public.rooms
      set host_guest_id = v_next_host, state_version = state_version + 1
      where id = p_room
      returning * into v_room;

      insert into public.room_events (room_id, event_type, payload)
      values (p_room, 'HOST_CHANGED', jsonb_build_object('guestId', v_next_host));

      v_changed := true;
    end if;
  end if;

  if v_room.status = 'WAITING' then
    return jsonb_build_object('changed', v_changed, 'room', to_jsonb(v_room));
  end if;

  select count(*) into v_active
  from public.room_players
  where room_id = p_room and status = 'ACTIVE';

  if v_active = 0 then
    update public.rooms
    set
      status = 'CANCELLED',
      deadline_at = null,
      cancelled_at = v_now,
      state_version = state_version + 1
    where id = p_room
    returning * into v_room;

    insert into public.room_events (room_id, event_type)
    values (p_room, 'ROOM_EMPTY');

    return jsonb_build_object('changed', true, 'room', to_jsonb(v_room));
  end if;

  for v_iteration in 1..10 loop
    v_now := clock_timestamp();
    select * into v_room from public.rooms where id = p_room;

    exit when v_room.status in ('WAITING', 'FINISHED', 'CANCELLED');

    if v_room.deadline_at is not null and v_room.deadline_at > v_now then
      if v_room.status = 'ROUND_SUBMISSION' then
        select * into v_round
        from public.rounds
        where room_id = p_room and round_number = v_room.current_round;

        v_engine := coalesce(v_round.engine, v_rules.engine);

        select count(*) into v_active
        from public.room_players
        where room_id = p_room and status = 'ACTIVE';

        if v_engine = 'draw-guess' then
          if not exists (
            select 1 from public.submissions s
            where s.round_id = v_round.id
              and s.guest_id = v_round.drawer_guest_id
              and s.payload ? 'strokes'
          ) then
            exit;
          end if;
        else
          select count(*) into v_submitted
          from public.submissions s
          join public.room_players rp
            on rp.room_id = p_room
            and rp.guest_id = s.guest_id
            and rp.status = 'ACTIVE'
          where s.round_id = v_round.id;

          if v_submitted < v_active then
            exit;
          end if;
        end if;

      elsif v_room.status = 'ROUND_REVEAL' then
        select * into v_round
        from public.rounds
        where room_id = p_room and round_number = v_room.current_round;

        v_engine := coalesce(v_round.engine, v_rules.engine);

        if v_engine = 'draw-guess' then
          select count(*) into v_active
          from public.room_players
          where room_id = p_room
            and status = 'ACTIVE'
            and guest_id is distinct from v_round.drawer_guest_id;

          select count(distinct dg.guesser_guest_id) into v_submitted
          from public.draw_guesses dg
          join public.room_players rp
            on rp.room_id = p_room
            and rp.guest_id = dg.guesser_guest_id
            and rp.status = 'ACTIVE'
          where dg.round_id = v_round.id and dg.is_correct;

          if v_active = 0 or v_submitted < v_active then
            exit;
          end if;
        else
          exit;
        end if;

      else
        exit;
      end if;
    end if;

    if v_room.status = 'STARTING' then
      perform public.deal_round(p_room, 1);
      v_changed := true;

    elsif v_room.status = 'ROUND_SUBMISSION' then
      select * into v_round
      from public.rounds
      where room_id = p_room and round_number = v_room.current_round;

      v_engine := coalesce(v_round.engine, v_rules.engine);

      if v_engine = 'author-guess' then
        perform public.create_round_options(p_room, v_round.id);
      end if;

      v_anchor := least(v_now, v_round.submission_deadline_at);

      update public.rooms
      set
        status = 'ROUND_REVEAL',
        deadline_at = v_anchor + make_interval(secs => v_rules.reveal_seconds),
        idle_expires_at = v_now + interval '2 hours',
        state_version = state_version + 1
      where id = p_room
      returning * into v_room;

      update public.rounds
      set reveal_deadline_at = v_room.deadline_at
      where id = v_round.id;

      insert into public.room_events (room_id, event_type, payload)
      values (p_room, 'ROUND_REVEALED', jsonb_build_object('round', v_round.round_number));

      v_changed := true;

    elsif v_room.status = 'ROUND_REVEAL' then
      select * into v_round
      from public.rounds
      where room_id = p_room and round_number = v_room.current_round;

      perform public.score_round(p_room, v_round.id);

      v_anchor := least(v_now, coalesce(v_room.deadline_at, v_now));

      update public.rooms
      set
        status = 'ROUND_SCORING',
        deadline_at = v_anchor + make_interval(secs => v_rules.scoring_seconds),
        idle_expires_at = v_now + interval '2 hours',
        state_version = state_version + 1
      where id = p_room
      returning * into v_room;

      insert into public.room_events (room_id, event_type, payload)
      values (p_room, 'ROUND_SCORED', jsonb_build_object('round', v_round.round_number));

      v_changed := true;

    elsif v_room.status = 'ROUND_SCORING' then
      if v_room.current_round >= v_room.total_rounds then
        update public.rooms
        set
          status = 'FINISHED',
          deadline_at = null,
          finished_at = clock_timestamp(),
          state_version = state_version + 1
        where id = p_room
        returning * into v_room;

        insert into public.room_events (room_id, event_type)
        values (p_room, 'GAME_FINISHED');

        v_changed := true;
        exit;
      end if;

      select count(*) into v_active
      from public.room_players
      where room_id = p_room and status = 'ACTIVE';

      if v_active < v_room.min_players then
        update public.rooms
        set
          status = 'FINISHED',
          deadline_at = null,
          finished_at = clock_timestamp(),
          state_version = state_version + 1
        where id = p_room
        returning * into v_room;

        insert into public.room_events (room_id, event_type, payload)
        values (p_room, 'GAME_FINISHED_EARLY', jsonb_build_object('activePlayers', v_active));

        v_changed := true;
        exit;
      end if;

      v_anchor := least(v_now, coalesce(v_room.deadline_at, v_now));

      update public.rooms
      set
        status = 'IN_PROGRESS',
        deadline_at = v_anchor + make_interval(secs => v_rules.prep_seconds),
        idle_expires_at = v_now + interval '2 hours',
        state_version = state_version + 1
      where id = p_room
      returning * into v_room;

      v_changed := true;

    elsif v_room.status = 'IN_PROGRESS' then
      select count(*) into v_active
      from public.room_players
      where room_id = p_room and status = 'ACTIVE';

      if v_active < v_room.min_players then
        update public.rooms
        set
          status = 'FINISHED',
          deadline_at = null,
          finished_at = clock_timestamp(),
          state_version = state_version + 1
        where id = p_room
        returning * into v_room;

        insert into public.room_events (room_id, event_type, payload)
        values (p_room, 'GAME_FINISHED_EARLY', jsonb_build_object('activePlayers', v_active));

        v_changed := true;
        exit;
      end if;

      perform public.deal_round(p_room, v_room.current_round + 1);
      v_changed := true;
    end if;
  end loop;

  select * into v_room from public.rooms where id = p_room;
  return jsonb_build_object('changed', v_changed, 'room', to_jsonb(v_room));
end;
$$;

-- Submissions: engine follows the round; draw-guess accepts drawer strokes only. ---

create or replace function public.submit_answer(
  p_room uuid,
  p_guest uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_round public.rounds%rowtype;
  v_rules public.game_rules%rowtype;
  v_engine text;
  v_existing public.submissions%rowtype;
  v_submission public.submissions%rowtype;
  v_target uuid;
  v_text text;
  v_choice text;
  v_index integer;
  v_response integer;
  v_is_correct boolean;
  v_strokes jsonb := '[]'::jsonb;
  v_stroke jsonb;
  v_point jsonb;
  v_clean_points jsonb;
  v_stroke_count integer;
  v_total_points integer := 0;
  v_color integer;
  v_width integer;
  v_x numeric;
  v_y numeric;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if not exists (
    select 1 from public.room_players
    where room_id = p_room and guest_id = p_guest and status = 'ACTIVE'
  ) then
    raise exception 'NOT_MEMBER';
  end if;

  update public.guests set last_seen_at = clock_timestamp() where id = p_guest;
  update public.room_players set last_seen_at = clock_timestamp()
  where room_id = p_room and guest_id = p_guest;

  if v_room.status <> 'ROUND_SUBMISSION' then
    raise exception 'SUBMISSIONS_CLOSED';
  end if;

  select * into v_round
  from public.rounds
  where room_id = p_room and round_number = v_room.current_round;

  if not found then
    raise exception 'ROUND_NOT_FOUND';
  end if;

  select * into v_existing
  from public.submissions
  where round_id = v_round.id and guest_id = p_guest;

  if found then
    return jsonb_build_object(
      'submission', jsonb_build_object(
        'payload', v_existing.payload,
        'submittedAt', v_existing.submitted_at,
        'responseMs', v_existing.response_ms
      ),
      'duplicate', true
    );
  end if;

  if v_round.submission_deadline_at <= clock_timestamp() then
    raise exception 'ROUND_CLOSED';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'INVALID_PAYLOAD';
  end if;

  select * into v_rules from public.game_rules where game_slug = v_room.game_slug;
  v_engine := coalesce(v_round.engine, v_rules.engine);

  if v_engine = 'binary-vote' then
    v_choice := p_payload->>'choice';
    if v_choice is null or v_choice not in ('A', 'B') then
      raise exception 'INVALID_PAYLOAD';
    end if;
    p_payload := jsonb_build_object('choice', v_choice);

  elsif v_engine = 'player-vote' then
    if p_payload->>'targetGuestId' is null
      or p_payload->>'targetGuestId' !~ '^[0-9a-fA-F-]{36}$' then
      raise exception 'INVALID_PAYLOAD';
    end if;

    v_target := (p_payload->>'targetGuestId')::uuid;

    if v_target = p_guest then
      raise exception 'SELF_VOTE';
    end if;

    if not exists (
      select 1 from public.room_players
      where room_id = p_room and guest_id = v_target and status = 'ACTIVE'
    ) then
      raise exception 'INVALID_TARGET';
    end if;

    p_payload := jsonb_build_object('targetGuestId', v_target::text);

  elsif v_engine = 'author-guess' then
    v_text := btrim(coalesce(p_payload->>'text', ''));
    if char_length(v_text) < 1 or char_length(v_text) > 180 then
      raise exception 'INVALID_PAYLOAD';
    end if;
    p_payload := jsonb_build_object('text', v_text);

  elsif v_engine = 'trivia' then
    if p_payload->>'choiceIndex' is null
      or p_payload->>'choiceIndex' !~ '^[0-3]$' then
      raise exception 'INVALID_PAYLOAD';
    end if;

    v_index := (p_payload->>'choiceIndex')::integer;
    p_payload := jsonb_build_object('choiceIndex', v_index);
    v_is_correct := v_index = (v_round.secret_payload->>'correctIndex')::integer;

  elsif v_engine = 'draw-guess' then
    if v_round.drawer_guest_id is distinct from p_guest then
      raise exception 'NOT_DRAWER';
    end if;

    if p_payload->'strokes' is null or jsonb_typeof(p_payload->'strokes') <> 'array' then
      raise exception 'INVALID_PAYLOAD';
    end if;

    if octet_length((p_payload->'strokes')::text) > 64000 then
      raise exception 'INVALID_PAYLOAD';
    end if;

    v_stroke_count := jsonb_array_length(p_payload->'strokes');
    if v_stroke_count < 1 or v_stroke_count > 80 then
      raise exception 'INVALID_PAYLOAD';
    end if;

    for v_stroke in select value from jsonb_array_elements(p_payload->'strokes') loop
      if jsonb_typeof(v_stroke) <> 'object' then
        raise exception 'INVALID_PAYLOAD';
      end if;
      if v_stroke->>'c' is null or v_stroke->>'c' !~ '^[0-7]$' then
        raise exception 'INVALID_PAYLOAD';
      end if;
      if v_stroke->>'w' is null or v_stroke->>'w' !~ '^[0-9]{1,2}$' then
        raise exception 'INVALID_PAYLOAD';
      end if;

      v_color := (v_stroke->>'c')::integer;
      v_width := (v_stroke->>'w')::integer;
      if v_width < 2 or v_width > 32 then
        raise exception 'INVALID_PAYLOAD';
      end if;

      if jsonb_typeof(v_stroke->'p') is distinct from 'array' then
        raise exception 'INVALID_PAYLOAD';
      end if;
      if jsonb_array_length(v_stroke->'p') < 1 or jsonb_array_length(v_stroke->'p') > 400 then
        raise exception 'INVALID_PAYLOAD';
      end if;

      v_clean_points := '[]'::jsonb;
      for v_point in select value from jsonb_array_elements(v_stroke->'p') loop
        if jsonb_typeof(v_point) <> 'array' or jsonb_array_length(v_point) <> 2 then
          raise exception 'INVALID_PAYLOAD';
        end if;
        if jsonb_typeof(v_point->0) <> 'number' or jsonb_typeof(v_point->1) <> 'number' then
          raise exception 'INVALID_PAYLOAD';
        end if;
        v_x := (v_point->>0)::numeric;
        v_y := (v_point->>1)::numeric;
        if v_x < 0 or v_x > 1000 or v_y < 0 or v_y > 1000 then
          raise exception 'INVALID_PAYLOAD';
        end if;
        v_clean_points := v_clean_points || jsonb_build_array(
          jsonb_build_array(round(v_x)::integer, round(v_y)::integer)
        );
      end loop;

      v_total_points := v_total_points + jsonb_array_length(v_stroke->'p');
      if v_total_points > 3000 then
        raise exception 'INVALID_PAYLOAD';
      end if;

      v_strokes := v_strokes || jsonb_build_array(
        jsonb_build_object('c', v_color, 'w', v_width, 'p', v_clean_points)
      );
    end loop;

    p_payload := jsonb_build_object('strokes', v_strokes);

  else
    raise exception 'GAME_NOT_SUPPORTED';
  end if;

  v_response := greatest(
    0,
    least(
      v_rules.submission_seconds * 1000,
      floor(extract(epoch from (clock_timestamp() - v_round.opened_at)) * 1000)::integer
    )
  );

  insert into public.submissions (round_id, guest_id, payload, response_ms, is_correct)
  values (v_round.id, p_guest, p_payload, v_response, v_is_correct)
  on conflict (round_id, guest_id) do nothing
  returning * into v_submission;

  if v_submission.id is null then
    select * into v_submission
    from public.submissions
    where round_id = v_round.id and guest_id = p_guest;
  end if;

  return jsonb_build_object(
    'submission', jsonb_build_object(
      'payload', v_submission.payload,
      'submittedAt', v_submission.submitted_at,
      'responseMs', v_submission.response_ms
    ),
    'duplicate', false
  );
end;
$$;

-- Draw and Guess text guesses during the reveal window. ----------------------------

create or replace function public.submit_draw_guess(
  p_room uuid,
  p_guest uuid,
  p_guess text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_rules public.game_rules%rowtype;
  v_round public.rounds%rowtype;
  v_existing public.draw_guesses%rowtype;
  v_guess public.draw_guesses%rowtype;
  v_text text;
  v_norm text;
  v_correct boolean;
  v_response integer;
  v_reveal_deadline timestamptz;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if not exists (
    select 1 from public.room_players
    where room_id = p_room and guest_id = p_guest and status = 'ACTIVE'
  ) then
    raise exception 'NOT_MEMBER';
  end if;

  update public.guests set last_seen_at = clock_timestamp() where id = p_guest;
  update public.room_players set last_seen_at = clock_timestamp()
  where room_id = p_room and guest_id = p_guest;

  select * into v_rules from public.game_rules where game_slug = v_room.game_slug;

  select * into v_round
  from public.rounds
  where room_id = p_room and round_number = v_room.current_round;

  if not found then
    raise exception 'ROUND_NOT_FOUND';
  end if;

  if v_room.status <> 'ROUND_REVEAL' or coalesce(v_round.engine, v_rules.engine) <> 'draw-guess' then
    raise exception 'GUESSES_CLOSED';
  end if;

  if v_room.deadline_at is not null and v_room.deadline_at <= clock_timestamp() then
    raise exception 'ROUND_CLOSED';
  end if;

  if v_round.drawer_guest_id = p_guest then
    raise exception 'DRAWER_CANNOT_GUESS';
  end if;

  v_text := btrim(coalesce(p_guess, ''));
  if char_length(v_text) < 1 or char_length(v_text) > 40 then
    raise exception 'INVALID_GUESS';
  end if;

  select * into v_existing
  from public.draw_guesses dg
  where dg.round_id = v_round.id and dg.guesser_guest_id = p_guest and dg.is_correct
  limit 1;

  if found then
    return jsonb_build_object(
      'guess', jsonb_build_object(
        'text', v_existing.guess_text,
        'normalized', v_existing.normalized_guess,
        'correct', true,
        'responseMs', v_existing.response_ms,
        'createdAt', v_existing.created_at
      ),
      'duplicate', true
    );
  end if;

  v_norm := public.normalize_guess(v_text);
  if v_norm = '' then
    raise exception 'INVALID_GUESS';
  end if;

  v_correct := v_norm = public.normalize_guess(coalesce(v_round.secret_payload->>'word', ''));
  if not v_correct and jsonb_typeof(v_round.secret_payload->'aliases') = 'array' then
    select exists (
      select 1 from jsonb_array_elements_text(v_round.secret_payload->'aliases') a
      where public.normalize_guess(a) = v_norm
    ) into v_correct;
  end if;

  v_reveal_deadline := coalesce(v_round.reveal_deadline_at, v_room.deadline_at);
  v_response := greatest(
    0,
    least(
      v_rules.reveal_seconds * 1000,
      floor(extract(epoch from (
        clock_timestamp() - (v_reveal_deadline - make_interval(secs => v_rules.reveal_seconds))
      )) * 1000)::integer
    )
  );

  insert into public.draw_guesses (
    round_id,
    guesser_guest_id,
    guess_text,
    normalized_guess,
    is_correct,
    response_ms
  )
  values (v_round.id, p_guest, v_text, v_norm, v_correct, v_response)
  returning * into v_guess;

  return jsonb_build_object(
    'guess', jsonb_build_object(
      'text', v_guess.guess_text,
      'normalized', v_guess.normalized_guess,
      'correct', v_guess.is_correct,
      'responseMs', v_guess.response_ms,
      'createdAt', v_guess.created_at
    ),
    'duplicate', false
  );
end;
$$;

-- Snapshot: per-round engine, draw-guess gating, roulette gating, crew tag. --------

create or replace function public.get_room_snapshot(
  p_room uuid,
  p_guest uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_rules public.game_rules%rowtype;
  v_round public.rounds%rowtype;
  v_member_status public.player_status;
  v_is_host boolean;
  v_players jsonb := '[]'::jsonb;
  v_options jsonb := '[]'::jsonb;
  v_guesses jsonb := '[]'::jsonb;
  v_text_guesses jsonb := '[]'::jsonb;
  v_drawing jsonb := 'null'::jsonb;
  v_scores jsonb := '[]'::jsonb;
  v_submission jsonb;
  v_tally jsonb;
  v_round_json jsonb;
  v_payload jsonb;
  v_engine text;
  v_source text;
  v_can_start boolean;
  v_crew public.crews%rowtype;
begin
  select * into v_room from public.rooms where id = p_room;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  select status into v_member_status
  from public.room_players
  where room_id = p_room and guest_id = p_guest;

  if v_member_status is null or v_member_status <> 'ACTIVE' then
    raise exception 'NOT_MEMBER';
  end if;

  select * into v_rules from public.game_rules where game_slug = v_room.game_slug;
  v_is_host := v_room.host_guest_id = p_guest;

  if v_room.crew_id is not null then
    select * into v_crew from public.crews where id = v_room.crew_id;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'guestId', rp.guest_id,
      'nickname', g.nickname,
      'avatar', g.avatar,
      'score', rp.score,
      'roundWins', rp.round_wins,
      'isHost', rp.guest_id = v_room.host_guest_id,
      'online', g.last_seen_at > clock_timestamp() - interval '30 seconds',
      'joinedAt', rp.joined_at
    ) order by rp.joined_at, rp.guest_id
  ), '[]'::jsonb)
  into v_players
  from public.room_players rp
  join public.guests g on g.id = rp.guest_id
  where rp.room_id = p_room and rp.status = 'ACTIVE';

  if v_room.current_round > 0 then
    select * into v_round
    from public.rounds
    where room_id = p_room and round_number = v_room.current_round;

    if found then
      v_engine := coalesce(v_round.engine, v_rules.engine);
      v_source := coalesce(v_round.source_slug, v_room.game_slug);
      v_payload := v_round.public_payload;

      if v_engine = 'trivia'
        and v_room.status in ('ROUND_REVEAL', 'ROUND_SCORING', 'FINISHED') then
        v_payload := v_payload || jsonb_build_object(
          'correctIndex', (v_round.secret_payload->>'correctIndex')::integer
        );
      end if;

      if v_engine = 'draw-guess' then
        if (p_guest = v_round.drawer_guest_id and v_room.status in ('ROUND_SUBMISSION', 'ROUND_REVEAL'))
          or v_room.status in ('ROUND_SCORING', 'FINISHED') then
          v_payload := v_payload || jsonb_build_object(
            'word', v_round.secret_payload->>'word'
          );
        end if;
      end if;

      v_round_json := jsonb_build_object(
        'number', v_round.round_number,
        'publicPayload', v_payload,
        'openedAt', v_round.opened_at,
        'submissionDeadlineAt', v_round.submission_deadline_at,
        'revealDeadlineAt', v_round.reveal_deadline_at,
        'engine', v_engine,
        'sourceSlug', v_source,
        'drawerGuestId', v_round.drawer_guest_id
      );

      if v_room.status in ('ROUND_REVEAL', 'ROUND_SCORING', 'FINISHED') then
        if v_engine = 'binary-vote' then
          select jsonb_build_object(
            'A', count(*) filter (where s.payload->>'choice' = 'A'),
            'B', count(*) filter (where s.payload->>'choice' = 'B')
          )
          into v_tally
          from public.submissions s
          join public.room_players rp
            on rp.room_id = p_room
            and rp.guest_id = s.guest_id
            and rp.status = 'ACTIVE'
          where s.round_id = v_round.id;

        elsif v_engine = 'player-vote' then
          select coalesce(jsonb_object_agg(counts.target, counts.n), '{}'::jsonb)
          into v_tally
          from (
            select
              s.payload->>'targetGuestId' as target,
              count(*)::integer as n
            from public.submissions s
            join public.room_players rp
              on rp.room_id = p_room
              and rp.guest_id = s.guest_id
              and rp.status = 'ACTIVE'
            where s.round_id = v_round.id
              and s.payload->>'targetGuestId' <> s.guest_id::text
            group by 1
          ) counts;
        end if;
      end if;

      if v_engine = 'author-guess'
        and v_room.status in ('ROUND_REVEAL', 'ROUND_SCORING', 'FINISHED') then
        select coalesce(jsonb_agg(
          jsonb_build_object(
            'id', ro.id,
            'text', ro.body,
            'authorGuestId', case
              when v_room.status in ('ROUND_SCORING', 'FINISHED') then ro.author_guest_id
              else null
            end
          ) order by ro.display_order
        ), '[]'::jsonb)
        into v_options
        from public.round_options ro
        where ro.round_id = v_round.id and ro.author_guest_id <> p_guest;

        select coalesce(jsonb_agg(
          jsonb_build_object(
            'optionId', g.option_id,
            'authorGuestId', g.guessed_author_guest_id,
            'correct', case
              when v_room.status in ('ROUND_SCORING', 'FINISHED') then g.is_correct
              else null
            end
          )
        ), '[]'::jsonb)
        into v_guesses
        from public.gtf_guesses g
        where g.round_id = v_round.id and g.guesser_guest_id = p_guest;
      end if;

      if v_engine = 'draw-guess'
        and v_room.status in ('ROUND_REVEAL', 'ROUND_SCORING', 'FINISHED') then
        select coalesce(s.payload->'strokes', '[]'::jsonb)
        into v_drawing
        from public.submissions s
        where s.round_id = v_round.id and s.guest_id = v_round.drawer_guest_id
        limit 1;
        v_drawing := coalesce(v_drawing, '[]'::jsonb);

        select coalesce(jsonb_agg(
          jsonb_build_object(
            'guesserGuestId', dg.guesser_guest_id,
            'text', dg.guess_text,
            'correct', dg.is_correct,
            'createdAt', dg.created_at
          ) order by dg.created_at, dg.id
        ), '[]'::jsonb)
        into v_text_guesses
        from public.draw_guesses dg
        where dg.round_id = v_round.id;
      end if;

      select jsonb_build_object(
        'payload', s.payload,
        'submittedAt', s.submitted_at,
        'responseMs', s.response_ms
      )
      into v_submission
      from public.submissions s
      where s.round_id = v_round.id and s.guest_id = p_guest;

      if v_room.status in ('ROUND_SCORING', 'FINISHED') then
        select coalesce(jsonb_agg(
          jsonb_build_object(
            'guestId', rs.guest_id,
            'points', rs.points,
            'won', rs.won
          ) order by rs.points desc, rs.guest_id
        ), '[]'::jsonb)
        into v_scores
        from public.round_scores rs
        where rs.round_id = v_round.id;
      end if;
    end if;
  end if;

  v_can_start := v_is_host
    and v_room.status = 'WAITING'
    and v_room.idle_expires_at > clock_timestamp()
    and (
      select count(*) from public.room_players
      where room_id = p_room and status = 'ACTIVE'
    ) >= v_room.min_players;

  return jsonb_build_object(
    'room', jsonb_build_object(
      'id', v_room.id,
      'code', v_room.code,
      'gameSlug', v_room.game_slug,
      'crewId', v_room.crew_id,
      'crew', case
        when v_crew.id is null then null
        else jsonb_build_object('code', v_crew.code, 'name', v_crew.name, 'emblem', v_crew.emblem)
      end,
      'status', v_room.status,
      'hostGuestId', v_room.host_guest_id,
      'minPlayers', v_room.min_players,
      'maxPlayers', v_room.max_players,
      'totalRounds', v_room.total_rounds,
      'currentRound', v_room.current_round,
      'stateVersion', v_room.state_version,
      'deadlineAt', v_room.deadline_at,
      'idleExpiresAt', v_room.idle_expires_at,
      'createdAt', v_room.created_at,
      'startedAt', v_room.started_at,
      'finishedAt', v_room.finished_at,
      'cancelledAt', v_room.cancelled_at,
      'serverTime', clock_timestamp()
    ),
    'you', jsonb_build_object(
      'guestId', p_guest,
      'isHost', v_is_host,
      'status', v_member_status
    ),
    'players', v_players,
    'round', coalesce(v_round_json, 'null'::jsonb),
    'submission', coalesce(v_submission, 'null'::jsonb),
    'options', v_options,
    'guesses', v_guesses,
    'textGuesses', v_text_guesses,
    'drawing', v_drawing,
    'tally', coalesce(v_tally, 'null'::jsonb),
    'scores', v_scores,
    'canStart', coalesce(v_can_start, false),
    'rules', jsonb_build_object(
      'submissionSeconds', v_rules.submission_seconds,
      'revealSeconds', v_rules.reveal_seconds,
      'scoringSeconds', v_rules.scoring_seconds,
      'prepSeconds', v_rules.prep_seconds,
      'countdownSeconds', v_rules.countdown_seconds
    )
  );
end;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
