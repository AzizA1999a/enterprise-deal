-- "The Pitch". Run after schema.sql and 002 to 009.
--
-- The class is split into teams (tables); each team is one start-up. A game has a few rounds. In each round a
-- buyer appears with one worry, and the round has three steps, kept in games.phase:
--   open     every team writes one pitch and gives it a label (sim.pitches, one row per team and round)
--   vote     every player votes for the best pitch of another team (sim.pitch_votes, one row per player and round)
--   reveal   the votes are counted and shown; then the next round opens (after the last round: locked)
-- games.rules = { "mode": "pitch", "split": ..., "teams": n, "rounds": 3, "limit": 140, "tags": [...] }: nothing in it is secret.
-- Joining, table picking and team storage are the functions of the earlier files
-- (sim_create_game, sim_join, sim_team_pick, sim_team_apply, sim_host_events).
--
-- What each caller may see:
--   while teams write   a phone sees only its own team's pitch; the projector only how many teams have one
--   while people vote   the pitches of the round, with no team, no label and no counts
--   after the vote      every pitch with its team, label and votes

create table if not exists sim.pitches (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references sim.games (id) on delete cascade,
  round int not null,
  team_id uuid not null references sim.teams (id) on delete cascade,
  text text not null,
  tag text not null,
  hidden boolean not null default false,                               -- taken off the screen and out of the vote by the host
  by_player uuid references sim.players (id) on delete set null,       -- who saved it last
  at timestamptz not null default clock_timestamp(),
  unique (game_id, round, team_id)
);
create table if not exists sim.pitch_votes (
  game_id uuid not null references sim.games (id) on delete cascade,
  round int not null,
  player_id uuid not null references sim.players (id) on delete cascade,
  pitch_id uuid not null references sim.pitches (id) on delete cascade,
  at timestamptz not null default clock_timestamp(),
  primary key (game_id, round, player_id)
);
create index if not exists pitch_votes_pitch on sim.pitch_votes (pitch_id);
alter table sim.pitches enable row level security;
alter table sim.pitch_votes enable row level security;

-- ---------------------------------------------------------------- helpers
-- Rounds whose votes are counted.
create or replace function sim.pitch_counted(g sim.games) returns int
language sql stable set search_path = '' as $$
  select case when g.phase in ('reveal', 'locked') then g.round when g.phase in ('open', 'vote') then greatest(0, g.round - 1) else 0 end
$$;

-- Every pitch and every vote of a game, as stored (for the host, and for everyone once the game is over).
create or replace function sim.pitch_rows(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'round', p.round, 'team_id', p.team_id, 'text', p.text, 'tag', p.tag, 'hidden', p.hidden,
                                               'by', p.by_player, 'at', sim.ms(p.at)) order by p.round, p.at), '[]'::jsonb)
  from sim.pitches p where p.game_id = g.id
$$;
create or replace function sim.pitch_vote_rows(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('round', v.round, 'player_id', v.player_id, 'pitch_id', v.pitch_id, 'at', sim.ms(v.at)) order by v.round, v.at), '[]'::jsonb)
  from sim.pitch_votes v where v.game_id = g.id
$$;
create or replace function sim.pitch_team_rows(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'no', t.no, 'name', t.name, 'tagline', t.tagline) order by t.no), '[]'::jsonb)
  from sim.teams t where t.game_id = g.id
$$;

-- The pitches of one round with their votes, best first. A hidden pitch is left out.
create or replace function sim.pitch_results(g sim.games, p_round int) returns jsonb
language sql stable set search_path = '' as $$
  with c as (
    select p.id, p.team_id, p.text, p.tag, (select count(*) from sim.pitch_votes v where v.pitch_id = p.id)::int as votes
    from sim.pitches p where p.game_id = g.id and p.round = p_round and not p.hidden
  ), m as (select coalesce(max(votes), 0) as top from c)
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'team_no', t.no, 'team_name', t.name, 'text', c.text, 'tag', c.tag, 'votes', c.votes,
                                               'win', (m.top > 0 and c.votes = m.top)) order by c.votes desc, c.id::text collate "C"), '[]'::jsonb)
  from c join sim.teams t on t.id = c.team_id cross join m
