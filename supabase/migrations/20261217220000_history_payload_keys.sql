-- Phase 5 follow-up: camelCase the profile stats payload.
-- get_guest_history returned to_jsonb(view), i.e. snake_case, while every other
-- RPC payload in this schema is camelCase. Same signature, same values.

create or replace function public.get_guest_history(p_guest uuid, p_limit integer default 10)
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
  select jsonb_build_object(
    'guestId', s.guest_id,
    'nickname', s.nickname,
    'avatar', s.avatar,
    'matches', s.matches,
    'points', s.points,
    'wins', s.wins,
    'roundWins', s.round_wins,
    'answers', s.answers,
    'avgResponseMs', s.avg_response_ms,
    'lastPlayedAt', s.last_played_at,
    'favouriteGame', s.favourite_game
  ) into v_stats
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
      'guestId', p_guest, 'nickname', null, 'avatar', null,
      'matches', 0, 'points', 0, 'wins', 0, 'roundWins', 0, 'answers', 0,
      'avgResponseMs', 0, 'lastPlayedAt', null, 'favouriteGame', null
    )),
    'matches', v_matches,
    'crews', v_crews
  );
end;
$$;
