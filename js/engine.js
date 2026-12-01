/* Game rules for "The Pitch". Pure functions with no network or page access, so the same code runs on the
   host laptop, on phones and in the offline demo.

   The game in one paragraph: the class is split into teams (tables), and each team is one start-up.
   There are a few rounds. In each round a buyer at a big company appears with one worry. Every team writes
   one sentence to win that buyer over, and labels it with the kind of answer it is (trust, proof, a small
   first step, a partner, or price). Then every pitch goes on the screen without a team name, and every
   player votes, as the buyer, for the best pitch that is not their own team's. A vote is a point.
   The team with the most votes at the end wins. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {});

  // ---------- small helpers ----------
  function makeRng(seed) {
    var a = seed == null ? (Math.random() * 4294967296) >>> 0 : seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function uid(rnd) {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (rnd() * 16) | 0;
      return (c === "x" ? r : (r & 3) | 8).toString(16);
    });
  }
  // The labels a team can put on its pitch. The order is the order of the buttons.
  var TAGS = ["trust", "proof", "step", "partner", "price"];

  // ---------- card file checks ----------
  function validateCards(cards, cfg) {
    var problems = [], rounds = (cfg && cfg.game && cfg.game.rounds) || 3;
    if (!cards || !Array.isArray(cards.sellers) || !Array.isArray(cards.buyers)) return ["cards.json must contain sellers (the start-ups) and buyers."];
    if (cards.sellers.length < 8) problems.push("cards.json needs at least 8 start-ups, one for each team.");
    cards.sellers.forEach(function (s) { if (!s.name || !s.tagline) problems.push("A start-up card needs a name and a tagline: " + JSON.stringify(s.name || "?")); });
    if (cards.buyers.length < rounds) problems.push("cards.json needs " + rounds + " buyers, one for each round.");
    cards.buyers.forEach(function (b, i) { if (!b.who || !b.worry) problems.push("Buyer " + (i + 1) + ' needs "who" and "worry".'); });
    TAGS.forEach(function (t) { if (!cards.tags || !cards.tags[t] || !cards.tags[t].title) problems.push('cards.json "tags" needs "' + t + '" with a title.'); });
    return problems;
  }

  // ---------- how the class is split ----------
  // Two ways, chosen by the host before Start (kept with the game, so every phone knows):
  //   "pick"    students tap the number of the table they are sitting at; each table becomes a team. Nobody moves.
  //   "random"  the app spreads everyone evenly over the chosen number of teams, and people move to sit together.
  function setupOf(game) {
    var s = (game && game.setup) || {};
    return { split: s.split === "random" ? "random" : "pick", teams: clamp(Math.round(Number(s.teams)) || 6, 1, 8) };
  }
  function maxTeams(nPlayers) { return clamp(Math.floor(nPlayers / 2), 1, 8); }       // at least two people in a team
  function minTeams(nPlayers) { return nPlayers >= 4 ? 2 : 1; }
  function defaultTeams(nPlayers) { return clamp(Math.round(nPlayers / 5), minTeams(nPlayers), maxTeams(nPlayers)); }
  // Sizes of the teams, as even as possible: 28 players in 6 teams -> [5, 5, 5, 5, 4, 4].
  function teamSizes(nPlayers, nTeams) {
    var out = [], base = Math.floor(nPlayers / nTeams), extra = nPlayers % nTeams;
    for (var i = 0; i < nTeams; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }

  // ---------- the set-up of one game ----------
  // Everything the referee (the database, or the offline store) needs. Nothing in it is secret.
  function makeRules(nTeams, cards, cfg, rnd, split) {
    var G = cfg.game;
    return { mode: "pitch", split: split === "random" ? "random" : "pick", teams: nTeams, rounds: G.rounds, limit: G.limit, tags: TAGS.slice() };
  }
  // A game started by an older version of this site (a host page left open, or a cached copy) is not a
  // pitch game. Every page checks this and says so, instead of failing on data it cannot read.
  function stale(game) {
    if (!game || game.phase === "lobby") return false;
    var R = game.rules;
    return !(R && R.mode === "pitch" && R.rounds > 0);
  }
  // Rounds whose votes are counted.
  function closedRounds(game) {
    if (!game) return 0;
    if (game.phase === "open" || game.phase === "vote") return Math.max(0, (game.round || 0) - 1);
    if (game.phase === "reveal" || game.phase === "locked") return game.round || 0;
    return 0;
  }
  function newState() { return {}; }
  function newMemberState() { return {}; }

  // ---------- dealing teams ----------
  function memberPatch(p, team) {
    return { id: p.id, role: "member", card: { team: team.id, teamNo: team.no, org: team.name, tagline: team.tagline }, pub: { org: team.name, team: team.no } };
  }
  // Who goes with whom. Both return [{ no, members: [player...] }], with no empty team.
  // Random: everyone spread evenly over nTeams teams.
  function groupRandom(players, nTeams, rnd) {
    var order = shuffle(players, rnd), at = 0;
    return teamSizes(order.length, nTeams).map(function (size, i) { return { no: i + 1, members: order.slice(at, (at += size)) }; })
      .filter(function (g) { return g.members.length; });
  }
  // By table: each player goes to the table number they tapped (p.pick). A table nobody tapped is left out,
  // so team numbers stay the table numbers. Anyone who did not tap goes to the smallest table.
  function groupByPick(players, nTables, rnd) {
    var tables = [], rest = [];
    for (var i = 1; i <= nTables; i++) tables.push({ no: i, members: [] });
    shuffle(players, rnd).forEach(function (p) {
      var n = Number(p.pick);
      if (p.pick != null && n >= 1 && n <= nTables && n === Math.floor(n)) tables[n - 1].members.push(p); else rest.push(p);
    });
    var any = tables.some(function (t) { return t.members.length; });
    rest.forEach(function (p) {
      var pool = any ? tables.filter(function (t) { return t.members.length; }) : tables;
      pool.slice().sort(function (a, b) { return a.members.length - b.members.length || a.no - b.no; })[0].members.push(p);
    });
    return tables.filter(function (t) { return t.members.length; });
  }
  // Turn the groups into teams. Returns a patch: { teams, players }.
  function assignGroups(groups, cards, rules, rnd) {
    rnd = rnd || makeRng();
    var names = shuffle(cards.sellers, rnd), teams = [], out = [];
    groups.forEach(function (g, i) {
      var t = { id: uid(rnd), no: g.no, name: names[i % names.length].name, tagline: names[i % names.length].tagline };
      teams.push(t);
      g.members.forEach(function (p) { out.push(memberPatch(p, t)); });
    });
    return { teams: teams, players: out };
  }
  function assign(players, nTeams, cards, rules, rnd) {
    rnd = rnd || makeRng();
    return assignGroups(groupRandom(players, nTeams, rnd), cards, rules, rnd);
  }
  // Late joiners. In a game split by table they go to the table they tapped (and wait until they have tapped one);
  // otherwise to the smallest team. `assigned` = players that hold a card.
  function assignLate(newcomers, assigned, teams, cards, rules) {
    var size = {}, byPick = rules.split === "pick", out = [];
    teams.forEach(function (t) { size[t.id] = 0; });
    assigned.forEach(function (p) { if (p.card && size[p.card.team] != null) size[p.card.team]++; });
    newcomers.forEach(function (p) {
      var t = byPick ? teams.filter(function (x) { return x.no === Number(p.pick); })[0]
                     : teams.slice().sort(function (a, b) { return size[a.id] - size[b.id] || a.no - b.no; })[0];
      if (!t) return;                                  // has not tapped a table yet
      size[t.id]++;
      out.push(memberPatch(p, t));
    });
    return { players: out };
  }
  function membersOf(players, teamId) { return players.filter(function (p) { return p.card && p.card.team === teamId; }); }

  // ---------- counting ----------
  // The pitches of one round with their votes, best first. A pitch the host has hidden is left out.
  // pitches: [{id, round, team_id, text, tag, hidden}]   votes: [{round, player_id, pitch_id}]
  function tally(pitches, votes, round) {
    var n = {};
    votes.forEach(function (v) { if (v.round === round) n[v.pitch_id] = (n[v.pitch_id] || 0) + 1; });
    var rows = pitches.filter(function (p) { return p.round === round && !p.hidden; }).map(function (p) {
      return { id: p.id, round: p.round, team_id: p.team_id, text: p.text, tag: p.tag, votes: n[p.id] || 0, win: false };
    });
    var top = rows.reduce(function (a, r) { return Math.max(a, r.votes); }, 0);
    rows.forEach(function (r) { r.win = top > 0 && r.votes === top; });
    return rows.sort(function (a, b) { return b.votes - a.votes || (a.id < b.id ? -1 : 1); });
  }
  // The table of teams after `rounds` counted rounds: votes (the score), and rounds won.
  // Teams level on votes are ordered by rounds won, then by team number; `place` is shared when both are level.
  function standings(teams, pitches, votes, rounds) {
    var by = {};
    teams.forEach(function (t) { by[t.id] = { id: t.id, no: t.no, name: t.name, votes: 0, wins: 0, byRound: [] }; });
    for (var r = 1; r <= rounds; r++) {
      tally(pitches, votes, r).forEach(function (row) {
        var t = by[row.team_id];
        if (!t) return;
        t.votes += row.votes; t.byRound[r - 1] = row.votes;
        if (row.win) t.wins++;
      });
    }
    var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.votes - a.votes || b.wins - a.wins || a.no - b.no; });
    list.forEach(function (t, i) {
      var prev = list[i - 1];
      t.place = prev && prev.votes === t.votes && prev.wins === t.wins ? prev.place : i + 1;
    });
    return list;
  }
  // A pitch as the referee stores it: one line, trimmed. Returns "" when nothing is left.
  function cleanPitch(text, limit) { return String(text == null ? "" : text).replace(/\s+/g, " ").trim().slice(0, limit || 140); }

  B2B.engine = {
    TAGS: TAGS,
    makeRng: makeRng, shuffle: shuffle, pick: pick, clone: clone, clamp: clamp, uid: uid,
    validateCards: validateCards, setupOf: setupOf, groupRandom: groupRandom, groupByPick: groupByPick, assignGroups: assignGroups, maxTeams: maxTeams, minTeams: minTeams,
    defaultTeams: defaultTeams, teamSizes: teamSizes, makeRules: makeRules, stale: stale, closedRounds: closedRounds, newState: newState, newMemberState: newMemberState,
    assign: assign, assignLate: assignLate, membersOf: membersOf, tally: tally, standings: standings, cleanPitch: cleanPitch
  };
})(typeof window !== "undefined" ? window : globalThis);
