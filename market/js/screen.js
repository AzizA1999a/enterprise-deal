/* The stand-alone projector screen. Read-only: it shows whatever phase and view the host has set.
   (During the presentation the slides in deck.html show the same views.) */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store, V = B2B.views;
  var esc = ui.esc;
  var stage = document.getElementById("stage"), bar = document.getElementById("sbar");
  var VIEWS = ["closed", "quick", "full1", "full2", "full3", "full4"];

  var host = null;
  try { host = JSON.parse(store.getItem("b2bmkt.host") || "null"); } catch (e) { host = null; }
  var S = { code: (ui.qs("g") || (host && host.code) || "").toUpperCase(), pub: undefined, key: "" };

  function view() {
    var pub = S.pub;
    if (!S.code) return '<div class="s-h1">Sellers and buyers</div><p class="s-sub">No game yet. Before class, open the host page of this game on this computer and press Create game.</p>';
    if (pub === undefined) return '<p class="s-sub">Connecting…</p>';
    if (pub === null) return '<div class="s-h1">Game ' + esc(S.code) + ' not found</div><p class="s-sub">Create a game from the host panel.</p>';
    if (pub.game.phase !== "locked") return V.game(pub, S.code);
    var v = pub.game.view || "closed";
    if (v === "closed" || !pub.full) return V.closed(pub);
    var st = B2B.stats.compute(pub.full, V.cards);
    return (V[v] || V.quick)(st);
  }

  function render() {
    var pub = S.pub;
    var key = JSON.stringify(pub ? [pub.game, pub.players, pub.deals, pub.n_offers, pub.full] : pub);
    if (key === S.key) return;
    S.key = key;
    var bots = pub ? pub.players.filter(function (p) { return p.is_bot; }).length : 0;
    document.documentElement.classList.toggle("hasbots", bots > 0);
    var phaseName = { lobby: "Joining", briefing: "Briefing", open: "Market open", paused: "Paused", locked: "Results" };
    bar.innerHTML = '<div class="title">' + esc(cfg.title) + ' <span class="muted" style="font-weight:500">· ' + esc(cfg.subtitle) + "</span></div>" +
      '<div class="right">' + (bots ? '<span class="chip sim">Simulated run · ' + bots + " simulated players</span>" : "") +
      (pub ? '<span class="chip">' + phaseName[pub.game.phase] + "</span>" : "") + "</div>";
    V.redraw(stage, view());
  }

  // Inside the slide deck: no bar of its own, and every key goes back to the deck (the clicker's "next" and "back").
  var embed = ui.qs("embed") === "1";
  if (embed) {
    document.documentElement.classList.add("embed");
    document.addEventListener("keydown", function (ev) {
      try { window.parent.document.dispatchEvent(new KeyboardEvent("keydown", { key: ev.key, repeat: ev.repeat, bubbles: true })); ev.preventDefault(); } catch (e) { /* not in the deck */ }
    });
  }
  // Arrow keys change the results view, when this browser is also the host's.
  document.addEventListener("keydown", function (ev) {
    if (embed) return;
    if (!host || host.code !== S.code || !S.pub || S.pub.game.phase !== "locked") return;
    var d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    var i = Math.max(0, VIEWS.indexOf(S.pub.game.view)) + d;
    if (i < 0 || i >= VIEWS.length) return;
    api.host(S.code, host.pin, "view", { view: VIEWS[i] }).then(refresh, function () {});
  });

  // When this browser also holds the game's code and PIN (the game was created here), the screen runs the game's
  // automatic steps and takes the presenter's clicker. The slide this screen sits in calls marketNext() on every
  // "next" press; it answers true when the press was used, false when the deck should move on.
  var cards = null, hs = null, lock = 0, note = "";
  function mine() { return !!(host && host.code === S.code && cards && B2B.driver); }
  function ctx() { return { code: host.code, pin: host.pin, cards: cards, cfg: cfg, api: api }; }
  function say(t) { note = t; var el = document.getElementById("snote"); if (el) { el.textContent = t; el.style.display = t ? "block" : "none"; } }
  // A step that should not happen by accident takes two presses: the first only warns. The second counts when it comes
  // 0.6 to 4 seconds later (a clicker that sends one press twice, or a held key, does not count as the second).
  var asked = 0;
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
    if (!mine()) {
      // the game is run from another device: while it is still going, one press alone does not leave the slide
      if (g.phase === "locked") return false;
      return !twice((host && host.code === S.code ? "The game is still loading." : "This game is run from its host page.") + " Press next again to leave this slide.");
    }
    if (Date.now() < lock) return true;                       // the last step is still on its way
    var done = function () { say(""); refresh(); }, fail = function (e) { say(B2B.errorText(e)); };
    if (g.phase === "lobby") {
      // too few players (or no answer from the server yet): never a dead end, a second press skips the game
      if (!hs || hs.players.length < 2) return !twice((hs ? "At least two players are needed to start." : "Not connected to the game yet.") + " Press next again to skip the game.");
      lock = Date.now() + 2500; B2B.driver.start(ctx(), hs).then(done, fail); return true;
    }
    if (g.phase === "briefing") { lock = Date.now() + 2500; api.host(host.code, host.pin, "open", { market_ms: B2B.speed.ms(host.code, hs && hs.players, cfg.marketSeconds * 1000) }).then(done, fail); return true; }
    if (g.phase === "open" || g.phase === "paused") {
      // one press warns, a second press within a few seconds ends the market
      if (!twice("The market is still open. Press next again to close it now.")) return true;
      lock = Date.now() + 2500; api.host(host.code, host.pin, "lock").then(done, fail); return true;
    }
    if (g.phase === "locked" && (g.view || "closed") === "closed") { lock = Date.now() + 1500; api.host(host.code, host.pin, "view", { view: "quick" }).then(done, fail); return true; }
    return false;
  };

  var refresh = function () {};
  Promise.all([ui.loadJson("data/cards.json"), ui.loadJson("data/benchmarks.json").catch(function () { return {}; })]).then(function (r) {
    V.init(r[0], r[1]);
    cards = r[0];
    ui.tickClocks(function () { return S.pub && S.pub.game; });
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
