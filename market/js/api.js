/* A copy of ../js/api.js with its own storage names (b2bmkt), so this game and the case game never share a host session,
   a join code or an offline game in one browser. The referee is the same one; js/market.js says how this game uses it.

   Data layer. Two interchangeable back ends:
     B2B.localApi   the whole game kept in this browser (offline demo mode)
     B2B.remoteApi  Supabase database functions (the live class game)
   Every call returns a Promise. Failures reject with an Error whose .code is a short keyword.

   The game: lobby -> briefing -> case 1: write ("open") -> the room's split -> what really happened ("reveal")
   -> case 2 ... -> the last case ("locked"). js/engine.js says how the steps of a case map onto these phases.
   The class is split into teams; in each case every team picks one move and writes one sentence saying why.
   The referee (this file offline, the database online) stores the answers; it is the one written for the
   earlier pitch game, so an answer is called a pitch here and the votes are never used. */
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
  var KEY = "b2bmkt.game.";
  // A game saved by an earlier version of this site is treated as not there.
  function load(code) {
    var s = store.getItem(KEY + String(code || "").toUpperCase()), g = s ? JSON.parse(s) : null;
    return g && Array.isArray(g.pitches) && Array.isArray(g.votes) && Array.isArray(g.teams) ? g : null;
  }
  function save(g) { store.setItem(KEY + g.code, JSON.stringify(g)); }
  function need(code) { var g = load(code); if (!g) throw fail("no_game"); return g; }
  function needHost(code, pin) { var g = need(code); if (g.pin !== String(pin)) throw fail("bad_pin"); return g; }
  function byToken(g, token) { return g.players.filter(function (p) { return p.token === token; })[0] || null; }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0] || null; }
  function teamOf(g, p) { return p && p.card ? byId(g.teams, p.card.team) : null; }
  function membersOf(g, teamId) { return g.players.filter(function (p) { return p.card && p.card.team === teamId; }); }
  // Seconds into the current step (writing or voting); null outside one.
  function clock(g, now) { return g.phase === "open" || g.phase === "defend" || g.phase === "vote" ? Math.max(0, Math.round(((g.total_ms || 0) - Math.max(0, g.ends_at - now)) / 1000)) : null; }
  function log(g, type, actor, data) {
    var now = Date.now();
    g.events.push({ at: now, round: g.round || 0, t: clock(g, now), type: type, actor: actor || null, data: data || null });
  }
  function gameView(g) {
    // setup: how the class is split (the host's choice). tables: how many players have tapped each table number.
    var tables = {};
    g.players.forEach(function (p) { if (p.pick != null) tables[p.pick] = (tables[p.pick] || 0) + 1; });
    return { code: g.code, phase: g.phase, round: g.round || 0, rounds: g.rules ? g.rules.rounds : 0, rules: g.rules,
             briefing_ends_at: g.briefing_ends_at, ends_at: g.ends_at, total_ms: g.total_ms, slot_ms: g.slot_ms || null, view: g.view, setup: g.setup || null, tables: tables };
  }
  function playerRow(p, withToken) {
    var r = { id: p.id, name: p.name, role: p.role, card: p.card, pub: p.pub, pick: p.pick == null ? null : p.pick, is_bot: p.is_bot, joined_at: p.joined_at };
    if (withToken) r.token = p.token;
    return r;
  }
  function teamRow(t) { return { id: t.id, no: t.no, name: t.name, tagline: t.tagline }; }
  function publicPlayer(p) { return { id: p.id, name: p.name, role: p.role, is_bot: p.is_bot, team: p.pub ? p.pub.team : null }; }
  function pitchRow(p) { return { id: p.id, round: p.round, team_id: p.team_id, text: p.text, tag: p.tag, hidden: !!p.hidden, by: p.by, at: p.at }; }
  function voteRow(v) { return { round: v.round, player_id: v.player_id, pitch_id: v.pitch_id, at: v.at }; }
  // The counted pitches of a round, with the team's number and name on each.
  function results(g, round) {
    var teams = {};
    g.teams.forEach(function (t) { teams[t.id] = t; });
    return B2B.engine.tally(g.pitches, g.votes, round).map(function (r) {
      var t = teams[r.team_id] || {};
      return { id: r.id, team_no: t.no, team_name: t.name, text: r.text, tag: r.tag, votes: r.votes, win: r.win };
    });
  }
  function standings(g) {
    return B2B.engine.standings(g.teams, g.pitches, g.votes, B2B.engine.closedRounds(g)).map(function (s) {
      return { no: s.no, name: s.name, votes: s.votes, wins: s.wins, place: s.place, byRound: s.byRound };
    });
  }
  // The pitches of this round in speaking order, with the team on each but not the label.
  // Shown while teams defend them out loud, and while the class votes.
  function ballot(g) {
    var teams = {};
    g.teams.forEach(function (t) { teams[t.id] = t; });
    return B2B.engine.speakers(g.pitches.filter(function (p) { return p.round === g.round && !p.hidden && teams[p.team_id]; }).map(function (p) {
      return { id: p.id, team_id: p.team_id, team_no: teams[p.team_id].no, team_name: teams[p.team_id].name, text: p.text };
    }), g.round);
  }
  function listed(g) { return g.phase === "defend" || g.phase === "vote"; }
  // The yeses so far: for every counted round, the team (or teams, on a tie) whose pitch won that buyer.
  function signed(g) {
    var out = [];
    for (var r = 1; r <= B2B.engine.closedRounds(g); r++) results(g, r).filter(function (x) { return x.win; }).sort(function (a, b) { return a.team_no - b.team_no; })
        .forEach(function (x) { out.push({ round: r, team_no: x.team_no, team_name: x.team_name }); });
    return out;
  }
  function counted(g) { return g.phase === "reveal" || g.phase === "locked"; }

  var local = {
    createGame: function (pin) {
      var letters = "ABCDEFGHJKLMNPQRSTUVWXYZ", code;
      do {
        code = "";
        for (var i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
      } while (load(code));
      save({ code: code, pin: String(pin), phase: "lobby", round: 0, rules: null, view: "closed", briefing_ends_at: null,
             ends_at: null, total_ms: null, players: [], teams: [], pitches: [], votes: [], events: [], created_at: Date.now() });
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

    // What one phone may know: the player, their team, and what this step of the round needs.
    state: function (code, token) {
      var g = load(code);
      if (!g) return null;
      var out = { now: Date.now(), game: gameView(g), n_players: g.players.length, me: null, team: null, mates: [],
                  teams: g.teams.map(function (t) { return { no: t.no, name: t.name }; }), pitch: null, wrote: 0, ballot: [], voted: null, results: [], standings: [], signed: signed(g) };
      var me = byToken(g, token);
      if (!me) return out;
      out.me = playerRow(me);
      var team = teamOf(g, me);
      if (!me.role || !team) return out;
      out.team = teamRow(team);
      out.mates = membersOf(g, team.id).map(function (p) { return { id: p.id, name: p.name, is_bot: p.is_bot }; });
      var now = g.pitches.filter(function (p) { return p.round === g.round; });
      out.wrote = now.length;
      var mine = now.filter(function (p) { return p.team_id === team.id; })[0];
      if (mine) { var by = byId(g.players, mine.by); out.pitch = { text: mine.text, tag: mine.tag, by_name: by ? by.name : "", hidden: !!mine.hidden }; }
      if (listed(g)) {
        out.ballot = ballot(g).map(function (p) { return { id: p.id, team_no: p.team_no, team_name: p.team_name, text: p.text, own: p.team_id === team.id }; });
        var v = g.votes.filter(function (x) { return x.round === g.round && x.player_id === me.id; })[0];
        out.voted = v ? v.pitch_id : null;
      }
      if (counted(g)) out.results = results(g, g.round).map(function (r) { r.own = r.team_no === team.no; return r; });
      out.standings = standings(g);
      return out;
    },

    // What the projector may show.
    public: function (code) {
      var g = load(code);
      if (!g) return null;
      var now = g.pitches.filter(function (p) { return p.round === g.round; });
      return {
        now: Date.now(), game: gameView(g),
        players: g.players.map(publicPlayer),
        teams: g.teams.map(function (t) { return { id: t.id, no: t.no, name: t.name, size: membersOf(g, t.id).length }; }),
        wrote: now.length,
        cast: g.votes.filter(function (v) { return v.round === g.round; }).length,
        ballot: listed(g) ? ballot(g).map(function (p) { return { id: p.id, team_no: p.team_no, team_name: p.team_name, text: p.text }; }) : [],
        results: counted(g) ? results(g, g.round) : [],
        standings: standings(g), signed: signed(g),
        full: g.phase === "locked" ? { players: g.players.map(function (p) { return playerRow(p); }), teams: g.teams.map(teamRow), pitches: g.pitches.map(pitchRow),
                                       votes: g.votes.map(voteRow), rules: g.rules } : null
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

    // Save the team's pitch for this round. Any member can; the last save is the team's pitch.
    write: function (code, token, text, tag) {
      var g = need(code), me = byToken(g, token), team = teamOf(g, me);
      if (!me || !me.role || !team) throw fail("not_joined");
      if (g.phase !== "open") throw fail("not_open");
      var R = g.rules, clean = B2B.engine.cleanPitch(text, R.limit);
      if (!clean) throw fail("bad_text");
      if (R.tags.indexOf(tag) < 0) throw fail("bad_tag");
      var p = g.pitches.filter(function (x) { return x.round === g.round && x.team_id === team.id; })[0];
      if (!p) { p = { id: uid(), round: g.round, team_id: team.id, hidden: false }; g.pitches.push(p); }
      p.text = clean; p.tag = tag; p.by = me.id; p.at = Date.now();
      log(g, "pitch", me.id, { round: g.round, team: team.id, tag: tag, text: clean });
      save(g);
      return { ok: true, text: clean, tag: tag };
    },

    // Vote for the best pitch of another team. One vote per player per round; it can be changed until voting closes.
    vote: function (code, token, pitchId) {
      var g = need(code), me = byToken(g, token), team = teamOf(g, me);
      if (!me || !me.role || !team) throw fail("not_joined");
      if (g.phase !== "vote") throw fail("not_voting");
      var p = byId(g.pitches, pitchId);
      if (!p || p.round !== g.round || p.hidden) throw fail("no_pitch");
      if (p.team_id === team.id) throw fail("own_pitch");
      var v = g.votes.filter(function (x) { return x.round === g.round && x.player_id === me.id; })[0];
      if (!v) { v = { round: g.round, player_id: me.id }; g.votes.push(v); }
      v.pitch_id = p.id; v.at = Date.now();
      log(g, "vote", me.id, { round: g.round, pitch: p.id, team: p.team_id });
      save(g);
      return { ok: true };
    },

    hostState: function (code, pin) {
      var g = needHost(code, pin);
      return { now: Date.now(), game: gameView(g),
               players: g.players.map(function (p) { return playerRow(p, p.is_bot); }), teams: g.teams.map(teamRow),
               pitches: g.pitches.map(pitchRow), votes: g.votes.map(voteRow) };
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
        if (!arg.rules || arg.rules.mode !== "pitch" || !(arg.rules.rounds > 0)) throw fail("bad_arg");
        g.phase = "briefing"; g.round = 0; g.rules = arg.rules; g.briefing_ends_at = now + (arg.briefing_ms || 0); changed = true;
      } else if (action === "open" && (g.phase === "briefing" || g.phase === "reveal") && g.round < rounds) {
        // the next buyer appears and the teams write
        if (!(arg.ms > 0)) throw fail("bad_arg");
        g.phase = "open"; g.round += 1; g.total_ms = arg.ms; g.ends_at = now + arg.ms; changed = true;
      } else if (action === "defend" && g.phase === "open") {
        // writing is over: each team defends its pitch out loud, one slot of slot_ms each
        if (!(arg.ms > 0) || !(arg.slot_ms > 0)) throw fail("bad_arg");
        g.phase = "defend"; g.total_ms = arg.ms; g.slot_ms = arg.slot_ms; g.ends_at = now + arg.ms; changed = true;
      } else if (action === "skip" && g.phase === "defend") {
        // the team that is speaking has finished early: the next slot starts now
        var left = Math.max(0, g.ends_at - now), cut = left % g.slot_ms || Math.min(left, g.slot_ms);
        g.ends_at -= cut; g.total_ms = Math.max(0, g.total_ms - cut); changed = true;
      } else if (action === "vote" && (g.phase === "open" || g.phase === "defend")) {
        // the pitches stay on the screen and everyone votes
        if (!(arg.ms > 0)) throw fail("bad_arg");
        g.phase = "vote"; g.total_ms = arg.ms; g.slot_ms = null; g.ends_at = now + arg.ms; changed = true;
      } else if (action === "close" && g.phase === "vote") {
        // The last round closes the game; any other round goes to a reveal, with the next round on a timer.
        if (g.round >= rounds) { g.phase = "locked"; g.view = "closed"; g.ends_at = null; }
        else { g.phase = "reveal"; g.ends_at = arg.reveal_ms > 0 ? now + arg.reveal_ms : null; }
        changed = true;
      } else if (action === "extend" && (g.phase === "briefing" || g.phase === "open" || g.phase === "vote" || (g.phase === "reveal" && g.ends_at))) {
        if (!(arg.ms > 0)) throw fail("bad_arg");
        if (g.phase === "briefing") g.briefing_ends_at = Math.max(g.briefing_ends_at, now) + arg.ms;
        else { g.ends_at = Math.max(g.ends_at, now) + arg.ms; if (g.phase !== "reveal") g.total_ms += arg.ms; }
        changed = true;
      } else if (action === "hold" && g.phase === "reveal") {
        g.ends_at = null; changed = true;     // the next round waits for the host
      } else if (action === "hide") {
        // the host takes a pitch off the screen and out of the vote (or puts it back)
        var p = byId(g.pitches, arg.id);
        if (!p) throw fail("no_pitch");
        p.hidden = !!arg.hidden; changed = true;
      } else if (action === "view" && g.phase === "locked") {
        g.view = arg.view; changed = true;
      } else if (action === "reset") {
        g.players = []; g.teams = []; g.pitches = []; g.votes = []; g.events = [];
        g.phase = "lobby"; g.round = 0; g.rules = null; g.view = "closed";
        g.briefing_ends_at = g.ends_at = g.total_ms = g.slot_ms = null; changed = true;
      }
      if (changed && action !== "reset") log(g, action, null, action === "start" ? { briefing_ms: arg.briefing_ms } : arg);
      if (changed) save(g);
      return { changed: changed };
    },

    // The host laptop splits the class into teams (js/engine.js) and stores the result here.
    hostApply: function (code, pin, patch) {
      var g = needHost(code, pin);
      (patch.teams || []).forEach(function (u) {
        var t = byId(g.teams, u.id);
        if (!t) { t = { id: u.id }; g.teams.push(t); }
        ["no", "name", "tagline"].forEach(function (k) { if (u[k] != null) t[k] = u[k]; });
      });
      (patch.players || []).forEach(function (u) {
        var p = byId(g.players, u.id);
        if (!p) return;
        ["role", "card", "pub"].forEach(function (k) { if (u[k] != null) p[k] = u[k]; });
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
  // The caller's loop simply asks again.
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
    state: function (code, token) { return rpc("sim_pitch_state", { p_code: code, p_token: token }); },
    public: function (code) { return rpc("sim_pitch_public", { p_code: code }); },
    pick: function (code, token, table) { return rpc("sim_team_pick", { p_code: code, p_token: token, p_table: Number(table) }); },
    write: function (code, token, text, tag) { return rpc("sim_pitch_write", { p_code: code, p_token: token, p_text: String(text == null ? "" : text), p_tag: String(tag || "") }); },
    vote: function (code, token, pitchId) { return rpc("sim_pitch_vote", { p_code: code, p_token: token, p_pitch: String(pitchId || "") }); },
    hostState: function (code, pin) { return rpc("sim_pitch_host_state", { p_code: code, p_pin: String(pin) }); },
    hostEvents: function (code, pin) { return rpc("sim_host_events", { p_code: code, p_pin: String(pin) }); },
    host: function (code, pin, action, arg) { return rpc("sim_pitch_host", { p_code: code, p_pin: String(pin), p_action: action, p_arg: arg || {} }); },
    hostApply: function (code, pin, patch) { return rpc("sim_team_apply", { p_code: code, p_pin: String(pin), p_patch: patch }); }
  };

  // =====================================================================
  // host.html?offline=1 switches this browser to offline mode; ?offline=0 switches back.
  try {
    var flag = new URLSearchParams(root.location.search).get("offline");
    if (flag === "1" || flag === "0") store.setItem("b2bmkt.offline", flag);
  } catch (e) { /* not in a browser */ }

  B2B.hasRemote = !!(cfg.supabaseUrl && cfg.supabaseKey);
  // "Start Offline" switches the case game to offline (b2bsim.offline): with no internet this game is offline too.
  B2B.mode = B2B.hasRemote && store.getItem("b2bmkt.offline") !== "1" && store.getItem("b2bsim.offline") !== "1" ? "online" : "local";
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
      not_open: "Time is up.",
      not_defending: "No table is speaking right now.",
      not_voting: "Voting is not open right now.",
      bad_text: "Write one line first.",
      bad_tag: "Choose first.",
      no_pitch: "That answer was not found.",
      own_pitch: "That is your own table's pitch. Vote for another one.",
      bad_table: "There is no group with that number.",
      in_team: "You are already in a team.",
      bad_arg: "That action could not be completed.",
      network: "No connection. Trying again…"
    };
    var code = e && e.code ? e.code : String(e && e.message ? e.message : e);
    return map[code] || "Something went wrong (" + code + ").";
  };
})(typeof window !== "undefined" ? window : globalThis);
