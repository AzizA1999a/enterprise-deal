/* The projector screen of the sellers-and-buyers game. Alone it only follows the game. Inside slide 15 of the deck
   (screen.html?embed=1) it also takes the presenter's clicker, when this browser holds the game's code and PIN. */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store, V = B2B.views;
  var esc = ui.esc;
  var stage = document.getElementById("stage"), bar = document.getElementById("sbar");

  var host = null;
  try { host = JSON.parse(store.getItem("b2bmkt.host") || "null"); } catch (e) { host = null; }
  var S = { code: (ui.qs("g") || (host && host.code) || "").toUpperCase(), pub: undefined, key: "" };

  var embed = ui.qs("embed") === "1";
  if (embed) {
    document.documentElement.classList.add("embed");
    // keys pressed while this frame has the focus belong to the deck
    document.addEventListener("keydown", function (ev) {
      try { window.parent.document.dispatchEvent(new KeyboardEvent("keydown", { key: ev.key, repeat: ev.repeat, bubbles: true })); ev.preventDefault(); } catch (e) { /* not in the deck */ }
    });
  }

  function view() {
    var pub = S.pub;
    if (!S.code) return '<div class="m-h1">No game yet</div><p class="m-small">Before class, open the host page of this game on this computer and press Create game.</p>';
    if (pub === undefined) return '<p class="m-small">Connecting…</p>';
    if (pub === null) return '<div class="m-h1">Game ' + esc(S.code) + ' not found</div><p class="m-small">Create a game on the host page.</p>';
    return V.game(pub, S.code);
  }
  function render() {
    var pub = S.pub;
    var key = JSON.stringify(pub ? [pub.game, pub.players.length, pub.teams, pub.wrote, pub.results] : pub);
    if (key === S.key) return;
    S.key = key;
    var bots = pub ? pub.players.filter(function (p) { return p.is_bot; }).length : 0;
    document.documentElement.classList.toggle("hasbots", !!bots);
    var g = pub && pub.game;
    var phaseName = !g ? "" : g.phase === "lobby" ? "Joining" : g.phase === "briefing" ? "Reading the cards" : g.phase === "locked" ? "Results" : "Negotiating";
    bar.innerHTML = '<div class="title">' + esc(cfg.title) + ' <span class="muted" style="font-weight:500">· ' + esc(cfg.subtitle) + "</span></div>" +
      '<div class="right">' + (pub ? '<span class="chip">' + esc(phaseName) + "</span>" : "") + "</div>";
    V.redraw(stage, view());
    if (pub && pub.game) V.paintTurns(stage, pub.game, ui.now());
  }

  // When this browser also holds the game's code and PIN (the game was created here), the screen runs the game's
  // automatic steps and takes the presenter's clicker. The slide this screen sits in calls marketNext() on every
  // "next" press; it answers true when the press was used, false when the deck should move on.
  var cards = null, hs = null, lock = 0;
  function mine() { return !!(host && host.code === S.code && cards && B2B.driver); }
  function ctx() { return { code: host.code, pin: host.pin, cards: cards, cfg: cfg, api: api }; }
  function say(t) { var el = document.getElementById("snote"); if (el) { el.textContent = t; el.style.display = t ? "block" : "none"; } }
  // A step that should not happen by accident takes two presses: the first only warns. The second counts when it comes
  // 0.6 to 4 seconds later (a clicker that sends one press twice, or a held key, does not count as the second).
  var asked = 0, oneSided = "", failedAt = 0;
  // A step that failed (no connection, say) must never trap the presenter: the note says what went wrong, and the
  // next press, 0.6 to 4 seconds later, leaves the slide. A later press tries the step again.
  function failed(text, leave) {
    lock = 0; failedAt = Date.now(); asked = 0;
    say(text + " Press next again to " + (leave || "leave this slide") + ".");
    setTimeout(function () { if (failedAt && Date.now() - failedAt >= 4000) { failedAt = 0; say(""); } }, 4100);
  }
  function twice(msg) {
    var now = Date.now();
    if (asked && now - asked >= 600 && now - asked <= 4000) { asked = 0; say(""); return true; }
    if (asked && now - asked < 600) return false;
    asked = now; say(msg);
    setTimeout(function () { if (asked && Date.now() - asked >= 4000) { asked = 0; say(""); } }, 4100);
    return false;
  }
  window.marketNext = function () {
    var pub = S.pub, g = pub && pub.game;
    if (!g) return false;                                     // no game on this slide: the deck moves on
    if (g.phase === "locked" || B2B.engine.stale(g)) return false;   // the results are up, or this is not a game this slide can run: the deck moves on
    if (!mine()) return !twice((host && host.code === S.code ? "The game is still loading." : "This game is run from its host page.") + " Press next again to leave this slide.");
    if (Date.now() < lock) return true;                       // the last step is still on its way
    if (failedAt) {
      var since = Date.now() - failedAt;
      if (since < 600) return true;                           // the same press, sent twice
      failedAt = 0; say("");
      if (since <= 4000) return false;                        // the second press: leave the slide
    }
    var done = function () { failedAt = 0; say(""); refresh(); }, fail = function (e) { failed(B2B.errorText(e)); };
    if (g.phase === "lobby") {
      // too few players (or no answer from the server yet): never a dead end, a second press skips the game
      if (!hs || hs.players.length < 2) return !twice((hs ? "At least two players are needed to start." : "Not connected to the game yet.") + " Press next again to skip the game.");
      // only buyers, or only sellers, have joined: say so once; while nobody else joins, a second press skips the game
      var who = JSON.stringify(hs.players.map(function (p) { return [p.id, p.pick]; }));
      if (oneSided && oneSided === who) return !twice(B2B.errorText({ code: "need_both" }) + " Press next again to skip the game.");
      // a group nobody has tapped yet would be left out of the game: ask once before starting without it
      var n = B2B.market.count(g), empty = [];
      for (var k = 1; k <= n; k++) if (!((g.tables || {})[k] > 0)) empty.push(k);
      if (empty.length && !twice((empty.length === 1 ? "Group " + empty[0] + " has" : "Groups " + empty.join(", ") + " have") + " nobody yet. Press next again to start without " + (empty.length === 1 ? "it." : "them."))) return true;
      lock = Date.now() + 2500;
      B2B.driver.start(ctx(), hs).then(done, function (e) {
        if (e && e.code === "need_both") { oneSided = who; failed(B2B.errorText(e), "skip the game"); } else fail(e);
      });
      return true;
    }
    if (g.phase === "briefing") { lock = Date.now() + 2500; B2B.driver.openRound(ctx(), hs || { players: [] }).then(done, fail); return true; }
    if (g.phase === "open") {
      if (!twice("The groups are still negotiating. Press next again to end it now.")) return true;
      lock = Date.now() + 3500; B2B.driver.collect(ctx()).then(done, fail); return true;
    }
    return !twice("Collecting the decisions. Press next again to leave this slide.");   // normally over in a second
  };

  var refresh = function () {};
  ui.loadJson("data/cards.json").then(function (c) {
    V.init(c);
    cards = c;
    ui.watchVersion(false);
    ui.tickClocks(function () { return S.pub && S.pub.game; });
    // whose turn it is changes with the clock, between two answers from the server
    setInterval(function () { if (S.pub && S.pub.game) V.paintTurns(stage, S.pub.game, ui.now()); }, 250);
    refresh = ui.loop(function () {
      if (!S.code) { render(); return Promise.resolve(); }
      var duties = mine() ? B2B.hostRound(ctx(), true).then(function (x) { hs = x; }, function () {}) : Promise.resolve();
      return duties.then(function () { return api.public(S.code); }).then(function (pub) {
        if (pub) ui.syncClock(pub.now);
        S.pub = pub;
        render();
      });
    }, function () { return B2B.mode === "local" ? 600 : 1500; });
  });
})();
