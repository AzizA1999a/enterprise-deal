/* The player's phone. The class is split into teams; each team is one start-up trying to get inside one large company.
   What a phone shows depends on the player's job:
     founder    chooses the company and spends the budget on moves (but does not see the chances)
     analyst    sees the chance of every move at the door the team is standing at, and chooses the message
     networker  knows one person inside a company, introduces other teams, and finds the introductions the team needs
   A small team has no one for some jobs; its founder then covers them. */
(function () {
  "use strict";
  var B2B = window.B2B, ui = B2B.ui, E = B2B.engine, api = B2B.api, cfg = window.B2B_CONFIG, store = B2B.store;
  var esc = ui.esc, P = cfg.points;
  var app = document.getElementById("app"), toastEl = document.getElementById("toast");

  var S = { code: "", token: "", st: undefined, cards: null, tab: "main", busy: false, key: "", typed: "", seenIntros: null, seenMoves: null };
  S.code = (ui.qs("g") || store.getItem("b2bsim.lastcode") || "").toUpperCase().replace(/[^A-Z]/g, "");
  var refresh = function () {};

  function setCode(code) {
    S.code = code;
    store.setItem("b2bsim.lastcode", code);
    S.token = store.getItem("b2bsim.token." + code);
    if (!S.token) { S.token = B2B.uid(); store.setItem("b2bsim.token." + code, S.token); }
  }

  // ---------- small helpers ----------
  function pts(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n); }
  function giant(id) { return (S.cards.giants || []).filter(function (g) { return g.id === id; })[0] || { id: id, name: id, need: "", people: [] }; }
  function person(id, door) { return giant(id).people[door] || { name: "", title: "" }; }
  function doorName(d) { return S.cards.doors[d] || "Door " + (d + 1); }
  function msg(k) { return S.cards.messages[k] || k; }
  function moveText(k) { return S.cards.moves[k] || { title: k, sub: "" }; }
  function job(k) { return (S.cards.jobs || {})[k] || { title: k, does: "", cannot: "" }; }
  function dots(n, total) { return "●".repeat(Math.max(0, n)) + "○".repeat(Math.max(0, total - n)); }
  function header(sub, title, clockLabel) {
    return '<header class="top"><div class="row"><div><div class="label">' + esc(sub) + "</div><h1>" + esc(title) + "</h1></div>" +
      (clockLabel ? '<div style="text-align:right"><div class="label">' + esc(clockLabel) + '</div><div class="clock num" data-clock></div></div>' : "") +
      "</div></header>";
  }
  function doorsRow(st, big) {
    var s = st.team.state, people = giant(s.giant).people;
    return '<div class="doors' + (big ? " big" : "") + '">' + [0, 1, 2, 3].map(function (d) {
      var cls = d < s.progress ? " open" : d === s.progress ? " now" : "";
      return '<div class="door' + cls + '"><div class="k">' + (d < s.progress ? "✓" : d + 1) + '</div><div class="t">' + esc(doorName(d)) + "</div>" +
        (big && people[d] ? '<div class="w">' + esc(people[d].name) + "</div>" : "") + "</div>";
    }).join("") + "</div>";
  }
  function teamScore(st) {
    var s = st.team.state, R = st.game.rules, parts = [];
    if (s.progress) parts.push({ label: s.progress + (s.progress === 1 ? " door opened" : " doors opened"), value: s.progress * P.door });
    if (s.rank != null) parts.push(s.rank <= R.slots ? { label: "Won the contract", value: P.win } : { label: "Got every yes, but too late", value: P.late });
    if (st.helped) parts.push({ label: st.helped + (st.helped === 1 ? " team you introduced got every yes" : " teams you introduced got every yes"), value: st.helped * P.vouch });
    return { total: parts.reduce(function (a, x) { return a + x.value; }, 0), parts: parts };
  }
  // Does this phone show the chances at this door? (A big team shares the doors between its analysts.)
  function seesOdds(card, door) { return !!card.caps.odds && (!card.doors || card.doors.indexOf(door) >= 0); }
  function byTable(st) { var g = st.game; return (g.rules ? g.rules.split : E.setupOf(g).split) === "pick"; }
  function sectionLabel(text) { return '<div class="label" style="margin:18px 0 8px">' + esc(text) + "</div>"; }
  // The introductions the founder could use right now: from other teams, and the people team-mates know.
  function usable(st) {
    var s = st.team.state, out = [];
    st.intros.forEach(function (i) { if (!i.used && i.giant === s.giant && i.door === s.progress) out.push({ id: i.id, by: i.from_name + (i.from_no ? " (team " + i.from_no + ")" : "") }); });
    st.contacts.forEach(function (c) { if (!c.used && c.giant === s.giant && c.door === s.progress) out.push({ id: "self:" + c.player_id, by: c.player_id === st.me.id ? "you" : c.name + ", your team-mate" }); });
    return out;
  }
  // What the team's last move did, in words. Every member sees it.
  function lastResult(st) {
    var g = st.game, mine = st.moves.filter(function (m) { return m.round === g.round; }), m = mine[mine.length - 1];
    if (!m) return "";
    var G = giant(m.giant), t = moveText(m.move).title, who = person(m.giant, m.door), s = st.team.state, text, good = true;
    if (m.move === "content") text = "<b>Published.</b> People inside " + esc(G.name) + " have now heard of your team: every move is " + g.rules.awareBoost + "% more likely to work.";
    else if (m.move === "research") text = "<b>Research done.</b> Your analyst now knows what " + esc(G.name) + " cares about most.";
    else if (!m.success) { good = false; text = "<b>" + esc(t) + " did not work.</b> " + esc(who.name) + " did not say yes."; }
    else if (m.door === E.DOORS - 1) text = "<b>" + esc(who.name) + " signed.</b> " + (s.rank != null && s.rank <= g.rules.slots ? "Your team won the contract with " + esc(G.name) + "." : "But another team got there first.");
    else text = "<b>" + esc(t) + " worked.</b> " + esc(who.name) + " said yes. Next: " + esc(person(m.giant, m.door + 1).name) + ", " + esc(person(m.giant, m.door + 1).title) + ".";
    return '<div class="card result ' + (good ? "ok" : "no") + '"><p>' + text + "</p></div>";
  }

  // ---------- the team card: who you are with, and what you do ----------
  function teamTab(st) {
    var me = st.me, c = me.card, T = st.team, j = job(c.job), html = "";
    html += '<div class="badge seller"><div class="strip">Your team</div><div class="desk" style="border:0;margin:6px 14px"><div class="d num">' + T.no +
      '</div><div class="bigname">' + esc(T.name) + '</div><p class="muted">' + esc(T.tagline) + "</p></div></div>";
    if (st.game.phase === "briefing") html += '<div class="banner paused" style="margin:0 0 14px;border-radius:14px">' + (byTable(st) ? "Your table is team " + T.no + ". Read your job to your table, out loud." : "Go and sit with team " + T.no + ". Hold this screen up so they can find you.") + "</div>";
    html += '<div class="card stack"><div class="label">Your job</div><div class="bigname">' + esc(j.title) + "</div><p>" + esc(j.does) + '</p><p class="muted">' + esc(j.cannot) + "</p>" +
      (c.caps.odds && c.job === "founder" ? '<p class="muted">Your team is small, so you also see the chances.</p>' : "") +
      (c.caps.network && c.job === "founder" ? '<p class="muted">Your team is small, so you also do the networking.</p>' : "") + "</div>";
    html += '<div class="card stack"><div class="label">Your team-mates</div><table class="breakdown">' + st.mates.map(function (m) {
      return "<tr><td>" + esc(m.name) + (m.id === me.id ? ' <span class="muted">(you)</span>' : "") + "</td><td>" + esc(job(m.job).title) + "</td></tr>";
    }).join("") + "</table></div>";
    if (st.contacts.length) {
      html += '<div class="card stack"><div class="label">People your team knows</div>' + st.contacts.map(function (k) {
        var who = person(k.giant, k.door);
        return "<p><b>" + esc(who.name) + "</b>, " + esc(who.title) + " at " + esc(giant(k.giant).name) + ' <span class="muted">(through ' + (k.player_id === me.id ? "you" : esc(k.name)) + ")</span></p>";
      }).join("") + "</div>";
    }
    return html;
  }

  // ---------- everyone: where the team stands ----------
  function statusCard(st) {
    var s = st.team.state, R = st.game.rules, g = st.game;
    if (!s.giant) return '<div class="card note"><div class="bigname">No company chosen yet.</div><p>' + (st.me.card.caps.spend ? "You choose, below. Ask your team what they know first." : "Your founder chooses. Tell them what you know.") + "</p></div>";
    var G = giant(s.giant), left = E.budgetLeft(R, s, g.round || 1), done = s.progress >= E.DOORS, who = person(s.giant, s.progress);
    return '<div class="card stack"><div class="row"><div><div class="label">Your team is going after</div><div class="bigname">' + esc(G.name) + "</div></div>" +
      (g.phase === "open" && !done ? '<div style="text-align:right"><div class="label">Budget this round</div><div class="dots bigname" aria-label="' + left + " of " + R.budget + '">' + dots(left, R.budget) + "</div></div>" : "") +
      "</div>" + doorsRow(st, true) +
      (done ? "<p><b>Every yes.</b> " + (s.rank <= R.slots ? "Your team won the contract." : "Another team signed first.") + "</p>"
            : "<p>Now: <b>" + esc(who.name) + "</b>, " + esc(who.title) + "." + (s.aware ? "" : " Nobody inside knows your team yet.") + "</p>") + "</div>";
  }

  // ---------- founder: the company, and the moves ----------
  function companies(st, locked) {
    var s = st.team.state, R = st.game.rules, html = "";
    R.giants.forEach(function (id) {
      var G = giant(id), t = st.giants[id] || { taken: 0 }, on = s.giant === id;
      var known = st.contacts.filter(function (k) { return k.giant === id; });
      html += '<button class="option tall' + (on ? " on" : "") + '" data-act="giant" data-id="' + esc(id) + '"' + (locked && !on ? " disabled" : "") + ' style="margin-bottom:8px"><span class="box">' + (on ? "✓" : "") +
        '</span><span style="flex:1"><b>' + esc(G.name) + "</b><br>" + esc(G.need) + "<br>" +
        known.map(function (k) { return '<span class="chip conn">Your team knows ' + esc(person(id, k.door).name) + ", " + esc(doorName(k.door).toLowerCase()) + "</span><br>"; }).join("") +
        '<span class="muted" style="font-size:0.88em">' + t.taken + (t.taken === 1 ? " team is" : " teams are") + " going after it · it signs only the first</span></span></button>";
    });
    return html;
  }
  function moveButton(st, key, opts) {
    opts = opts || {};
    var me = st.me, s = st.team.state, R = st.game.rules, def = R.moves[key], t = moveText(key), door = s.progress, left = E.budgetLeft(R, s, st.game.round);
    var once = (key === "content" && s.aware) || (key === "research" && (s.researched || st.priority != null));
    var off = S.busy || st.game.phase !== "open" || def.cost > left || once, chance;
    if (key === "content") chance = s.aware ? "done" : "+" + R.awareBoost + "%";
    else if (key === "research") chance = once ? "known" : "info";
    else if (!seesOdds(me.card, door)) chance = "?";                        // someone else in the team sees this chance
    else chance = E.odds(R, key, door, s, st.priority) + "%";
    return '<button class="mv' + (opts.strong ? " strong" : "") + '" data-act="move" data-id="' + key + '"' + (opts.intro ? ' data-intro="' + esc(opts.intro) + '"' : "") + (off ? " disabled" : "") + '><span class="tx"><b>' +
      esc(opts.title || t.title) + '</b><br><span class="muted">' + esc(opts.sub || (key === "content" ? "Every later move is " + R.awareBoost + "% more likely to work" : t.sub)) + '</span></span><span class="od num">' + chance +
      '<br><span class="muted">costs ' + def.cost + "</span></span></button>";
  }
  function founder(st) {
    var s = st.team.state, g = st.game, R = g.rules, html = "", moved = st.moves.length > 0;
    if (!s.giant || g.phase === "briefing" || (!moved && S.pick)) {
      return sectionLabel("Founder · which company will your team go after?") + companies(st, moved) +
        '<p class="muted">Ask your networkers who they know, then choose. You cannot switch once you have made your first move.</p>';
    }
    if (g.phase !== "open" || s.progress >= E.DOORS) return "";
    var left = E.budgetLeft(R, s, g.round), who = person(s.giant, s.progress);
    html += sectionLabel("Founder · spend the budget");
    usable(st).forEach(function (i) {
      html += moveButton(st, "intro", { strong: true, intro: i.id, title: "Use an introduction", sub: who.name + " hears about you from " + i.by });
    });
    ["content", "research", "proof", "pilot", "partner", "cold"].forEach(function (k) { html += moveButton(st, k); });
    if (!seesOdds(st.me.card, s.progress)) html += '<p class="muted" style="margin-top:10px">You cannot see the chances at this door. Ask ' + esc((st.me.card.cover || [])[s.progress] || "your analyst") + " what is worth it.</p>";
    if (!left) html += '<p class="muted" style="text-align:center;margin-top:10px">Budget spent. Plan the next round with your team.</p>';
    else if (!moved) html += '<p style="text-align:center;margin-top:10px"><button class="btn small" data-act="pick">Change company</button></p>';
    return html;
  }

  // ---------- analyst: the chances, and the message ----------
  function analyst(st) {
    var s = st.team.state, g = st.game, R = g.rules, html = sectionLabel("Analyst · what your team leads with");
    E.MESSAGES.forEach(function (k) {
      html += '<button class="option' + (s.message === k ? " on" : "") + '" data-act="message" data-id="' + k + '" style="margin-bottom:8px"><span class="box">' + (s.message === k ? "✓" : "") + "</span><b>" + esc(msg(k)) + "</b></button>";
    });
    if (!s.giant) return html + '<p class="muted">Each company cares most about one of these. The right one helps with the manager and the executive; the wrong one hurts.</p>';
    var G = giant(s.giant);
    html += st.priority == null ? '<div class="check">You do not know yet what ' + esc(G.name) + " cares about most. Research (the founder's move) finds out, and so does a team-mate who knows someone there.</div>"
      : st.priority === s.message ? '<div class="check ok">✓ “' + esc(msg(s.message)) + "” is what " + esc(G.name) + " cares about most.</div>"
      : '<div class="check no">✗ ' + esc(G.name) + " cares most about “" + esc(msg(st.priority)) + "”. Change your message.</div>";
    if (s.progress >= E.DOORS) return html;
    var door = s.progress, who = person(s.giant, door);
    if (!seesOdds(st.me.card, door)) {
      return html + sectionLabel("Analyst · chances with " + who.name + " (" + doorName(door).toLowerCase() + ")") +
        '<div class="card hint"><p><b>' + esc((st.me.card.cover || [])[door] || "A team-mate") + " sees the chances at this door.</b> You see them at: " +
        esc((st.me.card.doors || []).map(function (d) { return doorName(d).toLowerCase(); }).join(", ")) + ". Make sure your founder asks the right person.</p></div>";
    }
    var rows = ["proof", "pilot", "partner", "cold"].map(function (k) { return { key: k, title: moveText(k).title, cost: R.moves[k].cost, odds: E.odds(R, k, door, s, st.priority) }; });
    rows.push({ key: "intro", title: "An introduction", cost: R.moves.intro.cost, odds: R.moves.intro.odds, note: usable(st).length ? "your team has one" : "your team has none for this door" });
    rows.sort(function (a, b) { return b.odds - a.odds; });
    html += sectionLabel("Analyst · chances with " + who.name + " (" + doorName(door).toLowerCase() + ")") +
      '<div class="card"><table class="breakdown">' + rows.map(function (r) {
        return "<tr><td>" + esc(r.title) + (r.note ? '<br><span class="muted" style="font-weight:400;font-size:0.85em">' + esc(r.note) + "</span>" : "") +
          '</td><td class="muted" style="font-weight:400">costs ' + r.cost + '</td><td class="num">' + r.odds + "%</td></tr>";
      }).join("") + "</table>" +
      '<p class="muted" style="margin-top:8px">' + (s.aware ? "Your case study is already counted in." : "A case study (costs 1) adds " + R.awareBoost + "% to every line except the introduction.") +
      (st.priority == null && R.fitDoors.indexOf(door) >= 0 && s.message ? " The message can move these by " + R.fit + "% either way at this door." : "") + "</p></div>" +
      '<p class="muted" style="margin-top:10px">Only you see these numbers. Tell your founder what to spend on.</p>';
    return html;
  }

  // ---------- networker: who you know, who you introduce, what the team needs ----------
  function networker(st) {
    var me = st.me, c = me.card, k = c.contact, s = st.team.state, R = st.game.rules, left = R.vouches - me.state.vouched, html = sectionLabel("Networker · the person you know");
    html += '<div class="card conn stack"><div class="bigname">' + esc(k.name) + "</div><p>" + esc(k.title) + " at " + esc(k.giantName) + " (the " + esc(doorName(k.door).toLowerCase()) + " door).</p>" +
      "<p>They told you what " + esc(k.giantName) + " cares about most: <b>“" + esc(msg(c.hint)) + "”</b>. Tell your analyst.</p>" +
      (s.giant === k.giant ? "<p>" + (me.state.self_used ? "Your founder has already used this introduction." : "Your own team is going after " + esc(k.giantName) + ": your founder can use this at the " + esc(doorName(k.door).toLowerCase()) + " door.") + "</p>" : "") + "</div>";
    html += sectionLabel("Networker · introduce another team");
    html += '<div class="card stack"><p>' + (left > 0 ? "You can introduce <b>" + left + " more " + (left === 1 ? "team" : "teams") + "</b> to " + esc(k.name) + ". Your team scores " + pts(P.vouch) + " for each one that goes on to get every yes."
      : "You have given all your introductions.") + "</p>" +
      (left > 0 ? '<div class="inline" style="display:flex;gap:10px;align-items:center"><input class="field deskinput num" id="vouchInput" inputmode="numeric" maxlength="1" placeholder="–" value="' + esc(S.typed) + '" style="width:92px"><button class="btn primary" data-act="vouch"' + (S.busy ? " disabled" : "") + ">Introduce that team</button></div>" +
        '<p class="muted">Type the number of the team that asked you. ' + st.teams.filter(function (t) { return t.no !== st.team.no; }).map(function (t) { return t.no + " " + esc(t.name); }).join(" · ") + "</p>" : "") +
      st.given.map(function (i) {
        return '<div class="row" style="margin-top:6px"><span>Team ' + i.to_no + " · " + esc(i.to_name) + '</span><span class="chip ' + (i.to_signed ? "good" : i.used ? "plain" : "grey") + '">' + (i.to_signed ? "got every yes" : i.used ? "used" : "not used yet") + "</span></div>";
      }).join("") + "</div>";
    if (s.giant && s.progress < E.DOORS) {
      var who = person(s.giant, s.progress), have = usable(st);
      html += sectionLabel("Networker · what your team needs");
      html += have.length ? '<div class="card result ok"><p><b>Your team has an introduction to ' + esc(who.name) + ".</b> Tell your founder to use it.</p></div>"
        : '<div class="card hint"><p><b>Nobody in your team knows ' + esc(who.name) + "</b>, " + esc(who.title) + " at " + esc(giant(s.giant).name) + ". Go to the other tables, find the networker who does, and give them your team number: <span class=\"deskpill num\">" + st.team.no + "</span></p></div>";
    }
    if (st.intros.length) {
      html += '<div class="card stack" style="margin-top:14px"><div class="label">Introductions your team has been given</div>' + st.intros.map(function (i) {
        var w = person(i.giant, i.door), here = i.giant === s.giant;
        return '<div class="row"><span>' + esc(w.name) + ", " + esc(doorName(i.door).toLowerCase()) + " at " + esc(giant(i.giant).name) + '<br><span class="muted">from ' + esc(i.from_name) + (i.from_no ? ", team " + i.from_no : "") +
          '</span></span><span class="chip ' + (i.used ? "plain" : here ? "conn" : "grey") + '">' + (i.used ? "used" : here ? "ready" : "other company") + "</span></div>";
      }).join("") + "</div>";
    }
    return html;
  }

  function history(st) {
    var g = st.game, mine = st.moves.filter(function (m) { return m.round === g.round; });
    if (!mine.length) return "";
    return '<div class="card stack" style="margin-top:16px"><div class="label">Your team this round</div><table class="breakdown">' + mine.map(function (m) {
      return "<tr><td>" + esc(moveText(m.move).title) + (m.success == null ? "" : " · " + esc(doorName(m.door))) + "</td><td>" +
        (m.success == null ? "done" : m.success ? '<span class="good">yes</span>' : '<span class="bad">no</span>') + "</td></tr>";
    }).join("") + "</table></div>";
  }

  // ---------- the job tab ----------
  function jobTab(st) {
    var caps = st.me.card.caps, g = st.game, html = "";
    if (g.phase === "briefing") html += '<div class="banner paused" style="margin:0 0 14px;border-radius:14px">' + (byTable(st) ? "With your table" : "Sit with team " + st.team.no) + ". Before round 1: choose a company and a message.</div>";
    html += statusCard(st) + (g.phase === "open" ? lastResult(st) : "");
    if (caps.spend) html += founder(st);
    if (caps.odds) html += analyst(st);
    if (caps.network && st.me.card.contact) html += networker(st);
    return html + (g.phase === "open" ? history(st) : "");
  }

  // ---------- between rounds, and at the end ----------
  function roundDone(st) {
    var s = st.team.state, g = st.game, R = g.rules, sc = teamScore(st), final = g.phase === "locked", G = giant(s.giant);
    var opened = st.moves.filter(function (m) { return m.round === g.round && m.success; }).length, head, text;
    if (!s.giant) { head = "Your team never chose a company."; text = "No target, no customer."; }
    else if (s.rank != null && s.rank <= R.slots) { head = "Your team won the contract."; text = G.name + " signed with " + st.team.name + "."; }
    else if (s.rank != null) { head = "Every yes, but too late."; text = "Another team signed with " + G.name + " first."; }
    else if (final) { head = "Your team got past " + s.progress + " of 4 people."; text = person(s.giant, s.progress).name + ", " + person(s.giant, s.progress).title + ", never said yes."; }
    else { head = opened ? opened + (opened === 1 ? " door opened" : " doors opened") + " this round." : "No door opened this round."; text = "Next: " + person(s.giant, s.progress).name + ", " + person(s.giant, s.progress).title + ". Plan it together now."; }
    var html = '<div class="card stack" style="text-align:center"><div class="label">' + (final ? "Final result · team " + st.team.no : "Round " + g.round + " of " + g.rounds) + '</div><div class="bigname">' + esc(head) + "</div>" +
      (s.giant ? doorsRow(st, false) : "") + "<p>" + esc(text) + "</p>" +
      '<div class="points num">' + sc.total + '</div><div class="label">team points</div>' +
      (sc.parts.length ? '<table class="breakdown">' + sc.parts.map(function (p) { return "<tr><td>" + esc(p.label) + "</td><td>" + pts(p.value) + "</td></tr>"; }).join("") + "</table>" : "") + "</div>";
    if (final) html += '<div class="card note" style="text-align:center"><div class="bigname">Eyes on the big screen.</div><p>Which moves opened which doors in this room?</p></div>';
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
    // A game started from an out-of-date host page: say so, whether or not this player was given a role in it.
    if (E.stale(g) || (me.role && !st.team)) {
      return '<div class="hero"><div class="label">One moment</div><h1>This game needs a restart.</h1><p class="muted">It was started from an out-of-date host page. ' +
        "Ask the host to reload their page and press Reset game. Then scan the code again.</p></div>";
    }
    if (!me.role) {
      if (byTable(st) && g.phase !== "locked") return tablePicker(st);
      return '<div class="hero-art"><img src="art/hero-s.jpg" alt=""></div><div class="hero"><div class="label">You are in</div><h1>' + esc(me.name) + '</h1><p class="muted">' +
        (g.phase === "lobby" ? st.n_players + " joined so far. Keep this page open: your team and your job appear when the host starts." : "Finding you a team…") + "</p></div>";
    }
    var j = job(me.card.job), sub = "Team " + st.team.no + " · " + j.title;
    if (g.phase === "locked") return header(sub, st.team.name, "") + roundDone(st);
    var tabs = [["main", g.phase === "reveal" ? "Result" : "My job"], ["team", "My team"]];
    var tab = tabs.some(function (t) { return t[0] === S.tab; }) ? S.tab : "main";
    var body = tab === "team" ? teamTab(st) : g.phase === "reveal" ? roundDone(st) + (me.card.caps.network && me.card.contact ? networker(st) : "") : jobTab(st);
    return header(sub, st.team.name, g.phase === "briefing" ? "Round 1 starts in" : g.phase === "reveal" ? (g.ends_at ? "Next round in" : "") : "Round " + g.round + " of " + g.rounds) +
      '<div class="tabs">' + tabs.map(function (t) {
        return '<button class="btn' + (tab === t[0] ? " on" : "") + '" data-act="tab" data-id="' + t[0] + '">' + esc(t[1]) + "</button>";
      }).join("") + "</div>" + body;
  }

  function render(force) {
    var st = S.st;
    var key = JSON.stringify([st ? [st.game, st.me, st.team, st.mates, st.contacts, st.intros, st.given, st.giants, st.moves.length, st.priority, st.helped, st.n_players] : st, S.tab, S.busy, S.code, S.pick]);
    if (!force && key === S.key) return;
    // Do not wipe a text field the player is typing in.
    var active = document.activeElement;
    if (!force && active && (active.id === "name" || active.id === "code" || active.id === "vouchInput")) { S.key = ""; return; }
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
    } else if (a === "tab") {
      S.tab = id; render(true); window.scrollTo(0, 0);
    } else if (a === "table") {
      act(function () { return api.pick(S.code, S.token, Number(id)); });
    } else if (a === "pick") {
      S.pick = true; render(true); window.scrollTo(0, 0);
    } else if (a === "giant") {
      act(function () { return api.target(S.code, S.token, id, null); }, function () { S.pick = false; });
    } else if (a === "message") {
      act(function () { return api.target(S.code, S.token, null, id); });
    } else if (a === "move") {
      var intro = el.getAttribute("data-intro");
      act(function () { return api.move(S.code, S.token, id, intro || null); }, function (r) {
        if (navigator.vibrate) navigator.vibrate(r.success === false ? 40 : [60, 40, 60]);
        window.scrollTo(0, 0);
      });
    } else if (a === "vouch") {
      var v = S.typed;
      if (!/^\d$/.test(v || "")) return toast("Type the other team's number.");
      act(function () { return api.vouch(S.code, S.token, v); }, function (r) { S.typed = ""; toast("Done. Team " + r.to_no + " can now use your introduction."); });
    }
  });
  document.addEventListener("input", function (ev) {
    if (ev.target.id !== "vouchInput") return;
    S.typed = ev.target.value = ev.target.value.replace(/\D/g, "").slice(0, 1);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter") return;
    var btn = ev.target.id === "name" ? '[data-act="join"]' : ev.target.id === "code" ? '[data-act="setcode"]' : ev.target.id === "vouchInput" ? '[data-act="vouch"]' : null;
    if (btn) { ev.target.blur(); document.querySelector(btn).click(); }
  });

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
        // A new phase starts on the job tab. (The briefing starts on the team card: first find your team.)
        if (st && st.game && before !== st.game.phase + st.game.round) {
          if (before) { S.tab = st.game.phase === "briefing" ? "team" : "main"; S.pick = false; }
          else if (st.game.phase === "briefing") S.tab = "team";
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          window.scrollTo(0, 0);
          render(true);
        }
        if (st && st.me && st.me.role && st.team) {
          // Tell the team the moment another team introduces it...
          var n = st.intros.length;
          if (S.seenIntros != null && n > S.seenIntros) {
            var i = st.intros[st.intros.length - 1];
            toast("Team " + (i.from_no || "?") + " just introduced your team to " + person(i.giant, i.door).name + ".");
            if (navigator.vibrate) navigator.vibrate(120);
          }
          S.seenIntros = n;
          // ...and tell team-mates what the founder's move did.
          var m = st.moves.length;
          if (S.seenMoves != null && m > S.seenMoves && !st.me.card.caps.spend) {
            var last = st.moves[st.moves.length - 1];
            toast(moveText(last.move).title + (last.success == null ? ": done." : last.success ? ": " + person(last.giant, last.door).name + " said yes." : ": no."));
            if (navigator.vibrate) navigator.vibrate(last.success === false ? 40 : [60, 40, 60]);
          }
          S.seenMoves = m;
        }
        render();
      });
    }, function () {
      var p = S.st && S.st.game && S.st.game.phase;
      if (B2B.mode === "local") return 700;
      return p === "open" || p === "briefing" || p === "reveal" ? cfg.pollMs.market : cfg.pollMs.idle;
    });
  }, function () { app.innerHTML = '<div class="card warn">Could not load the game files. Check your connection and reload.</div>'; });
})();
