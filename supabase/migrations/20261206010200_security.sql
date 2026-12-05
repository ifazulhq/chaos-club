-- Default deny. The browser never talks to Postgres tables directly.
-- Reads and writes flow through Next.js route handlers using the service role,
-- which verifies the signed guest cookie and room membership first.

alter table public.guests enable row level security;
alter table public.game_rules enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.game_prompts enable row level security;
alter table public.rounds enable row level security;
alter table public.round_options enable row level security;
alter table public.submissions enable row level security;
alter table public.round_scores enable row level security;
alter table public.gtf_guesses enable row level security;
alter table public.room_events enable row level security;
alter table public.rate_limits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Future objects in this schema stay closed by default.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
