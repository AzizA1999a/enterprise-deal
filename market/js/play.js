/* The player's phone in the sellers-and-buyers game. The talking happens face to face; the phone holds the
   group's card and says whose turn it is. A seller group saves its move here and a buyer group its decision
   (any member can; the last one saved counts). */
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

  function present(st, list) { return list.filter(function (x) { return exists(st, x); }); }
  function nth(k) { return ["first", "second", "third", "fourth"][k] || "number " + (k + 1); }

  // ---------- the group's card ----------
  function buyerCard(st) {
    var no = st.team.no, c = M.cardOf(S.cards, no, n(st)), sellers = present(st, M.sellersFor(no, n(st)));
    return '<div class="card buyer"><div class="label">Your group is a buyer</div><div class="quote">' + esc(c.org) + '</div><p class="story">' + esc(c.need || "") + "</p></div>" +
      '<div class="card stack"><div class="label">What you can lose</div>' + line("If you buy and it fails", c.fail || "", true) + line("If you stay with your supplier", c.stay || "", true) + "</div>" +
      '<div class="card stack">' + line("What you have today", c.today || "") + line("Your budget", c.budget || "") + line("Your boss's one rule", c.rule || "", true) + "</div>" +
      '<div class="card stack"><div class="label">' + (sellers.length === 1 ? "One start-up comes to you" : sellers.length + " start-ups come to you, one at a time") + "</div>" +
      (sellers.length ? sellers.map(function (s) { return groupLine(st, s); }).join("") : '<p class="muted">No seller group is in the game for you. Listen in at the other buyer\'s table.</p>') +
      '<p class="muted">They sell ' + esc(S.cards.product || "the same kind of product") + ". Each one has a weak spot it may not mention: ask. You buy from one of them, or you stay with your supplier.</p></div>";
  }
  function sellerCard(st) {
    var no = st.team.no, N = n(st), c = M.cardOf(S.cards, no, N), buyers = present(st, M.buyersFor(no, N));
    var order = buyers.length ? present(st, M.sellersFor(buyers[0], N)) : [], at = order.indexOf(no);
    return '<div class="card buyer"><div class="label">Your group is a seller</div><div class="quote">' + esc(c.org) + '</div><p class="story">A start-up. You sell ' + esc(S.cards.product || "software") + ".</p></div>" +
      '<div class="card stack">' + line("Your advantage", c.have || "", true) + line("Your weak spot", c.lack || "") +
      '<p class="muted">You do not have to bring it up. If the buyer asks, do not lie.</p>' + line("Your price", c.price || "") + "</div>" +
      '<div class="card stack"><div class="label">Your move: you must make one</div>' + (S.cards.moves || []).map(function (m) { return "<p><b>" + esc(m.title) + ".</b> " + esc(m.sub || "") + "</p>"; }).join("") +
      '<p class="muted">Choose one and save it on a phone before the clock runs out.</p></div>' +
      '<div class="card stack"><div class="label">Your buyer</div>' +
      (buyers.length ? buyers.map(function (b) { return groupLine(st, b); }).join("") : '<p class="muted">No buyer group is in the game for you. Join the sellers at the other buyer\'s table.</p>') +
      '<p class="muted">' + (order.length > 1 ? order.length + " start-ups sell to this buyer, one at a time. You pitch " + nth(at) + ". " : "") +
      "You win when the buyer buys from you. The buyer has a rule from its boss: ask about it.</p></div>";
  }
  function roleCard(st) { return M.roleOf(st.team.no, n(st)) === "buyer" ? buyerCard(st) : sellerCard(st); }

  // ---------- whose turn it is ----------
  // One line, kept up to date by a timer (see paintTurn): who is pitching now, and what this group should be doing.
  function turnText(st) {
    var g = st.game, t = M.turn(g, ui.now());
    if (!t || !st.team) return "";
    var no = st.team.no, N = n(st), buyer = M.roleOf(no, N) === "buyer", b = buyer ? no : present(st, M.buyersFor(no, N))[0];
    var order = b ? present(st, M.sellersFor(b, N)) : [], clock = ui.mmss(t.left);
    if (t.decide) return buyer ? "Now decide. Save it before the clock runs out." : "The buyers are deciding." + (st.pitch ? "" : " Save your move now.");
    var now = order[t.k];
    if (buyer) return now ? "Group " + now + " · " + nameOf(st, now) + " is pitching (" + (t.k + 1) + " of " + order.length + ") · " + clock : "Ask your questions · " + clock;
    var at = order.indexOf(no);
    if (at === t.k) return "Your turn to pitch · " + clock + " left";
    if (at > t.k) return (now ? "Group " + now + " is pitching. " : "") + (at === t.k + 1 ? "You are next · " + clock : "You pitch " + nth(at) + ".");
    return "You have pitched." + (now ? " Group " + now + " is pitching." : "") + (st.pitch ? "" : " Save your move.");
  }
  function turnNote(st) { var t = turnText(st); return t ? '<div class="card note" id="turnNote" style="text-align:center;font-weight:600">' + esc(t) + "</div>" : ""; }

  // ---------- the buyers' decision, the sellers' move ----------
  function optionTitle(st, tag) {
    var s = M.sellerOf(tag);
    return M.isMove(tag) ? M.moveOf(S.cards, tag).title : s == null ? "Stay with our supplier" : "Buy from group " + s + " · " + nameOf(st, s);
  }
  function words(buyer, p, same) { return p ? (same ? "Saved" : "Save the change") : buyer ? "Save our decision" : "Save our move"; }
  function form(st) {
    var d = S.draft, max = limit(st), p = st.pitch, buyer = M.roleOf(st.team.no, n(st)) === "buyer";
    var same = p && p.text === E.cleanPitch(d.text, max) && p.tag === d.tag;
    var opts = buyer ? present(st, M.sellersFor(st.team.no, n(st))).map(function (s) { return M.tagFor(s); }).concat([M.STAY]) : M.MOVES.slice();
    return '<div class="label" style="margin:4px 0 8px">' + (buyer ? "Your group's decision" : "Your group's move: choose one") + '</div><div class="tagrow">' + opts.map(function (k) {
        var s = M.sellerOf(k), m = M.isMove(k) ? M.moveOf(S.cards, k) : null;
        return '<button class="tagbtn' + (d.tag === k ? " on" : "") + '" data-act="tag" data-id="' + k + '"><b>' + esc(m ? m.title : s == null ? "Stay with our supplier" : "Buy from group " + s) + "</b><span>" +
          esc(m ? m.sub || "" : s == null ? "We do not buy today." : nameOf(st, s)) + "</span></button>";
      }).join("") + "</div>" +
      '<div class="label" style="margin:14px 0 8px">' + (buyer ? "Why? One line" : "Your offer, in one line") + "</div>" +
      '<textarea class="field pitch" id="pitchText" rows="2" maxlength="' + max + '" placeholder="' + (buyer ? "We decided this because…" : "We offer you…") + '">' + esc(d.text) + "</textarea>" +
      '<button class="btn primary block" id="saveBtn" data-act="save" style="margin-top:10px"' + (S.busy || !d.text.trim() || !d.tag || same ? " disabled" : "") + ">" + words(buyer, p, same) + "</button>" +
      (p ? '<div class="card result ok" style="margin-top:14px"><div class="label">Your group\'s ' + (buyer ? "decision" : "move") + " right now" + (p.by_name ? " · saved by " + esc(p.by_name) : "") + "</div><p>" + esc(optionTitle(st, p.tag)) + "</p>" +
           '<p style="font-weight:400">“' + esc(p.text) + '”</p><p class="muted" style="font-weight:400">Anyone in your group can change it until the clock runs out.</p></div>'
         : '<p class="muted" style="margin:12px 0 16px;text-align:center">' + (buyer ? "Hear every seller first. One phone saves the decision for the group." : "One phone saves the move for the group. The room sees it at the end.") + "</p>");
  }

  // ---------- after the close ----------
  function moveLine(x) { return x && x.move ? M.moveOf(S.cards, x.move).title + (x.offer ? ": “" + x.offer + "”" : "") : "No move saved"; }
  function outcome(st) {
    var no = st.team.no, N = n(st), O = M.outcome(st.teams, st.results, N), html = "";
    function sellerRow(s) { return O.sellers.filter(function (x) { return x.no === s; })[0] || null; }
    if (M.roleOf(no, N) === "buyer") {
      var me = O.buyers.filter(function (b) { return b.no === no; })[0] || { decided: false, sellers: [] };
      html += '<div class="card stack" style="text-align:center"><div class="label">Your group</div><div class="bigname">' +
        (me.seller != null ? "You bought from group " + me.seller + "." : me.decided ? "You stayed with your supplier." : "You did not decide, so you stayed with your supplier.") + "</div>" +
        (me.seller != null ? "<p>" + esc(nameOf(st, me.seller)) + "</p>" : "") + (me.text ? "<p>“" + esc(me.text) + "”</p>" : "") + "</div>";
      if (me.seller != null) html += '<div class="card result"><div class="label">The risk you took</div><p>' + esc(M.cardOf(S.cards, me.seller, N).lack || "") + "</p></div>";
      html += (me.sellers || []).map(function (s) {
        return '<div class="card result' + (me.seller === s ? " ok" : "") + '"><div class="label">Group ' + s + " · " + esc(nameOf(st, s)) + (me.seller === s ? " · you bought" : "") + '</div><p style="font-weight:400">' + esc(moveLine(sellerRow(s))) + "</p></div>";
      }).join("");
    } else {
      var mine = sellerRow(no) || { buyers: [], wins: [], won: false }, b = mine.buyers[0];
      var x = O.buyers.filter(function (y) { return y.no === b; })[0] || {};
      html += '<div class="card stack" style="text-align:center"><div class="label">Your group</div><div class="bigname">' +
        (mine.won ? "The buyer bought from you." : x.seller != null ? "The buyer bought from group " + x.seller + "." : b == null ? "You had no buyer." : x.decided ? "The buyer stayed with its supplier." : "The buyer saved no decision.") + "</div>" +
        '<p style="font-weight:400">Your move: ' + esc(moveLine(mine)) + "</p></div>";
      if (b != null) {
        html += '<div class="card result' + (mine.won ? " ok" : "") + '"><div class="label">Group ' + b + " · " + esc(nameOf(st, b)) + "</div><p>" +
          (x.seller === no ? "Bought from you" : x.seller != null ? "Bought from group " + x.seller + " · " + esc(nameOf(st, x.seller)) : x.decided ? "Stayed with its supplier" : "Saved no decision") + "</p>" +
          (x.text ? '<p style="font-weight:400">“' + esc(x.text) + "”</p>" : "") + "</div>";
        if (x.seller != null && x.seller !== no) html += '<div class="card result"><div class="label">The winner\'s move</div><p style="font-weight:400">' + esc(moveLine(sellerRow(x.seller))) + "</p></div>";
      }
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
    if (g.phase === "open") return header(sub, role === "buyer" ? "Hear them out, then decide" : "Sell, and make your move", "Time left") + turnNote(st) + form(st) + roleCard(st);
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
    if (!st || !st.game || !st.team || !btn) return;
    var p = st.pitch, same = p && p.text === E.cleanPitch(S.draft.text, limit(st)) && p.tag === S.draft.tag;
    btn.disabled = S.busy || !S.draft.text.trim() || !S.draft.tag || same;
    btn.textContent = words(M.roleOf(st.team.no, n(st)) === "buyer", p, same);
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
        toast(M.isMove(r.tag) ? "Saved. This is your group's move." : "Saved. This is your group's decision.");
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

  // The line that says whose turn it is changes with the clock, not with the server's answers.
  setInterval(function () {
    var el = document.getElementById("turnNote"), st = S.st;
    if (!el || !st || !st.game || !st.team) return;
    var t = turnText(st);
    if (t && el.textContent !== t) el.textContent = t;
  }, 500);

  // A safety net: if time is about to run out, the group has saved nothing, and this phone holds a decision or a move
  // that was chosen but never saved, save it. It never replaces what the group has already saved.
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
