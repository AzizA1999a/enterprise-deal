/* What makes this the sellers-and-buyers game. Loaded after engine.js, api.js, ui.js (and driver.js on host pages).

   The class sits in n groups (rules.groups; 8 by default). Groups 1 and 2 are buyers, the rest are sellers.
   Each seller group sells to one buyer group: with 8 groups, buyer 1 hears sellers 3, 4 and 5 and buyer 2 hears
   sellers 6, 7 and 8. With 6 groups each buyer hears two sellers; with 4, one. They negotiate face to face, one
   seller at a time: the negotiation is cut into one turn per seller, and the last part belongs to the buyers.

   The referee (the database, or this browser offline) is the case game's: one round, in which a group saves one
   answer. A buyer group's answer is its decision: the tag says what ("s6" = bought from group 6, "stay" = stayed
   with its supplier) and the text says why in one line. A seller group's answer is its move: the tag is the move
   ("trial", "refund" or "price") and the text is its offer in one line. A seller wins when its buyer buys from it. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {}), E = B2B.engine;

  var STAY = "stay", MOVES = ["trial", "refund", "price"], TAGS = [STAY];
  for (var i = 1; i <= 8; i++) TAGS.push("s" + i);
  TAGS = TAGS.concat(MOVES);

  var M = {
    STAY: STAY, MOVES: MOVES, TAGS: TAGS, KIND: "market62",
    // how many groups this game was set up for
    count: function (game) { var R = game && game.rules; return R && R.groups ? R.groups : E.setupOf(game).teams; },
    buyers: function (n) { return n >= 4 ? 2 : 1; },
    roleOf: function (no, n) { return no <= M.buyers(n) ? "buyer" : "seller"; },
    // the seller groups a buyer group hears, in the order they pitch
    sellersFor: function (b, n) {
      var B = M.buyers(n), S = n - B, out = [];
      if (b < 1 || b > B || S < 1) return out;
      var per = Math.ceil(S / B);
      for (var s = B + (b - 1) * per + 1; s <= Math.min(n, B + b * per); s++) out.push(s);
      return out;
    },
    // the buyer group a seller group sells to (a list, so that pages can treat both sides the same way)
    buyersFor: function (s, n) {
      var out = [];
      for (var b = 1; b <= M.buyers(n); b++) if (M.sellersFor(b, n).indexOf(s) >= 0) out.push(b);
      return out;
    },
    cardOf: function (cards, no, n) {
      var B = M.buyers(n), list = M.roleOf(no, n) === "buyer" ? cards.buyers : cards.sellers, k = M.roleOf(no, n) === "buyer" ? no - 1 : no - B - 1;
      return (list && list[((k % list.length) + list.length) % list.length]) || { org: "Group " + no };
    },
    tagFor: function (sellerNo) { return "s" + sellerNo; },
    sellerOf: function (tag) { var m = /^s([1-8])$/.exec(String(tag || "")); return m ? Number(m[1]) : null; },
    isMove: function (tag) { return MOVES.indexOf(tag) >= 0; },
    // a move as the cards describe it: { key, title, sub }
    moveOf: function (cards, tag) {
      return ((cards && cards.moves) || []).filter(function (m) { return m.key === tag; })[0] || { key: tag, title: String(tag || ""), sub: "" };
    },
    // How the negotiation is cut up: one turn per seller, then the buyers' time. Kept in the rules at Start.
    // present: the groups that are in the game [{no}].
    turnsFor: function (present, n) {
      var have = {}, most = 1;
      (present || []).forEach(function (t) { have[t.no] = true; });
      for (var b = 1; b <= M.buyers(n); b++) if (have[b]) most = Math.max(most, M.sellersFor(b, n).filter(function (x) { return have[x]; }).length);
      return most;
    },
    // Where the negotiation is now: { k, of, left } while seller number k+1 of each buyer pitches; { decide: true, left }
    // in the buyers' time; null outside the negotiation. Extra time (the host's "+30 s") goes to the buyers.
    turn: function (game, now) {
      var R = game && game.rules;
      if (!game || game.phase !== "open" || !R || !(R.turn_ms > 0) || !(R.turns > 0)) return null;
      var left = Math.max(0, game.ends_at - now), gone = Math.max(0, (game.total_ms || 0) - left), k = Math.floor(gone / R.turn_ms);
      return k < R.turns ? { k: k, of: R.turns, decide: false, left: (k + 1) * R.turn_ms - gone } : { k: R.turns, of: R.turns, decide: true, left: left };
    },

    // What happened. teams: the groups that exist [{no}]. rows: the saved answers [{team_no, tag, text}].
    // Returns { buyers: [{no, sellers, decided, seller, stay, text}], sellers: [{no, buyers, wins, won, move, offer}],
    //           moves: [{key, n, won}], bought, total }.
    outcome: function (teams, rows, n) {
      var have = {}, by = {};
      (teams || []).forEach(function (t) { have[t.no] = true; });
      (rows || []).forEach(function (r) { by[r.team_no] = r; });
      var buyers = [], sellers = [], wins = {};
      for (var b = 1; b <= M.buyers(n); b++) {
        if (!have[b]) continue;
        var r = by[b], s = r ? M.sellerOf(r.tag) : null;
        if (r && M.isMove(r.tag)) r = null;                       // a move is not a decision
        if (s != null && (!have[s] || M.sellersFor(b, n).indexOf(s) < 0)) s = null;
        if (s != null) (wins[s] = wins[s] || []).push(b);
        buyers.push({ no: b, sellers: M.sellersFor(b, n).filter(function (x) { return have[x]; }), decided: !!r, seller: s, stay: !!r && s == null, text: r ? r.text : "" });
      }
      for (var k = M.buyers(n) + 1; k <= n; k++) {
        if (!have[k]) continue;
        var m = by[k] && M.isMove(by[k].tag) ? by[k] : null;
        sellers.push({ no: k, buyers: M.buyersFor(k, n).filter(function (x) { return have[x]; }), wins: wins[k] || [], won: !!(wins[k] && wins[k].length),
                       move: m ? m.tag : null, offer: m ? m.text : "" });
      }
      var moves = MOVES.map(function (key) {
        var mine = sellers.filter(function (x) { return x.move === key; });
        return { key: key, n: mine.length, won: mine.filter(function (x) { return x.won; }).length };
      });
      return { buyers: buyers, sellers: sellers, moves: moves, bought: buyers.filter(function (x) { return x.seller != null; }).length, total: buyers.length };
    }
  };

  // ---------- the engine's parts that differ in this game ----------
  E.stale = function (game) {
    if (!game || game.phase === "lobby") return false;
    var R = game.rules;
    return !(R && R.mode === "pitch" && R.kind === M.KIND);
  };
  E.validateCards = function (cards) {
    var problems = [];
    if (!cards || !Array.isArray(cards.buyers) || !Array.isArray(cards.sellers)) return ["cards.json must contain buyers and sellers."];
    if (cards.buyers.length < 2) problems.push("cards.json needs 2 buyer cards.");
    if (cards.sellers.length < 6) problems.push("cards.json needs 6 seller cards.");
    MOVES.forEach(function (k) { if (!((cards.moves || []).some(function (m) { return m.key === k && m.title; }))) problems.push('cards.json needs the move "' + k + '" with a title.'); });
    cards.buyers.concat(cards.sellers).forEach(function (c) { if (!c.org) problems.push("Every card needs a company name (org)."); });
    return problems;
  };

  if (B2B.driver) {
    var driver = B2B.driver, bots = B2B.bots, speed = B2B.speed;
    // The host pressed Start: each group that has people in it becomes a team, named after its card.
    driver.start = function (ctx, hs) {
      var n = E.setupOf(hs.game).teams, rnd = E.makeRng();
      var formed = E.groupByPick(hs.players.map(function (p) { return { id: p.id, name: p.name, pick: p.pick }; }), n, rnd);
      var roles = {};
      formed.forEach(function (g) { roles[M.roleOf(g.no, n)] = true; });
      if (!roles.buyer || !roles.seller) { var e = new Error("need_both"); e.code = "need_both"; return Promise.reject(e); }
      // the negotiation's clock, cut into one turn per seller; the buyers' time comes last
      var total = driver.writeMs(ctx, hs), turns = M.turnsFor(formed, n);
      var decide = Math.round(total * Math.min(0.9, (ctx.cfg.decideSeconds || 0) / ctx.cfg.writeSeconds));
      var rules = { mode: "pitch", kind: M.KIND, split: "pick", teams: formed.length, groups: n, rounds: 1, limit: ctx.cfg.game.limit, tags: TAGS.slice(),
                    turns: turns, turn_ms: Math.floor((total - decide) / turns) };
      var patch = { teams: [], players: [] };
      formed.forEach(function (g) {
        var old = (hs.teams || []).filter(function (x) { return x.no === g.no; })[0];   // left by a Start that did not finish
        var c = M.cardOf(ctx.cards, g.no, n), t = { id: old ? old.id : E.uid(rnd), no: g.no, name: c.org, tagline: M.roleOf(g.no, n) };
        patch.teams.push(t);
        g.members.forEach(function (p) { patch.players.push({ id: p.id, role: "member", card: { team: t.id, teamNo: t.no, org: t.name, tagline: t.tagline }, pub: { org: t.name, team: t.no } }); });
      });
      return ctx.api.hostApply(ctx.code, ctx.pin, patch).then(function () {
        return ctx.api.host(ctx.code, ctx.pin, "start", { briefing_ms: speed.ms(ctx.code, hs.players, ctx.cfg.briefingSeconds * 1000), rules: rules });
      });
    };
    // Simulated groups (rehearsal only): a simulated seller group saves one move, a simulated buyer group decides once,
    // each some time into the negotiation. A group with a real player in it leaves it to them until late.
    bots.tick = function (ctx, hs) {
      var g = hs.game, jobs = [];
      if (g.phase === "lobby") { bots.plans = {}; return Promise.resolve(0); }
      if (g.phase !== "open" || !g.total_ms) return Promise.resolve(0);
      var n = M.count(g), frac = (g.total_ms - Math.max(0, g.ends_at - hs.now)) / g.total_ms, wrote = {}, have = {};
      hs.teams.forEach(function (t) { have[t.no] = true; });
      hs.pitches.filter(function (p) { return p.round === g.round; }).forEach(function (p) { wrote[p.team_id] = true; });
      var S = ctx.cards.samples || {};
      hs.players.filter(function (p) { return p.is_bot && p.role && p.token && p.card; }).forEach(function (p) {
        var pl = bots.plan(p, g.round);
        var realMate = hs.players.some(function (x) { return !x.is_bot && x.card && x.card.team === p.card.team; });
        if (wrote[p.card.team] || (realMate && frac < 0.85) || frac < pl.writeAt) return;
        wrote[p.card.team] = true;
        var tag, text, list;
        if (M.roleOf(p.card.teamNo, n) === "buyer") {
          var sellers = M.sellersFor(p.card.teamNo, n).filter(function (x) { return have[x]; }), buy = sellers.length && bots.rnd() < 0.6;
          list = (buy ? S.buy : S.stay) || [];
          tag = buy ? M.tagFor(E.pick(sellers, bots.rnd)) : STAY;
          text = list.length ? E.pick(list, bots.rnd) : (buy ? "It felt safe enough." : "Staying felt safer.");
        } else {
          tag = E.pick(MOVES, bots.rnd);
          list = (S.offer && S.offer[tag]) || [];
          text = list.length ? E.pick(list, bots.rnd) : M.moveOf(ctx.cards, tag).title + ".";
        }
        jobs.push(ctx.api.write(ctx.code, p.token, text, tag).catch(function () {}));
      });
      return Promise.all(jobs).then(function () { return jobs.length; });
    };
  }

  var errorText = B2B.errorText;
  B2B.errorText = function (e) {
    if (e && e.code === "need_both") return "The game needs at least one buyer group and one seller group with people in them.";
    return errorText(e);
  };

  B2B.market = M;
})(typeof window !== "undefined" ? window : globalThis);
