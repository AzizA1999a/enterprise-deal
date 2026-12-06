/* The player's phone. The class is split into teams (tables). There are a few cases: real companies at a
   turning point, with the name hidden. A phone shows the step that is on:
     write   the case; the table picks one move and writes one sentence saying why (any member can save it)
     split   the table's own answer, while the big screen shows how the room split and two tables explain
     truth   what the company really did, with its source. The next case may come much later in the talk. */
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
  function caseOf(round) { return E.caseOf(S.cards, round) || { place: "", title: "Case " + round, story: "", ask: "", options: [], reveal: {} }; }
  function limit(st) { return (st.game.rules && st.game.rules.limit) || cfg.game.limit; }
  function byTable(st) { var g = st.game; return (g.rules ? g.rules.split : E.setupOf(g).split) === "pick"; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function header(sub, title, clockLabel) {
    return '<header class="top"><div class="row"><div><div class="label">' + esc(sub) + "</div><h1>" + esc(title) + "</h1></div>" +
      (clockLabel ? '<div style="text-align:right"><div class="label">' + esc(clockLabel) + '</div><div class="clock num" data-clock></div></div>' : "") +
      "</div></header>";
  }
  function caseCard(st, small) {
    var g = st.game, c = caseOf(g.round);
    return '<div class="card buyer' + (small ? " small" : "") + '"><div class="label">Case ' + g.round + " of " + g.rounds + (c.place ? " · " + esc(c.place) : "") + " · name hidden" +
      '</div><div class="quote">' + esc(c.title) + "</div>" + (small ? "" : '<p class="story">' + esc(c.story) + "</p>") + "</div>";
  }
  // The group task later in the talk: this table's card.
  function taskCard(st) {
    var sit = S.cards.situations || [], mine = sit.length ? sit[(st.team.no - 1) % sit.length] : null;
    return mine ? '<div class="card stack"><div class="label">For the group task later · table ' + st.team.no + "'s card</div><p><b>You have:</b> " + esc(mine.has) + "</p><p><b>You lack:</b> " + esc(mine.lacks) + "</p></div>" : "";
  }

  // ---------- before round 1 ----------
  function briefing(st) {
    var T = st.team;
    return '<div class="badge seller"><div class="strip">Your table</div><div class="desk" style="border:0;margin:6px 14px"><div class="d num">' + T.no +
      '</div><div class="bigname">' + esc(T.name) + '</div><p class="muted">' + esc(T.tagline) + "</p></div></div>" +
      '<div class="banner paused" style="margin:0 0 14px;border-radius:14px">' + (byTable(st) ? "Your table decides together, as one founder." : "Go and sit with team " + T.no + ". Hold this screen up so they can find you.") + "</div>" +
      '<div class="card stack"><div class="label">How it works</div><ol class="howto">' + (S.cards.rules || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ol></div>" +
      '<div class="card stack"><div class="label">At your table</div><p>' + st.mates.map(function (m) { return esc(m.name) + (m.id === st.me.id ? ' <span class="muted">(you)</span>' : ""); }).join(" · ") + "</p></div>";
  }

  // ---------- step 1: choose and write ----------
  function writing(st) {
    var d = S.draft, max = limit(st), p = st.pitch, c = caseOf(st.game.round);
    var same = p && p.text === E.cleanPitch(d.text, max) && p.tag === d.tag;
    var html = caseCard(st) +
      '<div class="label" style="margin:16px 0 8px">' + esc(c.ask) + '</div><div class="tagrow">' + c.options.map(function (o, i) {
        var k = E.SLOTS[i];
        return '<button class="tagbtn' + (d.tag === k ? " on" : "") + '" data-act="tag" data-id="' + k + '"><b>' + esc(o.title) + "</b><span>" + esc(o.sub || "") + "</span></button>";
      }).join("") + "</div>" +
      '<div class="label" style="margin:14px 0 8px">Why? One sentence</div>' +
      '<textarea class="field pitch" id="pitchText" rows="3" maxlength="' + max + '" placeholder="We chose this because…">' + esc(d.text) + "</textarea>" +
      '<div class="muted" style="text-align:right;font-size:0.85em" id="pitchCount">' + d.text.length + " / " + max + "</div>" +
      '<button class="btn primary block" id="saveBtn" data-act="save" style="margin-top:10px"' + (S.busy || !d.text.trim() || !d.tag || same ? " disabled" : "") + ">" + (p ? (same ? "Saved" : "Save the change") : "Save our answer") + "</button>";
    html += p ? '<div class="card result ok" style="margin-top:14px"><div class="label">Your table\'s answer right now' + (p.by_name ? " · saved by " + esc(p.by_name) : "") + "</div><p>" + esc(E.optionOf(c, p.tag).title) + "</p>" +
                '<p style="font-weight:400">“' + esc(p.text) + '”</p><p class="muted" style="font-weight:400">Anyone at your table can change it until the clock runs out.</p></div>'
              : '<p class="muted" style="margin-top:12px;text-align:center">Talk first. One phone types; the last answer saved is your table\'s answer.</p>';
    return html;
  }

  // ---------- steps 2 and 3: the room's split, then what really happened ----------
  function mine(st) {
    var c = caseOf(st.game.round), p = st.pitch;
    if (p && !p.hidden) return '<div class="card stack"><div class="label">Your table chose</div><div class="bigname" style="font-size:1.5em">' + esc(E.optionOf(c, p.tag).title) + "</div><p>“" + esc(p.text) + "”</p></div>";
    return '<div class="card stack"><p class="muted">' + (p ? "Your table's answer was taken off the screen by the host." : "Your table did not answer this case.") + "</p></div>";
  }
  function splitStep(st) {
    return caseCard(st, true) + mine(st) +
      '<div class="card note" style="text-align:center"><div class="bigname">Eyes on the big screen.</div><p>See how the room split. Be ready to say why your table chose its move.</p><p class="muted">No points and no winner.</p></div>';
  }
  function truthStep(st) {
    var g = st.game, c = caseOf(g.round), R = c.reveal || {}, last = g.round >= g.rounds;
    return '<div class="card buyer"><div class="label">Case ' + g.round + " of " + g.rounds + ' · what really happened</div><div class="quote">This was ' + esc(R.who || "") + "</div></div>" +
      '<div class="card stack"><div class="label">What they did</div><p>' + esc(R.did || "") + '</p><div class="label" style="margin-top:10px">What happened</div><p>' + esc(R.then || "") + "</p></div>" +
      '<div class="card result ok"><div class="label">The lesson</div><p>' + esc(R.lesson || "") + "</p></div>" +
      '<p class="muted" style="font-size:0.8em;margin:10px 2px">Source: ' + esc(R.src || "") + "</p>" + mine(st) +
      (last ? '<div class="card note" style="text-align:center"><p>That was the last case. Thank you for deciding.</p></div>' + taskCard(st)
            : '<div class="card note" style="text-align:center"><div class="bigname">Case ' + (g.round + 1) + " comes later.</div><p>Keep this page open. It appears here when the presenter opens it.</p></div>");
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
    var step = E.caseStep(g);
    if (g.phase === "briefing") return header(sub, "Your table", "First case in") + briefing(st);
    if (g.phase === "open") return header(sub, "What would you do?", "Time to decide") + writing(st);
    if (step === "write") return header(sub, "What would you do?", "") + caseCard(st, true) + '<div class="card note"><p>Time is up. Collecting the answers…</p></div>';
    if (step === "split") return header(sub, "How the room split", "") + splitStep(st);
    return header(sub, "What really happened", "") + truthStep(st);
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
    if (btn) { btn.disabled = S.busy || !S.draft.text.trim() || !S.draft.tag || same; btn.textContent = p ? (same ? "Saved" : "Save the change") : "Save our answer"; }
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
        toast("Saved. This is your table's answer.");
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
    ev.preventDefault();                                  // a reason is one sentence: Enter saves it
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
        var before = S.st && S.st.game ? E.caseStep(S.st.game) + S.st.game.phase + S.st.game.round : "";
        S.st = st;
        if (st && st.game) {
          // a new round starts with an empty page; until this player types, the page follows the team's saved pitch
          if (S.draft.round !== st.game.round) S.draft = { round: st.game.round, text: "", tag: "", dirty: false };
          if (!S.draft.dirty && st.pitch && document.activeElement && document.activeElement.id !== "pitchText") { S.draft.text = st.pitch.text; S.draft.tag = st.pitch.tag; }
          // a new step starts at the top of the page
          if (before !== E.caseStep(st.game) + st.game.phase + st.game.round) {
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
      // between cases (the talk goes on for minutes) a phone asks less often
      var waiting = p === "reveal" && E.caseStep(S.st.game) === "truth";
      return p && p !== "lobby" && p !== "locked" && !waiting ? cfg.pollMs.market : cfg.pollMs.idle;
    });
  }, function () { app.innerHTML = '<div class="card warn">Could not load the game files. Check your connection and reload.</div>'; });
})();
