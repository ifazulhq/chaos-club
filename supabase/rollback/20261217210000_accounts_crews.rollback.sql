-- Rollback for 20261217210000_accounts_crews.sql (run manually, in order).
-- WARNING: this discards every Phase 5 account, crew and crew membership, and
-- clears the crew tag from rooms. Export those tables first if they matter.
-- Match history, guests and rooms themselves are untouched.

-- 1. Put the deployed snapshot body back before the crews table disappears.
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

-- 2. Remove the Phase 5 functions and view.
drop function public.create_account(uuid, text);
drop function public.rotate_account_key(uuid, text);
drop function public.find_account_by_key(text);
drop function public.get_account(uuid);
drop function public.create_crew(uuid, text, text);
drop function public.join_crew(uuid, text);
drop function public.leave_crew(uuid, uuid);
drop function public.disband_crew(uuid, uuid);
drop function public.get_crew(text, uuid);
drop function public.tag_room_crew(uuid, uuid, uuid);
drop function public.get_leaderboard(text, text, integer);
drop function public.get_match_recap(text);
drop function public.get_guest_history(uuid, integer);

drop view public.guest_lifetime_stats;

-- 3. Remove the additive column and indexes, then the new tables.
alter table public.rooms drop column crew_id;
drop index public.rooms_finished_idx;

drop table public.crew_members;
drop table public.crews;
drop table public.accounts;

-- 4. Restore the phase 0 grant posture for the remaining objects.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
