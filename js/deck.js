/* The presentation. Slides are the <section class="slide"> blocks in deck.html.
   Some slides are "live": they show the running game or this room's results,
   using the same views as the projector screen, so nothing ever leaves the slides.

   Keys:  right / space / PageDown = next     left / PageUp = back     F = full screen
   A slide can carry:
     data-part="..."   section label in the top bar        data-lead="2"   speaker number (config.js team)
     data-live="case" data-case="2"                        the whole slide is one case of the live game
     data-bare         no top bar (title slide)
     data-next="..."   the "Next" line beside the page number: what the following slide answers
   Inside a slide:
     class="step"              appears one click at a time
     data-panel="case1"        one "Your answers" panel (names in js/views.js)
     class="d-timer" data-seconds="180"                    a discussion timer                    */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store, V = B2B.views;
  var esc = ui.esc;
  var deck = document.getElementById("deck");
  var slides = Array.prototype.slice.call(deck.querySelectorAll(".slide"));
  var bar = document.getElementById("deckbar");

  var host = null;
  try { host = JSON.parse(store.getItem("b2bsim.host") || "null"); } catch (e) { host = null; }
  var D = { i: 0, code: (ui.qs("g") || (host && host.code) || "").toUpperCase(), pub: undefined, st: null, keys: {}, cards: null, msg: "" };
  function pin() { return host && host.code === D.code ? host.pin : null; }
  function ctx() { return { code: D.code, pin: pin(), cards: D.cards, cfg: cfg, api: api }; }

  // The story strip in the top bar: Start, the six questions of the brief, Close. The part the talk
  // is in is written out; the parts already done are filled in. It is the same on every slide, so the
  // room always sees where this slide sits in the hour.
  var STAGES = [["start", "Start"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["close", "Close"]];
  function stageOf(part) {
    var m = /^(\d)/.exec(part);
    if (m) return m[1];
    return /close|reference/i.test(part) ? "close" : "start";
  }
  function storyHtml(part) {
    var now = stageOf(part), passed = false;
    return '<span class="story">' + STAGES.map(function (st) {
      var on = st[0] === now, cls = on ? "on" : passed ? "" : "done";
      if (on) passed = true;
      return '<span class="' + cls + '">' + (on ? esc(part || st[1]) : st[1]) + "</span>";
    }).join("") + "</span>";
  }

  // ---------- build each slide's frame ----------
  slides.forEach(function (s, n) {
    var body = document.createElement("div");
    body.className = "body" + (s.hasAttribute("data-live") ? " live" : "");
    while (s.firstChild) body.appendChild(s.firstChild);
    if (!s.hasAttribute("data-bare")) {
      var lead = s.getAttribute("data-lead");
      var name = lead ? (cfg.team || [])[Number(lead) - 1] || "Speaker " + lead : "";
      var chrome = document.createElement("div");
      chrome.className = "chrome";
      chrome.innerHTML = '<div class="part"><span class="ttl">' + esc(cfg.title) + "</span>" + storyHtml(s.getAttribute("data-part") || "") + "</div>" +
        '<div style="display:flex;gap:0.6rem;align-items:center"><span class="simchip"></span>' + (name ? '<span class="lead">Lead: ' + esc(name) + "</span>" : "") + "</div>";
      s.appendChild(chrome);
    }
    s.appendChild(body);
    if (s.getAttribute("data-live") === "case") {
      var p = document.createElement("div");
      p.className = "presenter";
      s.appendChild(p);
    }
    var foot = document.createElement("div");
    foot.className = "foot num";
    // "Next: ..." names what the following slide answers, so each slide hands over to the next one.
    foot.innerHTML = (s.getAttribute("data-next") ? '<span class="nx">Next &nbsp;<b>' + esc(s.getAttribute("data-next")) + "</b></span>" : "") + "<span>" + (n + 1) + " / " + slides.length + "</span>";
    if (!s.hasAttribute("data-bare")) s.appendChild(foot);
  });

  // ---------- fit the 1600 x 900 stage to the window ----------
  function fit() {
    var k = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    deck.style.transform = "scale(" + k + ")";
  }
  window.addEventListener("resize", fit);
  setInterval(fit, 700); // also catches full-screen and projector changes that fire no resize event
  fit();

  // ---------- navigation ----------
  function show(i, back) {
    D.i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, n) { s.classList.toggle("on", n === D.i); });
    var steps = slides[D.i].querySelectorAll(".step");
    Array.prototype.forEach.call(steps, function (el) { el.classList.toggle("shown", !!back); });
    bar.style.width = ((D.i + 1) / slides.length) * 100 + "%";
    try { history.replaceState(null, "", location.pathname + location.search + "#" + (D.i + 1)); } catch (e) { /* ignore */ }
    D.keys = {};
    // coming forwards, this slide's film and timer are still to come; coming back, they count as done
    D.played = !!back;
    D.timed = !!back;
    D.sure = 0;
    // the sellers-and-buyers slide: its screen is loaded one slide early, and "m=CODE" in the address shows a game hosted elsewhere
    slides.forEach(function (sl, n) {
      var f = sl.querySelector("iframe.d-market[data-src]");
      if (f && n <= D.i + 1) { var m = ui.qs("m"); f.src = f.getAttribute("data-src") + (m ? "&g=" + encodeURIComponent(m) : ""); f.removeAttribute("data-src"); }
    });
    renderLive();
  }
  // ---------- one button does everything (a remote clicker only has "next" and "back") ----------
  // "Next" does the next thing this slide is waiting for, in this order: close a film that is open, play this slide's film,
  // start this slide's timer, show the next hidden item, run the game's next step (on a case slide, in the presenter's
  // browser), and only then move to the next slide. Nothing on a slide has to be clicked with a mouse.
  function clipHere() {
    for (var i = 0; clips && i < clips.length; i++) if (clips[i].at && clips[i].at === slides[D.i]) return clips[i];
    return null;
  }
  // The game's next step on this case slide, or null when "next" should simply move on.
  function gameStep(s) {
    if (s.getAttribute("data-live") !== "case" || !D.code || !D.pub || !pin()) return null;
    var g = D.pub.game, p = g.phase, n = Number(s.getAttribute("data-case")) || 1, step = B2B.engine.caseStep(g);
    if (B2B.engine.stale(g)) return null;
    if (p === "lobby") return "start";
    if (p === "briefing") return "open";
    // the next case's slide: finish the case before it one step per press (if it was left open), then open this one
    if (n > g.round) return n !== g.round + 1 || g.round >= g.rounds ? null : p === "open" ? "collect" : step === "split" ? "truth" : step === "truth" ? "open" : null;
    if (n < g.round) return null;
    if (p === "open") return "collect";
    if (step === "split") return "truth";
    return null;
  }
  function next() {
    if (vidBox) { closeClip(); return; }
    if (howBox) { closeHow(); return; }
    var s = slides[D.i], clip = clipHere();
    // a clip with "after: n" waits until n of the slide's hidden items are showing (the pitch film on the then-and-now slide)
    if (clip && !D.played && s.querySelectorAll(".step.shown").length >= (Number(clip.after) || 0)) { D.played = true; openClip(clip); return; }
    // a slide with a timer starts it first: the tables work, and what the slide still hides comes after they report
    var t = timerHere();
    if (t && !D.timed) { D.timed = true; if (!t.running && t.left > 0) { t.running = true; t.last = Date.now(); paint(t); } return; }
    var hidden = s.querySelector(".step:not(.shown)");
    if (hidden) { hidden.classList.add("shown"); return; }
    // the sellers-and-buyers slide: that game's own screen takes the press while it has a step to run
    var mk = s.querySelector("iframe.d-market");
    if (mk) {
      var mw = null, used = false;
      try { mw = mk.contentWindow && typeof mk.contentWindow.marketNext === "function" ? mk.contentWindow : null; } catch (e) { /* another origin */ }
      if (mw) { try { used = !!mw.marketNext(); } catch (e) { /* the game's screen failed: the deck moves on */ } if (used) return; }
      // the game's screen is still loading: this press waits for it, a second one within four seconds moves on
      else if (Date.now() - (D.mkWait || 0) > 4000) { D.mkWait = Date.now(); return; }
    }
    var a = gameStep(s);
    if (a) {
      if (Date.now() < (D.lock || 0)) return;              // the last step is still on its way to the server
      if (a === "collect") {
        // the tables are still writing: one press warns, a second press within a few seconds ends the round
        var all = D.pub.teams && D.pub.teams.length && D.pub.wrote >= D.pub.teams.length;
        if (!all && Date.now() > D.sure) { D.sure = Date.now() + 4000; D.msg = "Tables are still writing. Press next again to end the round now."; renderLive(); return; }
      }
      D.sure = 0; D.lock = Date.now() + 2500;
      act(a);
      return;
    }
    if (D.i < slides.length - 1) show(D.i + 1, false);
  }
  function prev() {
    if (vidBox) { closeClip(); return; }
    if (howBox) { closeHow(); return; }
    if (D.i > 0) show(D.i - 1, true);
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
    var k = ev.key, film = !!document.querySelector(".d-vid");
    // a focused button would also take Space or Enter as a click: the clicker's key must do one thing only
    if (ev.target && ev.target.tagName === "BUTTON" && (k === " " || k === "Enter")) ev.target.blur();
    if (film && k === " " && howBox) return;                 // the how-to film: Space pauses it (handled further down)
    if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") {
      ev.preventDefault();
      // on the sellers-and-buyers slide a held key is one press: its steps (open, close) must not run by accident
      if (!(ev.repeat && slides[D.i] && slides[D.i].querySelector("iframe.d-market"))) next();
    }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { ev.preventDefault(); prev(); }
    else if (film) return;
    else if (k === "Home") show(0, false);
    else if (k === "End") show(slides.length - 1, true);
    else if (k === "f" || k === "F" || k === "F5") {
      // F5 is what the "start the show" button of many clickers sends
      ev.preventDefault();
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
    }
  });
  deck.addEventListener("click", function (ev) {
    if (ev.target.closest("button, a, input, .presenter, .d-timer")) return;
    next();
  });
  window.addEventListener("hashchange", function () {
    var n = Number((location.hash || "").replace("#", ""));
    if (n && n - 1 !== D.i) show(n - 1, true);
  });

  // ---------- live content ----------
  function setHtml(el, key, html) {
    if (el.__key === key) return;
    el.__key = key;
    B2B.views.redraw(el, html);
  }
  function empty(text) { return '<div class="d-empty">' + esc(text) + "</div>"; }

  // The answers of an earlier case, for a case slide the talk has moved past.
  function rowsOf(n) { var k = D.st && D.st.cases[n - 1]; return k ? k.rows : null; }
  // How many cases have had their answers on the screen.
  function counted(game) { return B2B.engine.closedRounds(game); }

  function liveHtml(s) {
    var pub = D.pub, n = Number(s.getAttribute("data-case")) || 1;
    // No game in this browser (someone reading the slides after class): the case, then what really happened.
    if (!D.code && !D.frozen) return V.caseCold(n);
    if (pub === undefined) return '<p class="s-sub">Connecting…</p>';
    if (pub === null) return V.caseCold(n); // the game is not in this browser (for example after switching to offline): the case by show of hands
    // A saved game is over: every case slide shows what happened, beside what that room chose.
    if (!D.code) return B2B.engine.stale(pub.game) ? V.caseCold(n) : V.caseTruth(pub, n, rowsOf(n));
    return V.game(pub, D.code, n, rowsOf);
  }

  // the slide that carries case k (-1 when there is none)
  function caseSlide(k) {
    for (var i = 0; i < slides.length; i++) if (slides[i].getAttribute("data-live") === "case" && Number(slides[i].getAttribute("data-case")) === k) return i;
    return -1;
  }
  function presenterHtml(s) {
    var g = D.pub ? D.pub.game : null, p = g ? g.phase : null, has = !!pin(), n = Number(s.getAttribute("data-case")) || 1;
    var step = g ? B2B.engine.caseStep(g) : null;
    function b(act, label, go) { return '<button data-do="' + act + '"' + (go ? ' class="go"' : "") + ">" + label + "</button>"; }
    // The cases sit on different slides. Wherever the presenter is, say where the game is and offer the way there.
    function at(k) { return caseSlide(k) + 1; }
    function jump(k, label) { return caseSlide(k) < 0 ? "" : '<button data-do="jump" data-n="' + caseSlide(k) + '" class="go">' + label + "</button>"; }
    var html = "";
    if (!D.code && D.frozen) html = "<span>Answers from our class" + (D.frozen.saved ? " · saved " + esc(D.frozen.saved) : "") + "</span>";
    else if (!D.code || D.pub === null) html = b("create", "Presenting? Create game");
    else if (!has) html = "<span>Game " + esc(D.code) + " · controls are on the host panel</span>";
    else if (!g) html = "";
    else if (B2B.engine.stale(g)) html = "<span>Reset this game on the host panel</span>";
    else if (p === "lobby") html = b("fewer", "−") + "<span>" + esc(B2B.groups.describe(g, D.pub.players.length)) + "</span>" + b("more", "+") +
      b("start", B2B.engine.setupOf(g).split === "pick" ? "Start: tables become teams" : "Start: split into teams", true) + b("bots", "+24 simulated players") +
      (D.pub.players.some(function (x) { return x.is_bot; }) ? b("speed", "Test speed " + B2B.speed.chosen(D.code) + "×") : "");
    else if (p === "briefing") html = b("open", "Open case 1 now", true) + b("extend", "+" + cfg.extendSeconds + " s");
    else if (n > g.round) html = n === g.round + 1 && step !== "write" && g.round < g.rounds ? b("open", "Open case " + n, true) + (step === "split" ? "<span>case " + g.round + " has not been revealed yet</span>" : "")
                                                                     : "<span>Case " + g.round + " is still on, on slide " + at(g.round) + "</span>" + jump(g.round, "Go back to case " + g.round);
    else if (n < g.round) html = "<span>Case " + n + " is done · case " + g.round + " is on slide " + at(g.round) + "</span>" + jump(g.round, "Go to case " + g.round);
    else if (p === "open") html = b("extend", "+" + cfg.extendSeconds + " s") + b("collect", "Time is up: show the room's split");
    else if (step === "split") html = b("truth", "Show what really happened", true) + "<span>two tables explain first</span>";
    else if (step === "truth") html = g.round < g.rounds ? "<span>Case " + (g.round + 1) + " comes later in the talk, on slide " + at(g.round + 1) + "</span>" + jump(g.round + 1, "Jump to case " + (g.round + 1))
                                                          : "<span>That was the last case · next slide</span>";
    var fast = has && D.pub && p !== "lobby" ? B2B.speed.of(D.code, D.pub.players) : 1;
    return html + (fast > 1 ? " <span>Test speed " + fast + "×</span>" : "") + (D.msg ? " <span>" + esc(D.msg) + "</span>" : "");
  }

  // What a room writes cannot be known in advance: shrink this room's boxes until the slide holds them.
  function fitRoom(s, stKey) {
    var body = s.querySelector(".body") || s, els = s.querySelectorAll("[data-panel]");
    var key = D.i + "|" + stKey + "|" + body.textContent.length;
    if (!els.length || s.__fit === key) return;
    s.__fit = key;
    function set(z) { Array.prototype.forEach.call(els, function (el) { el.style.zoom = z === 1 ? "" : String(z); }); }
    // how far the lowest thing on the slide reaches below the slide's floor (0 when everything fits)
    function over() {
      var bb = body.getBoundingClientRect(), cs = getComputedStyle(body), floor = bb.bottom - parseFloat(cs.paddingBottom) * (bb.height / (body.offsetHeight || 1)) + 1, worst = 0;
      Array.prototype.forEach.call(body.querySelectorAll("*"), function (e) { var q = e.getBoundingClientRect(); if (q.height > 0 && q.bottom - floor > worst) worst = q.bottom - floor; });
      return worst;
    }
    var z = 1, was, now;
    set(z);
    was = over();
    while (z > 0.56 && was > 0) {
      z = Math.round((z - 0.04) * 100) / 100; set(z); now = over();
      if (now >= was) { set(1); break; } // shrinking these boxes does not help: something else is too long
      was = now;
    }
  }

  function renderLive() {
    var s = slides[D.i], pub = D.pub;
    var key = JSON.stringify(pub ? [pub.game, pub.players, pub.teams, pub.wrote, pub.cast, pub.ballot, pub.results, pub.standings, pub.signed, !!pub.full] : pub) + D.code;
    var stKey = D.st ? JSON.stringify([D.st.counts, D.st.cases.map(function (k) { return k.rows; })]) : "";
    if (s.getAttribute("data-live")) setHtml(s.querySelector(".body"), "live" + key + stKey + !!D.frozen, liveHtml(s));
    Array.prototype.forEach.call(s.querySelectorAll("[data-panel]"), function (el) {
      var name = el.getAttribute("data-panel"), html = D.st && V.panels[name] ? V.panels[name](D.st) : "";
      setHtml(el, name + stKey, html || empty(el.getAttribute("data-empty") || "Filled in class with your answers."));
    });
    // slide 8: how many tables took each of case 1's moves (nothing is written when there is no game)
    Array.prototype.forEach.call(s.querySelectorAll("[data-move]"), function (el) {
      var k = D.st && D.st.cases[0], sp = k && k.rows.length ? B2B.engine.split(k.c, k.rows) : null, o = sp && sp[Number(el.getAttribute("data-move"))];
      setHtml(el, "mv" + stKey, o ? new Array(o.n + 1).join("<s></s>") + "<b" + (o.n ? "" : " class=\"z\"") + ">" + o.n + "</b>" + (o.n === 1 ? "table" : "tables") : "");
    });
    fitRoom(s, stKey);
    var pr = s.querySelector(".presenter");
    if (pr) setHtml(pr, key + pin() + D.msg + B2B.speed.chosen(D.code), presenterHtml(s));
    var bots = pub ? pub.players.filter(function (p) { return p.is_bot; }).length : 0;
    var chip = s.querySelector(".simchip");
    if (chip) setHtml(chip, "sim" + bots, bots ? '<span class="chip sim" style="text-transform:none;letter-spacing:0">Simulated run · ' + bots + " simulated players</span>" : "");
  }

  // ---------- presenter controls ----------
  function run(promise) {
    D.msg = "";
    promise.then(function () { refresh(); }, function (e) { D.msg = B2B.errorText(e); renderLive(); });
  }
  deck.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-do]");
    if (!el) return;
    act(el.getAttribute("data-do"), el);
  });
  function act(a, el) {
    var c = ctx();
    if (a === "jump") { show(Number(el.getAttribute("data-n"))); return; }
    if (a === "create") {
      var newPin = String(Math.floor(100000 + Math.random() * 900000));
      api.createGame(newPin).then(function (r) {
        host = { code: r.code, pin: newPin };
        store.setItem("b2bsim.host", JSON.stringify(host));
        D.code = r.code; D.pub = undefined; D.st = null;
        try { history.replaceState(null, "", location.pathname + "?g=" + r.code + (ui.qs("m") ? "&m=" + encodeURIComponent(ui.qs("m")) : "") + location.hash); } catch (e) { /* ignore */ }
        refresh();
      }, function (e) { D.msg = B2B.errorText(e); renderLive(); });
    } else if (a === "start") {
      run(api.hostState(c.code, c.pin).then(function (hs) { return B2B.driver.start(c, hs); }));
    } else if (a === "fewer" || a === "more") {
      if (D.pub) run(B2B.groups.change(c, D.pub.game, D.pub.players.length, a === "more" ? 1 : -1));
    } else if (a === "speed") {
      var opts = B2B.speed.options;
      B2B.speed.set(c.code, opts[(opts.indexOf(B2B.speed.chosen(c.code)) + 1) % opts.length]);
      renderLive();
    } else if (a === "bots") {
      run(B2B.bots.add(c, 24, (D.pub ? D.pub.players : []).map(function (p) { return p.name; })));
    } else if (a === "open") {
      run(api.hostState(c.code, c.pin).then(function (hs) { return B2B.driver.openRound(c, hs); }));
    } else if (a === "collect") {
      run(B2B.driver.collect(c));
    } else if (a === "truth") {
      if (D.pub) run(B2B.driver.showTruth(c, D.pub.game));
    } else if (a === "extend") {
      run(api.host(c.code, c.pin, "extend", { ms: B2B.speed.ms(c.code, D.pub && D.pub.players, cfg.extendSeconds * 1000) }));
    }
  }

  // ---------- an optional clip (config.js "video"), opened over the slide ----------
  var clips = [cfg.video, cfg.ad].filter(function (v) { return v && v.url; }), vidBox = null;
  function ytId(v) {
    var u = v.url, m;
    if ((m = u.match(/youtu\.be\/([\w-]{6,})/)) || (m = u.match(/[?&]v=([\w-]{6,})/)) || (m = u.match(/\/embed\/([\w-]{6,})/))) return m[1];
    return null;
  }
  function embedUrl(v) {
    var id = ytId(v);
    if (!id) return null;
    // enablejsapi lets the player tell this page that it is alive, so a player that never loads can be noticed
    return "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&modestbranding=1&enablejsapi=1" +
      (/^https?:/.test(location.protocol) ? "&origin=" + encodeURIComponent(location.origin) : "") +
      (v.start ? "&start=" + Math.floor(v.start) : "") + (v.end ? "&end=" + Math.floor(v.end) : "");
  }
  function watchUrl(v) { return "https://www.youtube.com/watch?v=" + ytId(v) + (v.start ? "&t=" + Math.floor(v.start) + "s" : ""); }
  function clock(s) { s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function openClip(vid) {
    if (!vid || vidBox) return;
    var yt = embedUrl(vid), media;
    var link = yt ? watchUrl(vid) : null;
    if (yt) media = '<div class="d-vid-box"><iframe src="' + esc(yt) + '" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>' +
      '<div class="d-vid-fail"><div>The clip did not load in this browser.</div>' +
      '<a href="' + esc(link) + '" target="_blank" rel="noopener">Open it on YouTube</a>' +
      '<div class="d-vid-how">' + (vid.start ? "It opens at " + clock(vid.start) + "." : "") + (vid.end ? " Stop it at " + clock(vid.end) + "." : "") + '</div></div></div>';
    else media = '<video src="' + esc(vid.url) + (vid.start ? "#t=" + vid.start + (vid.end ? "," + vid.end : "") : "") + '" controls autoplay></video>';
    vidBox = document.createElement("div");
    vidBox.className = "d-vid";
    // a clip with a question (config "ask"): the question sits beside the film and shows when the film ends
    if (vid.ask) media = '<div class="d-vid-row">' + media + '<div class="d-vid-ask"><b>' + esc(vid.ask) + '</b>' + (vid.askSub ? '<span>' + esc(vid.askSub) + '</span>' : '') + '</div></div>';
    vidBox.innerHTML = '<div class="d-vid-in' + (vid.tall ? ' tall' : '') + '">' + media + '<div class="d-vid-cap"><span>' + esc(vid.title || "") + (vid.src ? ' <span class="d-src">' + esc(vid.src) + "</span>" : "") +
      '</span>' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">Open on YouTube</a>' : "") +
      '<button type="button" data-vid="close">Close (Esc)</button></div></div>';
    vidBox.addEventListener("click", function (ev) { if (ev.target === vidBox || ev.target.getAttribute("data-vid") === "close") closeClip(); });
    document.body.appendChild(vidBox);
    var film = vidBox.querySelector("video"), askEl = vidBox.querySelector(".d-vid-ask");
    if (film && askEl) { var showAsk = function () { askEl.classList.add("on"); }; film.addEventListener("ended", showAsk); film.addEventListener("error", showAsk); }
    if (yt) watchClip(vidBox);
  }
  // A YouTube player that is alive answers messages from this page. One that never answers (blocked by the network,
  // an ad blocker, or a browser that does not show embedded players) leaves a black box, so say so and offer the link.
  var clipWatch = null;
  function watchClip(box) {
    var frame = box.querySelector("iframe"), fail = box.querySelector(".d-vid-fail"), alive = false, broken = false, tries = 0;
    function onMsg(ev) {
      if (ev.source !== frame.contentWindow || !/youtube/.test(ev.origin)) return;
      var d = ev.data;
      try { if (typeof d === "string") d = JSON.parse(d); } catch (e) { return; }
      if (d && d.event === "onError") { broken = true; fail.classList.add("on"); return; }
      alive = true;
      if (!broken) fail.classList.remove("on");      // a slow player that answers late is still a working player
    }
    function say(o) { try { frame.contentWindow.postMessage(JSON.stringify(o), "*"); } catch (e) {} }
    window.addEventListener("message", onMsg);
    var ping = setInterval(function () {
      say({ event: "listening", id: 1, channel: "widget" });
      say({ event: "command", func: "addEventListener", args: ["onError"], id: 1, channel: "widget" });
      if (alive || ++tries > 40) clearInterval(ping);
    }, 500);
    var late = setTimeout(function () { if (!alive) fail.classList.add("on"); }, 7000);
    clipWatch = function () { window.removeEventListener("message", onMsg); clearInterval(ping); clearTimeout(late); };
  }
  function closeClip() { if (clipWatch) { clipWatch(); clipWatch = null; } if (vidBox) { vidBox.remove(); vidBox = null; } }
  if (clips.length) {
    clips.forEach(function (v) {
      v.at = slides[(Number(v.slide) || 8) - 1];
      if (!v.at) return;
      // a slide that brings its own play button (the still of the ad on slide 5) uses that; any other slide gets one top right
      var btn = v.at.querySelector("[data-clipbtn]");
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button"; btn.className = "d-vidbtn"; btn.textContent = "\u25B6  " + (v.label || "Play the clip");
        (v.at.querySelector(".body") || v.at).appendChild(btn);
      }
      btn.addEventListener("click", function (ev) { ev.stopPropagation(); openClip(v); });
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
      if (ev.key === "Escape") closeClip();
      else if (ev.key === "v" || ev.key === "V") clips.forEach(function (v) { if (v.at && slides[D.i] === v.at) openClip(v); });
    }, true);
  }

  // ---------- "How to play": one narrated film over the rules slide (config.js "howto") ----------
  var how = cfg.howto && cfg.howto.file ? cfg.howto : null, howBox = null;
  function openHow() {
    if (!how || howBox || vidBox) return;
    howBox = document.createElement("div");
    howBox.className = "d-vid d-how";
    howBox.innerHTML = '<div class="d-vid-in"><video src="' + esc(how.file) + '"' + (how.poster ? ' poster="' + esc(how.poster) + '"' : "") + ' controls playsinline preload="auto"></video>' +
      '<div class="d-vid-cap"><span>' + esc(how.title || "How to play") + (how.note ? ' <span class="d-src">' + esc(how.note) + "</span>" : "") +
      '</span><button type="button" data-how="close">Close (Esc)</button></div></div>';
    howBox.addEventListener("click", function (ev) { if (ev.target === howBox || ev.target.getAttribute("data-how") === "close") closeHow(); });
    document.body.appendChild(howBox);
    var v = howBox.querySelector("video"), p = v.play();
    if (p && p.catch) p.catch(function () {});      // if the browser refuses to start it, the play button is on the film
  }
  function closeHow() { if (howBox) { var v = howBox.querySelector("video"); if (v) v.pause(); howBox.remove(); howBox = null; } }
  if (how) {
    var howSlide = slides[(Number(how.slide) || 2) - 1];
    if (howSlide && howSlide.querySelector(".body")) {
      var hb = document.createElement("button");
      hb.type = "button"; hb.className = "d-vidbtn d-howbtn"; hb.textContent = "\u25B6  How to play";
      hb.addEventListener("click", function (ev) { ev.stopPropagation(); openHow(); });
      howSlide.querySelector(".body").appendChild(hb);
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
      if (howBox) {
        var v = howBox.querySelector("video");
        if (ev.key === "Escape") closeHow();
        else if (ev.key === " ") { ev.preventDefault(); if (v.paused) v.play(); else v.pause(); }
      } else if ((ev.key === "v" || ev.key === "V") && slides[D.i] === howSlide) openHow();
    }, true);
  }

  // ---------- discussion timers ----------
  var timers = [];
  Array.prototype.forEach.call(deck.querySelectorAll(".d-timer"), function (el) {
    var t = { el: el, total: Number(el.getAttribute("data-seconds")) || 120, left: 0, running: false, last: 0 };
    t.left = t.total * 1000;
    el.innerHTML = '<span class="tm num"></span><button data-t="go">Start</button><button class="ghost" data-t="reset">Reset</button>';
    el.addEventListener("click", function (ev) {
      var a = ev.target.getAttribute("data-t");
      if (a === "go") { t.running = !t.running; t.last = Date.now(); }
      if (a === "reset") { t.running = false; t.left = t.total * 1000; }
      paint(t);
    });
    timers.push(t);
    paint(t);
  });
  function timerHere() {
    for (var i = 0; timers && i < timers.length; i++) if (slides[D.i].contains(timers[i].el)) return timers[i];
    return null;
  }
  function paint(t) {
    t.el.querySelector(".tm").textContent = ui.mmss(t.left);
    t.el.querySelector('[data-t="go"]').textContent = t.running ? "Pause" : t.left < t.total * 1000 && t.left > 0 ? "Resume" : "Start";
    t.el.classList.toggle("done", t.left <= 0);
  }
  setInterval(function () {
    timers.forEach(function (t) {
      if (!t.running) return;
      var now = Date.now();
      t.left = Math.max(0, t.left - (now - t.last)); t.last = now;
      if (t.left <= 0) t.running = false;
      paint(t);
    });
  }, 250);

  // ---------- start ----------
  var refresh = function () {};
  var start = Number((location.hash || "").replace("#", "")) || 1;
  // data/room.json: a finished game saved into the site (tools/freeze.js), so the slides show that room's results to anyone, with no game code and no database.
  Promise.all([ui.loadJson("data/cards.json"), ui.loadJson("data/benchmarks.json").catch(function () { return {}; }), ui.loadJson("data/room.json").catch(function () { return null; })]).then(function (r) {
    D.cards = r[0];
    D.frozen = r[2] && r[2].pub && r[2].pub.full ? r[2] : null;
    V.init(r[0], r[1]);
    show(start - 1, start > 1);             // the deck opens on the cover; a link to any other slide opens it with everything on it (for rehearsing)
    D.played = false; D.timed = false;      // the slide the deck opens on still has its film and its timer to come
    ui.watchVersion(false);
    ui.tickClocks(function () { return D.pub && D.pub.game; });
    refresh = ui.loop(function () {
      if (!D.code) {
        if (D.frozen && !D.st) { D.pub = D.frozen.pub; D.st = B2B.engine.stale(D.pub.game) ? null : B2B.stats.compute(D.pub.full, D.cards); }
        renderLive(); return Promise.resolve();
      }
      // With the host PIN in this browser, the slides also run the automatic steps of the game, and know every
      // table's answer during the talk (the public view only gives the whole game once it is over).
      var duty = pin() ? B2B.hostRound(ctx(), true).catch(function () { return null; }) : Promise.resolve(null);
      return duty.then(function (hs) { return api.public(D.code).then(function (pub) { return [hs, pub]; }); }).then(function (r) {
        var hs = r[0], pub = r[1];
        if (pub) ui.syncClock(pub.now);
        D.pub = pub;
        var full = pub && pub.full ? pub.full : hs && pub ? { players: hs.players, teams: hs.teams, pitches: hs.pitches, rules: pub.game.rules || {} } : null;
        D.st = full && !B2B.engine.stale(pub.game) ? B2B.stats.compute(full, D.cards, counted(pub.game)) : null;
        renderLive();
      });
    }, function () {
      var p = D.pub && D.pub.game && D.pub.game.phase;
      return B2B.speed.poll(D.code, pin() && D.pub && D.pub.players, B2B.mode === "local" ? 600 : p === "locked" ? 2500 : 1200);
    });
  });
})();
