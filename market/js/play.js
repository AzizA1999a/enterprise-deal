/* The player's phone in the sellers-and-buyers game. The talking happens face to face; the phone holds the
   group's card. A buyer group also records its decision here (any member can; the last one saved counts). */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, E = B2B.engine, M = B2B.market, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store;
  var esc = ui.esc;
  var app = document.getElementById("app"), toastEl = document.getElementById("toast");

  var S = { code: "", token: "", st: undefined, cards: null, busy: false, key: "", draft: { text: "", tag: "", dirty: false } };
  S.code = (ui.qs("g") || store.getItem("b2bmkt.lastcode") || "").toUpperCase().replace(/[^A-Z]/g, "");
  var refresh = function () {};

  function setCode(code) {
    S.code = code;
    store.setItem("b2bmkt.lastcode", code);
    S.token = store.getItem("b2bmkt.token." + code);
    if (!S.token) { S.token = B2B.uid(); store.setItem("b2bmkt.token." + code, S.token); }
  }

  // ---------- small helpers ----------
  function limit(st) { return (st.game.rules && st.game.rules.limit) || cfg.game.limit; }
  function n(st) { return M.count(st.game); }
  function nameOf(st, no) { var t = (st.teams || []).filter(function (x) { return x.no === no; })[0]; return t ? t.name : M.cardOf(S.cards, no, n(st)).org; }
  function exists(st, no) { return (st.teams || []).some(function (x) { return x.no === no; }); }
  function header(sub, title, clockLabel) {
    return '<header class="top"><div class="row"><div><div class="label">' + esc(sub) + "</div><h1>" + esc(title) + "</h1></div>" +
      (clockLabel ? '<div style="text-align:right"><div class="label">' + esc(clockLabel) + '</div><div class="clock num" data-clock></div></div>' : "") +
      "</div></header>";
  }
  function line(label, text, strong) { return '<div class="label" style="margin-top:10px">' + esc(label) + "</div><p>" + (strong ? "<b>" + esc(text) + "</b>" : esc(text)) + "</p>"; }
  function groupLine(st, no) { return '<p><span class="deskpill num">' + no + "</span> <b>" + esc(nameOf(st, no)) + "</b></p>"; }

  // ---------- the group's card ----------
  function buyerCard(st) {
    var no = st.team.no, c = M.cardOf(S.cards, no, n(st)), sellers = M.sellersFor(no, n(st)).filter(function (x) { return exists(st, x); });
    return '<div class="card buyer"><div class="label">Your group is a buyer</div><div class="quote">' + esc(c.org) + '</div><p class="story">' + esc(c.need || "") + "</p></div>" +
      '<div class="card stack">' + line("What you have today", c.today || "") + line("Your budget", c.budget || "") + line("Your boss's one rule", c.rule || "", true) + "</div>" +
      '<div class="card stack"><div class="label">' + (sellers.length === 1 ? "One start-up comes to you" : "Two start-ups come to you") + "</div>" +
      (sellers.length ? sellers.map(function (s) { return groupLine(st, s); }).join("") : '<p class="muted">No seller group is in the game for you. Listen in at a table next to you.</p>') +
      '<p class="muted">They sell ' + esc(S.cards.product || "the same kind of product") + ". You do not have to buy: staying with your supplier is allowed.</p></div>";
  }
  function sellerCard(st) {
    var no = st.team.no, c = M.cardOf(S.cards, no, n(st)), buyers = M.buyersFor(no, n(st)).filter(function (x) { return exists(st, x); });
    var rivals = buyers.some(function (b) { return M.sellersFor(b, n(st)).some(function (s) { return s !== no && exists(st, s); }); });
    return '<div class="card buyer"><div class="label">Your group is a seller</div><div class="quote">' + esc(c.org) + '</div><p class="story">A start-up. You sell ' + esc(S.cards.product || "software") + ".</p></div>" +
      '<div class="card stack">' + line("What you have", c.have || "", true) + line("What you lack", c.lack || "") + line("Your price", c.price || "") + line("What you may offer", c.offer || "") + "</div>" +
      '<div class="card stack"><div class="label">' + (buyers.length === 1 ? "Your buyer" : "Your two buyers") + "</div>" +
      (buyers.length ? buyers.map(function (b) { return groupLine(st, b); }).join("") : '<p class="muted">No buyer group is in the game for you. Join the sellers at a table next to you.</p>') +
      '<p class="muted">' + (buyers.length > 1 ? "Split up: half of you go to each buyer. " : "") + (rivals ? "Another start-up is selling to them too. " : "") + "You win when a buyer buys from you. Each buyer has a rule from its boss: ask about it.</p></div>";
  }
  function roleCard(st) { return M.roleOf(st.team.no, n(st)) === "buyer" ? buyerCard(st) : sellerCard(st); }

  // ---------- the buyers' decision ----------
  function optionTitle(st, tag) {
    var s = M.sellerOf(tag);
    return s == null ? "Stay with our supplier" : "Buy from group " + s + " · " + nameOf(st, s);
  }
  function decide(st) {
    var d = S.draft, max = limit(st), p = st.pitch, sellers = M.sellersFor(st.team.no, n(st)).filter(function (x) { return exists(st, x); });
    var same = p && p.text === E.cleanPitch(d.text, max) && p.tag === d.tag;
    var opts = sellers.map(function (s) { return M.tagFor(s); }).concat([M.STAY]);
    return '<div class="label" style="margin:4px 0 8px">Your group\'s decision</div><div class="tagrow">' + opts.map(function (k) {
        var s = M.sellerOf(k);
        return '<button class="tagbtn' + (d.tag === k ? " on" : "") + '" data-act="tag" data-id="' + k + '"><b>' + (s == null ? "Stay with our supplier" : "Buy from group " + s) + "</b><span>" + (s == null ? "We do not buy today." : esc(nameOf(st, s))) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="label" style="margin:14px 0 8px">Why? One line</div>' +
      '<textarea class="field pitch" id="pitchText" rows="2" maxlength="' + max + '" placeholder="We decided this because…">' + esc(d.text) + "</textarea>" +
      '<button class="btn primary block" id="saveBtn" data-act="save" style="margin-top:10px"' + (S.busy || !d.text.trim() || !d.tag || same ? " disabled" : "") + ">" + (p ? (same ? "Saved" : "Save the change") : "Save our decision") + "</button>" +
      (p ? '<div class="card result ok" style="margin-top:14px"><div class="label">Your group\'s decision right now' + (p.by_name ? " · saved by " + esc(p.by_name) : "") + "</div><p>" + esc(optionTitle(st, p.tag)) + "</p>" +
           '<p style="font-weight:400">“' + esc(p.text) + '”</p><p class="muted" style="font-weight:400">Anyone in your group can change it until the clock runs out.</p></div>'
         : '<p class="muted" style="margin:12px 0 16px;text-align:center">Listen to both first. One phone saves the decision for the group.</p>');
  }

  // ---------- after the close ----------
  function outcome(st) {
    var no = st.team.no, N = n(st), O = M.outcome(st.teams, st.results, N), html = "";
    if (M.roleOf(no, N) === "buyer") {
      var me = O.buyers.filter(function (b) { return b.no === no; })[0] || { decided: false };
      html += '<div class="card stack" style="text-align:center"><div class="label">Your group</div><div class="bigname">' +
        (me.seller != null ? "You bought from group " + me.seller + "." : me.decided ? "You stayed with your supplier." : "You did not decide, so you stayed with your supplier.") + "</div>" +
        (me.seller != null ? "<p>" + esc(nameOf(st, me.seller)) + "</p>" : "") + (me.text ? "<p>“" + esc(me.text) + "”</p>" : "") + "</div>";
    } else {
      var mine = O.sellers.filter(function (s) { return s.no === no; })[0] || { buyers: [], wins: [] };
      html += '<div class="card stack" style="text-align:center"><div class="label">Your group</div><div class="bigname">' +
        (mine.wins.length ? "You won " + mine.wins.length + " of " + mine.buyers.length + (mine.buyers.length === 1 ? " buyer." : " buyers.") : "No buyer bought from you.") + "</div></div>" +
        mine.buyers.map(function (b) {
          var x = O.buyers.filter(function (y) { return y.no === b; })[0] || {};
          var what = x.seller === no ? "Bought from you" : x.seller != null ? "Bought from group " + x.seller : x.decided ? "Stayed with its supplier" : "Saved no decision";
          return '<div class="card result' + (x.seller === no ? " ok" : "") + '"><div class="label">Group ' + b + " · " + esc(nameOf(st, b)) + "</div><p>" + what + "</p>" + (x.text ? '<p style="font-weight:400">“' + esc(x.text) + "”</p>" : "") + "</div>";
        }).join("");
    }
    html += '<div class="card note" style="text-align:center"><p>In this room, ' + O.bought + " of " + O.total + (O.total === 1 ? " buyer" : " buyers") + " bought. Eyes on the big screen.</p></div>";
    // the talk has one more case later, in the first game: this phone joined it before, so offer the way back
    var back = (store.getItem("b2bsim.lastcode") || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (back) html += '<a class="btn block primary" style="margin-top:14px;text-align:center" href="../index.html?g=' + back + '">Back to the cases</a>';
    return html;
  }

  // "Which group are you in?" Before Start: every group the host set up. After Start (a late joiner): the groups that exist.
  function groupPicker(st) {
    var g = st.game, me = st.me, lobby = g.phase === "lobby", N = M.count(g), counts = g.tables || {};
    var options = lobby ? Array.apply(null, { length: N }).map(function (_, i) { return { no: i + 1 }; }) : st.teams;
    var mine = options.some(function (o) { return o.no === me.pick; }) ? me.pick : null;
    function row(role, title) {
      var list = options.filter(function (o) { return M.roleOf(o.no, N) === role; });
      return !list.length ? "" : '<div class="label" style="margin:14px 0 8px">' + title + '</div><div class="tablegrid">' + list.map(function (o) {
        return '<button class="tablebtn' + (mine === o.no ? " on" : "") + '" data-act="table" data-id="' + o.no + '"' + (S.busy ? " disabled" : "") + '><span class="n num">' + o.no + "</span>" +
          '<span class="c">' + (counts[o.no] || 0) + " here</span></button>";
      }).join("") + "</div>";
    }
    return '<div class="hero" style="padding-bottom:6px"><div class="label">You are in, ' + esc(me.name) + '</div><h1 style="font-size:2em">Which group are you in?</h1><p class="muted">' +
      (lobby ? "The presenter tells you your group's number." : "The game has started. Tap the group you are sitting with.") + "</p></div>" +
      row("buyer", "Buyers") + row("seller", "Sellers") +
      '<p class="muted" style="text-align:center;margin-top:14px">' + (mine ? (lobby ? "You are in group " + mine + ". You can change it until the game starts. Keep this page open." : "Joining group " + mine + "…") : "Tap a number.") + "</p>";
  }

  function view() {
    var st = S.st;
    if (!S.code || st === null) {
      return '<div class="hero"><div class="label">' + esc(cfg.title) + "</div><h1>" + esc(cfg.subtitle) + "</h1><p class=\"muted\">" +
        (st === null ? "Game " + esc(S.code) + " was not found. Check the code on the big screen." : "Enter the game code from the big screen.") + "</p></div>" +
        '<div class="stack"><input class="field" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Code" value="">' +
        '<button class="btn primary block" data-act="setcode">Continue</button></div>';
    }
    if (st === undefined) return '<div class="hero"><p class="muted">Connecting…</p></div>';
    var g = st.game, me = st.me;
    if (!me) {
      if (g.phase === "locked") return '<div class="hero"><h1>This game has finished.</h1><p class="muted">Watch the big screen for the results.</p></div>';
      return '<div class="hero"><div class="label">' + esc(cfg.title) + "</div><h1>" + esc(cfg.subtitle) + '</h1><p class="muted">Enter your name to join. No account needed. Every company in this game is invented.</p></div>' +
        '<div class="stack"><input class="field" id="name" maxlength="24" autocomplete="given-name" placeholder="Your first name" value="' + esc(store.getItem("b2bmkt.name") || store.getItem("b2bsim.name") || "") + '">' +
        '<button class="btn primary block" data-act="join"' + (S.busy ? " disabled" : "") + ">Join the game</button></div>";
    }
    if (E.stale(g) || (me.role && !st.team)) {
      return '<div class="hero"><div class="label">One moment</div><h1>This game needs a restart.</h1><p class="muted">It was started from an out-of-date host page. ' +
        "Ask the host to reload their page and press Reset game. Then scan the code again.</p></div>";
    }
    if (!me.role) {
      if (g.phase !== "locked") return groupPicker(st);
      return '<div class="hero"><h1>This game has finished.</h1><p class="muted">Watch the big screen for the results.</p></div>';
    }
    var role = M.roleOf(st.team.no, n(st)), sub = "Group " + st.team.no + " · " + (role === "buyer" ? "buyer" : "seller");
    if (g.phase === "briefing") return header(sub, "Read your card", "Starts in") + roleCard(st);
    if (g.phase === "open") return header(sub, role === "buyer" ? "Hear them out, then decide" : "Go and sell", "Time left") + (role === "buyer" ? decide(st) : "") + roleCard(st);
    if (g.phase === "locked") return header(sub, "What happened", "") + outcome(st);
    return header(sub, "Time is up", "") + '<div class="card note"><p>Collecting the decisions…</p></div>';
  }

  function render(force) {
    var st = S.st;
    var key = JSON.stringify([st ? [st.game, st.me, st.team, st.teams, st.mates, st.pitch, st.results, st.n_players] : st, S.busy, S.code, S.draft.tag, S.draft.dirty]);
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
  function act(promiseFn, after) {
    if (S.busy) return;
    S.busy = true; render(true);
    promiseFn().then(function (r) { if (after) after(r); return true; }, function (e) { toast(B2B.errorText(e)); return false; })
      .then(function () { S.busy = false; render(true); refresh(); });
  }
  function paintDraft() {
    var st = S.st, btn = document.getElementById("saveBtn");
    if (!st || !st.game || !btn) return;
    var p = st.pitch, same = p && p.text === E.cleanPitch(S.draft.text, limit(st)) && p.tag === S.draft.tag;
    btn.disabled = S.busy || !S.draft.text.trim() || !S.draft.tag || same;
    btn.textContent = p ? (same ? "Saved" : "Save the change") : "Save our decision";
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
      store.setItem("b2bmkt.name", name);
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
        toast("Saved. This is your group's decision.");
      });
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
    ev.preventDefault();
    ev.target.blur();
    var b = document.querySelector(btn);
    if (b && !b.disabled) b.click();
  });

  // A safety net: if time is about to run out, the group has saved nothing, and this phone holds a decision that was
  // chosen but never saved, save it. It never replaces a decision the group has already saved.
  setInterval(function () {
    var st = S.st, g = st && st.game, d = S.draft;
    if (!g || g.phase !== "open" || !st.team || st.pitch || S.busy || !d.dirty || !d.text.trim() || !d.tag) return;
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
        var before = S.st && S.st.game ? S.st.game.phase : "";
        S.st = st;
        if (st && st.game) {
          // until this player chooses or types, the page follows the group's saved decision
          if (!S.draft.dirty && st.pitch && document.activeElement && document.activeElement.id !== "pitchText") { S.draft.text = st.pitch.text; S.draft.tag = st.pitch.tag; }
          if (before !== st.game.phase) {
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            window.scrollTo(0, 0);
            if (before && navigator.vibrate && st.game.phase === "open") navigator.vibrate(120);
            render(true);
          }
        }
        render();
      });
    }, function () {
      var p = S.st && S.st.game && S.st.game.phase;
      if (B2B.mode === "local") return 700;
      return p && p !== "locked" ? cfg.pollMs.market : cfg.pollMs.idle;
    });
  }, function () { app.innerHTML = '<div class="card warn">Could not load the game files. Check your connection and reload.</div>'; });
})();
