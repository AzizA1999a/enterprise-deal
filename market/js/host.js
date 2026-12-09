/* The host page of the sellers-and-buyers game (2 buyer groups, the rest sellers). Create the game here before class, on the computer that shows the
   slides. During class the slide runs it from the clicker; this page is the same controls with a mouse, for when
   something needs a hand. It also runs the automatic steps and the simulated players while it is open. */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store, E = B2B.engine, M = B2B.market;
  var esc = ui.esc;
  var root = document.getElementById("app");

  var H = { sess: null, hs: null, cards: null, problems: [], msg: "", key: "", shell: false };
  try { H.sess = JSON.parse(store.getItem("b2bmkt.host") || "null"); } catch (e) { H.sess = null; }
  var refresh = function () {};

  function ctx() { return { code: H.sess.code, pin: H.sess.pin, cards: H.cards, cfg: cfg, api: api }; }
  function saveSess(s) {
    H.sess = s; H.hs = null; H.shell = false; H.key = "";
    if (s) store.setItem("b2bmkt.host", JSON.stringify(s)); else store.removeItem("b2bmkt.host");
  }
  function joinUrl() { var u = new URL(".", window.location.href); return u.origin + u.pathname + "?g=" + H.sess.code; }
  function modeName() { return B2B.mode === "online" ? "Live (Supabase)" : "Offline on this laptop"; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function problemsView() {
    return H.problems.length ? '<div class="card warn"><b>Problems in data/cards.json</b><ul>' + H.problems.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul></div>" : "";
  }

  // ---------- before there is a game ----------
  function setupView() {
    var pin = String(Math.floor(1000 + Math.random() * 9000));
    return '<div class="card stack" style="max-width:560px;margin:40px auto"><div class="label">Host page · ' + esc(cfg.subtitle) + "</div><h1>" + esc(cfg.title) + "</h1>" +
      (H.msg ? '<div class="card warn">' + esc(H.msg) + "</div>" : "") +
      "<p>Mode: <b>" + modeName() + "</b></p>" +
      (B2B.hasRemote ? '<div class="inline"><button class="btn small' + (B2B.mode === "online" ? " on" : "") + '" data-act="mode" data-id="online">Live</button><button class="btn small' + (B2B.mode === "local" ? " on" : "") + '" data-act="mode" data-id="local">Offline on this laptop</button></div>'
                     : '<p class="muted">No database connection is configured, so only offline mode is available.</p>') +
      (B2B.mode === "local" ? '<p class="muted">Offline mode keeps the whole game in this browser. Phones cannot join; use simulated players.</p>' : "") +
      '<h2 style="margin-top:10px">New game</h2><div class="inline"><label>Host PIN <input class="field" id="pin" style="width:110px" value="' + pin + '" inputmode="numeric"></label><button class="btn primary" data-act="create">Create game</button></div>' +
      '<p class="muted">Create it on the computer that shows the slides, in the same browser. Slide 15 then finds the game by itself.</p>' +
      '<h2 style="margin-top:10px">Return to a game</h2><div class="inline"><input class="field" id="rcode" style="width:110px" placeholder="Code" maxlength="4"><input class="field" id="rpin" style="width:110px" placeholder="PIN" inputmode="numeric"><button class="btn" data-act="rejoin">Open</button></div>' +
      problemsView() + "</div>";
  }

  // ---------- the page around a game ----------
  function shellView() {
    var url = joinUrl();
    return '<div class="row"><div><div class="label">Host page · ' + esc(cfg.subtitle) + " · " + modeName() + "</div><h1>Game <code>" + esc(H.sess.code) + '</code> <span class="muted" style="font-size:0.6em;font-weight:500">PIN ' + esc(H.sess.pin) + "</span></h1></div>" +
      '<div class="inline"><a class="btn small primary" href="../deck.html#15" target="_blank" rel="noopener">Open the presentation at the game</a><a class="btn small" href="screen.html?g=' + esc(H.sess.code) + '" target="_blank" rel="noopener">Projector only</a><button class="btn small" data-act="leave">Leave this game</button></div></div>' +
      (B2B.mode === "online" ? '<p class="muted" style="margin-top:6px">Phones join at <a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(url) + "</a></p>" : "") +
      problemsView() +
      '<div class="grid"><div class="card stack" id="status"></div><div><div class="card stack"><h2>Rehearse alone</h2>' +
      '<div class="inline"><input class="field" id="botn" type="number" min="1" max="60" value="24" style="width:90px"><button class="btn" data-act="addbots">Add simulated players</button></div>' +
      '<label class="inline"><input type="checkbox" id="autobots" checked> Simulated groups act on their own</label>' +
      '<label class="inline">Test speed <select class="field" id="speed" style="width:auto">' + B2B.speed.options.map(function (n) { return '<option value="' + n + '"' + (n === B2B.speed.chosen(H.sess.code) ? " selected" : "") + ">" + (n === 1 ? "1× (as in class)" : n + "×") + "</option>"; }).join("") + "</select></label>" +
      '<p class="muted">The test speed only applies to a game with simulated players in it, so a real class always runs at normal speed. The projector labels such a game as a simulated run.</p></div>' +
      '<div class="card stack"><h2>Start over</h2><div class="inline"><button class="btn danger" data-act="reset">Reset game</button></div>' +
      '<p class="muted">Removes all players and decisions but keeps the game code.</p></div></div></div>' +
      '<div class="card" id="roster" style="margin-top:14px"></div>';
  }

  function staleView() {
    var R = H.hs && H.hs.game && H.hs.game.rules;
    if (R && R.kind && R.kind !== M.KIND) return '<div class="card warn"><b>This code belongs to the case game, not to sellers and buyers.</b><p style="margin-top:6px">Nothing was changed. Press "Leave this game" at the top, then return with the code and PIN shown on this page when the sellers-and-buyers game was created.</p></div>';
    return '<div class="card warn"><b>This game was started by an older version of this site.</b><p style="margin-top:6px">Close any other open copy of this page or the slides, then press Reset game here and start again.</p></div>' +
      '<div class="controls"><button class="btn danger" data-act="reset">Reset game</button></div>' + (H.msg ? '<div class="card warn">' + esc(H.msg) + "</div>" : "");
  }
  function btn(act, label, cls, id, disabled) {
    return '<button class="btn ' + (cls || "") + '" data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : "") + (disabled ? " disabled" : "") + ">" + label + "</button>";
  }
  function statusView(hs) {
    var g = hs.game, Pl = hs.players, T = hs.teams || [], n = M.count(g);
    var buyers = T.filter(function (t) { return M.roleOf(t.no, n) === "buyer"; }), sellers = T.length - buyers.length;
    var decided = buyers.filter(function (t) { return hs.pitches.some(function (p) { return p.team_id === t.id; }); }).length, moved = hs.pitches.length - decided;
    var names = { lobby: "Joining", briefing: "Reading the cards", open: "Negotiating", vote: "Collecting", reveal: "Results", locked: "Results" };
    var controls = "", split = "";
    if (g.phase === "lobby") {
      var B = M.buyers(n), picked = 0;
      for (var i = 1; i <= n; i++) picked += (g.tables || {})[i] || 0;
      controls = btn("start", "Start: everyone reads their card", "primary", "", Pl.length < 2);
      split = '<div class="card note stack"><div class="row"><div><div class="label">Number of groups</div><div class="inline">' +
        btn("groups", "−", "small", "-2", n <= 4) + '<span class="phase num" style="min-width:1.4em;text-align:center">' + n + "</span>" + btn("groups", "+", "small", "2", n >= 8) +
        '</div></div><div style="text-align:right"><b>' + (B === 2 ? "Groups 1 and 2 buy" : "Group 1 buys") + " · " + (B + 1 === n ? "group " + n + " sells" : "groups " + (B + 1) + " to " + n + " sell") + '</b><br><span class="muted">' + picked + " of " + Pl.length + " have tapped a group</span></div></div></div>";
    }
    else if (g.phase === "briefing") controls = btn("extend", "+" + cfg.extendSeconds + " s") + btn("open", "Start the negotiation now", "primary");
    else if (g.phase === "open") controls = btn("extend", "+" + cfg.extendSeconds + " s") + btn("collect", "End it: show who bought", "primary");
    var hint = g.phase === "lobby" ? "Number the groups out loud: groups 1 and 2 buy, the others sell. Each student taps their group's number. Anyone who has not is put in the smallest group when you press Start. A group nobody tapped is left out." + (Pl.length < 2 ? " At least 2 players are needed." : "") :
      g.phase === "briefing" ? "Every phone shows its group's card. The projector shows which sellers go to which buyer. The negotiation starts by itself at zero." :
      g.phase === "open" ? "The sellers go to their buyer and pitch one at a time; the projector and the phones say whose turn it is. Each seller group saves one move and each buyer group one decision, and both can change it until the clock ends. At zero the results go on the screen." :
      g.phase === "vote" ? "Collecting the decisions." :
      "The projector shows which buyers bought, from whom and why, and every seller's move. The slides carry on from here.";
    return '<div class="row"><div><div class="label">Phase</div><div class="phase">' + names[g.phase] + '</div></div><div style="text-align:right"><div class="label">Clock</div><div class="phase num" data-clock></div></div></div>' +
      '<div class="chips"><span class="chip plain num">' + plural(Pl.length, "player") + "</span>" +
      (T.length ? '<span class="chip plain num">' + plural(T.length, "group") + "</span>" : "") +
      (g.phase !== "lobby" && g.phase !== "briefing" ? '<span class="chip plain num">' + decided + " of " + plural(buyers.length, "buyer") + " decided</span>" + '<span class="chip plain num">' + moved + " of " + plural(sellers, "seller") + " made a move</span>" : "") +
      (B2B.speed.of(H.sess.code, Pl) > 1 ? '<span class="chip sim">Test speed ' + B2B.speed.of(H.sess.code, Pl) + "×</span>" : "") + "</div>" +
      '<p class="muted">' + hint + "</p>" + split + '<div class="controls">' + controls + "</div>" +
      (H.msg ? '<div class="card warn">' + esc(H.msg) + "</div>" : "");
  }

  function rosterView(hs) {
    if (!hs.players.length) return "<h2>Players</h2><p class=\"muted\">Nobody has joined yet.</p>";
    var g = hs.game, n = M.count(g), T = (hs.teams || []).slice().sort(function (a, b) { return a.no - b.no; });
    function who(p) { return esc(p.name) + (p.is_bot ? ' <span class="chip grey">sim</span>' : ""); }
    function role(no) { return M.roleOf(no, n) === "buyer" ? "Buyer" : "Seller"; }
    var html = "";
    if (!g.rules || !T.length) {
      html = "<h2>Players, by group</h2>";
      for (var t = 1; t <= n; t++) {
        var at = hs.players.filter(function (p) { return p.pick === t; });
        html += '<p><span class="deskpill num">' + t + '</span> <span class="muted">' + role(t) + " · " + esc(M.cardOf(H.cards, t, n).org) + ":</span> " + (at.length ? at.map(who).join(" · ") : '<span class="muted">nobody yet</span>') + "</p>";
      }
      var none = hs.players.filter(function (p) { return !(p.pick >= 1 && p.pick <= n); });
      return html + (none.length ? '<p class="muted">Have not tapped a group: ' + none.map(who).join(" · ") + "</p>" : "");
    }
    html = "<h2>Groups</h2>" + '<p class="muted">Keep this page off the projector: it shows the moves and decisions before the room sees them. Hide keeps a line off the screen; Show puts it back.</p>';
    T.forEach(function (t) {
      var mates = hs.players.filter(function (p) { return p.card && p.card.team === t.id; }), buyer = M.roleOf(t.no, n) === "buyer";
      var p = hs.pitches.filter(function (x) { return x.team_id === t.id; })[0], s = p ? M.sellerOf(p.tag) : null;
      html += '<div class="teamrow"><div class="row"><div><span class="deskpill num">' + t.no + "</span> <b>" + role(t.no) + " · " + esc(t.name) + '</b> <span class="muted">' + mates.map(who).join(" · ") + "</span></div></div>" +
        '<p class="muted" style="margin:4px 0 0">' + (buyer ? "Hears " + (M.sellersFor(t.no, n).join(", ").replace(/, (\d+)$/, " and $1") || "nobody") : "Sells to buyer " + (M.buyersFor(t.no, n).join(" and ") || "nobody")) + ".</p>" +
        "<table><tr><td>" + (p ? (p.hidden ? '<span class="chip bad">hidden</span> ' : "") + '<span class="chip grey">' +
                                   esc(M.isMove(p.tag) ? M.moveOf(H.cards, p.tag).title : s != null ? "Bought from group " + s : "Stayed with its supplier") + "</span> “" + esc(p.text) + "”"
                                 : '<span class="muted">' + (buyer ? "no decision" : "no move") + (g.phase === "open" ? " yet" : "") + "</span>") +
          '</td><td style="width:9%;text-align:right">' + (p && g.phase === "open" ? '<button class="btn small jobbtn" data-act="hide" data-id="' + esc(p.id) + '" data-hidden="' + (p.hidden ? "0" : "1") + '">' + (p.hidden ? "Show" : "Hide") + "</button>" : "") + "</td></tr></table></div>";
    });
    var waiting = hs.players.filter(function (p) { return !p.role; });
    if (waiting.length) html += '<p class="muted">Joined late and has not tapped a group yet: ' + waiting.map(who).join(" · ") + "</p>";
    return html;
  }

  function render() {
    if (!H.sess) { root.innerHTML = setupView(); H.shell = false; return; }
    if (!H.shell) { root.innerHTML = shellView(); H.shell = true; H.key = ""; }
    var hs = H.hs;
    if (!hs) return;
    var key = JSON.stringify([hs.game, hs.players, hs.teams, hs.pitches, H.msg]);
    if (key === H.key) return;
    H.key = key;
    var old = E.stale(hs.game);
    document.getElementById("status").innerHTML = old ? staleView() : statusView(hs);
    document.getElementById("roster").innerHTML = old ? "<h2>Players</h2><p class=\"muted\">Hidden until the game is reset.</p>" : rosterView(hs);
  }
  function run(promise) {
    H.msg = "";
    return promise.then(function () { refresh(); }, function (e) { H.msg = B2B.errorText(e); H.key = ""; render(); });
  }
  function setGroups(code, pin, n) { return api.host(code, pin, "setup", { split: "pick", teams: E.clamp(n, 4, 8) }); }

  // ---------- events ----------
  document.addEventListener("change", function (ev) {
    if (ev.target.id !== "speed" || !H.sess) return;
    B2B.speed.set(H.sess.code, Number(ev.target.value));
    H.key = ""; render(); refresh();
  });
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]");
    if (!el || el.disabled) return;
    var a = el.getAttribute("data-act"), id = el.getAttribute("data-id");
    if (a === "mode") {
      store.setItem("b2bmkt.offline", id === "local" ? "1" : "0");
      saveSess(null);
      window.location.reload();
    } else if (a === "create") {
      var pin = document.getElementById("pin").value.trim();
      if (pin.length < 4) { H.msg = "Choose a PIN of at least 4 digits."; return render(); }
      api.createGame(pin).then(function (r) {
        return setGroups(r.code, pin, cfg.groups).then(function () { H.msg = ""; saveSess({ code: r.code, pin: pin }); render(); refresh(); });
      }).catch(function (e) { H.msg = B2B.errorText(e); render(); });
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
    } else if (a === "groups") {
      run(setGroups(H.sess.code, H.sess.pin, M.count(H.hs.game) + Number(id)));
    } else if (a === "hide") {
      run(B2B.driver.hide(ctx(), id, el.getAttribute("data-hidden") === "1"));
    } else if (a === "open") {
      run(B2B.driver.openRound(ctx(), H.hs));
    } else if (a === "collect") {
      run(B2B.driver.collect(ctx()));
    } else if (a === "extend") {
      run(api.host(H.sess.code, H.sess.pin, "extend", { ms: B2B.speed.ms(H.sess.code, H.hs.players, cfg.extendSeconds * 1000) }));
    } else if (a === "reset") {
      if (window.confirm("Reset the game? All players and decisions are deleted.")) {
        B2B.bots.plans = {};
        run(api.host(H.sess.code, H.sess.pin, "reset").then(function () { return setGroups(H.sess.code, H.sess.pin, cfg.groups); }));
      }
    } else if (a === "addbots") {
      var k = Math.max(1, Math.min(60, Number(document.getElementById("botn").value) || 0));
      run(B2B.bots.add(ctx(), k, H.hs.players.map(function (p) { return p.name; })));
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
      var auto = document.getElementById("autobots");
      return B2B.hostRound(ctx(), !auto || auto.checked).then(function (hs) {
        ui.syncClock(hs.now);
        H.hs = hs;
        render();
      }, function (e) {
        if (e.code === "no_game" || e.code === "bad_pin") { H.msg = "That game could not be opened: " + B2B.errorText(e); saveSess(null); render(); }
      });
    }, function () { return B2B.speed.poll(H.sess && H.sess.code, H.hs && H.hs.players, B2B.mode === "local" ? 500 : 1000); });
  }, function () { root.innerHTML = '<div class="card warn">Could not load data/cards.json.</div>'; });
})();
