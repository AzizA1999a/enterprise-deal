/* What the room chose, and CSV export. Everything is counted from the raw answers of one game;
   nothing here is estimated or invented. An answer the host has hidden is left out of every count. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {});

  // full = { players, teams, pitches, rules }   (an answer is stored as a pitch: text = the reason, tag = the option's letter)
  // upto: count only the first `upto` cases (those whose answers have been on the screen). Leave out for all of them.
  function compute(full, cards, upto) {
    // A game started before 8 December was set up for three cases; the talk has two. Only cases that exist are counted.
    var E = B2B.engine, R = full.rules || {}, have = ((cards && cards.cases) || []).length || Infinity;
    var rounds = Math.max(0, Math.min(R.rounds || 0, have, upto == null ? Infinity : upto));
    var teams = (full.teams || []).slice().sort(function (a, b) { return a.no - b.no; }), byId = {};
    teams.forEach(function (t) { byId[t.id] = t; });
    var people = (full.players || []).filter(function (p) { return p.role; });
    var answers = (full.pitches || []).filter(function (p) { return !p.hidden && byId[p.team_id]; });

    // case by case: every table's answer, and how the room split
    var cases = [], all = [];
    for (var r = 1; r <= rounds; r++) {
      var c = E.caseOf(cards, r) || { title: "Case " + r, options: [], reveal: {} };
      var rows = answers.filter(function (p) { return p.round === r; }).map(function (p) {
        var t = byId[p.team_id], o = E.optionOf(c, p.tag);
        return { round: r, team_no: t.no, team_name: t.name, tag: p.tag, text: p.text, option: o.title, way: o.way || null };
      }).sort(function (x, y) { return x.team_no - y.team_no; });
      var sp = E.split(c, rows), top = sp.slice().sort(function (x, y) { return y.n - x.n; })[0] || null;
      cases.push({ round: r, c: c, rows: rows, split: sp, top: top && top.n ? top : null, pair: E.pair(c, rows) });
      rows.forEach(function (x) { all.push(x); });
    }
    // way by way (the four ways in, and price): the answers that reached for it, in any case
    var ways = {};
    E.WAYS.forEach(function (k) { ways[k] = { key: k, title: (cards.ways || {})[k] || k, rows: all.filter(function (x) { return x.way === k; }) }; });

    return {
      counts: { players: people.length, teams: teams.length, answers: all.length, rounds: rounds, of: R.rounds || 0,
                simulated: (full.players || []).filter(function (p) { return p.is_bot; }).length },
      cases: cases, ways: ways
    };
  }

  // ---------- CSV ----------
  function cell(v) {
    if (v == null) return "";
    var s = String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(header, lines) {
    return [header].concat(lines).map(function (l) { return l.map(cell).join(","); }).join("\r\n") + "\r\n";
  }
  function iso(ms) { return ms ? new Date(ms).toISOString() : ""; }
  function yn(b) { return b == null ? "" : b ? "yes" : "no"; }

  // One line per answer.
  function answersCsv(full, cards) {
    var E = B2B.engine, teams = {}, names = {};
    (full.teams || []).forEach(function (t) { teams[t.id] = t; });
    full.players.forEach(function (p) { names[p.id] = p.name; });
    return toCsv(["case", "company", "team_number", "team", "move_chosen", "reason", "hidden_by_host", "written_by", "saved_at"],
      (full.pitches || []).slice().sort(function (a, b) { return a.round - b.round || (teams[a.team_id] || {}).no - (teams[b.team_id] || {}).no; }).map(function (p) {
        var t = teams[p.team_id] || {}, c = E.caseOf(cards, p.round) || {};
        return [p.round, (c.reveal || {}).who || "", t.no, t.name, E.optionOf(c, p.tag).title, p.text, yn(!!p.hidden), names[p.by] || "", iso(p.at)];
      }));
  }
  // One line per player.
  function playersCsv(full) {
    return toCsv(["name", "team_number", "team", "simulated", "joined_at"], full.players.map(function (p) {
      return [p.name, p.card ? p.card.teamNo : "", p.card ? p.card.org : "", yn(p.is_bot), iso(p.joined_at)];
    }));
  }
  function eventsCsv(events, players) {
    var names = {};
    players.forEach(function (p) { names[p.id] = p.name; });
    return toCsv(["at", "seconds_into_step", "event", "player", "details"], events.map(function (e) {
      return [iso(e.at), e.t, e.type, e.actor ? names[e.actor] || e.actor : "", e.data ? JSON.stringify(e.data) : ""];
    }));
  }

  B2B.stats = { compute: compute };
  B2B.exporter = { answersCsv: answersCsv, playersCsv: playersCsv, eventsCsv: eventsCsv };
})(typeof window !== "undefined" ? window : globalThis);