$$;

-- The table of teams over the counted rounds: votes (the score) and rounds won. Teams level on both share a place.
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
  ), r as (select s.*, rank() over (order by s.votes desc, s.wins desc)::int as place from s)
  select coalesce(jsonb_agg(jsonb_build_object('no', r.no, 'name', r.name, 'votes', r.votes, 'wins', r.wins, 'place', r.place, 'byRound', r.by_round)
                            order by r.votes desc, r.wins desc, r.no), '[]'::jsonb)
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
  res := jsonb_build_object('now', sim.ms(clock_timestamp()), 'game', sim.camp_game_view(g, true),
    'n_players', (select count(*) from sim.players where game_id = g.id),
    'me', 'null'::jsonb, 'team', 'null'::jsonb, 'mates', '[]'::jsonb,
    'teams', coalesce((select jsonb_agg(jsonb_build_object('no', x.no, 'name', x.name) order by x.no) from sim.teams x where x.game_id = g.id), '[]'::jsonb),
    'pitch', 'null'::jsonb, 'wrote', 0, 'ballot', '[]'::jsonb, 'voted', 'null'::jsonb, 'results', '[]'::jsonb, 'standings', '[]'::jsonb);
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
  if g.phase = 'vote' then
    res := res || jsonb_build_object(
      'ballot', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'text', p.text, 'own', p.team_id = t.id) order by p.id::text collate "C")
                          from sim.pitches p where p.game_id = g.id and p.round = g.round and not p.hidden), '[]'::jsonb),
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
    'now', sim.ms(clock_timestamp()), 'game', sim.camp_game_view(g, true),
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'is_bot', p.is_bot, 'team', (p.pub->>'team')::int) order by p.joined_at)
                         from sim.players p where p.game_id = g.id), '[]'::jsonb),
    'teams', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'no', t.no, 'name', t.name,
                         'size', (select count(*) from sim.players p where p.game_id = g.id and p.card->>'team' = t.id::text)) order by t.no)
                       from sim.teams t where t.game_id = g.id), '[]'::jsonb),
    'wrote', (select count(*) from sim.pitches p where p.game_id = g.id and p.round = g.round),
    'cast', (select count(*) from sim.pitch_votes v where v.game_id = g.id and v.round = g.round),
    'ballot', case when g.phase = 'vote' then coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'text', p.text) order by p.id::text collate "C")
                                                        from sim.pitches p where p.game_id = g.id and p.round = g.round and not p.hidden), '[]'::jsonb) else '[]'::jsonb end,
    'results', case when g.phase in ('reveal', 'locked') then sim.pitch_results(g, g.round) else '[]'::jsonb end,
    'standings', sim.pitch_standings(g),
    'full', case when g.phase = 'locked' then jsonb_build_object(
        'players', coalesce((select jsonb_agg(sim.camp_player_row(p, false) order by p.joined_at) from sim.players p where p.game_id = g.id), '[]'::jsonb),
        'teams', sim.pitch_team_rows(g), 'pitches', sim.pitch_rows(g), 'votes', sim.pitch_vote_rows(g), 'rules', g.rules)
      else 'null'::jsonb end);
end $$;

