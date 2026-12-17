-- Phase 5 expand step: anonymous accounts (recovery key), crews, lifetime stats
-- and public match recaps.
-- Additive only: new tables, one nullable column, new functions and a view. No
-- drops, no rewrites, no changes to existing rows. create_room keeps its exact
-- signature (an extra defaulted argument would create an overload and make
-- PostgREST RPC resolution ambiguous), so crew tagging is a separate call.

-- Accounts ------------------------------------------------------------------
-- Only a peppered HMAC of the recovery key is stored. The key itself is shown
-- once by the API and never persisted server-side.
create table public.accounts (
  guest_id uuid primary key references public.guests (id) on delete cascade,
  recovery_lookup text not null unique check (recovery_lookup ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  rotated_at timestamptz not null default now()
);

-- Crews ---------------------------------------------------------------------
create table public.crews (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name text not null check (char_length(btrim(name)) between 3 and 24),
  emblem text not null check (emblem in ('violet', 'coral', 'lime', 'sky', 'amber')),
  owner_guest_id uuid not null references public.guests (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.crew_members (
  crew_id uuid not null references public.crews (id) on delete cascade,
  guest_id uuid not null references public.guests (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (crew_id, guest_id)
);

alter table public.rooms add column crew_id uuid references public.crews (id) on delete set null;

create index crews_owner_idx on public.crews (owner_guest_id);
create index crew_members_guest_idx on public.crew_members (guest_id);
create index rooms_crew_idx on public.rooms (crew_id) where crew_id is not null;
create index rooms_finished_idx on public.rooms (finished_at desc) where status = 'FINISHED';

create trigger crews_set_updated_at
before update on public.crews
for each row
execute function public.set_updated_at();

-- Default deny, same posture as phase 0. Phase 0's grants covered only the
-- tables that existed then, so new objects need their own.
alter table public.accounts enable row level security;
alter table public.crews enable row level security;
alter table public.crew_members enable row level security;

revoke all on public.accounts, public.crews, public.crew_members from anon, authenticated;
grant select, insert, update, delete on public.accounts, public.crews, public.crew_members to service_role;

-- Lifetime stats ------------------------------------------------------------
-- Aggregated from finished matches only; no new stat columns and no backfill.
-- Ranking mirrors the in-room podium: score, round wins, then join order.
create view public.guest_lifetime_stats
with (security_invoker = true) as
with finished as (
  select
    rp.room_id,
    rp.guest_id,
    rp.score,
    rp.round_wins,
    rp.answers_count,
    rp.total_response_ms,
    rp.joined_at,
    r.game_slug,
    r.finished_at
  from public.room_players rp
  join public.rooms r on r.id = rp.room_id
  where r.status = 'FINISHED' and rp.status = 'ACTIVE'
),
ranked as (
  select
    f.*,
    row_number() over (
      partition by f.room_id
      order by f.score desc, f.round_wins desc, f.joined_at asc, f.guest_id
    ) as place
  from finished f
)
select
  g.id as guest_id,
  g.nickname,
  g.avatar,
  count(r.room_id)::integer as matches,
  coalesce(sum(r.score), 0)::integer as points,
  count(*) filter (where r.place = 1)::integer as wins,
  coalesce(sum(r.round_wins), 0)::integer as round_wins,
  coalesce(sum(r.answers_count), 0)::integer as answers,
  case
    when coalesce(sum(r.answers_count), 0) = 0 then 0
    else (sum(r.total_response_ms) / sum(r.answers_count))::integer
  end as avg_response_ms,
  max(r.finished_at) as last_played_at,
  (
    select r2.game_slug
    from ranked r2
    where r2.guest_id = g.id
    group by r2.game_slug
    order by count(*) desc, r2.game_slug
    limit 1
  ) as favourite_game
from public.guests g
left join ranked r on r.guest_id = g.id
where g.nickname not like 'E2E-%'
group by g.id, g.nickname, g.avatar;

grant select on public.guest_lifetime_stats to service_role;

-- Account RPCs --------------------------------------------------------------
create function public.create_account(p_guest uuid, p_lookup text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_account public.accounts%rowtype;
begin
  if p_lookup is null or p_lookup !~ '^[0-9a-f]{64}$' then
    raise exception 'INVALID_RECOVERY_KEY';
  end if;

  if not exists (select 1 from public.guests where id = p_guest) then
    raise exception 'GUEST_NOT_FOUND';
  end if;

  insert into public.accounts (guest_id, recovery_lookup)
  values (p_guest, p_lookup)
  on conflict (guest_id) do nothing
  returning * into v_account;

  if not found then
    raise exception 'ACCOUNT_EXISTS';
  end if;

  return jsonb_build_object('guestId', p_guest, 'createdAt', v_account.created_at);
end;
$$;

create function public.rotate_account_key(p_guest uuid, p_lookup text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_account public.accounts%rowtype;
begin
  if p_lookup is null or p_lookup !~ '^[0-9a-f]{64}$' then
    raise exception 'INVALID_RECOVERY_KEY';
  end if;

  update public.accounts
  set recovery_lookup = p_lookup, rotated_at = clock_timestamp()
  where guest_id = p_guest
  returning * into v_account;

  if not found then
    raise exception 'ACCOUNT_NOT_FOUND';
  end if;

  return jsonb_build_object('guestId', p_guest, 'rotatedAt', v_account.rotated_at);
end;
$$;

-- Returns null for an unknown key so the caller can rate-limit and answer
-- uniformly. Never exposes recovery_lookup.
create function public.find_account_by_key(p_lookup text)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'guestId', g.id,
    'nickname', g.nickname,
    'avatar', g.avatar,
    'createdAt', g.created_at
  )
  from public.accounts a
  join public.guests g on g.id = a.guest_id
  where p_lookup ~ '^[0-9a-f]{64}$' and a.recovery_lookup = p_lookup;
$$;

create function public.get_account(p_guest uuid)
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'claimed', a.guest_id is not null,
    'createdAt', a.created_at,
    'rotatedAt', a.rotated_at
  )
  from (select p_guest as guest_id) me
  left join public.accounts a on a.guest_id = me.guest_id;
$$;

-- Crew RPCs -----------------------------------------------------------------
create function public.create_crew(p_owner uuid, p_name text, p_emblem text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(p_name);
  v_crew public.crews%rowtype;
  v_code text;
  v_attempt integer := 0;
begin
  if not exists (select 1 from public.guests where id = p_owner) then
    raise exception 'GUEST_NOT_FOUND';
  end if;

  if v_name is null or char_length(v_name) < 3 or char_length(v_name) > 24 then
    raise exception 'INVALID_CREW_NAME';
  end if;

  if p_emblem is null or p_emblem not in ('violet', 'coral', 'lime', 'sky', 'amber') then
    raise exception 'INVALID_EMBLEM';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := public.new_room_code();

    begin
      insert into public.crews (code, name, emblem, owner_guest_id)
      values (v_code, v_name, p_emblem, p_owner)
      returning * into v_crew;
      exit;
    exception when unique_violation then
      if v_attempt >= 10 then
        raise;
      end if;
    end;
  end loop;

  insert into public.crew_members (crew_id, guest_id, role)
  values (v_crew.id, p_owner, 'owner');

  return jsonb_build_object('crew', to_jsonb(v_crew));
end;
$$;

create function public.join_crew(p_guest uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text := upper(btrim(p_code));
  v_crew public.crews%rowtype;
  v_members integer;
begin
  if v_code is null or v_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'INVALID_CODE';
  end if;

  if not exists (select 1 from public.guests where id = p_guest) then
    raise exception 'GUEST_NOT_FOUND';
  end if;

  select * into v_crew from public.crews where code = v_code for update;
  if not found then
    raise exception 'CREW_NOT_FOUND';
  end if;

  if exists (
    select 1 from public.crew_members where crew_id = v_crew.id and guest_id = p_guest
  ) then
    return jsonb_build_object('crew', to_jsonb(v_crew), 'rejoined', true);
  end if;

  select count(*) into v_members from public.crew_members where crew_id = v_crew.id;
  if v_members >= 24 then
    raise exception 'CREW_FULL';
  end if;

  insert into public.crew_members (crew_id, guest_id)
  values (v_crew.id, p_guest);

  return jsonb_build_object('crew', to_jsonb(v_crew), 'rejoined', false);
end;
$$;

create function public.leave_crew(p_guest uuid, p_crew uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_member public.crew_members%rowtype;
begin
  select * into v_member
  from public.crew_members
  where crew_id = p_crew and guest_id = p_guest
  for update;

  if not found then
    raise exception 'NOT_MEMBER';
  end if;

  if v_member.role = 'owner' then
    raise exception 'OWNER_CANNOT_LEAVE';
  end if;

  delete from public.crew_members where crew_id = p_crew and guest_id = p_guest;

  return jsonb_build_object('left', true);
end;
$$;

-- Members cascade; rooms keep their history and lose only the crew tag.
create function public.disband_crew(p_guest uuid, p_crew uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_crew public.crews%rowtype;
begin
  select * into v_crew from public.crews where id = p_crew for update;
  if not found then
    raise exception 'CREW_NOT_FOUND';
  end if;

  if v_crew.owner_guest_id <> p_guest then
    raise exception 'NOT_OWNER';
  end if;

  delete from public.crews where id = p_crew;

  return jsonb_build_object('disbanded', true);
end;
$$;

create function public.get_crew(p_code text, p_guest uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_crew public.crews%rowtype;
  v_members jsonb;
  v_totals jsonb;
  v_matches jsonb;
begin
  select * into v_crew from public.crews where code = upper(btrim(p_code));
  if not found then
    raise exception 'CREW_NOT_FOUND';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'guestId', g.id,
      'nickname', g.nickname,
      'avatar', g.avatar,
      'role', cm.role,
      'joinedAt', cm.joined_at,
      'online', g.last_seen_at > clock_timestamp() - interval '30 seconds',
      'points', coalesce(s.points, 0),
      'wins', coalesce(s.wins, 0),
      'matches', coalesce(s.matches, 0),
      'roundWins', coalesce(s.round_wins, 0)
    ) order by cm.role = 'owner' desc, coalesce(s.points, 0) desc, cm.joined_at
  ), '[]'::jsonb)
  into v_members
  from public.crew_members cm
  join public.guests g on g.id = cm.guest_id
  left join public.guest_lifetime_stats s on s.guest_id = g.id
  where cm.crew_id = v_crew.id;

  select jsonb_build_object(
    'members', count(*),
    'points', coalesce(sum(s.points), 0),
    'wins', coalesce(sum(s.wins), 0),
    'matches', coalesce(sum(s.matches), 0)
  )
  into v_totals
  from public.crew_members cm
  left join public.guest_lifetime_stats s on s.guest_id = cm.guest_id
  where cm.crew_id = v_crew.id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'code', r.code,
      'gameSlug', r.game_slug,
      'finishedAt', r.finished_at,
      'playerCount', (
        select count(*) from public.room_players rp
        where rp.room_id = r.id and rp.status = 'ACTIVE'
      ),
      'winnerNickname', (
        select g.nickname
        from public.room_players rp
        join public.guests g on g.id = rp.guest_id
        where rp.room_id = r.id and rp.status = 'ACTIVE'
        order by rp.score desc, rp.round_wins desc, rp.joined_at asc, rp.guest_id
        limit 1
      )
    ) order by r.finished_at desc
  ), '[]'::jsonb)
  into v_matches
  from (
    select * from public.rooms
    where crew_id = v_crew.id and status = 'FINISHED'
    order by finished_at desc
    limit 5
  ) r;

  return jsonb_build_object(
    'crew', jsonb_build_object(
      'id', v_crew.id,
      'code', v_crew.code,
      'name', v_crew.name,
      'emblem', v_crew.emblem,
      'ownerGuestId', v_crew.owner_guest_id,
      'createdAt', v_crew.created_at
    ),
    'isMember', p_guest is not null and exists (
      select 1 from public.crew_members where crew_id = v_crew.id and guest_id = p_guest
    ),
    'isOwner', p_guest is not null and v_crew.owner_guest_id = p_guest,
    'members', v_members,
    'totals', v_totals,
    'matches', v_matches
  );
end;
$$;

-- Host-only, pre-start. p_crew null clears the tag.
create function public.tag_room_crew(p_room uuid, p_guest uuid, p_crew uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_room.host_guest_id <> p_guest then
    raise exception 'NOT_HOST';
  end if;

  if v_room.status <> 'WAITING' then
    raise exception 'ROOM_ALREADY_STARTED';
  end if;

  if p_crew is not null then
    if not exists (select 1 from public.crews where id = p_crew) then
      raise exception 'CREW_NOT_FOUND';
    end if;

    if not exists (
      select 1 from public.crew_members where crew_id = p_crew and guest_id = p_guest
    ) then
      raise exception 'NOT_MEMBER';
    end if;
  end if;

  update public.rooms
  set crew_id = p_crew, state_version = state_version + 1
  where id = p_room
  returning * into v_room;

  insert into public.room_events (room_id, event_type, payload)
  values (v_room.id, 'CREW_TAGGED', jsonb_build_object('guestId', p_guest, 'crewId', p_crew));

  return jsonb_build_object('room', to_jsonb(v_room));
end;
$$;

-- Leaderboard ---------------------------------------------------------------
create function public.get_leaderboard(
  p_scope text default 'global',
  p_crew_code text default null,
  p_limit integer default 50
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_scope text := lower(btrim(coalesce(p_scope, 'global')));
  v_limit integer := greatest(1, least(coalesce(p_limit, 50), 100));
  v_crew public.crews%rowtype;
  v_rows jsonb;
begin
  if v_scope not in ('global', 'crew') then
    raise exception 'INVALID_SCOPE';
  end if;

  if v_scope = 'crew' then
    select * into v_crew from public.crews where code = upper(btrim(coalesce(p_crew_code, '')));
    if not found then
      raise exception 'CREW_NOT_FOUND';
    end if;
  end if;

  select coalesce(jsonb_agg(row_json order by rn), '[]'::jsonb)
  into v_rows
  from (
    select
      row_number() over (
        order by s.points desc, s.wins desc, s.round_wins desc,
                 s.last_played_at asc nulls last, s.guest_id
      ) as rn,
      jsonb_build_object(
        'guestId', s.guest_id,
        'nickname', s.nickname,
        'avatar', s.avatar,
        'points', s.points,
        'wins', s.wins,
        'matches', s.matches,
        'roundWins', s.round_wins,
        'avgResponseMs', s.avg_response_ms,
        'favouriteGame', s.favourite_game,
        'lastPlayedAt', s.last_played_at
      ) as row_json
    from public.guest_lifetime_stats s
    where s.matches > 0
      and (
        v_scope = 'global'
        or exists (
          select 1 from public.crew_members cm
          where cm.crew_id = v_crew.id and cm.guest_id = s.guest_id
        )
      )
    order by s.points desc, s.wins desc, s.round_wins desc,
             s.last_played_at asc nulls last, s.guest_id
    limit v_limit
  ) ranked;

  return jsonb_build_object(
    'scope', v_scope,
    'crew', case
      when v_scope = 'crew' then jsonb_build_object(
        'code', v_crew.code, 'name', v_crew.name, 'emblem', v_crew.emblem
      )
      else null
    end,
    'rows', v_rows
  );
end;
$$;

-- Public recap --------------------------------------------------------------
-- Finished matches only. Standings carry nicknames and scores, never guest ids,
-- secret payloads or other players' submissions.
create function public.get_match_recap(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.rooms%rowtype;
  v_crew public.crews%rowtype;
  v_standings jsonb;
  v_highlight jsonb;
begin
  select * into v_room from public.rooms where code = upper(btrim(p_code));
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_room.status <> 'FINISHED' then
    raise exception 'MATCH_NOT_FINISHED';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'nickname', s.nickname,
      'avatar', s.avatar,
      'score', s.score,
      'roundWins', s.round_wins,
      'isHost', s.is_host,
      'place', s.place
    ) order by s.place
  ), '[]'::jsonb)
  into v_standings
  from (
    select
      g.nickname,
      g.avatar,
      rp.score,
      rp.round_wins,
      rp.guest_id = v_room.host_guest_id as is_host,
      row_number() over (
        order by rp.score desc, rp.round_wins desc, rp.joined_at asc, rp.guest_id
      ) as place
    from public.room_players rp
    join public.guests g on g.id = rp.guest_id
    where rp.room_id = v_room.id and rp.status = 'ACTIVE'
  ) s;

  select jsonb_build_object(
    'nickname', g.nickname,
    'points', rs.points,
    'roundNumber', r.round_number
  )
  into v_highlight
  from public.round_scores rs
  join public.rounds r on r.id = rs.round_id
  join public.guests g on g.id = rs.guest_id
  where r.room_id = v_room.id
  order by rs.points desc, r.round_number asc
  limit 1;

  if v_room.crew_id is not null then
    select * into v_crew from public.crews where id = v_room.crew_id;
  end if;

  return jsonb_build_object(
    'code', v_room.code,
    'gameSlug', v_room.game_slug,
    'totalRounds', v_room.total_rounds,
    'roundsPlayed', v_room.current_round,
    'startedAt', v_room.started_at,
    'finishedAt', v_room.finished_at,
    'durationMs', case
      when v_room.started_at is null or v_room.finished_at is null then null
      else (extract(epoch from (v_room.finished_at - v_room.started_at)) * 1000)::bigint
    end,
    'crew', case
      when v_crew.id is null then null
      else jsonb_build_object('code', v_crew.code, 'name', v_crew.name, 'emblem', v_crew.emblem)
    end,
    'standings', v_standings,
    'winner', v_standings -> 0,
    'highlight', v_highlight
  );
end;
$$;

-- Profile history -----------------------------------------------------------
create function public.get_guest_history(p_guest uuid, p_limit integer default 10)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 50));
  v_stats jsonb;
  v_matches jsonb;
  v_crews jsonb;
begin
  select to_jsonb(s) into v_stats
  from public.guest_lifetime_stats s
  where s.guest_id = p_guest;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'code', m.code,
      'gameSlug', m.game_slug,
      'finishedAt', m.finished_at,
      'score', m.score,
      'roundWins', m.round_wins,
      'place', k.place,
      'playerCount', k.player_count,
      'crewName', c.name
    ) order by m.finished_at desc
  ), '[]'::jsonb)
  into v_matches
  from (
    select r.id as room_id, r.code, r.game_slug, r.finished_at, r.crew_id,
           rp.score, rp.round_wins
    from public.room_players rp
    join public.rooms r on r.id = rp.room_id
    where rp.guest_id = p_guest and rp.status = 'ACTIVE' and r.status = 'FINISHED'
    order by r.finished_at desc
    limit v_limit
  ) m
  join lateral (
    select
      row_number() over (
        partition by rp.room_id
        order by rp.score desc, rp.round_wins desc, rp.joined_at asc, rp.guest_id
      ) as place,
      count(*) over (partition by rp.room_id) as player_count,
      rp.guest_id
    from public.room_players rp
    where rp.room_id = m.room_id and rp.status = 'ACTIVE'
  ) k on k.guest_id = p_guest
  left join public.crews c on c.id = m.crew_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'code', c.code,
      'name', c.name,
      'emblem', c.emblem,
      'role', cm.role,
      'memberCount', (select count(*) from public.crew_members x where x.crew_id = c.id)
    ) order by cm.joined_at
  ), '[]'::jsonb)
  into v_crews
  from public.crew_members cm
  join public.crews c on c.id = cm.crew_id
  where cm.guest_id = p_guest;

  return jsonb_build_object(
    'stats', coalesce(v_stats, jsonb_build_object(
      'guestId', p_guest, 'matches', 0, 'points', 0, 'wins', 0,
      'roundWins', 0, 'answers', 0, 'avgResponseMs', 0,
      'lastPlayedAt', null, 'favouriteGame', null
    )),
    'matches', v_matches,
    'crews', v_crews
  );
end;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
-- Snapshot carries the crew tag -------------------------------------------
-- Same signature as the deployed function; only additive payload keys, so the
-- current Zod schemas (non-strict) keep parsing it unchanged.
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
