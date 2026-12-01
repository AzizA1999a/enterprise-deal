-- "Sign the company". Run after 010_pitch.sql and 011_retire_team_pages.sql.
--
-- Three changes to The Pitch:
--   1. The goal. The three buyers are one company's buying group. The team whose pitch wins a round gets that
--      buyer's yes; the team with the most yeses signs the company. Votes only break ties.
--      (sim.pitch_standings now ranks by rounds won, then votes; sim.pitch_signed lists the yeses.)
--   2. A new step between writing and voting, games.phase = 'defend': every team gets one slot of games.slot_ms
--      to defend its pitch out loud. The pitches are on the screen with their team from this step on, in
--      speaking order: by team number, starting one team later each round. Who is speaking is worked out from
--      the clock, so nothing is stored per speaker.
--   3. The result of a round waits for the host (the page sends reveal_ms 0); nothing here had to change for that.
--
-- Everything is compatible with the pages published before it: 'vote' can still follow 'open' directly.

alter table sim.games add column if not exists slot_ms bigint;      -- one team's speaking time while phase = 'defend'

-- ---------------------------------------------------------------- helpers
-- Seconds into the current step (writing, defending or voting), for the event log.
create or replace function sim.clock(g sim.games) returns int
language sql stable set search_path = '' as $$
  select case
    when g.phase = 'paused' then round((g.total_ms - coalesce(g.paused_ms, 0)) / 1000.0)::int
    when g.phase in ('open', 'defend', 'vote') then round((g.total_ms - greatest(0, sim.ms(g.ends_at) - sim.ms(clock_timestamp()))) / 1000.0)::int
    else null end
$$;

-- Rounds whose votes are counted.
create or replace function sim.pitch_counted(g sim.games) returns int
language sql stable set search_path = '' as $$
  select case when g.phase in ('reveal', 'locked') then g.round when g.phase in ('open', 'defend', 'vote') then greatest(0, g.round - 1) else 0 end
$$;

create or replace function sim.pitch_game_view(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select sim.camp_game_view(g, true) || jsonb_build_object('slot_ms', g.slot_ms)
$$;

-- The pitches of the current round in speaking order, with the team on each but not the label.
-- p_team: the caller's team, to mark its own pitch; null for the projector.
create or replace function sim.pitch_ballot(g sim.games, p_team uuid) returns jsonb
language sql stable set search_path = '' as $$
  with b as (
    select p.id, p.team_id, p.text, t.no, t.name, (row_number() over (order by t.no))::int - 1 as i, (count(*) over ())::int as n
    from sim.pitches p join sim.teams t on t.id = p.team_id
    where p.game_id = g.id and p.round = g.round and not p.hidden
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'team_no', b.no, 'team_name', b.name, 'text', b.text)
                            || case when p_team is null then '{}'::jsonb else jsonb_build_object('own', b.team_id = p_team) end
                            order by (b.i - (greatest(1, g.round) - 1) % b.n + b.n) % b.n), '[]'::jsonb)
  from b
$$;

-- The yeses so far: for every counted round, the team (or teams, on a tie) whose pitch won that buyer.
create or replace function sim.pitch_signed(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('round', r, 'team_no', (x.w->>'team_no')::int, 'team_name', x.w->>'team_name')
                            order by r, (x.w->>'team_no')::int), '[]'::jsonb)
  from generate_series(1, sim.pitch_counted(g)) r
  cross join lateral jsonb_array_elements(sim.pitch_results(g, r)) as x(w)
  where (x.w->>'win')::boolean
$$;

