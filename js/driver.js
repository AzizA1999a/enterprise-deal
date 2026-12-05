/* Runs on the host laptop only.
   driver: the automatic steps (split the class into teams, late joiners, and each round on the clock:
           write -> defend out loud -> vote -> result). The result waits for the host, so the room can discuss.
   bots:   simulated players for demo mode. They use the same calls as phones.
   speed:  a test speed (2x to 16x) for rehearsing alone. It only ever applies to a
           game that has simulated players in it; a real class runs at normal speed.
   groups: the number of teams the host has chosen for a game. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {});
  var E = B2B.engine;

  // Only one tab in this browser may run the automatic steps and the bots for a game,
  // so the host panel and the slides can both be open without stepping on each other.
  var leader = {
    held: {}, asked: {},
    has: function (code) {
      if (!leader.asked[code]) {
        leader.asked[code] = true;
        if (root.navigator && root.navigator.locks) {
          root.navigator.locks.request("b2bsim-driver-" + code, function () {
            leader.held[code] = true;
            return new Promise(function () {}); // keep it until this tab closes
          });
        } else {
          leader.held[code] = true;
        }
      }
      return !!leader.held[code];
    }
  };

  // Test speed. Chosen per game in this browser, and ignored unless the game has simulated players.
  var speed = {
    options: [1, 2, 4, 8, 16],
    key: function (code) { return "b2bsim.speed." + String(code || "").toUpperCase(); },
    chosen: function (code) {
      var n = 1;
      try { n = Number(B2B.store.getItem(speed.key(code))); } catch (e) { /* no storage */ }
      return speed.options.indexOf(n) >= 0 ? n : 1;
    },
    set: function (code, n) { try { B2B.store.setItem(speed.key(code), String(n)); } catch (e) { /* no storage */ } },
    of: function (code, players) {
      return (players || []).some(function (p) { return p.is_bot; }) ? speed.chosen(code) : 1;
    },
    ms: function (code, players, ms) { return Math.max(1, Math.round(ms / speed.of(code, players))); },
    // How often the host page should look at the game: faster at a test speed, so nothing is skipped.
    poll: function (code, players, ms) { return Math.max(250, Math.round(ms / speed.of(code, players))); }
  };

  // How the class will be split: the host's choice, kept with the game (see E.setupOf).
  var groups = {
    // The number the host sees and changes: tables when students pick, teams when the app splits at random.
    count: function (game, nPlayers) {
      var s = E.setupOf(game);
      return s.split === "pick" || nPlayers < 2 ? s.teams : E.clamp(s.teams, E.minTeams(nPlayers), E.maxTeams(nPlayers));
    },
    limits: function (game, nPlayers) {
      return E.setupOf(game).split === "pick" || nPlayers < 2 ? [1, 8] : [E.minTeams(nPlayers), E.maxTeams(nPlayers)];
    },
    change: function (ctx, game, nPlayers, delta) {
      var s = E.setupOf(game), lim = groups.limits(game, nPlayers);
      return ctx.api.host(ctx.code, ctx.pin, "setup", { split: s.split, teams: E.clamp(groups.count(game, nPlayers) + delta, lim[0], lim[1]) });
    },
    mode: function (ctx, game, split) { return ctx.api.host(ctx.code, ctx.pin, "setup", { split: split, teams: E.setupOf(game).teams }); },
    // "6 tables · 22 of 28 have picked"  or  "6 teams of 4 or 5"
    describe: function (game, nPlayers) {
      var s = E.setupOf(game), n = groups.count(game, nPlayers), plural = function (k, w) { return k + " " + w + (k === 1 ? "" : "s"); };
      if (s.split === "pick") {
        var picked = 0;
        for (var i = 1; i <= n; i++) picked += (game.tables || {})[i] || 0;
        return plural(n, "table") + " · " + picked + " of " + nPlayers + " have picked";
      }
      var sz = E.teamSizes(nPlayers, n), lo = sz[sz.length - 1], hi = sz[0];
      return plural(n, "team") + " of " + (lo === hi ? lo : lo + " or " + hi);
    }
  };

  // One round of host duties: read the game, run automatic steps, let bots act. Returns the state.
  function hostRound(ctx, botsOn) {
    return ctx.api.hostState(ctx.code, ctx.pin).then(function (hs) {
      if (!leader.has(ctx.code) || E.stale(hs.game)) return hs;
      return driver.tick(ctx, hs).then(function (changed) {
        if (changed || !botsOn) return hs;
        return bots.tick(ctx, hs).then(function () { return hs; });
      });
    });
  }

  // ctx = { code, pin, cards, cfg, api }
  var driver = {
    busy: false,
    writeMs: function (ctx, hs) { return speed.ms(ctx.code, hs.players, ctx.cfg.writeSeconds * 1000); },
    voteMs: function (ctx, hs) { return speed.ms(ctx.code, hs.players, ctx.cfg.voteSeconds * 1000); },
    slotMs: function (ctx, hs) { return speed.ms(ctx.code, hs.players, (ctx.cfg.defendSeconds || 0) * 1000); },
    // How many teams will speak this round: those with a pitch that is not hidden.
    speakers: function (hs) { return hs.pitches.filter(function (p) { return p.round === hs.game.round && !p.hidden; }).length; },

    // The host pressed Start: form the teams (by table, or at random), then begin the briefing.
    start: function (ctx, hs) {
      var setup = E.setupOf(hs.game), rnd = E.makeRng(), n = hs.players.length;
      var people = hs.players.map(function (p) { return { id: p.id, name: p.name, pick: p.pick }; });
      var formed = setup.split === "pick" ? E.groupByPick(people, setup.teams, rnd) : E.groupRandom(people, groups.count(hs.game, n), rnd);
      var rules = E.makeRules(formed.length, ctx.cards, ctx.cfg, rnd, setup.split);
      var patch = E.assignGroups(formed, ctx.cards, rules, rnd);
      // people who have to change seats get extra time to do it
      var seconds = ctx.cfg.briefingSeconds + (setup.split === "random" ? ctx.cfg.moveSeconds || 0 : 0);
      return ctx.api.hostApply(ctx.code, ctx.pin, patch).then(function () {
        return ctx.api.host(ctx.code, ctx.pin, "start", { briefing_ms: speed.ms(ctx.code, hs.players, seconds * 1000), rules: rules });
      });
    },
    // The next buyer appears and the teams write.
    openRound: function (ctx, hs) { return ctx.api.host(ctx.code, ctx.pin, "open", { ms: driver.writeMs(ctx, hs) }); },
    // Does this round have the "defend it out loud" step? cfg.defendRounds: "last" (default: only the final buyer), "all" or "none".
    defends: function (cfg, g) {
      var d = cfg.defendRounds || "all";
      return (cfg.defendSeconds || 0) > 0 && (d === "all" || (d === "last" && g.round >= (g.rounds || (g.rules && g.rules.rounds) || 0)));
    },
    // Writing is over: each team defends its pitch out loud, one after the other. (With no pitches, in a round
    // without that step, or with defendSeconds set to 0, the vote opens at once.)
    openDefend: function (ctx, hs) {
      var n = driver.speakers(hs), slot = driver.slotMs(ctx, hs);
      if (!n || !(slot > 0) || !driver.defends(ctx.cfg, hs.game)) return driver.openVote(ctx, hs);
      return ctx.api.host(ctx.code, ctx.pin, "defend", { ms: n * slot, slot_ms: slot });
    },
    // The team that is speaking has finished: the next one starts now.
    nextSpeaker: function (ctx) { return ctx.api.host(ctx.code, ctx.pin, "skip"); },
    // Everyone votes.
    openVote: function (ctx, hs) { return ctx.api.host(ctx.code, ctx.pin, "vote", { ms: driver.voteMs(ctx, hs) }); },
    // Voting is over: the result stays on the screen until the host opens the next round (after the last round, the game is over).
    closeRound: function (ctx) { return ctx.api.host(ctx.code, ctx.pin, "close", { reveal_ms: 0 }); },
    // The host takes a pitch off the screen and out of the vote, or puts it back.
    hide: function (ctx, pitchId, hidden) { return ctx.api.host(ctx.code, ctx.pin, "hide", { id: pitchId, hidden: !!hidden }); },

    // Call on every host refresh. Does at most one automatic step.
    tick: function (ctx, hs) {
      if (driver.busy) return Promise.resolve(false);
      var g = hs.game, step = null;
      var assigned = hs.players.filter(function (p) { return p.role; });
      var newcomers = hs.players.filter(function (p) { return !p.role; });
      var late = g.phase !== "lobby" && g.phase !== "locked" && newcomers.length && hs.teams.length ? E.assignLate(newcomers, assigned, hs.teams, ctx.cards, g.rules) : null;
      if (late && late.players.length) {
        step = function () { return ctx.api.hostApply(ctx.code, ctx.pin, late); };
      } else if (g.phase === "briefing" && hs.now >= g.briefing_ends_at) {
        step = function () { return driver.openRound(ctx, hs); };
      } else if (g.phase === "open" && hs.now >= g.ends_at) {
        step = function () { return driver.openDefend(ctx, hs); };
      } else if (g.phase === "defend" && hs.now >= g.ends_at) {
        step = function () { return driver.openVote(ctx, hs); };
      } else if (g.phase === "vote" && hs.now >= g.ends_at) {
        step = function () { return driver.closeRound(ctx, hs); };
      } else if (g.phase === "reveal" && g.ends_at && hs.now >= g.ends_at) {
        step = function () { return driver.openRound(ctx, hs); };
      }
      if (!step) return Promise.resolve(false);
      driver.busy = true;
      return step().then(function () { driver.busy = false; return true; }, function (e) { driver.busy = false; throw e; });
    }
  };

  // ===================================================================
  var NAMES = ["Ava", "Liam", "Noor", "Mateo", "Zoe", "Omar", "Maya", "Lucas", "Sara", "Ethan", "Lina", "Diego",
    "Chloe", "Yusuf", "Emma", "Kai", "Layla", "Noah", "Priya", "Leo", "Hana", "Marco", "Ines", "Tariq", "Grace",
    "Jonas", "Amira", "Felix", "Nadia", "Hugo", "Mei", "Sami", "Elena", "Ravi", "Clara", "Idris", "Julia", "Andre",
    "Salma", "Theo", "Rosa", "Bilal", "Nina", "Oscar", "Farah", "Ivan", "Dana", "Malik"];

  var bots = {
    plans: {},
    rnd: Math.random,

    add: function (ctx, count, existingNames) {
      var taken = {};
      (existingNames || []).forEach(function (n) { taken[n.toLowerCase()] = true; });
      var pool = E.shuffle(NAMES.filter(function (n) { return !taken[n.toLowerCase()]; }), bots.rnd);
      // Each simulated player joins, then sits at the emptiest table (or, after Start, joins the smallest team).
      return ctx.api.hostState(ctx.code, ctx.pin).then(function (hs) {
        var seats = {}, lobby = hs.game.phase === "lobby", byTable = lobby ? E.setupOf(hs.game).split === "pick" : hs.game.rules && hs.game.rules.split === "pick";
        if (lobby) for (var t = 1; t <= E.setupOf(hs.game).teams; t++) seats[t] = (hs.game.tables || {})[t] || 0;
        else hs.teams.forEach(function (x) { seats[x.no] = E.membersOf(hs.players, x.id).length; });
        var jobs = [];
        for (var i = 0; i < count; i++) {
          (function (name, token) {
            var table = Object.keys(seats).sort(function (a, b) { return seats[a] - seats[b] || a - b; })[0];
            if (byTable && table != null) seats[table]++;
            jobs.push(ctx.api.join(ctx.code, name, token, true).then(function (r) {
              return byTable && table != null ? ctx.api.pick(ctx.code, token, Number(table)).then(function () { return r; }) : r;
            }));
          })(pool[i] || "Player " + (i + 1), "bot-" + B2B.uid());
        }
        return Promise.all(jobs);
      });
    },

    // When in a step (as a share of its time) a simulated player acts. Drawn once per player and round.
    plan: function (p, round) {
      var key = p.id + ":" + round, pl = bots.plans[key];
      if (!pl) pl = bots.plans[key] = { writeAt: 0.15 + bots.rnd() * 0.6, voteAt: 0.1 + bots.rnd() * 0.7 };
      return pl;
    },
    // A simulated team's pitch for this buyer: one of the sample lines in data/cards.json.
    sample: function (ctx, round, used) {
      var list = ((ctx.cards.samples || [])[round - 1] || []).filter(function (s) { return !used[s.text]; });
      if (!list.length) list = (ctx.cards.samples || [])[round - 1] || [];
      return list.length ? E.pick(list, bots.rnd) : { tag: E.pick(E.TAGS, bots.rnd), text: "We would like to show you what we do." };
    },

    // Call on every host refresh. Bots act through the normal player calls.
    tick: function (ctx, hs) {
      var g = hs.game, jobs = [];
      if (g.phase === "lobby") { bots.plans = {}; return Promise.resolve(0); }
      if ((g.phase !== "open" && g.phase !== "vote") || !g.total_ms) return Promise.resolve(0);
      var frac = (g.total_ms - Math.max(0, g.ends_at - hs.now)) / g.total_ms;
      var now = hs.pitches.filter(function (p) { return p.round === g.round; }), used = {}, wrote = {}, voted = {};
      now.forEach(function (p) { used[p.text] = true; wrote[p.team_id] = true; });
      hs.votes.forEach(function (v) { if (v.round === g.round) voted[v.player_id] = true; });
      var call = function (job) { jobs.push(job.catch(function () {})); };
      hs.players.filter(function (p) { return p.is_bot && p.role && p.token && p.card; }).forEach(function (p) {
        var pl = bots.plan(p, g.round);
        if (g.phase === "open") {
          // the first simulated member whose moment has come writes the team's pitch; a team with a real player leaves it to them
          var realMate = hs.players.some(function (x) { return !x.is_bot && x.card && x.card.team === p.card.team; });
          if (wrote[p.card.team] || (realMate && frac < 0.85) || frac < pl.writeAt) return;
          wrote[p.card.team] = true;
          var s = bots.sample(ctx, g.round, used);
          used[s.text] = true;
          call(ctx.api.write(ctx.code, p.token, s.text, s.tag));
        } else if (!voted[p.id] && frac >= pl.voteAt) {
          var others = now.filter(function (x) { return !x.hidden && x.team_id !== p.card.team; });
          if (!others.length) return;
          voted[p.id] = true;
          call(ctx.api.vote(ctx.code, p.token, E.pick(others, bots.rnd).id));
        }
      });
      return Promise.all(jobs).then(function () { return jobs.length; });
    }
  };

  B2B.driver = driver;
  B2B.bots = bots;
  B2B.leader = leader;
  B2B.speed = speed;
  B2B.groups = groups;
  B2B.hostRound = hostRound;
})(typeof window !== "undefined" ? window : globalThis);