-- ---------------------------------------------------------------- player: save the team's pitch
-- Any member can; the last save is the team's pitch for the round.
create or replace function public.sim_pitch_write(p_code text, p_token text, p_text text, p_tag text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; v_team uuid; v_text text; v_limit int;
begin
  select * into g from sim.games where code = upper(p_code) for share;
  if not found then raise exception 'no_game'; end if;
  select * into me from sim.players where game_id = g.id and token = p_token;
  if not found or me.role is null or me.card->>'team' is null then raise exception 'not_joined'; end if;
  v_team := (me.card->>'team')::uuid;
  if not exists (select 1 from sim.teams t where t.game_id = g.id and t.id = v_team) then raise exception 'not_joined'; end if;
  if g.phase <> 'open' then raise exception 'not_open'; end if;
  v_limit := least(400, greatest(20, coalesce((g.rules->>'limit')::int, 140)));
  v_text := left(btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')), v_limit);
  if v_text = '' then raise exception 'bad_text'; end if;
  if p_tag is null or not coalesce(g.rules->'tags', '[]'::jsonb) ? p_tag then raise exception 'bad_tag'; end if;
  insert into sim.pitches (game_id, round, team_id, text, tag, by_player, at)
  values (g.id, g.round, v_team, v_text, p_tag, me.id, clock_timestamp())
  on conflict (game_id, round, team_id) do update set text = excluded.text, tag = excluded.tag, by_player = excluded.by_player, at = excluded.at;
  perform sim.log(g, 'pitch', me.id, jsonb_build_object('round', g.round, 'team', v_team, 'tag', p_tag, 'text', v_text));
  return jsonb_build_object('ok', true, 'text', v_text, 'tag', p_tag);
end $$;

-- ---------------------------------------------------------------- player: vote for the best pitch of another team
-- One vote per player per round; it can be changed until voting closes.
create or replace function public.sim_pitch_vote(p_code text, p_token text, p_pitch text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; p sim.pitches; v_id uuid;
begin
  select * into g from sim.games where code = upper(p_code) for share;
  if not found then raise exception 'no_game'; end if;
  select * into me from sim.players where game_id = g.id and token = p_token;
  if not found or me.role is null or me.card->>'team' is null then raise exception 'not_joined'; end if;
  if g.phase <> 'vote' then raise exception 'not_voting'; end if;
  begin
    v_id := p_pitch::uuid;
  exception when others then
    raise exception 'no_pitch';
  end;
  select * into p from sim.pitches where id = v_id and game_id = g.id and round = g.round and not hidden;
  if not found then raise exception 'no_pitch'; end if;
  if p.team_id::text = me.card->>'team' then raise exception 'own_pitch'; end if;
  insert into sim.pitch_votes (game_id, round, player_id, pitch_id, at) values (g.id, g.round, me.id, p.id, clock_timestamp())
  on conflict (game_id, round, player_id) do update set pitch_id = excluded.pitch_id, at = excluded.at;
  perform sim.log(g, 'vote', me.id, jsonb_build_object('round', g.round, 'pitch', p.id, 'team', p.team_id));
  return jsonb_build_object('ok', true);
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
  return jsonb_build_object('now', sim.ms(clock_timestamp()), 'game', sim.camp_game_view(g, true),
    'players', coalesce((select jsonb_agg(sim.camp_player_row(p, p.is_bot) order by p.joined_at) from sim.players p where p.game_id = g.id), '[]'::jsonb),
    'teams', sim.pitch_team_rows(g), 'pitches', sim.pitch_rows(g), 'votes', sim.pitch_vote_rows(g));
end $$;

-- ---------------------------------------------------------------- host: controls
create or replace function public.sim_pitch_host(p_code text, p_pin text, p_action text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; v_changed boolean := false; v_ms bigint; v_rounds int; v_teams numeric; v_id uuid;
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
    update sim.games set phase = 'open', round = round + 1, opened_at = clock_timestamp(), total_ms = v_ms, paused_ms = null,
      ends_at = clock_timestamp() + make_interval(secs => v_ms / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'vote' and g.phase = 'open' then
    -- writing is over: the pitches go on the screen and everyone votes
    v_ms := (p_arg->>'ms')::bigint;
    if v_ms is null or v_ms <= 0 then raise exception 'bad_arg'; end if;
    update sim.games set phase = 'vote', total_ms = v_ms, ends_at = clock_timestamp() + make_interval(secs => v_ms / 1000.0) where id = g.id;
    v_changed := true;
  elsif p_action = 'close' and g.phase = 'vote' then
    -- The last round closes the game; any other round goes to its result, with the next round on a timer.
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

notify pgrst, 'reload schema';