-- The table of teams over the counted rounds: rounds won (the yeses) first, then votes. Teams level on both share a place.
create or replace function sim.pitch_standings(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  with c as (
    select p.id, p.round, p.team_id, (select count(*) from sim.pitch_votes v where v.pitch_id = p.id)::int as votes
    from sim.pitches p where p.game_id = g.id and not p.hidden and p.round <= sim.pitch_counted(g)
  ), top as (select round, max(votes) as top from c group by round),
  s as (
    select t.id, t.no, t.name,
      coalesce((select sum(c.votes) from c where c.team_id = t.id), 0)::int as votes,
      (select count(*) from c join top on top.round = c.round where c.team_id = t.id and top.top > 0 and c.votes = top.top)::int as wins,
      (select coalesce(jsonb_agg((select c.votes from c where c.team_id = t.id and c.round = r) order by r), '[]'::jsonb)
       from generate_series(1, sim.pitch_counted(g)) r) as by_round
    from sim.teams t where t.game_id = g.id
  ), r as (select s.*, rank() over (order by s.wins desc, s.votes desc)::int as place from s)
  select coalesce(jsonb_agg(jsonb_build_object('no', r.no, 'name', r.name, 'votes', r.votes, 'wins', r.wins, 'place', r.place, 'byRound', r.by_round)
                            order by r.wins desc, r.votes desc, r.no), '[]'::jsonb)
  from r
$$;

-- ---------------------------------------------------------------- player: what one phone may know
create or replace function public.sim_pitch_state(p_code text, p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; t sim.teams; res jsonb;
begin
  select * into g from sim.games where code = upper(p_code);
  if not found then return null; end if;
  res := jsonb_build_object('now', sim.ms(clock_timestamp()), 'game', sim.pitch_game_view(g),
    'n_players', (select count(*) from sim.players where game_id = g.id),
    'me', 'null'::jsonb, 'team', 'null'::jsonb, 'mates', '[]'::jsonb,
    'teams', coalesce((select jsonb_agg(jsonb_build_object('no', x.no, 'name', x.name) order by x.no) from sim.teams x where x.game_id = g.id), '[]'::jsonb),
    'pitch', 'null'::jsonb, 'wrote', 0, 'ballot', '[]'::jsonb, 'voted', 'null'::jsonb, 'results', '[]'::jsonb, 'standings', '[]'::jsonb,
    'signed', sim.pitch_signed(g));
  select * into me from sim.players where game_id = g.id and token = p_token;
  if not found then return res; end if;
  res := res || jsonb_build_object('me', sim.camp_player_row(me, false));
  if me.role is null or me.card->>'team' is null then return res; end if;
  select * into t from sim.teams where game_id = g.id and id = (me.card->>'team')::uuid;
  if not found then return res; end if;
  res := res || jsonb_build_object(
    'team', jsonb_build_object('id', t.id, 'no', t.no, 'name', t.name, 'tagline', t.tagline),
    'mates', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'is_bot', p.is_bot) order by p.joined_at)
                       from sim.players p where p.game_id = g.id and p.card->>'team' = t.id::text), '[]'::jsonb),
    'wrote', (select count(*) from sim.pitches p where p.game_id = g.id and p.round = g.round),
    'pitch', coalesce((select jsonb_build_object('text', p.text, 'tag', p.tag, 'by_name', coalesce((select w.name from sim.players w where w.id = p.by_player), ''), 'hidden', p.hidden)
                       from sim.pitches p where p.game_id = g.id and p.round = g.round and p.team_id = t.id), 'null'::jsonb),
    'standings', sim.pitch_standings(g));
  if g.phase in ('defend', 'vote') then
    res := res || jsonb_build_object(
      'ballot', sim.pitch_ballot(g, t.id),
      'voted', coalesce((select to_jsonb(v.pitch_id) from sim.pitch_votes v where v.game_id = g.id and v.round = g.round and v.player_id = me.id), 'null'::jsonb));
  elsif g.phase in ('reveal', 'locked') then
    res := res || jsonb_build_object('results', coalesce((select jsonb_agg(x.r || jsonb_build_object('own', (x.r->>'team_no')::int = t.no) order by x.n)
                                                          from jsonb_array_elements(sim.pitch_results(g, g.round)) with ordinality as x(r, n)), '[]'::jsonb));
  end if;
  return res;
end $$;

