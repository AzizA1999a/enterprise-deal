-- The game as a team activity. Run after schema.sql and 002 to 007.
--
-- lobby -> briefing (find your team, choose a target) -> round 1 open -> reveal -> ... -> last round -> locked
-- The class is split into teams by the host laptop (the host chooses how many). Each team is one start-up
-- going after one large company, which has four people to get past. In a round a team spends a small
-- budget on marketing moves; this database rolls each move against its chance.
-- Every member has a job, stored in the member's card as "caps":
--   spend    (the founder)    chooses the company and makes the moves
--   odds     (an analyst)     chooses the message the team leads with
--   network  (a networker)    knows one person inside a company and introduces other teams to that person
-- A company signs only the first team(s) to open all four doors.
--
-- These functions have new names (sim_team_*). sim_create_game, sim_join and sim_host_events are shared
-- with the earlier games. The numbers of the game are sent by the host laptop at Start, from js/config.js.

create table if not exists sim.teams (
  id uuid primary key,
  game_id uuid not null references sim.games (id) on delete cascade,
  no int not null,
  name text not null,
  tagline text,
  state jsonb not null,                                             -- the team's campaign so far
  unique (game_id, no)
);
create index if not exists teams_game_idx on sim.teams (game_id);
alter table sim.teams enable row level security;
revoke all on sim.teams from anon, authenticated;

alter table sim.moves add column if not exists team_id uuid references sim.teams (id) on delete cascade;
alter table sim.intros add column if not exists from_team uuid references sim.teams (id) on delete cascade;
alter table sim.intros add column if not exists to_team uuid references sim.teams (id) on delete cascade;
alter table sim.intros alter column to_id drop not null;            -- an introduction now goes to a team, not to a player
create unique index if not exists intros_one_per_team on sim.intros (game_id, from_id, to_team) where to_team is not null;

-- ---------------------------------------------------------------- helpers
create or replace function sim.team_new_state() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"giant": null, "message": null, "progress": 0, "aware": false, "researched": false,
           "spent": {}, "rank": null, "signed_round": null}'::jsonb
$$;

create or replace function sim.team_member_state() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"vouched": 0, "self_used": false}'::jsonb
$$;

create or replace function sim.team_row(t sim.teams) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'no', t.no, 'name', t.name, 'tagline', t.tagline, 'state', t.state)
$$;

create or replace function sim.team_move_view(m sim.moves) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'round', m.round, 'team_id', m.team_id, 'player_id', m.player_id, 'giant', m.giant, 'door', m.door,
    'move', m.move, 'odds', m.odds, 'success', m.success, 'via', m.via, 'at', sim.ms(m.at), 't', m.t)
$$;

create or replace function sim.team_intro_view(i sim.intros) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', i.id, 'from_id', i.from_id, 'from_team', i.from_team, 'to_team', i.to_team, 'giant', i.giant, 'door', i.door,
    'used', i.used, 'at', sim.ms(i.at))
$$;

