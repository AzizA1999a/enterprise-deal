-- Teams from where people already sit. Run after schema.sql and 002 to 008.
--
-- Before Start the host chooses how the class is split, and the choice is kept with the game:
--   setup = { "split": "pick", "teams": 6 }     students tap the number of the table they sit at; each table becomes a team
--   setup = { "split": "random", "teams": 6 }   the app spreads everyone evenly over that many teams (as in 008)
-- A game without a setup counts as "pick" with 6 tables.
-- Each player's tapped table is kept in players.pick. The host laptop forms the teams from it at Start.

alter table sim.games add column if not exists setup jsonb;
alter table sim.players add column if not exists pick int;

-- The game as every page sees it now also carries the setup, and how many players have tapped each table.
create or replace function sim.camp_game_view(g sim.games, p_secret boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('code', g.code, 'phase', g.phase, 'round', g.round,
    'rounds', coalesce((g.rules->>'rounds')::int, 0),
    'rules', case when g.rules is null then 'null'::jsonb
                  when p_secret then g.rules
                  else g.rules || jsonb_build_object('giants',
                         coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(g.rules->'giants') k), '[]'::jsonb)) end,
    'briefing_ends_at', sim.ms(g.briefing_ends_at), 'ends_at', sim.ms(g.ends_at), 'total_ms', g.total_ms, 'view', g.view,
    'setup', g.setup,
    'tables', coalesce((select jsonb_object_agg(x.pick::text, x.n)
                        from (select p.pick, count(*) as n from sim.players p where p.game_id = g.id and p.pick is not null group by p.pick) x), '{}'::jsonb))
$$;

create or replace function sim.camp_player_row(p sim.players, with_token boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'card', p.card, 'pub', p.pub, 'state', p.state, 'pick', p.pick,
    'is_bot', p.is_bot, 'joined_at', sim.ms(p.joined_at))
    || case when with_token then jsonb_build_object('token', p.token) else '{}'::jsonb end
$$;

