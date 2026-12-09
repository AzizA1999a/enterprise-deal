/* The projector views of the game, as functions that return HTML.
   Used by screen.html (stand-alone projector) and by the slides (deck.html),
   so the live game looks identical in both. */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, cfg = window.B2B_CONFIG, E = B2B.engine;
  var esc = ui.esc, pct = ui.pct;
  var V = { cards: null, bench: {}, qr: {}, code: "" };

  V.init = function (cards, bench) { V.cards = cards; V.bench = bench || {}; };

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
  function caseOf(n) { return E.caseOf(V.cards, n) || { place: "", title: "Case " + n, story: "", ask: "", options: [], reveal: {} }; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : /(ch|s)$/.test(w) ? "es" : "s"); }
  function tablesText(list) { return !list.length ? "" : (list.length === 1 ? "table " : "tables ") + list.join(", "); }

  // ---------- building blocks ----------
  // items: [{label, width (0..100), value, note, base, empty}]
  function bars(items, compact) {
    return '<div class="bars' + (compact === "tighter" ? " compact tight tighter" : compact === "tight" ? " compact tight" : compact ? " compact" : "") + '">' + items.map(function (it) {
      return '<div class="bar' + (it.base ? " base" : "") + (it.empty ? " empty" : "") + '" title="' + esc(it.label + ": " + it.value + (it.note ? " (" + it.note + ")" : "")) + '">' +
        '<div class="top"><span>' + esc(it.label) + '</span><span class="v num">' + esc(it.value) + (it.note ? "<small>" + esc(it.note) + "</small>" : "") + "</span></div>" +
        '<div class="track">' + (it.empty ? "" : '<div class="fill" style="width:' + Math.max(0, Math.min(100, it.width)) + '%"></div>') + "</div></div>";
    }).join("") + "</div>";
  }
  function panel(title, body, sub) {
    return '<div class="s-panel"><h3>' + esc(title) + "</h3>" + (sub ? '<div class="muted">' + esc(sub) + "</div>" : "") + body + '<div class="grow"></div></div>';
  }
  function stat(n, d) { return '<div class="stat"><div class="n num">' + esc(n) + '</div><div class="d">' + esc(d) + "</div></div>"; }
  function counter(n, label, cls) { return '<div class="s-panel counter' + (cls ? " " + cls : "") + '"><div class="n num">' + esc(n) + '</div><div class="label">' + esc(label) + "</div></div>"; }
  // Who is in which team: shown while people settle.
  function roster(pub) {
    var teams = (pub.teams || []).slice().sort(function (a, b) { return a.no - b.no; });
    return '<div class="teamgrid" style="grid-template-columns:repeat(' + Math.min(4, Math.max(2, Math.ceil(teams.length / 2))) + ',minmax(0,1fr))">' + teams.map(function (t) {
      var mates = pub.players.filter(function (p) { return p.team === t.no; });
      return '<div class="s-panel teamcard"><div class="no num">' + t.no + '</div><div class="nm">' + plural(mates.length, "person").replace("persons", "people") + '</div><div class="mates">' +
        mates.map(function (p) { return esc(p.name); }).join(" · ") + "</div></div>";
    }).join("") + "</div>";
  }

  // ---------- game phases ----------
  // While people join: how many have tapped each table number.
  function tables(pub) {
    var n = E.setupOf(pub.game).teams, counts = pub.game.tables || {}, picked = 0, html = "";
    for (var i = 1; i <= n; i++) { var c = counts[i] || 0; picked += c; html += '<div class="tb' + (c ? "" : " empty") + '"><span class="no num">' + i + '</span><span class="ct num">' + c + "</span></div>"; }
    return '<div><div class="label" style="font-size:1rem;margin-bottom:0.5rem">Then tap your table number · ' + picked + " of " + pub.players.length + ' have</div><div class="tables">' + html + "</div></div>";
  }
  V.lobby = function (pub, code) {
    var url = V.joinUrl(code), local = B2B.mode === "local";
    return '<div class="s-cols"><div style="display:grid;place-items:center">' +
      (local ? '<div class="s-panel" style="max-width:28rem"><div class="s-h2">Offline demo</div><p class="s-sub" style="margin-top:0.6rem">Phones cannot join in this mode. Add simulated players from the host controls.</p></div>'
             : '<div class="qr">' + (qrSvg(url) || '<div class="s-h2">' + esc(url) + "</div>") + "</div>") +
      '</div><div style="display:flex;flex-direction:column;gap:1.1rem;min-height:0;height:100%;justify-content:center">' +
      '<div><div class="label" style="font-size:1rem">Join on your phone</div><div class="s-h1">Scan to play</div></div>' +
      (local ? "" : '<div><div class="joinurl">' + esc(url.replace(/^https?:\/\//, "")) + '</div><div class="s-sub">Game code <span class="code">' + esc(code) + "</span></div></div>") +
      '<div class="s-h2"><span class="num" style="font-size:4.5rem;color:var(--accent);text-shadow:0.2rem 0.2rem 0 var(--ink)">' + pub.players.length + "</span> joined</div>" +
      (E.setupOf(pub.game).split === "pick" ? tables(pub)
        : '<div class="names" style="max-height:14rem">' + pub.players.slice().reverse().map(function (p) { return '<span class="chip plain">' + esc(p.name) + "</span>"; }).join("") + "</div>") + "</div></div>";
  };
  V.briefing = function (pub) {
    var seated = pub.game.rules && pub.game.rules.split === "pick";
    return '<div class="roundtop" style="grid-template-columns:1fr auto"><div><div class="label" style="font-size:1rem">' + (seated ? "Your table decides together" : "Find your team and sit together") + '</div><div class="s-h1">' + (seated ? "Your table is your team." : "Sit with your team.") + "</div></div>" +
      '<div style="text-align:right"><div class="label" style="font-size:0.9rem;margin-bottom:0.35rem">First case in</div><div class="giant num" style="font-size:6rem" data-clock></div></div></div>' +
      roster(pub) + '<ol class="rules small" style="padding:0;margin:1.2rem 0 0">' + (V.cards.rules || []).map(function (r) { return "<li><span>" + esc(r) + "</span></li>"; }).join("") + "</ol>";
  };

  // ---------- one case ----------
  function caseLabel(g, n, what) {
    var c = caseOf(n), total = g ? g.rounds : (V.cards.cases || []).length;
    return '<div class="label" style="font-size:1rem">Case ' + n + " of " + total + (c.place ? " · " + esc(c.place) : "") + " · " + esc(what) + "</div>";
  }
  function optionCards(c) {
    return '<div class="optgrid" style="grid-template-columns:repeat(' + Math.max(2, c.options.length) + ',minmax(0,1fr))">' + c.options.map(function (o, i) {
      return '<div class="tg"><i class="num">' + (i + 1) + "</i><b>" + esc(o.title) + "</b><span>" + esc(o.sub || "") + "</span></div>";
    }).join("") + "</div>";
  }
  // How the room split: one bar per option, with the tables that chose it.
  function splitBars(c, rows, compact) {
    var sp = E.split(c, rows), top = sp.reduce(function (a, o) { return Math.max(a, o.n); }, 0);
    return bars(sp.map(function (o) { return { label: o.title, width: top ? (o.n / top) * 100 : 0, value: String(o.n), note: tablesText(o.tables), empty: !o.n }; }), compact);
  }
  function reasonList(c, rows) {
    return '<div class="reasons' + (rows.length > 6 ? " many" : rows.length > 4 ? " some" : "") + '">' + rows.slice().sort(function (x, y) { return x.team_no - y.team_no; }).map(function (r) {
      return '<div class="rs"><b class="num">' + r.team_no + "</b><p><small>" + esc(E.optionOf(c, r.tag).title) + "</small>“" + esc(r.text) + "”</p></div>";
    }).join("") + "</div>";
  }
  function centered(html) { return '<div style="flex:1;display:grid;place-items:center">' + html + "</div>"; }

  // Step 1: the case with its name hidden, the choices, the clock, and how many tables have answered.
  V.caseWrite = function (pub, n) {
    var g = pub.game, c = caseOf(n), teams = (pub.teams || []).length;
    return '<div class="roundtop" style="grid-template-columns:1fr auto"><div>' + caseLabel(g, n, "a real company, name hidden") +
      '<div class="s-h1" style="font-size:2.9rem;margin-top:0.3rem">' + esc(c.title) + '</div></div><div style="text-align:right"><div class="giant num" style="font-size:5.6rem;line-height:0.95" data-clock></div><div class="label" style="margin-top:0.85rem"><b class="num">' + pub.wrote + " of " + teams + '</b> tables have answered</div></div></div>' +
      '<div class="s-panel casebox"><div class="story">' + esc(c.story) + '</div><div class="ask">' + esc(c.ask) + "</div></div>" +
      '<div style="margin-top:1.1rem">' + optionCards(c) + "</div>";
  };
  // Step 2: how the room split, every table's reason, and two tables that chose differently.
  V.caseSplit = function (pub, n, rows) {
    var g = pub.game, c = caseOf(n), two = E.pair(c, rows);
    if (!rows.length) return centered('<div class="s-panel"><div class="s-h2">No table answered this case.</div></div>');
    var nos = two.map(function (r) { return r.team_no; }).sort(function (x, y) { return x - y; });
    var talk = two.length ? '<div class="label">Tables ' + nos[0] + " and " + nos[1] + ' chose differently</div><div class="q">Why?</div>'
                          : '<div class="label">Every table chose the same</div><div class="q">What would have to change for you to choose differently?</div>';
    return '<div class="roundtop" style="grid-template-columns:1fr auto;margin-bottom:0.9rem"><div>' + caseLabel(g, n, "how the tables split") +
      '<div class="s-h1" style="font-size:2.7rem;margin-top:0.3rem">' + esc(c.ask) + '</div></div><div class="nowin">Tell us why<br>you chose it.</div></div>' +
      '<div class="s-cols" style="grid-template-columns:1fr 1.2fr;align-items:stretch;gap:1.6rem"><div style="display:flex;flex-direction:column;gap:1rem;min-height:0">' +
      '<div class="s-panel">' + splitBars(c, rows, true) + "</div>" +
      '<div class="s-panel next talk">' + talk + (c.talk ? '<div class="s-sub">' + esc(c.talk) + "</div>" : "") + "</div></div>" +
      '<div class="s-panel" style="min-height:0;overflow:hidden"><div class="label" style="font-size:0.95rem;margin-bottom:0.5rem">In each table\'s words</div>' + reasonList(c, rows) + "</div></div>";
  };
  // Step 3: what the company really did, with its source. Beside it: what this room chose (when there is a room).
  // Real photos for a case's reveal (reveal.pics in data/cards.json): one or two pictures with a caption and a credit.
  function casePics(R) {
    var pics = ((R && R.pics) || []).filter(function (x) { return x && x.src; });
    if (!pics.length) return "";
    return '<div class="rv-ph n' + pics.length + '">' + pics.map(function (x) {
      return '<figure><img src="' + esc(x.src) + '" alt="' + esc(x.cap || "") + '"' + (x.pos ? ' style="object-position:' + esc(x.pos) + '"' : "") + "><figcaption>" + esc(x.cap || "") + (x.by ? "<small>Photo: " + esc(x.by) + "</small>" : "") + "</figcaption></figure>";
    }).join("") + "</div>";
  }
  // What really happened: the name, two or three big figures (reveal.beats), the takeaway, and a large photo down the right side.
  // rows: the tables' answers, when there is a room. A case without beats falls back to its two sentences.
  function reveal(g, n, rows, what) {
    var c = caseOf(n), R = c.reveal || {};
    var beats = (R.beats && R.beats.length) ? R.beats : [{ big: "", t: R.did || "" }, { big: "", t: R.then || "" }];
    var votes = "";
    if (rows && rows.length) {
      var sp = E.split(c, rows), top = sp.reduce(function (a, o) { return Math.max(a, o.n); }, 0);
      votes = '<div class="rv-votes"><div class="label">What the tables chose</div><div class="vrow">' + sp.map(function (o) {
        return '<div class="vt' + (o.n && o.n === top ? " top" : "") + (o.n ? "" : " zero") + '"><b class="num">' + o.n + "</b><span>" + esc(o.title) + "</span>" + (o.n ? "<i>" + esc(tablesText(o.tables)) + "</i>" : "") + "</div>";
      }).join("") + "</div></div>";
    }
    return '<div class="rv"><div class="rv-tx">' +
      "<div>" + caseLabel(g, n, what) + '<div class="rv-h">This was ' + esc(R.who || "") + "</div></div>" +
      '<div class="rv-beats">' + beats.map(function (b) { return '<div class="bt' + (b.big ? "" : " plain") + '">' + (b.big ? '<b class="num">' + esc(b.big) + "</b>" : "") + "<span>" + esc(b.t) + "</span></div>"; }).join("") + "</div>" +
      '<div class="rv-take"><div class="label">What we take from it</div><div class="q">' + esc(R.lesson || "") + "</div></div>" +
      votes + '<div class="d-src">Source: ' + esc(R.src || "") + "</div></div>" + casePics(R) + "</div>";
  }
  V.caseTruth = function (pub, n, rows) {
    return reveal(pub ? pub.game : null, n, rows, "what really happened");
  };
  // Before a later case opens. The cases are spread over the talk, and in between the phones were in the other game
  // (sellers and buyers): the code to scan again brings every phone back to this game, at the table it had.
  V.caseReady = function (pub, n, note, code) {
    var g = pub.game, url = V.joinUrl(code || V.code), local = B2B.mode === "local";
    return '<div class="s-cols"><div style="display:grid;place-items:center">' +
      (local ? '<div class="s-panel" style="max-width:28rem"><div class="s-h2">Offline demo</div><p class="s-sub" style="margin-top:0.6rem">Phones cannot join in this mode.</p></div>'
             : '<div class="qr">' + (qrSvg(url) || '<div class="s-h2">' + esc(url) + "</div>") + "</div>") +
      '</div><div style="display:flex;flex-direction:column;gap:1.1rem;min-height:0;height:100%;justify-content:center">' +
      "<div>" + caseLabel(g, n, "a real company, name hidden") + '<div class="s-h1" style="margin-top:0.5rem">Scan to come back</div></div>' +
      (local ? "" : '<div><div class="joinurl">' + esc(url.replace(/^https?:\/\//, "")) + '</div><div class="s-sub">Game code <span class="code">' + esc(code || V.code) + "</span></div></div>") +
      '<div class="s-sub" style="font-size:1.6rem">' + esc(note || "Same tables. The case opens on your phone.") + "</div></div></div>";
  };
  // No game is running: the case with its choices, then one click turns the slide into what really happened.
  V.caseCold = function (n) {
    var c = caseOf(n);
    return '<div class="cq">' + "<div>" + caseLabel(null, n, "a real company, name hidden") + '<div class="s-h1" style="font-size:2.9rem;margin-top:0.3rem">' + esc(c.title) + "</div></div>" +
      '<div class="s-panel casebox"><div class="story">' + esc(c.story) + '</div><div class="ask">' + esc(c.ask) + "</div></div>" +
      optionCards(c) + "</div>" +
      '<div class="step ca">' + reveal(null, n, null, "what really happened") + "</div>";
  };

  V.stale = function () {
    return centered('<div class="s-panel" style="max-width:46rem"><div class="s-h2">This game needs a restart</div>' +
      '<p class="s-sub" style="margin-top:0.6rem">It was started from an out-of-date page. Reload the host panel, press Reset game, and start again.</p></div>');
  };
  // The live view. n: which case this slide is for (the stand-alone projector follows the game: leave it out).
  // rowsOf(k): the answers of an earlier case, when the page has them (the slides do, from the host or a saved game).
  V.game = function (pub, code, n, rowsOf) {
    if (E.stale(pub.game)) return V.stale();
    var g = pub.game, p = g.phase, step = E.caseStep(g);
    if (!n) n = Math.max(1, g.round);
    if (p === "lobby") return n === 1 ? V.lobby(pub, code) : V.caseReady(pub, n, "This case comes after case " + (n - 1) + ".", code);
    if (n > g.rounds) return V.caseReady(pub, n, "This game has " + plural(g.rounds, "case") + ".", code);
    if (p === "briefing") return n === 1 ? V.briefing(pub) : V.caseReady(pub, n, "This case comes after case " + (n - 1) + ".", code);
    if (n > g.round) return V.caseReady(pub, n, n > g.round + 1 || E.caseStep(g) !== "truth" ? "Case " + (n - 1) + " is not finished yet." : "", code);
    if (n < g.round) return V.caseTruth(pub, n, rowsOf ? rowsOf(n) : null);
    if (step === "write") return p === "open" ? V.caseWrite(pub, n) : centered('<div class="s-h2">Collecting the answers…</div>');
    return step === "split" ? V.caseSplit(pub, n, pub.results || []) : V.caseTruth(pub, n, pub.results || []);
  };

  // ---------- "Your answers" panels for the slides (st = B2B.stats.compute). Each returns "" when it has nothing yet. ----------
  function quotes(rows, max) {
    return rows.slice(0, max).map(function (r) {
      return '<div class="quote small" style="margin-top:0.6rem">“' + esc(r.text) + '”</div><p class="muted">Table ' + r.team_no + " · case " + r.round + " · chose “" + esc(r.option) + "”</p>";
    }).join("");
  }
  V.panels = {
    // One line per case for the closing slide.
    recap: function (st) {
      if (!st.cases.length) return "";
      return '<div class="echoline">' + st.cases.map(function (k) {
        var who = (k.c.reveal || {}).name || "case " + k.round;
        return "<span><b>" + esc(who) + ":</b> " + (k.top ? "you leaned to “" + esc(k.top.title) + "” (" + k.top.n + " of " + k.rows.length + ")" : "no answers") + "</span>";
      }).join(" ") + "</div>";
    }
  };
  [1, 2].forEach(function (n) {
    // How this room split on case n.
    V.panels["case" + n] = function (st) {
      var k = st.cases[n - 1];
      return !k || !k.rows.length ? "" : panel("Case " + n + " · " + k.c.ask, splitBars(k.c, k.rows, true), "What your " + plural(k.rows.length, "table") + " chose");
    };
    // What this room wrote on case n.
    V.panels["reasons" + n] = function (st) {
      var k = st.cases[n - 1];
      if (!k || !k.rows.length) return "";
      // One reason for each move the room chose (the lowest table number that chose it), four at most:
      // few enough to read from the back of the room. The case slide itself still shows every table's reason.
      var seen = {}, pick = k.rows.slice().sort(function (x, y) { return x.team_no - y.team_no; }).filter(function (r) { if (seen[r.tag]) return false; seen[r.tag] = 1; return true; }).slice(0, 4);
      return panel("Case " + n + " · in your own words", reasonList(k.c, pick), "One reason per move, four at most");
    };
  });
  // One panel per way in (and price): the answers in this room that reached for it.
  E.WAYS.forEach(function (key) {
    V.panels["way_" + key] = function (st) {
      var w = st.ways[key], title = key === "price" ? "The tables that chose a low price" : "The tables that chose this";
      if (!st.cases.length) return "";
      if (!w.rows.length) return panel(title, stat("0 of " + st.counts.answers, "answers so far."));
      return panel(title, '<p class="muted" style="margin-top:0.3rem">' + w.rows.length + " of " + st.counts.answers + " answers so far.</p>" + quotes(w.rows, 2));
    };
  });

  // The same per way, as one line for the four-ways slides: how many answers, then one reason in a table's own words.
  E.WAYS.forEach(function (key) {
    V.panels["wayline_" + key] = function (st) {
      var w = st.ways[key], r = w.rows[0];
      if (!st.cases.length) return "";
      return '<div class="d-roomline"><div class="c"><b>' + w.rows.length + " of " + st.counts.answers + "</b><small>answers so far</small></div>" +
        (r ? '<div class="q"><span>\u201c' + esc(r.text) + '\u201d</span><small>Table ' + r.team_no + " \u00b7 case " + r.round + " \u00b7 chose \u201c" + esc(r.option) + "\u201d</small></div>"
           : '<div class="q none"><span>No table reached for this one.</span></div>') + "</div>";
    };
  });

  V.redraw = function (el, html) { el.innerHTML = html; };

  B2B.views = V;
})();