create or replace function sim.team_moves(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((select jsonb_agg(sim.team_move_view(m) order by m.at) from sim.moves m where m.game_id = g.id), '[]'::jsonb)
$$;

create or replace function sim.team_intros(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((select jsonb_agg(sim.team_intro_view(i) order by i.at) from sim.intros i where i.game_id = g.id), '[]'::jsonb)
$$;

create or replace function sim.team_teams(g sim.games) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce((select jsonb_agg(sim.team_row(t) order by t.no) from sim.teams t where t.game_id = g.id), '[]'::jsonb)
$$;

-- Does this team know which message its target cares about? (It researched, or a member knows someone there.)
create or replace function sim.team_knows(t sim.teams) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((t.state->>'researched')::boolean, false)
      or (t.state->>'giant' is not null and exists (
            select 1 from sim.players p where p.game_id = t.game_id and p.card->>'team' = t.id::text
              and p.card->'contact'->>'giant' = t.state->>'giant'))
$$;

-- ---------------------------------------------------------------- player: read
create or replace function public.sim_team_state(p_code text, p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; t sim.teams; res jsonb;
begin
  select * into g from sim.games where code = upper(p_code);
  if not found then return null; end if;
  res := jsonb_build_object('now', sim.ms(clock_timestamp()), 'game', sim.camp_game_view(g, false),
    'n_players', (select count(*) from sim.players where game_id = g.id),
    'me', 'null'::jsonb, 'team', 'null'::jsonb, 'mates', '[]'::jsonb, 'contacts', '[]'::jsonb, 'intros', '[]'::jsonb, 'given', '[]'::jsonb,
    'moves', '[]'::jsonb, 'priority', 'null'::jsonb, 'helped', 0,
    'teams', coalesce((select jsonb_agg(jsonb_build_object('no', x.no, 'name', x.name) order by x.no) from sim.teams x where x.game_id = g.id), '[]'::jsonb),
    'giants', coalesce((select jsonb_object_agg(x.giant, jsonb_build_object('taken', x.taken, 'signed', x.signed))
                        from (select x.state->>'giant' as giant, count(*) as taken, count(*) filter (where x.state->>'rank' is not null) as signed
                              from sim.teams x where x.game_id = g.id and x.state->>'giant' is not null group by 1) x), '{}'::jsonb));
  select * into me from sim.players where game_id = g.id and token = p_token;
  if not found then return res; end if;
  res := res || jsonb_build_object('me', sim.camp_player_row(me, false));
  if me.role is null or me.card->>'team' is null then return res; end if;
  select * into t from sim.teams where game_id = g.id and id = (me.card->>'team')::uuid;
  if not found then return res; end if;
  res := res || jsonb_build_object(
    'team', sim.team_row(t),
    'mates', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'job', p.card->>'job', 'is_bot', p.is_bot) order by p.joined_at)
                       from sim.players p where p.game_id = g.id and p.card->>'team' = t.id::text), '[]'::jsonb),
    'contacts', coalesce((select jsonb_agg(jsonb_build_object('player_id', p.id, 'name', p.name, 'giant', p.card->'contact'->>'giant',
                            'door', (p.card->'contact'->>'door')::int, 'used', coalesce((p.state->>'self_used')::boolean, false)) order by p.joined_at)
                          from sim.players p where p.game_id = g.id and p.card->>'team' = t.id::text and p.card->'contact' is not null
                            and jsonb_typeof(p.card->'contact') = 'object'), '[]'::jsonb),
    'intros', coalesce((select jsonb_agg(sim.team_intro_view(i) || jsonb_build_object('from_name', coalesce(f.name, 'Another team'), 'from_no', ft.no) order by i.at)
                        from sim.intros i left join sim.players f on f.id = i.from_id left join sim.teams ft on ft.id = i.from_team
                        where i.game_id = g.id and i.to_team = t.id), '[]'::jsonb),
    'given', coalesce((select jsonb_agg(sim.team_intro_view(i) || jsonb_build_object('to_no', x.no, 'to_name', x.name, 'to_signed', x.state->>'rank' is not null) order by i.at)
                       from sim.intros i join sim.teams x on x.id = i.to_team where i.game_id = g.id and i.from_id = me.id), '[]'::jsonb),
    'moves', coalesce((select jsonb_agg(sim.team_move_view(m) order by m.at) from sim.moves m where m.game_id = g.id and m.team_id = t.id), '[]'::jsonb),
    'helped', (select count(distinct i.to_team) from sim.intros i join sim.teams x on x.id = i.to_team
               where i.game_id = g.id and i.from_team = t.id and x.state->>'rank' is not null));
  if sim.team_knows(t) then
    res := res || jsonb_build_object('priority', g.rules->'giants'->(t.state->>'giant')->'priority');
  end if;
  return res;
end $$;

-- What the projector may show: who is in which team, every team's progress, and every move made so far.
create or replace function public.sim_team_public(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g sim.games;
begin
  select * into g from sim.games where code = upper(p_code);
  if not found then return null; end if;
  return jsonb_build_object(
    'now', sim.ms(clock_timestamp()), 'game', sim.camp_game_view(g, false),
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role, 'is_bot', p.is_bot,
                           'team', (p.pub->>'team')::int, 'job', p.pub->>'job') order by p.joined_at)
                         from sim.players p where p.game_id = g.id), '[]'::jsonb),
    'teams', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'no', t.no, 'name', t.name, 'giant', t.state->>'giant',
                         'progress', coalesce((t.state->>'progress')::int, 0), 'rank', (t.state->>'rank')::int,
                         'aware', coalesce((t.state->>'aware')::boolean, false),
                         'size', (select count(*) from sim.players p where p.game_id = g.id and p.card->>'team' = t.id::text)) order by t.no)
                       from sim.teams t where t.game_id = g.id), '[]'::jsonb),
    'moves', sim.team_moves(g), 'intros', sim.team_intros(g),
    'full', case when g.phase = 'locked' then jsonb_build_object(
        'players', coalesce((select jsonb_agg(sim.camp_player_row(p, false) order by p.joined_at) from sim.players p where p.game_id = g.id), '[]'::jsonb),
        'teams', sim.team_teams(g), 'moves', sim.team_moves(g), 'intros', sim.team_intros(g), 'rules', g.rules)
      else 'null'::jsonb end);
