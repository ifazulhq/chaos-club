-- Phase 5 follow-up: scope the test-row filter to the public global board.
-- The lifetime view stays unfiltered so crew boards and profile history also
-- work for the marked E2E-* guests the e2e suite creates (cleaned after every
-- gate). get_leaderboard('global') is the surface strangers see, so only that
-- scope hides test rows. Same view columns and same function signature.

create or replace view public.guest_lifetime_stats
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
group by g.id, g.nickname, g.avatar;


create or replace function public.get_leaderboard(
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
      and (v_scope <> 'global' or s.nickname not like 'E2E-%')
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
