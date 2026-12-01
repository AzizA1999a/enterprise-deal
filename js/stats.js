/* Results and CSV export. Everything is counted from the raw pitches and votes of one game;
   nothing here is estimated or invented. A pitch the host has hidden is left out of every count. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {});

  function pct(part, whole) { return whole ? (part / whole) * 100 : null; }

  // full = { players, teams, pitches, votes, rules }
  function compute(full, cards) {
    var E = B2B.engine, R = full.rules || {}, rounds = R.rounds || 0, tagWords = cards.tags || {};
    var teams = (full.teams || []).slice().sort(function (a, b) { return a.no - b.no; }), byId = {};
    teams.forEach(function (t) { byId[t.id] = t; });
    var people = full.players.filter(function (p) { return p.role; });
    var pitches = (full.pitches || []).filter(function (p) { return !p.hidden && byId[p.team_id]; }), okPitch = {};
    pitches.forEach(function (p) { okPitch[p.id] = p; });
    var votes = (full.votes || []).filter(function (v) { return okPitch[v.pitch_id]; });

    // round by round: the buyer, and every pitch with its votes, best first
    var byRound = [];
    for (var r = 1; r <= rounds; r++) {
      var rows = E.tally(pitches, votes, r).map(function (x) {
        var t = byId[x.team_id];
        return { id: x.id, team_no: t.no, team_name: t.name, text: x.text, tag: x.tag, votes: x.votes, win: x.win };
      });
      byRound.push({ round: r, buyer: (cards.buyers || [])[r - 1] || { who: "Buyer " + r, worry: "" }, rows: rows,
                     winners: rows.filter(function (x) { return x.win; }), cast: rows.reduce(function (a, x) { return a + x.votes; }, 0) });
    }

    // label by label: how often it was chosen, and how many votes it drew
    var all = [];
    byRound.forEach(function (b) { b.rows.forEach(function (x) { all.push(x); }); });
    var totalVotes = all.reduce(function (a, x) { return a + x.votes; }, 0);
    var tags = E.TAGS.map(function (k) {
      var mine = all.filter(function (x) { return x.tag === k; }), v = mine.reduce(function (a, x) { return a + x.votes; }, 0);
      return { key: k, title: (tagWords[k] || {}).title || k, pitches: mine.length, votes: v, wins: mine.filter(function (x) { return x.win; }).length,
               top: mine.slice().sort(function (a, b) { return b.votes - a.votes; })[0] || null,
               used: pct(mine.length, all.length), share: pct(v, totalVotes), perPitch: mine.length ? v / mine.length : null };
    });
    function group(list) {
      var v = list.reduce(function (a, x) { return a + x.votes; }, 0);
      return { pitches: list.length, votes: v, perPitch: list.length ? v / list.length : null, share: pct(v, totalVotes) };
    }
    var best = all.slice().sort(function (a, b) { return b.votes - a.votes; })[0] || null;

    return {
      counts: { players: people.length, teams: teams.length, pitches: all.length, votes: totalVotes, rounds: rounds,
                simulated: full.players.filter(function (p) { return p.is_bot; }).length },
      rounds: byRound,
      standings: E.standings(teams, pitches, votes, rounds),
      tags: tags,
      avgPerPitch: all.length ? totalVotes / all.length : null,
      price: { price: group(all.filter(function (x) { return x.tag === "price"; })), rest: group(all.filter(function (x) { return x.tag !== "price"; })) },
      best: best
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

  // One line per pitch.
  function pitchesCsv(full, cards) {
    var E = B2B.engine, teams = {}, names = {}, votes = {}, top = {};
    (full.teams || []).forEach(function (t) { teams[t.id] = t; });
    full.players.forEach(function (p) { names[p.id] = p.name; });
    (full.votes || []).forEach(function (v) { votes[v.pitch_id] = (votes[v.pitch_id] || 0) + 1; });
    for (var r = 1; r <= ((full.rules || {}).rounds || 0); r++) E.tally(full.pitches || [], full.votes || [], r).forEach(function (x) { if (x.win) top[x.id] = true; });
    return toCsv(["round", "buyer", "team_number", "team", "label", "pitch", "votes", "round_winner", "hidden_by_host", "written_by", "saved_at"],
      (full.pitches || []).slice().sort(function (a, b) { return a.round - b.round || (teams[a.team_id] || {}).no - (teams[b.team_id] || {}).no; }).map(function (p) {
        var t = teams[p.team_id] || {};
        return [p.round, ((cards.buyers || [])[p.round - 1] || {}).who || "", t.no, t.name, ((cards.tags || {})[p.tag] || {}).title || p.tag, p.text,
                p.hidden ? "" : votes[p.id] || 0, yn(!!top[p.id]), yn(!!p.hidden), names[p.by] || "", iso(p.at)];
      }));
  }
  // One line per vote.
  function votesCsv(full, cards) {
    var teams = {}, players = {}, pitch = {};
    (full.teams || []).forEach(function (t) { teams[t.id] = t; });
    full.players.forEach(function (p) { players[p.id] = p; });
    (full.pitches || []).forEach(function (p) { pitch[p.id] = p; });
    return toCsv(["round", "voter", "voter_team_number", "voted_for_team_number", "voted_for_team", "label", "simulated_voter", "at"],
      (full.votes || []).slice().sort(function (a, b) { return a.round - b.round || a.at - b.at; }).map(function (v) {
        var who = players[v.player_id] || {}, p = pitch[v.pitch_id] || {}, t = teams[p.team_id] || {};
        return [v.round, who.name || "", who.card ? who.card.teamNo : "", t.no, t.name, ((cards.tags || {})[p.tag] || {}).title || p.tag, yn(who.is_bot), iso(v.at)];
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
  B2B.exporter = { pitchesCsv: pitchesCsv, votesCsv: votesCsv, playersCsv: playersCsv, eventsCsv: eventsCsv };
})(typeof window !== "undefined" ? window : globalThis);
