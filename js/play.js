/* The player's phone. The class is split into teams (tables); each team is one start-up.
   Each round has four steps, and a phone shows the one that is on:
     write   the buyer and their worry; the team writes one sentence and picks its label (any member can save it)
     defend  each table in turn reads its pitch out loud and says why it should win
     vote    every pitch of the round; the player votes for the best one that is not their own table's
     result  who got this buyer's yes, how the team did, and the table of teams; it stays until the host moves on */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, E = B2B.engine, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store;
  var esc = ui.esc;
  var app = document.getElementById("app"), toastEl = document.getElementById("toast");

  // draft: what this player has typed and picked for the current round, before it is saved
  var S = { code: "", token: "", st: undefined, cards: null, busy: false, key: "", draft: { round: 0, text: "", tag: "", dirty: false } };
  S.code = (ui.qs("g") || store.getItem("b2bsim.lastcode") || "").toUpperCase().replace(/[^A-Z]/g, "");
  var refresh = function () {};

  function setCode(code) {
    S.code = code;
    store.setItem("b2bsim.lastcode", code);
    S.token = store.getItem("b2bsim.token." + code);
    if (!S.token) { S.token = B2B.uid(); store.setItem("b2bsim.token." + code, S.token); }
  }

  // ---------- small helpers ----------
  function buyer(round) { return (S.cards.buyers || [])[round - 1] || { who: "Buyer " + round, title: "", worry: "" }; }
  function tag(k) { return (S.cards.tags || {})[k] || { title: k, sub: "" }; }
  function limit(st) { return (st.game.rules && st.game.rules.limit) || cfg.game.limit; }
  function byTable(st) { var g = st.game; return (g.rules ? g.rules.split : E.setupOf(g).split) === "pick"; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function header(sub, title, clockLabel) {
    return '<header class="top"><div class="row"><div><div class="label">' + esc(sub) + "</div><h1>" + esc(title) + "</h1></div>" +
      (clockLabel ? '<div style="text-align:right"><div class="label">' + esc(clockLabel) + '</div><div class="clock num" data-clock></div></div>' : "") +
      "</div></header>";
  }
  function buyerCard(st, small) {
    var g = st.game, b = buyer(g.round);
    return '<div class="card buyer' + (small ? " small" : "") + '"><div class="label">Buyer ' + g.round + " of " + g.rounds + " · " + esc(b.who) + (b.title ? ", " + esc(b.title) : "") +
      '</div><div class="quote">“' + esc(b.worry) + "”</div></div>";
  }
  function standingsTable(st) {
    if (!st.standings.length) return "";
    return '<div class="card stack"><div class="label">' + (st.game.phase === "locked" ? "The final table" : "The tables so far") + '</div><table class="breakdown">' + st.standings.map(function (s) {
      return "<tr" + (s.no === st.team.no ? ' class="me"' : "") + "><td>" + s.place + ". Table " + s.no + ' <span class="muted">' + esc(s.name) + "</span></td><td>" + s.wins + " yes · " + plural(s.votes, "vote") + "</td></tr>";
    }).join("") + "</table></div>";
  }

  // ---------- before round 1 ----------
  function briefing(st) {
    var T = st.team;
    return '<div class="badge seller"><div class="strip">Your table</div><div class="desk" style="border:0;margin:6px 14px"><div class="d num">' + T.no +
      '</div><div class="bigname">' + esc(T.name) + '</div><p class="muted">' + esc(T.tagline) + "</p></div></div>" +
      '<div class="banner paused" style="margin:0 0 14px;border-radius:14px">' + (byTable(st) ? "Your table is one start-up: " + esc(T.name) + "." : "Go and sit with team " + T.no + ". Hold this screen up so they can find you.") + "</div>" +
      '<div class="card stack"><div class="label">How it works</div><ol class="howto">' + (S.cards.rules || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ol></div>" +
      '<div class="card stack"><div class="label">At your table</div><p>' + st.mates.map(function (m) { return esc(m.name) + (m.id === st.me.id ? ' <span class="muted">(you)</span>' : ""); }).join(" · ") + "</p></div>";
  }

  // ---------- step 1: write ----------
  function writing(st) {
    var d = S.draft, max = limit(st), p = st.pitch, tags = (st.game.rules && st.game.rules.tags) || E.TAGS;
    var same = p && p.text === E.cleanPitch(d.text, max) && p.tag === d.tag;
    var html = buyerCard(st) +
      '<div class="label" style="margin:16px 0 8px">Your table\'s answer · one sentence</div>' +
      '<textarea class="field pitch" id="pitchText" rows="3" maxlength="' + max + '" placeholder="Write one sentence that answers this worry">' + esc(d.text) + "</textarea>" +
      '<div class="muted" style="text-align:right;font-size:0.85em" id="pitchCount">' + d.text.length + " / " + max + "</div>" +
      '<div class="label" style="margin:10px 0 8px">What kind of answer is it?</div><div class="tagrow">' + tags.map(function (k) {
        return '<button class="tagbtn' + (d.tag === k ? " on" : "") + '" data-act="tag" data-id="' + k + '"><b>' + esc(tag(k).title) + "</b><span>" + esc(tag(k).sub) + "</span></button>";
      }).join("") + "</div>" +
      '<button class="btn primary block" id="saveBtn" data-act="save" style="margin-top:14px"' + (S.busy || !d.text.trim() || !d.tag || same ? " disabled" : "") + ">" + (p ? (same ? "Saved" : "Save the change") : "Save our pitch") + "</button>";
    html += p ? '<div class="card result ok" style="margin-top:14px"><div class="label">Your table\'s pitch right now' + (p.by_name ? " · saved by " + esc(p.by_name) : "") + "</div><p>“" + esc(p.text) + "”</p>" +
                '<p class="muted" style="font-weight:400">Label: ' + esc(tag(p.tag).title) + ". Anyone at your table can change it until the clock runs out.</p></div>"
              : '<p class="muted" style="margin-top:12px;text-align:center">Talk first. One phone types; the last pitch saved is your table\'s pitch.</p>';
    return html;
  }

  // ---------- step 2: defend it out loud ----------
  function defending(st) {
    var list = st.ballot, mine = list.filter(function (b) { return b.own; })[0];
    var html = buyerCard(st, true) + '<div class="label" style="margin:14px 0 8px">Each table defends its pitch out loud · listen as the buyer</div>';
    if (!list.length) return html + '<div class="card note"><p>No table has a pitch this round.</p></div>';
    html += '<div data-speakers="' + list.length + '">' + list.map(function (b, i) {
      return '<div class="card spk' + (b.own ? " own" : "") + '" data-speaker="' + i + '"><div class="row"><div class="label">Table ' + b.team_no + " · " + esc(b.team_name) + (b.own ? " · your table" : "") +
        '</div><div class="slot num" data-slot></div></div><p>“' + esc(b.text) + "”</p>" +
        (b.own ? '<p class="cue">Your table is up. One of you reads it out loud and says why it wins.</p>' : "") + "</div>";
    }).join("") + "</div>";
    return html + (mine ? "" : '<p class="muted" style="text-align:center;margin-top:10px">Your table has no pitch this round, so it does not speak.</p>');
  }

  // ---------- step 3: vote ----------
  function voting(st) {
    var others = st.ballot.filter(function (b) { return !b.own; });
    var html = buyerCard(st, true) + '<div class="label" style="margin:14px 0 8px">You are the buyer now · which pitch wins you over?</div>';
    if (!others.length) html += '<div class="card note"><p>No other table has a pitch this round, so there is nothing to vote for.</p></div>';
    html += st.ballot.map(function (b) {
      var on = st.voted === b.id;
      return '<button class="option tall ballot' + (on ? " on" : "") + '" data-act="vote" data-id="' + esc(b.id) + '"' + (b.own || S.busy ? " disabled" : "") + '><span class="box">' + (on ? "✓" : "") +
        '</span><span style="flex:1"><span class="label">Table ' + b.team_no + (b.own ? " · your own table" : "") + "</span><br>“" + esc(b.text) + "”</span></button>";
    }).join("");
    if (others.length) html += '<p class="muted" style="text-align:center;margin-top:12px">' + (st.voted ? "Voted. You can change it until the clock runs out." : "Tap one. You cannot vote for your own table.") + "</p>";
    return html;
  }

  // ---------- step 4: the result of the round, and the end ----------
  function result(st) {
    var g = st.game, final = g.phase === "locked", rows = st.results, mine = rows.filter(function (r) { return r.own; })[0], top = rows.filter(function (r) { return r.win; });
    var me = st.standings.filter(function (s) { return s.no === st.team.no; })[0], lead = st.standings.filter(function (s) { return s.place === 1; }), b = buyer(g.round), html = "";
    var company = S.cards.company || "the company";
    if (final && me) {
      html += '<div class="card stack" style="text-align:center"><div class="label">Final result · table ' + st.team.no + '</div><div class="bigname">' +
        (me.place === 1 ? (lead.length > 1 ? "Your table shares the contract with " + esc(company) + "." : "Your table signed " + esc(company) + ".")
                        : "Table " + lead.map(function (s) { return s.no; }).join(" and ") + " signed " + esc(company) + ".") +
        '</div><div class="points num">' + me.wins + '</div><div class="label">of ' + g.rounds + " buyers said yes to your table · " + plural(me.votes, "vote") + "</div></div>";
    }
    html += '<div class="card stack"><div class="label">' + (final ? "The last buyer" : "Buyer " + g.round + " of " + g.rounds) + " · " + esc(b.who) + "</div>" +
      (top.length ? top.map(function (r) {
        return '<div class="winner"><div class="label">' + (r.own ? esc(b.who) + " says yes to your table" : esc(b.who) + " says yes to table " + r.team_no) + " · " + plural(r.votes, "vote") + " · " + esc(tag(r.tag).title) + "</div><p>“" + esc(r.text) + "”</p></div>";
      }).join("") : "<p>Nobody voted, so this buyer said yes to nobody.</p>") +
      (mine ? (mine.win ? "" : "<p>Your table's pitch got <b>" + plural(mine.votes, "vote") + "</b>.</p>") : st.pitch && st.pitch.hidden ? '<p class="muted">Your table\'s pitch was taken off the screen by the host.</p>' : '<p class="muted">Your table did not pitch this round.</p>') + "</div>";
    if (!final && b.ask) html += '<div class="card note"><div class="label">Talk about it</div><p><b>' + esc(b.ask) + '</b></p><p class="muted">The next buyer appears when the presenter moves on.</p></div>';
    html += standingsTable(st);
    if (final) html += '<div class="card note" style="text-align:center"><div class="bigname">Eyes on the big screen.</div><p>Which kind of pitch won this room over?</p></div>';
    var sit = S.cards.situations || [], mineSit = final && sit.length ? sit[(st.team.no - 1) % sit.length] : null;
    if (mineSit) html += '<div class="card stack"><div class="label">For the group task later · table ' + st.team.no + "'s card</div><p><b>You have:</b> " + esc(mineSit.has) + "</p><p><b>You lack:</b> " + esc(mineSit.lacks) + "</p></div>";
    return html;
  }

  // "Which table are you sitting at?" Before Start: every table the host set up. After Start (a late joiner): the teams that exist.
  function tablePicker(st) {
    var g = st.game, me = st.me, lobby = g.phase === "lobby", n = E.setupOf(g).teams, counts = g.tables || {};
    var options = lobby ? Array.apply(null, { length: n }).map(function (_, i) { return { no: i + 1, name: "" }; }) : st.teams;
    var mine = options.some(function (o) { return o.no === me.pick; }) ? me.pick : null;
    return '<div class="hero" style="padding-bottom:10px"><div class="label">You are in, ' + esc(me.name) + '</div><h1 style="font-size:2em">Which table are you sitting at?</h1><p class="muted">' +
      (lobby ? "Your table is your team. The presenter tells you its number." : "The game has started. Tap the team you are sitting with.") + "</p></div>" +
      '<div class="tablegrid">' + options.map(function (o) {
        return '<button class="tablebtn' + (mine === o.no ? " on" : "") + '" data-act="table" data-id="' + o.no + '"' + (S.busy ? " disabled" : "") + '><span class="n num">' + o.no + "</span>" +
          '<span class="c">' + (o.name ? esc(o.name) : (counts[o.no] || 0) + " here") + "</span></button>";
      }).join("") + "</div>" +
      '<p class="muted" style="text-align:center;margin-top:14px">' + (mine ? (lobby ? "You are at table " + mine + ". You can change it until the game starts. Keep this page open." : "Joining team " + mine + "…") : "Tap a number.") + "</p>";
  }

  function view() {
    var st = S.st;
    if (!S.code || st === null) {
      return '<div class="hero"><div class="label">' + esc(cfg.subtitle) + "</div><h1>" + esc(cfg.title) + "</h1><p class=\"muted\">" +
        (st === null ? "Game " + esc(S.code) + " was not found. Check the code on the big screen." : "Enter the game code from the big screen.") + "</p></div>" +
        '<div class="stack"><input class="field" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Code" value="">' +
        '<button class="btn primary block" data-act="setcode">Continue</button></div>';
    }
    if (st === undefined) return '<div class="hero"><p class="muted">Connecting…</p></div>';
    var g = st.game, me = st.me;
    if (!me) {
      if (g.phase === "locked") return '<div class="hero"><h1>This game has finished.</h1><p class="muted">Watch the big screen for the results.</p></div>';
      return '<div class="hero-art"><img src="art/hero-s.jpg" alt=""></div><div class="hero"><div class="label">' + esc(cfg.subtitle) + "</div><h1>" + esc(cfg.title) + '</h1><p class="muted">Enter your name to join. No account needed.</p></div>' +
        '<div class="stack"><input class="field" id="name" maxlength="24" autocomplete="given-name" placeholder="Your first name" value="' + esc(store.getItem("b2bsim.name") || "") + '">' +
        '<button class="btn primary block" data-act="join"' + (S.busy ? " disabled" : "") + ">Join the game</button></div>";
    }
    // A game started from an out-of-date host page: say so, whether or not this player was given a team in it.
    if (E.stale(g) || (me.role && !st.team)) {
      return '<div class="hero"><div class="label">One moment</div><h1>This game needs a restart.</h1><p class="muted">It was started from an out-of-date host page. ' +
        "Ask the host to reload their page and press Reset game. Then scan the code again.</p></div>";
    }
    if (!me.role) {
      if (byTable(st) && g.phase !== "locked") return tablePicker(st);
      return '<div class="hero-art"><img src="art/hero-s.jpg" alt=""></div><div class="hero"><div class="label">You are in</div><h1>' + esc(me.name) + '</h1><p class="muted">' +
        (g.phase === "lobby" ? st.n_players + " joined so far. Keep this page open: your team appears when the host starts." : "Finding you a team…") + "</p></div>";
    }
    var sub = "Table " + st.team.no;
    if (g.phase === "briefing") return header(sub, st.team.name, "First buyer in") + briefing(st);
    if (g.phase === "open") return header(sub, st.team.name, "Time to write") + writing(st);
    if (g.phase === "defend") return header(sub, st.team.name, "Voting opens in") + defending(st);
    if (g.phase === "vote") return header(sub, st.team.name, "Time to vote") + voting(st);
    if (g.phase === "reveal") return header(sub, st.team.name, "") + result(st);
    return header(sub, st.team.name, "") + result(st);
  }

  function render(force) {
    var st = S.st;
    var key = JSON.stringify([st ? [st.game, st.me, st.team, st.mates, st.pitch, st.ballot, st.voted, st.results, st.standings, st.n_players] : st, S.busy, S.code, S.draft.tag, S.draft.dirty]);
    if (!force && key === S.key) return;
    // Do not wipe a text field the player is typing in.
    var active = document.activeElement;
    if (!force && active && (active.id === "name" || active.id === "code" || active.id === "pitchText")) { S.key = ""; return; }
    S.key = key;
    var y = window.scrollY;
    app.innerHTML = view();
    window.scrollTo(0, y);
  }

  var toastTimer = null;
  function toast(msgText) {
    toastEl.textContent = msgText;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.textContent = ""; }, 3500);
  }

  // Run a player action, then refresh.
  function act(promiseFn, after) {
    if (S.busy) return;
    S.busy = true; render(true);
    promiseFn().then(function (r) { if (after) after(r); return true; }, function (e) { toast(B2B.errorText(e)); return false; })
      .then(function () { S.busy = false; render(true); refresh(); });
  }
  // Keep the Save button and the counter in step with what is typed, without redrawing the page.
  function paintDraft() {
    var st = S.st, btn = document.getElementById("saveBtn"), count = document.getElementById("pitchCount");
    if (!st || !st.game) return;
    var p = st.pitch, same = p && p.text === E.cleanPitch(S.draft.text, limit(st)) && p.tag === S.draft.tag;
    if (count) count.textContent = S.draft.text.length + " / " + limit(st);
    if (btn) { btn.disabled = S.busy || !S.draft.text.trim() || !S.draft.tag || same; btn.textContent = p ? (same ? "Saved" : "Save the change") : "Save our pitch"; }
  }

  // ---------- events ----------
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]");
    if (!el || el.disabled) return;
    var a = el.getAttribute("data-act"), id = el.getAttribute("data-id");
    if (a === "setcode") {
      var code = (document.getElementById("code").value || "").toUpperCase().replace(/[^A-Z]/g, "");
      if (code.length !== 4) return toast("The code has 4 letters.");
      setCode(code); S.st = undefined; render(true); refresh();
    } else if (a === "join") {
      var name = (document.getElementById("name").value || "").trim();
      if (!name) return toast("Please enter your name.");
      store.setItem("b2bsim.name", name);
      act(function () { return api.join(S.code, name, S.token, false); });
    } else if (a === "table") {
      act(function () { return api.pick(S.code, S.token, Number(id)); });
    } else if (a === "tag") {
      S.draft.tag = id; S.draft.dirty = true; render(true);
    } else if (a === "save") {
      var text = S.draft.text, tg = S.draft.tag;
      act(function () { return api.write(S.code, S.token, text, tg); }, function (r) {
        S.draft.text = r.text; S.draft.dirty = false;
        if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
        toast("Saved. This is your table's pitch.");
      });
    } else if (a === "vote") {
      act(function () { return api.vote(S.code, S.token, id); }, function () { if (navigator.vibrate) navigator.vibrate(60); });
    }
  });
  document.addEventListener("input", function (ev) {
    if (ev.target.id !== "pitchText") return;
    S.draft.text = ev.target.value; S.draft.dirty = true;
    paintDraft();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter") return;
    var btn = ev.target.id === "name" ? '[data-act="join"]' : ev.target.id === "code" ? '[data-act="setcode"]' : ev.target.id === "pitchText" ? '[data-act="save"]' : null;
    if (!btn) return;
    ev.preventDefault();                                  // a pitch is one sentence: Enter saves it
    ev.target.blur();
    var b = document.querySelector(btn);
    if (b && !b.disabled) b.click();
  });

  // A safety net: if writing time is about to end and this phone holds a pitch that was typed but never saved, save it.
  setInterval(function () {
    var st = S.st, g = st && st.game, d = S.draft;
    if (!g || g.phase !== "open" || !st.team || S.busy || !d.dirty || !d.text.trim() || !d.tag) return;
    var left = ui.left(g);
    if (left == null || left > 4000 || left <= 300) return;
    d.dirty = false;
    api.write(S.code, S.token, d.text, d.tag).then(function () { toast("Saved just in time."); refresh(); }, function () { d.dirty = true; });
  }, 500);

  // ---------- start ----------
  if (S.code) setCode(S.code);
  ui.loadJson("data/cards.json").then(function (cards) {
    S.cards = cards;
    render(true);
    ui.tickClocks(function () { return S.st && S.st.game; });
    ui.watchVersion(true);
    refresh = ui.loop(function () {
      if (!S.code) return Promise.resolve();
      return api.state(S.code, S.token).then(function (st) {
        if (st) ui.syncClock(st.now);
        var before = S.st && S.st.game ? S.st.game.phase + S.st.game.round : "";
        S.st = st;
        if (st && st.game) {
          // a new round starts with an empty page; until this player types, the page follows the team's saved pitch
          if (S.draft.round !== st.game.round) S.draft = { round: st.game.round, text: "", tag: "", dirty: false };
          if (!S.draft.dirty && st.pitch && document.activeElement && document.activeElement.id !== "pitchText") { S.draft.text = st.pitch.text; S.draft.tag = st.pitch.tag; }
          // a new step starts at the top of the page
          if (before !== st.game.phase + st.game.round) {
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            window.scrollTo(0, 0);
            if (before && navigator.vibrate && (st.game.phase === "open" || st.game.phase === "defend" || st.game.phase === "vote")) navigator.vibrate(120);
            render(true);
          }
        }
        render();
      });
    }, function () {
      var p = S.st && S.st.game && S.st.game.phase;
      if (B2B.mode === "local") return 700;
      return p && p !== "lobby" && p !== "locked" ? cfg.pollMs.market : cfg.pollMs.idle;
    });
  }, function () { app.innerHTML = '<div class="card warn">Could not load the game files. Check your connection and reload.</div>'; });
})();
