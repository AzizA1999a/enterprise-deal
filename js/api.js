/* Data layer. Two interchangeable back ends:
     B2B.localApi   the whole game kept in this browser (offline demo mode)
     B2B.remoteApi  Supabase database functions (the live class game)
   Every call returns a Promise. Failures reject with an Error whose .code is a short keyword.

   The game: lobby -> briefing (find your team, choose a target) -> round 1 open -> reveal -> ... -> last round -> locked.
   The class is split into teams; each team is one start-up. In a round a team spends its budget on marketing
   moves; the referee (this file offline, the database online) rolls each move against its chance and records it.
   Only a member whose job allows it can do a thing: the founder spends, an analyst sets the message,
   a networker introduces other teams. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {});
  var cfg = root.B2B_CONFIG || {};

  var store = root.localStorage || (function () {
    var m = {};
    return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
  })();
  B2B.store = store;

  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function uid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 3) | 8).toString(16);
    });
  }
  B2B.uid = uid;

  // =====================================================================
  // Local back end
  // =====================================================================
  var KEY = "b2bsim.game.";
  // A game saved by an earlier version of this site is treated as not there.
  function load(code) {
    var s = store.getItem(KEY + String(code || "").toUpperCase()), g = s ? JSON.parse(s) : null;
    return g && Array.isArray(g.moves) && Array.isArray(g.intros) && Array.isArray(g.teams) ? g : null;
  }
  function save(g) { store.setItem(KEY + g.code, JSON.stringify(g)); }
  function need(code) { var g = load(code); if (!g) throw fail("no_game"); return g; }
  function needHost(code, pin) { var g = need(code); if (g.pin !== String(pin)) throw fail("bad_pin"); return g; }
  function byToken(g, token) { return g.players.filter(function (p) { return p.token === token; })[0] || null; }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0] || null; }
  function teamOf(g, p) { return p && p.card ? byId(g.teams, p.card.team) : null; }
  function membersOf(g, teamId) { return g.players.filter(function (p) { return p.card && p.card.team === teamId; }); }
  // Seconds into the current round; null outside a round.
  function clock(g, now) { return g.phase === "open" ? Math.max(0, Math.round(((g.total_ms || 0) - Math.max(0, g.ends_at - now)) / 1000)) : null; }
  function log(g, type, actor, data) {
    var now = Date.now();
    g.events.push({ at: now, round: g.round || 0, t: clock(g, now), type: type, actor: actor || null, data: data || null });
  }
  // What everybody may know about the rules: all of it, except which message each giant cares about.
  function publicRules(g) {
    if (!g.rules) return null;
    var r = JSON.parse(JSON.stringify(g.rules));
    r.giants = Object.keys(r.giants || {});
    return r;
  }
  function gameView(g, secret) {
    // setup: how the class is split (the host's choice). tables: how many players have tapped each table number.
    var tables = {};
    g.players.forEach(function (p) { if (p.pick != null) tables[p.pick] = (tables[p.pick] || 0) + 1; });
    return { code: g.code, phase: g.phase, round: g.round || 0, rounds: g.rules ? g.rules.rounds : 0, rules: secret ? g.rules : publicRules(g),
             briefing_ends_at: g.briefing_ends_at, ends_at: g.ends_at, total_ms: g.total_ms, view: g.view, setup: g.setup || null, tables: tables };
  }
  function playerRow(p, withToken) {
    var r = { id: p.id, name: p.name, role: p.role, card: p.card, pub: p.pub, state: p.state, pick: p.pick == null ? null : p.pick, is_bot: p.is_bot, joined_at: p.joined_at };
    if (withToken) r.token = p.token;
    return r;
  }
  function teamRow(t) { return { id: t.id, no: t.no, name: t.name, tagline: t.tagline, state: t.state }; }
  function publicPlayer(p) {
    return { id: p.id, name: p.name, role: p.role, is_bot: p.is_bot, team: p.pub ? p.pub.team : null, job: p.pub ? p.pub.job : null };
  }
  function publicTeam(g, t) {
    var s = t.state;
    return { id: t.id, no: t.no, name: t.name, giant: s.giant || null, progress: s.progress || 0, rank: s.rank == null ? null : s.rank, aware: !!s.aware,
             size: membersOf(g, t.id).length };
  }
  function moveView(m) { return { id: m.id, round: m.round, team_id: m.team_id, player_id: m.player_id, giant: m.giant, door: m.door, move: m.move, odds: m.odds, success: m.success, via: m.via || null, at: m.at, t: m.t }; }
  function introView(i) { return { id: i.id, from_id: i.from_id, from_team: i.from_team, to_team: i.to_team, giant: i.giant, door: i.door, used: !!i.used, at: i.at }; }
  function hasMoved(g, t) { return g.moves.some(function (m) { return m.team_id === t.id; }); }

  var local = {
    createGame: function (pin) {
      var letters = "ABCDEFGHJKLMNPQRSTUVWXYZ", code;
      do {
        code = "";
        for (var i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
      } while (load(code));
      save({ code: code, pin: String(pin), phase: "lobby", round: 0, rules: null, view: "closed", briefing_ends_at: null,
             ends_at: null, total_ms: null, players: [], teams: [], moves: [], intros: [], events: [], created_at: Date.now() });
      return { code: code };
    },

    join: function (code, name, token, bot) {
      var g = need(code);
      var me = byToken(g, token);
      if (me) return { id: me.id, name: me.name };
      if (g.phase === "locked") throw fail("closed");
      name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 24);
      if (!name) throw fail("bad_name");
      var base = name, n = 1;
      while (g.players.some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); })) name = base + " " + ++n;
      me = { id: uid(), name: name, token: token, role: null, card: null, pub: null, state: null, pick: null, is_bot: !!bot, joined_at: Date.now() };
      g.players.push(me);
      log(g, "join", me.id, { name: name });
      save(g);
      return { id: me.id, name: me.name };
    },

    // What one phone may know: the player, their team and team-mates, and what their team has been given.
    state: function (code, token) {
      var g = load(code);
      if (!g) return null;
      var names = {}, teamNo = {};
      g.players.forEach(function (p) { names[p.id] = p; });
      g.teams.forEach(function (t) { teamNo[t.id] = t; });
      var taken = {};
      g.teams.forEach(function (t) {
        var s = t.state;
        if (!s.giant) return;
        var x = taken[s.giant] || (taken[s.giant] = { taken: 0, signed: 0 });
        x.taken++; if (s.rank != null) x.signed++;
      });
      var out = { now: Date.now(), game: gameView(g), n_players: g.players.length, me: null, team: null, mates: [], contacts: [], intros: [], given: [],
                  teams: g.teams.map(function (t) { return { no: t.no, name: t.name }; }), giants: taken, moves: [], priority: null };
      var me = byToken(g, token);
      if (!me) return out;
      out.me = playerRow(me);
      var team = teamOf(g, me);
      if (!me.role || !team) return out;
      var mates = membersOf(g, team.id);
      out.team = teamRow(team);
      out.mates = mates.map(function (p) { return { id: p.id, name: p.name, job: p.card.job, is_bot: p.is_bot }; });
      // The people this team knows, through its own members.
      out.contacts = mates.filter(function (p) { return p.card.contact; }).map(function (p) {
        var c = p.card.contact;
        return { player_id: p.id, name: p.name, giant: c.giant, door: c.door, used: !!(p.state && p.state.self_used) };
      });
      out.intros = g.intros.filter(function (i) { return i.to_team === team.id; }).map(function (i) {
        var v = introView(i), f = names[i.from_id], ft = teamNo[i.from_team];
        v.from_name = f ? f.name : "Another team"; v.from_no = ft ? ft.no : null;
        return v;
      });
      out.given = g.intros.filter(function (i) { return i.from_id === me.id; }).map(function (i) {
        var v = introView(i), t = teamNo[i.to_team];
        v.to_no = t ? t.no : null; v.to_name = t ? t.name : ""; v.to_signed = !!(t && t.state.rank != null);
        return v;
      });
      out.moves = g.moves.filter(function (m) { return m.team_id === team.id; }).map(moveView);
      // Other teams that this team's networkers introduced and that went on to get every yes (it scores for each).
      var helped = {};
      g.intros.forEach(function (i) { if (i.from_team === team.id && teamNo[i.to_team] && teamNo[i.to_team].state.rank != null) helped[i.to_team] = true; });
      out.helped = Object.keys(helped).length;
      if (team.state.giant && B2B.engine.knowsPriority(team.state, mates)) out.priority = g.rules.giants[team.state.giant].priority;
      return out;
    },

    // What the projector may show: who is in which team, every team's progress, and every move made so far.
    public: function (code) {
      var g = load(code);
      if (!g) return null;
      return {
        now: Date.now(), game: gameView(g),
        players: g.players.map(publicPlayer), teams: g.teams.map(function (t) { return publicTeam(g, t); }),
        moves: g.moves.map(moveView), intros: g.intros.map(introView),
        full: g.phase === "locked" ? { players: g.players.map(function (p) { return playerRow(p); }), teams: g.teams.map(teamRow), moves: g.moves.map(moveView),
                                       intros: g.intros.map(introView), rules: g.rules } : null
      };
    },

    // A player taps the number of the table they are sitting at. Before Start: any table the host has set up.
    // After Start (a late joiner): one of the teams that exist. Once in a team, the choice is fixed.
    pick: function (code, token, table) {
      var g = need(code), me = byToken(g, token), n = Number(table);
      if (!me) throw fail("not_joined");
      if (me.role) throw fail("in_team");
      if (g.phase === "locked") throw fail("closed");
      var ok = g.phase === "lobby" ? n >= 1 && n <= B2B.engine.setupOf(g).teams && n === Math.floor(n) : g.teams.some(function (t) { return t.no === n; });
      if (!ok) throw fail("bad_table");
      me.pick = n;
      log(g, "pick", me.id, { table: n });
      save(g);
      return { ok: true, table: n };
    },

    // Choose (or change) the giant the team goes after (the founder), and the message it leads with (an analyst).
    // The giant is fixed once the first move is made; the message can change at any time.
    target: function (code, token, giant, message) {
      var g = need(code), me = byToken(g, token), team = teamOf(g, me);
      if (!me || !me.role || !team) throw fail("not_joined");
      if (g.phase === "lobby" || g.phase === "locked") throw fail("not_open");
      var st = team.state;
      if (giant != null && giant !== st.giant) {
        if (!me.card.caps.spend) throw fail("not_your_job");
        if (!g.rules.giants[giant]) throw fail("bad_arg");
        if (st.giant && hasMoved(g, team)) throw fail("target_locked");
        st.giant = giant;
      }
      if (message != null) {
        if (!me.card.caps.odds) throw fail("not_your_job");
        if (B2B.engine.MESSAGES.indexOf(message) < 0) throw fail("bad_arg");
        st.message = message;
      }
      log(g, "target", me.id, { team: team.id, giant: st.giant, message: st.message });
      save(g);
      return { ok: true };
    },

    // One marketing move, made by the founder for the team.
    // introId: for "intro", the introduction to use, or "self:<player id>" for the contact of a team-mate.
    move: function (code, token, move, introId) {
      var g = need(code), me = byToken(g, token), team = teamOf(g, me), E = B2B.engine;
      if (!me || !me.role || !team) throw fail("not_joined");
      if (!me.card.caps.spend) throw fail("not_your_job");
      if (g.phase !== "open" || Date.now() >= g.ends_at) throw fail("not_open");
      var R = g.rules, st = team.state, def = R.moves[move];
      if (!def) throw fail("bad_arg");
      if (!st.giant) throw fail("no_target");
      if (st.progress >= E.DOORS) throw fail("done");
      if (def.cost > E.budgetLeft(R, st, g.round)) throw fail("no_budget");
      var door = st.progress, now = Date.now(), row = { id: uid(), round: g.round, team_id: team.id, player_id: me.id, giant: st.giant, door: door, move: move,
                                                         odds: null, success: null, via: null, at: now, t: clock(g, now) };
      if (move === "content") {
        if (st.aware) throw fail("already_done");
        st.aware = true;
      } else if (move === "research") {
        if (st.researched) throw fail("already_done");
        st.researched = true;
      } else {
        if (move === "intro") {
          introId = String(introId || "");
          if (introId.indexOf("self:") === 0) {
            var mate = byId(g.players, introId.slice(5));
            if (!mate || !mate.card || mate.card.team !== team.id || !mate.card.contact || mate.state.self_used ||
                mate.card.contact.giant !== st.giant || mate.card.contact.door !== door) throw fail("no_intro");
            mate.state.self_used = true; row.via = mate.id;
          } else {
            var intro = byId(g.intros, introId);
            if (!intro || intro.to_team !== team.id || intro.used || intro.giant !== st.giant || intro.door !== door) throw fail("no_intro");
            intro.used = true; row.via = intro.from_id;
          }
        }
        row.odds = E.odds(R, move, door, st, R.giants[st.giant].priority);
        row.success = Math.random() * 100 < row.odds;
        if (row.success) {
          st.progress += 1;
          if (st.progress >= E.DOORS) {
            st.rank = 1 + g.teams.filter(function (t) { return t.state.giant === st.giant && t.state.rank != null; }).length;
            st.signed_round = g.round;
          }
        }
      }
      st.spent[g.round] = E.spentIn(st, g.round) + def.cost;
      g.moves.push(row);
      log(g, "move", me.id, { round: g.round, team: team.id, move: move, giant: st.giant, door: door, odds: row.odds, success: row.success, via: row.via });
      save(g);
      return { move: move, door: door, odds: row.odds, success: row.success, progress: st.progress, rank: st.rank };
    },

    // A networker introduces another team to the person they know. Each networker can do this a few times.
    vouch: function (code, token, teamNumber) {
      var g = need(code), me = byToken(g, token), team = teamOf(g, me);
      if (!me || !me.role || !team) throw fail("not_joined");
      if (!me.card.caps.network || !me.card.contact) throw fail("not_your_job");
      if (g.phase === "lobby" || g.phase === "locked") throw fail("not_open");
      var to = g.teams.filter(function (t) { return String(t.no) === String(teamNumber == null ? "" : teamNumber).trim(); })[0];
      if (!to) throw fail("bad_code");
      if (to.id === team.id) throw fail("own_team");
      if (me.state.vouched >= g.rules.vouches) throw fail("no_vouches");
      if (g.intros.some(function (i) { return i.from_id === me.id && i.to_team === to.id; })) throw fail("already_vouched");
      var c = me.card.contact;
      g.intros.push({ id: uid(), from_id: me.id, from_team: team.id, to_team: to.id, giant: c.giant, door: c.door, used: false, at: Date.now() });
      me.state.vouched += 1;
      log(g, "vouch", me.id, { from_team: team.id, to_team: to.id, giant: c.giant, door: c.door });
      save(g);
      return { ok: true, to_no: to.no, to_name: to.name };
    },

    hostState: function (code, pin) {
      var g = needHost(code, pin);
      return { now: Date.now(), game: gameView(g, true),
               players: g.players.map(function (p) { return playerRow(p, p.is_bot); }), teams: g.teams.map(teamRow),
               moves: g.moves.map(moveView), intros: g.intros.map(introView) };
    },

    hostEvents: function (code, pin) { return needHost(code, pin).events.slice(); },

    host: function (code, pin, action, arg) {
      var g = needHost(code, pin), now = Date.now(), changed = false, rounds = g.rules ? g.rules.rounds : 0;
      arg = arg || {};
      if (action === "setup" && g.phase === "lobby") {
        // how the class will be split: by the table each student taps, or at random; and how many tables or teams
        if ((arg.split !== "pick" && arg.split !== "random") || !(arg.teams >= 1 && arg.teams <= 8)) throw fail("bad_arg");
        g.setup = { split: arg.split, teams: Math.round(arg.teams) }; changed = true;
      } else if (action === "start" && g.phase === "lobby") {
        if (!arg.rules || !arg.rules.giants || arg.rules.mode !== "teams") throw fail("bad_arg");
        g.phase = "briefing"; g.round = 0; g.rules = arg.rules; g.briefing_ends_at = now + (arg.briefing_ms || 0); changed = true;
      } else if (action === "open" && (g.phase === "briefing" || g.phase === "reveal") && g.round < rounds) {
        if (!(arg.ms > 0)) throw fail("bad_arg");
        g.phase = "open"; g.round += 1; g.total_ms = arg.ms; g.ends_at = now + arg.ms; changed = true;
      } else if (action === "close" && g.phase === "open") {
        // The last round closes the game; any other round goes to a reveal, with the next round on a timer.
        if (g.round >= rounds) { g.phase = "locked"; g.view = "closed"; g.ends_at = null; }
        else { g.phase = "reveal"; g.ends_at = arg.reveal_ms > 0 ? now + arg.reveal_ms : null; }
        changed = true;
      } else if (action === "extend" && (g.phase === "briefing" || g.phase === "open" || (g.phase === "reveal" && g.ends_at))) {
        if (!(arg.ms > 0)) throw fail("bad_arg");
        if (g.phase === "briefing") g.briefing_ends_at = Math.max(g.briefing_ends_at, now) + arg.ms;
        else { g.ends_at = Math.max(g.ends_at, now) + arg.ms; if (g.phase === "open") g.total_ms += arg.ms; }
        changed = true;
      } else if (action === "hold" && g.phase === "reveal") {
        g.ends_at = null; changed = true;     // the next round waits for the host
      } else if (action === "view" && g.phase === "locked") {
        g.view = arg.view; changed = true;
      } else if (action === "reset") {
        g.players = []; g.teams = []; g.moves = []; g.intros = []; g.events = [];
        g.phase = "lobby"; g.round = 0; g.rules = null; g.view = "closed";
        g.briefing_ends_at = g.ends_at = g.total_ms = null; changed = true;
      }
      if (changed && action !== "reset") log(g, action, null, action === "start" ? { briefing_ms: arg.briefing_ms } : arg);
      if (changed) save(g);
      return { changed: changed };
    },

    // The host laptop splits the class and deals the jobs (js/engine.js) and stores the result here.
    // A new team or a newly dealt player starts with a clean state.
    hostApply: function (code, pin, patch) {
      var g = needHost(code, pin);
      (patch.teams || []).forEach(function (u) {
        var t = byId(g.teams, u.id);
        if (!t) { t = { id: u.id, state: B2B.engine.newState() }; g.teams.push(t); }
        ["no", "name", "tagline"].forEach(function (k) { if (u[k] != null) t[k] = u[k]; });
      });
      (patch.players || []).forEach(function (u) {
        var p = byId(g.players, u.id);
        if (!p) return;
        ["role", "card", "pub"].forEach(function (k) { if (u[k] != null) p[k] = u[k]; });
        if (!p.state) p.state = B2B.engine.newMemberState();
      });
      (patch.events || []).forEach(function (e) { log(g, String(e.type), e.actor || null, e.data || null); });
      save(g);
      return { ok: true };
    }
  };

  // Wrap the synchronous local functions so both back ends look the same.
  var localApi = {};
  Object.keys(local).forEach(function (k) {
    localApi[k] = function () {
      var args = arguments;
      return new Promise(function (resolve, reject) {
        try { resolve(local[k].apply(null, args)); } catch (e) { reject(e); }
      });
    };
  });

  // =====================================================================
  // Remote back end (Supabase database functions)
  // =====================================================================
  // A call that gets no answer is given up after 10 seconds, so one stuck connection cannot freeze a phone or the host.
  // The caller's loop simply asks again. (A move is the one call that is not repeated automatically.)
  var RPC_TIMEOUT_MS = 10000;
  function rpc(fn, params) {
    var ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ac ? setTimeout(function () { ac.abort(); }, RPC_TIMEOUT_MS) : null;
    function done() { if (timer) clearTimeout(timer); }
    return fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.supabaseKey, Authorization: "Bearer " + cfg.supabaseKey },
      body: JSON.stringify(params),
      signal: ac ? ac.signal : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        done();
        var body = null;
        try { body = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
        if (!res.ok) throw fail((body && body.message) || "server_" + res.status);
        return body;
      }, function () { done(); throw fail("network"); });
    }, function () { done(); throw fail("network"); });
  }

  var remoteApi = {
    createGame: function (pin) { return rpc("sim_create_game", { p_pin: String(pin) }); },
    join: function (code, name, token, bot) { return rpc("sim_join", { p_code: code, p_name: name, p_token: token, p_bot: !!bot }); },
    state: function (code, token) { return rpc("sim_team_state", { p_code: code, p_token: token }); },
    public: function (code) { return rpc("sim_team_public", { p_code: code }); },
    target: function (code, token, giant, message) { return rpc("sim_team_target", { p_code: code, p_token: token, p_giant: giant == null ? null : giant, p_message: message == null ? null : message }); },
    move: function (code, token, move, introId) { return rpc("sim_team_move", { p_code: code, p_token: token, p_move: move, p_intro: introId == null ? null : String(introId) }); },
    pick: function (code, token, table) { return rpc("sim_team_pick", { p_code: code, p_token: token, p_table: Number(table) }); },
    vouch: function (code, token, teamNumber) { return rpc("sim_team_vouch", { p_code: code, p_token: token, p_team: String(teamNumber == null ? "" : teamNumber) }); },
    hostState: function (code, pin) { return rpc("sim_team_host_state", { p_code: code, p_pin: String(pin) }); },
    hostEvents: function (code, pin) { return rpc("sim_host_events", { p_code: code, p_pin: String(pin) }); },
    host: function (code, pin, action, arg) { return rpc("sim_team_host", { p_code: code, p_pin: String(pin), p_action: action, p_arg: arg || {} }); },
    hostApply: function (code, pin, patch) { return rpc("sim_team_apply", { p_code: code, p_pin: String(pin), p_patch: patch }); }
  };

  // =====================================================================
  // host.html?offline=1 switches this browser to offline mode; ?offline=0 switches back.
  try {
    var flag = new URLSearchParams(root.location.search).get("offline");
    if (flag === "1" || flag === "0") store.setItem("b2bsim.offline", flag);
  } catch (e) { /* not in a browser */ }

  B2B.hasRemote = !!(cfg.supabaseUrl && cfg.supabaseKey);
  B2B.mode = B2B.hasRemote && store.getItem("b2bsim.offline") !== "1" ? "online" : "local";
  B2B.localApi = localApi;
  B2B.remoteApi = remoteApi;
  B2B.api = B2B.mode === "online" ? remoteApi : localApi;

  B2B.errorText = function (e) {
    var map = {
      no_game: "That game code was not found.",
      bad_pin: "Wrong host PIN.",
      bad_name: "Please enter your name.",
      closed: "This game has already finished.",
      not_joined: "You are not in this game yet.",
      not_open: "The round is not open right now.",
      not_your_job: "That is a team-mate's job. Talk to them.",
      no_target: "Your founder has to choose a company first.",
      target_locked: "Your team has already started on this company. It cannot switch now.",
      no_budget: "Not enough budget left this round.",
      already_done: "Your team has already done that.",
      done: "Your team already has every yes.",
      no_intro: "That introduction cannot be used here.",
      bad_code: "There is no team with that number.",
      bad_table: "There is no table with that number.",
      in_team: "You are already in a team.",
      own_team: "That is your own team. Your founder can already use the person you know.",
      no_vouches: "You have no introductions left to give.",
      already_vouched: "You have already introduced that team.",
      bad_arg: "That action could not be completed.",
      network: "No connection. Trying again…"
    };
    var code = e && e.code ? e.code : String(e && e.message ? e.message : e);
    return map[code] || "Something went wrong (" + code + ").";
  };
})(typeof window !== "undefined" ? window : globalThis);