-- ---------------------------------------------------------------- player: tap the table you are sitting at
-- Before Start: any table the host has set up. After Start (a late joiner): one of the teams that exist.
-- Once a player is in a team, the choice is fixed.
create or replace function public.sim_team_pick(p_code text, p_token text, p_table int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; v_max int;
begin
  select * into g from sim.games where code = upper(p_code) for share;
  if not found then raise exception 'no_game'; end if;
  select * into me from sim.players where game_id = g.id and token = p_token for update;
  if not found then raise exception 'not_joined'; end if;
  if me.role is not null then raise exception 'in_team'; end if;
  if g.phase = 'locked' then raise exception 'closed'; end if;
  if p_table is null then raise exception 'bad_table'; end if;
  if g.phase = 'lobby' then
    v_max := least(8, greatest(1, coalesce(round((g.setup->>'teams')::numeric)::int, 6)));
    if p_table < 1 or p_table > v_max then raise exception 'bad_table'; end if;
  elsif not exists (select 1 from sim.teams t where t.game_id = g.id and t.no = p_table) then
    raise exception 'bad_table';
  end if;
  update sim.players set pick = p_table where id = me.id;
  perform sim.log(g, 'pick', me.id, jsonb_build_object('table', p_table));
  return jsonb_build_object('ok', true, 'table', p_table);
end $$;

-- ---------------------------------------------------------------- host: controls (as in 008, plus "setup")
create or replace function public.sim_team_host(p_code text, p_pin text, p_action text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; v_changed boolean := false; v_ms bigint; v_rounds int; v_teams numeric;
begin
  select * into g from sim.games where code = upper(p_code) for update;
  if not found then raise exception 'no_game'; end if;
  if g.pin <> p_pin then raise exception 'bad_pin'; end if;
  v_rounds := coalesce((g.rules->>'rounds')::int, 0);

  if p_action = 'setup' and g.phase = 'lobby' then
    -- how the class will be split: by the table each student taps, or at random; and how many tables or teams
    v_teams := (p_arg->>'teams')::numeric;
    if (p_arg->>'split') is null or (p_arg->>'split') not in ('pick', 'random') or v_teams is null or v_teams < 1 or v_teams > 8 then raise exception 'bad_arg'; end if;
    update sim.games set setup = jsonb_build_object('split', p_arg->>'split', 'teams', round(v_teams)::int) where id = g.id;
    v_changed := true;
  elsif p_action = 'start' and g.phase = 'lobby' then
    if jsonb_typeof(p_arg->'rules'->'giants') is distinct from 'object' or p_arg->'rules'->>'mode' is distinct from 'teams' then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'briefing', round = 0, rules = p_arg->'rules',
      briefing_ends_at = clock_timestamp() + make_interval(secs => coalesce((p_arg->>'briefing_ms')::numeric, 0) / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'open' and g.phase in ('briefing', 'reveal') and g.round < v_rounds then
    v_ms := (p_arg->>'ms')::bigint;
    if v_ms is null or v_ms <= 0 then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'open', round = round + 1, opened_at = clock_timestamp(), total_ms = v_ms, paused_ms = null,
      ends_at = clock_timestamp() + make_interval(secs => v_ms / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'close' and g.phase = 'open' then
    -- The last round closes the game; any other round goes to a reveal, with the next round on a timer.
    if g.round >= v_rounds then
      update sim.games set phase = 'locked', view = 'closed', ends_at = null where id = g.id;
    else
      v_ms := coalesce((p_arg->>'reveal_ms')::bigint, 0);
      update sim.games set phase = 'reveal',
        ends_at = case when v_ms > 0 then clock_timestamp() + make_interval(secs => v_ms / 1000.0) else null end where id = g.id;
    end if;
    v_changed := true;
  elsif p_action = 'extend' and (g.phase in ('briefing', 'open') or (g.phase = 'reveal' and g.ends_at is not null)) then
    v_ms := (p_arg->>'ms')::bigint;
    if v_ms is null or v_ms <= 0 then raise exception 'bad_arg'; end if;
    if g.phase = 'briefing' then
      update sim.games set briefing_ends_at = greatest(briefing_ends_at, clock_timestamp()) + make_interval(secs => v_ms / 1000.0) where id = g.id;
    else
      update sim.games set ends_at = greatest(ends_at, clock_timestamp()) + make_interval(secs => v_ms / 1000.0),
        total_ms = case when phase = 'open' then total_ms + v_ms else total_ms end where id = g.id;
    end if;
    v_changed := true;
  elsif p_action = 'hold' and g.phase = 'reveal' then
    update sim.games set ends_at = null where id = g.id;        -- the next round waits for the host
    v_changed := true;
  elsif p_action = 'view' and g.phase = 'locked' then
    if (p_arg->>'view') not in ('closed', 'quick', 'full1', 'full2') then raise exception 'bad_arg'; end if;
    update sim.games set view = p_arg->>'view' where id = g.id;
    v_changed := true;
  elsif p_action = 'reset' then
    -- the host's choice of split (setup) is kept
    delete from sim.moves where game_id = g.id;
    delete from sim.intros where game_id = g.id;
    delete from sim.deals where game_id = g.id;
    delete from sim.offers where game_id = g.id;
    delete from sim.players where game_id = g.id;
    delete from sim.teams where game_id = g.id;
    delete from sim.events where game_id = g.id;
    update sim.games set phase = 'lobby', round = 0, rules = null, view = 'closed', briefing_ends_at = null, opened_at = null,
      ends_at = null, paused_ms = null, total_ms = null where id = g.id;
    return jsonb_build_object('changed', true);
  end if;

  if v_changed then
    select * into g from sim.games where id = g.id;
    perform sim.log(g, p_action, null, case when p_action = 'start' then jsonb_build_object('briefing_ms', p_arg->'briefing_ms')
                                            else p_arg || jsonb_build_object('round', g.round) end);
  end if;
  return jsonb_build_object('changed', v_changed);
end $$;

-- ---------------------------------------------------------------- permissions
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'sim\_%' loop
    execute 'revoke all on function ' || f || ' from public';
    execute 'grant execute on function ' || f || ' to anon, authenticated';
  end loop;
end $$;