-- ---------------------------------------------------------------- projector: what everybody may see
create or replace function public.sim_pitch_public(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g sim.games;
begin
  select * into g from sim.games where code = upper(p_code);
  if not found then return null; end if;
  return jsonb_build_object(
    'now', sim.ms(clock_timestamp()), 'game', sim.pitch_game_view(g),
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'is_bot', p.is_bot, 'team', (p.pub->>'team')::int) order by p.joined_at)
                         from sim.players p where p.game_id = g.id), '[]'::jsonb),
    'teams', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'no', t.no, 'name', t.name,
                         'size', (select count(*) from sim.players p where p.game_id = g.id and p.card->>'team' = t.id::text)) order by t.no)
                       from sim.teams t where t.game_id = g.id), '[]'::jsonb),
    'wrote', (select count(*) from sim.pitches p where p.game_id = g.id and p.round = g.round),
    'cast', (select count(*) from sim.pitch_votes v where v.game_id = g.id and v.round = g.round),
    'ballot', case when g.phase in ('defend', 'vote') then sim.pitch_ballot(g, null) else '[]'::jsonb end,
    'results', case when g.phase in ('reveal', 'locked') then sim.pitch_results(g, g.round) else '[]'::jsonb end,
    'standings', sim.pitch_standings(g),
    'signed', sim.pitch_signed(g),
    'full', case when g.phase = 'locked' then jsonb_build_object(
        'players', coalesce((select jsonb_agg(sim.camp_player_row(p, false) order by p.joined_at) from sim.players p where p.game_id = g.id), '[]'::jsonb),
        'teams', sim.pitch_team_rows(g), 'pitches', sim.pitch_rows(g), 'votes', sim.pitch_vote_rows(g), 'rules', g.rules)
      else 'null'::jsonb end);
end $$;

