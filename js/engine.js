/* Game rules: teams, jobs, what a marketing move is worth, and the score.
   Pure functions with no network or page access, so the same code runs on the
   host laptop, on phones and in the offline demo.

   The game in one paragraph: the class is split into teams, and each team is one start-up trying to
   get inside one large company (a "giant"). A giant is four doors with one person behind each. Each
   round a team spends a small budget on marketing moves; each move has a cost and a chance of opening
   the door the team is standing at. A giant signs only the first team that opens all four doors.
   Inside a team every member has a job and holds a different piece: the founder spends the budget,
   an analyst sees the chances, and a networker knows one person inside a giant and trades
   introductions with the other teams. */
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
  var DOORS = 4;
  var MESSAGES = ["cost", "risk", "speed"];
  var JOBS = ["founder", "networker", "analyst"];

  // ---------- card file checks ----------
  function validateCards(cards) {
    var problems = [];
    if (!cards || !Array.isArray(cards.sellers) || !Array.isArray(cards.giants)) return ["cards.json must contain sellers (the start-ups) and giants."];
    if (cards.sellers.length < 8) problems.push("cards.json needs at least 8 start-ups, one for each team.");
    if (!cards.giants.length) problems.push("cards.json has no giants.");
    cards.sellers.forEach(function (s) { if (!s.id || !s.name || !s.tagline) problems.push("A start-up card needs id, name and tagline: " + JSON.stringify(s.id || s.name || "?")); });
    cards.giants.forEach(function (g) {
      if (!g.id || !g.name) problems.push("A giant needs id and name: " + JSON.stringify(g.id || g.name || "?"));
      if (!Array.isArray(g.people) || g.people.length !== DOORS) problems.push("Giant " + (g.id || "?") + " needs " + DOORS + " people, in door order.");
    });
    if (!Array.isArray(cards.doors) || cards.doors.length !== DOORS) problems.push('cards.json needs "doors": ' + DOORS + " short labels.");
    MESSAGES.forEach(function (m) { if (!cards.messages || !cards.messages[m]) problems.push('cards.json "messages" needs "' + m + '".'); });
    JOBS.forEach(function (j) { if (!cards.jobs || !cards.jobs[j] || !cards.jobs[j].title) problems.push('cards.json "jobs" needs "' + j + '".'); });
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
  // The limits and a sensible first suggestion for the random split.
  function maxTeams(nPlayers) { return clamp(Math.floor(nPlayers / 2), 1, 8); }       // at least two people in a team
  function minTeams(nPlayers) { return nPlayers >= 4 ? 2 : 1; }
  function defaultTeams(nPlayers) { return clamp(Math.round(nPlayers / 5), minTeams(nPlayers), maxTeams(nPlayers)); }
  // Sizes of the teams, as even as possible: 28 players in 6 teams -> [5, 5, 5, 5, 4, 4].
  function teamSizes(nPlayers, nTeams) {
    var out = [], base = Math.floor(nPlayers / nTeams), extra = nPlayers % nTeams;
    for (var i = 0; i < nTeams; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }
  // The job of the k-th member of a team: one founder, then networkers and analysts in turn.
  function jobAt(k) { return k === 0 ? "founder" : k % 2 === 1 ? "networker" : "analyst"; }
  // What a member's phone can do. A small team has no one for some jobs, so its founder covers them.
  function capsFor(job, size) {
    return { spend: job === "founder", network: job === "networker" || (job === "founder" && size < 2), odds: job === "analyst" || (job === "founder" && size < 3) };
  }

  // ---------- the set-up of one game ----------
  // How many giants this many teams play for, so that every contract is contested.
  function giantsInPlay(nTeams, cards, cfg) {
    var n = clamp(Math.ceil(nTeams / (cfg.game.teamsPerGiant || 2)), 1, cards.giants.length);
    return cards.giants.slice(0, n).map(function (g) { return g.id; });
  }
  // Everything the referee (the database, or the offline store) needs: the settings, and for this game which
  // message each giant cares about. Drawn at random every game, so no file gives it away.
  function makeRules(nTeams, cards, cfg, rnd, split) {
    rnd = rnd || makeRng();
    var G = cfg.game, giants = {};
    giantsInPlay(nTeams, cards, cfg).forEach(function (id) { giants[id] = { priority: pick(MESSAGES, rnd) }; });
    return { mode: "teams", split: split === "random" ? "random" : "pick", teams: nTeams, rounds: G.rounds, budget: G.budget, slots: G.slots, vouches: G.vouches, awareBoost: G.awareBoost,
             fit: G.fit, misfit: G.misfit, fitDoors: G.fitDoors.slice(), moves: clone(G.moves), giants: giants };
  }
  // A game started by an older version of this site (a host page left open, or a cached copy) is not a
  // team game. Every page checks this and says so, instead of failing on data it cannot read.
  function stale(game) {
    if (!game || game.phase === "lobby") return false;
    var R = game.rules, gs = R && R.giants;                 // an object for the host, a list of ids for everyone else
    return !(R && R.mode === "teams" && gs && (Array.isArray(gs) ? gs.length : Object.keys(gs).length));
  }
  // Rounds whose results are in.
  function closedRounds(game) {
    if (!game) return 0;
    if (game.phase === "open") return Math.max(0, (game.round || 0) - 1);
    if (game.phase === "reveal" || game.phase === "locked") return game.round || 0;
    return 0;
  }
  // A team's campaign, and what a single member has used up.
  function newState() { return { giant: null, message: null, progress: 0, aware: false, researched: false, spent: {}, rank: null, signed_round: null }; }
  function newMemberState() { return { vouched: 0, self_used: false }; }

  // ---------- dealing teams and jobs ----------
  function contactQueue(ctx) {
    if (!ctx.queue.length) ctx.queue = shuffle(ctx.slots, ctx.rnd);
    var slot = ctx.queue.pop(), giant = ctx.byId[slot.giant], who = giant.people[slot.door];
    return { giant: giant.id, giantName: giant.name, door: slot.door, name: who.name, title: who.title };
  }
  function memberPatch(ctx, p, team, job, size) {
    var caps = capsFor(job, size), card = { team: team.id, teamNo: team.no, org: team.name, tagline: team.tagline, job: job, caps: caps };
    if (caps.network) {
      card.contact = contactQueue(ctx);                              // the person this member knows
      card.hint = ctx.rules.giants[card.contact.giant].priority;     // ...who told them what that giant cares about
    }
    return { id: p.id, role: "member", card: card, pub: { org: team.name, team: team.no, job: job } };
  }
  function makeCtx(cards, rules, rnd, taken) {
    var ctx = { cards: cards, rules: rules, rnd: rnd, byId: {}, slots: [], queue: [] };
    cards.giants.forEach(function (g) { ctx.byId[g.id] = g; });
    Object.keys(rules.giants).forEach(function (id) { for (var d = 0; d < DOORS; d++) ctx.slots.push({ giant: id, door: d }); });
    // late joiners first get the people that the fewest players know
    if (taken) ctx.queue = shuffle(ctx.slots, rnd).sort(function (a, b) { return (taken[b.giant + ":" + b.door] || 0) - (taken[a.giant + ":" + a.door] || 0); });
    return ctx;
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
  // Turn the groups into teams with jobs. Returns a patch: { teams, players }.
  function assignGroups(groups, cards, rules, rnd) {
    rnd = rnd || makeRng();
    var ctx = makeCtx(cards, rules, rnd, null), names = shuffle(cards.sellers, rnd), teams = [], out = [];
    groups.forEach(function (g, i) {
      var t = { id: uid(rnd), no: g.no, name: names[i % names.length].name, tagline: names[i % names.length].tagline };
      teams.push(t);
      var made = g.members.map(function (p, k) { return memberPatch(ctx, p, t, jobAt(k), g.members.length); });
      // A big team has several analysts: each sees the chances at different doors, so every one of them is needed.
      var analysts = g.members.filter(function (p, k) { return made[k].card.caps.odds; });
      if (analysts.length > 1) {
        var cover = [];
        for (var d = 0; d < DOORS; d++) cover.push(analysts[d % analysts.length]);
        made.forEach(function (m) {
          m.card.cover = cover.map(function (a) { return a.name; });                 // who to ask, door by door
          if (m.card.caps.odds) m.card.doors = cover.map(function (a, d) { return a.id === m.id ? d : -1; }).filter(function (d) { return d >= 0; });
        });
      }
      made.forEach(function (m) { out.push(m); });
    });
    return { teams: teams, players: out };
  }
  // The random split in one call. `players` = [{id, name}].
  function assign(players, nTeams, cards, rules, rnd) {
    rnd = rnd || makeRng();
    return assignGroups(groupRandom(players, nTeams, rnd), cards, rules, rnd);
  }
  // Late joiners. In a game split by table they go to the table they tapped (and wait until they have tapped one);
  // otherwise to the smallest team. They take the job that team has fewest of. `assigned` = players that hold a card.
  function assignLate(newcomers, assigned, teams, cards, rules, rnd) {
    rnd = rnd || makeRng();
    var taken = {}, mates = {}, byPick = rules.split === "pick";
    teams.forEach(function (t) { mates[t.id] = []; });
    assigned.forEach(function (p) {
      var c = p.card || {};
      if (mates[c.team]) mates[c.team].push(c.job);
      if (c.contact) taken[c.contact.giant + ":" + c.contact.door] = (taken[c.contact.giant + ":" + c.contact.door] || 0) + 1;
    });
    var ctx = makeCtx(cards, rules, rnd, taken), out = [];
    newcomers.forEach(function (p) {
      var t = byPick ? teams.filter(function (x) { return x.no === Number(p.pick); })[0]
                     : teams.slice().sort(function (a, b) { return mates[a.id].length - mates[b.id].length || a.no - b.no; })[0];
      if (!t) return;                                  // has not tapped a table yet
      var jobs = mates[t.id], count = function (j) { return jobs.filter(function (x) { return x === j; }).length; };
      var job = !count("founder") ? "founder" : count("networker") <= count("analyst") ? "networker" : "analyst";
      jobs.push(job);
      out.push(memberPatch(ctx, p, t, job, 3));       // a late joiner takes one job only; the founder keeps what it already covers
    });
    return { players: out };
  }
  // The host hands the budget to another member (a phone died, or someone left).
  function makeFounder(players, playerId) {
    var who = players.filter(function (p) { return p.id === playerId; })[0];
    if (!who || !who.card) return { players: [] };
    var out = [];
    players.forEach(function (p) {
      if (!p.card || p.card.team !== who.card.team) return;
      var c = clone(p.card);
      if (p.id === who.id) { c.job = "founder"; c.caps.spend = true; }
      else if (c.caps.spend) { c.caps.spend = false; c.job = c.contact ? "networker" : "analyst"; c.caps.odds = c.caps.odds || !c.contact; }
      else return;
      out.push({ id: p.id, card: c, pub: { org: c.org, team: c.teamNo, job: c.job } });
    });
    return { players: out };
  }
  // The host gives a member another job: to let someone try each job, or to move the budget when a phone dies.
  // A team always has exactly one founder. A new founder swaps jobs with the old one. A founder who takes another
  // job hands the budget to a team-mate (one who already has that job, if there is one). The founder also covers
  // any job that nobody else on the team has, so no job is ever left empty.
  // A networker who changes job keeps their contact aside (card.kept) and gets it back on becoming a networker again.
  var JOBS = ["founder", "analyst", "networker"];
  function setJob(players, playerId, job, cards, rules, rnd) {
    rnd = rnd || makeRng();
    var who = players.filter(function (p) { return p.id === playerId; })[0];
    if (!who || !who.card || JOBS.indexOf(job) < 0 || who.card.job === job) return { players: [] };
    var mates = players.filter(function (p) { return p.card && p.card.team === who.card.team; }), jobs = {}, old = who.card.job;
    mates.forEach(function (p) { jobs[p.id] = p.card.job; });
    if (job === "founder") {
      mates.forEach(function (p) { if (jobs[p.id] === "founder") jobs[p.id] = old; });
    } else if (old === "founder") {
      var others = mates.filter(function (p) { return p.id !== who.id; });
      var next = others.filter(function (p) { return jobs[p.id] === job; })[0] || others[0];
      if (!next) return { players: [], alone: true };        // a team of one: its founder already does every job
      jobs[next.id] = "founder";
    }
    jobs[who.id] = job;
    function has(j) { return mates.some(function (p) { return jobs[p.id] === j; }); }
    var taken = {};
    players.forEach(function (p) { var k = p.card && p.card.contact; if (k) taken[k.giant + ":" + k.door] = (taken[k.giant + ":" + k.door] || 0) + 1; });
    var ctx = makeCtx(cards, rules, rnd, taken);
    var made = mates.map(function (p) {
      var c = clone(p.card), j = jobs[p.id], f = j === "founder";
      c.job = j;
      c.caps = { spend: f, network: j === "networker" || (f && !has("networker")), odds: j === "analyst" || (f && !has("analyst")) };
      if (c.caps.network) {
        if (!c.contact) c.contact = c.kept || contactQueue(ctx);
        delete c.kept;
        c.hint = rules.giants[c.contact.giant].priority;
      } else {
        if (c.contact) c.kept = c.contact;
        delete c.contact; delete c.hint;
      }
      delete c.cover; delete c.doors;
      return { id: p.id, name: p.name, card: c };
    });
    var analysts = made.filter(function (m) { return m.card.caps.odds; });
    if (analysts.length > 1) {
      var cover = [];
      for (var d = 0; d < DOORS; d++) cover.push(analysts[d % analysts.length]);
      made.forEach(function (m) {
        m.card.cover = cover.map(function (a) { return a.name; });
        if (m.card.caps.odds) m.card.doors = cover.map(function (a, d) { return a.id === m.id ? d : -1; }).filter(function (d) { return d >= 0; });
      });
    }
    return { players: made.map(function (m) { return { id: m.id, card: m.card, pub: { org: m.card.org, team: m.card.teamNo, job: m.card.job } }; }) };
  }
  function membersOf(players, teamId) { return players.filter(function (p) { return p.card && p.card.team === teamId; }); }

  // ---------- what a move is worth ----------
  // The chance (%) that `move` opens door `door`, before the message is counted. null: this move opens no door.
  function baseOdds(rules, move, door, aware) {
    var m = rules.moves[move];
    if (!m || m.odds == null) return null;
    if (move === "intro") return m.odds;                                   // an introduction is worth the same to anyone
    return clamp((Array.isArray(m.odds) ? m.odds[door] : m.odds) + (aware ? rules.awareBoost : 0), 2, 95);
  }
  // What the team's message adds or takes away at this door.
  function fitShift(rules, move, door, message, priority) {
    if (move === "intro" || rules.fitDoors.indexOf(door) < 0 || !message || !priority) return 0;
    return message === priority ? rules.fit : -rules.misfit;
  }
  function odds(rules, move, door, state, priority) {
    var base = baseOdds(rules, move, door, state.aware);
    return base == null ? null : move === "intro" ? base : clamp(base + fitShift(rules, move, door, state.message, priority), 2, 95);
  }
  function spentIn(state, round) { return (state.spent && state.spent[round]) || 0; }
  function budgetLeft(rules, state, round) { return rules.budget - spentIn(state, round); }
  // Does this team know which message its target cares about? (It researched, or a member knows someone there.)
  function knowsPriority(state, members) {
    return !!(state.researched || (state.giant && (members || []).some(function (p) { return p.card && p.card.contact && p.card.contact.giant === state.giant; })));
  }

  // ---------- the score (per team) ----------
  // intros: [{from_team, to_team}] ; teams: every team row (with state).
  function score(team, teams, intros, cfg, slots) {
    var P = cfg.points, st = team.state || newState(), parts = [];
    if (st.progress) parts.push({ label: st.progress + (st.progress === 1 ? " door opened" : " doors opened"), value: st.progress * P.door });
    if (st.rank != null) parts.push(st.rank <= slots ? { label: "Won the contract", value: P.win } : { label: "Got every yes, but too late", value: P.late });
    var byId = {};
    teams.forEach(function (t) { byId[t.id] = t; });
    var helped = {};
    (intros || []).forEach(function (i) {
      var to = byId[i.to_team];
      if (i.from_team === team.id && to && to.state && to.state.rank != null) helped[i.to_team] = true;
    });
    var n = Object.keys(helped).length;
    if (n) parts.push({ label: n + (n === 1 ? " team you introduced got every yes" : " teams you introduced got every yes"), value: n * P.vouch });
    return { total: parts.reduce(function (s, x) { return s + x.value; }, 0), parts: parts };
  }

  B2B.engine = {
    DOORS: DOORS, MESSAGES: MESSAGES, JOBS: JOBS,
    makeRng: makeRng, shuffle: shuffle, pick: pick, clone: clone, clamp: clamp,
    validateCards: validateCards, setupOf: setupOf, groupRandom: groupRandom, groupByPick: groupByPick, assignGroups: assignGroups, maxTeams: maxTeams, minTeams: minTeams, defaultTeams: defaultTeams, teamSizes: teamSizes, capsFor: capsFor,
    giantsInPlay: giantsInPlay, makeRules: makeRules, closedRounds: closedRounds, stale: stale, newState: newState, newMemberState: newMemberState,
    assign: assign, assignLate: assignLate, makeFounder: makeFounder, setJob: setJob, JOBS: JOBS, membersOf: membersOf,
    baseOdds: baseOdds, fitShift: fitShift, odds: odds, spentIn: spentIn, budgetLeft: budgetLeft, knowsPriority: knowsPriority, score: score
  };
})(typeof window !== "undefined" ? window : globalThis);
