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
  function doorName(d) { return V.cards.doors[d] || "Door " + (d + 1); }
  function moveName(k) { return (V.cards.moves[k] || {}).title || k; }
  function slotsOf(pub) { return (pub.game.rules && pub.game.rules.slots) || cfg.game.slots; }
  function giantIds(pub) { return (pub.game.rules && pub.game.rules.giants) || []; }

  // ---------- building blocks ----------
  function bench(key) {
    var b = V.bench[key];
    if (b && b.value) {
      return '<div class="bench filled"><span class="label">Real world</span><br><b>' + esc(b.value) + '</b><span class="src">' + esc(b.source || "") + "</span></div>";
    }
    return cfg.showEmptyBenchmarks === false ? "" : '<div class="bench">Real-world benchmark: to be added</div>';
  }
  // items: [{label, width (0..100), value, note, base, empty}]
  function bars(items, compact) {
    return '<div class="bars' + (compact ? " compact" : "") + '">' + items.map(function (it) {
      return '<div class="bar' + (it.base ? " base" : "") + (it.empty ? " empty" : "") + '" title="' + esc(it.label + ": " + it.value + (it.note ? " (" + it.note + ")" : "")) + '">' +
        '<div class="top"><span>' + esc(it.label) + '</span><span class="v num">' + esc(it.value) + (it.note ? "<small>" + esc(it.note) + "</small>" : "") + "</span></div>" +
        '<div class="track">' + (it.empty ? "" : '<div class="fill" style="width:' + Math.max(0, Math.min(100, it.width)) + '%"></div>') + "</div></div>";
    }).join("") + "</div>";
  }
  function rateBar(label, r, base, none) {
    return { label: label, width: r.pct || 0, value: r.n ? pct(r.pct) : none || "not tried", note: r.n ? r.won + " of " + r.n : "", base: !!base, empty: !r.n };
  }
  function moveBars(list, compact, baseKey) {
    return bars(list.filter(function (x) { return x.rate.n || x.key === "cold" || x.key === "intro"; })
      .sort(function (a, b) { return (b.rate.pct == null ? -1 : b.rate.pct) - (a.rate.pct == null ? -1 : a.rate.pct); })
      .map(function (x) { return rateBar(moveName(x.key), x.rate, x.key === (baseKey || "cold")); }), compact);
  }
  function panel(title, body, benchKey, sub) {
    return '<div class="s-panel"><h3>' + esc(title) + "</h3>" + (sub ? '<div class="muted">' + esc(sub) + "</div>" : "") + body + '<div class="grow"></div>' + (benchKey ? bench(benchKey) : "") + "</div>";
  }
  function stat(n, d) { return '<div class="stat"><div class="n num">' + esc(n) + '</div><div class="d">' + esc(d) + "</div></div>"; }
  function counter(n, label, cls) { return '<div class="s-panel counter' + (cls ? " " + cls : "") + '"><div class="n num">' + esc(n) + '</div><div class="label">' + esc(label) + "</div></div>"; }

  // The funnel: how many start-ups have opened each door.
  function funnelBars(f, compact) {
    var n = f.startups || 0;
    return bars([0, 1, 2, 3].map(function (d) {
      return { label: d === 3 ? "Got the executive's signature" : "Got past " + (d === 0 ? "the manager" : doorName(d).toLowerCase()), width: n ? (f.opened[d] / n) * 100 : 0,
               value: n ? pct((f.opened[d] / n) * 100) : "–", note: f.opened[d] + " of " + n, base: d === 3 };
    }), compact);
  }
  // The race: one lane per team, a cell for each of the four people. Works on public data.
  function giantName(id) { var g = (V.cards.giants || []).filter(function (x) { return x.id === id; })[0]; return g ? g.name : id || ""; }
  function race(pub, small) {
    var slots = slotsOf(pub), teams = (pub.teams || []).slice().sort(function (a, b) { return a.no - b.no; });
    return '<div class="race' + (small ? " small" : "") + '"><div class="lane hd"><span>Team</span>' + [0, 1, 2, 3].map(function (d) { return "<span>" + esc(doorName(d)) + "</span>"; }).join("") + "<span></span></div>" +
      teams.map(function (t) {
        var won = t.rank != null && t.rank <= slots, late = t.rank != null && !won;
        return '<div class="lane' + (won ? " won" : late ? " late" : "") + '"><span class="who"><b class="num">' + t.no + "</b> <b>" + esc(t.name) + '</b><small>' + (t.giant ? esc(giantName(t.giant)) : "choosing a company") + "</small></span>" +
          [0, 1, 2, 3].map(function (d) { return '<span class="st' + (d < t.progress ? " on" : d === t.progress && t.giant ? " now" : "") + '"></span>'; }).join("") +
          '<span class="end">' + (won ? "Signed" : late ? "Too late" : t.giant ? t.progress + " of 4" : "") + "</span></div>";
      }).join("") + "</div>";
  }
  // Who is in which team: shown while people find their seats.
  function roster(pub) {
    var teams = (pub.teams || []).slice().sort(function (a, b) { return a.no - b.no; });
    return '<div class="teamgrid" style="grid-template-columns:repeat(' + Math.min(4, Math.max(2, Math.ceil(teams.length / 2))) + ',minmax(0,1fr))">' + teams.map(function (t) {
      var mates = pub.players.filter(function (p) { return p.team === t.no; });
      return '<div class="s-panel teamcard"><div class="no num">' + t.no + '</div><div class="nm">' + esc(t.name) + '</div><div class="mates">' +
        mates.map(function (p) { return esc(p.name); }).join(" · ") + '</div><div class="tg">' + (t.giant ? "→ " + esc(giantName(t.giant)) : "choosing a company…") + "</div></div>";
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
    var chosen = (pub.teams || []).filter(function (t) { return t.giant; }).length, all = (pub.teams || []).length;
    var seated = pub.game.rules && pub.game.rules.split === "pick";
    return '<div class="roundtop"><div><div class="label" style="font-size:1rem">' + (seated ? "Read your job out loud · choose a company" : "Find your team · read your job · choose a company") + '</div><div class="s-h1">' + (seated ? "Your table is your team." : "Sit with your team.") + "</div></div>" +
      '<div class="s-sub num" style="text-align:right">' + chosen + " of " + all + " teams<br>have chosen a company</div>" +
      '<div style="text-align:right"><div class="label" style="font-size:0.9rem">Round 1 starts in</div><div class="giant num" style="font-size:6rem" data-clock></div></div></div>' +
      roster(pub) + '<ol class="rules small" style="padding:0;margin:1.2rem 0 0">' + V.cards.rules.map(function (r) { return "<li><span>" + esc(r) + "</span></li>"; }).join("") + "</ol>";
  };
  // A round in play: the clock and the race.
  V.round = function (pub) {
    var g = pub.game, R = g.rules, now = pub.moves.filter(function (m) { return m.round === g.round && m.success != null; });
    return '<div class="roundtop"><div><div class="label" style="font-size:1rem">Round ' + g.round + " of " + g.rounds + " · budget " + R.budget + ' per team</div><div class="s-h1" style="font-size:3.2rem">Get inside first.</div>' +
      '<div class="s-sub" style="font-size:1.05rem;margin-top:0.3rem">Each company signs only the first team to get all four yeses.</div></div>' +
      '<div class="counters" style="grid-template-columns:repeat(2,auto)">' + counter(now.filter(function (m) { return m.success; }).length, "doors opened this round") + counter(pub.intros.length, "introductions between teams") + "</div>" +
      '<div class="giant num" style="font-size:6.5rem" data-clock></div></div>' + race(pub, false);
  };
  // After a round: which moves worked, and how far the room has got.
  V.reveal = function (pub) {
    var g = pub.game, r = g.round, last = g.phase === "locked", slots = slotsOf(pub);
    var f = B2B.stats.funnel(pub.teams || [], slots), rates = B2B.stats.moveRates(pub.moves, last ? null : r);
    var signedNow = (pub.teams || []).filter(function (p) { return p.rank != null; });
    return '<div class="s-cols" style="grid-template-columns:1fr 1.15fr;align-items:stretch;gap:2rem"><div style="display:flex;flex-direction:column;gap:1rem;min-height:0">' +
      '<div><div class="label" style="font-size:1rem">' + (last ? "The game is over" : "Round " + r + " of " + g.rounds) + '</div><div class="s-h1" style="font-size:3.1rem">' + (last ? "What opened the doors" : "What worked this round") + "</div></div>" +
      '<div class="s-panel" style="flex:1;min-height:0">' + '<div class="label" style="font-size:0.95rem;margin-bottom:0.6rem">How often each move opened a door' + (last ? ", whole game" : "") + ' · chances set by us</div>' + moveBars(rates, false) + "</div>" +
      (last ? "" : '<div class="s-panel next"><div class="row"><div><div class="label" style="font-size:0.9rem">Next</div><div class="s-h2">Round ' + (r + 1) + " of " + g.rounds + "</div></div>" +
        (g.ends_at ? '<div class="s-h1 num" data-clock></div>' : '<div class="s-sub">waiting for the host</div>') + "</div></div>") + "</div>" +
      '<div style="display:flex;flex-direction:column;gap:1rem;min-height:0"><div class="s-panel"><div class="label" style="font-size:0.95rem;margin-bottom:0.5rem">How far the teams have got · ' + signedNow.length + " with every yes</div>" + funnelBars(f, true) + "</div>" +
      '<div class="s-panel" style="flex:1;min-height:0">' + race(pub, true) + "</div></div></div>";
  };
  V.closed = function (pub) { return V.reveal(pub); };
  // The live game slide: follows the phase to the end.
  V.stale = function () {
    return '<div style="flex:1;display:grid;place-items:center"><div class="s-panel" style="max-width:46rem"><div class="s-h2">This game needs a restart</div>' +
      '<p class="s-sub" style="margin-top:0.6rem">It was started from an out-of-date page. Reload the host panel, press Reset game, and start again.</p></div></div>';
  };
  V.game = function (pub, code) {
    if (E.stale(pub.game)) return V.stale();
    var p = pub.game.phase;
    return p === "lobby" ? V.lobby(pub, code) : p === "briefing" ? V.briefing(pub) : p === "open" ? V.round(pub) : V.reveal(pub);
  };

  // ---------- results ----------
  function signedPct(g) { return g.n ? pct(g.signed.pct) : "–"; }
  function groupBars(a, la, b, lb) {
    return bars([
      { label: la, width: a.signed.pct || 0, value: a.n ? pct(a.signed.pct) : "nobody", note: a.n ? a.signed.won + " of " + a.n : "", empty: !a.n },
      { label: lb, width: b.signed.pct || 0, value: b.n ? pct(b.signed.pct) : "nobody", note: b.n ? b.signed.won + " of " + b.n : "", base: true, empty: !b.n }
    ], true);
  }
  function d1(n) { return n == null ? "–" : (Math.round(n * 10) / 10).toFixed(1); }

  V.quick = function (st, noHead) {
    var f = st.funnel, n = st.network;
    return (noHead ? "" : '<div class="pagehead"><div class="s-h2">What just happened in this room</div><div class="s-sub num">' + st.counts.startups + " teams · " + st.counts.players + " players · " + st.counts.giants + (st.counts.giants === 1 ? " company · " : " companies · ") + st.counts.moves + " marketing moves</div></div>") +
      '<div class="s-cols" style="grid-template-columns:1.2fr 1fr;align-items:stretch;gap:2rem"><div class="s-panel" style="display:flex;flex-direction:column;min-height:0;gap:0.8rem">' +
      '<div class="label" style="font-size:1rem">How far the teams got</div>' + funnelBars(f, false) + "</div>" +
      '<div style="display:flex;flex-direction:column;gap:1rem;justify-content:center">' +
      '<div class="s-panel">' + stat((n.cold.n ? pct(n.cold.pct) : "–") + " vs " + (n.intro.n ? pct(n.intro.pct) : "–"), "A cold email opened the door, against an introduction. Chances set by us.") + "</div>" +
      '<div class="s-panel">' + (n.groups.yes.n && n.groups.no.n
        ? stat(signedPct(n.groups.yes) + " vs " + signedPct(n.groups.no), "of teams got every yes: those that used an introduction, against those that never did.")
        : stat(n.groups.yes.n + " of " + f.startups, "teams used an introduction. " + (n.groups.yes.n ? n.groups.yes.signed.won + " of them got every yes." : "Nobody traded one."))) + "</div>" +
      '<div class="s-panel">' + stat(f.winners + " of " + f.startups, "teams won a contract." + (f.signed > f.winners ? " " + (f.signed - f.winners) + " more got every yes, but too late:" : "") +
        " each company signed only the first team.") + "</div></div></div>";
  };

  V.panels = {
    funnel: function (st) { return panel("How far the teams got", funnelBars(st.funnel, true), "funnel", "Share of teams that opened each door"); },
    moves: function (st) { return panel("What opened doors", moveBars(st.moves, true), "moves", "How often each move worked. The chances were set by us."); },
    cold: function (st) {
      var c = st.network.cold;
      return panel("Cold outreach", stat(c.n ? pct(c.pct) : "–", c.n ? c.won + " of " + c.n + " cold emails opened a door. (A low chance, set by us.)" : "Nobody sent a cold email."), "cold");
    },
    network: function (st) {
      var n = st.network;
      return panel("Did an introduction change the result?", groupBars(n.groups.yes, "Used an introduction", n.groups.no, "Never did") +
        '<p class="muted" style="margin-top:0.5rem">' + n.given + " introductions went from one team to another, " + n.used + " were used. One opened the door " + (n.intro.n ? pct(n.intro.pct) : "–") +
        " of the time; a cold email, " + (n.cold.n ? pct(n.cold.pct) : "–") + ".</p>", "network", "Share of teams that got every yes");
    },
    content: function (st) {
      var c = st.content;
      return panel("Did a case study help?", groupBars(c.yes, "Published", c.no, "Did not") +
        '<p class="muted" style="margin-top:0.5rem">Doors opened on average: ' + d1(c.yes.doors) + " against " + d1(c.no.doors) + ".</p>", "content", "Share of teams that got every yes");
    },
    message: function (st) {
      var m = st.message;
      return panel("Did the right message matter?", groupBars(m.right, "Right message", m.wrong, "Wrong message") +
        '<p class="muted" style="margin-top:0.5rem">' + m.researched + (m.researched === 1 ? " team" : " teams") + " spent budget on research to find out.</p>", "message", "Led with what the company cares about most, or not: share of teams that got every yes");
    },
    targeting: function (st) {
      var t = st.targeting;
      return panel("Did it pay to go where you knew someone?", groupBars(t.yes, "A member knew someone there", t.no, "Nobody did") +
        '<p class="muted" style="margin-top:0.5rem">Doors opened on average: ' + d1(t.yes.doors) + " against " + d1(t.no.doors) + ".</p>", "targeting", "Share of teams that got every yes");
    },
    stuck: function (st) {
      var n = st.stuck.reduce(function (a, b) { return a + b; }, 0);
      return panel("Where campaigns ended", bars(st.stuck.map(function (x, d) {
        return { label: d === 0 ? "Never got past the first door" : d === 4 ? "Got the signature" : "Stopped at " + doorName(d).toLowerCase(), width: n ? (x / n) * 100 : 0, value: String(x), note: n ? pct((x / n) * 100) : "", base: d === 4 };
      }), true), "stuck", "Teams, by the last door they reached");
    },
    winners: function (st) {
      var w = st.winners;
      if (!w.n) return panel("What the winners did", '<p class="muted">No team got every yes in this game.</p>', "winners");
      return panel("What the teams with every yes did", bars(w.rows.map(function (r) {
        return { label: r.label, width: r.won.pct || 0, value: pct(r.won.pct), note: "the rest: " + (r.rest.n ? pct(r.rest.pct) : "–") };
      }), true), "winners", "Share of the " + w.n + " that got every yes, against the " + w.others + " that did not");
    },
    leaders: function (st) {
      function list(rows, name, val) {
        if (!rows.length) return '<p class="muted">Nobody.</p>';
        return '<ol class="leaders">' + rows.slice(0, 3).map(function (x) {
          return "<li><span>" + name(x) + '</span><span class="num">' + val(x) + "</span></li>";
        }).join("") + "</ol>";
      }
      return panel("Top of the room", '<div class="label" style="margin-top:0.2rem">Teams</div>' +
        list(st.leaders.startups, function (x) { return "<b>Team " + x.no + '</b> <span class="muted">' + esc(x.name) + "</span>"; }, function (x) { return x.points + " pts"; }) +
        '<div class="label" style="margin-top:0.5rem">Best-connected: teams they introduced that got every yes</div>' +
        list(st.leaders.connectors, function (x) { return "<b>" + esc(x.name) + '</b> <span class="muted">team ' + x.no + "</span>"; }, function (x) { return x.helped + " of " + x.gave; }), null);
    },
    giants: function (st) {
      return panel("Who went after whom", bars(st.giants.map(function (g) {
        return { label: g.name, width: st.counts.startups ? (g.startups / st.counts.startups) * 100 : 0, value: g.startups + (g.startups === 1 ? " team" : " teams"), note: g.winners.length ? "signed team " + g.winners[0].no : "signed nobody" };
      }), true), "giants", "Each company signed only the first team");
    }
  };
  // One panel per door: which moves worked on that person.
  ["manager", "security", "procurement", "executive"].forEach(function (key, d) {
    V.panels[key] = function (st) {
      return panel(["At the manager’s door", "At the security door", "At the procurement door", "At the executive’s door"][d], moveBars(st.doors[d], true), "door_" + key, "How often each move opened this door. The chances were set by us.");
    };
  });
  var Pn = V.panels;
  function head(title, n) { return '<div class="pagehead"><div class="s-h2">' + esc(title) + '</div><div class="s-sub num">' + n + " of 2</div></div>"; }
  V.full1 = function (st) { return head("What opened the doors", 1) + '<div class="dash c4 even">' + Pn.funnel(st) + Pn.moves(st) + Pn.network(st) + Pn.content(st) + "</div>"; };
  V.full2 = function (st) { return head("Who got in, and how", 2) + '<div class="dash c4 even">' + Pn.winners(st) + Pn.message(st) + Pn.targeting(st) + Pn.leaders(st) + "</div>"; };

  V.redraw = function (el, html) { el.innerHTML = html; };

  B2B.views = V;
})();