-- ---------------------------------------------------------------- host: everything
create or replace function public.sim_pitch_host_state(p_code text, p_pin text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g sim.games;
begin
  select * into g from sim.games where code = upper(p_code);
  if not found then raise exception 'no_game'; end if;
  if g.pin <> p_pin then raise exception 'bad_pin'; end if;
  return jsonb_build_object('now', sim.ms(clock_timestamp()), 'game', sim.pitch_game_view(g),
    'players', coalesce((select jsonb_agg(sim.camp_player_row(p, p.is_bot) order by p.joined_at) from sim.players p where p.game_id = g.id), '[]'::jsonb),
    'teams', sim.pitch_team_rows(g), 'pitches', sim.pitch_rows(g), 'votes', sim.pitch_vote_rows(g));
end $$;

-- ---------------------------------------------------------------- host: controls
create or replace function public.sim_pitch_host(p_code text, p_pin text, p_action text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; v_changed boolean := false; v_ms bigint; v_slot bigint; v_left bigint; v_cut bigint; v_rounds int; v_teams numeric; v_id uuid;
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
    if p_arg->'rules'->>'mode' is distinct from 'pitch' or coalesce((p_arg->'rules'->>'rounds')::int, 0) < 1
       or jsonb_typeof(p_arg->'rules'->'tags') is distinct from 'array' then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'briefing', round = 0, rules = p_arg->'rules',
      briefing_ends_at = clock_timestamp() + make_interval(secs => coalesce((p_arg->>'briefing_ms')::numeric, 0) / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'open' and g.phase in ('briefing', 'reveal') and g.round < v_rounds then
    -- the next buyer appears and the teams write
    v_ms := (p_arg->>'ms')::bigint;
    if v_ms is null or v_ms <= 0 then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'open', round = round + 1, opened_at = clock_timestamp(), total_ms = v_ms, slot_ms = null, paused_ms = null,
      ends_at = clock_timestamp() + make_interval(secs => v_ms / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'defend' and g.phase = 'open' then
    -- writing is over: each team defends its pitch out loud, one slot of slot_ms each
    v_ms := (p_arg->>'ms')::bigint;
    v_slot := (p_arg->>'slot_ms')::bigint;
    if v_ms is null or v_ms <= 0 or v_slot is null or v_slot <= 0 then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'defend', total_ms = v_ms, slot_ms = v_slot, ends_at = clock_timestamp() + make_interval(secs => v_ms / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'skip' and g.phase = 'defend' and g.slot_ms > 0 then
    -- the team that is speaking has finished early: the next slot starts now
    v_left := greatest(0, sim.ms(g.ends_at) - sim.ms(clock_timestamp()));
    v_cut := v_left % g.slot_ms;
    if v_cut = 0 then v_cut := least(v_left, g.slot_ms); end if;
    update sim.games set ends_at = ends_at - make_interval(secs => v_cut / 1000.0), total_ms = greatest(0, total_ms - v_cut) where id = g.id;
    v_changed := true;
  elsif p_action = 'vote' and g.phase in ('open', 'defend') then
    -- the pitches stay on the screen and everyone votes
    v_ms := (p_arg->>'ms')::bigint;
    if v_ms is null or v_ms <= 0 then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'vote', total_ms = v_ms, slot_ms = null, ends_at = clock_timestamp() + make_interval(secs => v_ms / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'close' and g.phase = 'vote' then
    -- The last round closes the game. Any other round goes to its result, which waits for the host
    -- unless the page asks for a timer (reveal_ms).
    if g.round >= v_rounds then
      update sim.games set phase = 'locked', view = 'closed', ends_at = null where id = g.id;
    else
      v_ms := coalesce((p_arg->>'reveal_ms')::bigint, 0);
      update sim.games set phase = 'reveal',
        ends_at = case when v_ms > 0 then clock_timestamp() + make_interval(secs => v_ms / 1000.0) else null end where id = g.id;
    end if;
    v_changed := true;
  elsif p_action = 'extend' and (g.phase in ('briefing', 'open', 'vote') or (g.phase = 'reveal' and g.ends_at is not null)) then
    v_ms := (p_arg->>'ms')::bigint;
    if v_ms is null or v_ms <= 0 then raise exception 'bad_arg'; end if;
    if g.phase = 'briefing' then
      update sim.games set briefing_ends_at = greatest(briefing_ends_at, clock_timestamp()) + make_interval(secs => v_ms / 1000.0) where id = g.id;
    else
      update sim.games set ends_at = greatest(ends_at, clock_timestamp()) + make_interval(secs => v_ms / 1000.0),
        total_ms = case when phase in ('open', 'vote') then total_ms + v_ms else total_ms end where id = g.id;
    end if;
    v_changed := true;
  elsif p_action = 'hold' and g.phase = 'reveal' then
    update sim.games set ends_at = null where id = g.id;        -- the next round waits for the host
    v_changed := true;
  elsif p_action = 'hide' then
    -- the host takes a pitch off the screen and out of the vote (or puts it back)
    begin
      v_id := (p_arg->>'id')::uuid;
    exception when others then
      raise exception 'no_pitch';
    end;
    update sim.pitches set hidden = coalesce((p_arg->>'hidden')::boolean, false) where id = v_id and game_id = g.id;
    if not found then raise exception 'no_pitch'; end if;
    v_changed := true;
  elsif p_action = 'view' and g.phase = 'locked' then
    if (p_arg->>'view') not in ('closed', 'quick', 'full1', 'full2') then raise exception 'bad_arg'; end if;
    update sim.games set view = p_arg->>'view' where id = g.id;
    v_changed := true;
  elsif p_action = 'reset' then
    -- the host's choice of split (setup) is kept
    delete from sim.pitch_votes where game_id = g.id;
    delete from sim.pitches where game_id = g.id;
    delete from sim.moves where game_id = g.id;
    delete from sim.intros where game_id = g.id;
    delete from sim.deals where game_id = g.id;
    delete from sim.offers where game_id = g.id;
    delete from sim.players where game_id = g.id;
    delete from sim.teams where game_id = g.id;
    delete from sim.events where game_id = g.id;
    update sim.games set phase = 'lobby', round = 0, rules = null, view = 'closed', briefing_ends_at = null, opened_at = null,
      ends_at = null, paused_ms = null, total_ms = null, slot_ms = null where id = g.id;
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

notify pgrst, 'reload schema';