end $$;

-- ---------------------------------------------------------------- player: the company (founder) and the message (analyst)
-- The company is fixed once the team has made its first move; the message can change at any time.
create or replace function public.sim_team_target(p_code text, p_token text, p_giant text, p_message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; t sim.teams; st jsonb;
begin
  select * into g from sim.games where code = upper(p_code) for share;
  if not found then raise exception 'no_game'; end if;
  select * into me from sim.players where game_id = g.id and token = p_token;
  if not found or me.role is null or me.card->>'team' is null then raise exception 'not_joined'; end if;
  select * into t from sim.teams where game_id = g.id and id = (me.card->>'team')::uuid for update;
  if not found then raise exception 'not_joined'; end if;
  if g.phase in ('lobby', 'locked') then raise exception 'not_open'; end if;
  st := t.state;
  if p_giant is not null and p_giant is distinct from st->>'giant' then
    if not coalesce((me.card->'caps'->>'spend')::boolean, false) then raise exception 'not_your_job'; end if;
    if not (g.rules->'giants' ? p_giant) then raise exception 'bad_arg'; end if;
    if st->>'giant' is not null and exists (select 1 from sim.moves m where m.game_id = g.id and m.team_id = t.id) then raise exception 'target_locked'; end if;
    st := st || jsonb_build_object('giant', p_giant);
  end if;
  if p_message is not null then
    if not coalesce((me.card->'caps'->>'odds')::boolean, false) then raise exception 'not_your_job'; end if;
    if p_message not in ('cost', 'risk', 'speed') then raise exception 'bad_arg'; end if;
    st := st || jsonb_build_object('message', p_message);
  end if;
  update sim.teams set state = st where id = t.id;
  perform sim.log(g, 'target', me.id, jsonb_build_object('team', t.id, 'giant', st->'giant', 'message', st->'message'));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- player: one marketing move, made by the founder
-- p_intro: for the move "intro", the introduction to use, or 'self:<player id>' for the contact of a team-mate.
create or replace function public.sim_team_move(p_code text, p_token text, p_move text, p_intro text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; t sim.teams; mate sim.players; i sim.intros; R jsonb; st jsonb; def jsonb;
  v_cost int; v_spent int; v_door int; v_odds numeric; v_success boolean; v_via uuid; v_giant text; v_priority text; v_rank int;
begin
  -- One move at a time per game, so two teams finishing together get a clear order.
  select * into g from sim.games where code = upper(p_code) for update;
  if not found then raise exception 'no_game'; end if;
  select * into me from sim.players where game_id = g.id and token = p_token;
  if not found or me.role is null or me.card->>'team' is null then raise exception 'not_joined'; end if;
  select * into t from sim.teams where game_id = g.id and id = (me.card->>'team')::uuid for update;
  if not found then raise exception 'not_joined'; end if;
  if not coalesce((me.card->'caps'->>'spend')::boolean, false) then raise exception 'not_your_job'; end if;
  if g.phase <> 'open' or clock_timestamp() >= g.ends_at then raise exception 'not_open'; end if;
  R := g.rules; st := t.state; def := R->'moves'->p_move;
  if p_move is null or def is null then raise exception 'bad_arg'; end if;
  v_giant := st->>'giant';
  if v_giant is null then raise exception 'no_target'; end if;
  v_door := coalesce((st->>'progress')::int, 0);
  if v_door >= 4 then raise exception 'done'; end if;
  v_cost := (def->>'cost')::int;
  v_spent := coalesce((st->'spent'->>(g.round::text))::int, 0);
  if v_cost > (R->>'budget')::int - v_spent then raise exception 'no_budget'; end if;

  if p_move = 'content' then
    if coalesce((st->>'aware')::boolean, false) then raise exception 'already_done'; end if;
    st := st || '{"aware": true}'::jsonb;
  elsif p_move = 'research' then
    if coalesce((st->>'researched')::boolean, false) then raise exception 'already_done'; end if;
    st := st || '{"researched": true}'::jsonb;
  else
    if p_move = 'intro' then
      if coalesce(p_intro, '') like 'self:%' then
        begin
          select * into mate from sim.players where game_id = g.id and id = substr(p_intro, 6)::uuid for update;
        exception when others then raise exception 'no_intro';
        end;
        if mate.id is null or mate.card->>'team' is distinct from t.id::text or jsonb_typeof(mate.card->'contact') is distinct from 'object'
           or coalesce((mate.state->>'self_used')::boolean, false) or mate.card->'contact'->>'giant' is distinct from v_giant
           or (mate.card->'contact'->>'door')::int is distinct from v_door then raise exception 'no_intro'; end if;
        update sim.players set state = coalesce(state, sim.team_member_state()) || '{"self_used": true}'::jsonb where id = mate.id;
        v_via := mate.id;
      else
        begin
          select * into i from sim.intros where game_id = g.id and id = p_intro::uuid for update;
        exception when others then raise exception 'no_intro';
        end;
        if i.id is null or i.to_team is distinct from t.id or i.used or i.giant <> v_giant or i.door <> v_door then raise exception 'no_intro'; end if;
        update sim.intros set used = true where id = i.id;
        v_via := i.from_id;
      end if;
      v_odds := (def->>'odds')::numeric;                    -- an introduction is worth the same to anyone
    else
      v_odds := case when jsonb_typeof(def->'odds') = 'array' then (def->'odds'->>v_door)::numeric else (def->>'odds')::numeric end;
      if v_odds is null then raise exception 'bad_arg'; end if;
      if coalesce((st->>'aware')::boolean, false) then v_odds := v_odds + coalesce((R->>'awareBoost')::numeric, 0); end if;
      v_odds := least(95, greatest(2, v_odds));
      v_priority := R->'giants'->v_giant->>'priority';
      if (R->'fitDoors') @> to_jsonb(v_door) and st->>'message' is not null and v_priority is not null then
        v_odds := v_odds + case when st->>'message' = v_priority then coalesce((R->>'fit')::numeric, 0) else -coalesce((R->>'misfit')::numeric, 0) end;
        v_odds := least(95, greatest(2, v_odds));
      end if;
    end if;
    v_success := random() * 100 < v_odds;
    if v_success then
      st := st || jsonb_build_object('progress', v_door + 1);
      if v_door + 1 >= 4 then
        v_rank := 1 + (select count(*) from sim.teams x where x.game_id = g.id and x.id <> t.id and x.state->>'giant' = v_giant and x.state->>'rank' is not null);
        st := st || jsonb_build_object('rank', v_rank, 'signed_round', g.round);
      end if;
    end if;
  end if;

  st := jsonb_set(st || case when jsonb_typeof(st->'spent') = 'object' then '{}'::jsonb else '{"spent": {}}'::jsonb end,
                  array['spent', g.round::text], to_jsonb(v_spent + v_cost), true);
  update sim.teams set state = st where id = t.id;
  insert into sim.moves (game_id, round, player_id, team_id, giant, door, move, odds, success, via, t)
    values (g.id, g.round, me.id, t.id, v_giant, v_door, p_move, round(v_odds)::int, v_success, v_via, sim.clock(g));
  perform sim.log(g, 'move', me.id, jsonb_build_object('round', g.round, 'team', t.id, 'move', p_move, 'giant', v_giant, 'door', v_door,
    'odds', round(v_odds)::int, 'success', v_success, 'via', v_via));
  return jsonb_build_object('move', p_move, 'door', v_door, 'odds', round(v_odds)::int, 'success', v_success,
    'progress', (st->>'progress')::int, 'rank', (st->>'rank')::int);
end $$;

-- ---------------------------------------------------------------- player: a networker introduces another team
create or replace function public.sim_team_vouch(p_code text, p_token text, p_team text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; me sim.players; t sim.teams; st jsonb;
begin
  select * into g from sim.games where code = upper(p_code) for share;
  if not found then raise exception 'no_game'; end if;
  select * into me from sim.players where game_id = g.id and token = p_token for update;
  if not found or me.role is null or me.card->>'team' is null then raise exception 'not_joined'; end if;
  if not coalesce((me.card->'caps'->>'network')::boolean, false) or jsonb_typeof(me.card->'contact') is distinct from 'object' then raise exception 'not_your_job'; end if;
  if g.phase in ('lobby', 'locked') then raise exception 'not_open'; end if;
  select * into t from sim.teams where game_id = g.id and no::text = btrim(coalesce(p_team, ''));
  if not found then raise exception 'bad_code'; end if;
  if t.id::text = me.card->>'team' then raise exception 'own_team'; end if;
  st := coalesce(me.state, sim.team_member_state());
  if coalesce((st->>'vouched')::int, 0) >= coalesce((g.rules->>'vouches')::int, 0) then raise exception 'no_vouches'; end if;
  if exists (select 1 from sim.intros i where i.game_id = g.id and i.from_id = me.id and i.to_team = t.id) then raise exception 'already_vouched'; end if;
  begin
    insert into sim.intros (game_id, from_id, from_team, to_team, giant, door)
      values (g.id, me.id, (me.card->>'team')::uuid, t.id, me.card->'contact'->>'giant', (me.card->'contact'->>'door')::int);
  exception when unique_violation then raise exception 'already_vouched';
  end;
  update sim.players set state = st || jsonb_build_object('vouched', coalesce((st->>'vouched')::int, 0) + 1) where id = me.id;
  perform sim.log(g, 'vouch', me.id, jsonb_build_object('from_team', me.card->'team', 'to_team', t.id, 'giant', me.card->'contact'->'giant', 'door', me.card->'contact'->'door'));
  return jsonb_build_object('ok', true, 'to_no', t.no, 'to_name', t.name);
end $$;

-- ---------------------------------------------------------------- host: read
create or replace function public.sim_team_host_state(p_code text, p_pin text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g sim.games;
begin
  select * into g from sim.games where code = upper(p_code);
  if not found then raise exception 'no_game'; end if;
  if g.pin <> p_pin then raise exception 'bad_pin'; end if;
  return jsonb_build_object('now', sim.ms(clock_timestamp()), 'game', sim.camp_game_view(g, true),
    'players', coalesce((select jsonb_agg(sim.camp_player_row(p, p.is_bot) order by p.joined_at) from sim.players p where p.game_id = g.id), '[]'::jsonb),
    'teams', sim.team_teams(g), 'moves', sim.team_moves(g), 'intros', sim.team_intros(g));
end $$;

-- ---------------------------------------------------------------- host: controls
create or replace function public.sim_team_host(p_code text, p_pin text, p_action text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games; v_changed boolean := false; v_ms bigint; v_rounds int;
begin
  select * into g from sim.games where code = upper(p_code) for update;
  if not found then raise exception 'no_game'; end if;
  if g.pin <> p_pin then raise exception 'bad_pin'; end if;
  v_rounds := coalesce((g.rules->>'rounds')::int, 0);

  if p_action = 'start' and g.phase = 'lobby' then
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

-- The host laptop splits the class and deals the jobs (js/engine.js) and stores the result here.
-- A new team or a newly dealt player starts with a clean state.
create or replace function public.sim_team_apply(p_code text, p_pin text, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g sim.games;
begin
  select * into g from sim.games where code = upper(p_code) for update;
  if not found then raise exception 'no_game'; end if;
  if g.pin <> p_pin then raise exception 'bad_pin'; end if;

  insert into sim.teams (id, game_id, no, name, tagline, state)
  select (u->>'id')::uuid, g.id, (u->>'no')::int, left(u->>'name', 60), left(u->>'tagline', 200), sim.team_new_state()
  from jsonb_array_elements(coalesce(p_patch->'teams', '[]'::jsonb)) with ordinality as x(u, n)
  where n <= 12 and u->>'id' is not null and u->>'no' is not null and u->>'name' is not null
  on conflict (id) do update set name = excluded.name, tagline = excluded.tagline;

  update sim.players p set
    role = coalesce(u->>'role', p.role),
    card = case when jsonb_typeof(u->'card') = 'object' then u->'card' else p.card end,
    pub = case when jsonb_typeof(u->'pub') = 'object' then u->'pub' else p.pub end,
    state = case when p.state ? 'vouched' then p.state else sim.team_member_state() end
  from jsonb_array_elements(coalesce(p_patch->'players', '[]'::jsonb)) u
  where p.game_id = g.id and p.id = (u->>'id')::uuid;

  insert into sim.events (game_id, t, type, actor, data)
  select g.id, sim.clock(g), left(e->>'type', 40), nullif(e->>'actor', '')::uuid, e->'data'
  from jsonb_array_elements(coalesce(p_patch->'events', '[]'::jsonb)) with ordinality as x(e, n)
  where e->>'type' is not null and n <= 200
  order by n;

  return jsonb_build_object('ok', true);
end $$;

-- A page left open from the individual version of the game must not start a game today's phones cannot read.
-- Start and "open a round" are refused with a readable reason; every other action (Reset above all) is passed on.
create or replace function public.sim_camp_host(p_code text, p_pin text, p_action text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_action in ('start', 'open') then
    raise exception 'this page is out of date: reload it, then press Reset game';
  end if;
  return public.sim_team_host(p_code, p_pin, p_action, p_arg);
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
