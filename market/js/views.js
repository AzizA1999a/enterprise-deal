/* The projector views of the sellers-and-buyers game, as functions that return HTML.
   Used by screen.html, alone on a projector or inside slide 15 of the deck. */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, cfg = window.B2B_CONFIG, E = B2B.engine, M = B2B.market;
  var esc = ui.esc;
  var V = { cards: null, qr: {} };

  V.init = function (cards) { V.cards = cards; };
  V.joinUrl = function (code) {
    var u = new URL(".", window.location.href);
    return u.origin + u.pathname + "?g=" + code;
  };
  function qrSvg(url) {
    if (V.qr[url] != null) return V.qr[url];
    var out = "";
    try {
      var q = window.qrcode(0, "M");
      q.addData(url); q.make();
      out = q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
    } catch (e) { out = ""; }
    return (V.qr[url] = out);
  }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function nameOf(pub, no, n) { var t = (pub.teams || []).filter(function (x) { return x.no === no; })[0]; return t && t.name ? t.name : M.cardOf(V.cards, no, n).org; }
  function top(kicker, title, clockLabel) {
    return '<div class="m-top"><div><div class="m-k">' + esc(kicker) + '</div><div class="m-h1">' + title + "</div></div>" +
      (clockLabel ? '<div class="m-clock"><small>' + esc(clockLabel) + "</small><b class=\"num\" data-clock></b></div>" : "") + "</div>";
  }

  // ---------- while people join ----------
  V.lobby = function (pub, code) {
    var url = V.joinUrl(code), local = B2B.mode === "local", n = M.count(pub.game), counts = pub.game.tables || {}, B = M.buyers(n);
    function tiles(from, to) {
      var h = "";
      for (var i = from; i <= to; i++) h += '<div class="m-tile' + (counts[i] ? "" : " empty") + '"><i class="num">' + i + '</i><span class="num">' + (counts[i] || 0) + "</span></div>";
      return h;
    }
    return '<div class="m-lobby"><div class="m-join">' +
      (local ? '<div class="m-note"><b>Offline rehearsal</b>Phones cannot join in this mode. Add simulated players on the host page.</div>'
             : '<div class="qr">' + (qrSvg(url) || "<b>" + esc(url) + "</b>") + '</div><div class="m-url">' + esc(url.replace(/^https?:\/\//, "")) + '</div><div class="m-code">Code <b>' + esc(code) + "</b></div>") +
      '</div><div class="m-side"><div class="m-k">Sellers and buyers</div><div class="m-h1">Scan, type your name, tap your <em>group&rsquo;s number</em></div>' +
      '<div class="m-rows"><div><div class="m-lab">Buyers</div><div class="m-tiles">' + tiles(1, B) + '</div></div><div><div class="m-lab">Sellers</div><div class="m-tiles">' + tiles(B + 1, n) + "</div></div></div>" +
      '<div class="m-small">' + plural(pub.players.length, "person").replace("persons", "people") + " joined. Every company in this game is invented.</div></div></div>";
  };

  // ---------- who talks to whom ----------
  // One column per buyer group, with its two seller groups under it. With `O` (the outcome) each column shows the decision.
  function board(pub, O) {
    var n = M.count(pub.game), have = {};
    (pub.teams || []).forEach(function (t) { have[t.no] = true; });
    var cols = [];
    for (var b = 1; b <= M.buyers(n); b++) if (have[b]) cols.push(b);
    return '<div class="m-board" style="grid-template-columns:repeat(' + Math.max(1, cols.length) + ',minmax(0,1fr))">' + cols.map(function (b) {
      var res = O ? O.buyers.filter(function (x) { return x.no === b; })[0] : null;
      var sellers = M.sellersFor(b, n).filter(function (s) { return have[s]; });
      return '<div class="m-col' + (res ? (res.seller != null ? " bought" : " stayed") : "") + '">' +
        '<div class="m-buyer"><i class="num">' + b + "</i><div><small>Buyer</small><b>" + esc(nameOf(pub, b, n)) + "</b></div></div>" +
        '<div class="m-mid">' + (res ? (res.seller != null ? "bought from" : "talked to") : "talks to") + "</div>" +
        sellers.map(function (s) {
          return '<div class="m-seller' + (res && res.seller === s ? " won" : res ? " lost" : "") + '"><i class="num">' + s + "</i><div><small>Seller" + (res && res.seller === s ? " · won" : "") + "</small><b>" + esc(nameOf(pub, s, n)) + "</b></div></div>";
        }).join("") +
        (res ? '<div class="m-res">' + (res.seller != null ? "" : res.decided ? "<b>Stayed with its supplier</b>" : "<b>No decision saved</b>") + (res.text ? "<q>" + esc(res.text) + "</q>" : "") + "</div>" : "") +
        "</div>";
    }).join("") + "</div>";
  }
  // "{buyers}" and "{sellers}" in a rule line become this game's group numbers: "1 to 4", "5 to 8"
  function span(a, b) { return a === b ? String(a) : a + " to " + b; }
  function fill(text, pub) {
    var n = M.count(pub.game), B = M.buyers(n);
    return String(text).replace("{buyers}", span(1, B)).replace("{sellers}", span(B + 1, n));
  }
  V.briefing = function (pub) {
    return top("Every company in this game is invented", "Read your <em>card</em>", "Starts in") + board(pub) +
      '<ol class="m-rules">' + (V.cards.rules || []).map(function (r) { return "<li>" + esc(fill(r, pub)) + "</li>"; }).join("") + "</ol>";
  };
  V.open = function (pub) {
    var n = M.count(pub.game), buyers = (pub.teams || []).filter(function (t) { return M.roleOf(t.no, n) === "buyer"; }).length;
    return top("Sellers: half of you to each buyer", "Negotiate. Buyers <em>decide</em>.", pub.game.phase === "open" ? "Time left" : "") + board(pub) +
      '<div class="m-count"><b class="num">' + Math.min(pub.wrote || 0, buyers) + "</b> of " + plural(buyers, "buyer") + (buyers === 1 ? " has" : " have") + " saved a decision" + (pub.game.phase === "open" ? "" : " · time is up") + "</div>";
  };
  V.results = function (pub) {
    var n = M.count(pub.game), O = M.outcome(pub.teams, pub.results, n);
    return top("What this room did", '<em class="num">' + O.bought + "</em> of " + plural(O.total, "buyer") + " bought", "") + board(pub, O) +
      '<div class="m-count">' + (O.total - O.bought ? '<b class="num">' + (O.total - O.bought) + "</b> " + (O.buyers.every(function (b) { return b.decided; }) ? "stayed with the supplier they had." : "did not buy.") : "Every buyer changed supplier.") + "</div>";
  };

  V.game = function (pub, code) {
    var g = pub.game;
    if (E.stale(g)) return '<div class="m-h1">This game needs a restart</div><p class="m-small">It was started by an older version of this site. Press Reset game on the host page.</p>';
    if (g.phase === "lobby") return V.lobby(pub, code);
    if (g.phase === "briefing") return V.briefing(pub);
    if (g.phase === "locked") return V.results(pub);
    return V.open(pub);
  };
  V.redraw = function (el, html) { el.innerHTML = html; };

  B2B.views = V;
})();
