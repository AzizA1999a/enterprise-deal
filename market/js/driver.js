/* A copy of ../js/driver.js with this game's storage names. What is different in this game is in js/market.js. */
/* Runs on the host laptop only.
   driver: the automatic steps (split the class into teams, late joiners, and collecting the answers when
           the writing time of a case is up). Everything after that waits for the host: the room's split,
           what the company really did, and the next case, which may come much later in the talk.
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
    held: {}, asked: {}, free: {},
    hidden: function () { return !!(root.document && root.document.visibilityState === "hidden"); },
    // A hidden tab gives the job up at once (browsers slow a hidden tab's timers), so a visible one can take it:
    // the slide with this game on it, or the host page in front.
    drop: function (code) { if (leader.free[code]) leader.free[code](); leader.held[code] = false; leader.asked[code] = false; leader.free[code] = null; },
    has: function (code) {
      if (leader.hidden()) { if (leader.asked[code]) leader.drop(code); return false; }
      if (!leader.asked[code]) {
        leader.asked[code] = true;
        if (root.navigator && root.navigator.locks) {
          root.navigator.locks.request("b2bmkt-driver-" + code, function () {
            if (!leader.asked[code] || leader.hidden()) return;   // given up while waiting
            leader.held[code] = true;
            return new Promise(function (done) { leader.free[code] = done; }); // kept until this tab is hidden or closed
          });
        } else {
          leader.held[code] = true;
        }
      }
      return !!leader.held[code];
    }
  };
  if (root.document && root.document.addEventListener) root.document.addEventListener("visibilitychange", function () {
    if (leader.hidden()) Object.keys(leader.asked).forEach(function (code) { if (leader.asked[code]) leader.drop(code); });
  });

  // Test speed. Chosen per game in this browser, and ignored unless the game has simulated players.
  var speed = {
    options: [1, 2, 4, 8, 16],
    key: function (code) { return "b2bmkt.speed." + String(code || "").toUpperCase(); },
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
    // The next case appears and the tables choose and write.
    openRound: function (ctx, hs) { return ctx.api.host(ctx.code, ctx.pin, "open", { ms: driver.writeMs(ctx, hs) }); },
    // Writing is over: the room's split goes on the screen and stays there. The referee only knows the path
    // open -> vote -> reveal, so the vote step is passed through at once; nobody votes. "HOLD" is the clock that
    // marks the split step (see caseStep in js/engine.js); it never runs out during a class.
    HOLD_MS: 12 * 3600 * 1000,
    closeRound: function (ctx) { return ctx.api.host(ctx.code, ctx.pin, "close", { reveal_ms: driver.HOLD_MS }); },
    collect: function (ctx) {
      return ctx.api.host(ctx.code, ctx.pin, "vote", { ms: 1000 }).then(function () { return driver.closeRound(ctx); });
    },
    // The room has talked: show what the company really did.
    showTruth: function (ctx, game) {
      return game.phase === "locked" ? ctx.api.host(ctx.code, ctx.pin, "view", { view: "quick" }) : ctx.api.host(ctx.code, ctx.pin, "hold");
    },
    // The host takes an answer off the screen, or puts it back.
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
        step = function () { return driver.collect(ctx); };
      } else if (g.phase === "vote") {
        step = function () { return driver.closeRound(ctx); };      // a collect that was cut off half-way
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

    // When in the writing time (as a share of it) a simulated player acts. Drawn once per player and round.
    plan: function (p, round) {
      var key = p.id + ":" + round, pl = bots.plans[key];
      if (!pl) pl = bots.plans[key] = { writeAt: 0.15 + bots.rnd() * 0.6 };
      return pl;
    },
    // A simulated table's answer to this case: one of the sample lines in data/cards.json.
    sample: function (ctx, round, used) {
      var c = E.caseOf(ctx.cards, round) || {}, all = c.samples || [], n = (c.options || []).length || 1;
      var list = all.filter(function (s) { return !used[s.text]; });
      if (!list.length) list = all;
      var s = list.length ? E.pick(list, bots.rnd) : { pick: 1 + Math.floor(bots.rnd() * n), text: "It seemed the safest move for us." };
      return { tag: E.SLOTS[E.clamp((s.pick || 1) - 1, 0, n - 1)], text: s.text };
    },

    // Call on every host refresh. Bots act through the normal player calls.
    tick: function (ctx, hs) {
      var g = hs.game, jobs = [];
      if (g.phase === "lobby") { bots.plans = {}; return Promise.resolve(0); }
      if (g.phase !== "open" || !g.total_ms) return Promise.resolve(0);
      var frac = (g.total_ms - Math.max(0, g.ends_at - hs.now)) / g.total_ms;
      var now = hs.pitches.filter(function (p) { return p.round === g.round; }), used = {}, wrote = {};
      now.forEach(function (p) { used[p.text] = true; wrote[p.team_id] = true; });
      hs.players.filter(function (p) { return p.is_bot && p.role && p.token && p.card; }).forEach(function (p) {
        var pl = bots.plan(p, g.round);
        // the first simulated member whose moment has come answers for the table; a table with a real player leaves it to them
        var realMate = hs.players.some(function (x) { return !x.is_bot && x.card && x.card.team === p.card.team; });
        if (wrote[p.card.team] || (realMate && frac < 0.85) || frac < pl.writeAt) return;
        wrote[p.card.team] = true;
        var s = bots.sample(ctx, g.round, used);
        used[s.text] = true;
        jobs.push(ctx.api.write(ctx.code, p.token, s.text, s.tag).catch(function () {}));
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
