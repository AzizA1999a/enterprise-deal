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
  function buyer(round) { return (V.cards.buyers || [])[round - 1] || { who: "Buyer " + round, title: "", worry: "" }; }
  function tag(k) { return (V.cards.tags || {})[k] || { title: k, sub: "" }; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : /ch$/.test(w) ? "es" : "s"); }
  function d1(n) { return n == null ? "–" : (Math.round(n * 10) / 10).toFixed(1); }

  // ---------- building blocks ----------
  // items: [{label, width (0..100), value, note, base, empty}]
  function bars(items, compact) {
    return '<div class="bars' + (compact === "tight" ? " compact tight" : compact ? " compact" : "") + '">' + items.map(function (it) {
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
  function buyerBlock(g, small) {
    var b = buyer(g.round);
    return '<div class="s-panel buyerbox' + (small ? " small" : "") + '"><div class="label">Buyer ' + g.round + " of " + g.rounds + " · " + esc(b.who) + (b.title ? ", " + esc(b.title) : "") +
      '</div><div class="quote">“' + esc(b.worry) + "”</div></div>";
  }
  // The table of teams, by votes.
  function leaderboard(rows, compact) {
    var top = rows.reduce(function (a, s) { return Math.max(a, s.votes); }, 0);
    return bars(rows.map(function (s) {
      return { label: s.place + ". Table " + s.no + " · " + s.name, width: top ? (s.votes / top) * 100 : 0, value: String(s.votes), note: s.votes === 1 ? "vote" : "votes", base: s.place !== 1 };
    }), rows.length > 5 ? "tight" : compact);
  }
  // Who is in which team: shown while people settle.
  function roster(pub) {
    var teams = (pub.teams || []).slice().sort(function (a, b) { return a.no - b.no; });
    return '<div class="teamgrid" style="grid-template-columns:repeat(' + Math.min(4, Math.max(2, Math.ceil(teams.length / 2))) + ',minmax(0,1fr))">' + teams.map(function (t) {
      var mates = pub.players.filter(function (p) { return p.team === t.no; });
      return '<div class="s-panel teamcard"><div class="no num">' + t.no + '</div><div class="nm">' + esc(t.name) + '</div><div class="mates">' +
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
    return '<div class="roundtop" style="grid-template-columns:1fr auto"><div><div class="label" style="font-size:1rem">' + (seated ? "Your table is one start-up" : "Find your team and sit together") + '</div><div class="s-h1">' + (seated ? "Your table is your team." : "Sit with your team.") + "</div></div>" +
      '<div style="text-align:right"><div class="label" style="font-size:0.9rem">First buyer in</div><div class="giant num" style="font-size:6rem" data-clock></div></div></div>' +
      roster(pub) + '<ol class="rules small" style="padding:0;margin:1.2rem 0 0">' + (V.cards.rules || []).map(function (r) { return "<li><span>" + esc(r) + "</span></li>"; }).join("") + "</ol>";
  };
  // Step 1: the buyer, the clock, and how many tables have a pitch.
  V.round = function (pub) {
    var g = pub.game, tags = (g.rules && g.rules.tags) || E.TAGS, n = (pub.teams || []).length;
    return '<div class="roundtop" style="grid-template-columns:1fr auto"><div><div class="label" style="font-size:1rem">Round ' + g.round + " of " + g.rounds + ' · write your pitch</div><div class="s-h1" style="font-size:3.2rem">One sentence to win this buyer.</div></div>' +
      '<div class="giant num" style="font-size:6.5rem" data-clock></div></div>' +
      buyerBlock(g) +
      '<div class="writefoot"><div class="taglegend">' + tags.map(function (k) { return '<div class="tg"><b>' + esc(tag(k).title) + "</b><span>" + esc(tag(k).sub) + "</span></div>"; }).join("") + "</div>" +
      counter(pub.wrote + " of " + n, "tables have a pitch") + "</div>";
  };
  // Step 2: every pitch, with no team on it, and the clock.
  V.vote = function (pub) {
    var g = pub.game, list = pub.ballot || [], voters = pub.players.filter(function (p) { return p.role; }).length;
    var cols = list.length <= 4 ? 2 : list.length <= 6 ? 3 : 4, size = list.length <= 4 ? "big" : list.length <= 6 ? "mid" : "small";
    return '<div class="roundtop" style="grid-template-columns:1fr auto auto"><div><div class="label" style="font-size:1rem">Round ' + g.round + " of " + g.rounds + " · you are the buyer now · " + esc(buyer(g.round).who) +
      '</div><div class="s-h2" style="font-size:1.9rem">“' + esc(buyer(g.round).worry) + "”</div></div>" +
      counter(pub.cast + " of " + voters, "have voted") + '<div class="giant num" style="font-size:6rem" data-clock></div></div>' +
      (list.length ? '<div class="pitchgrid ' + size + '" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))">' + list.map(function (p, i) {
        return '<div class="s-panel pitchcard"><div class="ltr num">' + String.fromCharCode(65 + i) + '</div><div class="tx">“' + esc(p.text) + "”</div></div>";
      }).join("") + "</div>" + '<div class="s-sub" style="text-align:center;margin-top:0.8rem;font-size:1.15rem">Vote on your phone for the best pitch that is not your own table\'s.</div>'
        : '<div style="flex:1;display:grid;place-items:center"><div class="s-panel"><div class="s-h2">No table wrote a pitch this round.</div></div></div>');
  };
  // Step 3: the votes, round by round; and at the end, the final table.
  V.reveal = function (pub) {
    var g = pub.game, r = g.round, last = g.phase === "locked", rows = pub.results || [], top = rows.filter(function (x) { return x.win; }), max = rows.length ? rows[0].votes : 0;
    return '<div class="s-cols" style="grid-template-columns:1.25fr 1fr;align-items:stretch;gap:2rem"><div style="display:flex;flex-direction:column;gap:1rem;min-height:0">' +
      '<div><div class="label" style="font-size:1rem">' + (last ? "The last buyer" : "Round " + r + " of " + g.rounds) + " · " + esc(buyer(r).who) + '</div><div class="s-h1" style="font-size:3rem">' + (top.length > 1 ? "A tie for the buyer's vote" : "The pitch that won the buyer") + "</div></div>" +
      (top.length ? top.slice(0, 2).map(function (x) {
        return '<div class="s-panel winbox"><div class="label">Table ' + x.team_no + " · " + esc(x.team_name) + " · " + plural(x.votes, "vote") + " · " + esc(tag(x.tag).title) + '</div><div class="quote">“' + esc(x.text) + "”</div></div>";
      }).join("") : '<div class="s-panel"><div class="s-h2">Nobody voted this round.</div></div>') +
      '<div class="s-panel" style="flex:1;min-height:0;overflow:hidden"><div class="label" style="font-size:0.95rem;margin-bottom:0.6rem">Every pitch this round</div>' +
      bars(rows.map(function (x) { return { label: "Table " + x.team_no + " · " + tag(x.tag).title, width: max ? (x.votes / max) * 100 : 0, value: String(x.votes), note: x.votes === 1 ? "vote" : "votes", base: !x.win }; }), rows.length > 4 ? "tight" : true) + "</div></div>" +
      '<div style="display:flex;flex-direction:column;gap:1rem;min-height:0"><div class="s-panel" style="flex:1;min-height:0;overflow:hidden"><div class="label" style="font-size:0.95rem;margin-bottom:0.6rem">' + (last ? "Final result · votes over " + g.rounds + " rounds" : "The tables so far") + "</div>" +
      leaderboard(pub.standings || [], true) + "</div>" +
      (last ? '<div class="s-panel next"><div class="s-h2">The game is over.</div><div class="s-sub">Which kind of pitch won this room? Next slide.</div></div>'
            : '<div class="s-panel next"><div class="row"><div><div class="label" style="font-size:0.9rem">Next</div><div class="s-h2">Buyer ' + (r + 1) + " of " + g.rounds + "</div></div>" +
              (g.ends_at ? '<div class="s-h1 num" data-clock></div>' : '<div class="s-sub">waiting for the host</div>') + "</div></div>") + "</div></div>";
  };
  V.closed = function (pub) { return V.reveal(pub); };
  V.stale = function () {
    return '<div style="flex:1;display:grid;place-items:center"><div class="s-panel" style="max-width:46rem"><div class="s-h2">This game needs a restart</div>' +
      '<p class="s-sub" style="margin-top:0.6rem">It was started from an out-of-date page. Reload the host panel, press Reset game, and start again.</p></div></div>';
  };
  // The live game slide: follows the phase to the end.
  V.game = function (pub, code) {
    if (E.stale(pub.game)) return V.stale();
    var p = pub.game.phase;
    return p === "lobby" ? V.lobby(pub, code) : p === "briefing" ? V.briefing(pub) : p === "open" ? V.round(pub) : p === "vote" ? V.vote(pub) : V.reveal(pub);
  };

  // ---------- results (st = B2B.stats.compute) ----------
  function tagBars(tags, field, compact) {
    var used = tags.filter(function (t) { return t.pitches; }), top = used.reduce(function (a, t) { return Math.max(a, t[field] || 0); }, 0);
    if (!used.length) return '<p class="muted">No pitches.</p>';
    return bars(used.slice().sort(function (a, b) { return (b[field] || 0) - (a[field] || 0); }).map(function (t) {
      var value = field === "share" || field === "used" ? pct(t[field]) : field === "perPitch" ? d1(t.perPitch) : String(t[field]);
      var note = field === "share" ? plural(t.votes, "vote") + " for " + plural(t.pitches, "pitch")
        : field === "used" ? plural(t.pitches, "pitch") : field === "perPitch" ? "from " + plural(t.pitches, "pitch") : "";
      return { label: t.title, width: top ? ((t[field] || 0) / top) * 100 : 0, value: value, note: note, base: t.key === "price" };
    }), compact);
  }
  function winnersList(st, compact) {
    return '<div class="winlist' + (compact ? " compact" : "") + '">' + st.rounds.map(function (b) {
      var w = b.winners[0];
      return '<div class="wl"><div class="label">' + esc(b.buyer.who) + (w ? " · table " + w.team_no + " · " + esc(tag(w.tag).title) + " · " + plural(w.votes, "vote") + (b.winners.length > 1 ? " (tied)" : "") : "") + "</div>" +
        (w ? "<p>“" + esc(w.text) + "”</p>" : '<p class="muted">No votes.</p>') + "</div>";
    }).join("") + "</div>";
  }

  V.quick = function (st, noHead) {
    var c = st.counts, lead = st.standings[0];
    return (noHead ? "" : '<div class="pagehead"><div class="s-h2">What just happened in this room</div><div class="s-sub num">' + plural(c.teams, "table") + " · " + plural(c.players, "player") + " · " + c.pitches + " pitches · " + plural(c.votes, "vote") + "</div></div>") +
      '<div class="s-cols" style="grid-template-columns:1fr 1.15fr;align-items:stretch;gap:2rem"><div class="s-panel" style="display:flex;flex-direction:column;min-height:0;gap:0.8rem">' +
      '<div class="label" style="font-size:1rem">Which kind of pitch won your votes</div>' + tagBars(st.tags, "share", false) +
      '<p class="muted" style="margin-top:auto">Share of all votes. You were the buyers: this is your own judgement, with no chances set by us.</p></div>' +
      '<div style="display:flex;flex-direction:column;gap:1rem;min-height:0">' +
      (lead ? '<div class="s-panel">' + stat("Table " + lead.no, esc(lead.name) + " won the room with " + plural(lead.votes, "vote") + ".") + "</div>" : "") +
      '<div class="s-panel" style="flex:1;min-height:0;overflow:hidden"><div class="label" style="font-size:1rem;margin-bottom:0.5rem">The pitch that won each buyer</div>' + winnersList(st, true) + "</div></div></div>";
  };

  V.panels = {
    tags: function (st) { return panel("Which kind of pitch won votes", tagBars(st.tags, "share", true), "Share of all votes in this room, by the label the table chose"); },
    used: function (st) { return panel("What the tables chose to say", tagBars(st.tags, "used", true), "Share of all pitches, by label"); },
    perpitch: function (st) { return panel("Votes per pitch", tagBars(st.tags, "perPitch", true), "Average votes one pitch of each kind drew"); },
    winners: function (st) { return panel("The pitch that won each buyer", winnersList(st, true), "As voted by this room"); },
    leaders: function (st) { return panel("The tables", leaderboard(st.standings, true), "Votes from the other tables, over " + st.counts.rounds + " rounds"); },
    price: function (st) {
      var p = st.price.price, r = st.price.rest;
      if (!p.pitches) return panel("Did anyone lead with price?", stat("0 of " + st.counts.pitches, "pitches in this room led with price."), "Pitches labelled \"Price\"");
      return panel("Did price win the buyer?", stat(d1(p.perPitch) + " vs " + d1(r.perPitch), "votes per pitch: the " + plural(p.pitches, "pitch") + " that led with price, against the " + r.pitches + " that led with something else."),
        "Pitches labelled \"Price\", as voted by this room");
    },
    best: function (st) {
      var b = st.best;
      return panel("The room's favourite pitch", b ? '<div class="quote small">“' + esc(b.text) + '”</div><p class="muted">Table ' + b.team_no + " · " + esc(tag(b.tag).title) + " · " + plural(b.votes, "vote") + "</p>" : '<p class="muted">No pitches.</p>', "Most votes in any round");
    }
  };
  // One panel per label: how the room judged the pitches that carried it.
  ["trust", "proof", "step", "partner"].forEach(function (k) {
    V.panels["tag_" + k] = function (st) {
      var t = st.tags.filter(function (x) { return x.key === k; })[0], title = "Pitches labelled “" + tag(k).title + "”";
      if (!t || !t.pitches) return panel(title, stat("0 of " + st.counts.pitches, "pitches in this room carried this label."), "As labelled by the tables");
      return panel(title, stat(d1(t.perPitch) + " vs " + d1(st.avgPerPitch), "votes per pitch: the " + plural(t.pitches, "pitch") + " with this label, against the average pitch in this room.") +
        (t.top ? '<div class="quote small" style="margin-top:0.7rem">“' + esc(t.top.text) + '”</div><p class="muted">The one the room liked best: table ' + t.top.team_no + ", " + plural(t.top.votes, "vote") + ".</p>" : ""),
        "As labelled by the tables and voted by this room");
    };
  });
  // One panel per buyer: which labels drew that buyer's votes.
  [0, 1, 2].forEach(function (i) {
    V.panels["buyer" + (i + 1)] = function (st) {
      var b = st.rounds[i];
      if (!b) return panel("Buyer " + (i + 1), '<p class="muted">Not played.</p>');
      var by = {}, top = 0;
      b.rows.forEach(function (x) { by[x.tag] = (by[x.tag] || 0) + x.votes; });
      Object.keys(by).forEach(function (k) { top = Math.max(top, by[k]); });
      var w = b.winners[0];
      return panel(b.buyer.who, '<div class="quote small">“' + esc(b.buyer.worry) + "”</div>" +
        bars(Object.keys(by).sort(function (a, c) { return by[c] - by[a]; }).map(function (k) { return { label: tag(k).title, width: top ? (by[k] / top) * 100 : 0, value: String(by[k]), note: by[k] === 1 ? "vote" : "votes", base: k === "price" }; }), true) +
        (w ? '<p class="muted" style="margin-top:0.5rem">Winner: table ' + w.team_no + ", “" + esc(w.text) + "”</p>" : ""), "What won this buyer's vote in this room");
    };
  });
  var Pn = V.panels;
  function head(title, n) { return '<div class="pagehead"><div class="s-h2">' + esc(title) + '</div><div class="s-sub num">' + n + " of 2</div></div>"; }
  V.full1 = function (st) { return head("Which kind of pitch won this room", 1) + '<div class="dash c4 even">' + Pn.tags(st) + Pn.used(st) + Pn.perpitch(st) + Pn.leaders(st) + "</div>"; };
  V.full2 = function (st) { return head("Buyer by buyer", 2) + '<div class="dash c3">' + Pn.buyer1(st) + Pn.buyer2(st) + Pn.buyer3(st) + "</div>"; };

  V.redraw = function (el, html) { el.innerHTML = html; };

  B2B.views = V;
})();
