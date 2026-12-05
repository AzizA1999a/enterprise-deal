/* The host control panel. This page also runs the automatic steps and the demo bots,
   so keep it (or the slides) open and in front on the laptop for the whole game. */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store, E = B2B.engine;
  var esc = ui.esc;
  var root = document.getElementById("app");

  var H = { sess: null, hs: null, cards: null, problems: [], msg: "", key: "", shell: false, busy: false };
  try { H.sess = JSON.parse(store.getItem("b2bsim.host") || "null"); } catch (e) { H.sess = null; }
  var refresh = function () {};

  function ctx() { return { code: H.sess.code, pin: H.sess.pin, cards: H.cards, cfg: cfg, api: api }; }
  function saveSess(s) {
    H.sess = s; H.hs = null; H.shell = false; H.key = "";
    if (s) store.setItem("b2bsim.host", JSON.stringify(s)); else store.removeItem("b2bsim.host");
  }
  function joinUrl() {
    var u = new URL(".", window.location.href);
    return u.origin + u.pathname + "?g=" + H.sess.code;
  }
  function modeName() { return B2B.mode === "online" ? "Live (Supabase)" : "Offline on this laptop"; }
  function buyer(round) { return (H.cards.buyers || [])[round - 1] || { who: "Buyer " + round, worry: "" }; }
  function tagName(k) { return ((H.cards.tags || {})[k] || {}).title || k; }

  // ---------- setup ----------
  function setupView() {
    var pin = String(Math.floor(1000 + Math.random() * 9000));
    return '<div class="card stack" style="max-width:560px;margin:40px auto"><div class="label">Host panel</div><h1>' + esc(cfg.title) + "</h1>" +
      (H.msg ? '<div class="card warn">' + esc(H.msg) + "</div>" : "") +
      "<p>Mode: <b>" + modeName() + "</b></p>" +
      (B2B.hasRemote ? '<div class="inline"><button class="btn small' + (B2B.mode === "online" ? " on" : "") + '" data-act="mode" data-id="online">Live</button><button class="btn small' + (B2B.mode === "local" ? " on" : "") + '" data-act="mode" data-id="local">Offline on this laptop</button></div>'
                     : '<p class="muted">No Supabase connection is configured in js/config.js, so only offline mode is available.</p>') +
      (B2B.mode === "local" ? '<p class="muted">Offline mode keeps the whole game in this browser. Phones cannot join; use simulated players.</p>' : "") +
      '<h2 style="margin-top:10px">New game</h2><div class="inline"><label>Host PIN <input class="field" id="pin" style="width:110px" value="' + pin + '" inputmode="numeric"></label><button class="btn primary" data-act="create">Create game</button></div>' +
      '<h2 style="margin-top:10px">Return to a game</h2><div class="inline"><input class="field" id="rcode" style="width:110px" placeholder="Code" maxlength="4"><input class="field" id="rpin" style="width:110px" placeholder="PIN" inputmode="numeric"><button class="btn" data-act="rejoin">Open</button></div>' +
      (H.problems.length ? '<div class="card warn"><b>Problems in data/cards.json</b><ul>' + H.problems.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>" : "") +
      "</div>";
  }

  // ---------- panel ----------
  function shellView() {
    var url = joinUrl();
    return '<div class="row"><div><div class="label">Host panel · ' + modeName() + "</div><h1>Game <code>" + esc(H.sess.code) + '</code> <span class="muted" style="font-size:0.6em;font-weight:500">PIN ' + esc(H.sess.pin) + "</span></h1></div>" +
      '<div class="inline"><a class="btn small primary" href="deck.html?g=' + esc(H.sess.code) + '" target="_blank" rel="noopener">Open the presentation</a><a class="btn small" href="screen.html?g=' + esc(H.sess.code) + '" target="_blank" rel="noopener">Projector only</a><button class="btn small" data-act="leave">Leave this game</button></div></div>' +
      (B2B.mode === "online" ? '<p class="muted" style="margin-top:6px">Phones join at <a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(url) + "</a></p>" : "") +
      (H.problems.length ? '<div class="card warn" style="margin-top:12px"><b>Problems in data/cards.json</b><ul>' + H.problems.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>" : "") +
      '<div class="grid"><div class="card stack" id="status"></div><div><div class="card stack"><h2>Demo mode</h2>' +
      '<div class="inline"><input class="field" id="botn" type="number" min="1" max="60" value="24" style="width:90px"><button class="btn" data-act="addbots">Add simulated players</button></div>' +
      '<label class="inline"><input type="checkbox" id="autobots" checked> Simulated players act on their own</label>' +
      '<label class="inline">Test speed <select class="field" id="speed" style="width:auto">' + B2B.speed.options.map(function (n) { return '<option value="' + n + '"' + (n === B2B.speed.chosen(H.sess.code) ? " selected" : "") + ">" + (n === 1 ? "1× (as in class)" : n + "×") + "</option>"; }).join("") + '</select></label>' +
      '<p class="muted" id="speednote"></p>' +
      '<p class="muted">A simulated table writes one of the sample pitches in data/cards.json, and simulated players vote at random for another table. A table with a real player in it waits for that player to write. Results that include them are labeled "Simulated run" on the projector.</p></div>' +
      '<div class="card stack"><h2>Data</h2><div class="inline"><button class="btn" data-act="export">Download CSV files</button><button class="btn danger" data-act="reset">Reset game</button></div>' +
      '<p class="muted">Four files: every pitch, every vote, every player, and the event log. Reset removes all players and results but keeps the game code.</p></div></div></div>' +
      '<div class="card" id="roster" style="margin-top:14px"></div>';
  }

  function staleView() {
    return '<div class="card warn"><b>This game was started by an older version of this site.</b><p style="margin-top:6px">That happens when a host page or the slides were left open, or cached, from before an update. ' +
      "Close any other open copy of the host panel or the slides, then press Reset game here and start again.</p></div>" +
      '<div class="controls"><button class="btn danger" data-act="reset">Reset game</button></div>' + (H.msg ? '<div class="card warn">' + esc(H.msg) + "</div>" : "");
  }
  function statusView(hs) {
    var g = hs.game, Pl = hs.players, R = g.rules, T = hs.teams || [];
    var now = hs.pitches.filter(function (p) { return p.round === g.round; }), cast = hs.votes.filter(function (v) { return v.round === g.round; }).length;
    var names = { lobby: "Lobby", briefing: "Briefing", open: "Round " + g.round + " of " + g.rounds + " · writing", defend: "Round " + g.round + " of " + g.rounds + " · defending out loud", vote: "Round " + g.round + " of " + g.rounds + " · voting", reveal: "Result · round " + g.round, locked: "Game over" };
    function btn(act, label, cls, id, disabled) {
      return '<button class="btn ' + (cls || "") + '" data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : "") + (disabled ? " disabled" : "") + ">" + label + "</button>";
    }
    var controls = "", split = "";
    if (g.phase === "lobby") {
      var setup = E.setupOf(g), byTable = setup.split === "pick", n = B2B.groups.count(g, Pl.length), lim = B2B.groups.limits(g, Pl.length);
      controls = btn("start", byTable ? "Start: tables become teams" : "Start: split into teams", "primary", "", Pl.length < 2);
      split = '<div class="card note stack"><div class="label">How teams are formed</div><div class="inline">' +
        btn("split", "Students pick their table", "small" + (byTable ? " on" : ""), "pick") + btn("split", "App splits at random", "small" + (byTable ? "" : " on"), "random") + "</div>" +
        '<div class="row"><div><div class="label">' + (byTable ? "Number of tables" : "Number of teams") + '</div><div class="inline">' +
        btn("teams", "−", "small", "-1", n <= lim[0]) + '<span class="phase num" style="min-width:1.4em;text-align:center">' + n + "</span>" + btn("teams", "+", "small", "1", n >= lim[1]) +
        '</div></div><div style="text-align:right"><b>' + esc(B2B.groups.describe(g, Pl.length)) + '</b><br><span class="muted">' +
        (byTable ? "Number the tables out loud. Nobody has to move." : "Split evenly at random when you press Start. People move to sit together.") + "</span></div></div></div>";
    }
    else if (g.phase === "briefing") controls = btn("extend", "+" + cfg.extendSeconds + " s") + btn("open", "Show the first buyer now", "primary");
    else if (g.phase === "open") controls = btn("extend", "+" + cfg.extendSeconds + " s") + btn("defend", B2B.driver.defends(cfg, g) ? "Writing is over: defend now" : "Writing is over: open the vote", "primary");
    else if (g.phase === "defend") controls = btn("skip", "Next table now", "primary") + btn("vote", "Open the vote now");
    else if (g.phase === "vote") controls = btn("extend", "+" + cfg.extendSeconds + " s") + btn("close", "Close the vote now", "primary");
    else if (g.phase === "reveal") controls = btn("open", "Next buyer", "primary");
    else {
      controls = [["closed", "The final result"], ["quick", "The room in one look"], ["full1", "Dashboard 1: which pitch won"], ["full2", "Dashboard 2: buyer by buyer"]]
        .map(function (v) { return btn("view", v[1], g.view === v[0] ? "on" : "", v[0]); }).join("");
    }
    var hint = g.phase === "lobby" ? (E.setupOf(g).split === "pick" ? "Set the number of tables before people join. Each student taps their table number; anyone who has not is put at the smallest table when you press Start." : "Choose the number of teams, then press Start when everyone has joined. Late joiners are added to the smallest team.") + (Pl.length < 2 ? " At least 2 players are needed." : "") :
      g.phase === "briefing" ? "The projector shows who is at which table and the three rules. The first buyer appears by itself at zero." :
      g.phase === "open" ? "Tables are writing. At zero " + (B2B.driver.defends(cfg, g) ? "the tables start defending their pitches out loud" : "the vote opens") + "; add time if they need it. Read the pitches below as they come in: you can hide one before it reaches the screen." :
      g.phase === "defend" ? "Each table in turn has " + cfg.defendSeconds + " seconds to read its pitch out loud and say why it wins. The projector shows whose turn it is. Next table now moves on early; the vote opens by itself after the last table." :
      g.phase === "vote" ? "Every pitch is on the projector. The vote closes by itself at zero." :
      g.phase === "reveal" ? "The projector shows who got this buyer's yes, and a question for the room. Discuss it for as long as you like, then press Next buyer." :
      "These buttons set the stand-alone projector screen. The slides show results on their own.";
    return '<div class="row"><div><div class="label">Phase</div><div class="phase">' + names[g.phase] + '</div></div><div style="text-align:right"><div class="label">Clock</div><div class="phase num" data-clock></div></div></div>' +
      '<div class="chips"><span class="chip plain num">' + Pl.length + " players</span>" +
      (R ? '<span class="chip plain num">' + T.length + " teams</span>" : "") +
      (g.phase === "open" || g.phase === "defend" || g.phase === "vote" || g.phase === "reveal" ? '<span class="chip plain num">This round: ' + now.length + " of " + T.length + " tables have a pitch</span>" : "") +
      (g.phase === "vote" || g.phase === "reveal" ? '<span class="chip plain num">' + cast + " of " + Pl.filter(function (p) { return p.role; }).length + " have voted</span>" : "") +
      (B2B.speed.of(H.sess.code, Pl) > 1 ? '<span class="chip sim">Test speed ' + B2B.speed.of(H.sess.code, Pl) + "×</span>" : "") + "</div>" +
      (R && g.round ? "<p><b>" + esc(buyer(g.round).who) + ":</b> “" + esc(buyer(g.round).worry) + "”</p>" : "") +
      '<p class="muted">' + hint + "</p>" + split + '<div class="controls">' + controls + "</div>" +
      (H.msg ? '<div class="card warn">' + esc(H.msg) + "</div>" : "");
  }

  function rosterView(hs) {
    if (!hs.players.length) return "<h2>Players</h2><p class=\"muted\">Nobody has joined yet.</p>";
    var g = hs.game, R = g.rules, T = (hs.teams || []).slice().sort(function (a, b) { return a.no - b.no; });
    function who(p) { return esc(p.name) + (p.is_bot ? ' <span class="chip grey">sim</span>' : ""); }
    if (!R || !T.length) {
      if (E.setupOf(g).split === "pick") {
        var out = "<h2>Players, by table</h2>", nt = E.setupOf(g).teams;
        for (var t = 1; t <= nt; t++) {
          var at = hs.players.filter(function (p) { return p.pick === t; });
          out += '<p><span class="deskpill num">' + t + "</span> " + (at.length ? at.map(who).join(" · ") : '<span class="muted">nobody yet</span>') + "</p>";
        }
        var none = hs.players.filter(function (p) { return !(p.pick >= 1 && p.pick <= nt); });
        return out + (none.length ? '<p class="muted">Have not picked a table: ' + none.map(who).join(" · ") + "</p>" : "");
      }
      return "<h2>Players</h2><p>" + hs.players.map(who).join(" · ") + "</p>";
    }
    var counted = E.closedRounds(g), table = E.standings(T, hs.pitches, hs.votes, counted), place = {}, votesFor = {};
    table.forEach(function (s) { place[s.id] = s; });
    hs.votes.forEach(function (v) { votesFor[v.pitch_id] = (votesFor[v.pitch_id] || 0) + 1; });
    var html = "<h2>Tables</h2>" + '<p class="muted">Keep this panel off the projector: it shows who wrote what. To take a pitch off the screen and out of the vote, press Hide; Show puts it back.</p>';
    T.forEach(function (t) {
      var mates = hs.players.filter(function (p) { return p.card && p.card.team === t.id; }), s = place[t.id] || { votes: 0 };
      html += '<div class="teamrow"><div class="row"><div><span class="deskpill num">' + t.no + "</span> <b>" + esc(t.name) + '</b> <span class="muted">' + mates.map(who).join(" · ") + "</span></div>" +
        '<div><b class="num">' + (counted ? (s.wins || 0) + " yes · " + s.votes + (s.votes === 1 ? " vote" : " votes") : "") + "</b></div></div><table>";
      for (var r = 1; r <= g.round; r++) {
        var p = hs.pitches.filter(function (x) { return x.round === r && x.team_id === t.id; })[0], shown = r < g.round || g.phase === "reveal" || g.phase === "locked";
        html += '<tr><td style="width:11%" class="muted">Round ' + r + "</td><td>" + (p ? (p.hidden ? '<span class="chip bad">hidden</span> ' : "") + "“" + esc(p.text) + '” <span class="chip grey">' + esc(tagName(p.tag)) + "</span>" : '<span class="muted">no pitch' + (r === g.round && g.phase === "open" ? " yet" : "") + "</span>") +
          '</td><td style="width:9%;text-align:right" class="num">' + (p && !p.hidden && shown ? votesFor[p.id] || 0 : "") + '</td><td style="width:9%;text-align:right">' +
          (p && r === g.round && (g.phase === "open" || g.phase === "defend" || g.phase === "vote") ? '<button class="btn small jobbtn" data-act="hide" data-id="' + esc(p.id) + '" data-hidden="' + (p.hidden ? "0" : "1") + '">' + (p.hidden ? "Show" : "Hide") + "</button>" : "") + "</td></tr>";
      }
      html += "</table></div>";
    });
    var waiting = hs.players.filter(function (p) { return !p.role; });
    if (waiting.length) html += '<p class="muted">' + (R.split === "pick" ? "Joined late and has not tapped a table yet: " : "Waiting for a team: ") + waiting.map(who).join(" · ") + "</p>";
    return html;
  }

  function render() {
    if (!H.sess) { root.innerHTML = setupView(); H.shell = false; return; }
    if (!H.shell) { root.innerHTML = shellView(); H.shell = true; H.key = ""; }
    var hs = H.hs;
    if (!hs) return;
    var key = JSON.stringify([hs.game, hs.players, hs.teams, hs.pitches, hs.votes.length, H.msg]);
    if (key === H.key) return;
    H.key = key;
    var old = E.stale(hs.game);
    document.getElementById("status").innerHTML = old ? staleView() : statusView(hs);
    document.getElementById("roster").innerHTML = old ? "<h2>Players</h2><p class=\"muted\">Hidden until the game is reset.</p>" : rosterView(hs);
    speedNote();
  }

  // Says what the chosen test speed does, and whether it is in force.
  function speedNote() {
    var el = document.getElementById("speednote");
    if (!el || !H.sess) return;
    var n = B2B.speed.chosen(H.sess.code), on = H.hs && B2B.speed.of(H.sess.code, H.hs.players) > 1;
    el.textContent = n === 1 ? "For rehearsing alone: shorter writing, voting and results, with the simulated players keeping pace."
      : "At " + n + "×: writing " + ui.tclock(cfg.writeSeconds / n) + ", each table's defense " + ui.tclock(cfg.defendSeconds / n) + ", voting " + ui.tclock(cfg.voteSeconds / n) + ". Results still wait for you. " +
        (on ? "In force for this game." : "Not in force yet: it only applies once simulated players are in the game, so a real class always runs at normal speed.");
  }

  function run(promise) {
    H.msg = "";
    return promise.then(function () { refresh(); }, function (e) { H.msg = B2B.errorText(e); H.key = ""; render(); });
  }

  // ---------- events ----------
  document.addEventListener("change", function (ev) {
    if (ev.target.id !== "speed" || !H.sess) return;
    B2B.speed.set(H.sess.code, Number(ev.target.value));
    H.key = "";
    render();
    refresh();
  });
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]");
    if (!el || el.disabled) return;
    var a = el.getAttribute("data-act"), id = el.getAttribute("data-id");
    if (a === "mode") {
      store.setItem("b2bsim.offline", id === "local" ? "1" : "0");
      saveSess(null);
      window.location.reload();
    } else if (a === "create") {
      var pin = document.getElementById("pin").value.trim();
      if (pin.length < 4) { H.msg = "Choose a PIN of at least 4 digits."; return render(); }
      api.createGame(pin).then(function (r) { H.msg = ""; saveSess({ code: r.code, pin: pin }); render(); refresh(); },
        function (e) { H.msg = B2B.errorText(e); render(); });
    } else if (a === "rejoin") {
      var code = document.getElementById("rcode").value.trim().toUpperCase(), rpin = document.getElementById("rpin").value.trim();
      api.hostState(code, rpin).then(function () { H.msg = ""; saveSess({ code: code, pin: rpin }); render(); refresh(); },
        function (e) { H.msg = B2B.errorText(e); render(); });
    } else if (a === "leave") {
      if (window.confirm("Leave this game on this laptop? The game itself is kept; you can return with its code and PIN.")) { saveSess(null); render(); }
    } else if (!H.hs) {
      return;
    } else if (a === "start") {
      if (H.problems.length) { H.msg = "Fix data/cards.json first."; H.key = ""; return render(); }
      run(B2B.driver.start(ctx(), H.hs));
    } else if (a === "teams") {
      run(B2B.groups.change(ctx(), H.hs.game, H.hs.players.length, Number(id)));
    } else if (a === "split") {
      run(B2B.groups.mode(ctx(), H.hs.game, id));
    } else if (a === "hide") {
      run(B2B.driver.hide(ctx(), id, el.getAttribute("data-hidden") === "1"));
    } else if (a === "open") {
      run(B2B.driver.openRound(ctx(), H.hs));
    } else if (a === "defend") {
      run(B2B.driver.openDefend(ctx(), H.hs));
    } else if (a === "skip") {
      run(B2B.driver.nextSpeaker(ctx()));
    } else if (a === "vote") {
      run(B2B.driver.openVote(ctx(), H.hs));
    } else if (a === "close") {
      run(B2B.driver.closeRound(ctx()));
    } else if (a === "hold") {
      run(api.host(H.sess.code, H.sess.pin, "hold"));
    } else if (a === "extend") {
      run(api.host(H.sess.code, H.sess.pin, "extend", { ms: B2B.speed.ms(H.sess.code, H.hs.players, cfg.extendSeconds * 1000) }));
    } else if (a === "view") {
      run(api.host(H.sess.code, H.sess.pin, "view", { view: id }));
    } else if (a === "reset") {
      if (window.confirm("Reset the game? All players and results are deleted. Export first if you need the data.")) {
        B2B.bots.plans = {};
        run(api.host(H.sess.code, H.sess.pin, "reset"));
      }
    } else if (a === "addbots") {
      var n = Math.max(1, Math.min(60, Number(document.getElementById("botn").value) || 0));
      run(B2B.bots.add(ctx(), n, H.hs.players.map(function (p) { return p.name; })));
    } else if (a === "export") {
      var full = { players: H.hs.players, teams: H.hs.teams || [], pitches: H.hs.pitches, votes: H.hs.votes, rules: H.hs.game.rules || {} }, base = "enterprise-deal-" + H.sess.code + "-";
      api.hostEvents(H.sess.code, H.sess.pin).then(function (events) {
        ui.download(base + "pitches.csv", B2B.exporter.pitchesCsv(full, H.cards));
        setTimeout(function () { ui.download(base + "votes.csv", B2B.exporter.votesCsv(full, H.cards)); }, 400);
        setTimeout(function () { ui.download(base + "players.csv", B2B.exporter.playersCsv(full)); }, 800);
        setTimeout(function () { ui.download(base + "events.csv", B2B.exporter.eventsCsv(events, full.players)); }, 1200);
      }, function (e) { H.msg = B2B.errorText(e); H.key = ""; render(); });
    }
  });

  // ---------- start ----------
  ui.loadJson("data/cards.json").then(function (cards) {
    H.cards = cards;
    H.problems = E.validateCards(cards, cfg);
    render();
    ui.watchVersion(false);
    ui.tickClocks(function () { return H.hs && H.hs.game; });
    refresh = ui.loop(function () {
      if (!H.sess) return Promise.resolve();
      var c = ctx();
      var auto = document.getElementById("autobots");
      return B2B.hostRound(c, !auto || auto.checked).then(function (hs) {
        ui.syncClock(hs.now);
        H.hs = hs;
        render();
      }, function (e) {
        if (e.code === "no_game" || e.code === "bad_pin") { H.msg = "That game could not be opened: " + B2B.errorText(e); saveSess(null); render(); }
      });
    }, function () { return B2B.speed.poll(H.sess && H.sess.code, H.hs && H.hs.players, B2B.mode === "local" ? 500 : 1000); });
  }, function () { root.innerHTML = '<div class="card warn">Could not load data/cards.json.</div>'; });
})();
