-- Phase 3 expand step: game registry foundation.
-- Backwards-compatible with the currently deployed code: slugs stay strings on
-- the wire, snapshots keep their shape, and create_room accepts the same JSON
-- arguments. The enum type is kept (never dropped) so rollback can retype back.

alter table public.rooms drop constraint rooms_game_slug_fkey;
alter table public.game_prompts drop constraint game_prompts_game_slug_fkey;

alter table public.game_rules alter column game_slug type text using game_slug::text;
alter table public.rooms alter column game_slug type text using game_slug::text;
alter table public.game_prompts alter column game_slug type text using game_slug::text;

alter table public.rooms add constraint rooms_game_slug_fkey
  foreign key (game_slug) references public.game_rules (game_slug);
alter table public.game_prompts add constraint game_prompts_game_slug_fkey
  foreign key (game_slug) references public.game_rules (game_slug);
alter table public.game_rules add constraint game_slug_format_check
  check (game_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

drop function public.create_room(uuid, public.game_slug, integer);
create or replace function public.create_room(
  p_host uuid,
  p_game text,
  p_max_players integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rules public.game_rules%rowtype;
  v_room public.rooms%rowtype;
  v_code text;
  v_attempt integer := 0;
begin
  if not exists (select 1 from public.guests where id = p_host) then
    raise exception 'GUEST_NOT_FOUND';
  end if;

  select * into v_rules from public.game_rules where game_slug = p_game;
  if not found then
    raise exception 'GAME_NOT_FOUND';
  end if;

  if p_max_players < v_rules.min_players or p_max_players > v_rules.max_players then
    raise exception 'INVALID_PLAYER_LIMIT';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := public.new_room_code();

    begin
      insert into public.rooms (
        code,
        game_slug,
        host_guest_id,
        min_players,
        max_players,
        total_rounds,
        idle_expires_at
      )
      values (
        v_code,
        p_game,
        p_host,
        v_rules.min_players,
        p_max_players,
        v_rules.total_rounds,
        clock_timestamp() + interval '30 minutes'
      )
      returning * into v_room;
      exit;
    exception when unique_violation then
      if v_attempt >= 10 then
        raise;
      end if;
    end;
  end loop;

  insert into public.room_players (room_id, guest_id)
  values (v_room.id, p_host);

  insert into public.room_events (room_id, event_type, payload)
  values (v_room.id, 'ROOM_CREATED', jsonb_build_object('guestId', p_host));

  return jsonb_build_object('room', to_jsonb(v_room));
end;
$$;

alter table public.game_rules add column engine text not null default 'binary-vote';
update public.game_rules set engine = case game_slug
  when 'would-you-rather' then 'binary-vote'
  when 'most-likely-to' then 'player-vote'
  when 'guess-the-friend' then 'author-guess'
  when 'rapid-fire-trivia' then 'trivia'
end;
alter table public.game_rules alter column engine drop default;
alter table public.game_rules add constraint game_rules_engine_check
  check (engine in ('binary-vote', 'player-vote', 'author-guess', 'trivia'));

-- Engine-keyed branches: adding a game now needs rules + prompts rows only.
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

  delete from public.round_scores where round_id = p_round;

  if v_rules.engine = 'binary-vote' then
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

  elsif v_rules.engine = 'player-vote' then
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

  elsif v_rules.engine = 'author-guess' then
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

  elsif v_rules.engine = 'trivia' then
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
        select count(*) into v_active
        from public.room_players
        where room_id = p_room and status = 'ACTIVE';

        select count(*) into v_submitted
        from public.submissions s
        join public.room_players rp
          on rp.room_id = p_room
          and rp.guest_id = s.guest_id
          and rp.status = 'ACTIVE'
        join public.rounds r on r.id = s.round_id
        where r.room_id = p_room
          and r.round_number = v_room.current_round;

        if v_submitted < v_active then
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

      if v_rules.engine = 'author-guess' then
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
  v_existing public.submissions%rowtype;
  v_submission public.submissions%rowtype;
  v_target uuid;
  v_text text;
  v_choice text;
  v_index integer;
  v_response integer;
  v_is_correct boolean;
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

  if v_rules.engine = 'binary-vote' then
    v_choice := p_payload->>'choice';
    if v_choice is null or v_choice not in ('A', 'B') then
      raise exception 'INVALID_PAYLOAD';
    end if;
    p_payload := jsonb_build_object('choice', v_choice);

  elsif v_rules.engine = 'player-vote' then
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

  elsif v_rules.engine = 'author-guess' then
    v_text := btrim(coalesce(p_payload->>'text', ''));
    if char_length(v_text) < 1 or char_length(v_text) > 180 then
      raise exception 'INVALID_PAYLOAD';
    end if;
    p_payload := jsonb_build_object('text', v_text);

  elsif v_rules.engine = 'trivia' then
    if p_payload->>'choiceIndex' is null
      or p_payload->>'choiceIndex' !~ '^[0-3]$' then
      raise exception 'INVALID_PAYLOAD';
    end if;

    v_index := (p_payload->>'choiceIndex')::integer;
    p_payload := jsonb_build_object('choiceIndex', v_index);
    v_is_correct := v_index = (v_round.secret_payload->>'correctIndex')::integer;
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

create or replace function public.submit_guess(
  p_room uuid,
  p_guest uuid,
  p_option_id uuid,
  p_author_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_round public.rounds%rowtype;
  v_option public.round_options%rowtype;
  v_existing public.gtf_guesses%rowtype;
  v_guess public.gtf_guesses%rowtype;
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

  if v_room.status <> 'ROUND_REVEAL' or not exists (select 1 from public.game_rules r where r.game_slug = v_room.game_slug and r.engine = 'author-guess') then
    raise exception 'GUESSES_CLOSED';
  end if;

  if v_room.deadline_at is not null and v_room.deadline_at <= clock_timestamp() then
    raise exception 'ROUND_CLOSED';
  end if;

  select * into v_round
  from public.rounds
  where room_id = p_room and round_number = v_room.current_round;

  if not found then
    raise exception 'ROUND_NOT_FOUND';
  end if;

  select * into v_option
  from public.round_options
  where id = p_option_id and round_id = v_round.id;

  if not found then
    raise exception 'INVALID_OPTION';
  end if;

  if v_option.author_guest_id = p_guest then
    raise exception 'OWN_OPTION';
  end if;

  if p_author_id = p_guest then
    raise exception 'SELF_GUESS';
  end if;

  if not exists (
    select 1 from public.room_players
    where room_id = p_room and guest_id = p_author_id and status = 'ACTIVE'
  ) then
    raise exception 'INVALID_TARGET';
  end if;

  select * into v_existing
  from public.gtf_guesses
  where round_id = v_round.id and guesser_guest_id = p_guest and option_id = p_option_id;

  if found then
    return jsonb_build_object(
      'guess', jsonb_build_object(
        'optionId', v_existing.option_id,
        'authorGuestId', v_existing.guessed_author_guest_id,
        'createdAt', v_existing.created_at
      ),
      'duplicate', true
    );
  end if;

  insert into public.gtf_guesses (
    round_id,
    guesser_guest_id,
    option_id,
    guessed_author_guest_id
  )
  values (v_round.id, p_guest, p_option_id, p_author_id)
  on conflict (round_id, guesser_guest_id, option_id) do nothing
  returning * into v_guess;

  if v_guess.id is null then
    select * into v_guess
    from public.gtf_guesses
    where round_id = v_round.id and guesser_guest_id = p_guest and option_id = p_option_id;
  end if;

  return jsonb_build_object(
    'guess', jsonb_build_object(
      'optionId', v_guess.option_id,
      'authorGuestId', v_guess.guessed_author_guest_id,
      'createdAt', v_guess.created_at
    ),
    'duplicate', false
  );
end;
$$;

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
  v_scores jsonb := '[]'::jsonb;
  v_submission jsonb;
  v_tally jsonb;
  v_round_json jsonb;
  v_payload jsonb;
  v_can_start boolean;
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
      v_payload := v_round.public_payload;

      if v_rules.engine = 'trivia'
        and v_room.status in ('ROUND_REVEAL', 'ROUND_SCORING', 'FINISHED') then
        v_payload := v_payload || jsonb_build_object(
          'correctIndex', (v_round.secret_payload->>'correctIndex')::integer
        );
      end if;

      v_round_json := jsonb_build_object(
        'number', v_round.round_number,
        'publicPayload', v_payload,
        'openedAt', v_round.opened_at,
        'submissionDeadlineAt', v_round.submission_deadline_at,
        'revealDeadlineAt', v_round.reveal_deadline_at
      );

      if v_room.status in ('ROUND_REVEAL', 'ROUND_SCORING', 'FINISHED') then
        if v_rules.engine = 'binary-vote' then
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

        elsif v_rules.engine = 'player-vote' then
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

      if v_rules.engine = 'author-guess'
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

insert into public.game_rules (
  game_slug, engine, min_players, max_players, total_rounds,
  submission_seconds, reveal_seconds, scoring_seconds, prep_seconds, countdown_seconds
) values
  ('hot-takes', 'binary-vote', 3, 8, 8, 20, 8, 5, 3, 3),
  ('superlatives', 'player-vote', 4, 8, 8, 20, 8, 5, 3, 3);

insert into public.game_prompts (game_slug, public_payload, secret_payload) values
  ('hot-takes', $j${"prompt":"Pineapple belongs on pizza","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"The book is always better than the movie","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Cats make better companions than dogs","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Winter is better than summer","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Voice notes are better than phone calls","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Cereal is a soup","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Movies should always be watched with subtitles","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Early mornings beat late nights","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Board games beat video games","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"Ketchup belongs on eggs","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"A hot dog is a sandwich","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('hot-takes', $j${"prompt":"The sequel is never as good as the original","optionA":"Agree","optionB":"Disagree"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"win a reality show by doing nothing"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"become a meme by accident"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"talk their way out of a parking ticket"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"start a trend that lasts exactly one week"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"befriend every animal at the zoo"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"laugh at the worst possible moment"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"turn a group project into a solo project"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"name a star after themselves"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"convince everyone they invented a dance"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"get upgraded to first class by charm alone"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"write a bestselling memoir about nothing"}$j$::jsonb, '{}'::jsonb),
  ('superlatives', $j${"prompt":"host a dinner party that becomes a legend"}$j$::jsonb, '{}'::jsonb);
