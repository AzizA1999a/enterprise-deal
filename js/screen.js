/* The stand-alone projector screen. Read-only: it follows the game, case by case.
   (During the presentation the slides in deck.html show the same views.) */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store, V = B2B.views;
  var esc = ui.esc;
  var stage = document.getElementById("stage"), bar = document.getElementById("sbar");

  var host = null;
  try { host = JSON.parse(store.getItem("b2bsim.host") || "null"); } catch (e) { host = null; }
  var S = { code: (ui.qs("g") || (host && host.code) || "").toUpperCase(), pub: undefined, key: "" };

  function view() {
    var pub = S.pub;
    if (!S.code) return '<div class="s-h1">No game selected</div><p class="s-sub">Open this screen from the host panel.</p>';
    if (pub === undefined) return '<p class="s-sub">Connecting…</p>';
    if (pub === null) return '<div class="s-h1">Game ' + esc(S.code) + ' not found</div><p class="s-sub">Create a game from the host panel.</p>';
    return V.game(pub, S.code);
  }

  function render() {
    var pub = S.pub;
    var key = JSON.stringify(pub ? [pub.game, pub.players, pub.teams, pub.wrote, pub.cast, pub.ballot, pub.results, pub.standings, pub.signed, !!pub.full] : pub);
    if (key === S.key) return;
    S.key = key;
    var bots = pub ? pub.players.filter(function (p) { return p.is_bot; }).length : 0;
    var g = pub && pub.game;
    var step = g ? B2B.engine.caseStep(g) : null;
    var phaseName = !g ? "" : g.phase === "lobby" ? "Joining" : g.phase === "briefing" ? "Briefing" : "Case " + g.round + " of " + g.rounds + (step === "write" ? " · deciding" : step === "split" ? " · the room's split" : " · what really happened");
    bar.innerHTML = '<div class="title">' + esc(cfg.title) + ' <span class="muted" style="font-weight:500">· ' + esc(cfg.subtitle) + "</span></div>" +
      '<div class="right">' + (bots ? '<span class="chip sim">Simulated run · ' + bots + " simulated players</span>" : "") +
      (pub ? '<span class="chip">' + esc(phaseName) + "</span>" : "") + "</div>";
    V.redraw(stage, view());
  }

  var refresh = function () {};
  Promise.all([ui.loadJson("data/cards.json"), ui.loadJson("data/benchmarks.json").catch(function () { return {}; })]).then(function (r) {
    V.init(r[0], r[1]);
    ui.watchVersion(false);
    ui.tickClocks(function () { return S.pub && S.pub.game; });
    refresh = ui.loop(function () {
      if (!S.code) { render(); return Promise.resolve(); }
      return api.public(S.code).then(function (pub) {
        if (pub) ui.syncClock(pub.now);
        S.pub = pub;
        render();
      });
    }, function () { return B2B.mode === "local" ? 600 : 1500; });
  });
})();
