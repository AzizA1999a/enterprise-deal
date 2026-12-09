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

  // ---------- who sells to whom ----------
  // One column per buyer group, with its seller groups under it in the order they pitch. With `O` (the outcome) each
  // seller shows its move and each column shows the decision.
  function board(pub, O) {
    var n = M.count(pub.game), have = {};
    (pub.teams || []).forEach(function (t) { have[t.no] = true; });
    var cols = [];
    for (var b = 1; b <= M.buyers(n); b++) if (have[b]) cols.push(b);
    return '<div class="m-board' + (O ? " res" : "") + '" style="grid-template-columns:repeat(' + Math.max(1, cols.length) + ',minmax(0,1fr))">' + cols.map(function (b) {
      var res = O ? O.buyers.filter(function (x) { return x.no === b; })[0] : null;
      var sellers = M.sellersFor(b, n).filter(function (s) { return have[s]; });
      return '<div class="m-col' + (res ? (res.seller != null ? " bought" : " stayed") : "") + '">' +
        '<div class="m-buyer"><i class="num">' + b + "</i><div><small>Buyer" + (res ? " · " + (res.seller != null ? "bought from group " + res.seller : res.decided ? "stayed with its supplier" : "no decision saved") : "") + "</small><b>" + esc(nameOf(pub, b, n)) + "</b></div></div>" +
        (res ? "" : '<div class="m-mid">hears, in this order</div>') +
        sellers.map(function (s, k) {
          var won = res && res.seller === s, row = O ? O.sellers.filter(function (x) { return x.no === s; })[0] : null;
          return '<div class="m-seller' + (won ? " won" : res ? " lost" : "") + '" data-turn="' + k + '"><i class="num">' + s + "</i><div><small>Seller" + (won ? " · won" : "") + '<u data-turnleft></u></small><b>' + esc(nameOf(pub, s, n)) + "</b></div>" +
            (O ? '<div class="m-move">' + (row && row.move ? "<b>" + esc(M.moveOf(V.cards, row.move).title) + "</b>" + (row.offer ? "<q>" + esc(row.offer) + "</q>" : "") : "<span>No move saved</span>") + "</div>" : "") + "</div>";
        }).join("") +
        (res ? '<div class="m-res"><div><small>' + (res.seller != null ? "Why it bought" : res.decided ? "Why it stayed" : "No decision saved") + "</small>" + (res.text ? "<q>" + esc(res.text) + "</q>" : "") + "</div>" +
               (res.seller != null && M.cardOf(V.cards, res.seller, n).lack ? "<div><small>The risk it took</small><b>" + esc(M.cardOf(V.cards, res.seller, n).lack) + "</b></div>" : "") + "</div>" : "") +
        "</div>";
    }).join("") + "</div>";
  }
  // "{buyers}" and "{sellers}" in a rule line become this game's group numbers: "1 and 2", "3 to 8"
  function span(a, b) { return a === b ? String(a) : b === a + 1 ? a + " and " + b : a + " to " + b; }
  function fill(text, pub) {
    var n = M.count(pub.game), B = M.buyers(n);
    return String(text).replace("{buyers}", span(1, B)).replace("{sellers}", span(B + 1, n));
  }
  V.briefing = function (pub) {
    return top("Every company in this game is invented", "Read your <em>card</em>", "Starts in") + board(pub) +
      '<ol class="m-rules">' + (V.cards.rules || []).map(function (r) { return "<li>" + esc(fill(r, pub)) + "</li>"; }).join("") + "</ol>";
  };
  // The title of the negotiation says where it is: which pitch, or the buyers' time. paintTurns keeps it current.
  function turnTitle(game, now) {
    var t = M.turn(game, now);
    if (!t) return game.phase === "open" ? "Negotiate. Buyers <em>decide</em>." : "Time is <em>up</em>";
    return t.decide ? "Buyers, <em>decide</em>" : t.of > 1 ? 'Pitch <em class="num">' + (t.k + 1) + "</em> of " + t.of : "Sellers, <em>pitch</em>";
  }
  V.paintTurns = function (el, game, now) {
    var h = el.querySelector("[data-turntitle]");
    if (!h || !game) return;
    var t = M.turn(game, now), title = turnTitle(game, now);
    if (h.getAttribute("data-shown") !== title) { h.innerHTML = title; h.setAttribute("data-shown", title); }
    el.querySelectorAll("[data-turn]").forEach(function (row) {
      var k = Number(row.getAttribute("data-turn")), on = !!t && !t.decide && k === t.k, left = row.querySelector("[data-turnleft]");
      row.classList.toggle("now", on);
      row.classList.toggle("done", !!t && (t.decide || k < t.k));
      if (left) left.textContent = on ? " · pitching now · " + ui.mmss(t.left) : "";
    });
  };
  V.open = function (pub) {
    var n = M.count(pub.game), groups = (pub.teams || []).length, title = turnTitle(pub.game, ui.now());
    return top("One seller at a time. Every seller saves one move.", '<span data-turntitle data-shown="' + esc(title) + '">' + title + "</span>", pub.game.phase === "open" ? "Time left" : "") + board(pub) +
      '<div class="m-count"><b class="num">' + Math.min(pub.wrote || 0, groups) + "</b> of " + plural(groups, "group") + (groups === 1 ? " has" : " have") + " saved: sellers a move, buyers a decision" + (pub.game.phase === "open" ? "" : " · time is up") + "</div>";
  };
  V.results = function (pub) {
    var n = M.count(pub.game), O = M.outcome(pub.teams, pub.results, n), used = O.moves.filter(function (m) { return m.n; });
    return top("What this room did", '<em class="num">' + O.bought + "</em> of " + plural(O.total, "buyer") + " bought", "") + board(pub, O) +
      '<div class="m-count">' + (used.length ? "Sellers who won, by move: " + used.map(function (m) { return esc(M.moveOf(V.cards, m.key).title) + ' <b class="num">' + m.won + "</b> of " + m.n; }).join(" · ")
                                            : "No seller saved a move.") + "</div>";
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
